"""Compare motion: the heroes cross into place, numbers count up, bars fill; still under reduced motion.
Run: python tests/compare_motion_check.py  (needs playwright + chromium)"""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

HTML = (Path(__file__).resolve().parents[1] / "dist" / "Deadlock_Companion.html").as_uri()
LOG = "window.__cm=[];document.addEventListener('companion-compare-motion',e=>window.__cm.push(e.detail));"
fails = []


def check(ok, label):
    print(("PASS " if ok else "FAIL ") + label)
    if not ok:
        fails.append(label)


with sync_playwright() as p:
    browser = p.chromium.launch()
    for width, height in [(1280, 800), (390, 844)]:
        ctx = browser.new_context(viewport={"width": width, "height": height}, reduced_motion="no-preference")
        ctx.add_init_script("window.CompanionSplash={settingsRow(){},stub:true}")
        ctx.route("http**://**/*", lambda r: r.abort())
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(HTML + "#home")
        page.wait_for_function("Boolean(window.CompanionUX && window.CompanionCompareMotion)")
        page.evaluate(LOG)
        tag = f"[{width}]"
        # Entering Compare: both heroes cross into place.
        page.evaluate("go('compare')")
        page.wait_for_function("window.__cm.length === 1")
        d = page.evaluate("window.__cm[0]")
        check(d["entered"] and d["which"] == [True, True], f"{tag} entering plays both heroes ({d})")
        # Freeze mid-cross: the left hero is right of its place, the right hero left of its place.
        pos = page.evaluate("""() => {
          const cells = [...document.querySelectorAll('.ux-compare-table tr:first-child td')];
          const at = () => cells.map(c => c.querySelector('.hero-art').getBoundingClientRect().left);
          const anims = document.getAnimations().filter(a => cells.some(c => c.contains(a.effect.target)));
          anims.forEach(a => { a.pause(); a.currentTime = 100 + 760 * .3; });
          const mid = at(); anims.forEach(a => a.finish()); const end = at();
          return {mid, end, n: anims.length};
        }""")
        check(pos["n"] >= 4 and pos["mid"][0] > pos["end"][0] + 10 and pos["mid"][1] < pos["end"][1] - 10, f"{tag} heroes cross the page ({pos})")
        page.wait_for_timeout(1700)
        final = page.evaluate("""() => {
          const t = document.querySelector('.ux-compare-table');
          const nums = [...t.querySelectorAll('.ux-cmp-bar')].map(b => b.closest('td').firstChild.textContent.trim());
          return {nums, live: document.getAnimations().filter(a => t.contains(a.effect.target) && a.playState === 'running').length,
                  want: ['mag','rpm','burst'].flatMap(k => [H.get(compareA.value)[k], H.get(compareB.value)[k]])};
        }""")
        check(final["live"] == 0 and all(n in [str(v) for v in final["want"] if v is not None] for n in final["nums"]), f"{tag} counts end on the real numbers, nothing left running ({final['nums']})")
        # Swap: both cross again.
        page.locator("button", has_text="Swap heroes").first.click()
        page.wait_for_function("window.__cm.length === 2")
        d = page.evaluate("window.__cm[1]")
        check(d["swapped"] and d["which"] == [True, True], f"{tag} swapping crosses both heroes ({d})")
        page.wait_for_timeout(1500)
        # Changing one hero: only that one moves.
        other = page.evaluate("heroes.map(h=>h.id).find(id=>id!==compareA.value&&id!==compareB.value)")
        page.evaluate(f"compareB.value='{other}';compare()")
        page.wait_for_function("window.__cm.length === 3")
        d = page.evaluate("window.__cm[2]")
        check(d["which"] == [False, True] and not d["swapped"], f"{tag} changing one hero moves only that one ({d})")
        check(not errors, f"{tag} no page errors {errors[:2]}")
        ctx.close()

    # Reduced motion (system and the app's own setting): nothing moves.
    for label, motion, extra in [("system", "reduce", ""), ("app setting", "no-preference", "state.reduceMotion=true;applyTheme();")]:
        ctx = browser.new_context(viewport={"width": 1280, "height": 800}, reduced_motion=motion)
        ctx.add_init_script("window.CompanionSplash={settingsRow(){},stub:true}")
        ctx.route("http**://**/*", lambda r: r.abort())
        page = ctx.new_page()
        page.goto(HTML + "#home")
        page.wait_for_function("Boolean(window.CompanionUX && window.CompanionCompareMotion)")
        page.evaluate(LOG + extra)
        page.evaluate("go('compare')")
        page.wait_for_timeout(500)
        moving = page.evaluate("document.getAnimations().filter(a=>!(a instanceof CSSAnimation)&&document.getElementById('compareResult').contains(a.effect.target)).length")
        check(page.evaluate("window.__cm.length") == 0 and moving == 0, f"reduced motion ({label}): compare stays still")
        ctx.close()
    browser.close()

print(f"\n{len(fails)} failure(s)")
raise SystemExit(1 if fails else 0)
