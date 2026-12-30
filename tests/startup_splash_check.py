"""Browser checks for the startup splash against the built standalone, offline.
Run: python tests/startup_splash_check.py  (needs playwright + chromium)
"""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

HTML = (Path(__file__).resolve().parents[1] / "dist" / "Deadlock_Companion.html").as_uri()
fails = []


def check(ok, label):
    print(("PASS " if ok else "FAIL ") + label)
    if not ok:
        fails.append(label)


def page_for(browser, width, height, motion="no-preference", favorites=None, extra=""):
    ctx = browser.new_context(viewport={"width": width, "height": height}, reduced_motion=motion)
    ctx.route("http**://**/*", lambda r: r.abort())
    init = "window.__splash=[];addEventListener('companion-splash',e=>window.__splash.push(e.detail));"
    if favorites is not None:
        saved = {"version": 2, "favorites": favorites, "recent": [], "trials": [], "theme": "dark"}
        init += f"localStorage.setItem('deadlock-companion-v2',{json.dumps(json.dumps(saved))});"
    ctx.add_init_script(init + extra)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: m.type == "error" and "net::ERR_FAILED" not in m.text and errors.append(m.text))
    return ctx, page, errors


def ended(page, ms=6000):
    page.wait_for_function("window.__splash.some(d=>d.phase==='end'||d.phase==='skip')", timeout=ms)


