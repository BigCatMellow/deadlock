"""Aim trainer: the drawn hero is the hit area (James, 2027-01-01). Real shots at drawn parts hit, shots at empty paper miss.
Optional: a folder for pictures."""
import base64, functools, http.server, pathlib, re, sys, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[1] / "aim-coach"
SHOTS = sys.argv[1] if len(sys.argv) > 1 else ""
bad = 0
def check(ok, label):
    global bad; bad += not ok; print(("PASS " if ok else "FAIL ") + label, flush=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as p:
    browser = p.chromium.launch(); page = browser.new_page(viewport={"width": 1600, "height": 900}); page.set_default_timeout(9000); errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    # Only pretend to lock the mouse: a real lock, even in a hidden browser, traps the mouse of whoever is at the PC.
    page.add_init_script("let held = null; const tell = () => document.dispatchEvent(new Event('pointerlockchange')); Object.defineProperty(Document.prototype, 'pointerLockElement', { get: () => held }); Element.prototype.requestPointerLock = async function () { held = this; tell(); }; Document.prototype.exitPointerLock = () => { held = null; tell(); }; window.addEventListener('mousemove', e => { if (e.isTrusted) e.stopImmediatePropagation(); }, true)")
    page.goto(f"http://127.0.0.1:{server.server_port}/index.html?debug"); page.locator("#heroPick").wait_for()
    page.locator("#heroPick").evaluate("b => b.click()"); page.locator("#plates [data-h=haze]").click()  # no spread, fast bullets
    page.wait_for_function("Object.keys(Range.HEADS).every(id => Range.sheet(id))")
    # Points on every picture, from its own pixels: drawn ones, and empty ones clear of the figure and the head ring.
    points = page.evaluate("""async () => { const out = {};
      for (const id of Object.keys(Range.HEADS)) { const img = new Image(); img.src = `assets/range/${id}.webp`; await img.decode(); const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
        const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data, [hx, hy] = Range.HEADS[id], H = 1.6 / (1 - hy), W = H * c.width / c.height, a = (x, y) => x >= 0 && y >= 0 && x < c.width && y < c.height ? d[((y | 0) * c.width + (x | 0)) * 4 + 3] : 0;
        const ink = [], gap = [], m = c.height / H; for (let y = 3; y < c.height; y += 6) for (let x = 3; x < c.width; x += 6) { const u = x / m - hx * W, v = .12 + H - y / m; if (a(x, y) > 200) { ink.push([u, v]); continue; }
          let near = Math.hypot(u, v - 1.72) < .24; const R = Math.ceil(.08 * m); for (let j = -R; j <= R && !near; j++) for (let i = -R; i <= R; i++) if (i * i + j * j <= R * R && a(x + i, y + j) > 127) { near = true; break; } if (!near) gap.push([u, v]); }
        out[id] = { ink, gap }; } return out; }""")
    for size in (1, .6, 1.5):
        r = page.evaluate("""([points, k]) => { const miss = [], extra = []; for (const [id, { ink, gap }] of Object.entries(points)) { const t = { pic: id, k, hy: 1.72 * Math.max(1, k) }, at = ([u, v]) => Range.body(t, u * k, (v - 1.72) * k + t.hy);
          const a = ink.filter(q => !at(q)).length, b = gap.filter(at); if (a) miss.push(id + ' ' + a + ' of ' + ink.length); if (b.length) extra.push(id + ' ' + b.length + ' of ' + gap.length + ' at ' + b[0].map(x => x.toFixed(2))); } return { miss, extra, n: Object.keys(points).length }; }""", [points, size])
        check(r["n"] == 26 and not r["miss"] and not r["extra"], f"size {size}: every drawn part counts and empty paper does not, on {r['n']} pictures ({r})")
    page.evaluate("""() => { E.SC.still = { id: 'still', name: 'Still', type: 'click', dur: 60, free: 1, init(R) { window.run = R; for (const t of window.still) R.targets.push(Object.assign({ kind: 'hero', holes: [], v: [0, 0, 0], k: 1, r: .36, bh: 1.55, hy: 1.72, hr: .16, hp: 1e9, max: 1, born: 0, id: 1, color: '#888', name: 'Still' }, t)); } }; }""")
    def shoot(hero, u, v):
        page.evaluate("async t => { window.still = [t]; await E.lock(); E.start('still'); }", {"pic": hero, "p": [-u, -v, 18]}); page.wait_for_timeout(1350)
        page.mouse.down(); page.wait_for_timeout(350); page.mouse.up(); page.wait_for_timeout(120)
        out = page.evaluate("[run.shots, run.pelHit, run.pelHead]"); page.evaluate("E.abort()"); return out
    for hero in ("kelvin", "atlas", "astro"):
        out = [q for q in points[hero]["ink"] if abs(q[0]) > .5]; far = max(out, key=lambda q: abs(q[0])); far = min(out, key=lambda q: abs(abs(q[0]) - abs(far[0]) + .05))
        shots, hit, _ = shoot(hero, *far); check(shots and hit == shots, f"{hero}: {hit} of {shots} shots at the drawn edge, {abs(far[0]):.2f} m from the middle, hit")
        gap = max(points[hero]["gap"], key=lambda q: abs(q[0]) + q[1]); shots, hit, _ = shoot(hero, *gap); check(shots and not hit, f"{hero}: {hit} of {shots} shots at an empty corner hit")
    shots, hit, head = shoot("haze", 0, 1.72); check(shots and head == shots, f"haze: {head} of {shots} shots at the ring are headshots")
    if SHOTS:
        y = -1.6; page.evaluate("async a => { window.still = a; await E.lock(); E.start('still'); }", [{"pic": h, "p": [x, y, 7], "k": k, "r": .36 * k, "hr": .16 * k, "hy": 1.72 * max(1, k)} for h, x, k in [("kelvin", -5, 1), ("atlas", -3, 1), ("haze", -1.2, 1), ("astro", .8, 1), ("wraith", 2.6, .7), ("dynamo", 4.8, 1.35)]])
        page.wait_for_timeout(1600); pathlib.Path(SHOTS, "hitarea.png").write_bytes(base64.b64decode(page.evaluate("new Promise(r => requestAnimationFrame(() => r(document.getElementById('cv').toDataURL().split(',')[1])))"))); page.evaluate("E.abort()")
    check(not errors, f"no page errors {errors[:2]}")
    browser.close()
print(f"\n{bad} failure(s)")
sys.exit(bool(bad))
