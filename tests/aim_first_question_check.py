"""Aim trainer: the first visit asks for mouse DPI and sens, once, and never over settings that exist (James, 2027-01-01)."""
import functools, http.server, json, os, pathlib, sys, threading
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
URL = f"http://127.0.0.1:{server.server_port}/index.html?debug"
CFG = "(({dpi, sens, asked}) => ({dpi, sens, asked}))(__aim.cfg())"
# A stand-in for the synced copy, slow to answer, with settings made on another PC.
CLOUD = """const snap = { docs: [], metadata: {} }, later = v => new Promise(r => setTimeout(() => r(v), 1200));
  const doc = { get: () => later({ exists: true, data: () => ({ cfgJ: JSON.stringify({ dpi: 1600, sens: 1.1, ts: 5, prog: { n: 7 } }) }) }), set: async () => {} };
  window.claude = { use: async k => k === 'db' ? { collection: () => ({ get: () => later(snap) }), doc: () => doc } : k === 'user' ? { id: async () => 'x' } : null };"""
with sync_playwright() as p:
    browser = p.chromium.launch(); errors = []
    def visit(stored=None, script=None, size=(1280, 720)):
        page = browser.new_context(viewport={"width": size[0], "height": size[1]}).new_page(); page.set_default_timeout(9000); page.on("pageerror", lambda e: errors.append(str(e)))
        if stored: page.add_init_script(f"if (!localStorage.getItem('dac.cfg')) localStorage.setItem('dac.cfg', {json.dumps(json.dumps(stored))})")
        if script: page.add_init_script(script)
        page.goto(URL); page.wait_for_function("window.__aim"); return page
    page = visit(); ask = page.locator("#ask"); ask.wait_for()
    check(page.evaluate("document.activeElement.id") == "askDpi", "a new player is asked, ready to type")
    if SHOTS: page.screenshot(path=f"{SHOTS}/ask.png")
    page.locator("#askSave").click(); check(ask.is_visible(), "it can't be saved empty")
    page.locator("#askDpi").fill("600"); page.locator("#askSens").fill("1.25"); page.keyboard.press("Enter"); ask.wait_for(state="hidden")
    check(page.evaluate(CFG) == {"dpi": 600, "sens": 1.25, "asked": True}, "600 DPI and 1.25 sens are used")
    page.reload(); page.wait_for_function("window.__aim"); page.wait_for_timeout(500)
    check(not ask.is_visible() and page.evaluate("__aim.cfg().dpi") == 600, "they are remembered, and it does not ask again")
    page.locator("#gear").click(); check(page.locator("#dpi").input_value() == "600", "the settings show the same number")
    page = visit(); page.locator("#askSkip").click(); page.reload(); page.wait_for_function("window.__aim"); page.wait_for_timeout(500)
    check(not page.locator("#ask").is_visible() and page.evaluate("__aim.cfg().dpi") == 800, "skipping keeps 800 and does not ask again")
    page = visit({"dpi": 600, "sens": .8}); page.wait_for_timeout(500)
    check(not page.locator("#ask").is_visible(), "someone who set their DPI before is not asked")
    page = visit(script=CLOUD); page.wait_for_timeout(600); early = page.locator("#ask").is_visible(); page.wait_for_timeout(1500)
    got = page.evaluate("[__aim.cfg().dpi, __aim.cfg().prog.n]")
    check(not early and not page.locator("#ask").is_visible() and got == [1600, 7], f"synced settings and progress are kept, without asking {got}")
    page = visit(size=(360, 640)); page.locator("#ask").wait_for(); box = page.locator("#askSave").bounding_box()
    wide = page.evaluate("[...document.querySelectorAll('#ask input, #ask button')].every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })")
    check(wide and box["y"] + box["height"] <= 640, "it fits on a phone")
    if SHOTS: page.screenshot(path=f"{SHOTS}/ask-phone.png")
    check(not errors, f"no errors on the page {errors[:2]}")
    browser.close()
print(f"\n{bad} failure(s)")
sys.exit(bool(bad))
