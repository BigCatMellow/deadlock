"""Check original hero labels, accessibility, fallback and offline re-export."""
import json
import os
import re
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BUILT = ROOT / "dist/Deadlock_Companion.html"
CAPTURE = os.environ.get("DEADLOCK_CAPTURE_NAMEPLATES") == "1"
READY = """selector => [...document.querySelectorAll(selector)].length > 0 &&
  [...document.querySelectorAll(selector)].every(i => i.complete && i.naturalWidth > 0 && i.classList.contains('ready'))"""


def run(browser, width, height):
    ctx = browser.new_context(viewport={"width": width, "height": height}, reduced_motion="reduce", accept_downloads=True)
    ctx.route("http**://**/*", lambda r: r.abort())
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(BUILT.as_uri() + "#heroes")
    page.wait_for_function("document.querySelectorAll('#heroGrid .dc-name-image').length === 44")
    page.wait_for_function(READY, arg="#heroGrid .dc-name-image")
    assert page.evaluate("Object.keys(artEmbedded).filter(k=>k.startsWith('nameplate:')).length") == 44
    assert page.evaluate("heroes.every(h=>allArtKeys().includes(artKey('nameplate',h.name)))")
    assert page.get_by_role("button", name="Open Wraith profile", exact=True).count() == 1

    def fits(selector):
        assert page.evaluate("""selector => [...document.querySelectorAll(selector)].every(i=>{
          const a=i.getBoundingClientRect(),b=i.parentElement.getBoundingClientRect();
          const stage=i.closest('.ux-card-stage'),s=stage?.getBoundingClientRect();
          return a.width>0 && a.height>0 && a.left>=b.left-1 && a.right<=b.right+1 &&
            (!s || (a.top>=s.top-1 && a.bottom<=s.bottom+1));
        })""", selector)
        assert page.evaluate("document.documentElement.scrollWidth-innerWidth") <= 2

    def capture(name):
        if CAPTURE:
            folder = ROOT / "docs/reviews/hero-nameplates"
            folder.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(folder / f"{name}-{width}.png"))

    fits("#heroGrid .dc-name-image")
    assert page.evaluate("""()=>[...document.querySelectorAll('#heroGrid .ux-card-name')].every(n=>{
      const stage=n.parentElement.querySelector('.ux-card-stage');
      return !n.closest('.ux-card-stage') && n.getBoundingClientRect().top >= stage.getBoundingClientRect().bottom-1;
    })""")
    card = page.locator('#heroGrid .ux-hero').first
    page.wait_for_function(READY, arg='#heroGrid .ux-hero:first-child .ux-card-portrait img')
    before = card.screenshot()
    card.locator('.dc-name-image').evaluate("e=>e.style.visibility='hidden'")
    without = card.screenshot()
    card.locator('.dc-name-image').evaluate("e=>e.style.removeProperty('visibility')")
    if before == without:
        print("PAINT DEBUG", card.locator('.dc-name-image').evaluate("""i=>{
          const c=document.createElement('canvas');c.width=120;c.height=50;
          const x=c.getContext('2d');x.drawImage(i,0,0,120,50);
          const pixels=x.getImageData(0,0,120,50).data;
          const alphas=[...pixels].filter((_,j)=>j%4===3);
          const chain=[];for(let e=i;e;e=e.parentElement){
            const s=getComputedStyle(e);chain.push({tag:e.tagName,cls:e.className,
              hidden:e.hidden,visibility:s.visibility,opacity:s.opacity,display:s.display,
              z:s.zIndex,filter:s.filter,content:s.content,mask:s.maskImage,clip:s.clipPath,
              overflow:s.overflow,transform:s.transform,contain:s.contain,contentVisibility:s.contentVisibility,
              rect:e.getBoundingClientRect().toJSON()});}
          const css=[];for(const sheet of document.styleSheets)for(const rule of sheet.cssRules||[]){
            if(rule.selectorText && (i.matches(rule.selectorText)||i.parentElement.matches(rule.selectorText)))css.push(rule.cssText);}
          return {key:i.dataset.art,src:i.src.slice(0,50),dims:[i.naturalWidth,i.naturalHeight],
            alpha:[Math.min(...alphas),Math.max(...alphas),alphas.filter(a=>a>0).length],chain,css};
        }"""), flush=True)
        for mode in ("no-filter", "front", "png", "reset"):
            card.locator('.dc-name-image').evaluate("""(i,mode)=>{
              if(mode==='no-filter')i.style.setProperty('filter','none','important');
              if(mode==='front'){i.parentElement.style.setProperty('z-index','2147483647','important');i.style.position='relative';}
              if(mode==='png'){const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;c.getContext('2d').drawImage(i,0,0);i.src=c.toDataURL('image/png');}
              if(mode==='reset'){i.style.cssText='display:block!important;visibility:visible!important;opacity:1!important;width:220px!important;height:60px!important;filter:none!important';i.parentElement.style.cssText='display:block!important;visibility:visible!important;opacity:1!important;position:relative!important;z-index:2147483647!important;background:red!important;overflow:visible!important';}
            }""", mode)
            a=card.screenshot()
            card.locator('.dc-name-image').evaluate("e=>e.style.visibility='hidden'")
            b=card.screenshot()
            card.locator('.dc-name-image').evaluate("e=>e.style.removeProperty('visibility')")
            print("PAINT EXPERIMENT",mode,a!=b,flush=True)
    assert before != without, "wordmark loads but is not painted on the roster card"
    capture("roster")
    page.locator("#heroSearch").fill("Wraith")
    page.wait_for_function("document.querySelectorAll('#heroGrid .dc-name-image').length===1")
    page.wait_for_function(READY, arg="#heroGrid .dc-name-image")
    page.locator("#heroSearch").fill("")
    page.wait_for_function("document.querySelectorAll('#heroGrid .dc-name-image').length===44")

    roster = page.evaluate("heroes.map(h=>({id:h.id,name:h.name}))")
    for hero in roster:
        page.evaluate("id=>go('hero/'+id)", hero["id"])
        page.wait_for_function("id=>location.hash==='#hero/'+id && !document.getElementById('profile').hidden", arg=hero["id"])
        page.wait_for_function(READY, arg="#profile h1 .dc-name-image")
        assert page.get_by_role("heading", name=hero["name"], exact=True, level=1).count() == 1
        assert page.locator("#profile h1 .dc-name-image").get_attribute("data-art") == "nameplate:" + re.sub("[^a-z0-9]", "", hero["name"].lower())
        fits("#profile h1 .dc-name-image")
    page.evaluate("go('hero/nurse-harrow')")
    page.wait_for_function(READY, arg="#profile h1 .dc-name-image")
    capture("profile")
    for tab in ("abilities", "builds", "counters", "overview"):
        page.locator(f'#profile [data-tab="{tab}"]').first.click()
        page.wait_for_function(READY, arg="#profile h1 .dc-name-image")

    # Light theme retains the dark nameplate surface; artwork-off reveals text.
    page.evaluate("state.theme='light';applyTheme();artSet(false)")
    text = page.locator("#profile h1 .dc-name-text")
    # Check stored text; the existing heading style displays uppercase.
    assert text.text_content() == "Nurse Harrow"
    assert text.evaluate("e=>getComputedStyle(e).clipPath") == "none"
    assert not page.locator("#profile h1 .dc-name-image").is_visible()
    page.evaluate("artSet(true)")
    page.wait_for_function(READY, arg="#profile h1 .dc-name-image")

    # Simulate a broken image. Text must remain, with no duplicate labels.
    page.evaluate("""() => {
      const key=artKey('nameplate',currentHero.name);
      window.__nameData=artEmbedded[key];artEmbedded[key]='data:image/webp;base64,AAAA';
      artMap.set(key,[]);
      const img=document.querySelector('#profile h1 .dc-name-image');
      delete img.dataset.artSignature;artRefresh();
    }""")
    page.wait_for_function("!document.querySelector('#profile h1 .dc-name-image').hasAttribute('src')")
    assert text.evaluate("e=>getComputedStyle(e).clipPath") == "none"
    page.evaluate("""() => {
      artEmbedded[artKey('nameplate',currentHero.name)]=window.__nameData;
      artFailures.clear();delete document.querySelector('#profile h1 .dc-name-image').dataset.artSignature;artRefresh();
    }""")
    page.wait_for_function(READY, arg="#profile h1 .dc-name-image")

    # Export must preserve all 44 labels and re-create decorations on reload.
    with page.expect_download() as waiting:
        page.evaluate("saveArtPack()")
    with tempfile.TemporaryDirectory() as directory:
        copy = Path(directory) / "offline.html"
        waiting.value.save_as(copy)
        html = copy.read_text()
        embedded = json.loads(re.search(r'<script[^>]*id="art-embedded"[^>]*>(.*?)</script>', html, re.S)[1])
        assert sum(k.startswith("nameplate:") for k in embedded) == 44
        page.goto(copy.as_uri() + "#hero/wraith")
        assert not errors, errors
        page.wait_for_function(READY, arg="#profile h1 .dc-name-image")
        assert page.get_by_role("heading", name="Wraith", exact=True, level=1).count() == 1

    # Repository source also works without a metadata service or built registry.
    page.goto((ROOT / "src/index.html").as_uri() + "#heroes")
    page.wait_for_function("document.querySelectorAll('#heroGrid .dc-name-image.ready').length===44")
    fits("#heroGrid .dc-name-image")
    page.evaluate("go('hero/the-doorman')")
    page.wait_for_function(READY, arg="#profile h1 .dc-name-image")
    assert not errors, errors
    ctx.close()
    print(f"PASS {width}px: 44 roster names, 44 profiles, filtering, tabs, theme, artwork-off, broken art, offline export and source", flush=True)


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    for width, height in ((1440, 900), (390, 844)):
        run(browser, width, height)
    browser.close()
