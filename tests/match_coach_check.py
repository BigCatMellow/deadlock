"""Match Coach: finds one thing to work on from a player's own matches and sends them to the right drill (James, 2027-01-01).
The match database is played by this script, so the test needs no internet and looks nobody up."""
import functools, http.server, os, pathlib, sys, threading
from urllib.parse import parse_qs, urlparse
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[1]
SHOTS, LIVE = os.environ.get("SHOTS"), os.environ.get("LIVE")
bad = 0
def check(ok, label):
    global bad; bad += not ok; print(("PASS " if ok else "FAIL ") + label, flush=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{server.server_port}"
def nums(hero, minutes=40, **v): # an average and a spread for each number
    d = dict(denies=(3, 3), last_hits=(140, 50), accuracy=(.5, .07), crit_shot_rate=(.15, .05), deaths=(6, 3), net_worth=(1000 * minutes, 9000), net_worth_per_min=(1000, 190)); d.update(v)
    return {"bucket": hero, **{k: {"avg": a, "std": s} for k, (a, s) in d.items()}}
def match(i, hero=3, mode=4): return dict(match_id=1000 + i, hero_id=hero, game_mode=1, match_mode=mode, start_time=1798000000 + i * 3000)
world = {}; asked = []
def site(route):
    u = urlparse(route.request.url); q = {k: v[0] for k, v in parse_qs(u.query).items()}; asked.append((u.path, q)); head = {"access-control-allow-origin": "*", "access-control-expose-headers": "*"}
    if world.get("busy"): return route.fulfill(status=429, headers={**head, "retry-after": "35"}, body="{}")
    if "steam-search" in u.path: return route.fulfill(headers=head, json=world["people"])
    if "match-history" in u.path: return route.fulfill(headers=head, json=world["history"])
    return route.fulfill(headers=head, json=world["mine"] if "account_ids" in q else world["all"])
with sync_playwright() as p:
    browser = p.chromium.launch(); page = browser.new_page(viewport={"width": 1100, "height": 900}); page.set_default_timeout(9000)
    errors = []; page.on("pageerror", lambda e: errors.append(str(e))); page.route("https://api.deadlock-api.com/**", site)
    def find(text): page.locator("#q").fill(text); page.keyboard.press("Enter")
    def told(text): page.wait_for_function("t => document.querySelector('#msg').textContent.includes(t)", arg=text); return True
    page.goto(f"{BASE}/match-coach/"); page.wait_for_timeout(300)
    check(not asked, "nothing is asked until a button is pressed")
    evil = '<img src=x onerror="window.hacked=1">'
    world.update(people=[dict(account_id=555111, personaname=evil, avatarmedium="", matches_played_last_30d=40)], history=[match(i) for i in range(30)], all=[nums(3), nums(13, denies=(1, 1))], mine=[nums(3, denies=(.5, 1), crit_shot_rate=(.25, .05))])
    find("somebody"); page.locator("#people button").click(); page.locator("#bad").wait_for()
    check(page.locator(".who h2").inner_text() == evil and not page.evaluate("window.hacked"), "a name with code in it is shown as plain text")
    check("Deny more enemy orbs" in page.locator("#bad").inner_text() and "0.5" in page.locator("#bad").inner_text(), "few denies: that is the one thing to work on")
    check("heads" in page.locator("#good").inner_text(), "many headshots: that is what they are good at")
    ids = next(q for _, q in asked if "account_ids" in q)
    check(ids["min_match_id"] == "1010" and ids["max_match_id"] == "1029" and ids["account_ids"] == "555111", "only the last 20 matches are used")
    drill = page.locator("#bad a.go").get_attribute("href")
    page.goto(f"{BASE}/match-coach/"); page.locator("#same").wait_for(); n = len(asked); page.wait_for_timeout(300); check(len(asked) == n, "coming back offers the same player, without asking for data yet")
    page.locator("#same").click(); page.locator("#forget").click(); page.reload(); check(page.locator("#same").count() == 0, "Forget me forgets")
    world["mine"] = [nums(3, minutes=80, denies=(6, 3), last_hits=(280, 50), deaths=(12, 3))]
    find("7656119796082107" + "1"); page.locator("#bad").wait_for()
    check(asked[-1][1].get("account_ids", asked[-2][1].get("account_ids")) == str(76561197960821071 - 76561197960265728), "a long Steam number works")
    check("No clear weak spot" in page.locator("#bad").inner_text() and page.locator("#good").count() == 0, "twice as long matches with twice the numbers count as average")
    world["mine"] = [nums(3, deaths=(11, 3))]; find("12345678"); page.locator("#bad", has_text="Die less often").wait_for(); check(True, "many deaths are bad, not good")
    world.update(history=[match(i, 3) for i in range(10)] + [match(20 + i, 13) for i in range(10)], mine=[nums(3), nums(13, denies=(1, 1))]); find("12345678"); page.locator("#bad", has_text="No clear weak spot").wait_for()
    check(True, "a hero that rarely denies is compared with the same hero")
    world["history"] = [match(i, mode=2) for i in range(20)] + [match(30)]; find("12345678"); check(told("Only 1 match against"), "bot and private matches don't count, and it says so")
    world["people"] = []; find("nobody"); check(told("Nobody found"), "an unknown name gets a clear answer")
    world["busy"] = 1; find("12345678"); check(told("busy. Try again in 35 seconds"), "a busy database says when to try again")
    page.unroute("https://api.deadlock-api.com/**"); page.route("https://api.deadlock-api.com/**", lambda r: r.abort()); find("12345678"); check(told("Can't reach"), "no internet gets a clear answer")
    page.set_viewport_size({"width": 360, "height": 640}); check(page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "it fits on a phone")
    page.set_viewport_size({"width": 1100, "height": 900}); page.goto(f"{BASE}/match-coach/{drill}"); page.evaluate("localStorage.setItem('dac.cfg', JSON.stringify({ asked: true }))"); page.reload()
    page.locator("#cards .card").first.wait_for(); page.wait_for_timeout(600); check(page.locator("#cards .card h3").first.inner_text().lower() == "orb timing" and page.locator("#cards").is_visible(), "the button opens the aim trainer with Orb timing first")
    out = page.evaluate("[...document.querySelectorAll('#cards .card')].filter(c => c.querySelector('button').getBoundingClientRect().bottom > c.getBoundingClientRect().bottom).map(c => c.querySelector('h3').textContent)")
    check(not out, f"every Play button is inside its card {out}")
    if SHOTS: page.screenshot(path=f"{SHOTS}/mc-drill.png")
    page.goto(f"{BASE}/aim-coach/?drill=constructor"); page.wait_for_timeout(500); check(not page.locator("#cards").is_visible(), "a made-up drill opens the normal start page")
    check(not errors, f"no errors on the page {errors[:2]}")
    if LIVE: # one real lookup, by hand only
        page = browser.new_page(viewport={"width": 1100, "height": 900}); page.goto(f"{BASE}/match-coach/"); page.screenshot(path=f"{SHOTS}/mc-start.png"); page.locator("#q").fill(LIVE); page.keyboard.press("Enter")
        try: page.locator("#bad").wait_for(timeout=45000)
        except Exception: print("LIVE:", page.locator("#msg").inner_text())
        page.locator("summary").click(); page.screenshot(path=f"{SHOTS}/mc-live.png", full_page=True); print(page.locator("#out").inner_text())
    browser.close()
print(f"\n{bad} failure(s)")
sys.exit(bool(bad))