with sync_playwright() as p:
    browser = p.chromium.launch()
    for width, height in [(1440, 900), (390, 844)]:
        ctx, page, errors = page_for(browser, width, height, favorites=["seven", "haze"], extra="localStorage.setItem('deadlock-splash-character','true');")
        page.goto(HTML + "#home")
        page.wait_for_function("window.__splash.some(d=>d.phase==='start')", timeout=4000)
        page.wait_for_timeout(1400)
        info = page.evaluate("""() => {
          const r = document.querySelector('.dc-splash'), q = s => r.querySelector(s), box = s => q(s)?.getBoundingClientRect();
          const inView = b => b && b.width > 0 && b.left >= -1 && b.right <= innerWidth + 1 && b.top >= -1 && b.bottom <= innerHeight + 1;
          return {count: document.querySelectorAll('.dc-splash').length, hidden: r.getAttribute('aria-hidden'), fx: r.dataset.fx,
            start: window.__splash.find(d => d.phase === 'start'), scene: !!q('.dc-splash-scene img')?.naturalWidth,
            emblem: !!q('.dc-splash-emblem img')?.naturalWidth, word: !!q('.dc-splash-word img')?.naturalWidth,
            figure: !!q('.dc-splash-art'), solo: r.classList.contains('is-solo'), lockIn: inView(box('.dc-splash-lockup')),
            lockW: box('.dc-splash-lockup').width / innerWidth, lockMid: (box('.dc-splash-lockup').left + box('.dc-splash-lockup').right) / 2 - innerWidth / 2,
            tag: q('.dc-splash-tag')?.textContent, z: getComputedStyle(r).zIndex, cover: document.elementFromPoint(innerWidth / 2, innerHeight / 2) === r || r.contains(document.elementFromPoint(innerWidth / 2, innerHeight / 2)),
            dataUrls: [...r.querySelectorAll('img')].every(i => i.src.startsWith('data:image/')),
            audioPrompt: !!q('button') || [...document.querySelectorAll('.dc-home-music')].some(b => b.getClientRects().length)
          };
        }""")
        tag = f"[{width}]"
        check(info["count"] == 1 and info["hidden"] == "true" and info["fx"] == "startup-splash", f"{tag} one decorative splash, marked for export stripping")
        # The splash selects a roster character when artwork is available.
        check(info["start"] and info["start"]["hero"] is not None and not info["solo"] and info["figure"], f"{tag} random hero layer ({info['start']})")
        check(info["scene"] and info["emblem"] and info["word"], f"{tag} scene, emblem and wordmark shown")
        check(info["lockIn"] and info["lockW"] > 0.2, f"{tag} lockup visible beside artwork ({info['lockW']:.2f} of the width)")
        check(info["dataUrls"], f"{tag} splash art comes from the embedded copies (offline)")
        check(info["lockIn"] and info["tag"] == "Unofficial companion", f"{tag} lockup fully on screen and labelled unofficial")
        check(info["cover"], f"{tag} splash covers the page while it plays")
        check(not info["audioPrompt"], f"{tag} no audio button during the splash")
        # It leaves the way it came, in reverse: mid-exit the line under the logo is gone, the
        # wordmark is erasing from its left edge, and the emblem has not started to go.
        mid = page.evaluate("""() => {
          const r = document.querySelector('.dc-splash'), q = s => r.querySelector(s);
          const anims = document.getAnimations().filter(a => r.contains(a.effect.target) || a.effect.target === r);
          const T = CompanionSplash.TIMING; anims.forEach(a => { a.pause(); a.currentTime = T.hold + 420; });
          const g = (s, p) => getComputedStyle(q(s))[p];
          const out = {tag: +g('.dc-splash-tag', 'opacity'), clip: g('.dc-splash-word', 'clipPath'), emblem: +g('.dc-splash-emblem', 'opacity'), card: +getComputedStyle(r).opacity};
          anims.forEach(a => { a.currentTime = T.hold + 1500; });
          const eb = q('.dc-splash-emblem').getBoundingClientRect();
          const eye = document.querySelector('[data-fx="scene-ritual"]').getBoundingClientRect();
          const city = document.querySelector('[data-fx="city-welcome"]');
          out.distance = Math.hypot(eb.left+eb.width/2-eye.left-eye.width/2,eb.top+eb.height/2-eye.top);
          out.continuous = city.src === q('.dc-splash-scene img').src && +g('.dc-splash-scene','opacity') > .99;
          anims.forEach(a => { a.currentTime = T.hold + 1700; });
          out.reveal = +getComputedStyle(r).opacity;
          anims.forEach(a => a.play()); return out; }""")
        left = float(mid["clip"].split("inset(")[1].split(")")[0].split()[3].rstrip("%")) if "inset(" in mid["clip"] else 0
        check(mid["tag"] < 0.05 and left > 5 and mid["emblem"] > 0.95 and mid["card"] > 0.95, f"{tag} exit runs in reverse: tag, then wordmark erasing left to right, emblem and card still in ({mid})")
        check(mid["distance"] < 5, f"{tag} wheel reaches the banner eye ({mid['distance']:.1f}px)")
        check(mid["continuous"] and 0.1 < mid["reveal"] < 0.9, f"{tag} city continues into Home")
        ended(page)
        page.wait_for_timeout(100)
        state = page.evaluate("[document.querySelectorAll('.dc-splash').length, window.__splash.at(-1), location.hash]")
        check(state[0] == 0 and state[1]["reason"] == "complete" and state[1]["elapsed"] < 5400, f"{tag} splash removes itself after the sequence ({state[1]})")
        portraits = page.evaluate("""() => {
          const home = document.querySelector('#home .hero-banner');
          const images = [...home.querySelectorAll('[data-portrait].ready')];
          const banner = home.getBoundingClientRect();
          return images.length===2 && images.every(img=>{
            const r=img.parentElement.getBoundingClientRect();
            const fits = img.dataset.portrait === 'archmother'
              ? img.width <= r.width+1 && img.width >= r.width-1 && getComputedStyle(img).objectFit==='contain'
              : img.height >= 2*r.height;
            return img.naturalWidth===1024 && +getComputedStyle(img.parentElement).opacity===1 && fits &&
              r.left>=banner.left && r.right<=banner.right && r.top>=banner.top && r.bottom<=banner.bottom;
          });
        }""")
        check(portraits, f"{tag} both V3 figures stay on the Home banner")
        skyline = page.evaluate("""() => {
          const home = document.querySelector('#home .hero-banner');
          // The welcome line is still rising when the overlay first leaves.
          for (const a of home.getAnimations({subtree:true})) {
            if (['apple-eye','apple-welcome','apple-type'].includes(a.animationName)) a.finish();
          }
          const title = home.querySelector('.home-title-main');
          const bounds = home.getBoundingClientRect();
          const text = title.getBoundingClientRect();
          const city = home.querySelector('[data-fx="city-skyline"].ready');
          const eye = getComputedStyle(home.querySelector('.home-title-card'),'::after');
          const seal = home.querySelector('[data-fx="scene-ritual"]').getBoundingClientRect();
          const lead = home.querySelector('.home-title-lead svg').getBoundingClientRect();
          return city?.naturalWidth && +getComputedStyle(city).opacity===1 &&
            eye.visibility==='visible' && eye.backgroundImage!=='none' && lead.width>0 &&
            seal.top+parseFloat(eye.height)/2 <= lead.top && lead.bottom<=text.top && text.top > bounds.top + bounds.height/2 && text.bottom <= bounds.bottom &&
            text.left >= bounds.left && text.right <= bounds.right;
        }""")
        check(skyline, f"{tag} the skyline fills the banner behind the eye, Deco welcome and lower title")
        check(state[2] == "#home", f"{tag} routing untouched")
        check(not errors, f"{tag} no console errors {errors[:2]}")
        ctx.close()

    # Seek only the startup layer so a slow machine cannot miss the handoff.
    for width,height in [(1440,900),(390,844)]:
        ctx,page,errors = page_for(browser,width,height)
        page.goto(HTML + "#home")
        page.wait_for_function("window.__splash.some(d=>d.phase==='start')", timeout=4000)
        pair = page.evaluate("""() => {
          const root = document.querySelector('.dc-splash');
          const anims = root.getAnimations({subtree:true});
          const seek = ms => anims.forEach(a => {a.pause();a.currentTime=ms});
          const cards = [...root.querySelectorAll('.dc-patron-card')];
          if (cards.length !== 2) return false;
          for (const [i,expected] of ['Archmother','Hidden King'].entries()) {
            const portrait = cards[i].querySelector('.dc-patron-close');
            seek(530 + i*1800);
            const effects = cards[i].querySelectorAll(i ? '.dc-patron-cut' : '.dc-patron-facet');
            if (!effects.length || ![...effects].some(n => +getComputedStyle(n).opacity > .5)) return false;
            const entrance = portrait.getBoundingClientRect().height;
            seek(1360 + i*1800);
            if (portrait.getBoundingClientRect().height < 1.5 * entrance) return false;
            const name = cards[i].querySelector('.dc-patron-name');
            const rect = name.getBoundingClientRect();
            const script = name.querySelector('img');
            if ([...effects].some(n => +getComputedStyle(n).opacity > 0) ||
                script?.alt !== expected || +getComputedStyle(script).opacity !== 1 || script.naturalWidth !== 2735 ||
                rect.top < 0 || rect.bottom > innerHeight ||
                rect.left < 0 || rect.right > innerWidth || +getComputedStyle(cards[i]).opacity < .99 ||
                +getComputedStyle(name).opacity < .99) return false;
          }
          seek(4400);
          if (cards.some(card => +getComputedStyle(card).opacity > 0)) return false;
          const patrons = [...root.querySelectorAll('.dc-patron')];
          const visible = patrons.every(p => {
            const b = p.getBoundingClientRect();
            return p.firstChild.naturalWidth === 1024 && b.left>=0 && b.right<=innerWidth &&
              b.top>=0 && b.bottom<=innerHeight && +getComputedStyle(p).opacity>.95;
          });
          const mother = root.querySelector('.dc-patron[data-side="archmother"]');
          const hold = CompanionSplash.TIMING.hold+CompanionSplash.TIMING.patronExtra;
          for (const ms of [4400,hold+560,hold+1020,hold+1480]) {
            seek(ms);
            const frame = mother.getBoundingClientRect(), art = mother.firstChild.getBoundingClientRect();
            if (art.left < frame.left-1 || art.right > frame.right+1 ||
                art.width < frame.width-1 || getComputedStyle(mother.firstChild).objectFit!=='contain') return false;
          }
          const aligned = patrons.every(p => {
            const dest = document.querySelector('[data-portrait="'+p.dataset.side+'"]').parentElement.getBoundingClientRect();
            const b = p.getBoundingClientRect();
            return Math.hypot(b.x+b.width/2-dest.x-dest.width/2,b.y+b.height/2-dest.y-dest.height/2)<5;
          });
          return patrons.length===2 && visible && aligned;
        }""")
        check(pair and not errors, f"[{width}] both V3 Patrons appear and reach matching banner portraits {errors[:2]}")
        ctx.close()

    # A tap skips straight away and the tap does not reach the page underneath.
    ctx, page, errors = page_for(browser, 1280, 800, favorites=[])
    page.goto(HTML + "#home")
    page.wait_for_function("window.__splash.some(d=>d.phase==='start')", timeout=4000)
    check(page.locator(".dc-splash.is-solo").count() == 1 and page.locator(".dc-splash-art").count() == 0, "centered title with optional hero off by default")
    page.mouse.click(640, 400)
    ended(page, 2000)
    end = page.evaluate("window.__splash.at(-1)")
    check(end["reason"] == "click" and end["elapsed"] < 1500, f"click skips the splash quickly ({end})")
    check(page.evaluate("location.hash") == "#home", "skip click does not navigate")
    ctx.close()

    # Any key skips too.
    ctx, page, errors = page_for(browser, 1280, 800)
    page.goto(HTML + "#home")
    page.wait_for_function("window.__splash.some(d=>d.phase==='start')", timeout=4000)
    page.wait_for_timeout(2500)  # Skip during the Hidden King card.
    page.keyboard.press("Space")
    ended(page, 2000)
    check(page.evaluate("window.__splash.at(-1).reason") == "key", "a key press skips the splash")
    ctx.close()

    # Reduced motion: still card, fades only, shorter.
    ctx, page, errors = page_for(browser, 1280, 800, motion="reduce")
    page.goto(HTML + "#home")
    page.wait_for_function("window.__splash.some(d=>d.phase==='start')", timeout=4000)
    page.wait_for_timeout(600)
    moving = page.evaluate("""() => document.getAnimations().filter(a => a.effect?.target?.closest?.('.dc-splash'))
        .flatMap(a => a.effect.getKeyframes()).some(k => k.transform && k.transform !== 'none' || k.clipPath)""")
    check(page.evaluate("window.__splash.find(d=>d.phase==='start').still") is True and not moving, "reduced motion: no movement, fades only")
    ended(page, 4000)
    check(page.evaluate("window.__splash.at(-1).elapsed") < 3400, "reduced motion splash is short")
    ctx.close()

    # The app's own reduce-motion setting counts too.
    saved = {"version": 2, "favorites": ["wraith"], "recent": [], "trials": [], "theme": "dark", "reduceMotion": True}
    ctx, page, errors = page_for(browser, 1280, 800, extra=f"localStorage.setItem('deadlock-companion-v2',{json.dumps(json.dumps(saved))});")
    page.goto(HTML + "#home")
    page.wait_for_function("window.__splash.some(d=>d.phase==='start')", timeout=4000)
    check(page.evaluate("window.__splash.find(d=>d.phase==='start').still") is True, "app reduce-motion setting gives the still splash")
    ctx.close()

    # Switched off in Settings, or artwork hidden: no splash at all.
    for label, extra, reason in [("setting off", "localStorage.setItem('deadlock-startup-splash-enabled','false');", "setting-off"),
                                 ("artwork hidden", "localStorage.setItem('deadlock-art-enabled','false');", "artwork-off")]:
        ctx, page, errors = page_for(browser, 1280, 800, extra=extra)
        page.goto(HTML + "#home")
        page.wait_for_function("window.CompanionSplash && window.CompanionSplash.last")
        page.wait_for_timeout(300)
        res = page.evaluate("[document.querySelectorAll('.dc-splash').length, CompanionSplash.last.verdict]")
        check(res == [0, reason], f"{label}: no splash ({res})")
        if reason == "artwork-off":
            for width in (320, 390, 1440):
                page.set_viewport_size({"width": width, "height": 844})
                page.wait_for_timeout(100)
                title = page.evaluate("""() => {
                  const card = document.querySelector('.home-title-card'), box = s => card.querySelector(s).getBoundingClientRect();
                  const lead = box('.home-title-lead svg'), main = box('.home-title-main'), letters = [...card.querySelectorAll('.home-title-main > span')].map(x => x.getBoundingClientRect());
                  const eye = getComputedStyle(card,'::after'), banner = card.closest('.hero-banner').getBoundingClientRect();
                  return card.getBoundingClientRect().top + parseFloat(eye.height) <= lead.top && lead.bottom <= main.top + 1 && lead.width > 0 &&
                    lead.width < letters.at(-1).right - letters[0].left && card.getBoundingClientRect().top >= banner.top && main.bottom <= banner.bottom;
                }""")
                check(title, f"artwork hidden {width}px: eye, then a smaller welcome line, then the title")
        ctx.close()

    # Settings row toggles the stored choice.
    ctx, page, errors = page_for(browser, 1280, 800, extra="localStorage.setItem('deadlock-startup-splash-enabled','false');")
    page.goto(HTML + "#home")
    page.wait_for_function("Boolean(window.CompanionUX && window.CompanionSplash)")
    opened = page.evaluate("""() => { const b = [...document.querySelectorAll('button')].find(b => /settings/i.test(b.getAttribute('aria-label') || b.textContent));
        b?.click(); return !!b; }""")
    sw = page.locator("[role=switch][aria-label='Startup splash']")
    ok = opened and sw.count() == 1 and sw.get_attribute("aria-checked") == "false"
    if ok:
        sw.click()
        ok = sw.get_attribute("aria-checked") == "true" and page.evaluate("localStorage.getItem('deadlock-startup-splash-enabled')") == "true"
    check(ok, "Settings has a Startup splash switch that saves the choice")
    ctx.close()
    browser.close()

print(f"\n{len(fails)} failure(s)")
raise SystemExit(1 if fails else 0)
