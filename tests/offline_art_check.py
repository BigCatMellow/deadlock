"""Exercise the built offline image registry with all HTTP requests blocked."""
from pathlib import Path
import os
import json
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / "dist/Deadlock_Companion.html").as_uri()

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    for width, height in [(1440, 900), (390, 844)]:
        ctx = browser.new_context(viewport={"width": width, "height": height}, reduced_motion="reduce")
        ctx.add_init_script("window.CompanionSplash={settingsRow(){},stub:true}")  # keep the startup splash out of the way; it has its own check (touching localStorage here races reloads)
        ctx.route("http**://**/*", lambda r: r.abort())
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(HTML + "#home")
        page.wait_for_function("Boolean(window.CompanionUX)")
        page.evaluate("artSet(true)")
        assert page.evaluate("Object.keys(artEmbedded).filter(k=>!k.startsWith('intro')&&!k.startsWith('weapon:')&&!k.startsWith('splash-')&&!k.startsWith('hero-icon:')&&!k.startsWith('hero-minimap:')&&!k.startsWith('qb-icon:')&&!k.startsWith('native-ui:')&&!k.startsWith('fullbody:')&&!k.startsWith('banner:')&&!k.startsWith('shop:')).length") == 404  # 176 abilities + 173 items + 44 heroes + 11 page art
        assert page.evaluate("Object.keys(artEmbedded).filter(k=>k.startsWith('banner:')).length") == 4  # two team frames + sigil + title letters
        # Mobile bar portraits (one per hero).
        assert page.evaluate("Object.keys(artEmbedded).filter(k=>k.startsWith('hero-icon:')).length") == 44
        assert page.evaluate("Object.keys(artEmbedded).filter(k=>k.startsWith('hero-minimap:')).length") == 44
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
        weapons = json.loads((ROOT / 'docs/wiki/art/weapons/manifest.json').read_text())['assets']
        assert page.evaluate("Object.keys(artEmbedded).filter(k=>k.startsWith('weapon:')).length") == len(weapons)
        for weapon in weapons:
            page.evaluate("id => go('hero/'+id+'/overview')", weapon['id'])
            page.wait_for_function("key => {const img=document.querySelector('.zip-weapon-render');return img?.dataset.art===key && img.complete && img.naturalWidth>0 && img.classList.contains('ready') && img.src.startsWith('data:image/');}", arg=weapon['key'])
        assert page.evaluate("allArtKeys().filter(k=>k.startsWith('weapon:')).every(k=>safeData(artEmbedded[k]))")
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
        assert page.locator(".proto-ability-cards :is(.itembtn,.ab-back,.ab-toggle)").count()==0
        # Capture actual Wraith and Haze cards (Haze is the supplied visual reference).
        if os.environ.get("DEADLOCK_CAPTURE_ABILITY_STYLE")=="1":
            capture=ROOT / "test-artifacts" / "ability-dossier"
            capture.mkdir(parents=True, exist_ok=True)
            page.locator("#profile .profile-head").screenshot(path=str(capture / f"dossier-{width}.png"), animations="disabled")
            page.locator(".proto-ability-panel").screenshot(path=str(capture / f"wraith-abilities-{width}.png"), animations="disabled")
            page.evaluate("go('hero/haze/abilities')")
            page.wait_for_function("currentHero?.id==='haze'")
            page.wait_for_function("""()=>[...document.querySelectorAll('.proto-ability-detail img')].length===4&&[...document.querySelectorAll('.proto-ability-detail img')].every(img=>img.classList.contains('ready')&&img.naturalWidth>0)""")
            page.locator(".proto-ability-panel").screenshot(path=str(capture / f"haze-abilities-{width}.png"), animations="disabled")
        # Preserve the authentic icon silhouette against the new shared card background.
        assert page.locator(".proto-ability-detail img").evaluate_all("""images=>images.every(img=>getComputedStyle(img).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(img.parentElement.querySelector('span')).visibility==='hidden')""")
        page.evaluate("artSet(false)")
        assert page.locator(".proto-ability-detail .avatar > span").evaluate_all("nodes=>nodes.length===4&&nodes.every(n=>getComputedStyle(n).visibility==='visible')")
        page.evaluate("go('learn/fundamentals-5')")
        assert page.locator("[data-diagram='rotation'] .hb-portrait-fallback").first.is_visible()
        assert page.evaluate("document.documentElement.classList.contains('art-disabled')")
        assert page.evaluate("Array.from(document.querySelectorAll('img[data-art]')).every(img=>!img.hasAttribute('src'))")
        if width>760:
            brand=page.locator("#nav .ux-sidebar-brand")
            assert brand.is_visible() and "DEADLOCK" in brand.inner_text()
            assert brand.evaluate("e=>parseFloat(getComputedStyle(e).fontSize)>0")
        # The Retry button switches the pictures on again, and must not fail halfway.
        page.locator("#artRetry").evaluate("button=>button.click()")
        assert page.evaluate("artOn && !document.documentElement.classList.contains('art-disabled')")
        page.wait_for_function("document.querySelectorAll('img[data-art].ready').length>0")
        page.locator("#artRetry").evaluate("button=>button.click()") # and once more with the pictures already on
        assert not errors, errors
        print(f"PASS {width}px: offline banner, hero, profile fallback, ability, item, city art and toggle")
        ctx.close()
    browser.close()
