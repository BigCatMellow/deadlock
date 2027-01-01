"""Hero pages in different window shapes: nothing wider than the window, the figure uses the room, the name is under it. Run tests/build.py first."""
import pathlib
from playwright.sync_api import sync_playwright
URL = (pathlib.Path(__file__).resolve().parents[1] / "dist" / "Deadlock_Companion.html").as_uri()
fails = []
def check(ok, label):
    print(("PASS " if ok else "FAIL ") + label)
    if not ok: fails.append(label)
with sync_playwright() as p:
    browser = p.chromium.launch()
    # Mac and Linux have no Bahnschrift, and their letters are wider. The second round uses a wide font on every computer.
    WIDE = "".join(f'@font-face{{font-family:"{n}";src:local("Verdana"),local("DejaVu Sans")}}' for n in ("Bahnschrift", "Bahnschrift SemiCondensed"))
    for wide, w, h in ((f, *s) for f in (False, True) for s in ((390, 844), (730, 900), (780, 900), (994, 948), (1000, 1250), (1100, 860), (1180, 860), (1024, 700), (1250, 800), (1500, 950), (2200, 900))):
        page = browser.new_page(viewport={"width": w, "height": h}, reduced_motion="reduce")
        page.add_init_script("window.CompanionSplash={settingsRow(){},stub:true}")
        if wide: page.add_init_script("new MutationObserver((m, o) => { if (document.head) { o.disconnect(); document.head.insertAdjacentHTML('beforeend', `<style>" + WIDE + "</style>`); } }).observe(document, { childList: true, subtree: true })") # before the page places anything
        page.goto(URL + "#hero/vindicta")
        name = f"{w}x{h}" + (" wide font" if wide else "")
        page.locator(".hp-poster.hp-placed .hp-art img").first.wait_for(); page.wait_for_timeout(500)
        d = page.evaluate("""() => { const box = q => document.querySelector(q).getBoundingClientRect(), a = box('.hp-poster'), i = document.querySelector('.hp-art img'), r = i.getBoundingClientRect(), n = box('.hp-mark');
          return { over: document.documentElement.scrollWidth - innerWidth, tall: r.height / innerHeight, off: Math.abs((n.left + n.right - a.left - a.right) / 2) / a.width, chips: box('.hp-stamps').bottom,
            hint: (e => e && e.getClientRects().length ? e.getBoundingClientRect().top : null)(document.querySelector('.hp-more')), left: box('.hp-stamps').right, hl: document.querySelector('.hp-more')?.getBoundingClientRect().left } }""")
        check(d["over"] <= 0, f"{name} the page does not slide sideways ({d['over']})")
        check(d["hint"] is None or d["chips"] <= d["hint"] or d["left"] <= d["hl"], f"{name} nothing is printed over the gun labels")
        if w / h > 4 / 3: check(d["chips"] <= h, f"{name} the gun labels are inside the window")
        if w / h <= 4 / 3: check(d["off"] < .03, f"{name} the name is centred under the figure ({d['off']:.2f})")
        page.close()
    browser.close()
print(f"\n{len(fails)} failure(s)")
raise SystemExit(1 if fails else 0)
