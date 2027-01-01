"""The hosted web build (dist/web): light page, images and sounds as separate files, same app.

Serves the repository over local HTTP (as GitHub Pages does) and checks:
- the page itself is small and carries no inlined images or sounds
- every image key points at an existing art/ file whose content hash matches its name
- each route loads without errors; pictures on screen load from art/
- the startup splash, a hero introduction, the Compare face-off and the item cards show their art
- a sound plays from audio/
- "Save offline copy" downloads the complete offline file
- the hosted offline file hands over to the web build, unless ?offline is given
Run: python tests/web_build_check.py  (needs playwright + chromium)
"""
import functools
import hashlib
import http.server
import json
import re
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "dist" / "web"
fails = []


def check(ok, label):
    print(("PASS " if ok else "FAIL ") + label)
    if not ok:
        fails.append(label)


# ---- static: the page and its files
html = (WEB / "index.html").read_text(encoding="utf-8")
check(len(html.encode()) < 4_000_000, f"web page is under 4 MB ({len(html.encode()):,} bytes)")
check(not re.search(r"data:(?:image/(?:png|jpeg|webp|gif)|audio/mpeg);base64,[A-Za-z0-9+/=]{2000,}", html), "no inlined images or sounds in the web page")
packed = json.loads(re.search(r'<script id="art-embedded" type="application/json">(.*?)</script>', html, re.S).group(1))
for key in ("fire", "ammo", "antiheal", "m1", "action", "nav-arrow-east", "nav-arrow-west", "nav-graph", "nav-learn", "tool-search", "tool-settings", "tool-glossary"):
    check(packed.get("native-ui:" + key, "").endswith(".svg"), f"native UI {key} uses a packaged SVG file")
bad = []
for key, value in packed.items():
    m = re.fullmatch(r"art/([0-9a-f]{16})\.(png|jpg|webp|gif|svg)", value)
    f = WEB / value if m else None
    if not m or not f.is_file() or hashlib.sha256(f.read_bytes()).hexdigest()[:16] != m.group(1):
        bad.append(key)
check(len(packed) > 500 and not bad, f"{len(packed)} image keys point at matching art/ files {bad[:3]}")
used = set(packed.values())
check({"art/" + f.name for f in (WEB / "art").iterdir()} == used, "art/ holds exactly the images the page uses")
sounds = re.findall(r'"audio/([\w.-]+\.mp3)"', html)
check(len(sounds) >= 100 and all((WEB / "audio" / s).is_file() for s in sounds), f"{len(sounds)} sounds point at audio/ files")
check('<meta name="companion-offline-file" content="../Deadlock_Companion.html?offline">' in html, "web page offers the complete offline file")


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def handle(self):
        try:
            super().handle()
        except (ConnectionResetError, BrokenPipeError):
            pass  # the hand-over check abandons the 40 MB file mid-download on purpose


