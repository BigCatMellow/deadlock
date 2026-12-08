"""Browser regression smoke checks for the built companion.
Run: pip install playwright; python -m playwright install chromium; python tests/browser_check.py
External requests are blocked so this also exercises offline fallbacks.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json

HTML = (Path(__file__).resolve().parents[1] / "dist" / "Deadlock_Companion.html").as_uri()
ROUTES = ["home", "heroes", "weapons", "hero/wraith", "hero/wraith/builds", "items", "draft", "compare", "tracker", "learn"]

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    for width, height in [(1440, 900), (390, 844)]:
        ctx = browser.new_context(viewport={"width": width, "height": height}, reduced_motion="reduce", accept_downloads=True)
        ctx.route("http**://**/*", lambda r: r.abort())
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(HTML + "#home")
        page.wait_for_function("Boolean(window.CompanionUX)")
        page.evaluate("artSet(false)")
        for route in ROUTES:
            page.evaluate("(r)=>go(r)", route)
            page.wait_for_timeout(180)
            expected = "profile" if route.startswith("hero/") else "heroes" if route=="weapons" else route
            assert page.locator(f".page#{expected}").is_visible(), route
            overflow = page.evaluate("document.documentElement.scrollWidth - innerWidth")
            assert overflow <= 2, f"{width}px {route}: {overflow}px horizontal overflow"
        page.evaluate("go('heroes')")
        page.locator("#heroGrid .ux-hero").first.wait_for()
        assert page.locator("#heroGrid .ux-hero").count() == 44
        page.locator("#filterToggle").click()
        page.locator("#ux-filters").wait_for(state="visible")
        page.keyboard.press("Escape")
        assert not page.locator("#ux-filters").is_visible()
        assert page.locator("#filterToggle").evaluate("(e)=>document.activeElement===e")
        page.locator("#heroGrid [data-ux-quick]").first.click()
        page.locator("#ux-quick").wait_for(state="visible")
        page.keyboard.press("Escape")
        page.evaluate("go('items')")
        page.locator(".ux-shop-tile:visible").first.click()
        page.locator("#itemDialog").wait_for(state="visible")
        page.keyboard.press("Escape")
        page.evaluate("go('draft')")
        page.locator("#offer1 + .ux-selection").click()
        page.locator("#ux-picker").wait_for(state="visible")
        page.locator("#ux-picker .ux-pick").first.click()
        assert page.locator("#offer1").input_value()
        page.evaluate("go('hero/wraith/builds')")
        page.locator(".mb-toggle").first.click()
        backup = page.evaluate("CompanionUX.exportData()")
        assert backup["version"] == 3 and backup["extras"]["matchBuild"]["wraith"]
        assert backup["extras"]["artwork"] is False
        page.evaluate("(b)=>{CompanionUX.validateBackup(b);CompanionUX.restoreExtras(b)}", backup)
        page.locator(".ux-settings-open").click()
        page.locator("#ux-settings").wait_for(state="visible")
        page.keyboard.press("Escape")
        page.evaluate("go('tracker')")
        page.locator(".ux-log").click()
        page.locator("#ux-playtest").wait_for(state="visible")
        assert page.get_by_role("button", name="Save playtest", exact=True).last.is_disabled()
        page.keyboard.press("Escape")
        page.locator("#globalButton").click()
        page.locator("#globalSearch").fill("heal")
        assert page.locator(".ux-search-group").count() >= 2
        page.locator("#globalSearch").press("ArrowDown")
        assert page.evaluate("document.activeElement.classList.contains('ux-search-result')")
        page.keyboard.press("Escape")
        assert page.locator("#globalSearch").input_value() == ""
        page.keyboard.press("Escape")
        assert not page.locator("#globalDialog").is_visible()
        page.evaluate("go('hero/wraith')")
        page.locator("#profile .dl-block-help").first.wait_for()
        assert page.locator("#profile [data-learning-key]").count() == 0
        if width == 390:
            assert page.locator(".ux-mobile-nav").is_visible()
            page.locator(".ux-mobile-nav button").click()
            page.locator("#ux-more").wait_for(state="visible")
            page.keyboard.press("Escape")
        page.evaluate("go('learn/section-1')")
        page.wait_for_function("state.lastChapter === 'section-1'")
        page.evaluate("go('home')")
        page.locator(".ux-continue").wait_for(state="visible")
        assert not errors, errors
        print(json.dumps({"viewport": [width,height], "routes":len(ROUTES), "errors":errors, "status":"PASS"}))
        ctx.close()
    browser.close()
