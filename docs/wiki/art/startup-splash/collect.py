"""Collect only the reviewed startup-splash assets, preserving their original bytes."""
import hashlib
import io
import json
import re
import urllib.request
import urllib.parse
import xml.etree.ElementTree as ET
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent
SOURCES = json.loads((ROOT / "sources.json").read_text(encoding="utf-8"))
HOSTS = {"cdn.deadlock.wiki", "upload.wikimedia.org"}
LIMIT = 12 * 1024 * 1024

def check_url(url):
    parsed = urllib.parse.urlsplit(url)
    if parsed.scheme != "https" or parsed.hostname not in HOSTS:
        raise ValueError("Unexpected asset host")

def validate(raw, asset):
    name = asset["name"]
    if name.endswith(".svg"):
        if re.search(rb"<!DOCTYPE|<!ENTITY|<\?xml-stylesheet", raw, re.I):
            raise ValueError("Unsafe SVG declaration")
        root = ET.fromstring(raw)
        if root.tag != "{http://www.w3.org/2000/svg}svg":
            raise ValueError("Not an SVG")
        for element in root.iter():
            tag = element.tag.split("}")[-1].lower()
            if tag in {"script", "foreignobject", "iframe", "image", "animate", "set"}:
                raise ValueError("Unexpected SVG element: " + tag)
            for key, value in element.attrib.items():
                key = key.split("}")[-1].lower()
                if key.startswith("on") or (key == "href" and not value.startswith("#")):
                    raise ValueError("Unsafe SVG reference")
                if "javascript:" in value.lower() or "@import" in value.lower():
                    raise ValueError("Unsafe SVG value")
            if tag == "style" and re.search(r"@import|javascript:", element.text or "", re.I):
                raise ValueError("Unsafe SVG stylesheet")
        for match in re.finditer(r"url\(\s*([^)]*)\)", raw.decode("utf-8"), re.I):
            if not match.group(1).strip().strip("\"'").startswith("#"):
                raise ValueError("External SVG resource")
        return {"viewBox": root.attrib.get("viewBox"), "width_attribute": root.attrib.get("width"), "height_attribute": root.attrib.get("height")}
    with Image.open(io.BytesIO(raw)) as img:
        expected_format = "PNG" if name.endswith(".png") else "JPEG"
        if img.format != expected_format or img.size != (asset["width"], asset["height"]):
            raise ValueError(f"Unexpected image format/dimensions: {img.format} {img.size}")
        img.verify()
    with Image.open(io.BytesIO(raw)) as img:
        img.load()
    return {"width": asset["width"], "height": asset["height"]}

def main():
    collected, failed = [], []
    for asset in SOURCES:
        path = ROOT / asset["name"]
        try:
            if path.parent != ROOT or not re.fullmatch(r"[a-z0-9-]+\.(png|jpg|svg)", path.name):
                raise ValueError("Invalid output filename")
            check_url(asset["url"])
            if path.is_file():
                raw = path.read_bytes()
            else:
                request = urllib.request.Request(asset["url"], headers={"User-Agent": "DeadlockCompanionAssetCollector/1.0 (noncommercial fan guide)"})
                with urllib.request.urlopen(request, timeout=30) as response:
                    check_url(response.geturl())
                    raw = response.read(LIMIT + 1)
            if not raw or len(raw) > LIMIT:
                raise ValueError("Empty or oversized image")
            dimensions = validate(raw, asset)
            if not path.exists():
                path.write_bytes(raw)
            collected.append({**asset, "path": "docs/wiki/art/startup-splash/" + path.name, "bytes": len(raw), "sha256": hashlib.sha256(raw).hexdigest(), "validated_dimensions": dimensions})
            print("PASS", path.name, len(raw), flush=True)
        except Exception as error:
            failed.append({"name": asset["name"], "url": asset["url"], "reason": str(error)})
            print("FAIL", path.name, str(error), flush=True)
    (ROOT / "manifest.json").write_text(json.dumps({"assets": collected, "failed": failed}, indent=2) + "\n", encoding="utf-8")
    print(f"Collected {len(collected)}/{len(SOURCES)}")

if __name__ == "__main__":
    main()
