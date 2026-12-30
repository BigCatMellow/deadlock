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
        # A favorite and a couple of playtests, so the picker shows stars and how heroes felt.
        ctx.add_init_script("""if(!sessionStorage.getItem('tb-seeded')){sessionStorage.setItem('tb-seeded','1');
          const t=(hero,r,i)=>({id:'t'+i,hero,ratings:[r,r,r,r,r],notes:'',date:'x'});
          localStorage.setItem('deadlock-companion-v2',JSON.stringify({version:2,favorites:['dynamo'],recent:[],trials:[t('dynamo',8,1),t('kelvin',4,2)]}))}""")
        ctx.route("http**://**/*", lambda r: r.abort())
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        tag = f"[{width}]"
        page.goto(HTML + "#team")
        page.locator("#team .tb-board").wait_for()
        # Cinematic is the default (owner decision 2026-12-15); the compact checks below switch to it.
        check(not page.locator("#team").evaluate("e=>e.classList.contains('lab-team-compact')"), f"{tag} cinematic is default")
        page.get_by_role("button", name="Compact", exact=True).click()
        check(page.locator('#nav a[data-nav="team"]').count() == 1, f"{tag} Team builder is in the nav")
        check(page.locator("#team .tb-side").count() == 2 and page.locator("#team .tb-strip.is-empty").count() == 12, f"{tag} two empty teams of six")
        def check_icons(state, minimum=1):
            fill = page.locator("#team .tb-card:not(.is-enemy) .tb-add-face")
            check(fill.count() >= minimum and fill.evaluate_all("""buttons => buttons.every((b,i) => {
              const box = b.getBoundingClientRect();
              const gap = i && buttons[i-1].parentElement === b.parentElement ? box.left - buttons[i-1].getBoundingClientRect().right : 3;
              return gap >= 2 && gap <= 4 && box.height >= 44 &&
                [b, b.querySelector('.hero-art')].every(node => {
                  const s = getComputedStyle(node);
                  return s.borderRadius === '0px' && s.borderTopWidth === '0px';
                });
            })"""), f"{tag} {state} icons without frames with small gaps and full tap targets")

        check(page.locator("#team").evaluate("e=>e.classList.contains('lab-team-compact')"), f"{tag} compact view on after choosing it")
        page.get_by_role("button", name="Cinematic", exact=True).click()
        # Existing cinematic regression remains required.
        # Your team: Haze, Wraith, Vindicta (all gun, no healer).
        page.locator("#team .tb-side").first.locator(".tb-strip").first.click()
        team_picker(page, ["Haze", "Wraith", "Vindicta"])
        mine = page.locator("#team .tb-side").first.locator(".tb-strip[data-hero]")
        check(mine.evaluate_all("s => s.map(x => x.dataset.hero)") == ["haze", "wraith", "vindicta"], f"{tag} your team is saved in pick order")
        check(mine.first.locator(".tb-fig").count() == 1 and mine.first.locator(".tb-role").inner_text().strip().lower() == "diver", f"{tag} strip shows the figure and role")
        check(mine.locator('img[data-art^="hero-icon:"]').count() == 0, f"{tag} VS portraits stay unchanged")
        check(page.locator('#team .tb-card:not(.is-enemy) .tb-face img[data-art^="hero-minimap:"]').count() > 0, f"{tag} suggestions use outlined minimap icons")
        if width == 1280:
            for screen, height in [(1920,1080), (2560,1440), (3840,2160)]:
                page.set_viewport_size({"width":screen,"height":height})
                page.evaluate("() => document.fonts.ready")
                metrics = page.evaluate("""() => {
                  const box = s => document.querySelector(s).getBoundingClientRect();
                  const card = box('#team .tb-pic'), empty = box('#team .is-enemy .tb-strip');
                  const vs = box('#team .tb-vs');
                  return [box('.layout').width,box('#nav').left,box('#nav').width,box('#team .tb-board').width,
                          card.width,card.height,Math.abs(card.top-empty.top),
                          Math.abs(vs.top+vs.height/2-card.top-card.height/2),
                          document.documentElement.scrollWidth <= innerWidth];
                }""")
                layout, rail_left, rail, board, portrait, tall, offset, vs_error, fits = metrics
                print(f"{screen} desktop layout, rail, board, card, alignment: {metrics}")
                check(abs(layout-screen)<2 and abs(rail_left)<1 and fits, f"{screen} desktop rail starts at the left edge and the layout fills the viewport")
                check(abs(board-(layout-rail-2*min(72,max(32,screen*.02))))<3, f"{screen} team workspace uses available width")
                check(offset<2 and vs_error<5, f"{screen} lineups and VS align when one team is empty")
                check(abs(tall/portrait-22/9)<.05, f"{screen} portrait proportions preserved")
                if screen == 2560:
                    check(160 <= portrait <= 180 and 245 <= rail <= 255, "1440p wider portraits and sidebar")
            for w, h, stacked in [(1080,1920,True), (820,1180,True), (1440,900,False)]:
                page.set_viewport_size({"width":w,"height":h})
                page.wait_for_timeout(100)
                below = page.evaluate("() => { const [a,b] = [...document.querySelectorAll('#team .tb-side')].map(x => x.getBoundingClientRect()); return b.top >= a.bottom; }")
                check(below is stacked, f"{w}x{h} teams {'stand on top of each other' if stacked else 'stand side by side'}")
            page.set_viewport_size({"width":width,"height":860})
        check_icons("team needs", 2)
        needs = page.locator("#team .tb-card").first.inner_text().lower()
        check("no healing" in needs and "mostly gun" in needs, f"{tag} gaps: no healing, mostly gun")
        # Picker: suggestions for your team, favorites starred, recent playtests along the bottom.
        page.locator("#team .tb-side").first.locator(".tb-strip").first.click()
        page.locator("#ux-team").wait_for(state="visible")
        # Hero choices are name plates (owner decision 2026-12-14), not round icons.
        page.locator('#ux-team .ux-team-pick.lab-plate').first.wait_for()
        # Each plate's art decodes on its own, so on a slow machine the last ones can arrive well after the first.
        unplated = "[...document.querySelectorAll('#ux-team .ux-team-pick')].filter(b => !(b.classList.contains('lab-plate') && b.querySelector('.lab-plate-closeup') && b.querySelector('.lab-plate-mark'))).map(b => b.dataset.hero)"
        try:
            page.wait_for_function(f"!{unplated}.length", timeout=15000)
        except Exception:
            pass  # reported just below, with the heroes that are missing
        plates = page.locator('#ux-team .ux-team-pick')
        missing = page.evaluate(unplated)
        check(plates.count() >= 30 and not missing, f"{tag} picker shows name plates {missing}")
        sug = page.locator("#ux-team .ux-team-pick.is-suggested")
        check(1 <= sug.count() <= 6 and sug.first.locator(".ux-team-suggest").inner_text().strip().lower() == "suggested", f"{tag} picker frames suggested heroes")
        tiles = page.locator("#ux-team .ux-team-pick").evaluate_all("bs => bs.map(b => b.classList.contains('is-suggested'))")
        check(tiles[:sug.count()] == [True] * sug.count(), f"{tag} suggested heroes come first")
        check(page.locator('#ux-team .ux-team-pick[data-hero="dynamo"] .ux-team-star').count() == 1, f"{tag} favorites carry a star")
        check(page.locator('#ux-team .ux-team-pick[data-hero="dynamo"] .ux-team-feel').inner_text().strip() == "8.0" and page.locator('#ux-team .ux-team-pick[data-hero="kelvin"] .ux-team-feel.is-bad').count() == 1, f"{tag} recent playtests show along the bottom")
        check("suggested" in (page.locator("#ux-team .ux-team-pick.is-suggested").first.get_attribute("aria-label") or ""), f"{tag} suggestion is in the label")
        page.locator("#ux-team .ux-dialog-footer button", has_text="Cancel").click()
        page.locator("#ux-team").wait_for(state="hidden")
        # Tap a face under Your team needs to add that hero.
        face = page.locator("#team .tb-card").first.locator(".tb-add-face").first
        fid = face.get_attribute("data-hero")
        face.click()
        check_icons("after adding a suggestion")
        check(page.locator("#team .tb-side").first.locator(f'.tb-strip[data-hero="{fid}"]').count() == 1, f"{tag} tapping a suggested face adds that hero")
        page.locator("#team .tb-side").first.locator(f'.tb-strip[data-hero="{fid}"]').click()
        page.locator("#ux-team").wait_for(state="visible")
        page.locator(f'#ux-team .ux-team-pick[data-hero="{fid}"]').click()
        page.locator("#ux-team .ux-dialog-footer button", has_text="Done").click()
        page.locator("#ux-team").wait_for(state="hidden")
        # Enemy: Haze is taken by your team.
        page.locator("#team .tb-side.is-enemy .tb-strip").first.click()
        page.locator("#ux-team").wait_for(state="visible")
        haze = page.locator('#ux-team .ux-team-pick[data-hero="haze"]')
        check(haze.is_disabled() and "other team" in haze.inner_text().lower(), f"{tag} heroes on your team are locked in the enemy picker")
        for name in ["Seven", "Paige", "Dynamo"]:
            page.locator("#ux-team .ux-team-pick", has_text=name).first.click()
        page.locator("#ux-team .ux-dialog-footer button", has_text="Done").click()
        page.locator("#ux-team").wait_for(state="hidden")
        portraits = page.locator("#team .tb-strip[data-hero]")
        check(portraits.count() == 6 and portraits.evaluate_all("""cards => cards.every(card => {
          const pic = card.querySelector('.tb-pic');
          const role = pic.querySelector('.tb-role');
          const name = card.querySelector('.tb-name');
          if (!role || !name) return false;
          const p = pic.getBoundingClientRect(), r = role.getBoundingClientRect();
          return r.top >= p.top && r.top < p.top + 5 && r.bottom < p.top + p.height / 2 &&
            role.scrollWidth <= role.clientWidth + 1 && name.getBoundingClientRect().top > p.top + p.height / 2 &&
            card.getAttribute('aria-label').includes(role.textContent);
        })"""), f"{tag} both teams show roles inside the top edge and names below")
        against = page.locator("#team .tb-card.is-enemy")
        check(against.locator('.tb-face img[data-art^="hero-minimap:"]').count() > 0, f"{tag} enemy advice uses outlined minimap icons")
        check(against.locator(".tb-line").count() >= 1 and against.locator(".tb-item").count() >= 1, f"{tag} Against them names threats and an item")
        check(against.locator(".tb-bring .tb-add-face").count() >= 1, f"{tag} Against them offers heroes to bring")
        # Shared with Builds.
        page.goto(HTML + "#hero/haze/planner")
        page.locator(".bp-root").wait_for()
        check(page.locator(".mb-team .mb-slot.is-on").count() == 3, f"{tag} enemy team carries over to Builds")
        page.goto(HTML + "#team")
        page.locator("#team .tb-board").wait_for()
        check(page.locator("#team .tb-side").first.locator(".tb-strip[data-hero]").count() == 3, f"{tag} your team survives a reload")
        page.locator("#team .tb-side").first.locator(".tb-clear").click()
        check(page.locator("#team .tb-side").first.locator(".tb-strip.is-empty").count() == 6, f"{tag} Clear empties your team")
        # Balanced so far, with open slots: still suggests heroes to fill them.
        page.locator("#team .tb-side").first.locator(".tb-strip").first.click()
        team_picker(page, ["Abrams", "Kelvin", "Haze", "Warden"])
        needs = page.locator("#team .tb-card").first
        check("balanced so far" in needs.inner_text().lower() and "2 more to pick" in needs.inner_text().lower() and needs.locator(".tb-add-face").count() >= 1, f"{tag} balanced team still gets suggestions to fill it")
        # Bans: ban Haze (on your team) and Graves; Haze leaves your team, both are locked in pickers and never suggested.
        page.locator("#team .tb-bans .tb-ban.is-empty").click()
        team_picker(page, ["Haze", "Graves"])
        check(page.locator("#team .tb-bans .tb-ban[data-hero]").count() == 2, f"{tag} bans show as crossed-out faces")
        check(page.locator('#team .tb-side').first.locator('.tb-strip[data-hero="haze"]').count() == 0, f"{tag} banning a picked hero takes them off the team")
        check(page.locator('#team .tb-add-face[data-hero="graves"], #team .tb-add-face[data-hero="haze"]').count() == 0, f"{tag} banned heroes are never suggested")
        page.locator("#team .tb-side.is-enemy .tb-clear", has_text="Edit").click()
        page.locator("#ux-team").wait_for(state="visible")
        g = page.locator('#ux-team .ux-team-pick[data-hero="graves"]')
        check(g.is_disabled() and "banned" in g.inner_text().lower(), f"{tag} banned heroes are locked in the team picker")
        page.locator("#ux-team .ux-dialog-footer button", has_text="Cancel").click()
        page.locator("#ux-team").wait_for(state="hidden")
        page.locator("#team .tb-bans .tb-clear").click()
        check(page.locator("#team .tb-bans .tb-ban[data-hero]").count() == 0, f"{tag} Clear empties the bans")
        page.locator("#team .tb-side").first.locator(".tb-clear").click()
        page.locator("#team .tb-side").first.locator(".tb-strip").first.click()
        team_picker(page, ["Haze"])
        check_icons("fill", 2)
        # Phone: stacked; desktop: side by side.
        sides = page.locator("#team .tb-side")
        a, b = sides.nth(0).bounding_box(), sides.nth(1).bounding_box()
        check((b["y"] > a["y"] + a["height"] - 5) if width < 700 else (b["x"] > a["x"] + a["width"]), f"{tag} {'stacked' if width < 700 else 'left vs right'}")
        check(page.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"{tag} no sideways scroll")
        small = page.locator("#team button:visible").evaluate_all("bs => bs.filter(b => b.getBoundingClientRect().height < 32).map(b => b.className)")
        check(not small, f"{tag} buttons are big enough {small}")
        # Playtest round 4: the picker opens at the top, the next step is on screen, and an enemy's page leads back to yours.
        page.locator("#team .tb-side").first.locator(".tb-strip").first.click()
        page.locator("#ux-team").wait_for(state="visible")
        page.evaluate("document.querySelector('#ux-team').scrollTop = 700")
        page.locator("#ux-team .ux-dialog-footer button", has_text="Cancel").click()
        page.locator("#team .tb-side.is-enemy .tb-clear", has_text="Edit").click()
        page.locator("#ux-team").wait_for(state="visible")
        check(page.evaluate("document.querySelector('#ux-team').scrollTop") == 0, f"{tag} team picker opens at the top of the list")
        page.locator("#ux-team .ux-dialog-footer button.primary").click()
        page.locator("#ux-team").wait_for(state="hidden")
        check(page.locator("#team .tb-quick").evaluate("q => { const r = q.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight - (innerWidth < 760 ? 76 : 0); }"), f"{tag} Watch out for is on screen after Done")
        enemy = page.locator("#team .tb-side.is-enemy .tb-strip[data-hero]").first.get_attribute("data-hero")
        page.evaluate(f"CompanionUX.goTo('hero/{enemy}')")
        page.locator("#profile .vs-back").wait_for()
        page.wait_for_timeout(600)
        tabs = "document.querySelector('#profile .tabbar').getBoundingClientRect().top"
        # Tabs a little below the top, clear of the sticky bar; clicked by script, because a Playwright click may scroll first.
        page.evaluate("scrollTo({top: scrollY + document.querySelector('#profile .tabbar').getBoundingClientRect().top - 200, behavior: 'instant'})")
        before = page.evaluate(tabs)
        page.evaluate("document.querySelector('#profile .tabbar [data-tab=\"overview\"]').click()")
        page.wait_for_timeout(700)
        check(page.evaluate(tabs) <= before + 5, f"{tag} changing tab does not jump back up to the poster ({before} to {page.evaluate(tabs)})")
        page.locator("#profile .vs-back").click()
        page.wait_for_function("location.hash.endsWith('/planner') && !document.querySelector('.vs-back')")
        check(enemy not in page.evaluate("location.hash"), f"{tag} an enemy's page leads back to your own build")
        check(not errors, f"{tag} no page errors {errors[:2]}")
        ctx.close()
    browser.close()

print(f"\n{len(fails)} failure(s)")
raise SystemExit(1 if fails else 0)
