"""Browser checks for hero name images (official SVG name logos) on the built standalone, offline.
Run: python tests/nameplates_check.py  (needs playwright + chromium)
"""
from pathlib import Path
from playwright.sync_api import sync_playwright

HTML = (Path(__file__).resolve().parents[1] / "dist" / "Deadlock_Companion.html").as_uri()

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    for width, height in [(1440, 900), (390, 844)]:
        ctx = browser.new_context(viewport={"width": width, "height": height}, reduced_motion="reduce")
        ctx.route("http**://**/*", lambda r: r.abort())
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: m.type == "error" and "net::ERR_FAILED" not in m.text and errors.append(m.text))
        page.goto(HTML + "#heroes")
        page.wait_for_function("Boolean(window.CompanionUX)")
        total = page.evaluate("heroes.length")

        # Every hero card shows its logo; the typed name stays in the page for assistive tech.
        page.wait_for_function("n => document.querySelectorAll('#heroGrid .ux-card-name .hero-name-image.ready').length === n", arg=total, timeout=15000)
        cards = page.evaluate("""() => [...document.querySelectorAll('#heroGrid .ux-card-name')].map(el => {
            const img = el.querySelector('img.hero-name-image'), text = el.querySelector('.hero-name-text');
            return {id: el.closest('[data-hero]').dataset.hero, svg: img?.src.startsWith('data:image/svg+xml'), w: img?.naturalWidth,
                    shown: img && getComputedStyle(img).display !== 'none', text: text?.textContent,
                    hidden: text && text.getBoundingClientRect().width <= 1};
        })""")
        names = page.evaluate("Object.fromEntries(heroes.map(h => [h.id, h.name]))")
        assert len(cards) == total, len(cards)
        for c in cards:
            assert c["svg"] and c["w"] > 0 and c["shown"] and c["hidden"], c
            assert c["text"] == names[c["id"]], c
        # Cards still open by their accessible name.
        assert page.get_by_role("button", name="Open Wraith profile").count() == 1

        # Hero page title becomes the logo; the heading keeps its text.
        page.evaluate("go('hero/nurse-harrow')")
        page.wait_for_function("document.querySelector('#profile .profile-head h1 .hero-name-image.ready')")
        h1 = page.locator("#profile .profile-head h1").first
        assert h1.text_content().strip() == "Nurse Harrow"
        assert page.get_by_role("heading", name="Nurse Harrow", level=1).count() >= 1
        assert page.evaluate("document.querySelector('#profile h1 img.hero-name-image').naturalWidth") > 0
        # Two-line logos get the taller box.
        assert page.evaluate("document.querySelector('#profile h1 img.hero-name-image').classList.contains('tall')")
        # Switching hero and tab replaces the plate correctly.
        page.evaluate("go('hero/haze/abilities')")
        page.wait_for_function("document.querySelector('#profile .profile-head h1 .hero-name-image.ready')?.closest('h1')?.textContent.trim() === 'Haze'")
        assert page.locator("#profile .profile-head h1").first.text_content().strip() == "Haze"
        assert page.evaluate("document.documentElement.scrollWidth - innerWidth") <= 2

        # Artwork off: logos hidden, typed names visible again; back on restores logos.
        page.evaluate("artSet(false)")
        assert page.evaluate("getComputedStyle(document.querySelector('#profile h1 img.hero-name-image')).display") == "none"
        assert page.evaluate("document.querySelector('#profile h1 .hero-name-text').getBoundingClientRect().width") > 10
        page.evaluate("artSet(true)")
        assert page.evaluate("getComputedStyle(document.querySelector('#profile h1 img.hero-name-image')).display") != "none"

        assert not errors, errors
        ctx.close()
        print(f'{{"viewport": [{width}, {height}], "name_images": "PASS", "cards": {total}}}')
    browser.close()
