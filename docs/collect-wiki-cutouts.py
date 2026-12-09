"""Collect Deadlock Wiki character renders as hero-introduction cutouts.

Owner decision (2026-12-09): use the wiki renders for heroes without a Deadlock Graphical
Library cutout, for now. Runs in GitHub Actions (see .github/workflows/collect-wiki-cutouts.yml).

For each hero: download https://cdn.deadlock.wiki/<Name>_Render.png, check the hash where the
art branch already recorded one, require real transparency, downscale to 1200 px like the
Graphical Library set, save docs/wiki/art/hero-renders/<id>/render.webp and record everything
in docs/wiki/art/hero-renders/wiki-cutouts.json. Missing or failed heroes are reported, not
substituted.
"""
import hashlib
import io
import json
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/wiki/art/hero-renders"
UA = {"User-Agent": "DeadlockCompanion/1.0 (free noncommercial fan guide)"}

# id, display name, source SHA-256 already recorded on art/full-body-renders (or None)
HEROES = [
    ("abrams", "Abrams", "8a052ae82829"), ("baba", "Baba", None), ("bebop", "Bebop", "c33877c07a2a"),
    ("celeste", "Celeste", None), ("deadman-danny", "Deadman Danny", None), ("graves", "Graves", None),
    ("holliday", "Holliday", "0f2c0f7db3c2"), ("infernus", "Infernus", "1750119fe3de"),
    ("lady-geist", "Lady Geist", "9a36e996267a"), ("mcginnis", "McGinnis", "ca10e2ee5256"),
    ("nurse-harrow", "Nurse Harrow", None), ("paige", "Paige", None), ("rat-king", "Rat King", None),
    ("shiv", "Shiv", "807543a7de23"), ("silver", "Silver", None), ("solomon", "Solomon", None),
    ("venator", "Venator", None), ("victor", "Victor", None), ("violet", "Violet", None),
    ("wraith", "Wraith", "1f3510ac705f"), ("yamato", "Yamato", "61a024557fb5"),
]


def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        if r.status != 200:
            raise RuntimeError(f"HTTP {r.status}")
        return r.read()


def main():
    report = {"source": "Deadlock Wiki character renders (cdn.deadlock.wiki)",
              "credit": "Valve Corporation; published game-pose render via Deadlock Wiki",
              "permission_basis": "https://store.steampowered.com/subscriber_agreement/#2",
              "decision": "Owner approved using the wiki renders for now (2026-12-09), for heroes without a Graphical Library cutout.",
              "derivation": "Longest side reduced to 1200 px (Lanczos), WebP quality 88, alpha kept",
              "heroes": [], "missing": []}
    for hid, name, known in HEROES:
        file = name.replace(" ", "_") + "_Render.png"
        url = "https://cdn.deadlock.wiki/" + urllib.parse.quote(file)
        entry = {"id": hid, "name": name, "source": url, "source_page": "https://deadlock.wiki/File:" + file}
        try:
            raw = fetch(url)
            sha = hashlib.sha256(raw).hexdigest()
            if known and not sha.startswith(known):
                raise RuntimeError(f"hash {sha[:12]} differs from recorded {known}")
            im = Image.open(io.BytesIO(raw))
            im.load()
            if im.mode != "RGBA":
                im = im.convert("RGBA")
            lo, hi = im.getchannel("A").getextrema()
            if lo != 0 or hi != 255:
                raise RuntimeError(f"no real transparency (alpha {lo}-{hi})")
            src_size = list(im.size)
            im.thumbnail((1200, 1200), Image.Resampling.LANCZOS)
            path = OUT / hid / "render.webp"
            path.parent.mkdir(parents=True, exist_ok=True)
            im.save(path, "WEBP", quality=88, method=6)
            data = path.read_bytes()
            entry.update(status="saved", source_sha256=sha, source_bytes=len(raw), source_dimensions=src_size,
                         path=str(path.relative_to(ROOT)), dimensions=list(im.size), bytes=len(data),
                         sha256=hashlib.sha256(data).hexdigest())
            report["heroes"].append(entry)
            print("saved", hid, src_size, "->", list(im.size))
        except Exception as e:  # report, never substitute
            entry.update(status="missing", error=str(e)[:200])
            report["missing"].append(entry)
            print("MISSING", hid, e)
    (OUT / "wiki-cutouts.json").write_text(json.dumps(report, indent=1), encoding="utf-8")
    print(f"{len(report['heroes'])} saved, {len(report['missing'])} missing")


if __name__ == "__main__":
    main()
