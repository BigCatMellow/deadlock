"""Inline src/fx/* and src/features/* into one shareable file: dist/Deadlock_Companion.html. Run: python tests/build.py"""
import base64
import re
from pathlib import Path
from embed_game_art import embed

ROOT = Path(__file__).resolve().parents[1]
SRC, DIST = ROOT / "src", ROOT / "dist"
html = (SRC / "index.html").read_text(encoding="utf-8")

def css(m):
    body = (SRC / m.group(1)).read_text(encoding="utf-8")
    return f"<style data-fx-src>\n{body}\n</style>"
def js(m):
    body = (SRC / m.group(1)).read_text(encoding="utf-8").replace("</script", "<\\/script")
    if m.group(1) == "features/game-sounds-data.js":
        body = inline_audio(body)
    return f"<script data-fx-src>\n{body}\n</script>"

def inline_audio(body):
    """Game sound clips are local files (src/audio); the standalone file carries them as data URIs."""
    def data_uri(m):
        f = SRC / "audio" / m.group(1)
        return '"data:audio/mpeg;base64,' + base64.b64encode(f.read_bytes()).decode("ascii") + '"' if f.is_file() else '""'
    return re.sub(r'"audio/([\w.-]+\.mp3)"', data_uri, body)

out = re.sub(r'<link rel="stylesheet" href="((?:fx|features)/[\w.-]+\.css)" data-fx-src>', css, html)
out = re.sub(r'<script src="((?:fx|features)/[\w.-]+\.js)" data-fx-src></script>', js, out)
assert not re.search(r'(href|src)="(fx|features)/', out), "unresolved fx include"
out = embed(ROOT, out)
DIST.mkdir(exist_ok=True)
dst = DIST / "Deadlock_Companion.html"
dst.write_text(out, encoding="utf-8")
print(f"built {dst} ({dst.stat().st_size:,} bytes)")
