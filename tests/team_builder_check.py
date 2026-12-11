"""Team builder (#team): both teams, gaps, answers, shared enemy team with Builds.
Run: python tests/team_builder_check.py  (needs playwright + chromium)"""
from pathlib import Path
from playwright.sync_api import sync_playwright

HTML = (Path(__file__).resolve().parents[1] / "dist" / "Deadlock_Companion.html").as_uri()
fails = []


def check(ok, label):
    print(("PASS " if ok else "FAIL ") + label)
    if not ok:
        fails.append(label)


def team_picker(page, toggles):
    page.locator("#ux-team").wait_for(state="visible")
    for name in toggles:
        page.locator("#ux-team .ux-team-pick", has_text=name).first.click()
    page.locator("#ux-team .ux-dialog-footer button", has_text="Done").click()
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
        page.goto(HTML + "#team")
        page.locator("#team .tb-board").wait_for()
        check(page.locator('#nav a[data-nav="team"]').count() == 1, f"{tag} Team builder is in the nav")
        check(page.locator("#team .tb-side").count() == 2 and page.locator("#team .tb-strip.is-empty").count() == 12, f"{tag} two empty teams of six")
        # Your team: Haze, Wraith, Vindicta (all gun, no healer).
        page.locator("#team .tb-side").first.locator(".tb-strip").first.click()
        team_picker(page, ["Haze", "Wraith", "Vindicta"])
        mine = page.locator("#team .tb-side").first.locator(".tb-strip[data-hero]")
        check(mine.evaluate_all("s => s.map(x => x.dataset.hero)") == ["haze", "wraith", "vindicta"], f"{tag} your team is saved in pick order")
        check(mine.first.locator(".tb-fig").count() == 1 and mine.first.locator(".tb-role").inner_text().strip().lower() == "diver", f"{tag} strip shows the figure and role")
        needs = page.locator("#team .tb-card").first.inner_text().lower()
        check("no healing" in needs and "mostly gun" in needs, f"{tag} gaps: no healing, mostly gun")
        # Enemy: Haze is taken by your team.
        page.locator("#team .tb-side.is-enemy .tb-strip").first.click()
        page.locator("#ux-team").wait_for(state="visible")
        haze = page.locator('#ux-team .ux-team-pick[data-hero="haze"]')
        check(haze.is_disabled() and "other team" in haze.inner_text().lower(), f"{tag} heroes on your team are locked in the enemy picker")
        for name in ["Seven", "Paige", "Dynamo"]:
            page.locator("#ux-team .ux-team-pick", has_text=name).first.click()
        page.locator("#ux-team .ux-dialog-footer button", has_text="Done").click()
        page.locator("#ux-team").wait_for(state="hidden")
        against = page.locator("#team .tb-card.is-enemy")
        check(against.locator(".tb-line").count() >= 1 and against.locator(".tb-item").count() >= 1, f"{tag} Against them names threats and an item")
        # Shared with Builds.
        page.goto(HTML + "#hero/haze/builds")
        page.locator(".mb-root").wait_for()
        check(page.locator(".mb-team .mb-slot.is-on").count() == 3, f"{tag} enemy team carries over to Builds")
        page.goto(HTML + "#team")
        page.locator("#team .tb-board").wait_for()
        check(page.locator("#team .tb-side").first.locator(".tb-strip[data-hero]").count() == 3, f"{tag} your team survives a reload")
        page.locator("#team .tb-side").first.locator(".tb-clear").click()
        check(page.locator("#team .tb-side").first.locator(".tb-strip.is-empty").count() == 6, f"{tag} Clear empties your team")
        # Phone: stacked; desktop: side by side.
        sides = page.locator("#team .tb-side")
        a, b = sides.nth(0).bounding_box(), sides.nth(1).bounding_box()
        check((b["y"] > a["y"] + a["height"] - 5) if width < 700 else (b["x"] > a["x"] + a["width"]), f"{tag} {'stacked' if width < 700 else 'left vs right'}")
        check(page.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"{tag} no sideways scroll")
        small = page.locator("#team button:visible").evaluate_all("bs => bs.filter(b => b.getBoundingClientRect().height < 32).map(b => b.className)")
        check(not small, f"{tag} buttons are big enough {small}")
        check(not errors, f"{tag} no page errors {errors[:2]}")
        ctx.close()
    browser.close()

print(f"\n{len(fails)} failure(s)")
raise SystemExit(1 if fails else 0)
