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
        # Tabs: Abilities, Builds, Overview.
        check(page.locator("#profile .tabbar button").evaluate_all("bs => bs.map(b => b.dataset.tab)") == ["abilities", "builds", "overview"], f"{tag} tabs are Abilities, Builds, Overview")
        # Empty team: one + slot and a short hint; the usual Buy next stays.
        check(page.locator(".mb-team .mb-slot").count() == 1 and page.locator(".mb-threat-hint").is_visible() and page.locator(".mb-next").count() == 1, f"{tag} empty team shows one + slot, a hint and Buy next")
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
        # The answer replaces Buy next: biggest threat -> its item, with a short reason.
        ans = page.evaluate("""() => { const a = document.querySelector('.mb-answer'); return a && {
          threat: a.querySelector('.mb-threat-what b').textContent, from: a.querySelectorAll('.mb-threat-src .mb-face').length,
          item: a.querySelector('.mb-answer-card [data-item]').dataset.item, why: a.querySelector('.mb-answer-card .mb-effect')?.textContent,
          next: document.querySelectorAll('.mb-next').length, line: document.querySelector('.mb-build-line')?.textContent,
          top: a.getBoundingClientRect().top + scrollY, cardW: a.querySelector('.mb-answer-card').getBoundingClientRect().width }; }""")
        check(ans and ans["threat"] == "Spirit" and ans["from"] == 3 and ans["item"] == "Spirit Resilience" and ans["why"] == "Take less spirit damage", f"{tag} biggest threat and its answer ({ans})")
        check(ans["next"] == 0 and "Your build" in ans["line"] and "Next" in ans["line"], f"{tag} the build shrinks to one line with the next item")
        also = page.locator(".mb-also-item")
        names = also.evaluate_all("bs => bs.map(b => b.querySelector('.mb-also-name').textContent)")
        check(len(names) >= 2 and "Healing" in names and "Stuns" in names, f"{tag} the other threats are one tap away ({names})")
        check(all(b["height"] >= 44 for b in also.evaluate_all("bs => bs.map(b => b.getBoundingClientRect())")) and page.locator(".mb-team .mb-slot").first.bounding_box()["height"] >= 44, f"{tag} touch targets at least 44 px")
        # Native icons and local minimap heads must render in the offline build.
        check(page.locator(".mb-threat-ring .mb-native-glyph").is_visible(), f"{tag} native threat glyph")
        check(page.locator(".mb-threat-ring .mb-fallback-glyph").is_hidden(), f"{tag} fallback glyph hidden")
        check(page.evaluate("Array.from(document.querySelectorAll('.mb-team .mb-slot-face img')).every(i => i.dataset.art.startsWith('hero-minimap:') && i.src.startsWith('data:image/png;'))"), f"{tag} local minimap head sources")
        page.evaluate("document.documentElement.classList.add('art-disabled')")
        check(page.locator(".mb-threat-ring .mb-native-glyph").is_hidden() and page.locator(".mb-threat-ring .mb-fallback-glyph").is_visible(), f"{tag} art disabled fallback")
        page.evaluate("document.documentElement.classList.remove('art-disabled')")
        # Tap Healing: it becomes the main answer, and stays after a reload.
        also.filter(has_text="Healing").click()
        page.wait_for_function("document.querySelector('.mb-threat-what b')?.textContent === 'Healing'")
        check(page.locator(".mb-answer-card [data-item]").get_attribute("data-item") == "Healbane", f"{tag} tapping a threat makes it the main answer")
        page.reload()
        page.locator(".mb-answer").wait_for()
        check(page.locator(".mb-threat-what b").text_content() == "Healing", f"{tag} the chosen threat is remembered")
        # Marking the answer owned moves on to the next item for that threat.
        page.locator(".mb-answer-card .mb-toggle").click()
        page.wait_for_function("document.querySelector('.mb-answer-card [data-item]')?.dataset.item === 'Toxic Bullets'", timeout=4000)
        check(True, f"{tag} owning the answer suggests the next item for it")
        # Tap the card: its details open (click-only, like the build cards).
        page.locator(".mb-answer-card .mb-open").click()
        tip = page.locator("#companion-item-tooltip")
        tip.wait_for(state="visible")
        check(tip.locator("h3").text_content() == "Toxic Bullets", f"{tag} tapping the answer shows its details")
        page.keyboard.press("Escape")
        # Change the team: tap any face, tap Paige off, Done. Cancel changes nothing.
        page.locator(".mb-team .mb-slot.is-on").nth(1).click()
        team_picker(page, ["Paige"])
        page.wait_for_function("document.querySelectorAll('.mb-team .mb-slot.is-on').length === 2")
        page.locator(".mb-team .mb-slot.is-on").first.click()
        team_picker(page, ["Haze", "Wraith"], done=False)
        check(page.locator(".mb-team .mb-slot.is-on").count() == 2, f"{tag} Cancel leaves the team as it was")
        # A full team: six picks, then the rest are disabled.
        page.locator(".mb-team .mb-slot").first.click()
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
        page.locator("[data-match-reset]").click()
        page.locator(".pol-confirm .pol-c-ok").click()
        page.wait_for_function("document.querySelectorAll('.mb-team .mb-slot.is-on').length === 0")
        check(page.locator(".mb-next").count() == 1, f"{tag} Reset match clears the enemy team and brings back Buy next")
        # Overview is last and keeps the hero's tip against opponents.
        page.evaluate("go('hero/haze/overview')")
        page.wait_for_function("profileTab === 'overview'")
        check(page.locator("#profile h2", has_text="Against opponents").is_visible(), f"{tag} Overview keeps the tip against opponents")
        page.evaluate("go('hero/haze/counters')")
        page.wait_for_function("profileTab === 'builds'")
        check(True, f"{tag} old Counters links open Builds")
        check(not errors, f"{tag} no page errors {errors[:2]}")
        ctx.close()
    browser.close()

print(f"\n{len(fails)} failure(s)")
raise SystemExit(1 if fails else 0)
