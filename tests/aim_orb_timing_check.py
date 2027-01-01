"""Aim trainer: soul orbs can only be hit in the game's own window, 0.65 to 1.35 s after they pop, and the Orb timing drill says
what went wrong (James, 2027-01-01). A robot player shoots at set moments."""
import functools, http.server, os, pathlib, sys, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[1] / "aim-coach")
SHOTS = os.environ.get("SHOTS")
bad = 0
def check(ok, label):
    global bad; bad += not ok; print(("PASS " if ok else "FAIL ") + label, flush=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
# When to shoot, in seconds after the orb pops, and how far off to the side it is (metres).
PLAN = [("early", [.25], 0), ("good", [.72], 0), ("none", [], 0), ("both", [.25, .8], 0), ("wide", [.8], 4), ("last", [1.2], 0)]
ROBOT = """plan => { const d = E.SC.orbtime, init = d.init, tick = d.tick; window.seen = [];
  const press = k => document.dispatchEvent(new MouseEvent(k, { button: 0 }));
  d.init = R => { window.run = R; init.call(d, R); };
  d.tick = (R, dt) => { tick.call(d, R, dt); press('mouseup'); const t = R.targets[0]; if (!t) return; const [, at, side] = plan[(R.timing.n - 1) % plan.length];
    t.p = [side, 0, 12]; t.v = [0, 0, 0]; t.todo = t.todo || at.slice(); window.age = R.c - t.born; if (t.todo.length && age >= t.todo[0]) { t.todo.shift(); press('mousedown'); } }; }"""
with sync_playwright() as p:
    browser = p.chromium.launch(); page = browser.new_page(viewport={"width": 1280, "height": 720}); page.set_default_timeout(30000)
    errors = []; page.on("pageerror", lambda e: errors.append(str(e)))
    # Only pretend to lock the mouse: a real lock, even in a hidden browser, traps the mouse of whoever is at the PC.
    page.add_init_script("let held = null; const tell = () => document.dispatchEvent(new Event('pointerlockchange')); Object.defineProperty(Document.prototype, 'pointerLockElement', { get: () => held }); Element.prototype.requestPointerLock = async function () { held = this; tell(); }; Document.prototype.exitPointerLock = () => { held = null; tell(); }; window.addEventListener('mousemove', e => { if (e.isTrusted) e.stopImmediatePropagation(); }, true)")
    page.goto(f"http://127.0.0.1:{server.server_port}/index.html?debug"); page.locator("#heroPick").wait_for()
    page.locator("#heroPick").evaluate("b => b.click()"); page.locator("#plates [data-h=wraith]").click()
    window = page.evaluate("""() => { const orb = { kind: 'orb' }; return [E.SC.orbtime.count, E.SC.orbtime.free, __aim.buildSession().first]; }""")
    check(window == [20, 1, True], "a new player's first look stays as it was")
    page.evaluate("() => { __aim.prog().n = 3; __aim.prog().sens = { sens: .8, ts: Date.now() }; }")
    ids = page.evaluate("__aim.buildSession().items.map(i => i.id)")
    check(ids.count("orbtime") == 1, f"every later session has one timing round ({', '.join(ids)})")
    if SHOTS: # the drill as it looks, without the robot
        page.evaluate("async () => { const d = E.SC.orbtime, t = d.tick; d.tick = (R, dt) => { window.run = R; t.call(d, R, dt); }; window.plain = () => { d.tick = t; }; await E.lock(); E.start('orbtime'); document.body.classList.add('playing'); }")
        for name, when in [("dim", .3), ("lit", .8)]:
            page.wait_for_function(f"window.run && run.targets[0] && run.c - run.targets[0].born > {when} && run.c - run.targets[0].born < {when} + .2", polling=10); page.screenshot(path=f"{SHOTS}/orb-{name}.png")
        page.evaluate("() => { E.abort(); plain(); document.body.classList.remove('playing'); window.run = null; }")
    page.evaluate(ROBOT, PLAN)
    page.evaluate("E.SC.orbtime.count = 12"); page.evaluate("document.querySelector('[data-play=orbtime]') || __aim.go('train')")
    page.locator("[data-play=orbtime]").evaluate("b => b.click()")
    page.locator("#rAgain").wait_for(timeout=60000)
    got = page.evaluate("__aim.Store.sessions.slice(-1)[0]"); t = got["timing"]
    check(t["n"] == 12 and t["hit"] == 6, f"12 orbs, 6 hit: only the shots inside the window count {t}")
    check(t["clean"] == 4, "a hit without an early shot is clean timing")
    check(t["early"] == 4, "early shots do nothing and are called too early, also when a later shot hits")
    check(t["slow"] == 2 and t["missed"] == 2, "no shot is too slow, a shot beside it is a miss")
    check(0.15 < t["avg"] < 0.45, f"the time counts from when it lights up ({t['avg']} s)")
    check(got["score"] == 42, f"the score is out of 100, with half for a late save ({got['score']})")
    if SHOTS: page.screenshot(path=f"{SHOTS}/orb-result.png")
    # Orb lane: the same window.
    lane = page.evaluate("""async () => { const d = E.SC.lane, tick = d.tick, seen = []; document.querySelector('#rClose').click();
      d.tick = (R, dt) => { tick.call(d, R, dt); for (const t of R.targets) if (t.kind === 'orb') seen.push([t.open, t.life]); }; await E.lock(); E.start('lane'); await new Promise(r => setTimeout(r, 9000)); E.abort(); return seen; }""")
    check(lane and all(o == [0.65, 1.35] for o in lane), "orbs in Orb lane have the same window")
    # Free play: every Play button sits inside its card, at each width.
    out = []
    page.evaluate("__aim.go('train')")
    for w in [1920, 1280, 1100, 820, 390]:
        page.set_viewport_size({"width": w, "height": 800}); page.wait_for_timeout(200)
        out += page.evaluate("w => [...document.querySelectorAll('#cards .card')].filter(c => { const b = c.querySelector('button').getBoundingClientRect(), r = c.getBoundingClientRect(); return !b.height || b.bottom > r.bottom || b.right > r.right; }).map(c => w + ' ' + c.querySelector('h3').textContent)", w)
        if SHOTS: page.screenshot(path=f"{SHOTS}/cards-{w}.png")
    check(not out, f"every Play button sits inside its card {out}")
    check(not errors, f"no errors on the page {errors[:2]}")
    browser.close()
print(f"\n{bad} failure(s)")
sys.exit(bool(bad))
