"""Smoke check for deadlock-companion. Run: python tests/check.py"""
import json
import re, shutil, subprocess, sys
from pathlib import Path
from game_data import load, render
from game_wiki import render_pages

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
fails = []
def check(ok, msg):
    print(("PASS " if ok else "FAIL ") + msg)
    if not ok: fails.append(msg)

html = (SRC / "index.html").read_text(encoding="utf-8")
snapshot = None
try:
    snapshot = load()
    check(html == render(html, snapshot), "app snapshot matches src/data (rebuild with python tests/build.py)")
    stale = [path.name for path, _ in render_pages(snapshot)]
    check(not stale, f"Wiki references match src/data (stale: {', '.join(stale) or 'none'})")
except ValueError as error:
    check(False, str(error))
companion_css = (SRC / "fx" / "companion.css").read_text(encoding="utf-8")
check(html.index('fx/companion.css"') < html.index("</head>"), "final stylesheet is loaded before body render")
check("companion-booting" in html, "first-paint initialization guard")
check("#9ed8d1" not in html.split("</head>", 1)[0], "legacy teal removed from base CSS")
check(companion_css.count("{") == companion_css.count("}"), "consolidated stylesheet braces balance")
for feature in ("contextual-learning", "match-build", "city-art", "usability", "prototype-ui", "zip7-ui", "item-tooltips", "learn-content", "learn-handbook"):
    check("document.head.append(" not in (SRC / "features" / (feature + ".js")).read_text(encoding="utf-8"), feature + " has no runtime stylesheet injection")
for name in ("scene.css", "scene.js", "motion.css", "motion.js"):
    p = SRC / "fx" / name
    check(p.is_file() and p.stat().st_size > 0, f"src/fx/{name} exists")
    check(f'fx/{name}"' in html, f"index.html includes fx/{name}")

wf = SRC / "features" / "weapon-feel.js"
check(wf.is_file() and 'features/weapon-feel.js"' in html, "weapon-feel data exists and loads before the app")
if wf.is_file() and snapshot is not None:
    ids = {hero["id"] for hero in snapshot["heroes"]}
    keys = set(re.findall(r"^\s+'([a-z-]+)':\s+F\(", wf.read_text(encoding="utf-8"), re.M))
    check(not re.search(r'Team Fortress|Apex|Call of Duty|Halo|Overwatch|Quake|DOOM|Counter-Strike', wf.read_text(encoding='utf-8')), 'gun profiles reference no other games')
    check(ids and ids == keys, f"every hero has a weapon-feel entry (missing {sorted(ids-keys)}, extra {sorted(keys-ids)})")
check("clone.querySelectorAll('[data-fx]')" in html, "offline export strips [data-fx] nodes")
check(html.count("</body>") == 1 and html.rstrip().endswith("</html>"), "index.html closes once")

node = shutil.which("node")
for name in ("scene.js", "motion.js"):
    p = SRC / "fx" / name
    if not p.is_file(): continue
    js = p.read_text(encoding="utf-8")
    check("prefers-reduced-motion" in js or "reduce" in js, f"{name} checks reduced motion")
    check(not re.search(r"\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(", js), f"{name} makes no network calls")
    check(not re.search(r"https?://", js), f"{name} has no external URLs")
    if node:
        r = subprocess.run([node, "--check", str(p)], capture_output=True, text=True)
        check(r.returncode == 0, f"{name} parses (node --check) {r.stderr.strip()[:200]}")
for name in ("scene.css", "motion.css"):
    p = SRC / "fx" / name
    if not p.is_file(): continue
    css = p.read_text(encoding="utf-8")
    check("prefers-reduced-motion" in css or "@keyframes" not in css, f"{name} guards animation with prefers-reduced-motion")
    check(not re.search(r"url\(\s*['\"]?https?:", css) and "@import" not in css, f"{name} loads nothing external")
    check(css.count("{") == css.count("}"), f"{name} braces balance")

