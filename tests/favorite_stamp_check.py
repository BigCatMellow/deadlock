"""Favorite stamp: starring a hero stamps FAVORITE on their picture, then it fades away.
Run: python tests/favorite_stamp_check.py  (needs playwright + chromium)"""
from pathlib import Path
from playwright.sync_api import sync_playwright

HTML = (Path(__file__).resolve().parents[1] / "dist" / "Deadlock_Companion.html").as_uri()
fails = []


def check(ok, label):
    print(("PASS " if ok else "FAIL ") + label)
    if not ok:
        fails.append(label)


with sync_playwright() as p:
    browser = p.chromium.launch()
    for width, motion in [(1280, "no-preference"), (390, "no-preference"), (1280, "reduce")]:
        ctx = browser.new_context(viewport={"width": width, "height": 860}, reduced_motion=motion)
        ctx.add_init_script("window.CompanionSplash={settingsRow(){},stub:true}")
        ctx.route("http**://**/*", lambda r: r.abort())
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(HTML + "#heroes")
        page.wait_for_function("Boolean(window.CompanionFavoriteStamp)")
        tag = f"[{width} {motion}]"
        card = page.locator('#heroGrid .ux-hero[data-hero="haze"]')
        card.scroll_into_view_if_needed()
        star = card.locator("[data-star]")
        star.click()
        page.wait_for_function("document.querySelector('#heroGrid .ux-hero[data-hero=haze] .ux-card-stage .fav-stamp')")
        anim = card.evaluate("c => getComputedStyle(c.querySelector('.fav-stamp')).animationName")
        page.wait_for_timeout(450)  # let it land
        info = card.evaluate("""c => { const s = c.querySelector('.fav-stamp'), st = c.querySelector('.ux-card-stage');
          const b = s.getBoundingClientRect(), a = st.getBoundingClientRect(), cs = getComputedStyle(s);
          return {text: s.textContent, hidden: s.getAttribute('aria-hidden'), anim: cs.animationName, inside: b.left >= a.left - 2 && b.right <= a.right + 2 && b.top >= a.top && b.bottom <= a.bottom,
                  centre: Math.abs((b.left + b.right) / 2 - (a.left + a.right) / 2) < 4}; }""")
        check(info["text"] == "Favorite" and info["hidden"] == "true", f"{tag} FAVORITE stamp lands on the picture, decorative")
        check(info["inside"] and info["centre"], f"{tag} stamp sits centred on the portrait")
        ok = anim in ("fav-fade", "none") if motion == "reduce" else anim == "fav-slam"
        check(ok, f"{tag} {'no slam under reduced motion' if motion == 'reduce' else 'slams down'} ({anim})")
        toast = page.locator(".fx-toast[data-key='fav']")
        check(toast.is_visible() and toast.locator(".fx-stamp").count() == 0, f"{tag} toast still shows, without its own stamp")
        page.wait_for_timeout(1900)
        check(card.locator(".fav-stamp").count() == 0 and star.get_attribute("aria-pressed") == "true", f"{tag} stamp fades away; the star keeps the favorite")
        # Un-starring never stamps; starring again and quickly un-starring clears it at once.
        star.click()
        page.wait_for_timeout(100)
        check(card.locator(".fav-stamp").count() == 0, f"{tag} un-starring does not stamp")
        star.click()
        page.wait_for_timeout(150)
        star.click()
        page.wait_for_timeout(100)
        check(card.locator(".fav-stamp").count() == 0, f"{tag} un-starring clears a stamp in progress")
        # The hero page stamps its portrait.
        page.evaluate("go('hero/haze')")
        page.wait_for_timeout(3600)
        page.locator("#profile [data-star]").click()
        page.wait_for_timeout(200)
        check(page.evaluate("Boolean(document.querySelector('#profile .profile-head .hero-art .fav-stamp'))"), f"{tag} hero page stamps the portrait")
        check(not errors, f"{tag} no page errors {errors[:2]}")
        ctx.close()
    browser.close()

print(f"\n{len(fails)} failure(s)")
raise SystemExit(1 if fails else 0)
