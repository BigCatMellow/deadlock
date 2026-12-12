"""Game sounds: on by default, hidden without clips, and the right clip for each action.
Uses stand-in clips injected at runtime (no game audio needed) and records play() calls.
Run: python tests/game_sounds_check.py"""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

DIST = (Path(__file__).resolve().parents[1] / "dist" / "Deadlock_Companion.html").as_uri()
TONE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA="
SPY = """(()=>{window.__played=[];const orig=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){
  const map=window.CompanionSoundData||{};const key=Object.keys(map).find(k=>this.src&&this.src.endsWith('#'+k));
  window.__played.push(key||this.src);return Promise.resolve()}})()"""

def fake_map(keys):
    return {k: TONE + "#" + k for k in keys}

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={"width": 1280, "height": 900}, reduced_motion="reduce")
    ctx.add_init_script("window.CompanionSplash={settingsRow(){},stub:true}")  # keep the startup splash out of the way; it has its own check (touching localStorage here races reloads)
    ctx.route("http**://**/*", lambda r: r.abort())
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(DIST + "#heroes")
    page.wait_for_function("Boolean(window.CompanionUX && window.CompanionSounds)")

    # Without clips the switch is hidden and nothing plays.
    page.evaluate("window.CompanionSoundData={}")
    page.evaluate("CompanionUX.openSettings ? CompanionUX.openSettings() : document.querySelector('.ux-settings-open')?.click()")
    page.locator("#ux-settings").wait_for(state="visible")
    assert page.get_by_role("switch", name="Game sounds").count() == 0
    page.keyboard.press("Escape")

    keys = ["own.Orange", "own.Green", "own.Purple", "reset", "star", "pick.Orange", "pick.Green", "pick.Purple",
            "hero.wraith.1", "hero.wraith.2", "hero.haze.1"]
    page.evaluate("m=>{window.CompanionSoundData=m}", fake_map(keys))
    page.evaluate(SPY)
    # On by default.
    assert page.evaluate("CompanionSounds.enabled()") is True

    # The switch appears with clips; switched off, actions are silent.
    page.evaluate("go('heroes')")
    page.evaluate("CompanionUX.openSettings ? CompanionUX.openSettings() : document.querySelector('.ux-settings-open')?.click()")
    switch = page.get_by_role("switch", name="Game sounds")
    assert switch.get_attribute("aria-checked") == "true"
    switch.click()
    assert switch.get_attribute("aria-checked") == "false"
    assert page.evaluate("localStorage.getItem('companion-game-sounds')") == "off"
    page.keyboard.press("Escape")
    page.evaluate("window.__played=[]")
    page.evaluate("go('hero/wraith')")
    page.wait_for_timeout(300)
    assert page.evaluate("window.__played") == [], page.evaluate("window.__played")

    # Back on (with a short confirmation click).
    page.evaluate("go('heroes')")
    page.wait_for_timeout(200)
    page.evaluate("CompanionUX.openSettings ? CompanionUX.openSettings() : document.querySelector('.ux-settings-open')?.click()")
    switch.click()
    assert switch.get_attribute("aria-checked") == "true"
    assert page.evaluate("localStorage.getItem('companion-game-sounds')") == "on"
    page.keyboard.press("Escape")
    page.evaluate("window.__played=[]")

    # Opening a hero plays one of their lines; switching tabs on the same hero does not.
    page.evaluate("go('hero/wraith')")
    page.wait_for_timeout(200)
    page.evaluate("go('hero/wraith/builds')")
    page.wait_for_timeout(200)
    played = page.evaluate("window.__played")
    assert len(played) == 1 and played[0] in ("hero.wraith.1", "hero.wraith.2"), played

    # Marking an item owned plays the buy sound for its category.
    page.evaluate("window.__played=[]")
    page.locator(".mb-root").wait_for()
    circle = page.locator(".qb-item.is-next .qb-bought").first
    color = page.evaluate("n=>I.get(n).color", circle.get_attribute("data-match-name"))
    circle.click()
    page.wait_for_timeout(100)
    assert page.evaluate("window.__played") == ["own." + color], page.evaluate("window.__played")
    # Un-marking is silent.
    page.wait_for_timeout(1200)
    page.evaluate("window.__played=[]")
    page.locator(".qb-owned summary").click()
    page.locator(".qb-owned .qb-bought[aria-pressed='true']").first.click()
    page.wait_for_timeout(100)
    assert page.evaluate("window.__played") == []

    # Confirming Reset match.
    page.wait_for_timeout(1200)
    page.locator(".qb-item.is-next .qb-bought").first.click()
    page.wait_for_timeout(1200)
    page.evaluate("window.__played=[]")
    page.locator("[data-match-reset]").click()
    page.locator(".pol-confirm .pol-c-ok").click()
    page.wait_for_timeout(100)
    assert page.evaluate("window.__played") == ["reset"], page.evaluate("window.__played")

    # Starring (not un-starring) a hero.
    page.evaluate("go('heroes')")
    page.wait_for_timeout(300)
    star = page.locator("#heroGrid .ux-hero[data-hero='haze'] .star")
    if star.get_attribute("aria-pressed") == "true":
        star.click()
        page.wait_for_timeout(50)
    page.evaluate("window.__played=[]")
    star.click()
    page.wait_for_timeout(50)
    star.click()
    page.wait_for_timeout(50)
    assert page.evaluate("window.__played") == ["star"], page.evaluate("window.__played")

    # Selecting an item on Items plays its category click; turning the card back over is silent.
    page.evaluate("go('items')")
    page.wait_for_timeout(500)
    page.evaluate("window.__played=[]")
    tile = page.locator('.ux-shop-tile[data-item-tip="Extra Health"]')
    tile.scroll_into_view_if_needed()
    tile.click()
    page.wait_for_timeout(50)
    tile.click()
    page.wait_for_timeout(50)
    assert page.evaluate("window.__played") == ["pick.Green"], page.evaluate("window.__played")

    assert not errors, errors
    print(json.dumps({"game_sounds": "PASS"}))
    browser.close()