# Inline app script must still parse after our edit
if node:
    scripts = re.findall(r"<script>(.*?)</script>", html, re.S)
    tmp = ROOT / "tests" / "_app_check.js"
    tmp.write_text(scripts[-1], encoding="utf-8")
    r = subprocess.run([node, "--check", str(tmp)], capture_output=True, text=True)
    tmp.unlink()
    check(r.returncode == 0, "inline app script parses " + r.stderr.strip()[:200])
else:
    print("SKIP node not found: JS syntax not checked")

# Contextual learning: source integration, data and offline safety.
learning = SRC / "features" / "contextual-learning.js"
check(learning.is_file() and 'features/contextual-learning.js" data-fx-src' in html, "contextual learning included")
if learning.is_file():
    js = learning.read_text(encoding="utf-8")
    check(not re.search(r"\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(", js), "contextual learning makes no network calls")
    check("dataset.fx = 'learning'" in js, "learning nodes are marked for offline export")
    check(all(f"'{name}': [" in js for name in ("Build mix", "Weapon", "Vitality", "Spirit", "RPM", "Lifesteal", "Heuristic")), "core glossary definitions present")
    check("scoreItem(" in js and "result.score" in js, "draft score uses existing ranking function")
    # Category definitions must describe player-visible effects, not repeat their labels.
    for name, color, effect in (("Weapon", "Orange", "shooting"), ("Vitality", "Green", "stay alive"), ("Spirit", "Purple", "special abilities")):
        m = re.search(r"^\s*'" + name + r"':\s*\[\s*[\"']([^\"']+)[\"']", js, re.M)
        definition = m.group(1) if m else ""
        check(bool(definition) and color in definition and effect in definition and not re.search(r"\b" + name + r"\b", definition, re.I), name + " has a non-circular, concrete category definition")
    check("btn(key,\'?\')" not in js and "key+\' ?\'" not in js, "no repeated question-mark help buttons")
    check("btn('Build mix','Build mix ⓘ')" in js and "btn('Gun terms','Gun terms ⓘ')" in js, "one explicit help control per build or gun block")
    if node:
        r = subprocess.run([node, "--check", str(learning)], capture_output=True, text=True)
        check(r.returncode == 0, "contextual learning parses " + r.stderr.strip()[:200])
    dist = ROOT / "dist" / "Deadlock_Companion.html"
    check(dist.is_file() and js.replace("</script", "<\\/script") in dist.read_text(encoding="utf-8"), "built HTML contains current learning feature")

# Handbook: both supplied references and offline reader are embedded.
sounds, sound_data = SRC / "features" / "game-sounds.js", SRC / "features" / "game-sounds-data.js"
check(sounds.is_file() and sound_data.is_file() and 'features/game-sounds.js" data-fx-src' in html and html.index('features/game-sounds-data.js') < html.index('features/game-sounds.js'), "game sounds included after their clip map")
check(not re.search(r"https?://", sound_data.read_text(encoding="utf-8")), "game sounds play local clips only")
check("!== 'off'" in sounds.read_text(encoding="utf-8"), "game sounds are on unless switched off")
garnish = SRC / "features" / "garnish.js"
check(garnish.is_file() and 'features/garnish.js" data-fx-src' in html, "garnish included")
check("still()" in garnish.read_text(encoding="utf-8"), "garnish respects reduced motion")
conn = SRC / "features" / "item-connections.js"
check(conn.is_file() and 'features/item-connections.js" data-fx-src' in html, "item connections included")
check(html.index('features/usability.js') < html.index('features/item-connections.js'), "item connections load after the shop renderer")
if node:
    r = subprocess.run([node, str(ROOT / "tests" / "item-connections.test.js")], capture_output=True, text=True)
    check(r.returncode == 0, "item connections unit tests " + (r.stdout + r.stderr).strip()[-200:])

