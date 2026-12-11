"""Illustrate the Wiki from the verified, repository-local game art manifest."""
import hashlib
import html
import json
import re
from pathlib import Path
from wiki_design import Design

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://raw.githubusercontent.com/BigCatMellow/deadlock/99e5b0096c0642ca743162c21f57c43649cc851e/"
CREDIT = "\n\n*Game artwork: Valve Corporation. [Image sources and credits](https://github.com/BigCatMellow/deadlock/tree/main/docs/wiki/art/game).*"

def slug(text):
    return re.sub("[^a-z0-9]+", "-", text.lower()).strip("-")

class Artwork:
    def __init__(self):
        self.design = Design()
        manifest = json.loads((ROOT / "docs/wiki/art/game/manifest.json").read_text(encoding="utf-8"))
        self.assets = {a["key"]: a for a in manifest["assets"]}
        assert len(self.assets) == len(manifest["assets"])
        self.used = set()
        self.abilities = {(a["hero"], a["name"]): a["key"] for a in self.assets.values() if a["category"] == "ability"}
        self.items = {a["name"]: a["key"] for a in self.assets.values() if a["category"] == "item"}
        self.heroes = {a["name"]: a["key"] for a in self.assets.values() if a["category"] == "hero-card"}
        self.icons = {a["name"]: a["key"] for a in self.assets.values() if a["category"] == "hero-icon"}
        assert (len(self.heroes), len(self.abilities), len(self.items)) == (44, 176, 170)
        for a in self.assets.values():
            p = ROOT / a["path"]
            assert p.is_relative_to(ROOT / "docs/wiki/art/game") and p.is_file()
            assert hashlib.sha256(p.read_bytes()).hexdigest() == a["sha256"], a["path"]

    def image(self, key, alt, width):
        a = self.assets[key]
        self.used.add(key)
        return f'<img src="{BASE}{a["path"]}" alt="{html.escape(alt, quote=True)}" width="{width}">'

    def hero(self, name, width=240, icon=False):
        return self.image((self.icons if icon else self.heroes)[name], name, width)

    def header(self, text, image):
        lines = text.splitlines(keepends=True)
        idx = next(i for i,l in enumerate(lines) if l.startswith("# "))
        lines[idx] += "\n" + image + CREDIT + "\n"
        return "".join(lines)

    def home(self, text):
        old = re.compile(r"!\[Original illustration[^\n]+\]\(https://raw\.githubusercontent\.com/BigCatMellow/deadlock/main/docs/wiki/art/home-banner\.svg\)")
        text, n = old.subn(lambda _: self.image("promotional/library_hero","Official Deadlock character ensemble artwork",1000), text)
        assert n == 1
        for name in ("Wraith","Seven","Paradox","Ivy","Kelvin","Holliday"):
            pattern = r"(?m)^(\| \["+re.escape(name)+r"\]\([^)]+\))"
            text, n = re.subn(pattern, lambda m: "| "+self.hero(name,56,True)+" "+m[1][2:], text)
            assert n == 1
        text = text.replace("Artwork: original illustrations for this project. Deadlock belongs to Valve Corporation. This project is not affiliated with Valve.", "Artwork: official game images from Valve Corporation and original project illustrations. [Sources and credits](https://github.com/BigCatMellow/deadlock/tree/main/docs/wiki/art/game). This project is unofficial and noncommercial.")
        return text

    def profile(self, text):
        name = re.search(r"(?m)^# (.+) — Build and abilities$", text)[1]
        text = self.header(text, self.design.hero_panel(self, name))
        def ability(m):
            key = self.abilities[(name,m[2])]
            self.used.add(key)
            return "| "+self.design.ability(name,m[2])+" "+m[1]+m[2]+" |"
        text, n = re.subn(r"(?m)^\| ([1-4] — )([^|]+?) \|", ability, text)
        assert n == 4, name
        return text

    def directory(self, text):
        pattern = r"(?m)^- \[([^\]]+)\]\(([A-Za-z0-9-]+)\)$"
        matches = list(re.finditer(pattern,text))
        assert len(matches) == 44
        # Preserve the existing alphabetical roster and destination of each entry.
        cells = [f"[{self.hero(m[1],96)}]({m[2]}) <br> [{m[1]}]({m[2]})" for m in matches]
        rows = ["| Hero | Hero | Hero | Hero |","| --- | --- | --- | --- |"]
        rows += ["| "+" | ".join(cells[i:i+4])+" |" for i in range(0,44,4)]
        return text[:matches[0].start()]+"\n".join(rows)+CREDIT+text[matches[-1].end():]

    def hero_reference(self, text, names):
        def row(m):
            name=m[1]
            return "| "+self.hero(name,40,True)+f" [{name}]({names[name]}) |"
        text,n=re.subn(r"(?m)^\| ("+"|".join(re.escape(x) for x in self.heroes)+r") \|",row,text)
        assert n==44
        return text+CREDIT+"\n"

    def item_reference(self,text):
        missing=[]
        def row(m):
            name=m[1]
            if name not in self.items:
                missing.append(name)
                return m[0]
            self.used.add(self.items[name])
            return "| "+self.design.image("item:"+self.items[name],name,32)+" "+m[0][2:]
        text,n=re.subn(r"(?m)^\| \[([^\]]+)\]\(https://deadlock\.wiki/[^)]+\)",row,text)
        assert n==173 and set(missing)=={"Frostbite Charm","Mystic Conduit","Stalker"}
        return text+CREDIT+"\n"

    def project(self,pages,home):
        out=dict(pages)
        hero_names={}
        for key,text in pages.items():
            if re.search(r"(?m)^# .+ — Build and abilities$",text):
                name=re.search(r"(?m)^# (.+) — Build and abilities$",text)[1]
                hero_names[name]=key
                out[key]=self.profile(text)
        assert len(hero_names)==44
        out["Individual-hero-builds"]=self.directory(pages["Individual-hero-builds"])
        out["Complete-hero-reference"]=self.hero_reference(pages["Complete-hero-reference"],hero_names)
        out["Item-reference"]=self.item_reference(pages["Item-reference"])
        for page, key, alt in [
            ("Guide","promotional/hero_capsule","Official Deadlock promotional illustration"),
            ("Game-modes-and-objectives","environment/amber","Amber shrine in Deadlock"),
            ("Lane-movement-and-map-control","environment/street","Deadlock city street"),
            ("Movement-and-controls","environment/blue","Blue shrine in Deadlock"),
            ("Street-Brawl","environment/hideout","Deadlock hideout environment"),
        ]:
            out[page]=self.header(pages[page],self.image(key,alt,840))
        illustrated_home=self.home(home)
        out, illustrated_home = self.design.project(out, illustrated_home, self)
        print(f"Verified local image hashes; illustrated {sum(out[k]!=pages[k] for k in pages)} guide pages plus Home with {len(self.used)} distinct repository images.")
        assert len(self.used)>=440, len(self.used)
        return out,illustrated_home
