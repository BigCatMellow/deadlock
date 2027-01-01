"""Gun and hit sounds for aim-coach, from an installed Deadlock (read only).

python tests/aim_sounds/generate.py "<...>/Deadlock/game/citadel/pak01_dir.vpk" <dotnet.exe with a .NET 10 SDK>

heroes.vdata says which gun a hero has, abilities.vdata which sound that gun makes, the soundevents which files that is.
Three shots and one echo per gun. Bebop and Graves hold a beam, so they have a start, a loop and an end."""
import json, re, shutil, subprocess, sys, tempfile
from pathlib import Path

HERE, OUT = Path(__file__).parent, Path("aim-coach/assets/sound")
HITS = {"hit": "Damage.Send", "crit": "Damage.Send.Crit", "kill": "Damage.Send.Lethal", "orb": "Player.ClaimOrb"}
NECRO = "sounds/weapons/necro/necro_wpn_"
BEAMS = {
    "bebop": {k: f"sounds/weapons/bebop/bebop_primaryweapon_{k}.vsnd" for k in ("start", "loop", "end")},
    "necro": {"start": NECRO + "search_start_01.vsnd", "loop": NECRO + "searching_lp_01.vsnd", "end": NECRO + "search_expire_01.vsnd"},
}


def blocks(text):
    found, name = {}, None
    for line in text.splitlines():
        m = re.match(r'^\t"?([\w.]+)"? = *$', line)
        if m: name = m[1]; found[name] = []
        elif name: found[name].append(line.strip())
    return {k: "\n".join(v) for k, v in found.items()}


def files(events, name, key="vsnd_files"):
    body = events[name]
    m = re.search(rf'^{key} = ?\n?(\[.*?\]|".*?")', body, re.S | re.M)
    got = [f for f in re.findall(r'"(sounds/[^"]+)"', m[1]) if "null" not in f] if m else []
    base = re.search(r'^base = "([^"]+)"', body, re.M)
    return got or (files(events, base[1], key) if base and base[1] in events else [])


def main(vpk, dotnet):
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp); text = tmp / "text"; text.mkdir(); tool = tmp / "tool"; tool.mkdir()
        shutil.copy(HERE / "Program.cs", tool); shutil.copy("trainer/scripts/make-pictures/make-pictures.csproj", tool / "aim-sounds.csproj")
        subprocess.run([dotnet, "build", "-v", "q", "-o", tmp / "bin", tool], check=True)
        run = lambda *a: subprocess.run([dotnet, tmp / "bin" / "aim-sounds.dll", vpk, *a], check=True)
        run(text, "text")
        read = lambda n: blocks((text / n).read_text(encoding="utf-8"))
        heroes, guns, events = read("scripts~heroes.vdata_c.txt"), read("scripts~abilities.vdata_c.txt"), {}
        for f in text.glob("*vsndevts_c.txt"): events.update(blocks(f.read_text(encoding="utf-8")))
        todo, plan, source = [], {"guns": {}}, {}
        def take(name, path): todo.append(f"{path}|{name}"); source[name] = path; return name
        for kind, event in HITS.items(): plan[kind] = [take(f"{kind}-{i}", f) for i, f in enumerate(files(events, event)[:4], 1)]
        for hero in json.loads(Path("aim-coach/heroes.json").read_text(encoding="utf-8")):
            hid = hero["id"]
            if hid in BEAMS: plan["guns"][hid] = {k: take(f"{hid}-{k}", f) for k, f in BEAMS[hid].items()}; continue
            gun = re.search(r'ESlot_Weapon_Primary = "(\w+)"', heroes["hero_" + hid])[1]
            event = re.search(r'm_strShootSound = (?:soundevent:)?"(.+?)"', guns[gun])[1]
            shots, tail = files(events, event)[:3], files(events, event, "vsnd_files_tail")[:1]
            if not shots: sys.exit(f"no shot sound for {hid} ({event})")
            plan["guns"][hid] = {"fire": [take(f"{hid}-{i}", f) for i, f in enumerate(shots, 1)], "tail": [take(f"{hid}-tail", f) for f in tail]}
        if OUT.exists(): shutil.rmtree(OUT)
        OUT.mkdir(parents=True); (tmp / "list.txt").write_text("\n".join(todo)); run(OUT, "sounds", tmp / "list.txt")
        made = {f.stem: f.name for f in OUT.iterdir()}
        name = lambda v: [name(x) for x in v] if isinstance(v, list) else {k: name(x) for k, x in v.items()} if isinstance(v, dict) else made[v]
        out = {**name(plan), "source": {made[k]: v for k, v in source.items()}}
        (OUT / "sounds.json").write_text(json.dumps(out, indent=1) + "\n", encoding="utf-8", newline="\n")
        print(len(made), "sounds", sum(f.stat().st_size for f in OUT.iterdir()) // 1024, "KB", sorted({f.suffix for f in OUT.iterdir()}))


main(*sys.argv[1:3])