for feature in ("learn-content", "learn-handbook"):
    p = SRC / "features" / (feature + ".js")
    check(p.is_file() and f'features/{feature}.js" data-fx-src' in html, feature + " included")
    js = p.read_text(encoding="utf-8")
    check(js.replace("</script", "<\\/script") in (ROOT / "dist" / "Deadlock_Companion.html").read_text(encoding="utf-8"), feature + " embedded")
    if node:
        r = subprocess.run([node, "--check", str(p)], capture_output=True, text=True)
        check(r.returncode == 0, feature + " parses " + r.stderr.strip()[:200])

# Match build tracker: compile and test the real hero shortlists.
match_build = SRC / "features" / "match-build.js"
check(match_build.is_file() and 'features/match-build.js" data-fx-src' in html, "match tracker included")
if match_build.is_file():
    js = match_build.read_text(encoding="utf-8")
    check(not re.search(r"\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(", js), "match tracker makes no network calls")
    check("dataset.fx = 'match-build'" in js, "match tracker nodes marked for offline export")
    check('label input[type="checkbox"]' in companion_css and "min-height:18px;max-width:18px;margin:0;padding:0" in companion_css, "hide owned checkbox overrides global input sizing")
    check("inset:21px;background:var(--surface2)" in companion_css and "inset:7px;border-radius:50%" in companion_css, "build chart outer ring is three times the inner ring")
    check(js.replace("</script", "<\\/script") in (ROOT / "dist" / "Deadlock_Companion.html").read_text(encoding="utf-8"), "standalone includes current match tracker")
    if node:
        r = subprocess.run([node, str(ROOT / "tests" / "match-build.test.js")], capture_output=True, text=True)
        check(r.returncode == 0, "match build model tests " + (r.stdout + r.stderr).strip()[:300])

# Build Planner: offline, persisted per hero, cost ledger and build codes covered by node tests.
build_page = SRC / "features" / "build-page.js"
check(build_page.is_file() and 'features/build-page.js" data-fx-src' in html and html.index('features/match-build.js"') < html.index('features/build-page.js"'), "build planner page included after the match build")
build_planner = SRC / "features" / "build-planner.js"
check(build_planner.is_file() and 'features/build-planner.js" data-fx-src' in html, "build planner included")
if build_planner.is_file():
    js = build_planner.read_text(encoding="utf-8")
    check(not re.search(r"\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(", js), "build planner makes no network calls")
    check(js.replace("</script", "<\\/script") in (ROOT / "dist" / "Deadlock_Companion.html").read_text(encoding="utf-8"), "standalone includes current build planner")
    if node:
        r = subprocess.run([node, str(ROOT / "tests" / "build-planner.test.js")], capture_output=True, text=True)
        check(r.returncode == 0, "build planner model tests " + (r.stdout + r.stderr).strip()[:300])

# City art direction: source, host allowlist and standalone checks.
city_art = SRC / "features" / "city-art.js"
check(city_art.is_file() and 'features/city-art.js" data-fx-src' in html, "city art layer included")
if city_art.is_file():
    js = city_art.read_text(encoding="utf-8")
    check(not re.search(r"\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(", js), "city art uses existing loader, no new request mechanism")
    check("artAdd(" in js and "artRefresh()" in js and "art-disabled" in companion_css, "city art respects existing artwork controls")
    check("else document.body.append(next)" in js and "else page.prepend(next)" not in js, "fixed wallpaper is outside the animated route")
    check("next.append(image('wall-image',spec.wallpaper))" in js and "const key=spec.feature" in js, "wallpaper and feature art use separate scene assignments")
    check("dataset.cityMode" in js and "data-city-mode" in companion_css and "functional" in js and "immersive" in js, "visual intensity is route dependent")
    check("position:absolute;top:10px;right:10px;z-index:3" in companion_css, "favorite star anchored to profile corner")
    check("prefers-reduced-motion" in companion_css and "pointer-events:none" in companion_css, "city art is noninteractive and motion safe")
    check(js.replace("</script", "<\\/script") in (ROOT / "dist" / "Deadlock_Companion.html").read_text(encoding="utf-8"), "standalone includes current city art")
    if node:
        r = subprocess.run([node, str(ROOT / "tests" / "city-art.test.js")], capture_output=True, text=True)
        check(r.returncode == 0, "city art route tests " + (r.stdout + r.stderr).strip()[:300])

