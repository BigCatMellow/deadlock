"""Build the companion from src/.

  dist/Deadlock_Companion.html  one shareable offline file: every fx include, image and sound inlined.
  dist/web/index.html           the hosted site: the same page, but each image and sound is its own
                                file next to it (dist/web/art, dist/web/audio), fetched only when shown.
                                "Save offline copy" there downloads the complete offline file.

Run: python tests/build.py
"""
import base64
import hashlib
import json
import re
from pathlib import Path
from embed_game_art import embed
from game_data import load, render
from game_wiki import render_pages

ROOT = Path(__file__).resolve().parents[1]
SRC, DIST = ROOT / "src", ROOT / "dist"
WEB = DIST / "web"
source_page = SRC / "index.html"
original = source_page.read_text(encoding="utf-8")
snapshot = load()
html = render(original, snapshot)
wiki_updates = list(render_pages(snapshot))
if html != original:
    source_page.write_text(html, encoding="utf-8")
EXT = {"png": "png", "jpeg": "jpg", "webp": "webp", "gif": "gif", "svg+xml": "svg"}


def inline_audio(body):
    """Game sound clips are local files (src/audio); the standalone file carries them as data URIs."""
    def data_uri(m):
        f = SRC / "audio" / m.group(1)
        return '"data:audio/mpeg;base64,' + base64.b64encode(f.read_bytes()).decode("ascii") + '"' if f.is_file() else '""'
    return re.sub(r'"audio/([\w.-]+\.mp3)"', data_uri, body)


def page(audio_inline):
    def css(m):
        body = (SRC / m.group(1)).read_text(encoding="utf-8")
        return f"<style data-fx-src>\n{body}\n</style>"

    def js(m):
        body = (SRC / m.group(1)).read_text(encoding="utf-8").replace("</script", "<\\/script")
        if m.group(1) in ("features/game-sounds-data.js", "features/hero-voice-data.js", "features/presentation-data.js") and audio_inline:
            body = inline_audio(body)
        return f"<script data-fx-src>\n{body}\n</script>"

    out = re.sub(r'<link rel="stylesheet" href="((?:fx|features)/[\w.-]+\.css)" data-fx-src>', css, html)
    out = re.sub(r'<script src="((?:fx|features)/[\w.-]+\.js)" data-fx-src></script>', js, out)
    assert not re.search(r'(href|src)="(fx|features)/', out), "unresolved fx include"
    return embed(ROOT, out)


def sync(folder, files):
    """Write content-addressed files into folder and drop ones the build no longer uses."""
    folder.mkdir(parents=True, exist_ok=True)
    for name, raw in files.items():
        f = folder / name
        if not f.is_file() or f.read_bytes() != raw:
            f.write_bytes(raw)
    for f in folder.iterdir():
        if f.is_file() and f.name not in files:
            f.unlink()


def web_page(out):
    """Move every embedded image out of the page into art/<hash>.<ext>; keep sounds as audio/ files."""
    pattern = r'(<script id="art-embedded" type="application/json">)(.*?)(</script>)'
    m = re.search(pattern, out, re.S)
    assert m, "art-embedded block missing"
    packed, files = json.loads(m.group(2)), {}
    presentation = re.search(r"window.CompanionPresentation=(\{[^\n]+\});", out)
    assert presentation
    extra = json.loads(presentation.group(1))
    packed.update({"presentation:"+k: v for k,v in extra.items()})
    for key, value in packed.items():
        d = re.fullmatch(r"data:image/(png|jpeg|webp|gif|svg\+xml);base64,([A-Za-z0-9+/=]+)", value)
        assert d, key
        raw = base64.b64decode(d.group(2), validate=True)
        name = hashlib.sha256(raw).hexdigest()[:16] + "." + EXT[d.group(1)]
        files[name] = raw
        packed[key] = "art/" + name
    blob = json.dumps(packed, separators=(",", ":"), sort_keys=True).replace("</", "<\\/")
    out = out[:m.start()] + m.group(1) + blob + m.group(3) + out[m.end():]
    links = {k: packed["presentation:"+k] for k in extra}
    out = out.replace(presentation.group(0), "window.CompanionPresentation="+json.dumps(links)+";")
    # Repository-relative fallbacks (../docs/...) do not exist next to the hosted page; every layer
    # it needs is in art/ above, so nothing else changes. Offer the complete offline file instead of
    # re-packing artwork in the browser.
    # Item combo notes are a big block only Details reads: load them as their own file.
    combos = re.search(r'<script id="item-combos" type="application/json">(.*?)</script>', out, re.S)
    assert combos, "item-combos block missing"
    combos_js = "window.CompanionItemCombos=" + combos.group(1) + ";\n"
    # The code that reads it (Pairs, Buy together, Scales with) rides along, keeping the page under 4 MB.
    synergy = (SRC / "features" / "item-synergy.js").read_text(encoding="utf-8")
    inline = "<script data-fx-src>\n" + synergy.replace("</script", "<\\/script") + "\n</script>"
    combos_js += synergy
    out = out[:combos.start()] + '<script src="item-combos.js" defer onload="window.dispatchEvent(new Event(\'companion-combos\'))"></script>' + out[combos.end():]
    assert inline in out, "item-synergy block missing"
    out = out.replace(inline, "", 1)
    # Keep large data scripts in their original load order, separate only on the web.
    scripts = {"item-combos.js": combos_js}
    for name in ("hero-voice-data.js", "how-to-play-data.js"):
        data = (SRC / "features" / name).read_text(encoding="utf-8")
        inline = "<script data-fx-src>\n" + data.replace("</script", "<\\/script") + "\n</script>"
        assert inline in out, f"{name} block missing"
        out = out.replace(inline, f'<script src="{name}"></script>', 1)
        scripts[name] = data
    meta = '<meta name="companion-offline-file" content="../Deadlock_Companion.html?offline">'
    out = out.replace('<meta charset="utf-8"/>', '<meta charset="utf-8"/>' + meta, 1)
    assert meta in out
    audio = {f.name: f.read_bytes() for f in (SRC / "audio").glob("*.mp3")}
    return out, files, audio, scripts


DIST.mkdir(exist_ok=True)
standalone = page(audio_inline=True)
dst = DIST / "Deadlock_Companion.html"
dst.write_text(standalone, encoding="utf-8")
print(f"built {dst} ({dst.stat().st_size:,} bytes)")

web, art, audio, scripts = web_page(page(audio_inline=False))
WEB.mkdir(parents=True, exist_ok=True)
for name, body in scripts.items():
    (WEB / name).write_text(body, encoding="utf-8")
sync(WEB / "art", art)
sync(WEB / "audio", audio)
# Keeps the pictures between visits: src/web-pictures-sw.js says how.
KEEP = "<script>if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{}));</script>\n"
end = web.rindex("</body>")
web = web[:end] + KEEP + web[end:]
keeper = (ROOT / "src" / "web-pictures-sw.js").read_text(encoding="utf-8")
assert keeper.count("/*FILES*/[]") == 1
(WEB / "sw.js").write_text(keeper.replace("/*FILES*/[]", json.dumps(sorted(art), separators=(",", ":"))), encoding="utf-8")
(WEB / "index.html").write_text(web, encoding="utf-8")
for path, content in wiki_updates:
    path.write_text(content, encoding="utf-8")
print(f"built {WEB / 'index.html'} ({(WEB / 'index.html').stat().st_size:,} bytes; "
      f"{len(art)} images {sum(map(len, art.values())):,} bytes and {len(audio)} sounds in separate files)")
