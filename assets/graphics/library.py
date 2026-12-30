"""Import graphics by checksum into an ignored, offline Companion library."""
import argparse
import csv
import hashlib
from html import escape
from pathlib import Path
import shutil
from urllib.parse import quote

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
LOCAL = HERE / "local"


def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def child(base, name):
    path = (base / name).resolve()
    if not path.is_relative_to(base) or path == base:
        raise ValueError(f"Outside library: {name}")
    return path


def catalog():
    with (HERE / "catalog.csv").open(encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    paths = set()
    for row in rows:
        path = child(LOCAL, row["path"])
        if path in paths:
            raise ValueError(f"Repeated path: {path}")
        paths.add(path)
        if row["guide_file"]:
            guide = child(ROOT, row["guide_file"])
            if digest(guide) != row["sha256"]:
                raise ValueError(f"Changed guide image: {guide}")
    return rows


def find_files(roots, rows):
    sizes = {int(row["bytes"]) for row in rows}
    matches = {}
    for base in roots:
        base = base.resolve(strict=True)
        for path in base.rglob("*"):
            if path.is_file() and path.stat().st_size in sizes and path.resolve().is_relative_to(base):
                matches.setdefault(digest(path), path)
    return matches


def gallery(rows):
    links = []
    for i, row in enumerate(rows):
        path = row["path"]
        href = quote(path)
        kind = Path(path).suffix.lower()
        if kind in {".png", ".jpg", ".jpeg", ".svg"}:
            preview = f'<img alt="" loading="lazy" src="{href}">'
        elif kind in {".ttf", ".otf"}:
            preview = f'<span data-font="sample{i}">Cursed Apple 1929</span>'
        else:
            preview = f'<span>{escape(kind.upper())}</span>'
        links.append(f'<li><a href="{href}">{preview}{escape(path)}</a></li>')
    page = """<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Deadlock local graphics</title>
<style>body{background:#141a1b;color:#fff2da;font:16px/1.5 system-ui;margin:4vw}
a{color:#99e6d3;overflow-wrap:anywhere}input{padding:.6em;width:min(480px,90%)}
ul{padding:0;list-style:none;display:grid;gap:1rem;grid-template-columns:repeat(auto-fill,minmax(min(260px,100%),1fr))}
li{background:#223032;padding:10px}img,span{width:100%;height:210px;background:#11191b;
object-fit:contain;display:grid;place-content:center;font-size:29px;text-align:center;margin-bottom:8px}
button{background:#99e6d3;color:#141a1b;border:none;padding:.7em 1em;margin:.25em;cursor:pointer}</style>
<h1>Deadlock graphics</h1><p>Unofficial reference · Valve and Lovely</p>
<input type="search" aria-label="Filter graphics" placeholder="Filter by name or folder">
<button>Minimap</button><button>Fonts</button><button>Posters</button><button>All</button>
<output></output><ul>""" + "\n".join(links) + """</ul>
<script>
const input = document.querySelector("input");
function filter() {
  let count = 0;
  const q = input.value.toLowerCase();
  for (const li of document.querySelectorAll("li")) {
    const path = li.querySelector("a").lastChild.textContent.toLowerCase();
    li.hidden = q === "posters"
      ? !(path.startsWith("art kit/signs & paintings/") || path.startsWith("steam poster sheets/"))
      : !path.includes(q);
    if (!li.hidden) count++;
  }
  document.querySelector("output").textContent = count + " files";
}
input.oninput = filter;
for (const button of document.querySelectorAll("button")) button.onclick = () => {
  input.value = ({All:"", Minimap:"MAP TEMPLATE", Fonts:"FONTS/"})[button.textContent] ?? button.textContent;
  filter();
};
for (const span of document.querySelectorAll("[data-font]")) {
  const face = new FontFace(span.dataset.font, 'url("' + span.parentElement.href + '")');
  document.fonts.add(face);
  span.style.fontFamily = face.family;
}
filter();
</script></html>"""
    (LOCAL / "Index.html").write_text(page, encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folders", nargs="*", type=Path, help="local source directories")
    parser.add_argument("--check", action="store_true", help="verify local files without writing")
    args = parser.parse_args()
    rows = catalog()
    if not args.folders and not args.check:
        print(f"{len(rows)} records. Verified all linked guide images.")
        return
    if LOCAL.is_symlink() or LOCAL.resolve() != LOCAL:
        raise ValueError("Expected an ordinary local directory")
    matches = {} if args.check else find_files(args.folders, rows)
    verified = []
    for row in rows:
        dest = child(LOCAL, row["path"])
        expected = row["sha256"]
        if not dest.exists() and expected in matches:
            dest.parent.mkdir(parents=True, exist_ok=True)
            with matches[expected].open("rb") as src, dest.open("xb") as out:
                shutil.copyfileobj(src, out)
        if dest.is_file() and digest(dest) == expected:
            verified.append(row)
        else:
            print("Missing or changed:", ascii(row["path"]))
    if verified and not args.check:
        gallery(verified)
    print(f"Verified {len(verified)} of {len(rows)} records")
    if len(verified) != len(rows):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