server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{server.server_port}"

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, accept_downloads=True)
    ctx.route(re.compile(r"^https?://(?!127\.0\.0\.1)"), lambda r: r.abort())
    ctx.add_init_script("window.__splash=[];addEventListener('companion-splash',e=>window.__splash.push(e.detail));")
    page = ctx.new_page()
    errors, big = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: m.type == "error" and "net::ERR_FAILED" not in m.text and errors.append(m.text))
    page.on("response", lambda r: r.url.endswith("Deadlock_Companion.html") and big.append(r.url))

    # The root redirect lands on the web build; the splash shows its art from art/.
    page.goto(BASE + "/#home")
    page.wait_for_url(re.compile(r"/dist/web/"))
    page.wait_for_function("window.__splash.some(d => d.phase === 'start')", timeout=8000)
    splash = page.evaluate("[...document.querySelectorAll('.dc-splash img')].map(i => [i.getAttribute('src'), i.complete && i.naturalWidth > 0])")
    check(len(splash) >= 3 and all(s.startswith("art/") and ok for s, ok in splash), f"startup splash art loads from art/ ({len(splash)})")
    page.keyboard.press("Escape")
    page.wait_for_function("window.__splash.some(d => d.phase === 'end')")
    check(not big, "the 40 MB offline file is never fetched while browsing")

    for route in ["home", "heroes", "hero/wraith", "items", "draft", "compare", "tracker", "learn"]:
        page.evaluate(f"go('{route}')")
        page.wait_for_timeout(500)
        if route == "hero/wraith":
            page.wait_for_timeout(2500)  # let the hero introduction finish
    check(not errors, f"all routes load without errors {errors[:2]}")

    page.evaluate("go('heroes')")
    page.wait_for_function("[...document.querySelectorAll('#heroGrid img[data-art]')].slice(0, 6).every(i => i.complete && i.naturalWidth > 0)", timeout=10000)
    srcs = page.evaluate("[...document.querySelectorAll('#heroGrid img[data-art]')].slice(0, 6).map(i => i.getAttribute('src'))")
    check(all(s.startswith("art/") for s in srcs), f"hero cards load their portraits from art/ ({srcs[:2]})")
    plates = page.evaluate("[...document.querySelectorAll('#heroGrid .hero-name-img')].slice(0, 6).map(i => [i.getAttribute('src'), i.complete && i.naturalWidth > 0])")
    check(all(s.startswith("art/") and s.endswith(".svg") and ok for s, ok in plates), "hero name plates load from art/")

    # A hero introduction plays with its layers from art/.
    page.evaluate("go('heroes')")
    page.wait_for_timeout(300)
    page.evaluate("window.__intro=[];addEventListener('companion-hero-intro',e=>window.__intro.push(e.detail))")
    page.locator('#heroGrid .ux-hero[data-hero="haze"] .ux-hero-open').click()
    page.wait_for_timeout(600)
    layers = page.evaluate("[...document.querySelectorAll('.dc-intro img')].map(i => [i.getAttribute('src'), i.complete && i.naturalWidth > 0])")
    check(len(layers) >= 2 and all(s.startswith("art/") and ok for s, ok in layers), f"hero introduction layers load from art/ ({len(layers)})")
    page.wait_for_timeout(3000)

    page.evaluate("go('compare')")
    page.wait_for_function("document.querySelectorAll('.ux-cmp-stage img').length >= 4 && [...document.querySelectorAll('.ux-cmp-faceoff img')].every(i => i.complete && i.naturalWidth > 0)", timeout=10000)
    check(page.evaluate("[...document.querySelectorAll('.ux-cmp-faceoff img')].every(i => i.getAttribute('src').startsWith('art/'))"), "Compare face-off and name plates load from art/")

    page.evaluate("go('items')")
    page.wait_for_function("[...document.querySelectorAll('#itemGrid img[data-art]')].slice(0, 8).every(i => i.complete && i.naturalWidth > 0)", timeout=10000)
    check(True, "item cards load their icons")
    page.evaluate("""() => {
        const search = document.getElementById("itemSearch");
        search.value = "Extra Charge";
        search.dispatchEvent(new Event("input", {bubbles:true}));
    }""")
    charge = page.locator('#itemGrid img[data-art="item:extracharge"]')
    charge.scroll_into_view_if_needed()
    page.wait_for_function("""() => {
        const image = document.querySelector('#itemGrid img[data-art="item:extracharge"]');
        return image?.complete && image.naturalWidth === 200 && image.naturalHeight === 200;
    }""")
    check(charge.get_attribute("src") == packed["item:extracharge"], "Extra Charge uses the full-size Steam shop tile")
    for width, height in [(390, 844), (1440, 900)]:
        page.set_viewport_size({"width": width, "height": height})
        # The art scales in when it loads and the page slides in: measure where they come to rest.
        charge.evaluate("""image => Promise.all(document.getAnimations()
            .filter(a => a.effect.target?.contains(image) && a.effect.getComputedTiming().endTime !== Infinity)
            .map(a => a.finished.catch(() => {})))""")
        check(charge.evaluate("""image => {
            const mat = image.closest('.ux-shop-mat');
            const card = image.closest('.ux-shop-tile');
            const art = image.getBoundingClientRect();
            const frame = mat.getBoundingClientRect();
            const name = card.querySelector('.ux-shop-name').getBoundingClientRect();
            return Math.abs(art.width - mat.clientWidth) < 1 &&
                Math.abs(art.height - mat.clientHeight) < 1 &&
                Math.abs(art.left - frame.left - mat.clientLeft) < 1 &&
                Math.abs(art.top - frame.top - mat.clientTop) < 1 &&
                getComputedStyle(image).objectFit === 'cover' &&
                Math.abs(name.top - art.bottom) < 1; // the name is under the picture, as in the game
        }"""), f"item art fills the square above its name at {width}px")
    page.set_viewport_size({"width": 390, "height": 844})

    shop = json.loads((ROOT / "docs/wiki/art/game/shop-items/manifest.json").read_text(encoding="utf-8"))["assets"]
    for asset in shop:
        key = "item:" + re.sub(r"[^a-z0-9]", "", asset["name"].lower())
        check(packed.get(key) == "art/" + asset["sha256"][:16] + ".png", f"{asset['name']} uses its Steam tile")
    frostbite = page.locator('#itemGrid img[data-art="item:frostbitecharm"]')
    page.evaluate("""() => {
        const search = document.getElementById("itemSearch");
        search.value = "Frostbite Charm";
        search.dispatchEvent(new Event("input", {bubbles:true}));
    }""")
    frostbite.scroll_into_view_if_needed()
    page.wait_for_function("""() => {
        const image = document.querySelector('#itemGrid img[data-art="item:frostbitecharm"]');
        return image?.complete && image.naturalWidth === 200;
    }""")
    check(frostbite.get_attribute("src") == packed["item:frostbitecharm"], "Frostbite Charm renders the Street Brawl tile")

    # A sound plays from audio/.
    played = page.evaluate("""async () => { const k = Object.keys(window.CompanionSoundData)[0], a = new Audio(window.CompanionSoundData[k]);
      a.volume = 0; try { await a.play(); } catch (e) { return [a.src, String(e)]; } return [a.src, a.duration > 0]; }""")
    check(played[0].startswith(BASE + "/dist/web/audio/") and played[1] is True, f"sounds play from audio/ ({played})")

    # Save offline copy downloads the complete offline file.
    with page.expect_download() as dl:
        page.evaluate("saveArtPack()")
    d = dl.value
    path = d.path()
    check(d.suggested_filename.endswith(".html") and Path(path).stat().st_size > 30_000_000, f"Save offline copy downloads the complete file ({Path(path).stat().st_size:,} bytes)")
    ctx.close()

    # The hosted offline file hands over to the web build (keeping the route), unless ?offline.
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    ctx.route(re.compile(r"^https?://(?!127\.0\.0\.1)"), lambda r: r.abort())
    page = ctx.new_page()
    page.goto(BASE + "/dist/Deadlock_Companion.html#items", wait_until="commit")
    page.wait_for_url(re.compile(r"/dist/web/#items$"), timeout=10000)
    check(True, "hosted offline file hands over to the web build, keeping the route")
    page.goto(BASE + "/dist/Deadlock_Companion.html?offline#items", wait_until="domcontentloaded", timeout=120000)
    check(page.url.endswith("/dist/Deadlock_Companion.html?offline#items"), "?offline keeps the offline file")
    ctx.close()
    # Simulate blocked autoplay, then use real hosted audio on trusted clicks.
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    ctx.route(re.compile(r"^https?://(?!127\.0\.0\.1)"), lambda r: r.abort())
    ctx.add_init_script("""if (location.protocol === 'http:') {
      localStorage.setItem('companion-mix', JSON.stringify({ambience:true}));
      const play = HTMLMediaElement.prototype.play;
      window.tracks = {};
      HTMLMediaElement.prototype.play = function() {
        const key = this.src.includes('companion-title') ? 'title' : this.src.includes('companion-ambience') ? 'home' : '';
        if (key && !navigator.userActivation.hasBeenActive) {
          if (key === 'title') window.blockedTitle = true;
          return Promise.reject(new DOMException('Autoplay denied','NotAllowedError'));
        }
        if (key) tracks[key] = this;
        return play.call(this);
      };
    }""")
    page = ctx.new_page()
    page.goto(BASE + "/dist/web/#home", wait_until="domcontentloaded")
    page.wait_for_function("window.blockedTitle && window.CompanionSplash?.active")
    check(page.get_by_role("button", name="Play with sound", exact=True).count() == 0, "blocked startup audio leaves the splash button-free")
    page.locator(".dc-splash").wait_for(state="detached", timeout=10000)
    page.evaluate("CompanionUX.openSettings ? CompanionUX.openSettings() : document.querySelector('.ux-settings-open')?.click()")
    page.locator("#ux-settings").get_by_role("button", name="Replay", exact=True).click(timeout=8000)
    page.wait_for_function("tracks.title?.currentTime > .1", timeout=7000)
    check(True, "the Settings replay starts the title music on a trusted click")
    page.keyboard.press("Escape")
    page.wait_for_function("tracks.home?.currentTime > .1", timeout=8000)
    check(page.locator(".dc-home-music").count() == 0, "no Play music button on Home (owner decision)")
    ctx.close()

    # On a hero's page the shop's pictures come in early, before the shop is opened. Not with data saver on.
    for saver in (False, True):
        ctx = browser.new_context(viewport={"width": 1440, "height": 900})
        ctx.route(re.compile(r"^https?://(?!127\.0\.0\.1)"), lambda r: r.abort())
        if saver:
            ctx.add_init_script("Object.defineProperty(Navigator.prototype, 'connection', {get: () => ({saveData: true, effectiveType: '4g'})})")
        page = ctx.new_page()
        asked = set()
        page.on("requestfinished", lambda r: asked.add(r.url.split("/dist/web/")[-1]))
        page.goto(BASE + "/dist/web/#hero/vindicta/abilities", wait_until="load")
        want = set(page.evaluate("Object.entries(artEmbedded).filter(([k, v]) => /^(item|shop):/.test(k) && v.startsWith('art/')).map(([, v]) => v)"))
        for _ in range(8 if saver else 60):
            if want <= asked:
                break
            page.wait_for_timeout(500)
        if saver:
            check(len(want & asked) < len(want) / 2, f"data saver: the shop's pictures wait until it opens ({len(want & asked)} of {len(want)})")
        else:
            check(len(want) > 150 and want <= asked, f"a hero's page brings in the shop's pictures early ({len(want & asked)} of {len(want)})")
        ctx.close()

    # The Build tab shows first; the closed shop's cards come in a quiet moment after it, or at once when it is opened.
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    ctx.add_init_script("window.CompanionSplash={settingsRow(){},stub:true}")
    ctx.route(re.compile(r"^https?://(?!127\.0\.0\.1)"), lambda r: r.abort())
    page = ctx.new_page()
    page.goto(BASE + "/dist/web/#hero/vindicta/abilities", wait_until="load")
    go = """async ([hero, press]) => { const count = () => document.querySelectorAll('#builder .bp-shop .ux-shop-tile').length;
      location.hash = 'hero/' + hero + '/planner'; await new Promise(r => addEventListener('hashchange', r, {once: true})); await new Promise(r => setTimeout(r));
      const first = count(); if (press) document.querySelector('#builder .bs-door').click(); return [first, count()]; }"""
    first, _ = page.evaluate(go, ["vindicta", False])
    check(first == 0, f"the Build tab opens without making the closed shop's cards ({first})")
    page.wait_for_function("document.querySelectorAll('#builder .bp-shop .ux-shop-tile').length > 100", timeout=10000)
    check(page.locator("#builder dialog.bs-screen[open]").count() == 0, "the cards are made soon after, with the shop still closed")
    first, opened = page.evaluate(go, ["haze", True])
    check(first == 0 and opened > 100, f"opening the shop right away makes them at once ({first}, then {opened})")
    ctx.close()
    browser.close()
server.shutdown()

print(f"\n{len(fails)} failure(s)")
raise SystemExit(1 if fails else 0)
