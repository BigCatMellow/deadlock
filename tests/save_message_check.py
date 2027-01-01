"""When the browser cannot store anything, the Build tab must not say "Saved". Run tests/build.py first."""
import pathlib
from playwright.sync_api import sync_playwright
PAGE = (pathlib.Path(__file__).resolve().parents[1] / "dist" / "Deadlock_Companion.html").as_uri() + "#hero/vindicta/planner"
fails = []
def check(ok, label):
    print(("PASS " if ok else "FAIL ") + label)
    if not ok: fails.append(label)
with sync_playwright() as p:
    browser = p.chromium.launch()
    for full in (False, True):
        tag = "storage full:" if full else "storage works:"
        ctx = browser.new_context(viewport={"width": 1440, "height": 900})
        ctx.add_init_script("window.CompanionSplash={settingsRow(){},stub:true}")
        page = ctx.new_page(); page.set_default_timeout(9000)
        page.goto(PAGE); page.locator("#builder .bp-save-name").wait_for()
        if full:
            page.evaluate("Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError') }; 0")
        page.evaluate("window.said = []; const t = window.dcToast; window.dcToast = o => { said.push([o.title, o.sub].join(' | ')); return t(o); }; 0")
        status = lambda: page.evaluate("[...document.querySelectorAll('#builder [role=status], #builder .bp-status')].map(e => e.textContent).join(' ')")
        page.locator("#builder .bp-save-name").fill("Mine"); page.locator("#builder .bp-save button[type=submit]").click()
        text = status(); check(('Saved "Mine"' in text) != full and ("session only" in text) == full, f"{tag} saving a variant tells the truth")
        check(page.locator("#builder .bp-build").count() == 1, f"{tag} the variant can be used in this session")
        page.locator("#builder .mb-link-save").click(); page.wait_for_timeout(300)
        said = page.evaluate("said.join(' / ')"); check(("Not sent to the Match App" in said) == full, f"{tag} Save for match tells the truth")
        check((page.locator("#builder .mb-link.is-ready").count() == 1) != full, f"{tag} the bar only says Ready when it is")
        for button in ("Save only", "Save and use"):
            page.evaluate("said.length = 0; CompanionQuickBuy.quickBuild(H.get('vindicta')); 0")
            page.get_by_role("button", name=button, exact=True).click(); page.wait_for_timeout(300)
            said = page.evaluate("said.join(' / ')"); check(bool(said) and ("session only" in said) == full, f"{tag} {button} tells the truth ({said[:90]})")
        page.get_by_role("button", name="Delete Mine", exact=True).click()
        text = status(); check(('Deleted "Mine"' in text) != full and ("session only" in text) == full, f"{tag} deleting tells the truth")
        if not full:
            page.reload(); page.locator("#builder .bp-save-name").wait_for()
            check(page.locator("#builder .bp-build").count() >= 1, f"{tag} the saved builds are there after a reload")
        ctx.close()
    browser.close()
print(f"\n{len(fails)} failure(s)")
raise SystemExit(1 if fails else 0)
