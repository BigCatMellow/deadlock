"""Smoke check for deadlock-companion. Run: python tests/check.py"""
import re, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
fails = []
def check(ok, msg):
    print(("PASS " if ok else "FAIL ") + msg)
    if not ok: fails.append(msg)

html = (SRC / "index.html").read_text(encoding="utf-8")
for name in ("scene.css", "scene.js", "motion.css", "motion.js"):
    p = SRC / "fx" / name
    check(p.is_file() and p.stat().st_size > 0, f"src/fx/{name} exists")
    check(f'fx/{name}"' in html, f"index.html includes fx/{name}")

wf = SRC / "features" / "weapon-feel.js"
check(wf.is_file() and 'features/weapon-feel.js"' in html, "weapon-feel data exists and loads before the app")
if wf.is_file():
    ids = set(re.findall(r'"id": "([a-z-]+)"', html))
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

print(f"\n{len(fails)} failure(s)")
sys.exit(1 if fails else 0)
