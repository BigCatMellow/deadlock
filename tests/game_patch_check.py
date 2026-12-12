"""Exercise a sample rename and ability update without touching the real snapshot."""

import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ITEM = "Trial Rapid Rounds"
ABILITY = "Trial card effect"


def update(path, key, edit):
    records = json.loads(path.read_text(encoding="utf-8"))
    edit(next(record for record in records if record["id"] == key))
    path.write_text(json.dumps(records, ensure_ascii=False), encoding="utf-8")


def try_patch(work):
    shutil.copytree(ROOT / "src", work / "src")
    shutil.copytree(ROOT / "tests", work / "tests")
    wiki = work / "docs" / "wiki"
    wiki.mkdir(parents=True)
    for source in (ROOT / "docs" / "wiki").glob("*.md"):
        shutil.copy2(source, wiki / source.name)
    (wiki / "art").symlink_to(ROOT / "docs" / "wiki" / "art", target_is_directory=True)

    update(work / "src/data/items.json", "rapid-rounds", lambda item: item.update(
        name=ITEM, stats=[["+10%", "Fire rate"]], statsVerifiedOn="2026-12-11"
    ))
    update(work / "src/data/heroes.json", "wraith", lambda hero: hero["abilities"][0].update(effect=ABILITY))
    subprocess.run([sys.executable, "tests/build.py"], cwd=work, check=True)
    catalog = (wiki / "Gameplay-20-Item-reference.md").read_text(encoding="utf-8")
    assert any(f"[{ITEM}]" in line and "Fire rate +10%" in line for line in catalog.splitlines())
    assert ABILITY in (wiki / "Gameplay-Hero-Wraith.md").read_text(encoding="utf-8")

    with sync_playwright() as p:
        browser = p.chromium.launch()
        for entry in ("src/index.html", "dist/web/index.html", "dist/Deadlock_Companion.html"):
            expect_rename(browser, (work / entry).as_uri())
            print(f"PASS renamed item and old saved build in {entry}")


def expect_rename(browser, url):
    context = browser.new_context(reduced_motion="reduce")
    context.route("http**://**/*", lambda request: request.abort())
    context.add_init_script("window.CompanionSplash={settingsRow(){},stub:true}")
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url + "#hero/wraith/builds")
    page.evaluate("localStorage.setItem('deadlock-match-build-v1', JSON.stringify({wraith:['Rapid Rounds']}))")
    page.reload()
    toggle = page.locator(f'.qb-owned [data-match-name="{ITEM}"]')
    expect(toggle).to_have_attribute("aria-pressed", "true")
    item = page.locator(f'.qb-owned [data-item="{ITEM}"]')
    expect(item.locator("img")).to_have_attribute("data-art", "item:rapidrounds")
    expect(page.locator(".qb-bonuses")).to_contain_text("+10%")
    page.locator(".qb-owned summary").click()
    item.click()
    expect(page.locator("#companion-item-tooltip")).to_contain_text("+10%")
    page.keyboard.press("Escape")
    page.evaluate("""() => {
        const legacy=CompanionUX.exportData();
        legacy.version=3;
        legacy.extras.matchBuild={wraith:['Rapid Rounds','removed item']};
        CompanionUX.validateBackup(legacy);
        CompanionUX.restoreExtras(legacy);
    }""")
    expect(toggle).to_have_attribute("aria-pressed", "true")
    assert page.evaluate("CompanionUX.exportData().extras.matchBuild.wraith") == ["rapid-rounds"]
    assert page.evaluate("JSON.parse(localStorage.getItem('deadlock-match-build-v2')).wraith") == ["rapid-rounds"]
    page.reload()
    expect(toggle).to_have_attribute("aria-pressed", "true")
    page.evaluate("go('items')")
    page.locator(f'.ux-shop-tile[data-item-tip="{ITEM}"]').click()
    expect(page.locator(".ux-rel-panel")).to_contain_text(ITEM)
    assert page.locator('.ux-shop-tile[data-item-tip="Burst Fire"]').get_attribute("data-rel") == "into"
    page.evaluate("go('compare')")
    expect(page.locator(f'#compare [data-item="{ITEM}"]').first).to_be_visible()
    page.evaluate("go('hero/wraith/abilities')")
    expect(page.locator("#profile")).to_contain_text(ABILITY)
    assert not errors, errors
    context.close()


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="deadlock-patch-") as directory:
        try_patch(Path(directory))