# Usability layer: data portability, item grouping, and routing.
ux = SRC / "features" / "usability.js"
check(ux.is_file() and 'features/usability.js" data-fx-src' in html, "usability layer included")
if ux.is_file():
    js = ux.read_text(encoding="utf-8")
    check(not re.search(r"\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(", js), "usability layer uses no new network requests")
    check(js.replace("</script", "<\\/script") in (ROOT / "dist" / "Deadlock_Companion.html").read_text(encoding="utf-8"), "standalone includes current usability layer")
    if node:
        r = subprocess.run([node, str(ROOT / "tests" / "usability.test.js")], capture_output=True, text=True)
        check(r.returncode == 0, "usability model tests " + (r.stdout + r.stderr).strip()[:300])

# Feedback polish: integration and source/standalone consistency.
polish = SRC / "features" / "feedback-polish.js"
check(polish.is_file() and 'features/feedback-polish.js" data-fx-src' in html, "feedback polish included")
ptxt = polish.read_text(encoding="utf-8")
check(html.index('features/item-tooltips.js') < html.index('features/feedback-polish.js'), "feedback loads after current item tooltips")
check(not re.search(r"\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(", ptxt), "feedback adds no network requests")
check("document.head.append(" not in ptxt and "prefers-reduced-motion:no-preference" in companion_css and "companion-reduce-motion" in companion_css, "feedback styles remain consolidated and respect reduced motion")
check(ptxt.replace("</script", "<\\/script") in (ROOT / "dist" / "Deadlock_Companion.html").read_text(encoding="utf-8"), "standalone includes feedback")
if node:
    r = subprocess.run([node, "--check", str(polish)], capture_output=True, text=True)
    check(r.returncode == 0, "feedback parses " + r.stderr.strip()[:200])
    r = subprocess.run([node, str(ROOT / "tests" / "feedback-polish.test.js")], capture_output=True, text=True)
    check(r.returncode == 0, "feedback undo model " + (r.stdout + r.stderr).strip()[:300])

