"""Exercise the built offline image registry with all HTTP requests blocked."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / "dist/Deadlock_Companion.html").as_uri()

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    for width, height in [(1440, 900), (390, 844)]:
        ctx = browser.new_context(viewport={"width": width, "height": height}, reduced_motion="reduce")
        ctx.route("http**://**/*", lambda r: r.abort())
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(HTML + "#home")
        page.wait_for_function("Boolean(window.CompanionUX)")
        page.evaluate("artSet(true)")
        assert page.evaluate("Object.keys(artEmbedded).length") == 400
        if width>760:
            logo=page.locator("#nav .ux-sidebar-brand img[data-art='logo']")
            page.wait_for_function("""() => {
                const img=document.querySelector("#nav .ux-sidebar-brand img[data-art='logo']");
                return img?.complete && img.naturalWidth===640 && img.naturalHeight===144 &&
                    img.src.startsWith('data:image/') && img.classList.contains('ready');
            }""")
            bounds=logo.bounding_box()
            assert bounds["width"] >= 150 and abs(bounds["width"]/bounds["height"] - 640/144)<.1
            assert logo.is_visible()
        for route, key in [
            ("home","banner"), ("heroes","roster:hero:wraith"),
            ("hero/wraith","profile:wraith"), ("hero/wraith","ability:wraith:cardtrick"),
            ("items","item:extrahealth"), ("home","city:hideout"),
        ]:
            page.evaluate("(r)=>go(r)", route)
            print(f"Checking {width}px: {route} / {key}", flush=True)
            # Await the requested route rather than accidentally inspecting the preceding one.
            page.wait_for_function("(r)=>!document.getElementById(r.startsWith('hero/')?'profile':r).hidden", arg=route)
            page.wait_for_function("""key => Array.from(document.querySelectorAll('img[data-art]')).some(
                img => img.dataset.art===key && img.complete && img.naturalWidth>0 &&
                img.src.startsWith('data:image/') && img.classList.contains('ready') &&
                !img.closest('[hidden]'))""", arg=key, timeout=15000)
            assert page.evaluate("document.documentElement.scrollWidth-innerWidth") <= 2, (width, route)
        # Tactical examples use the same embedded, provenance-checked game artwork.
        page.evaluate("go('learn/advanced-7')")
        page.locator("[data-diagram='peel']").wait_for(state="visible")
        for name in ("wraith","kelvin","paradox"):
            page.wait_for_function("""name=> {
                const img=document.querySelector("[data-diagram='peel'] [data-hb-hero='"+name+"'] img");
                return img && img.complete && img.naturalWidth>0 && img.classList.contains('ready') && img.src.startsWith('data:image/');
            }""",arg=name)
        page.wait_for_function("""()=> {
            const img=document.querySelector("[data-diagram='peel'] .hb-scene-art");
            return img && img.complete && img.naturalWidth>0 && img.classList.contains('ready') && img.src.startsWith('data:image/');
        }""")
        page.evaluate("go('learn/fundamentals-5')")
        page.locator("[data-diagram='rotation']").wait_for(state="visible")
        page.wait_for_function("""()=> [...document.querySelectorAll("[data-diagram='rotation'] [data-hb-hero='kelvin'] img")].length===2 && [...document.querySelectorAll("[data-diagram='rotation'] [data-hb-hero='kelvin'] img")].every(img=>img.complete && img.naturalWidth>0 && img.classList.contains('ready') && img.src.startsWith('data:image/'))""")
        page.evaluate("artSet(false)")
        assert page.locator("[data-diagram='rotation'] .hb-portrait-fallback").first.is_visible()
        assert page.evaluate("document.documentElement.classList.contains('art-disabled')")
        assert page.evaluate("Array.from(document.querySelectorAll('img[data-art]')).every(img=>!img.hasAttribute('src'))")
        if width>760:
            brand=page.locator("#nav .ux-sidebar-brand")
            assert brand.is_visible() and "DEADLOCK" in brand.inner_text()
            assert brand.evaluate("e=>parseFloat(getComputedStyle(e).fontSize)>0")
        assert not errors, errors
        print(f"PASS {width}px: offline banner, hero, profile fallback, ability, item, city art and toggle")
        ctx.close()
    browser.close()
