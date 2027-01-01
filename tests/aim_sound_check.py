"""aim-coach: the hero picker shows whole pictures, and guns and hits play the game's sounds. Served over http, because fetch needs it."""
import functools, http.server, json, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1] / "aim-coach"
SHOTS = sys.argv[1] if len(sys.argv) > 1 else ""
bad = 0


def check(ok, text):
    global bad
    bad += not ok
    print("PASS" if ok else "FAIL", text)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


heroes = json.loads((ROOT / "heroes.json").read_text(encoding="utf-8"))
sounds = json.loads((ROOT / "assets/sound/sounds.json").read_text(encoding="utf-8"))
check(set(sounds["guns"]) == {h["id"] for h in heroes}, f"every hero has a gun sound ({len(sounds['guns'])})")
check({p.name for p in (ROOT / "assets/sound").glob("*.mp3")} == set(sounds["source"]), "the sound files match the list")
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as p:
    browser = p.chromium.launch()
    for width, height in [(1920, 1130), (1280, 720), (390, 844)]:
        page = browser.new_page(viewport={"width": width, "height": height}); page.set_default_timeout(8000); errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(f"http://127.0.0.1:{server.server_port}/index.html?debug"); page.locator("#heroPick").wait_for()
        page.locator("#heroPick").evaluate("b => b.click()"); page.wait_for_timeout(500)
        r = page.evaluate("""() => { const t = [...document.querySelectorAll('#plates .plate')].map(b => b.getBoundingClientRect()), x = document.getElementById('heroX').getBoundingClientRect(), c = document.querySelector('#heroes .mcard');
          return { n: t.length, shape: t.every(b => Math.abs(b.width / b.height - 480 / 162) < .05), gap: t[1].left - t[0].right, close: x.top >= 0 && x.bottom <= innerHeight, wide: c.scrollWidth > c.clientWidth } }""")
        check(r["n"] == len(heroes) and r["shape"] and r["gap"] >= 7 and r["close"] and not r["wide"], f"[{width}] whole pictures, spaced out, Close in view ({r})")
        if SHOTS: page.screenshot(path=f"{SHOTS}/aim-{width}.png")
        check(not errors, f"[{width}] no page errors {errors}")
        if width == 1280:
            n = page.evaluate("""async files => { const ac = new OfflineAudioContext(1, 1, 44100); const bad = [];
              await Promise.all(files.map(async f => { try { const b = await ac.decodeAudioData(await (await fetch('assets/sound/' + f)).arrayBuffer()); if (b.duration < .03) bad.push(f); } catch (e) { bad.push(f); } })); return bad }""", list(sounds["source"]))
            check(not n, f"every sound can be played ({n})")
        page.close()
    # Fire for real: which sounds start, and does a beam stop again.
    for hero, kind in [("haze", "fire"), ("bebop", "loop")]:
        page = browser.new_page(viewport={"width": 1280, "height": 720}); page.set_default_timeout(8000)
        page.add_init_script("let held = null; const tell = () => document.dispatchEvent(new Event('pointerlockchange')); Object.defineProperty(Document.prototype, 'pointerLockElement', { get: () => held }); Element.prototype.requestPointerLock = async function () { held = this; tell(); }; Document.prototype.exitPointerLock = () => { held = null; tell(); }; window.addEventListener('mousemove', e => { if (e.isTrusted) e.stopImmediatePropagation(); }, true)")  # a pretend lock: a real one traps the mouse of whoever is at the PC
        page.add_init_script("""window.played = []; const names = new WeakMap(), ab = new WeakMap(), rd = Response.prototype.arrayBuffer, dec = BaseAudioContext.prototype.decodeAudioData, st = AudioBufferSourceNode.prototype.start, sp = AudioBufferSourceNode.prototype.stop;
          Response.prototype.arrayBuffer = async function () { const b = await rd.call(this); ab.set(b, this.url.split('/').pop()); return b };
          BaseAudioContext.prototype.decodeAudioData = async function (b) { const n = ab.get(b), r = await dec.call(this, b); names.set(r, n); return r };
          AudioBufferSourceNode.prototype.start = function () { played.push(names.get(this.buffer) || 'plain'); st.apply(this, arguments) };
          AudioBufferSourceNode.prototype.stop = function () { played.push('stop ' + names.get(this.buffer)); sp.apply(this, arguments) };""")
        page.goto(f"http://127.0.0.1:{server.server_port}/index.html?debug"); page.locator("#heroPick").wait_for()
        page.locator("#heroPick").evaluate("b => b.click()"); page.locator(f"#plates [data-h={hero}]").click()
        page.locator("canvas").first.evaluate("c => { c.hidden = false; }")
        page.evaluate("async () => { await E.lock(); }"); page.wait_for_timeout(1200)
        check(page.evaluate("E.locked()"), f"{hero}: the mouse is locked")
        page.evaluate("E.start(Object.keys(E.SC)[0])"); page.wait_for_timeout(4200)
        page.mouse.down(); page.wait_for_timeout(900); page.mouse.up(); page.wait_for_timeout(700)
        got = page.evaluate("played"); mine = set(sum([v if isinstance(v, list) else [v] for v in sounds["guns"][hero].values()], []))
        shots = [n for n in got if n in mine]
        check(shots and "plain" not in got, f"{hero}: the gun plays its own sounds ({got[:12]})")
        if kind == "fire": # sweep over the targets until something is hit
            page.evaluate("E.start('range')"); page.wait_for_timeout(1600)
            move = "([x, y]) => document.dispatchEvent(new MouseEvent('mousemove', { movementX: x, movementY: y }))"
            page.evaluate(move, [0, 90]); page.mouse.down()  # the range has paper heroes left, right and ahead
            for i in range(400):
                page.evaluate(move, [20 if (i + 45) // 90 % 2 else -20, 0]); page.wait_for_timeout(20)
                if i % 20 == 19 and page.evaluate("played.some(n => /^(hit|crit)-/.test(n)) && played.some(n => /^(kill|orb)-/.test(n))"): break
            page.mouse.up(); got = page.evaluate("[...new Set(played)]")
            check(any(n.startswith(("hit-", "crit-")) for n in got) and any(n.startswith(("kill-", "orb-")) for n in got), f"a hit and a kill play the game's sounds ({got})")
        if kind == "loop": check(got.count(f"{hero}-loop.mp3") == 1 and f"stop {hero}-loop.mp3" in got and f"{hero}-end.mp3" in got, f"{hero}: one beam, and it ends")
        page.close()
    browser.close()
print(f"\n{bad} failure(s)")
sys.exit(bool(bad))
