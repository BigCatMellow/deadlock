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
        page.goto(HTML + "#hero/haze/builds")
        page.locator(".mb-root").wait_for()
        # Tabs: Abilities, Build, Quick Buy, Overview (Build planner moved into the hero page, owner decision 2026-12-16).
        check(page.locator("#profile .tabbar:not(.lab-hero-sticky-tabs) button").evaluate_all("bs => bs.map(b => b.dataset.tab)") == ["abilities", "play", "planner", "builds", "overview"], f"{tag} tabs are Abilities, How to play, Build, Quick Buy, Overview")

        # Empty team: one + slot and a short hint; the usual Buy next stays.
        check(page.locator(".mb-team .mb-slot").count() == 1 and page.locator(".lab-im-counter").count() == 0 and page.locator(".lab-im-next").count() == 1, f"{tag} empty team shows one + slot, no counter, and Buy next")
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
        # One counter card: the biggest threat, the enemies who bring it, the answer and an action.
        ans = page.evaluate("""() => { const a = document.querySelector('.lab-im-counter'); return a && {
          threat: a.querySelector('.lab-im-threat').textContent, from: a.querySelectorAll('.lab-im-who .lab-im-face').length,
          item: a.querySelector('[data-item]').dataset.item, why: a.querySelector('.lab-im-why')?.textContent,
          cards: document.querySelectorAll('.lab-im-counter').length, next: document.querySelectorAll('.lab-im-next .lab-im-name').length }; }""")
        check(ans and ans["threat"] == "Spirit" and ans["from"] == 3 and ans["item"] == "Spirit Resilience" and ans["why"] == "Take less spirit damage", f"{tag} biggest threat and its answer ({ans})")
        check(ans and ans["cards"] == 1 and ans["next"] == 1, f"{tag} exactly one counter, and Buy next stays")
        check(page.locator(".lab-im-swap").bounding_box()["height"] >= 44 and page.locator(".lab-im-notnow").bounding_box()["height"] >= 44 and page.locator(".mb-team .mb-slot").first.bounding_box()["height"] >= 44, f"{tag} touch targets at least 44 px")
        check(page.locator(".lab-im-swap").text_content() == "Buy Spirit Resilience next", f"{tag} the counter leads with the action")
        check(page.evaluate("Array.from(document.querySelectorAll('.mb-team .mb-slot-face img')).every(i => i.dataset.art.startsWith('hero-minimap:') && i.src.startsWith('data:image/png;'))"), f"{tag} local minimap head sources")
        # Not now hides that threat; the next one takes its place (one at a time).
        page.locator(".lab-im-notnow").click()
        page.wait_for_function("document.querySelector('.lab-im-threat')?.textContent !== 'Spirit'")
        check(page.locator(".lab-im-counter").count() == 1, f"{tag} Not now shows the next threat, still one card")
        # Buy it next: it becomes Buy next, with the enemy faces as the reason, and the card goes.
        item = page.locator(".lab-im-counter [data-item]").get_attribute("data-item")
        page.locator(".lab-im-swap").click()
        page.wait_for_function(f"document.querySelector('.lab-im-next .lab-im-name')?.textContent === {item!r}")
        check(page.locator(".lab-im-next .lab-im-face").count() >= 1, f"{tag} Buy next shows who the counter is for")
        # Bought: the threat is handled. It does not come back asking for its second answer.
        threat = page.evaluate("document.querySelector('.lab-im-next .lab-im-for span')?.textContent")
        page.locator(".lab-im-bought-main" if width >= 760 else ".lab-im-bought-dock").click()
        page.wait_for_timeout(300)
        shown = page.evaluate("document.querySelector('.lab-im-threat')?.textContent")
        check(shown is None or shown + ":" != threat, f"{tag} a handled threat does not nag ({threat} -> {shown})")
        # Tap the counter art: its details open.
        if page.locator(".lab-im-counter").count():
            page.locator(".lab-im-counter .lab-im-art").click()
            tip = page.locator("#companion-item-tooltip")
            tip.wait_for(state="visible")
            check(tip.locator("h3").text_content() == page.locator(".lab-im-counter [data-item]").get_attribute("data-item"), f"{tag} tapping the answer shows its details")
            page.keyboard.press("Escape")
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
        page.wait_for_timeout(1300)  # "Next up" first, so a double tap records nothing
        check(sheet.locator(".vs-buy.is-next").inner_text().lower() == "i bought it", f"{tag} Buy next becomes I bought it")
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
        # Reset match clears the enemy team too.
        page.locator(".lab-im-more-panel > summary").click()
        page.locator("[data-match-reset]").click()
        page.locator(".pol-confirm .pol-c-ok").click()
        page.wait_for_function("document.querySelectorAll('.mb-team .mb-slot.is-on').length === 0")
        check(page.locator(".lab-im-next").count() == 1 and page.locator(".lab-im-counter").count() == 0, f"{tag} Reset match clears the enemy team and keeps Buy next")
        # Overview is last and keeps the hero's tip against opponents.
        page.evaluate("go('hero/haze/overview')")
        page.wait_for_function("profileTab === 'overview'")
        check(page.locator("#profile h2", has_text="When Haze struggles").is_visible() and page.locator(".vs-panel h2", has_text="Playing against Haze").is_visible(), f"{tag} Overview has the hero's own tip and how to play against them")
        page.evaluate("go('hero/haze/counters')")
        page.wait_for_function("profileTab === 'builds'")
        check(True, f"{tag} old Counters links open Builds")
        # Playtest rounds 5 to 8. New match from Home: you, then them, then your first buy, with nothing left over.
        page.evaluate("CompanionQuickBuy.buy(H.get('abrams'), CompanionQuickBuy.plan(H.get('abrams'))[0])")
        start = page.evaluate("CompanionQuickBuy.plan(H.get('abrams'))")
        page.evaluate("location.hash = '#home'")
        page.locator("#home .vs-open", has_text="New match").click()
        page.locator("dialog[open] .lab-plate[data-hero=abrams]").click()
        page.locator("#ux-team").wait_for(state="visible")
        top = "document.querySelector('#ux-team .ux-team-pick[data-hero=calico]').getBoundingClientRect().top"
        before = page.evaluate(top)
        page.evaluate("document.querySelector('#ux-team .ux-team-pick[data-hero=yamato]').click()")
        check(abs(page.evaluate(top) - before) < 2, f"{tag} the hero list stays put when the first pick adds a name row")
        page.evaluate("document.querySelector('#ux-team .ux-team-pick[data-hero=mo-krill]').click()")
        page.locator("#ux-team .ux-dialog-footer button.primary").click()
        page.wait_for_function("location.hash === '#hero/abrams/builds' && document.querySelectorAll('.mb-team .mb-slot.is-on').length === 2")
        check(page.evaluate("CompanionQuickBuy.bought(H.get('abrams')).length") == 0, f"{tag} New match starts with nothing bought")
        # Queue from an enemy's card: a quick second tap records nothing, and Buy next names that enemy.
        double = page.evaluate("""() => { CompanionVersus.open('yamato'); const b = () => document.querySelector('.vs-buy');
          b().click(); const label = b().textContent; b().click(); document.querySelector('#ux-versus').close();
          return [label, CompanionQuickBuy.bought(H.get('abrams')).length]; }""")
        check(double == ["\u2713 Next up", 0], f"{tag} a double tap on Buy next records no purchase ({double})")
        check("Against Yamato" in page.locator(".lab-im-next").inner_text(), f"{tag} Buy next names the enemy it was queued for")
        page.locator("[data-match-reset]").click()
        page.locator(".pol-confirm .pol-c-ok").click()
        page.wait_for_function("document.querySelectorAll('.mb-team .mb-slot.is-on').length === 0")
        check(page.evaluate("CompanionQuickBuy.plan(H.get('abrams'))") == start, f"{tag} Reset match puts the build back in its own order")
        check(not errors, f"{tag} no page errors {errors[:2]}")
        ctx.close()
    # With motion on, the slim hero bar stays at the top of the screen (a leftover transform once trapped it in the page).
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
    page.locator(".lab-hero-sticky.is-on").wait_for(state="attached")
    page.wait_for_timeout(500)
    bar = page.evaluate("document.querySelector('.lab-hero-sticky').getBoundingClientRect().top")
    check(abs(bar) < 2, f"[390] the hero bar stays on screen while scrolling ({bar})")
    ctx.close()
    browser.close()

print(f"\n{len(fails)} failure(s)")
raise SystemExit(1 if fails else 0)
