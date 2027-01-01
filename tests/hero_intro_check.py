"""Browser checks for the hero introduction against the built standalone, offline.
Run: python tests/hero_intro_check.py  (needs playwright + chromium)
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import time

HTML = (Path(__file__).resolve().parents[1] / "dist" / "Deadlock_Companion.html").as_uri()
MONITOR = """() => {
  window.__intro = {log: [], max: 0, starts: []};
  const count = () => document.querySelectorAll('.dc-intro').length;
  new MutationObserver(() => { window.__intro.max = Math.max(window.__intro.max, count()); })
    .observe(document.documentElement, {childList: true, subtree: true});
  addEventListener('companion-hero-intro', e => {
    window.__intro.log.push(e.detail);
    if (e.detail.phase === 'start') window.__intro.starts.push(e.detail.hero);
  });
}"""


def run(width, height, browser):
    ctx = browser.new_context(viewport={"width": width, "height": height}, reduced_motion="no-preference")
    ctx.add_init_script("window.CompanionSplash={settingsRow(){},stub:true}")  # keep the startup splash out of the way; it has its own check (touching localStorage here races reloads)
    ctx.route("http**://**/*", lambda r: r.abort())
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: m.type == "error" and "net::ERR_FAILED" not in m.text and errors.append(m.text))

    def boot(hash_="heroes"):
        page.goto(HTML + "#" + hash_)
        page.wait_for_function("Boolean(window.CompanionUX && window.CompanionHeroIntro)")
        page.wait_for_function("['warden','mo-krill','haze'].every(id => CompanionHeroIntro.ready(id))", timeout=8000)
        # Attach the monitor once the document exists (an init script runs before <html>).
        page.evaluate(MONITOR)

    def starts():
        return page.evaluate("window.__intro.starts.length")

    def overlays():
        return page.locator(".dc-intro").count()

    def wait_clear(limit=None):
        if limit is None:  # the intro's own absolute cap
            limit = page.evaluate("CompanionHeroIntro.TIMING.cap") / 1000
        t = time.time()
        page.wait_for_function("document.querySelectorAll('.dc-intro').length === 0", timeout=int(limit * 1000))
        return time.time() - t

    def roster_click(hero):
        page.evaluate("go('heroes')")
        page.locator(".page#heroes").wait_for(state="visible")
        btn = page.locator(f'#heroes [data-go="hero/{hero}"]').first
        btn.scroll_into_view_if_needed()
        btn.click()

    def unblocked():
        # Nothing invisible may sit on top of the page after the sequence.
        return page.evaluate("""() => { const e = document.elementFromPoint(innerWidth/2, innerHeight/2);
            return !!e && !e.closest('.dc-intro'); }""")

    boot()
    assert not page.evaluate("CompanionHeroIntro.active"), "no intro on initial load"

    # 1. Deliberate selection plays: enters, shows name and art, completes, reveals the page.
    roster_click("warden")
    page.locator(".dc-intro[data-hero='warden']").wait_for(state="attached", timeout=500)
    layers = page.evaluate("""() => Object.fromEntries(['scene','art','copy'].map(k => {
        const i = document.querySelector('.dc-intro-' + k + ' img');
        return [k, i ? [i.naturalWidth > 0 ? i.naturalWidth : 0, i.src.slice(0, 18)] : null]; }))""")
    # Character layer = the full-body figure (owner, 2026-12-21), any width.
    assert layers["scene"] == [2048, "data:image/webp;ba"] and layers["art"][0] > 0 and layers["art"][1] == "data:image/webp;ba", layers
    assert page.evaluate("document.querySelector('.dc-intro').classList.contains('is-full')"), "full-body figure in the intro"
    assert layers["copy"][0] > 0 and layers["copy"][1] == "data:image/svg+xml", layers
    assert page.evaluate("location.hash") == "#hero/warden"
    page.wait_for_function("!document.getElementById('profile').hidden && document.querySelector('.dc-intro')", timeout=300)
    assert page.locator("#profile h1").first.inner_text().strip().lower() == "warden", "destination page renders underneath"
    page.wait_for_timeout(1600)
    nm = page.locator(".dc-intro .dc-intro-mark").bounding_box()
    assert nm and nm["x"] >= 0 and nm["x"] + nm["width"] <= width + 1, f"name inside viewport {nm}"
    assert page.evaluate("document.documentElement.scrollWidth - innerWidth") <= 2
    elapsed = wait_clear()
    total = page.evaluate("window.__intro.log.filter(x=>x.phase==='end').at(-1)")
    cap = page.evaluate("CompanionHeroIntro.TIMING.cap")
    assert total["reason"] == "complete" and total["elapsed"] < cap, total
    assert unblocked(), "interface blocked after completion"

    # 1b. The background is complete in the very first frame, so the hero page is never seen before it.
    page.evaluate("go('heroes')")
    page.locator(".page#heroes").wait_for(state="visible")
    seen = page.evaluate("""() => new Promise(done => { document.querySelector('#heroes [data-go="hero/vindicta"]').click();
        requestAnimationFrame(() => { const s = q => getComputedStyle(document.querySelector(q)), r = parseFloat(s('.dc-intro-bg').clipPath.slice(7));
            done([r >= Math.hypot(innerWidth, innerHeight) / 2, +s('.dc-intro-scene').opacity, document.querySelector('.dc-intro-scene img').complete]); }); })""")
    assert seen == [True, 1, True], f"splash background from the first frame {seen}"
    wait_clear()

    # 2. Subpages and the current hero never replay it.
    n = starts()
    for tab in ("abilities", "planner", "overview"):
        page.locator(f'[data-tab="{tab}"]').first.click()
        page.wait_for_timeout(60)
    page.evaluate("""() => { const b = document.querySelector('#profile [data-go^="hero/warden"]');
        if (b) b.click(); }""")
    page.wait_for_timeout(100)
    assert starts() == n and overlays() == 0, "subpage or same-hero selection played the intro"

    # 3. Escape dismisses immediately.
    roster_click("haze")
    page.locator(".dc-intro").wait_for(state="attached", timeout=500)
    page.wait_for_timeout(150)
    page.keyboard.press("Escape")
    assert wait_clear(0.4) < 0.4
    assert page.evaluate("location.hash") == "#hero/haze" and unblocked()

    # 4. Click or tap dismisses immediately.
    roster_click("mo-krill")
    page.locator(".dc-intro").wait_for(state="attached", timeout=500)
    page.wait_for_timeout(200)
    page.mouse.click(width * 0.8, height * 0.5)
    assert wait_clear(0.4) < 0.4
    assert page.evaluate("location.hash") == "#hero/mo-krill" and unblocked()

    # 5. Rapid selections never stack; the latest request wins.
    page.evaluate("go('heroes')")
    page.locator(".page#heroes").wait_for(state="visible")
    page.evaluate("window.__intro.max = 0")
    page.evaluate("""() => { for (const id of ['warden','haze','mo-krill'])
        document.querySelector('#heroes [data-go="hero/' + id + '"]').click(); }""")
    page.wait_for_timeout(50)
    assert page.evaluate("location.hash") == "#hero/mo-krill"
    assert page.evaluate("CompanionHeroIntro.active") == "mo-krill"
    wait_clear()
    assert page.evaluate("window.__intro.max") == 1, "overlapping introductions"

    # 6. Missing intro artwork (no card/profile fallback): navigate at once, no introduction.
    # Every hero has art now, so remove two heroes from the intro set for this check.
    page.evaluate("delete CompanionHeroIntro.HEROES.abrams; delete CompanionHeroIntro.HEROES.wraith")
    for hero in ("abrams", "wraith"):
        n = starts()
        roster_click(hero)
        page.wait_for_timeout(80)
        assert starts() == n and overlays() == 0 and page.evaluate("location.hash") == "#hero/" + hero
        assert page.evaluate("CompanionHeroIntro.last.verdict") == "no-intro-art"

    # 7. Back / forward, refresh and direct links never play it.
    roster_click("warden"); wait_clear()
    n = starts()
    page.go_back(); page.wait_for_timeout(150)
    page.go_forward(); page.wait_for_timeout(150)
    assert starts() == n and overlays() == 0, "history navigation played the intro"
    page.reload(); page.wait_for_function("Boolean(window.CompanionHeroIntro)"); page.wait_for_timeout(300)
    assert overlays() == 0 and page.evaluate("CompanionHeroIntro.last") is None, "refresh played the intro"
    boot("hero/haze"); page.wait_for_timeout(300)
    assert overlays() == 0 and page.evaluate("CompanionHeroIntro.last") is None, "direct link played the intro"

    # 8. Setting: off through the settings dialog, persists across reload, independent of artwork.
    page.evaluate("go('heroes')")
    if width > 760:
        page.locator(".ux-settings-open").click()
    else:  # mobile reaches Settings through the More menu; open the same dialog directly
        page.evaluate("document.querySelector('.ux-settings-open').click()")
    switch = page.get_by_role("switch", name="Introduction animations")
    switch.wait_for(state="visible")
    assert switch.get_attribute("aria-checked") == "true"
    art = page.get_by_role("switch", name="Game artwork").get_attribute("aria-checked")
    switch.click()
    assert switch.get_attribute("aria-checked") == "false"
    assert page.get_by_role("switch", name="Game artwork").get_attribute("aria-checked") == art, "artwork setting changed"
    page.keyboard.press("Escape")
    page.reload(); page.wait_for_function("Boolean(window.CompanionHeroIntro)"); page.evaluate(MONITOR)
    assert page.evaluate("CompanionHeroIntro.enabled()") is False, "setting not persisted"
    roster_click("warden"); page.wait_for_timeout(80)
    assert overlays() == 0 and page.evaluate("CompanionHeroIntro.last.verdict") == "setting-off"
    page.evaluate("CompanionHeroIntro.set(true)")

    # 9. Artwork disabled and in-app reduce motion skip it, navigation unaffected.
    page.evaluate("artSet(false)")
    roster_click("haze"); page.wait_for_timeout(80)
    assert overlays() == 0 and page.evaluate("location.hash") == "#hero/haze"
    page.evaluate("artSet(true)")
    page.wait_for_function("['warden','mo-krill','haze'].every(id => CompanionHeroIntro.ready(id))")
    page.evaluate("state.reduceMotion=true; applyTheme()")
    roster_click("warden"); page.wait_for_timeout(80)
    assert overlays() == 0
    page.evaluate("state.reduceMotion=false; applyTheme(); persist()")

    # 10. Existing navigation still works on every main route.
    for route in ("home", "heroes", "items", "compare", "tracker", "learn", "hero/wraith/planner"):
        page.evaluate("(r)=>go(r)", route)
        page.wait_for_timeout(80)
        expected = "profile" if route.startswith("hero/") else route
        assert page.locator(f".page#{expected}").is_visible(), route
    assert overlays() == 0
    assert not errors, errors
    ctx.close()


def reduced(browser):
    ctx = browser.new_context(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    ctx.add_init_script("window.CompanionSplash={settingsRow(){},stub:true}")  # keep the startup splash out of the way; it has its own check (touching localStorage here races reloads)
    ctx.route("http**://**/*", lambda r: r.abort())
    page = ctx.new_page()
    page.goto(HTML + "#heroes")
    page.wait_for_function("Boolean(window.CompanionUX && window.CompanionHeroIntro)")
    page.wait_for_timeout(600)
    page.locator('#heroes [data-go="hero/warden"]').first.click()
    page.wait_for_timeout(100)
    assert page.locator(".dc-intro").count() == 0, "prefers-reduced-motion ignored"
    assert page.evaluate("CompanionHeroIntro.last.verdict") == "reduced-motion"
    ctx.close()


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    for w, h in [(1440, 900), (390, 844)]:
        run(w, h, browser)
        print(f'{{"viewport": [{w}, {h}], "hero_intro": "PASS"}}')
    reduced(browser)
    print('{"reduced_motion": "PASS"}')
    browser.close()
