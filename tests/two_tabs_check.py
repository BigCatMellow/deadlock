"""Two Companion tabs open at once: neither may wipe what the other saved. Run tests/build.py first.
The three parts don't need each other, so they run side by side: asleep, awake, screen. Name one to run only that."""
import json, pathlib, subprocess, sys
from playwright.sync_api import sync_playwright
BASE = (pathlib.Path(__file__).resolve().parents[1] / "dist" / "Deadlock_Companion.html").as_uri()
PARTS = ("asleep", "awake", "screen")
part = sys.argv[1] if len(sys.argv) > 1 else ""
if part not in PARTS:
    runs = [subprocess.Popen([sys.executable, __file__, name]) for name in PARTS]
    raise SystemExit(max([run.wait() for run in runs]))
fails = []
def check(ok, label):
    print(("PASS " if ok else "FAIL ") + label)
    if not ok: fails.append(label)
# "deaf": the browser never tells a tab about the other one, as when it was asleep. Saving must still be safe.
DEAF = "for (const t of ['storage', 'visibilitychange']) addEventListener(t, e => e.stopImmediatePropagation(), true);"
FULL = "Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError') }; 0"
with sync_playwright() as p:
    browser = p.chromium.launch()
    def tabs(deaf, *routes):
        ctx = browser.new_context(viewport={"width": 1440, "height": 900})
        ctx.add_init_script("window.CompanionSplash={settingsRow(){},stub:true};" + (DEAF if deaf else ""))
        out = []
        for route in routes:
            page = ctx.new_page(); page.set_default_timeout(9000)
            page.on("pageerror", lambda e: check(False, f"no script error ({e})"))
            page.goto(BASE + "#" + route)
            page.wait_for_function("document.readyState === 'complete' && window.CompanionBuildPlanner && window.CompanionQuickBuy")
            if "planner" in route: page.locator("#builder .bp-save-name").wait_for()
            out.append(page)
        return ctx, *out
    # The browser passes what one tab saves to the other a moment later. Nobody switches tabs that fast, so wait for it.
    def meet(ctx):
        for page in ctx.pages:
            mark = page.evaluate("() => { const m = String(Math.random()); localStorage.setItem('two-tabs-mark', m); return m; }")
            for other in ctx.pages: other.wait_for_function("m => localStorage.getItem('two-tabs-mark') === m", arg=mark)
        for page in ctx.pages: page.evaluate("new Promise(r => setTimeout(r, 30))")
    def stored(page, key):
        meet(page.context)
        return json.loads(page.evaluate("k => localStorage.getItem(k)", key) or "{}")
    def names(page, hero): return [b["name"] for b in stored(page, "deadlock-build-planner-v1").get(hero, {}).get("builds", [])]
    def save(page, name):
        page.locator("#builder .bp-save-name").fill(name); page.locator("#builder .bp-save button[type=submit]").click()
        if not any(tab.evaluate("!!window.keep") for tab in page.context.pages): meet(page.context)
    shown = lambda page: page.locator("#builder .bp-build strong").all_text_contents()
    order = lambda page: page.evaluate("CompanionBuildPlanner.draft(currentHero.id)")
    V = "hero/vindicta/planner"

    for deaf in {"asleep": [True], "awake": [False], "screen": []}[part]:
        tag = "other tab asleep:" if deaf else "both awake:"
        ctx, a, b = tabs(deaf, V, V)
        save(a, "From A"); meet(ctx)
        if not deaf: check(shown(b) == ["From A"], f"{tag} a new variant shows up in the other tab")
        save(b, "From B")
        check(set(names(a, "vindicta")) == {"From A", "From B"}, f"{tag} variants for one hero are both kept")
        meet(ctx)
        a.get_by_role("button", name="Delete From A", exact=True).click()
        check(names(a, "vindicta") == ["From B"], f"{tag} deleting takes away only that variant")
        save(b, "Third")
        check(set(names(a, "vindicta")) == {"From B", "Third"}, f"{tag} a deleted variant stays deleted")
        ctx.close()

        ctx, a, b = tabs(deaf, V, "hero/haze/planner")
        save(a, "For Vindicta"); save(b, "For Haze")
        check(names(a, "vindicta") == ["For Vindicta"] and names(a, "haze") == ["For Haze"], f"{tag} variants for two heroes are both kept")
        a.evaluate("CompanionQuickBuy.save(H.get('vindicta'), ['Extra Health']); 0"); meet(ctx); b.evaluate("CompanionQuickBuy.save(H.get('haze'), ['Extra Regen']); 0")
        ready = stored(a, "deadlock-match-ready-v1")
        check({"vindicta", "haze"} <= set(stored(a, "deadlock-quick-buy-v1")), f"{tag} match builds for two heroes are both kept")
        check({"vindicta", "haze"} <= set(ready.get("builds", {})) and {"vindicta", "haze"} <= set(ready.get("guides", {})), f"{tag} the Match App gets all of them")
        ctx.close()

        ctx, a, b = tabs(deaf, "tracker", "tracker")
        for page, note in ((a, "note A"), (b, "note B")):
            page.evaluate("n => { $('#notes').value = n; $('#saveTrial').onclick(); }", note); meet(ctx)
        trials = lambda page: {t["notes"] for t in stored(page, "deadlock-companion-v2")["trials"]}
        check(trials(a) == {"note A", "note B"}, f"{tag} playtests are both kept")
        a.evaluate("const t = state.trials.find(t => t.notes === 'note A'); state.trials = state.trials.filter(x => x !== t); state.favorites = [...state.favorites, 'haze']; persist()"); meet(ctx)
        b.evaluate("state.favorites = state.favorites.filter(x => x !== 'wraith'); state.theme = 'light'; persist()")
        core = stored(a, "deadlock-companion-v2")
        check(trials(a) == {"note B"}, f"{tag} a deleted playtest stays deleted")
        check("haze" in core["favorites"] and "wraith" not in core["favorites"] and core["theme"] == "light", f"{tag} favorites and theme from both tabs are kept")
        a.evaluate("persist()")
        check(stored(a, "deadlock-companion-v2")["theme"] == "light", f"{tag} saving again does not bring old settings back")
        a.evaluate("CompanionQuickBuy.save(H.get('vindicta'), ['Extra Health']); CompanionBuildPlanner.saveBuild('vindicta', 'For the backup', ['Extra Health']); $('#notes').value = 'note C'; $('#saveTrial').onclick()"); meet(ctx)
        backup = b.evaluate("new Promise(r => { const make = URL.createObjectURL; URL.createObjectURL = f => { f.text().then(t => r(JSON.parse(t))); return make(f); }; HTMLAnchorElement.prototype.click = () => {}; $('#exportData').onclick(); })")
        check("note C" in {t["notes"] for t in backup["core"]["trials"]} and "vindicta" in backup["extras"]["quickBuy"] and "vindicta" in backup["extras"]["buildPlanner"], f"{tag} a backup has what the other tab saved")
        ctx.close()

        # A backup loaded in one tab replaces everything. The other tab must not bring the old data back.
        ctx, a, b = tabs(deaf, V, V)
        save(a, "Old"); b.evaluate("CompanionQuickBuy.save(H.get('haze'), ['Extra Health']); $('#notes').value = 'old note'; $('#saveTrial').onclick()"); meet(ctx)
        good = {"version": 4, "core": {"version": 2, "favorites": ["haze"], "recent": [], "trials": [], "theme": "dark"},
                "extras": {"matchBuild": {}, "artwork": True, "learning": "standard", "quickBuy": {"ivy": ["extra-health"]}, "buildPlanner": {"vindicta": {"builds": [{"name": "Restored", "items": ["extra-health"]}]}}}}
        a.set_input_files("#importData", {"name": "b.json", "mimeType": "application/json", "buffer": json.dumps(good).encode()})
        a.locator(".pol-c-ok").click(); a.wait_for_function("$('#storageStatus').textContent === 'Backup imported.'"); meet(ctx)
        save(b, "After"); b.evaluate("persist()")
        core = stored(a, "deadlock-companion-v2")
        check(set(names(a, "vindicta")) == {"Restored", "After"}, f"{tag} a loaded backup stays, plus what is saved later ({names(a, 'vindicta')})")
        check(set(stored(a, "deadlock-quick-buy-v1")) == {"ivy"} and core["favorites"] == ["haze"] and core["trials"] == [], f"{tag} old data does not come back after loading a backup")
        ctx.close()

    # What the player sees in the other tab, and an unsaved list that is replaced there.
    if part == "screen":
        ctx, a, b = tabs(False, V, V)
        b.evaluate("document.querySelector('#builder .bp-save-name').value = 'half typed'; 0")
        b.get_by_role("button", name="Clear build", exact=True).click(); mine = order(b)
        meet(ctx); check(order(a) == mine and a.locator("#builder .bp-order-head").count() == 1, "an unsaved change is the same list in both tabs")
        b.locator("#builder .bp-save-name").fill("half typed")
        a.evaluate("CompanionQuickBuy.add(H.get('vindicta'), 'Extra Health'); 0"); meet(ctx)
        check(b.locator("#builder .bp-status, #builder [role=status]").filter(has_text="another tab").count() > 0, "the player is told that the other tab changed the list")
        check(b.locator("#builder .bp-save-name").input_value() == "half typed", "a half typed name stays")
        b.locator("#builder [data-bp-undo]").first.click()
        check(order(b) == mine, "Undo brings this tab's own list back")
        ctx.close()

        # The browser is full in one tab: its work stays in that tab and never pushes out the other's.
        ctx, a, b = tabs(True, V, V)
        b.evaluate("window.keep = Storage.prototype.setItem; 0"); b.evaluate(FULL); save(b, "Only here")
        save(a, "From A"); a.evaluate("localStorage.setItem('last-one', '1')"); b.wait_for_function("localStorage.getItem('last-one')"); b.evaluate("CompanionBuildPage.render(); 0")
        check(set(shown(b)) == {"Only here", "From A"}, "storage full: this tab shows its own and the other tab's variants")
        b.evaluate("Storage.prototype.setItem = keep; keep = null; 0"); save(b, "Room again")
        check(set(names(a, "vindicta")) == {"Only here", "From A", "Room again"}, "once there is room again, everything is kept")
        ctx.close()
    browser.close()
print(f"{part}: {len(fails)} failure(s)")
raise SystemExit(1 if fails else 0)
