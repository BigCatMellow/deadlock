#!/usr/bin/env python3
"""Retrieve public sound metadata (not audio binaries)."""
import json
from pathlib import Path
from urllib.request import Request, urlopen

def main():
    url = "https://api.deadlock-api.com/v1/assets/sounds"
    with urlopen(Request(url, headers={"User-Agent": "DeadlockCompanionSoundIndex/1.0"}), timeout=90) as response:
        data = json.load(response)
    if not isinstance(data, (dict, list)) or not data:
        raise SystemExit("Empty or unexpected index; output unchanged")
    out = Path(__file__).with_name("raw-sounds.json")
    temp = out.with_suffix(".json.tmp")
    temp.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    temp.replace(out)
    print(f"Saved {out}; import into sound-browser.html")

if __name__ == "__main__":
    main()
