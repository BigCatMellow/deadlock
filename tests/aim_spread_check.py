"""Aim trainer: with the crosshair dead on a still target and the trigger held, single-bullet guns hit (James, 2027-01-01).
Before, the spread grew to 3 degrees on every gun; in the game each gun has its own small maximum."""
import functools, http.server, json, pathlib, sys, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[1] / "aim-coach")
bad = 0
def check(ok, label):
    global bad; bad += not ok; print(("PASS " if ok else "FAIL ") + label, flush=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
heroes = {h["id"]: h for h in json.loads((ROOT / "heroes.json").read_text(encoding="utf-8"))}
check(all("penMax" in h["gun"] for h in heroes.values()), "every gun has its own largest spread")
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as p:
    browser = p.chromium.launch(); page = browser.new_page(viewport={"width": 1280, "height": 720}); page.set_default_timeout(9000)
    # Only pretend to lock the mouse: a real lock, even in a hidden browser, traps the mouse of whoever is at the PC.
    page.add_init_script("let held = null; const tell = () => document.dispatchEvent(new Event('pointerlockchange')); Object.defineProperty(Document.prototype, 'pointerLockElement', { get: () => held }); Element.prototype.requestPointerLock = async function () { held = this; tell(); }; Document.prototype.exitPointerLock = () => { held = null; tell(); }; window.addEventListener('mousemove', e => { if (e.isTrusted) e.stopImmediatePropagation(); }, true)")
    page.goto(f"http://127.0.0.1:{server.server_port}/index.html?debug"); page.locator("#heroPick").wait_for()
    page.evaluate("""() => { E.SC.still = { id: 'still', name: 'Still', type: 'click', dur: 60, free: 1, init(R) { window.run = R; window.shots = []; const put = R.bul.push; R.bul.push = function (b) { shots.push([b.id, Math.atan(b.v[0] / b.v[2]) * 57.29578, Math.atan(b.v[1] / b.v[2]) * 57.29578]); return put.call(this, b); };
      R.targets.push({ kind: 'hero', holes: [], p: [0, -1.1, 18], v: [0, 0, 0], r: .36, bh: 1.55, hy: 1.72, hr: .16, hp: 1e9, max: 1, born: 0, id: 1, color: '#888', name: 'Still' }); } }; }""")
    for hero in ["wraith", "necro", "hornet", "frank", "haze", "inferno"]:
        page.locator("#heroPick").evaluate("b => b.click()"); page.locator(f"#plates [data-h={hero}]").click()
        page.evaluate("async () => { await E.lock(); E.start('still'); }"); page.wait_for_timeout(1500)
        page.mouse.down(); page.wait_for_timeout(2500); page.mouse.up(); page.wait_for_timeout(400)
        shots, hit = page.evaluate("[run.shots, run.pelHit]"); page.evaluate("E.abort()"); page.wait_for_timeout(150)
        check(shots >= 5 and hit == shots, f"{heroes[hero]['name']}: {hit} of {shots} bullets hit a still target at 18 m")
    # Shotguns: every pellet lands at its own place in the game's pattern, the first one dead centre.
    for hero in [h for h in heroes if heroes[h]["gun"]["pellets"] > 1]:
        g = heroes[hero]["gun"]
        page.locator("#heroPick").evaluate("b => b.click()"); page.locator(f"#plates [data-h={hero}]").click()
        page.evaluate("async () => { await E.lock(); E.start('still'); }"); page.wait_for_timeout(1350)
        page.mouse.down(); page.wait_for_timeout(1300); page.mouse.up(); page.wait_for_timeout(150)
        shots, hit = page.evaluate("[shots, run.pelHit]"); page.evaluate("E.abort()"); page.wait_for_timeout(120)
        most = (g["spread"] + g["penMax"]) * g["patSpread"] + .02; n = g["pellets"]
        off = [max(abs(x - g["pat"][i % n][0]), abs(y - g["pat"][i % n][1])) for i, (_, x, y) in enumerate(shots)]
        check(len(shots) >= 2 * n and len(shots) % n == 0 and max(off) <= most and max(off[::n]) < .01, f"{heroes[hero]['name']}: {len(shots) // n} shots of {n} pellets follow the pattern (furthest off {max(off):.2f} of {most:.2f} degrees), {hit} hits at 18 m")
    browser.close()
print(f"\n{bad} failure(s)")
sys.exit(bool(bad))
