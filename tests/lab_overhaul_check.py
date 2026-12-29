"""Experimental UI behavior checks using the actual built companion; no network requests."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

HTML=(Path(__file__).resolve().parents[1]/"dist"/"Deadlock_Companion.html").as_uri()

with sync_playwright() as p:
    for engine in ("chromium","firefox"):
        browser=getattr(p,engine).launch()
        for width,height in ((1440,900),(390,844)):
            context=browser.new_context(viewport={"width":width,"height":height},reduced_motion="reduce")
            context.route("http**://**/*",lambda r:r.abort())
            context.add_init_script("window.CompanionSplash={settingsRow(){},stub:true}")
            page=context.new_page()
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.goto(HTML+"#heroes")
            page.wait_for_function("Boolean(window.CompanionUX)")
            expect(page.locator("#heroes")).to_have_attribute("data-lab-roster","gallery")
            # Owner request 2026-12-16: no search, legend or Gallery/Index row; Filters on the title row, layout inside it.
            expect(page.locator("#heroSearch")).to_be_hidden()
            expect(page.locator(".lab-mix-legend")).to_have_count(0)
            expect(page.locator(".lab-hero-title #filterToggle")).to_be_visible()
            gallery_height=page.locator("#heroGrid .ux-card-stage").first.bounding_box()["height"]
            page.locator("#filterToggle").click()
            page.locator("#ux-filters .lab-roster-layout button[data-view=index]").click()
            expect(page.locator("#heroes")).to_have_attribute("data-lab-roster","index")
            page.locator("#ux-filters .lab-roster-layout button[data-view=gallery]").click()
            expect(page.locator("#heroes")).to_have_attribute("data-lab-roster","gallery")
            page.keyboard.press("Escape")
            page.locator("#ux-filters").wait_for(state="hidden")
            page.locator("#filterToggle").click()
            page.locator("#ux-filters .lab-roster-layout button[data-view=index]").click()
            page.keyboard.press("Escape")
            page.locator("#ux-filters").wait_for(state="hidden")
            assert page.locator("#heroGrid .ux-card-stage").first.bounding_box()["height"]<gallery_height
            page.evaluate("CompanionUX.setRosterView('gallery')")
            page.locator("#filterToggle").click()
            expect(page.locator("#ux-filters")).to_be_visible()
            # Apply any non-Any choice that actually matches heroes.
            choice=page.locator("#ux-filters .ux-filter-block button").nth(1)
            choice.click()
            page.locator("#ux-filters .ux-dialog-footer button.primary").click()
            expect(page.locator("#heroActive .lab-filter-chip").first).to_be_visible()
            page.locator("#heroActive .lab-filter-chip").first.click()
            expect(page.locator("#heroActive .lab-filter-chip")).to_have_count(0)
            page.evaluate("go('items')")
            need=page.locator(".lab-need[data-purpose=antiheal]")
            expect(need).to_be_enabled()
            need.click()
            expect(need).to_have_attribute("aria-pressed","true")
            expect(page.locator("#itemGrid .lab-item-effect").first).to_be_visible()
            expect(page.locator("#labItemActive .lab-filter-chip")).to_contain_text("Anti-heal")
            page.locator("#labItemActive .lab-filter-chip").click()
            expect(need).to_have_attribute("aria-pressed","false")
            if width<760:
                # Phone bar is Home, Heroes, Items, Team, More (owner decision 2026-12-14); Search is in More.
                labels=page.locator(".ux-mobile-nav > :not([hidden]):not(.paper-slip)").evaluate_all("els=>els.map(e=>e.textContent.replace(/[^A-Za-z]/g,''))")
                assert labels==["Home","Heroes","Items","Team","More"], labels
                page.locator(".ux-mobile-nav .lab-more").click()
                page.locator("dialog[open] .ux-selection", has_text="Search").click()
                expect(page.locator("#globalDialog")).to_be_visible()
                page.keyboard.press("Escape")
            # Building is the hero's Build tab; playing the match is the Match App's (owner, 2026-12-29).
            page.evaluate("go('hero/wraith/planner')")
            expect(page.locator("#profile #builder .bp-root")).to_be_visible()
            page.get_by_role("button",name="Save for match").click()
            expect(page.locator("#profile .mb-link.is-ready")).to_be_visible()
            page.evaluate("go('team')")
            page.locator("#team .lab-team-views").wait_for()
            assert not page.locator("#team").evaluate("e=>e.classList.contains('lab-team-compact')")  # cinematic default
            page.get_by_role("button",name="Cinematic",exact=True).click()
            assert not page.locator("#team").evaluate("e=>e.classList.contains('lab-team-compact')")
            page.get_by_role("button",name="Compact",exact=True).click()
            assert page.locator("#team").evaluate("e=>e.classList.contains('lab-team-compact')")
            for route in ("home","heroes","hero/wraith/overview","hero/wraith/abilities","hero/wraith/planner","items","team","compare","tracker","learn"):
                page.evaluate("r=>go(r)",route)
                page.wait_for_timeout(100)
                assert page.evaluate("document.documentElement.scrollWidth-innerWidth<=2"), (engine,width,route)
            page.evaluate("go('home')")
            expect(page.locator("#home .lab-home-shelf")).to_be_visible()
            expect(page.locator(".lab-dispatch-tools, .lab-resume-action, .lab-launch")).to_have_count(0)
            assert page.locator("#home .lab-dispatch + .lab-home-shelf").count() == 1
            page.evaluate("go('learn')")
            expect(page.locator(".lab-reading-meter")).to_be_visible()
            assert not errors,(engine,width,errors)
            context.close()
        browser.close()
print("Lab overhaul interaction checks passed.")