# Hero introduction: isolated temporary layer, offline, motion and artwork guards.
intro_js, intro_css = SRC / "features" / "hero-intro.js", SRC / "features" / "hero-intro.css"
check(intro_js.is_file() and 'features/hero-intro.js" data-fx-src' in html, "hero intro script included")
check(intro_css.is_file() and html.index('features/hero-intro.css"') < html.index("</head>"), "hero intro stylesheet loads in head")
if intro_js.is_file() and intro_css.is_file():
    js, css = intro_js.read_text(encoding="utf-8"), intro_css.read_text(encoding="utf-8")
    dist = (ROOT / "dist" / "Deadlock_Companion.html").read_text(encoding="utf-8")
    check(not re.search(r"\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(", js) and not re.search(r"https?://", js), "hero intro adds no network requests or hosts")
    check("dataset.fx = 'hero-intro'" in js, "hero intro nodes are marked for offline export")
    check("prefers-reduced-motion" in js and "companion-reduce-motion" in js and "art-disabled" in js, "hero intro script honors motion and artwork settings")
    check("prefers-reduced-motion: reduce" in css and "html.art-disabled .dc-intro" in css, "hero intro stylesheet has motion and artwork safety nets")
    check(css.count("{") == css.count("}") and "@import" not in css and not re.search(r"url\(\s*['\"]?https?:", css), "hero intro stylesheet is self-contained")
    check("window.CompanionHeroIntro?.settingsRow(row,button)" in ux.read_text(encoding="utf-8"), "introduction setting is offered in Settings")
    check(js.replace("</script", "<\\/script") in dist and css in dist, "standalone includes current hero intro")
    names_js = (SRC / "features" / "hero-names.js").read_text(encoding="utf-8")
    moves = lambda text: text[text.index("const NAMES"):text.index("\n};\n") + 4]
    check(names_js in dist and html.index('features/hero-names.js"') < html.index('features/hero-intro.js"'), "hero names load before the hero intro")
    check(moves(names_js) == moves((ROOT / "trainer" / "app" / "names.js").read_text(encoding="utf-8")), "hero names match the practice app")
    paper = (ROOT / "trainer" / "app" / "paper.js").read_text(encoding="utf-8").strip()
    check(paper in (ROOT / "src" / "features" / "paper-strip.js").read_text(encoding="utf-8"), "paper strip matches the practice app")
    small = (ROOT / "src" / "features" / "small-moves.js").read_text(encoding="utf-8")
    check("prefers-reduced-motion" in small and "companion-reduce-motion" in small, "small moves honor both reduced-motion settings")
    check(not re.search(r"https?://", names_js), "hero names name no hosts")
    if node:
        r = subprocess.run([node, "--check", str(intro_js)], capture_output=True, text=True)
        check(r.returncode == 0, "hero intro parses " + r.stderr.strip()[:200])
        r = subprocess.run([node, str(ROOT / "tests" / "hero-intro.test.js")], capture_output=True, text=True)
        check(r.returncode == 0, "hero intro model tests " + (r.stdout + r.stderr).strip()[:300])

# Startup splash: isolated temporary layer at load, offline, motion and artwork guards.
splash_js, splash_css = SRC / "features" / "startup-splash.js", SRC / "features" / "startup-splash.css"
check(splash_js.is_file() and 'features/startup-splash.js" data-fx-src' in html, "startup splash script included")
check(splash_css.is_file() and html.index('features/startup-splash.css"') < html.index("</head>"), "startup splash stylesheet loads in head")
if splash_js.is_file() and splash_css.is_file():
    js, css = splash_js.read_text(encoding="utf-8"), splash_css.read_text(encoding="utf-8")
    dist = (ROOT / "dist" / "Deadlock_Companion.html").read_text(encoding="utf-8")
    check(html.index('features/startup-splash.js"') > html.index('features/hero-intro.js"'), "startup splash loads after the hero intro (reuses its character layers)")
    check(not re.search(r"\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(", js) and not re.search(r"https?://", js), "startup splash adds no network requests or hosts")
    check("dataset.fx = 'startup-splash'" in js and "aria-hidden" in js, "startup splash is decorative and marked for offline export")
    check("prefers-reduced-motion" in js and "companion-reduce-motion" in js and "art-disabled" in js, "startup splash honors motion and artwork settings")
    check("html.art-disabled .dc-splash" in css and "@media print" in css, "startup splash stylesheet has artwork and print safety nets")
    check(css.count("{") == css.count("}") and "@import" not in css and not re.search(r"url\(\s*['\"]?https?:", css), "startup splash stylesheet is self-contained")
    check("window.CompanionSplash?.settingsRow(row,button)" in ux.read_text(encoding="utf-8"), "startup splash setting is offered in Settings")
    check(js.replace("</script", "<\\/script") in dist and css in dist, "standalone includes current startup splash")
    check('"splash-emblem":"data:image/webp' in dist and '"splash-wordmark":"data:image/svg+xml' in dist and dist.count('"splash-bg:') == 6, "standalone embeds the splash art")
    if node:
        r = subprocess.run([node, "--check", str(splash_js)], capture_output=True, text=True)
        check(r.returncode == 0, "startup splash parses " + r.stderr.strip()[:200])
        r = subprocess.run([node, str(ROOT / "tests" / "presentation.test.js")], capture_output=True, text=True)
        check(r.returncode == 0, "presentation playback and artwork controls " + (r.stdout + r.stderr).strip()[:300])
        r = subprocess.run([node, str(ROOT / "tests" / "startup-splash.test.js")], capture_output=True, text=True)
        check(r.returncode == 0, "startup splash model tests " + (r.stdout + r.stderr).strip()[:300])

