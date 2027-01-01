"""The hosted site keeps its pictures between visits, and an update still arrives at once. Run tests/build.py first.
Serves a copy of dist/web that never lets the browser trust its own cache, and counts what is really asked for."""
import functools, http.server, json, pathlib, re, shutil, sys, tempfile, threading, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[1]
fails = []
def check(ok, label):
    print(("PASS " if ok else "FAIL ") + label, flush=True)
    if not ok: fails.append(label)
work = pathlib.Path(tempfile.mkdtemp(prefix="keep-pictures-")); site = work / "web"
shutil.copytree(ROOT / "dist" / "web", site)
asked = []
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header("Cache-Control", "no-store"); super().end_headers()
    def do_GET(self):
        asked.append(self.path); super().do_GET()
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Handler, directory=str(work)))
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{server.server_port}/web/"
pictures = lambda: [a for a in asked if "/art/" in a]
STORE = "companion-pictures-v1"
kept = lambda page: page.evaluate("async n => (await (await caches.open(n)).keys()).map(r => r.url.split('/').pop())", STORE)
def visit(ctx, settle=3500):
    asked.clear(); page = ctx.new_page(); start = time.time()
    page.goto(BASE + "#heroes", wait_until="load"); loaded = time.time() - start; page.wait_for_timeout(settle)
    broken = page.evaluate("[...document.querySelectorAll('img')].filter(i => i.src.includes('/art/') && i.complete && !i.naturalWidth).length")
    return page, loaded, broken
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(); ctx = browser.new_context(viewport={"width": 1440, "height": 900})
        ctx.add_init_script("window.CompanionSplash={settingsRow(){},stub:true}")
        ctx.route(re.compile(r"^https?://(?!127\.0\.0\.1)"), lambda r: r.abort())
        page, first, _ = visit(ctx); page.evaluate("navigator.serviceWorker.ready.then(() => 0)"); one = len(pictures()); page.close()
        page, _, _ = visit(ctx, 6000); page.close()   # fills the store with what the first visit got before the keeper was there
        page, third, broken = visit(ctx); again = len(pictures()); have = kept(page)
        check(one > 50 and again <= one * .05, f"a later visit asks for almost no pictures ({one} the first time, {again} later; {len(have)} kept)")
        check(broken == 0, "every kept picture shows")
        check(any(a.split("?")[0].endswith("/web/") for a in asked), "the page itself is always asked for")
        check(all(re.fullmatch(r"[0-9a-f]{16}\.\w+", n) for n in have), "only pictures named after their contents are kept")
        page.close()

        # An update: new words on the page and one picture gone from the list.
        html = (site / "index.html").read_text(encoding="utf-8"); (site / "index.html").write_text(html.replace("<title>", "<title>UPDATED ", 1), encoding="utf-8")
        sw = (site / "sw.js").read_text(encoding="utf-8"); gone = have[0]; (site / "sw.js").write_text(sw.replace(json.dumps(gone) + ",", "", 1), encoding="utf-8")
        page, _, _ = visit(ctx)
        check(page.title().startswith("UPDATED"), "an update to the page shows on the very next visit")
        check(gone not in kept(page), "a picture that is no longer used is thrown away")
        page.close()

        # No room or no store: the site works as before.
        page = ctx.new_page(); page.goto(BASE + "#heroes", wait_until="load")
        size = page.evaluate("async n => { const c = await caches.open(n); let s = 0; for (const r of await c.keys()) s += (await (await c.match(r)).blob()).size; return s }", STORE)
        check(size < 45_000_000, f"it takes little room ({size / 1e6:.1f} MB kept after these visits)")
        ctx.close()
        ctx = browser.new_context(service_workers="block"); ctx.route(re.compile(r"^https?://(?!127\.0\.0\.1)"), lambda r: r.abort())
        ctx.add_init_script("window.CompanionSplash={settingsRow(){},stub:true}")
        errors = []; page = ctx.new_page(); page.on("pageerror", lambda e: errors.append(str(e))); page.goto(BASE + "#heroes", wait_until="load"); page.wait_for_timeout(1500)
        check(not errors and page.evaluate("[...document.querySelectorAll('img')].filter(i => i.src.includes('/art/') && i.naturalWidth).length") > 10, f"without the keeper the site works as before {errors[:1]}")
        ctx.close(); browser.close()
finally:
    server.shutdown(); shutil.rmtree(work, ignore_errors=True)
print(f"\n{len(fails)} failure(s)")
sys.exit(1 if fails else 0)
