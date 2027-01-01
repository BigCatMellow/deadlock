"""Exercise the actual backup file input in an isolated browser. Run tests/build.py first."""
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

PAGE = (Path(__file__).resolve().parents[1] / "dist/Deadlock_Companion.html").as_uri()
hero = "vindicta"
items = ["rapid-rounds", "extra-charge"]
variant = {"name": "Mine", "items": items}
planner = {hero: {"draft": items, "builds": [variant]}}
extras = {"artwork": False, "learning": "compact", "matchBuild": {hero: items[:1]},
          "quickBuy": {hero: items}, "buildPlanner": planner}


def upload(data, accept=True):
    page.evaluate("value => {window.notice = null; window.asked = false; window.accept = value}", accept)
    payload = data if isinstance(data, bytes) else json.dumps(data).encode()
    page.locator("#importData").set_input_files(
        {"name": "backup.json", "mimeType": "application/json", "buffer": payload})
    page.wait_for_function("document.querySelector('#importData').value === ''")
    return page.evaluate("notice")


def snapshot():
    return page.evaluate("""() => [{...localStorage}, CompanionUX.exportData(),
        document.body.classList.contains('light'), document.querySelector('#history').innerHTML,
        document.querySelector('#homeHeroes').innerText, document.querySelector('.bp-library').innerText,
        [...document.querySelectorAll('.bp-order-item')].map(li => li.dataset.bpName),
        document.querySelector('.bp-save-name').value]""")


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(reduced_motion="reduce")
    page.route("http**://**/*", lambda route: route.abort())
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script("window.CompanionSplash={settingsRow(){},stub:true}")
    page.goto(PAGE + "#hero/vindicta/planner")
    page.locator("#builder .bp-save-name").fill("Unsaved")
    page.evaluate("""() => {
        window.dcConfirm = async () => {window.asked = true; return window.accept};
        const toast = window.dcToast;
        window.dcToast = o => {if(o.key === 'backup') window.notice = [o.kind,o.title,o.sub]; return toast(o)};
    }""")
    core = page.evaluate("CompanionUX.exportData().core")
    core.update(readChapters=[], recentSearches=[], lastChapter="", reduceMotion=False, theme="light", favorites=["wraith"], trials=[
        dict(hero=hero, ratings=[5]*5, notes="Test", date="2026-12-31", id="one")])
    extras["handbook"] = {"completed": [], "last": ""}
    good = dict(version=4, core=core, extras=extras)
    before = snapshot()
    bad = [b'{"version":4,', b'', dict(good, version=9), dict(version=4, extras=extras),
           dict(good, core=None), dict(version=4, core=core), dict(good, extras=None),
           dict(good, padding="x"*5_000_000)]
    for patch in [dict(handbook=None), dict(handbook={"completed": [None], "last": ""}),
                  dict(artwork=1), dict(learning="other"), dict(matchBuild=None),
                  dict(matchBuild={hero:[None]}), dict(quickBuy=[]), dict(quickBuy={hero:2}),
                  dict(buildPlanner={hero:dict(builds=[dict(name="Bad", items=2)])}),
                  dict(buildPlanner="bad"), dict(buildPlanner={hero:None}),
                  dict(buildPlanner={hero:dict(builds=[None])}),
                  dict(buildPlanner={hero:dict(draft=[None])})]:
        bad.append(dict(good, extras={**extras, **patch}))
    for i, data in enumerate(bad):
        msg = upload(data)
        assert msg and msg[0] == "err" and msg[2] and not page.evaluate("asked"), (i, msg)
        assert snapshot() == before, i
    assert upload(good, False) is None and page.evaluate("asked") and snapshot() == before
    print(f"{len(bad)} damaged files and a cancelled import left data and screen intact")

    assert upload(good)[0] == "ok"
    assert page.evaluate("CompanionUX.exportData()") == good
    assert page.locator("#builder .bp-build").count() == 1, "Open planner did not refresh"
    assert page.locator("body.light").count() and "Test" in page.locator("#history").text_content()
    page.evaluate("""() => {
        const write = Storage.prototype.setItem;
        Storage.prototype.setItem = function(key, value) {
            if (window.fill && key === 'deadlock-match-build-v2') window.blocked = '*';
            if (key === window.blocked || window.blocked === '*') throw new DOMException('full', 'QuotaExceededError');
            return write.call(this, key, value);
        };
    }""")
    for key in ("deadlock-match-build-v2", "deadlock-quick-buy-v1", "deadlock-build-planner-v1",
                "deadlock-art-enabled", "deadlock-learning-mode", "deadlock-handbook-v1",
                "deadlock-companion-v2"):
        page.evaluate("key => window.blocked = key", key)
        msg = upload(good)
        assert msg[0] == "warn" and "keep" in msg[1].lower(), (key, msg)
        assert page.evaluate("CompanionUX.exportData()") == good
    # Storage fills after the first successful write. Later sections must still load in memory.
    page.evaluate("window.blocked = null; window.fill = true")
    changed = dict(good, extras=dict(extras, matchBuild={}, quickBuy={}, learning="beginner", artwork=True))
    assert upload(changed)[0] == "warn"
    assert page.evaluate("window.blocked") == "*"
    assert page.evaluate("CompanionUX.exportData()") == changed
    page.evaluate("window.fill = false; window.blocked = null")
    old = ["removed-item", *items, *items]
    messy = dict(extras, quickBuy={hero:old, "removed-hero":items},
                 matchBuild={hero:old}, buildPlanner={hero:dict(draft=old, builds=[variant]*50)})
    assert upload(dict(good, extras=messy))[0] == "ok"
    cleaned = page.evaluate("CompanionUX.exportData().extras")
    assert cleaned["quickBuy"] == cleaned["matchBuild"] == {hero:items}
    assert cleaned["buildPlanner"] == {hero: dict(draft=items, builds=[variant]*12)}
    assert upload(core)[0] == "ok"
    assert upload(dict(version=3, core=core, extras=dict(artwork=True, learning="standard",
                                                       matchBuild={})))[0] == "ok"
    assert upload(good)[0] == "ok"
    page.reload()
    page.locator("#builder .bp-build").wait_for()
    assert page.evaluate("CompanionUX.exportData()") == good
    assert not errors, errors
    browser.close()
    print("Storage warnings, planner refresh, cleanup, legacy imports and full reload passed")
