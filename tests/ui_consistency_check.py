"""Shared UI conventions across pages (from the UI consistency review).
Run: python tests/ui_consistency_check.py  (needs playwright + chromium)"""
from pathlib import Path
from playwright.sync_api import sync_playwright

HTML = (Path(__file__).resolve().parents[1] / "dist" / "Deadlock_Companion.html").as_uri()
fails = []


def check(ok, label):
    print(("PASS " if ok else "FAIL ") + label)
    if not ok:
        fails.append(label)


INIT = """window.CompanionSplash={settingsRow(){},stub:true};
if(!sessionStorage.getItem('ui-seeded')){sessionStorage.setItem('ui-seeded','1');
localStorage.setItem('deadlock-companion-v2',JSON.stringify({version:2,favorites:['wraith','kelvin'],recent:[],trials:[]}))}"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    for width in (1280, 390):
        ctx = browser.new_context(viewport={"width": width, "height": 860}, reduced_motion="reduce")
        ctx.add_init_script(INIT)
        ctx.route("http**://**/*", lambda r: r.abort())
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        tag = f"[{width}]"
        # Filters: item choices apply at once, like hero filters; closing keeps them.
        page.goto(HTML + "#items")
        page.locator("#itemFilterToggle").click()
        page.locator("#ux-item-filters button", has_text="Vitality").click()
        check(page.evaluate("document.getElementById('itemGrid').dataset.color") == "Green", f"{tag} item filters apply at once")
        check(page.locator("#ux-item-filters .ux-dialog-footer button", has_text="Cancel").count() == 0, f"{tag} item filters have no Cancel (like hero filters)")
        page.keyboard.press("Escape")
        check(page.locator("#itemFilterToggle").inner_text().strip().lower() == "filters (1)", f"{tag} closing with Escape keeps the filter")
        # Item details: an item's details card has a Details button that opens the item dialog.
        page.goto(HTML + "#hero/haze/overview")
        page.locator(".vs-panel").wait_for()
        page.locator("#profile .vs-panel button[data-item]").first.click()
        page.locator("#companion-item-tooltip .tip-details").click()
        check(page.evaluate("document.getElementById('itemDialog').open"), f"{tag} an item card has Details, opening the item dialog")
        page.keyboard.press("Escape")
        # Hero pickers: Compare uses the same tiles, favorites first, with stars; pick in cream.
        page.goto(HTML + "#compare")
        page.wait_for_timeout(500)
        page.evaluate("CompanionUX.chooseCompare('compareA',document.body)")
        page.locator("#ux-picker").wait_for(state="visible")
        tiles = page.locator("#ux-picker .ux-team-pick")
        check(tiles.count() > 20 and tiles.evaluate_all("bs => bs.slice(0,2).map(b => b.dataset.hero)") == ["kelvin", "wraith"], f"{tag} Compare picker: same tiles, favorites first")
        check(page.locator('#ux-picker .ux-team-pick[data-hero="wraith"] .ux-team-star').count() == 1, f"{tag} Compare picker stars favorites")
        page.keyboard.press("Escape")
        # Your-team picks are cream; enemy picks red.
        page.goto(HTML + "#team")
        page.locator("#team .tb-side").first.locator(".tb-strip").first.click()
        page.locator('#ux-team .ux-team-pick[data-hero="haze"]').click()
        ally = page.locator('#ux-team .ux-team-pick[data-hero="haze"]').evaluate("b => getComputedStyle(b).borderTopColor")
        page.locator("#ux-team .ux-dialog-footer button", has_text="Cancel").click()
        page.locator("#team .tb-side.is-enemy .tb-strip").first.click()
        page.locator('#ux-team .ux-team-pick[data-hero="haze"]').click()
        foe = page.locator('#ux-team .ux-team-pick[data-hero="haze"]').evaluate("b => getComputedStyle(b).borderTopColor")
        page.locator("#ux-team .ux-dialog-footer button", has_text="Cancel").click()
        check(foe == "rgb(199, 127, 113)" and ally != foe, f"{tag} your picks are not enemy red ({ally} vs {foe})")
        # Headings: Team builder uses the shared uppercase page title.
        check(page.locator("#team h1").first.evaluate("h => getComputedStyle(h).textTransform") == "uppercase", f"{tag} Team builder heading uses the page-title style")
        # Tabs: Learn level tabs match hero tabs (inactive = underline, no box).
        page.goto(HTML + "#learn")
        inactive = page.locator("#learn .hb-group:not([aria-pressed='true'])").first
        check(inactive.evaluate("b => getComputedStyle(b).borderTopColor === 'rgba(0, 0, 0, 0)' && getComputedStyle(b).borderBottomWidth === '2px'"), f"{tag} Learn tabs use the hero tab treatment")
        check(not errors, f"{tag} no page errors {errors[:2]}")
        ctx.close()
    browser.close()

print(f"\n{len(fails)} failure(s)")
raise SystemExit(1 if fails else 0)
