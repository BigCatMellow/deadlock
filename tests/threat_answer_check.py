"""Builds tab: enemy team -> biggest threat -> the item that answers it.
Run: python tests/threat_answer_check.py  (needs playwright + chromium)"""
from pathlib import Path
from playwright.sync_api import sync_playwright

HTML = (Path(__file__).resolve().parents[1] / "dist" / "Deadlock_Companion.html").as_uri()
fails = []


def check(ok, label):
    print(("PASS " if ok else "FAIL ") + label)
    if not ok:
        fails.append(label)


def team_picker(page, toggles, done=True):
    page.locator("#ux-team").wait_for(state="visible")
    for name in toggles:
        page.locator("#ux-team .ux-team-pick", has_text=name).first.click()
    page.locator("#ux-team .ux-dialog-footer button", has_text="Done" if done else "Cancel").click()
    page.locator("#ux-team").wait_for(state="hidden")


with sync_playwright() as p:
    browser = p.chromium.launch()
    for width in (1280, 390):
        ctx = browser.new_context(viewport={"width": width, "height": 860}, reduced_motion="reduce")
        ctx.add_init_script("window.CompanionSplash={settingsRow(){},stub:true}")
        ctx.route("http**://**/*", lambda r: r.abort())
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        tag = f"[{width}]"
        page.goto(HTML + "#hero/haze/planner")
        page.locator(".bp-root").wait_for()
        # Tabs: Abilities, How to play, Build, Overview (Quick Buy went to the Match App, owner decision 2026-12-29).
        check(page.locator("#profile .tabbar:not(.lab-hero-sticky-tabs) button").evaluate_all("bs => bs.map(b => b.dataset.tab)") == ["abilities", "play", "planner", "overview"], f"{tag} tabs are Abilities, How to play, Build, Overview")

        # Empty team: one + slot and no counters yet.
        check(page.locator(".mb-team .mb-slot").count() == 1 and page.locator(".bp-threat").count() == 0, f"{tag} empty team shows one + slot and no counters")
        # Pick the whole team in one go: tap Seven, Paige and Dynamo, then Done.
        page.locator(".mb-team .mb-slot:not(.is-on)").click()
        page.locator("#ux-team").wait_for(state="visible")
        page.evaluate("window.__imgs = [...document.querySelectorAll('#ux-team .ux-team-pick img')]")
        page.locator("#ux-team .ux-team-pick", has_text="Seven").first.click()
        page.locator("#ux-team .ux-team-pick", has_text="Paige").first.click()
        check(page.evaluate("window.__imgs.length > 40 && window.__imgs.every(i => i.isConnected)"), f"{tag} tapping heroes keeps the portraits in place (no reload or blink)")
        check(page.locator("#ux-team .ux-team-count").text_content().startswith("2 / 6") and page.locator("#ux-team .ux-team-pick[aria-pressed='true']").count() == 2, f"{tag} picker counts the picks")
        team_picker(page, ["Dynamo"])
        page.wait_for_function("document.querySelectorAll('.mb-team .mb-slot.is-on').length === 3")
        check(page.evaluate("JSON.parse(localStorage.getItem('deadlock-enemy-team-v1')).team") == ["seven", "paige", "dynamo"], f"{tag} team is saved")
        # The counters: the biggest threat first, the enemies who bring it and what answers it.
        top = page.locator(".bp-threat").first
        check("spirit" in top.inner_text().lower() and "Spirit Resilience" in top.inner_text(), f"{tag} biggest threat first, with its answer")
        check(page.locator(".mb-team .mb-slot").first.bounding_box()["height"] >= 44, f"{tag} touch targets at least 44 px")
        check(page.evaluate("Array.from(document.querySelectorAll('.mb-team .mb-slot-face img')).every(i => i.dataset.art.startsWith('hero-minimap:') && i.src.startsWith('data:image/png;'))"), f"{tag} local minimap head sources")
        # Tapping an enemy answers "how do I fight them?" (versus.js).
        page.locator(".mb-team .mb-slot.is-on").first.click()
        sheet = page.locator("#ux-versus")
        sheet.wait_for(state="visible")
        check(sheet.locator("h2").inner_text().lower() == "against seven" and sheet.locator(".vs-watch").count() == 2 and sheet.locator(".vs-item").count() == 2, f"{tag} an enemy opens how to fight them")
        check(sheet.evaluate("d => d.scrollHeight <= d.clientHeight + 1 && d.scrollWidth <= d.clientWidth + 1"), f"{tag} the enemy sheet fits without scrolling")
        sheet.locator(".vs-tab").first.click()
        check(sheet.locator(".vs-row").count() == 3, f"{tag} All lists one ability per enemy")
        sheet.locator(".vs-row").nth(1).click()
        check(sheet.locator("h2").inner_text().lower() == "against paige", f"{tag} a row opens that enemy")
        sheet.locator(".vs-item", has_text="Healbane").locator(".vs-buy").click()
        check("in your build" in sheet.locator(".vs-item", has_text="Healbane").inner_text().lower(), f"{tag} an answer goes into your build with one tap")
        check(page.locator('.bp-order-list [data-bp-name="Healbane"]').count() == 1, f"{tag} and the Build tab behind it shows it")
        page.keyboard.press("Escape")
        # Change the team: Edit, tap Paige off, Done. Cancel changes nothing.
        page.locator(".mb-team .mb-team-edit").click()
        team_picker(page, ["Paige"])
        page.wait_for_function("document.querySelectorAll('.mb-team .mb-slot.is-on').length === 2")
        page.locator(".mb-team .mb-team-edit").click()
        team_picker(page, ["Haze", "Wraith"], done=False)
        check(page.locator(".mb-team .mb-slot.is-on").count() == 2, f"{tag} Cancel leaves the team as it was")
        # A full team: six picks, then the rest are disabled.
        page.locator(".mb-team .mb-team-edit").click()
        page.locator("#ux-team").wait_for(state="visible")
        for name in ("Haze", "Wraith", "Abrams", "Mina"):
            page.locator("#ux-team .ux-team-pick", has_text=name).first.click()
        full = page.evaluate("[document.querySelectorAll('#ux-team .ux-team-pick[aria-pressed=true]').length, [...document.querySelectorAll('#ux-team .ux-team-pick[aria-pressed=false]')].every(b => b.disabled)]")
        check(full == [6, True], f"{tag} the picker stops at six ({full})")
        page.locator("#ux-team .ux-dialog-footer button", has_text="Clear").click()
        team_picker(page, ["Seven", "Dynamo"])
        page.wait_for_function("document.querySelectorAll('.mb-team .mb-slot.is-on').length === 2")
        check(page.evaluate("JSON.parse(localStorage.getItem('deadlock-enemy-team-v1')).team") == ["seven", "dynamo"], f"{tag} a hero can be removed")
        # Overview is last and keeps the hero's tip against opponents.
        page.evaluate("go('hero/haze/overview')")
        page.wait_for_function("profileTab === 'overview'")
        check(page.locator("#profile h2", has_text="When Haze struggles").is_visible() and page.locator(".vs-panel h2", has_text="Playing against Haze").is_visible(), f"{tag} Overview has the hero's own tip and how to play against them")
        page.evaluate("go('hero/haze/counters')")
        page.wait_for_function("profileTab === 'planner'")
        check(True, f"{tag} old Counters links open the Build tab")
        # Plan a match from Home: you, then them, then your build against them.
        start = page.evaluate("CompanionQuickBuy.plan(H.get('abrams'))")
        page.evaluate("location.hash = '#home'")
        page.locator("#home .vs-open", has_text="Plan a match").click()
        page.locator("dialog[open] .lab-plate[data-hero=abrams]").click()
        page.locator("#ux-team").wait_for(state="visible")
        top = "document.querySelector('#ux-team .ux-team-pick[data-hero=calico]').getBoundingClientRect().top"
        before = page.evaluate(top)
        page.evaluate("document.querySelector('#ux-team .ux-team-pick[data-hero=yamato]').click()")
        check(abs(page.evaluate(top) - before) < 2, f"{tag} the hero list stays put when the first pick adds a name row")
        page.evaluate("document.querySelector('#ux-team .ux-team-pick[data-hero=mo-krill]').click()")
        page.locator("#ux-team .ux-dialog-footer button.primary").click()
        page.wait_for_function("location.hash === '#hero/abrams/planner' && document.querySelectorAll('.mb-team .mb-slot.is-on').length === 2")
        check(page.evaluate("CompanionQuickBuy.plan(H.get('abrams'))") == start, f"{tag} planning a match leaves your saved build alone")
        check(not errors, f"{tag} no page errors {errors[:2]}")
        ctx.close()
    # With motion on, the half hero banner stays at the top of the screen (a leftover transform once trapped it in the page).
    ctx = browser.new_context(viewport={"width": 390, "height": 664}, reduced_motion="no-preference")
    ctx.add_init_script("window.CompanionSplash={settingsRow(){},stub:true}")
    ctx.route("http**://**/*", lambda r: r.abort())
    page = ctx.new_page()
    page.goto(HTML + "#home")
    page.wait_for_function("Boolean(window.CompanionVersus)")
    page.evaluate("location.hash = '#hero/dynamo'")
    page.locator("#profile .hp-poster").wait_for()
    page.wait_for_timeout(1500)
    page.evaluate("scrollTo(0, 1100)")
    page.locator(".hp-poster.is-half").wait_for(state="attached")
    page.wait_for_timeout(500)
    bar = page.evaluate("document.querySelector('.hp-poster').getBoundingClientRect().bottom - document.querySelector('.hp-bar').offsetHeight")
    check(abs(bar) < 2, f"[390] the half banner stays on screen while scrolling ({bar})")
    ctx.close()
    browser.close()

print(f"\n{len(fails)} failure(s)")
raise SystemExit(1 if fails else 0)