# Compare motion: additive animation layer for the compare table.
cm = SRC / "features" / "compare-motion.js"
check(cm.is_file() and 'features/compare-motion.js" data-fx-src' in html, "compare motion included")
if cm.is_file():
    js = cm.read_text(encoding="utf-8")
    check("prefers-reduced-motion" in js and "companion-reduce-motion" in js, "compare motion honors both reduced-motion settings")
    check(not re.search(r"\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(|https?://|innerHTML|localStorage", js), "compare motion only animates: no network, markup or storage changes")
    check(js.replace("</script", "<\\/script") in (ROOT / "dist" / "Deadlock_Companion.html").read_text(encoding="utf-8"), "standalone includes current compare motion")
    if node:
        r = subprocess.run([node, "--check", str(cm)], capture_output=True, text=True)
        check(r.returncode == 0, "compare motion parses " + r.stderr.strip()[:200])

# Hosted web build (dist/web): the same page with images and sounds as separate files.
web = ROOT / "dist" / "web" / "index.html"
check(web.is_file(), "web build exists (dist/web/index.html)")
if web.is_file():
    w = web.read_text(encoding="utf-8")
    check(len(w.encode()) < 2_000_000 and "data:audio/mpeg;base64" not in w, "web build is light: no inlined sounds, under 2 MB")
    wm = re.search(r'<script id="art-embedded" type="application/json">(.*?)</script>', w, re.S)
    wa = json.loads(wm.group(1)) if wm else {}
    check(wa and all(re.fullmatch(r"art/[0-9a-f]{16}\.(png|jpg|webp|gif|svg)", v) and (web.parent / v).is_file() for v in wa.values()), "web build images all point at art/ files that exist")
    check('name="companion-offline-file" content="../Deadlock_Companion.html?offline"' in w, "web build offers the complete offline file")
    for f in sorted((SRC / "features").glob("*.js")):
        if f'features/{f.name}" data-fx-src' in html:
            body = f.read_text(encoding="utf-8").replace("</script", "<\\/script")
            if f.name == "presentation-data.js":
                import base64
                images = json.loads(re.search(r"window.CompanionPresentation=(.*);", body).group(1))
                links = json.loads(re.search(r"window.CompanionPresentation=(.*?);", w).group(1))
                check(len(images) == 135 and images.keys() == links.keys() and all(
                    links[key] == wa.get("presentation:" + key) and
                    (web.parent / links[key]).read_bytes() == base64.b64decode(value.split(",", 1)[1])
                    for key, value in images.items()), "hosted presentation art matches all source images")
                for name in ("title", "navigation", "draft", "ambience"):
                    rel = "audio/companion-" + name + ".mp3"
                    raw = (SRC / rel).read_bytes()
                    check(rel in w and (web.parent / rel).read_bytes() == raw and
                          base64.b64encode(raw).decode() in dist, "offline and web audio match " + name)
            elif f.name == "item-synergy.js":  # rides in item-combos.js with its data (page size)
                check(body not in w and body in (web.parent / "item-combos.js").read_text(encoding="utf-8"),
                      "web build loads current item-synergy.js from item-combos.js")
            elif f.name in ("hero-voice-data.js", "how-to-play-data.js"):
                consumer = "window.CompanionHeroVoiceData || {}" if f.name == "hero-voice-data.js" else "window.CompanionHowToPlay[h.id]"
                tag = f'<script src="{f.name}"></script>'
                check(body not in w and w.count(tag) == 1 and w.index(tag) < w.index(consumer) and
                      (web.parent / f.name).read_text(encoding="utf-8") == f.read_text(encoding="utf-8"),
                      f"web build loads current {f.name} before its first use")
            elif f.name != "game-sounds-data.js":
                check(body in w, f"web build includes current {f.name}")
