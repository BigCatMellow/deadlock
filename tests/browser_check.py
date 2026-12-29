"""Browser regression smoke checks for the built companion.
Run: pip install playwright; python -m playwright install chromium; python tests/browser_check.py
External requests are blocked so this also exercises offline fallbacks.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import json
import re
import os

HTML = (Path(__file__).resolve().parents[1] / "dist" / "Deadlock_Companion.html").as_uri()
ROUTES = ["home", "heroes", "weapons", "hero/wraith", "hero/wraith/builds", "items", "compare", "tracker", "learn"]

# The colour behind the page you are on: the strip of worn paper (paper-strip.js), or the plain block without it.
PAPER = """e => { const face = e.closest("nav").querySelector(".paper-slip:not([hidden]) .face");
  return face ? getComputedStyle(face).fill : getComputedStyle(e).backgroundColor; }"""


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    for width, height in [(1440, 900), (390, 844)]:
        ctx = browser.new_context(viewport={"width": width, "height": height}, reduced_motion="reduce", accept_downloads=True)
        ctx.add_init_script("window.CompanionSplash={settingsRow(){},stub:true}")  # keep the startup splash out of the way; it has its own check (touching localStorage here races reloads)
        ctx.route("http**://**/*", lambda r: r.abort())
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.add_init_script("""() => {
            window.legacyFrames = [];
            function frame() {
                const b = document.querySelector("#home .hero-banner .primary");
                if (b && getComputedStyle(document.body).visibility === "visible" &&
                    Number(getComputedStyle(document.body).opacity) > 0) {
                    const color = getComputedStyle(b).backgroundColor;
                    if (color !== "rgb(229, 219, 196)") window.legacyFrames.push(color);
                }
                if (document.readyState === "loading") requestAnimationFrame(frame);
            }
            requestAnimationFrame(frame);
        }""")
        page.goto(HTML + "#home")
        assert not page.evaluate("window.legacyFrames"), page.evaluate("window.legacyFrames")
        assert not page.evaluate("document.documentElement.classList.contains('companion-booting')")
        assert page.locator("#home .hero-banner .primary").evaluate("(e)=>getComputedStyle(e).backgroundColor") == "rgb(229, 219, 196)"
        assert page.locator("head style[data-fx]").count() == 0
        page.wait_for_function("Boolean(window.CompanionUX)")
        # Every hero opens as the full-page poster (owner pick 2026-12-21); the checks below are
        # about the normal banner, which the poster hides, so switch the poster off after this.
        page.evaluate("location.hash = '#hero/wraith'")
        page.locator("#profile .hp-poster .hp-mark").wait_for(state="visible")
        assert page.locator("#profile .hp-poster .hp-disc").count() == 4
        assert page.locator("#profile .profile-head").is_hidden()
        page.evaluate("CompanionHeroPoster.off(); location.hash = '#home'")
        page.wait_for_function("location.hash === '#home'")
        active = page.locator('#nav a[aria-current="page"]').first
        assert active.evaluate("""el => {
          const style = getComputedStyle(el), face = el.closest('nav').querySelector('.paper-slip:not([hidden]) .face');
          return style.backgroundImage === 'none' && (face ? getComputedStyle(face).fill : style.backgroundColor) === 'rgb(229, 219, 196)';
        }"""), "The active sidebar item lies on cream paper"
        footer = page.locator("#workspace > .footer")
        if width > 760:
            page.evaluate("go('team')")
            page.locator("#team .tb-board").wait_for()
            assert footer.evaluate("""element => {
              const rect = element.getBoundingClientRect();
              const side = document.getElementById('nav').getBoundingClientRect();
              return side.left === 0 && rect.bottom <= innerHeight && innerHeight - rect.bottom <= 30;
            }"""), "The footer sits near the viewport bottom on a short page"
        page.evaluate("go('items')")
        page.locator("#itemGrid .ux-shop-tile").first.wait_for()
        assert footer.evaluate("""element => {
          const rect = element.getBoundingClientRect();
          const content = document.getElementById('items').getBoundingClientRect();
          return rect.top >= content.bottom - 1 && rect.bottom > innerHeight &&
            getComputedStyle(element).position !== 'fixed';
        }"""), "The footer follows the shop contents when the page scrolls"
        page.evaluate("go('home')")
        nav = page.locator("#nav" if width > 760 else ".ux-mobile-nav")
        active_nav = nav.locator('[data-nav="home"]')
        inactive_nav = nav.locator('[data-nav="heroes"]')
        expect(active_nav.locator(".ux-nav-art img")).to_be_visible()
        assert active_nav.get_attribute("aria-current") == "page"
        assert active_nav.evaluate(PAPER) == "rgb(229, 219, 196)"
        assert active_nav.locator("img").evaluate("e => !getComputedStyle(e).filter.includes('grayscale')")
        portrait = inactive_nav.locator(".ux-nav-art.is-minimap img")
        expect(portrait).to_be_visible()
        assert portrait.count() == 1
        assert portrait.evaluate("""img => Object.entries(artEmbedded).some(([key, src]) =>
          key.startsWith('hero-minimap:') && src === img.getAttribute('src'))""")
        portrait_src = portrait.get_attribute("src")
        for navigation in ("#nav", ".ux-mobile-nav"):
            other_layout = page.locator(f'{navigation} [data-nav="heroes"] .ux-nav-art.is-minimap img')
            expect(other_layout).to_have_attribute("src", portrait_src)
        assert portrait.locator("..").evaluate("e => getComputedStyle(e).maskImage") == "none"
        assert not inactive_nav.locator("svg").is_visible()
        outline = "(img) => getComputedStyle(img).filter.split('drop-shadow').length - 1"
        assert portrait.evaluate(outline) == 2
        assert portrait.evaluate("img => getComputedStyle(img).filter.includes('sepia')")
        inactive_nav.click()
        expect(inactive_nav).to_have_attribute("aria-current", "page")
        assert inactive_nav.evaluate(PAPER) == "rgb(229, 219, 196)"
        assert portrait.get_attribute("src") == portrait_src
        assert portrait.evaluate(outline) == 2
        assert not portrait.evaluate("img => getComputedStyle(img).filter.includes('grayscale')")
        navigation_art = (("compare", "Compare heroes", "nav-arrow-east"), ("tracker", "Playtests", "nav-graph"), ("learn", "Learn Deadlock", "nav-learn"))
        if width > 760:
            for key, _, glyph in navigation_art:
                link = nav.locator(f'[data-nav="{key}"]')
                part = link.locator(f'[data-native-glyph="{glyph}"]')
                assert part.is_visible()
                wrapper = part.locator("..")
                assert wrapper.evaluate("e => getComputedStyle(e).maskImage") == "none"
                assert wrapper.evaluate("e => getComputedStyle(e).display") in ("flex", "inline-flex")
                assert not link.locator("svg").is_visible()
            compare_icon = nav.locator('[data-nav="compare"] .ux-nav-glyph')
            assert compare_icon.evaluate("e => getComputedStyle(e).flexDirection") == "column"
            assert compare_icon.locator('[data-native-glyph="nav-arrow-west"]').is_visible()
        else:
            nav.get_by_role("button", name="More").click()
            menu = page.get_by_role("dialog", name="More tools")
            # Compare left More for the Heroes switch (owner decision 2026-12-14).
            for label, glyph in (("Playtests", "nav-graph"), ("Learn", "nav-learn")):
                assert menu.get_by_role("button", name=label, exact=True).locator(f'[data-native-glyph="{glyph}"]').is_visible()
            menu.get_by_role("button", name="Done").click()

        page.evaluate("artSet(false)")
        for route in ROUTES:
            page.evaluate("(r)=>go(r)", route)
            page.wait_for_timeout(180)
            expected = "profile" if route.startswith("hero/") else "heroes" if route=="weapons" else route
            assert page.locator(f".page#{expected}").is_visible(), route
            overflow = page.evaluate("document.documentElement.scrollWidth - innerWidth")
            assert overflow <= 2, f"{width}px {route}: {overflow}px horizontal overflow"
        # Quiet navigation keeps its label, native keyboard action and touch target.
        page.evaluate("go('hero/wraith')")
        back = page.get_by_role('button', name='Hero browser', exact=True)
        assert back.locator('svg[aria-hidden="true"]').count() == 1
        assert back.evaluate("e => e.getBoundingClientRect().height >= 44")
        for light in [False, True]:
            page.evaluate("light => {document.body.classList.toggle('light',light);document.documentElement.classList.toggle('light',light)}", light)
            assert back.evaluate("e => getComputedStyle(e).backgroundColor") == 'rgba(0, 0, 0, 0)'
            assert back.evaluate("e => getComputedStyle(e).textTransform") == "uppercase"
        page.evaluate("document.body.classList.remove('light');document.documentElement.classList.remove('light')")
        back.focus()
        page.keyboard.press('Enter')
        page.wait_for_function("location.hash === '#heroes'")
        page.evaluate("go('compare')")
        pair = page.evaluate("[document.getElementById('compareA').value,document.getElementById('compareB').value]")
        assert page.get_by_role('button', name='Swap heroes', exact=True).count() == 0  # owner decision 2026-12-14
        # Sidebar-only chrome: no top header, search starts in flow then pins at zero.
        def check_sidebar(route, selector, screen_width):
            page.evaluate("(r)=>go(r)", route)
            bar = page.locator(selector)
            bar.wait_for(state="visible")
            assert page.locator("header.top").count() == 0
            brand=page.locator("#nav .ux-sidebar-brand")
            assert brand.count() == 1
            assert brand.evaluate("e=>e.tagName==='DIV' && !e.closest('a,button') && !e.hasAttribute('tabindex') && e.parentElement.firstElementChild===e")
            assert brand.get_attribute("aria-label") == "Deadlock Companion"
            assert page.locator("#nav a[data-nav='home']").count() == 1
            if screen_width>760:
                route_before=page.evaluate("location.hash")
                brand.click()
                assert page.evaluate("location.hash")==route_before
            assert page.locator("#nav .ux-sidebar-tools").count() == 1
            assert page.locator("#nav .ux-sidebar-tools button:visible").count() == (3 if screen_width>760 else 0)
            assert page.locator(".ux-mobile-nav").is_visible() == (screen_width<=760)
            page.evaluate("window.scrollTo({top:0,behavior:'instant'})")
            page.wait_for_function("window.scrollY===0")
            start=bar.evaluate("e=>e.getBoundingClientRect().top")
            assert start>0
            assert bar.evaluate("e=>getComputedStyle(e).position")=="sticky"
            early=max(1,min(5,int(start/2)))
            page.evaluate("(y)=>window.scrollTo({top:y,behavior:'instant'})",early)
            page.wait_for_function("(y)=>Math.abs(window.scrollY-y)<=2",arg=early)
            assert abs(bar.evaluate("e=>e.getBoundingClientRect().top")-(start-early))<=2
            for distance in (int(start+150),int(start+350),int(start+334)):
                page.evaluate("(y)=>window.scrollTo({top:y,behavior:'instant'})",distance)
                page.wait_for_function("(y)=>Math.abs(window.scrollY-y)<=2",arg=distance)
                page.wait_for_function("sel=>Math.abs(document.querySelector(sel).getBoundingClientRect().top)<=2",arg=selector)
                if screen_width<=760:
                    assert bar.evaluate("e=>e.getBoundingClientRect().bottom")<page.locator(".ux-mobile-nav").evaluate("e=>e.getBoundingClientRect().top")
                else:
                    assert abs(page.locator("#nav").evaluate("e=>e.getBoundingClientRect().top"))<=2
                    assert abs(page.locator("#nav").evaluate("e=>e.getBoundingClientRect().height")-height)<=2
                    assert page.locator("#nav").evaluate("e=>e.lastElementChild.classList.contains('ux-sidebar-tools')")
            page.evaluate("window.scrollTo({top:0,behavior:'instant'})")
            page.wait_for_function("window.scrollY===0")
            assert abs(bar.evaluate("e=>e.getBoundingClientRect().top")-start)<=2
        # Heroes has no filter bar: Filters is a title-row button (owner decision 2026-12-16).
        for route,selector in [("items","#items .stickyfilters")]:
            check_sidebar(route,selector,width)
        if width==390:
            page.set_viewport_size({"width":730,"height":height})
            for route,selector in [("items","#items .stickyfilters")]:
                check_sidebar(route,selector,730)
            page.set_viewport_size({"width":width,"height":height})
        def open_utility(name,desktop_selector):
            if width<=760:
                page.locator(".ux-mobile-nav button.lab-more").click()
                page.locator("#ux-more").get_by_role("button",name=name,exact=True).click()
            else:
                page.locator(desktop_selector).click()
        open_utility("Glossary","#nav .dl-glossary-open")
        page.get_by_role("searchbox",name="Search glossary").wait_for()
        page.keyboard.press("Escape")
        page.evaluate("go('heroes')")
        page.locator("#heroGrid .ux-hero").first.wait_for()
        page.evaluate("CompanionUX.setRosterView('gallery')")
        assert page.locator("#heroGrid .ux-hero").count() == 44
        card = page.locator('#heroGrid .ux-hero[data-hero="wraith"]')
        assert card.locator(".ux-card-name").text_content() == "Wraith"
        assert card.locator(".ux-card-portrait").bounding_box()["height"] >= 130
        assert card.locator(".ux-stamps .ux-stamp").count() == 2
        assert card.locator(".ux-stamp.auto").inner_text().lower() == "full auto"
        assert card.locator(".ux-stamp.range").inner_text().lower() == "mid range"
        assert card.locator(".ux-decoline > span").count() == 2
        # All roster labels must remain legible on a single line, with rules yielding first.
        def assert_deco_lines():
            page.wait_for_function("""() => [...document.querySelectorAll('#heroGrid .ux-decoline')].every(row => {
                const bounds = row.getBoundingClientRect();
                const children = [...row.children].map(n=>n.getBoundingClientRect());
                return getComputedStyle(row).flexWrap === 'nowrap' && children.every(b =>
                    b.left >= bounds.left-1 && b.right <= bounds.right+1 &&
                    Math.abs((b.top+b.bottom)/2-(bounds.top+bounds.bottom)/2)<=2);
            })""")
            assert page.locator("#heroGrid .ux-decoline").count() == 44
        assert_deco_lines()
        if width == 390:
            # Exercise an even narrower two-column layout and restore it.
            page.set_viewport_size({"width": 360, "height": height})
            assert_deco_lines()
            compact = page.locator("#heroGrid .ux-decoline[data-deco-compact]")
            assert compact.count() > 0
            assert compact.first.evaluate("e=>getComputedStyle(e,'::before').display") == "none"
            assert compact.first.evaluate("e=>getComputedStyle(e,'::after').display") == "none"
            page.set_viewport_size({"width": width, "height": height})
            assert_deco_lines()
        else:
            assert page.locator("#heroGrid .ux-decoline:not([data-deco-compact])").count() > 0
        assert card.locator(".ux-stamp.auto").evaluate("(e)=>getComputedStyle(e).borderLeftWidth") == "2px"
        # The play-style line uses the same condensed uppercase type as the hero banner.
        deco_style = card.locator(".ux-decoline").evaluate("(e)=>{const s=getComputedStyle(e);return [s.fontFamily,s.textTransform]}")
        assert not deco_style[0].startswith("Georgia") and deco_style[1] == "uppercase", deco_style
        # Every card in a row has the same height.
        assert page.evaluate("""()=>{const rows={};for(const c of document.querySelectorAll('#heroGrid .ux-hero')){const r=c.getBoundingClientRect();(rows[Math.round(r.top)]??=[]).push(r.height)}return Object.values(rows).every(v=>Math.max(...v)-Math.min(...v)<=1.5)}""")
        assert card.evaluate("(e)=>getComputedStyle(e,'::before').display") == "none"
        assert card.evaluate("(e)=>getComputedStyle(e).borderLeftWidth") == "1px"
        assert card.locator(".ux-mix").bounding_box()["height"] == 6
        assert card.locator(".ux-mix [style]").count() == 3
        assert card.locator(".ux-card-portrait img").get_attribute("data-art") == "roster:hero:wraith"
        assert card.locator(".ux-card-name").evaluate("(e)=>getComputedStyle(e).textTransform") == "uppercase"
        # No Quick view / Quick Buy buttons on gallery cards (owner, 2026-12-21); the card is in the hero's colour.
        assert card.locator(".ux-hero-actions").count() == 0
        assert card.evaluate("(e)=>e.classList.contains('has-accent')")
        assert card.locator(".star").bounding_box()["width"] >= 44
        columns = page.locator("#heroGrid").evaluate("(e)=>getComputedStyle(e).gridTemplateColumns.split(' ').length")
        assert columns >= (4 if width == 1440 else 2), columns
        # Wraith is a default favorite. Normalize the initial state before testing both transitions.
        if card.locator(".star").get_attribute("aria-pressed") == "true":
            card.locator(".star").click()
        assert card.locator(".star").get_attribute("aria-pressed") == "false"
        page.mouse.move(0, 0)
        # The star sits in a notch cut into the portrait's top-right corner: card-coloured, no border.
        assert card.locator(".star").evaluate("e=>getComputedStyle(e).backgroundColor") == card.evaluate("e=>getComputedStyle(e).backgroundColor")
        assert card.locator(".star").evaluate("e=>getComputedStyle(e).opacity") == "1"
        assert card.locator(".star").evaluate("e=>getComputedStyle(e).borderTopWidth") == "0px"
        assert card.locator(".star").evaluate("""e=>{const s=e.getBoundingClientRect(),p=e.parentElement.querySelector('.ux-card-portrait').getBoundingClientRect();return Math.abs(s.top-p.top)<=1&&Math.abs(s.right-p.right)<=1}""")
        assert card.locator(".star").bounding_box()["height"] >= 44
        card.locator(".star").click()
        assert card.locator(".star").get_attribute("aria-pressed") == "true"
        page.mouse.move(0, 0)
        assert card.locator(".star").evaluate("e=>getComputedStyle(e).color") == "rgb(255, 197, 107)"
        page.evaluate("go('home')")
        page.locator('#homeHeroes .ux-hero[data-hero="wraith"]').wait_for()
        # Home's "Your heroes" cards are the same cards as the roster: same look, piece by piece.
        STYLE = """e=>{const q=(s)=>e.querySelector(s),c=(n,p)=>n?getComputedStyle(n)[p]:null;return {
          star:[c(q('.star'),'backgroundColor'),c(q('.star'),'borderTopWidth'),c(q('.star'),'width'),c(q('.star'),'color')],
          deco:[c(q('.ux-decoline'),'fontFamily'),c(q('.ux-decoline'),'textTransform'),c(q('.ux-decoline'),'height')],
          stamp:[c(q('.ux-stamp'),'fontFamily'),c(q('.ux-stamp'),'borderTopWidth')],
          card:[c(e,'borderRadius'),c(e,'paddingTop'),c(q('.ux-card-stage'),'borderRadius')],
          name:q('.ux-card-name .hero-name-img')?.getBoundingClientRect().height>0}}"""
        home_card = page.locator('#homeHeroes .ux-hero[data-hero="wraith"]')
        page.wait_for_function("document.querySelector('#homeHeroes .ux-hero[data-hero=wraith] .hero-name-img.ready')")
        home_style = home_card.evaluate(STYLE)
        page.evaluate("go('heroes')")
        page.wait_for_function("document.querySelector('#heroGrid .ux-hero[data-hero=wraith] .hero-name-img.ready')")
        roster_style = card.evaluate(STYLE)
        assert home_style == roster_style, (home_style, roster_style)
        card.locator(".ux-hero-open").click()
        page.wait_for_function("location.hash === '#hero/wraith'")
        # Opening a hero lands on Abilities, the first of three tabs in one row (Counters
        # became part of Builds; Overview is last).
        page.wait_for_function("profileTab === 'abilities'")
        # Four tabs since the Build planner moved into the hero page (owner decision 2026-12-16).
        assert page.locator("#profile .tabbar:not(.lab-hero-sticky-tabs) button").evaluate_all("bs => bs.map(b => b.dataset.tab)") == ["abilities","planner","builds","overview"]
        assert page.locator("#profile .tabbar:not(.lab-hero-sticky-tabs) button[aria-pressed='true']").get_attribute("data-tab") == "abilities"
        assert len(set(round(b["y"]) for b in [page.locator("#profile .tabbar:not(.lab-hero-sticky-tabs) button").nth(i).bounding_box() for i in range(4)])) == 1
        # The tabs share the full width equally.
        bar = page.locator("#profile .tabbar:not(.lab-hero-sticky-tabs)").bounding_box()
        boxes = [page.locator("#profile .tabbar:not(.lab-hero-sticky-tabs) button").nth(i).bounding_box() for i in range(4)]
        widths = [b["width"] for b in boxes]
        # The hero-colour theme spaces the tabs apart, so measure the span, not the sum.
        span = boxes[3]["x"] + boxes[3]["width"] - boxes[0]["x"]
        assert max(widths) - min(widths) < 1.5 and span > bar["width"] - 8, (widths, bar)
        page.evaluate("go('hero/wraith/builds')")
        page.locator(".mb-root").wait_for()
        assert page.locator("#profile .profile-head .hero-art img").get_attribute("data-art") == "profile:wraith"
        page.evaluate("go('hero/wraith')")
        page.locator("#profile .profile-illustration").wait_for(state="attached")
        assert page.locator("#profile .profile-illustration img").get_attribute("data-art") == "profile:wraith"
        # Shared banner contract: use the abilities layout on every hero tab.
        for artwork in (False, True):
            page.evaluate("enabled=>artSet(enabled)", artwork)
            sizes = []
            for tab in ("abilities", "builds", "overview"):
                page.evaluate("tab=>go('hero/wraith/'+tab)", tab)
                page.wait_for_function("tab=>currentHero?.id==='wraith' && profileTab===tab", arg=tab)
                header = page.locator("#profile .profile-head.proto-profile")
                header.wait_for(state="visible")
                assert header.locator(".profile-illustration img").get_attribute("data-art") == "profile:wraith"
                assert header.locator(".proto-abilities button:visible").count() == 4  # in-game splash ability discs
                assert header.locator("[data-fx='city-dossier-label']").count() == 0
                assert "Character dossier" not in header.inner_text()
                assert not header.evaluate("e=>e.classList.contains('zip-dossier-header')")
                assert page.locator("#profile").get_attribute("data-city-mode") == "immersive"
                bounds = header.bounding_box()
                sizes.append((bounds["width"], bounds["height"]))
            assert all(abs(w-sizes[0][0]) <= 2 and abs(h-sizes[0][1]) <= 2 for w,h in sizes), (width, artwork, sizes)
        page.evaluate("artSet(false)")
        page.evaluate("go('hero/wraith/overview')")
        # ZIP 4 profile/navigation adaptation.
        page.locator("#profile .proto-profile").wait_for()
        assert page.locator("#profile .proto-stamps .proto-stamp").count() == 2
        assert page.locator("#profile .profile-head [data-fx='scene-roles']").count() == 0
        # In-game splash look: official role tags as stickers in the hero's accent colour.
        stickers = page.locator("#profile .proto-copy > .dc-stickers .dc-sticker")
        assert stickers.all_text_contents() == page.evaluate("currentHero.gameTags"), stickers.all_text_contents()
        assert page.evaluate("getComputedStyle(document.querySelector('#profile')).getPropertyValue('--hero-accent').trim()") == page.evaluate("currentHero.accent")
        assert "saturate(0.74)" in page.locator("#profile .profile-head .hero-art img").evaluate("(e)=>getComputedStyle(e).filter")
        assert page.evaluate("getComputedStyle(document.body).getPropertyValue('--bg').trim()") == "#191918"
        assert page.evaluate("new Set(['--orange','--green','--purple'].map(k=>getComputedStyle(document.body).getPropertyValue(k))).size") == 3
        assert page.locator("#profile .profile-head [data-fx='city-dossier-role']").count() == 0
        # Banner: name logo, role tag stickers, ability discs; the role line moved to Overview > Playstyle.
        assert page.locator("#profile .profile-head .proto-role").count() == 0
        assert page.locator("#profile .proto-copy").evaluate("""e => {
            const kids = [...e.children].filter(n => !n.hidden && getComputedStyle(n).display !== 'none');
            const title = kids.findIndex(n => n.tagName === 'H1');
            return title >= 0 && kids[title+1]?.classList.contains('dc-stickers') && kids[title+2]?.classList.contains('proto-abilities');
        }""")
        role = page.locator("#profile .zip-dossier-play > .zip-play-role")
        assert role.count() == 1 and role.is_visible()
        assert role.text_content() == page.evaluate("currentHero.role")
        # Ink stamps straddle the portrait's base line (their middle within 4px of its bottom edge).
        page.evaluate("artSet(true)")
        page.locator("#profile .profile-head > .hero-art.large").wait_for(state="visible")
        assert page.evaluate("""() => {
            const art = document.querySelector('#profile .profile-head > .hero-art.large');
            const box = document.querySelector('#profile .profile-head > .proto-stamp-base');
            const stamps = box?.querySelector('.proto-stamps');
            if (!art || !stamps) return false;
            if (getComputedStyle(art).display === 'none') return true; // artwork off: no portrait to sit on
            const a = art.getBoundingClientRect(), b = box.getBoundingClientRect(), s = stamps.getBoundingClientRect();
            return Math.abs(b.bottom - (a.top + a.height/2 + art.offsetHeight/2)) <= 4 &&
                Math.abs((s.top + s.bottom)/2 - b.bottom) <= 4;
        }""")
        page.evaluate("artSet(false)")
        assert page.locator("#profile .profile-head .proto-abilities button:visible").count() == 4
        dossier = page.locator("#profile .proto-overview")
        dossier.locator(".zip-dossier-abilities").wait_for()
        assert dossier.locator(".zip-ability-entry").count() == 4
        assert dossier.locator(".zip-ability-entry h3").all_text_contents() == page.evaluate("currentHero.abilities.map(a=>a.name)")
        assert dossier.locator(".zip-ability-entry p").all_text_contents() == page.evaluate("currentHero.abilities.map(a=>a.effect)")
        assert dossier.locator(".zip-dossier-loop p").text_content() == page.evaluate("currentHero.loop")
        assert dossier.locator('.zip-shot-schematic svg[role="img"]').count() == 1
        assert dossier.locator('.zip-build-graphic circle').count() == 3
        assert dossier.locator('.zip-build .bar').count() == 0, "build percentages must appear only once"
        assert not dossier.locator('.zip-gun-details').evaluate('e => e.open')
        dossier.locator('.zip-gun-details summary').click()
        assert dossier.locator(".zip-gun .gun-table").is_visible()
        role_labels = dossier.locator(".zip-role-label")
        gun_labels = dossier.locator(".zip-gun-label")
        assert role_labels.count() == page.evaluate("currentHero.tags.length")
        assert gun_labels.count() == 5
        assert role_labels.locator("svg").count() == role_labels.count()
        assert gun_labels.locator("svg").count() == gun_labels.count()
        assert dossier.locator("[data-tag], [data-gun]").count() == 0
        route_before = page.evaluate("location.hash")
        for label in (role_labels.first, gun_labels.first):
            label.click()
            assert page.evaluate("location.hash") == route_before
            assert page.locator("#profile").is_visible()
        assert "Tap a label" not in dossier.locator(".zip-gun").inner_text()
        assert dossier.locator(".zip-gun .zip-weapon-note").count() == 0
        assert dossier.locator(".zip-build [data-tab='builds']").is_visible()
        assert dossier.locator(".zip-dossier-mistake").is_visible()
        dossier.locator(".zip-gun-details summary").click()
        gun = dossier.locator(".zip-gun").bounding_box()
        build = dossier.locator(".zip-build").bounding_box()
        if width == 1440:
            assert abs(gun["y"] - build["y"]) <= 2 and build["x"] >= gun["x"] + gun["width"] - 1
            assert abs(gun["height"] - build["height"]) <= 2
        else:
            assert abs(gun["x"] - build["x"]) <= 2 and build["y"] >= gun["y"] + gun["height"] - 1
        assert page.evaluate("document.documentElement.scrollWidth - innerWidth") <= 2
        # No action row under the banner; the favourite star sits in the banner's top-right corner.
        assert page.locator("#profile .proto-actions").count() == 0
        assert page.locator("#profile [data-draft]:visible").count() == 0
        star = page.locator("#profile .profile-head > .star[data-star='wraith']")
        assert star.is_visible()
        box, head = star.bounding_box(), page.locator("#profile .profile-head").bounding_box()
        assert box["height"] >= 44 and box["width"] >= 44
        assert head["x"] + head["width"] - (box["x"] + box["width"]) <= 24 and box["y"] - head["y"] <= 24
        star.focus()
        page.keyboard.press("Tab")
        page.keyboard.press("Shift+Tab")
        assert star.evaluate("(e)=>document.activeElement === e && e.matches(':focus-visible')")
        star.evaluate('(e)=>e.blur()')
        page.locator("#profile .tabbar:not(.lab-hero-sticky-tabs) [data-tab='abilities']").click()
        page.locator("#profile .proto-ability-panel").wait_for()
        assert page.locator("#profile .proto-ability-panel .ability").count() == 4
        assert page.locator("#profile .proto-ability-cards :is(.itembtn,.ab-back,.ab-toggle,.ab-inner)").count()==0
        assert page.evaluate("document.documentElement.scrollWidth - innerWidth") <= 2
        # Representative full card layouts, including art-off text fallback.
        for hero in ("wraith", "haze", "victor", "deadman-danny", "sinclair"):
            page.evaluate("(h)=>go('hero/'+h+'/abilities')", hero)
            page.wait_for_function("(h)=>currentHero?.id===h && profileTab==='abilities'", arg=hero)
            rows=page.locator("#profile .proto-ability-cards .ability")
            rows.first.wait_for()
            assert rows.count()==4
            assert rows.locator(".proto-ability-detail").evaluate_all("nodes=>nodes.map(n=>n.dataset.abilitySlot)")==["Ability 01","Ability 02","Ability 03","Ability 04"]
            assert rows.locator(".proto-ability-name").all_text_contents()==page.evaluate("currentHero.abilities.map(a=>a.name)")
            assert rows.locator(".proto-ability-copy p").all_text_contents()==page.evaluate("currentHero.abilities.map(a=>a.effect)")
            # Reference composition: top rule joins left border, the name sits a short
            # line in from the corner, the right rule turns down from the corner, and
            # the cream banner overlaps the reserved lower frame band.
            geometry=rows.evaluate_all("""rows=>rows.map(row=>{
                const art=row.querySelector('.proto-ability-art-field'),icon=row.querySelector('.proto-ability-detail'),banner=row.querySelector('.proto-ability-copy'),caption=row.querySelector('.proto-ability-caption'),name=row.querySelector('.proto-ability-name');
                const a=art.getBoundingClientRect(),i=icon.getBoundingClientRect(),b=banner.getBoundingClientRect(),r=row.getBoundingClientRect(),n=name.getBoundingClientRect(),c=caption.getBoundingClientRect();
                const css=getComputedStyle(art),ink=css.borderLeftColor,band=getComputedStyle(banner),right=getComputedStyle(art,'::after'),top=getComputedStyle(caption,'::before'),tail=getComputedStyle(caption,'::after');
                const near=(x,y)=>Math.abs(x-y)<=2;
                return {check:near(a.left,r.left)&&near(a.right+parseFloat(css.borderLeftWidth),r.right)&&i.width>=44&&near(i.width,i.height)&&Math.abs(i.left+i.width/2-(a.left+parseFloat(css.borderLeftWidth)+(a.width-parseFloat(css.borderLeftWidth))/2))<=2&&
                    near(c.left,a.left)&&near(c.top,a.top)&&parseFloat(top.height)>0&&top.backgroundColor===ink&&
                    parseFloat(right.top)===0&&right.backgroundColor===ink&&tail.backgroundColor===ink&&parseFloat(tail.width)>=8&&
                    n.right<=c.right-parseFloat(tail.width)+1&&n.left>=c.left&&n.width>0&&
                    i.bottom<=b.top+1&&b.left<a.left&&b.right>a.right&&b.top<a.bottom&&b.bottom>=a.bottom-2&&
                    parseFloat(css.borderLeftWidth)>=6&&band.backgroundColor===ink&&band.color!==ink,
                    art:a.toJSON(),icon:i.toJSON(),banner:b.toJSON(),row:r.toJSON(),name:n.toJSON(),caption:c.toJSON(),rightTop:right.top};
            })""")
            assert all(g["check"] for g in geometry), (width,hero,geometry)
            assert rows.evaluate_all("""(rows,desktop)=>{
                const [a,b,c,d]=rows.map(e=>e.getBoundingClientRect());
                return desktop?[b,c,d].every((rect,i)=>Math.abs(rect.top-a.top)<=2&&rect.left>[a,b,c][i].right):
                    [b,c,d].every((rect,i)=>rect.top>[a,b,c][i].bottom);
            }""",width>760)
            assert rows.locator(":is(.itembtn,.ab-back,.ab-toggle,.ab-inner)").count()==0
            assert page.evaluate("document.documentElement.scrollWidth - innerWidth")<=2
        if width > 760:
            layout = page.locator("#profile .proto-ability-cards")
            for desktop_width, columns in ((1080, 2), (2560, 4)):
                page.set_viewport_size({"width": desktop_width, "height": height})
                desktop = layout.evaluate("""grid=>{
                    const style = getComputedStyle(grid);
                    const tracks = style.gridTemplateColumns.split(' ').map(parseFloat);
                    const panel = grid.closest('.proto-ability-panel');
                    const tabs = panel.previousElementSibling;
                    const card = grid.querySelector('.proto-ability-art-field');
                    return {
                        tracks, ratio:getComputedStyle(card).aspectRatio,
                        unused:grid.clientWidth-tracks.reduce((sum,w)=>sum+w,0)-parseFloat(style.columnGap)*(tracks.length-1),
                        edge:panel.getBoundingClientRect().right-tabs.getBoundingClientRect().right
                    };
                }""")
                assert len(desktop["tracks"]) == columns and desktop["ratio"] == "4 / 3", (desktop_width, desktop)
                assert abs(desktop["unused"]) <= 2 and abs(desktop["edge"]) <= 2, (desktop_width, desktop)
            page.set_viewport_size({"width": width, "height": height})
        # Ability details remain accessible without turning the card over.
        page.evaluate("go('hero/wraith/abilities')")
        page.wait_for_function("currentHero?.id==='wraith'")
        ability=page.locator(".proto-ability-detail").first
        ability.scroll_into_view_if_needed()
        page.mouse.move(1,1)
        ability.hover()
        card_tip=page.locator("#companion-item-tooltip")
        page.wait_for_timeout(100)
        assert not card_tip.is_visible()
        card_tip.wait_for(state="visible")
        assert card_tip.locator("h3").text_content()==ability.get_attribute("data-ability-tip")
        assert ability.get_attribute("data-ability-effect") in card_tip.inner_text()
        page.keyboard.press("Escape")
        assert not card_tip.is_visible()
        ability.click()
        card_tip.wait_for(state="visible")
        assert card_tip.locator("h3").text_content()==ability.get_attribute("data-ability-tip")
        assert page.locator(".proto-ability-cards .is-flipped").count()==0
        page.keyboard.press("Escape")
        page.evaluate("go('hero/wraith/abilities')")
        page.locator("#profile .tabbar:not(.lab-hero-sticky-tabs) [data-tab='overview']").click()
        for hero in page.evaluate("heroes.map(h=>h.id)"):
            page.evaluate("(h)=>go('hero/'+h+'/overview')", hero)
            page.wait_for_function("(h)=>currentHero?.id===h", arg=hero)
            overview = page.locator("#profile .proto-overview")
            overview.locator(".zip-dossier-abilities").wait_for()
            assert overview.locator('.zip-weapon-visual').get_attribute('data-fires') == page.evaluate('WF.profile(currentHero).fires')
            assert overview.locator('.zip-weapon-visual').get_attribute('data-aim') == page.evaluate('WF.profile(currentHero).aim')
            assert overview.locator('.zip-shot-schematic svg').get_attribute('aria-label').endswith('not to scale.')
            assert overview.locator('.zip-build .zip-numbers strong').all_text_contents() == page.evaluate('currentHero.ratio.map(v=>v+"%")')
            assert overview.locator('.zip-build .bar').count() == 0
            assert overview.locator('.zip-gun .feel-plain').text_content() == page.evaluate('WF.profile(currentHero).tip')
            assert not overview.locator('.zip-gun-details').evaluate('e=>e.open')
            if os.environ.get('DEADLOCK_CAPTURE_OVERVIEW') == '1' and hero in ('grey-talon','abrams','bebop'):
                page.evaluate('artSet(true)')
                page.wait_for_function("[...document.querySelectorAll('#profile img')].every(i=>!i.getAttribute('src')||i.complete)")
                target=Path('docs/reviews/visual-overview'); target.mkdir(parents=True,exist_ok=True)
                page.locator('#profile').screenshot(path=str(target/f'{hero}-{width}.png'), style='.ux-mobile-nav{visibility:hidden!important}')
                page.evaluate('artSet(false)')
            assert overview.locator(".zip-ability-entry").count() == 4
            assert overview.locator(".zip-ability-entry h3").all_text_contents() == page.evaluate("currentHero.abilities.map(a=>a.name)")
            assert page.locator("#profile .profile-head .proto-abilities button:visible").count() == 4
            assert page.evaluate("document.documentElement.scrollWidth - innerWidth") <= 2
        assert page.locator("#nav .proto-group").count() == 3
        # Register distinct official-format fixture URLs through the actual catalog path.
        assert page.evaluate("""() => {
            const card='https://assets.deadlock-api.com/test/card.png';
            const alt='https://assets.deadlock-api.com/test/selection.png';
            applyHeroAssets([{display_name:'Wraith',images:{icon_hero_card:card,selection_image:alt}}]);
            const roster=artMap.get('hero:wraith'), profile=artMap.get('profile:wraith');
            return roster.indexOf(card)<roster.indexOf(alt) && profile[0]===alt &&
                allArtKeys().includes('profile:wraith') &&
                !safeArtUrl('https://clan.fastly.steamstatic.com/unrelated.png') &&
                !!safeArtUrl(profileReleaseArt.violet);
        }""")
        # Offline fallback preserves an older packed roster image even without a profile asset.
        assert page.evaluate("""() => {
            const key='hero:wraith', old=artEmbedded[key];
            artEmbedded[key]='data:image/png;base64,iVBORw0KGgo=';
            const result=artCandidates('profile:wraith').includes(artEmbedded[key]);
            if(old===undefined)delete artEmbedded[key];else artEmbedded[key]=old;
            return result;
        }""")

        page.evaluate("go('heroes')")
        card.locator(".star").click()
        assert card.locator(".star").get_attribute("aria-pressed") == "false"
        # Exercise the ready-image layout with a local original SVG fixture, not network artwork.
        page.evaluate("""() => {
            document.documentElement.classList.remove('art-disabled');
            const img=document.querySelector('#heroGrid [data-hero="wraith"] .ux-card-portrait img');
            img.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 250"><rect x="30" y="10" width="140" height="230" rx="30" fill="#8855aa"/></svg>');
            img.classList.add('ready');
        }""")
        assert card.locator(".ux-card-portrait img").is_visible()
        assert page.evaluate("document.documentElement.scrollWidth - innerWidth") <= 2
        page.evaluate("artSet(false)")

        assert page.locator(".ux-weapon-panel, .ux-modebar").count() == 0
        assert page.locator("#heroActive").count() == 1
        # The redesigned roster exposes removable selected filters, but choices remain modal.
        page.locator("#filterToggle").click()
        page.locator("#ux-filters").wait_for(state="visible")
        close = page.get_by_role('button', name='Close Filter heroes', exact=True)
        assert close.locator('svg[aria-hidden="true"]').count() == 1
        assert close.evaluate('e => e.getBoundingClientRect().width >= 44 && e.getBoundingClientRect().height >= 44')
        close.locator('svg').click()
        assert not page.locator('#ux-filters').is_visible()
        assert page.locator('#filterToggle').evaluate('e => document.activeElement === e')
        page.locator('#filterToggle').click()
        hero_options = page.locator('#ux-filters .ux-chip-row button')
        assert hero_options.evaluate_all("""buttons => buttons.every(b => {
            const paper = b.querySelector('.paper-pick'); if (paper) paper.style.display = 'none'; // only the label counts, not the torn edge
            const range = document.createRange(); range.selectNodeContents(b);
            const fits = [...range.getClientRects()].filter(r => r.width).length === 1 && b.scrollWidth <= b.clientWidth;
            if (paper) paper.style.display = '';
            return fits;
        })"""), f"{width}px: hero filter label wrapped or overflowed"
        assert page.locator('#ux-filters').evaluate('e => e.scrollWidth <= e.clientWidth')
        hero_filter_format = hero_options.first.evaluate("""e => {
            const s = getComputedStyle(e);
            return [s.font, s.textTransform, s.letterSpacing, s.minHeight, s.padding, s.borderRadius];
        }""")
        page.keyboard.press("Escape")
        assert not page.locator("#ux-filters").is_visible()
        assert page.locator("#filterToggle").evaluate("(e)=>document.activeElement===e")
        # Every source playstyle must be visible, with exact count and matching heroes.
        expected_styles = page.evaluate("Object.fromEntries([...new Set(heroes.flatMap(h=>h.tags))].sort().map(t=>[t,heroes.filter(h=>h.tags.includes(t)).map(h=>h.id).sort()]))")
        assert "lady-geist" in expected_styles["Healing"]
        assert sorted(page.locator("#tagFilter option").evaluate_all("opts=>opts.map(o=>o.value).filter(Boolean)")) == sorted(expected_styles)
        for style, expected_ids in expected_styles.items():
            page.locator("#filterToggle").click()
            hero_filters = page.locator("#ux-filters")
            hero_filters.get_by_role("button", name="Reset", exact=True).click()
            hero_filters.get_by_role("button", name=style+" · "+str(len(expected_ids)), exact=True).click()
            assert page.locator("#tagFilter").input_value() == style
            hero_filters.get_by_role("button", name="Show "+str(len(expected_ids))+" heroes", exact=True).click()
            assert page.locator("#heroGrid [data-hero]").evaluate_all("nodes=>nodes.map(n=>n.dataset.hero).sort()") == expected_ids
        page.locator("#filterToggle").click()
        hero_filters.get_by_role("button", name="Reset", exact=True).click()
        hero_filters.get_by_role("button", name="Show "+str(page.evaluate("heroes.length"))+" heroes", exact=True).click()
        page.evaluate("go('items')")
        assert page.locator(".ux-shop-filter").count() == 0
        page.locator("#itemFilterToggle").click()
        filters = page.locator("#ux-item-filters")
        filters.wait_for(state="visible")
        assert filters.locator('.ux-item-filter-options button').first.evaluate("""e => {
            const s = getComputedStyle(e);
            return [s.font, s.textTransform, s.letterSpacing, s.minHeight, s.padding, s.borderRadius];
        }""") == hero_filter_format, "hero and item filter option formatting differs"
        # Keep every option on one line, including the longest purpose labels.
        assert filters.locator('.ux-item-filter-options button').evaluate_all("""buttons => buttons.every(b => {
            const paper = b.querySelector('.paper-pick'); if (paper) paper.style.display = 'none'; // only the label counts, not the torn edge
            const range = document.createRange(); range.selectNodeContents(b);
            const fits = [...range.getClientRects()].filter(r => r.width).length === 1 && b.scrollWidth <= b.clientWidth;
            if (paper) paper.style.display = '';
            return fits;
        })"""), f"{width}px: item filter label wrapped or overflowed"
        assert filters.evaluate("e => e.scrollWidth <= e.clientWidth"), "item filters overflow horizontally"
        filters.get_by_role("button", name="Weapon", exact=True).click()
        filters.get_by_role("button", name="Tier 1", exact=True).click()
        filters.get_by_role("button", name=re.compile(r"^Show \d+ items$")).click()
        assert not filters.is_visible()
        assert page.locator("#itemColor").input_value() == "Orange"
        assert page.locator("#itemTier").input_value() == "1"
        assert page.locator("#itemFilterToggle").inner_text() == "FILTERS (2)" or page.locator("#itemFilterToggle").text_content() == "Filters (2)"
        assert page.locator("#itemGrid .ux-shop-tier:visible").count() == 1
        assert page.locator("#itemGrid .ux-shop-col:visible").count() == 1
        page.locator("#itemFilterToggle").click()
        filters.get_by_role("button", name="Reset", exact=True).click()
        filters.get_by_role("button", name=re.compile(r"^Show \d+ items$")).click()
        assert page.locator("#itemColor").input_value() == ""
        assert page.locator("#itemTier").input_value() == ""
        page.locator("#itemFilterToggle").click()
        filters.get_by_role("button", name="Weapon", exact=True).click()
        filters.get_by_role("button", name="Fire rate", exact=True).click()
        filters.get_by_role("button", name="Spirit", exact=True).click()
        fire = filters.get_by_role("button", name="Fire rate", exact=True)
        for name, key in [("Fire rate","fire"), ("Ammo / reload","ammo"), ("Stop healing","antiheal")]:
            control = filters.get_by_role("button", name=name, exact=True)
            assert control.locator(f'[data-native-glyph="{key}"][aria-hidden="true"]').count() == 1
        assert filters.get_by_role("button", name="Resistances / defense", exact=True).locator('[data-native-glyph="learn-bullet-resist"]').count() == 1  # in-game icons everywhere (owner 2026-12-14)
        assert fire.is_disabled()
        assert fire.get_attribute("aria-pressed") == "false"
        assert float(fire.evaluate("e => getComputedStyle(e).opacity")) <= 0.5
        assert filters.get_by_role("button", name="Weapon damage", exact=True).is_disabled()
        assert filters.get_by_role("button", name="Any purpose", exact=True).get_attribute("aria-pressed") == "true"
        assert filters.get_by_role("button", name="Ammo / reload", exact=True).is_enabled()
        assert filters.get_by_role("button", name="Spirit damage / power", exact=True).is_enabled()
        filters.get_by_role("button", name="Tier 1", exact=True).click()
        assert filters.get_by_role("button", name="Ammo / reload", exact=True).is_disabled()
        filters.get_by_role("button", name="Reset", exact=True).click()
        assert fire.is_enabled()
        filters.get_by_role("button", name="Lifesteal", exact=True).click()
        filters.get_by_role("button", name=re.compile(r"^Show \d+ items$")).click()
        assert page.locator(".ux-shop-tile").count() == 6
        assert page.locator(".ux-shop-tile").evaluate_all("tiles => tiles.every(t => I.get(t.dataset.itemTip).tags.includes('lifesteal'))")
        page.locator("#itemFilterToggle").click()
        filters.get_by_role("button", name="Reset", exact=True).click()
        filters.get_by_role("button", name=re.compile(r"^Show \d+ items$")).click()
        assert page.locator(".ux-shop-tile").count() == 173
        tile = page.locator('.ux-shop-tile[data-item-tip="Extended Magazine"]:visible')
        tile.scroll_into_view_if_needed()
        page.mouse.move(1, 1)
        tip = page.locator("#companion-item-tooltip")
        # Items tiles have no hover or focus pop-up: clicking selects the item instead.
        tile.hover()
        page.wait_for_timeout(800)
        assert not tip.is_visible(), "Items tile opened a hover pop-up"
        tile.focus()
        page.wait_for_timeout(200)
        assert not tip.is_visible(), "Items tile opened a focus pop-up"
        # Selecting an item lights up its upgrade path and related items; the rest fade.
        page.mouse.move(1, 1)
        tile.click()
        page.wait_for_function("document.getElementById('itemGrid').classList.contains('ux-focus')")
        assert tile.get_attribute("aria-pressed") == "true" and tile.get_attribute("data-rel") == "self"
        lit = page.locator("#itemGrid .ux-shop-tile[data-rel='into']").evaluate_all("ts => ts.map(t => t.dataset.itemTip).sort()")
        assert lit == ["Escalating Resilience", "Titanic Magazine"], lit
        faded = page.locator("#itemGrid .ux-shop-tile:not([data-rel])").first
        assert float(faded.evaluate("e => getComputedStyle(e).opacity")) < 0.5
        panel = page.locator(".ux-rel-panel")
        assert panel.is_visible() and panel.locator("h3").inner_text().lower() == "extended magazine"
        pb = panel.bounding_box(); assert pb["x"] >= 0 and pb["x"] + pb["width"] <= width
        assert not tip.is_visible()
        # One click also flips the card over to what the item does (name band stays, fits without clipping).
        page.wait_for_function("document.querySelector('#itemGrid .ux-shop-tile[data-rel=self]')?.classList.contains('is-flipped')")
        effect = page.evaluate("I.get('Extended Magazine').effect")
        back = tile.locator(".ux-shop-back")
        assert back.is_visible() and tile.locator(".ux-shop-effect").inner_text() == effect
        assert tile.locator(".ux-shop-name").is_visible()
        bb, eb = back.bounding_box(), tile.locator(".ux-shop-effect").bounding_box()
        assert eb["y"] >= bb["y"] - 1 and eb["y"] + eb["height"] <= bb["y"] + bb["height"] + 1, (bb, eb)
        assert tile.get_attribute("aria-describedby") == back.get_attribute("id")
        # Tapping it again turns it back but keeps the connections lit; a third tap flips it again.
        tile.click()
        page.wait_for_timeout(450)
        assert not tile.evaluate("t => t.classList.contains('is-flipped')") and not back.is_visible()
        assert tile.get_attribute("data-rel") == "self" and page.evaluate("document.getElementById('itemGrid').classList.contains('ux-focus')")
        assert page.locator("#itemGrid .ux-shop-tile[data-rel='into']").count() == 2 and panel.is_visible()
        tile.click()
        page.wait_for_timeout(450)
        assert tile.evaluate("t => t.classList.contains('is-flipped')")
        # Details on the picked card opens the full item window (no floating bar: owner decision 2026-12-14).
        tile.locator(".ux-tile-details").click()
        page.locator("#itemDialog").wait_for(state="visible")
        assert page.locator("#itemDialogTitle").text_content() == "Extended Magazine"
        page.locator("#itemDialog [data-close='itemDialog']").first.click()
        page.locator("#itemDialog").wait_for(state="hidden")
        # The connections panel is kept for screen readers only (visually hidden), so it is driven by script clicks.
        assert panel.evaluate("p => p.classList.contains('is-collapsed')")
        panel.locator(".ux-rel-hide").evaluate("e => e.click()")
        assert panel.locator(".ux-rel-groups").is_visible()
        panel.get_by_role("button", name="Titanic Magazine").evaluate("e => e.click()")
        page.wait_for_function("document.querySelector('#itemGrid .ux-shop-tile[data-rel=self]')?.dataset.itemTip === 'Titanic Magazine'")
        assert page.locator("#itemGrid .ux-shop-tile[data-rel='from']").evaluate_all("ts => ts.map(t => t.dataset.itemTip)") == ["Extended Magazine"]
        # Following a connection moves the flip to the new card; the old one turns back.
        assert page.locator("#itemGrid .ux-shop-tile.is-flipped").evaluate_all("ts => ts.map(t => t.dataset.itemTip)") == ["Titanic Magazine"]
        # Hide tucks the list away but keeps the highlights; Show brings it back.
        panel.locator(".ux-rel-hide").evaluate("e => e.click()")
        assert panel.evaluate("p => p.classList.contains('is-collapsed')")
        assert not panel.locator(".ux-rel-groups").is_visible()
        assert page.evaluate("document.getElementById('itemGrid').classList.contains('ux-focus')")
        assert page.locator("#itemGrid .ux-shop-tile[data-rel='from']").count() == 1
        panel.locator(".ux-rel-hide").evaluate("e => e.click()")
        assert panel.locator(".ux-rel-groups").is_visible()
        page.keyboard.press("Escape")
        page.wait_for_function("!document.getElementById('itemGrid').classList.contains('ux-focus') && !document.querySelector('.ux-rel-panel')")
        assert not page.locator("#itemDialog").is_visible()
        tile.focus()
        page.keyboard.press("Tab")
        page.keyboard.press("Shift+Tab")
        page.wait_for_timeout(200)
        assert not tip.is_visible(), "keyboard focus opened a pop-up on an Items tile"
        assert not page.locator("#itemDialog").is_visible()
        page.evaluate("go('items')")
        candidates = page.evaluate("artSet(true); artCandidates('item:extendedmagazine')")
        native = "../docs/wiki/art/game/shop-items/extended-magazine.png"
        legacy = "../docs/wiki/art/game/items/extended-magazine.png"
        assert native in candidates and legacy in candidates
        assert candidates.index(native) < candidates.index(legacy)
        page.evaluate("artSet(false)")
        page.evaluate("go('learn/section-4')")
        page.wait_for_function("location.hash==='#learn/fundamentals-8'")
        page.locator("#fundamentals-8:visible").wait_for()
        assert page.locator("#chapters .chapter").count() == 28
        glyph = page.locator('#chapters [data-native-glyph="m1"][aria-hidden="true"]')
        assert glyph.count() == 1 and "Mouse Button 1" in glyph.evaluate("n=>n.parentElement.textContent")
        # Every supplied diagram has a purpose-built, offline-capable representation.
        assert page.locator("#chapters .hb-visual").count() == 14
        assert page.locator("#chapters .hb-worked-example").count() == 25
        assert page.locator('#chapters img[data-art="city:battlefield"]').count() >= 10
        assert page.locator("#chapters .hb-diagram pre").count() == 0
        assert page.locator("#chapters .hb-map").evaluate_all("nodes=>nodes.every(n=>n.getAttribute('role')==='img' && n.getAttribute('aria-label') && n.getAttribute('viewBox'))")
        diagram_routes = page.locator("#chapters > .chapter").evaluate_all("nodes=>nodes.filter(n=>n.querySelector('.hb-worked-example')).map(n=>n.id)")
        for lesson in diagram_routes:
            page.evaluate("(id)=>go('learn/'+id)", lesson)
            page.locator("#"+lesson+":visible").wait_for()
            assert page.locator("#"+lesson+" .hb-visual:visible, #"+lesson+" .hb-worked-example:visible").count() >= 1
            assert page.evaluate("document.documentElement.scrollWidth-innerWidth") <= 2
            assert page.locator("#"+lesson+" .hb-map:visible").evaluate_all("nodes=>nodes.every(n=>{const b=n.getBoundingClientRect();return b.width>0&&b.height>0&&b.left>=-1&&b.right<=innerWidth+1})")
        page.evaluate("go('learn/fundamentals-4')")
        wave=page.locator("[data-diagram='wave-management']")
        wave.wait_for(state="visible")
        assert wave.locator(".hb-wave-row").count() == 4
        assert wave.locator(".hb-wave-row strong").all_text_contents() == ["Neutral","Pushing","Incoming","Near ally defense"]
        assert wave.locator(".hb-wave-row").evaluate_all("""rows=>{
            const positions=rows.map(row=>Array.from(row.querySelectorAll('svg g.hb-ally')).slice(1).map(g=>Number(g.getAttribute('transform').match(/translate\\((\\d+)/)[1])).reduce((a,b)=>a+b,0)/3);
            return positions[1]>positions[0]&&positions[0]>positions[2]&&positions[2]>positions[3];
        }""")
        page.evaluate("go('learn/fundamentals-5')")
        rotation=page.locator("[data-diagram='rotation']")
        rotation.wait_for(state="visible")
        stages=rotation.locator(".hb-rotation-stage")
        assert stages.count() == 2
        assert stages.nth(0).locator(".hb-rotation-lanes>div").nth(0).locator("[data-hb-hero='kelvin']").count() == 1
        assert stages.nth(1).locator(".hb-rotation-lanes>div").nth(1).locator("[data-hb-hero='kelvin']").count() == 1
        assert rotation.locator('img[data-art="hero-minimap:kelvin"]').count() == 2
        assert rotation.locator('img[data-art^="hero-minimap:"]').count() == 24
        assert stages.evaluate_all("""stages=>{
            const rosters=stages.map(s=>[...s.querySelectorAll('[data-hb-hero]')].map(h=>h.dataset.hbHero).sort());
            return new Set(rosters[0]).size===12 && JSON.stringify(rosters[0])===JSON.stringify(rosters[1]);
        }""")
        assert page.locator('#chapters .hb-map circle.hb-symbol').count() == 0

        assert rotation.locator(".hb-rotation-lanes>div>span").all_text_contents() == ["2 : 2","2 : 2","2 : 2","1 : 2","3 : 2","2 : 2"]
        page.evaluate("go('learn/advanced-7')")
        peel=page.locator("[data-diagram='peel']")
        peel.wait_for(state="visible")
        assert peel.locator(".hb-hero-chip strong").all_text_contents() == ["Wraith","Kelvin","Paradox"]
        assert peel.locator(".hb-hero-chip>span:last-child").all_text_contents() == ["Carry · Ally","Protector · Ally","Attacker · Enemy"]
        assert peel.locator(".hb-portrait").count() == 3
        assert peel.locator(".hb-hero-chip").evaluate_all("nodes=>nodes.every(e=>e.scrollWidth<=e.clientWidth+2)")
        assert page.locator("#chapters .hb-visual img[data-art]").evaluate_all("nodes=>nodes.every(n=>/^(hero-icon:|hero-minimap:|city:)/.test(n.dataset.art))")
        page.evaluate("go('learn/fundamentals-8')")
        page.locator("#fundamentals-8:visible").wait_for()
        assert page.locator('#fundamentals-8 [data-native-glyph^="learn-"]').count() >= 10
        assert page.locator("#chapters .chapter:visible").count() == 1
        assert page.locator("#chapters .chapter details").count() == 0
        assert page.locator(".zip-toc [data-chapter='fundamentals-8']").get_attribute("aria-current") == "page"
        assert page.evaluate("CompanionHandbook.completed().length === 0")
        page.locator(".hb-complete button[aria-pressed]").click()
        assert page.evaluate("CompanionHandbook.completed().includes('fundamentals-8')")
        page.locator(".hb-complete button[aria-pressed]").click()
        assert page.evaluate("CompanionHandbook.completed().length === 0")
        page.locator(".hb-group[data-group='Advanced']").click()
        page.locator("#advanced-1:visible").wait_for()
        assert "farm priority" in page.locator("#advanced-1").inner_text().lower()
        page.locator("#learnSearch").fill("Haunted Souls")
        assert page.locator(".zip-toc button:visible").count() >= 2
        page.locator("#learnSearch").fill("not-a-real-lesson-98765")
        assert page.locator("#chapters .chapter:visible").count() == 0
        assert page.get_by_text("No lessons match. Try another search.").is_visible()
        page.locator("#learnSearch").fill("")
        page.evaluate("go('learn/reference-quiz')")
        page.locator("#reference-quiz:visible").wait_for()
        assert not page.locator(".hb-answer").is_visible()
        page.get_by_role("button",name="Show answer key").click()
        assert page.locator(".hb-answer").is_visible()
        assert page.evaluate("companionLearning.search('M1 carry').some(t=>t.name==='M1 carry')")
        assert page.evaluate("document.documentElement.scrollWidth-innerWidth") <= 2
        art_was = page.evaluate("artOn")
        page.evaluate("artSet(true)")
        page.evaluate("go('compare')")
        # With artwork, the face-off replaces the picker row: each name under its hero changes that hero.
        page.locator("#compare .ux-cmp-faceoff").wait_for()
        assert not page.locator(".zip-versus").is_visible() and not page.locator("#compare > .formgrid").is_visible()
        names = page.locator("#compare .ux-cmp-name")
        assert names.count() == 2 and all(names.nth(i).bounding_box()["height"] >= 44 for i in range(2))
        assert names.evaluate_all("bs => bs.map(b => b.getAttribute('aria-label').split(',')[0])") == page.evaluate("[H.get(compareA.value).name, H.get(compareB.value).name]")
        # Each name is the hero's official name plate (evened out like the roster cards).
        page.wait_for_function("[...document.querySelectorAll('#compare .ux-cmp-name .ux-cmp-plate')].filter(i => i.complete && i.naturalWidth && i.style.getPropertyValue('--plate-isr')).length === 2")
        assert names.evaluate_all("bs => bs.every(b => b.querySelector('.ux-cmp-plate').src.startsWith('data:image/svg+xml') && b.querySelector('.ux-cmp-plate').getBoundingClientRect().height > 12)")
        names.nth(1).click()
        page.locator("#ux-picker").wait_for(state="visible")
        page.locator("#ux-picker .ux-pick", has_text="Haze").first.click()
        page.wait_for_function("compareB.value === 'haze' && document.querySelectorAll('#compare .ux-cmp-name')[1]?.getAttribute('aria-label').startsWith('Haze')")
        page.wait_for_function("document.activeElement === document.querySelectorAll('#compare .ux-cmp-name')[1]")
        page.evaluate("compareB.value='paradox';compare()")
        page.wait_for_function("document.querySelectorAll('#compare .ux-cmp-name')[1]?.getAttribute('aria-label').startsWith('Paradox')")
        # Without artwork the picker row and the table's hero row come back.
        page.evaluate("artSet(false)")
        assert page.locator(".zip-versus").is_visible() and not page.locator("#compare .ux-cmp-faceoff").is_visible()
        assert page.locator(".ux-compare-table tr:first-child h3").first.is_visible()
        page.evaluate("v=>artSet(v)", art_was)
        # Every row is plain text: no ink stamps in the table.
        assert page.locator(".ux-compare-table .zip-compare-stamp").count() == 0
        fires = page.locator(".ux-compare-table tr", has=page.locator("th", has_text="Fires")).locator("td")
        assert fires.evaluate_all("tds => tds.map(t => t.textContent.trim())") == page.evaluate("[WF.profile(H.get(compareA.value)).fires, WF.profile(H.get(compareB.value)).fires]")
        assert page.locator(".ux-compare-table tr").evaluate_all("""rows => rows.every(row => {
            const [left,label,right]=row.children;
            return getComputedStyle(left).textAlign==='right' &&
                getComputedStyle(label).textAlign==='center' &&
                getComputedStyle(right).textAlign==='left';
        })""")
        for side,edge in [("first-child","right"),("last-child","left")]:
            cells=page.locator(".ux-compare-table td:"+side)
            assert cells.locator("h3").evaluate_all("(nodes)=>nodes.every(e=>getComputedStyle(e).textAlign==='"+edge+"')")
            assert cells.locator(".ability .avatar, .hero-art.large").evaluate_all("""(nodes,edge)=>nodes.filter(e=>e.offsetParent).every(e=>{
                const parent=e.parentElement, p=parent.getBoundingClientRect(), b=e.getBoundingClientRect();
                const pad=parseFloat(getComputedStyle(parent)[edge==='right'?'paddingRight':'paddingLeft']);
                return Math.abs(b[edge]-(p[edge]+(edge==='right'?-pad:pad)))<=2;
            })""",edge)
        assert page.evaluate("document.documentElement.scrollWidth-innerWidth") <= 2
        assert page.locator("[data-nav='draft']").count() == 0
        assert page.locator("[data-go='draft']:visible,[data-draft]:visible").count() == 0
        page.evaluate("go('draft')")
        page.wait_for_function("location.hash==='#heroes' && !document.getElementById('heroes').hidden")
        assert not page.locator("#draft").is_visible()
        # Quick Buy is the in-match view (owner decisions 2026-12-14/15: one Buy next with a solid
        # Bought button, Then row, Bought shelf). tests/lab_overhaul_check.py covers it in depth;
        # this keeps the routing, data and backup contract.
        page.evaluate("go('hero/wraith/builds')")
        next_name = page.locator(".lab-im-next .lab-im-name")
        expect(next_name).to_have_text("Rapid Rounds")
        assert page.locator(".lab-im-tile").count() >= 3
        assert page.evaluate("document.documentElement.scrollWidth - innerWidth") <= 2
        # Old Counters links land on Quick Buy; Overview keeps the hero's tip against opponents.
        page.evaluate("go('hero/wraith/counters')")
        page.wait_for_function("profileTab==='builds'")
        assert page.locator("#profile .tabbar:not(.lab-hero-sticky-tabs) [data-tab='counters']").count() == 0
        page.evaluate("go('hero/wraith/overview')")
        page.wait_for_function("profileTab==='overview'")
        assert page.locator("#profile h2", has_text="struggles").is_visible()
        page.evaluate("go('hero/wraith/builds')")
        expect(next_name).to_have_text("Rapid Rounds")
        # Add an item from More, then mark the next buy bought.
        page.locator(".lab-im-more-panel > summary").click()
        page.locator(".qb-add > summary").click()
        page.get_by_role("searchbox", name="Search Quick Buy items").fill("Extra Health")
        page.get_by_role("button", name="Queue Extra Health", exact=True).click()
        expect(next_name).to_have_text("Extra Health")
        bought = page.locator(".lab-im-bought-main") if width >= 760 else page.locator(".lab-im-bought-dock")
        bought.click()
        page.wait_for_function("(companionMatchData.get().wraith || []).includes('Extra Health')")
        expect(next_name).to_have_text("Rapid Rounds")
        bought.click()
        page.wait_for_function("(companionMatchData.get().wraith || []).includes('Rapid Rounds')")
        page.evaluate("artSet(false)")
        backup = page.evaluate("CompanionUX.exportData()")
        assert backup["version"] == 4 and "rapid-rounds" in backup["extras"]["matchBuild"]["wraith"]
        assert backup["extras"]["quickBuy"]["wraith"][0] == "extra-health"
        assert backup["extras"]["artwork"] is False
        page.evaluate("(b)=>{CompanionUX.validateBackup(b);CompanionUX.restoreExtras(b)}", backup)
        open_utility("Settings",".ux-settings-open")
        try:
            page.locator("#ux-settings").wait_for(state="visible", timeout=5000)
        except Exception:
            raise AssertionError({"viewport":width,"errors":errors,"dialogs":page.evaluate("Array.from(document.querySelectorAll('dialog')).map(d=>({id:d.id,open:d.open}))"),"tooltip":tip.is_visible()})
        switch = page.get_by_role("switch", name="Game artwork")
        assert switch.get_attribute("aria-checked") == "false"
        assert page.locator("#ux-settings .ux-escape-hint").count() == 0  # no Esc/Back chip (owner decision 2026-12-15)
        motion = page.get_by_role("switch", name="Reduce motion")
        motion.click()
        assert page.evaluate("CompanionUX.exportData().core.reduceMotion === true")
        motion.click()
        page.get_by_role("button", name="Light", exact=True).click()
        assert page.locator("body").evaluate("(e)=>e.classList.contains('light')")
        assert page.evaluate("getComputedStyle(document.body).getPropertyValue('--bg').trim()") == "#eae5d9"
        page.get_by_role("button", name="Dark", exact=True).click()
        assert not page.locator("body").evaluate("(e)=>e.classList.contains('light')")
        page.keyboard.press("Escape")
        page.evaluate("go('tracker')")
        page.locator(".ux-log").click()
        page.locator("#ux-playtest").wait_for(state="visible")
        assert page.get_by_role("button", name="Save playtest", exact=True).last.is_disabled()
        page.locator("#ux-playtest .ux-rating-row").first.get_by_role("button", name="5", exact=True).click()
        assert page.locator("#ux-playtest .ux-rating-row").first.get_by_role("button", name="5", exact=True).get_attribute("aria-pressed") == "true"
        assert page.get_by_role("button", name="Save playtest", exact=True).last.is_disabled()
        page.keyboard.press("Escape")
        open_utility("Search","#globalButton")
        page.locator("#globalSearch").fill("heal")
        assert page.locator(".ux-search-group").count() >= 2
        page.locator("#globalSearch").press("ArrowDown")
        assert page.evaluate("document.activeElement.classList.contains('ux-search-result')")
        # Items lead the results now; a focused item result shows its tooltip, and the first Escape closes that.
        if tip.is_visible():
            page.keyboard.press("Escape")
            tip.wait_for(state="hidden")
        page.keyboard.press("Escape")
        assert page.locator("#globalSearch").input_value() == ""
        page.keyboard.press("Escape")
        assert not page.locator("#globalDialog").is_visible()
        page.keyboard.press("Control+k")
        page.locator("#globalDialog").wait_for(state="visible")
        page.keyboard.press("Escape")
        page.evaluate("go('hero/wraith/overview')")
        page.locator("#profile .dl-block-help").first.wait_for()
        assert page.locator("#profile [data-learning-key]").count() == 0
        if width == 390:
            assert page.locator(".ux-mobile-nav").is_visible()
            page.locator(".ux-mobile-nav button.lab-more").click()
            page.locator("#ux-more").wait_for(state="visible")
            page.keyboard.press("Escape")
        page.evaluate("go('learn/fundamentals-1')")
        page.wait_for_function("CompanionHandbook.current() === 'fundamentals-1'")
        page.evaluate("go('home')")
        page.locator(".ux-continue:not(.lab-resume)").wait_for(state="visible")
        assert page.locator("#home .hero-banner .actions button.primary").evaluate("""e => getComputedStyle(e).backgroundColor""") == page.locator("#nav a[aria-current=page]").evaluate(PAPER)
        # Feedback regression: save/delete/undo and modal safety.
        page.evaluate("go('tracker')")
        page.wait_for_function("!document.getElementById('tracker').hidden")
        page.evaluate("state.trials=[];persist();history()")
        page.locator("#history .empty").wait_for(state="visible")
        assert page.locator("#history .pol-empty-act").count() == 0  # no second "+ Log playtest" (owner decision 2026-12-15)
        page.evaluate("document.getElementById('saveTrial').click()")
        page.locator(".pol-mile").get_by_text("First playtest logged").wait_for()
        page.locator(".pol-mile button").click()
        page.locator(".fx-toast").filter(has_text="Playtest saved").get_by_role("button", name="Undo").click()
        assert page.evaluate("state.trials.length") == 0
        page.evaluate("document.getElementById('saveTrial').click()")
        page.locator(".pol-mile button").click()
        page.locator("#history [data-delete-trial]").click()
        assert page.evaluate("state.trials.length") == 0
        page.locator(".fx-toast").filter(has_text="Playtest deleted").get_by_role("button", name="Undo").click()
        assert page.evaluate("state.trials.length") == 1
        page.locator(".pol-rank").wait_for()
        page.evaluate("go('hero/wraith/builds')")
        # In the in-match view Reset match sits under the Bought shelf and shows only once something is bought.
        if page.locator("[data-match-reset]").count() == 0:
            (page.locator(".lab-im-bought-main") if width >= 760 else page.locator(".lab-im-bought-dock")).click()
        page.locator("[data-match-reset]").wait_for()
        marks_before_reset = page.evaluate("companionMatchData.get().wraith || []")
        assert marks_before_reset
        page.locator("[data-match-reset]").click()
        dialog = page.locator(".pol-confirm")
        dialog.wait_for(state="visible")
        assert dialog.locator(".pol-c-no").evaluate("e => e === document.activeElement")
        page.keyboard.press("Escape")
        # A native dialog becomes hidden before its queued close event settles.
        dialog.wait_for(state="detached")
        assert not page.locator("[data-match-reset]").is_disabled()
        assert page.evaluate("companionMatchData.get().wraith || []") == marks_before_reset
        page.locator("[data-match-reset]").click()
        dialog.get_by_role("button", name="Reset match", exact=True).click()
        # Wait for the asynchronous confirmation and resulting rerender, not just the click.
        dialog.wait_for(state="detached")
        expect(page.locator("[data-match-reset]:not([disabled])")).to_have_count(0)
        assert page.evaluate("companionMatchData.get().wraith || []") == []
        # Planner decisions are separate from purchases until sent to Quick Buy.
        # The Build planner is the hero's Build tab (owner decision 2026-12-16).
        page.evaluate("go('hero/wraith/planner')")
        planner = page.locator(".bp-root")
        shop = planner.locator(".bp-shop")
        # The planner shop is the Items tab grid: tier sections with three category columns.
        expect(shop.locator(".ux-shop-tier").first.locator(".ux-shop-col")).to_have_count(3)
        planner.get_by_role("button", name="Pick the enemy team").click()
        team_dialog = page.get_by_role("dialog", name="Enemy team")
        team_dialog.locator('[data-hero="kelvin"]').click()
        team_dialog.get_by_role("button", name="Done").click()
        healing = planner.locator(".bp-threat", has=page.get_by_role("heading", name="Healing", exact=True))
        assert healing.get_by_label("Kelvin", exact=True).first.is_visible()  # inline heroes are minimap heads (owner decision 2026-12-14)
        assert healing.get_by_role("button", name="Healbane").is_visible()
        goal = planner.get_by_role("group", name="Build goal")
        goal.get_by_role("button", name="Counters").click()
        suggestions = planner.locator(".bp-suggested")
        assert suggestions.get_by_role("heading", name="Suggested items").is_visible()
        assert suggestions.get_by_role("button", name=re.compile(r"^Add Healbane to build")).is_visible()
        assert shop.locator('[data-item-tip="Healbane"] .bp-suggest').is_visible()
        assert shop.locator('[data-item-tip="Healbane"]').count() == 1
        # Lab layout: enemy counters sit above the build list, and suggestions follow it.
        assert planner.evaluate("""el => el.querySelector('.bp-counters').getBoundingClientRect().bottom <=
            el.querySelector('.bp-top').getBoundingClientRect().top""")
        planner.get_by_role("button", name="Clear build").click()
        assert planner.locator(".bp-order-item").count() == 0
        planner.get_by_role("button", name="Undo last build change").click()
        assert planner.locator(".bp-order-item").count() > 0
        clear = planner.get_by_role("button", name="Clear build")
        if width > 760:
            page.evaluate("artSet(true)")
            page.mouse.move(1, 1)
            assert clear.evaluate("e => getComputedStyle(e).color === getComputedStyle(e.closest('.bp-root')).color")
            clear.hover()
            assert clear.evaluate("""e => {
              const face=getComputedStyle(e, '::before');
              const sidebar=getComputedStyle(document.querySelector('#nav [aria-current="page"]'));
              const paper=getComputedStyle(document.querySelector('#nav .paper-slip .face')).fill;
              return face.backgroundColor===paper && face.maskImage!=='none' &&
                getComputedStyle(e).color===sidebar.color;
            }""")
        clear.click()
        goal.get_by_role("button", name="All items").click()
        # With a mouse a click only looks; right-click adds in order and lights connections.
        expect(planner.get_by_role("button", name="Build mode")).to_be_hidden()
        search = planner.get_by_role("searchbox", name="Search build items")
        search.fill("Extra Charge")
        shop.locator('[data-item-tip="Extra Charge"]').click(button="right")
        panel = page.locator(".ux-rel-panel")
        expect(panel.locator("h3")).to_have_text("Extra Charge")
        expect(panel.get_by_role("button", name="Remove Extra Charge from build")).to_be_visible()
        expect(shop.locator('[data-item-tip="Extra Charge"] .bp-in-build')).to_have_text("1")
        search.fill("Rapid Rounds")
        shop.locator('[data-item-tip="Rapid Rounds"]').click(button="right")
        expect(planner.locator(".bp-order-item")).to_have_count(2)
        assert planner.locator(".bp-totals dd", has_text="+9%").is_visible()
        expect(planner.locator(".bp-summary strong")).to_have_text("1,600 souls")
        # Reorder by mouse drag: grab Extra Charge and drop it after Rapid Rounds.
        # The drag must not also count as a tap that lights up Extra Charge.
        cards = planner.locator(".bp-order-item")
        planner.locator(".bp-order-list").scroll_into_view_if_needed()
        source = cards.filter(has_text="Extra Charge").locator(".ux-shop-tile").bounding_box()
        target = cards.filter(has_text="Rapid Rounds").bounding_box()
        page.mouse.move(source["x"] + 30, source["y"] + 30)
        page.mouse.down()
        page.mouse.move(source["x"] + 50, source["y"] + 30, steps=3)
        page.mouse.move(target["x"] + target["width"] - 10, target["y"] + 30, steps=12)
        assert planner.locator(".bp-ghost").count() == 1
        page.mouse.up()
        expect(planner.locator(".bp-ghost")).to_have_count(0)
        expect(cards.first).to_have_attribute("data-bp-name", "Rapid Rounds")
        expect(panel.locator("h3")).to_have_text("Rapid Rounds")
        # Keyboard: pick up with Space, move with arrows; Escape restores the order.
        grip = planner.get_by_role("button", name="Reorder Rapid Rounds")
        grip.focus()
        page.keyboard.press("Space")
        page.keyboard.press("ArrowRight")
        expect(cards.first).to_have_attribute("data-bp-name", "Extra Charge")
        page.keyboard.press("Escape")
        expect(cards.first).to_have_attribute("data-bp-name", "Rapid Rounds")
        page.keyboard.press("Space")
        page.keyboard.press("ArrowRight")
        page.keyboard.press("Space")
        expect(cards.first).to_have_attribute("data-bp-name", "Extra Charge")
        expect(planner.get_by_role("button", name="Reorder Rapid Rounds")).to_be_focused()
        page.keyboard.press("Space")
        page.keyboard.press("Home")
        page.keyboard.press("Enter")
        expect(cards.first).to_have_attribute("data-bp-name", "Rapid Rounds")
        # A plain click shows the item like the Items tab; the (screen-reader) panel can still add it.
        search.fill("Extra Spirit")
        shop.locator('[data-item-tip="Extra Spirit"]').click()
        expect(shop.locator('[data-item-tip="Extra Spirit"]')).to_have_class(re.compile(r"\bis-flipped\b"))
        expect(cards).to_have_count(2)
        panel.get_by_role("button", name="Add Extra Spirit to build").evaluate("e => e.click()")
        expect(planner.locator(".bp-summary strong")).to_have_text("2,400 souls")
        planner.get_by_role("button", name="Remove Extra Spirit from build").first.click()
        expect(cards).to_have_count(2)
        page.keyboard.press("Escape")
        assert cards.evaluate_all("""items=>{
          const [first,second]=items.map(e=>e.getBoundingClientRect());
          return Math.abs(first.top-second.top)<2 && second.left>first.right;
        }""")
        if width > 1000:
            assert planner.evaluate("""el => el.querySelector('.bp-totals').getBoundingClientRect().left >
                el.querySelector('.bp-order').getBoundingClientRect().right""")
        assert page.evaluate("companionMatchData.get().wraith || []") == []
        planner.get_by_role("button", name="Save as Quick Buy").click()
        page.evaluate("go('hero/wraith/builds')")
        expect(page.locator(".ux-rel-panel")).to_have_count(0)
        expect(page.locator(".lab-im-next .lab-im-name")).to_have_text("Rapid Rounds")
        assert page.evaluate("companionMatchData.backupQueue().wraith") == ["rapid-rounds", "extra-charge"]
        # Planner drafts and saved builds travel with Export / Import.
        page.evaluate("go('hero/wraith/planner')")
        planner.get_by_role("textbox", name="Variant name").fill("Backup test")
        planner.get_by_role("button", name="Save this build as a named variant").click()
        expect(planner.locator(".bp-build")).to_have_count(1)
        planner_backup = page.evaluate("CompanionUX.exportData()")
        assert planner_backup["extras"]["buildPlanner"]["wraith"]["builds"] == [
            {"name": "Backup test", "items": ["rapid-rounds", "extra-charge"]}]
        page.evaluate("CompanionBuildPlanner.restore({})")
        page.evaluate("go('hero/wraith/builds')")
        page.evaluate("go('hero/wraith/planner')")
        expect(planner.locator(".bp-build")).to_have_count(0)
        page.evaluate("(b)=>{CompanionUX.validateBackup(b);CompanionUX.restoreExtras(b)}", planner_backup)
        page.evaluate("go('hero/wraith/builds')")
        page.evaluate("go('hero/wraith/planner')")
        expect(planner.locator(".bp-build")).to_have_count(1)
        page.evaluate("go('hero/wraith/builds')")
        assert page.evaluate("CompanionThreats.team") == ["kelvin"]
        page.evaluate("document.getElementById('exportData').click()")
        page.locator(".fx-telegram").wait_for(state="visible")
        assert page.locator(".fx-telegram").count() == 1
        assert page.evaluate("document.documentElement.scrollWidth - innerWidth") <= 2
        assert not errors, errors
        print(json.dumps({"viewport": [width,height], "routes":len(ROUTES), "errors":errors, "status":"PASS"}))
        ctx.close()
    browser.close()
