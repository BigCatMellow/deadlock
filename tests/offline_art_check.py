"""Exercise the built offline image registry with all HTTP requests blocked."""
from pathlib import Path
import os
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
        page.evaluate("go('hero/wraith/abilities')")
        page.locator(".proto-ability-cards").wait_for()
        page.wait_for_function("""()=>[...document.querySelectorAll('.proto-ability-detail img')].length===4&&[...document.querySelectorAll('.proto-ability-detail img')].every(img=>img.classList.contains('ready')&&img.naturalWidth>0&&img.src.startsWith('data:image/'))""")
        pairs=page.locator(".proto-synergy-item button[data-item]")
        assert pairs.count()==8
        page.wait_for_function("""()=>[...document.querySelectorAll('.proto-synergy-item img')].every(img=>img.classList.contains('ready')&&img.naturalWidth>0&&img.src.startsWith('data:image/'))""")
        assert pairs.evaluate_all("""buttons=>buttons.every(b=>b.querySelector('.item-art').getBoundingClientRect().width>=36&&getComputedStyle(b.querySelector('.proto-pair-name')).display==='none')""")
        # One shared feature backdrop, using the same embedded image key as the dossier.
        page.wait_for_function("""()=> {
            const scene=document.querySelector('.proto-ability-cards > [data-fx="city-ability-scene"]');
            const dossier=document.querySelector('#profile .profile-head > [data-fx="city-scene"]');
            return scene && dossier && scene.dataset.art===dossier.dataset.art &&
                scene.classList.contains('ready') && scene.naturalWidth>0 && scene.src.startsWith('data:image/');
        }""")
        assert page.locator('.proto-ability-cards > [data-fx="city-ability-scene"]').count()==1
        # Save actual output for visual acceptance, not a generated mockup.
        if os.environ.get("DEADLOCK_CAPTURE_ABILITY_STYLE")=="1":
            capture=ROOT / "test-artifacts" / "ability-dossier"
            capture.mkdir(parents=True, exist_ok=True)
            page.locator("#profile .profile-head").screenshot(path=str(capture / f"dossier-{width}.png"), animations="disabled")
            page.locator(".proto-ability-cards").screenshot(path=str(capture / f"abilities-{width}.png"), animations="disabled")
        # Preserve the authentic icon silhouette against the new shared card background.
        assert page.locator(".proto-ability-detail img").evaluate_all("""images=>images.every(img=>getComputedStyle(img).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(img.parentElement.querySelector('span')).visibility==='hidden')""")
        # Actual loaded item icons must straddle the lower frame rule.
        assert pairs.evaluate_all("""buttons=>buttons.every(b=>{
            const footer=b.closest('.proto-synergy'),f=footer.getBoundingClientRect(),r=b.getBoundingClientRect(),rule=getComputedStyle(footer,'::before');
            const line=f.top+parseFloat(rule.height)-parseFloat(rule.borderBottomWidth)/2;
            return Math.abs(line-(r.top+r.height/2))<=2 && rule.borderBottomWidth==='2px' &&
                footer.closest('.proto-ability-frame') && getComputedStyle(b).backgroundColor!=='rgba(0, 0, 0, 0)';
        })""")
        page.evaluate("artSet(false)")
        assert not page.locator('.proto-ability-cards > [data-fx="city-ability-scene"]').is_visible()
        assert pairs.evaluate_all("""buttons=>buttons.every(b=>b.querySelector('.proto-pair-name').getBoundingClientRect().width>0)""")
        page.evaluate("go('learn/fundamentals-5')")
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