check((ROOT / "index.html").read_text(encoding="utf-8").count("dist/web/") >= 2, "site root opens the web build")

# Favorite stamp: temporary decorative ink stamp on a starred hero's picture.
fs = SRC / "features" / "favorite-stamp.js"
check(fs.is_file() and 'features/favorite-stamp.js" data-fx-src' in html, "favorite stamp included")
if fs.is_file():
    js = fs.read_text(encoding="utf-8")
    check("aria-hidden" in js and "dataset.fx" in js and "companion-reduce-motion" in js and "prefers-reduced-motion" in js, "favorite stamp is decorative and honors reduced motion")
    check(not re.search(r"localStorage|fetch\s*\(|https?://", js), "favorite stamp keeps no state and makes no requests")
    if node:
        r = subprocess.run([node, "--check", str(fs)], capture_output=True, text=True)
        check(r.returncode == 0, "favorite stamp parses " + r.stderr.strip()[:200])

# Builds: answer to the enemy team.
ta = SRC / "features" / "threat-answer.js"
check(ta.is_file() and 'features/threat-answer.js" data-fx-src' in html and html.index('features/threat-answer.js"') < html.index('features/match-build.js"'), "threat answer included before the match build")
check("['abilities','play','planner','builds','overview']" in html and "Adapt to opponents" not in html, "hero tabs are Abilities, How to play, Build (planner), Quick Buy, Overview (Counters folded into Quick Buy)")
if ta.is_file() and node:
    r = subprocess.run([node, "--check", str(ta)], capture_output=True, text=True)
    check(r.returncode == 0, "threat answer parses " + r.stderr.strip()[:200])
    r = subprocess.run([node, str(ROOT / "tests" / "versus.test.js")], capture_output=True, text=True)
    check(r.returncode == 0, "versus model tests" + ("" if r.returncode == 0 else ": " + r.stderr[-400:]))
    r = subprocess.run([node, str(ROOT / "tests" / "threat-answer.test.js")], capture_output=True, text=True)
    check(r.returncode == 0, "threat answer model tests " + (r.stdout + r.stderr).strip()[:300])

# Team builder: your team vs theirs.
tb = SRC / "features" / "team-builder.js"
check(tb.is_file() and 'features/team-builder.js" data-fx-src' in html and html.index('features/threat-answer.js"') < html.index('features/team-builder.js"'), "team builder included after the threat answer")
check("['team','Team builder'" in html and 'id="team"' in html, "team builder has a nav entry and a page")
if tb.is_file():
    js = tb.read_text(encoding="utf-8")
    check("reduce()" in js and "prefers-reduced-motion" in js and 'aria-hidden' in js, "team builder respects reduced motion and hides decoration")
    check(not re.search(r"fetch\s*\(|https?://", js), "team builder makes no requests")
if tb.is_file() and node:
    r = subprocess.run([node, "--check", str(tb)], capture_output=True, text=True)
    check(r.returncode == 0, "team builder parses " + r.stderr.strip()[:200])
    r = subprocess.run([node, str(ROOT / "tests" / "team-builder.test.js")], capture_output=True, text=True)
    check(r.returncode == 0, "team builder model tests " + (r.stdout + r.stderr).strip()[:300])

# Owner-approved looks (docs/testing-lab/owner-decisions.md) must not drift back. Browser check; skipped without playwright.
if node:
    r = subprocess.run([node, str(ROOT / "tests" / "approved_ui_check.js")], capture_output=True, text=True, timeout=600)
    out = (r.stdout + r.stderr).strip()
    check(r.returncode == 0, "approved looks intact " + ("" if r.returncode == 0 else "\n".join(l for l in out.splitlines() if l.startswith("FAIL"))[:600]))

print(f"\n{len(fails)} failure(s)")
sys.exit(1 if fails else 0)
