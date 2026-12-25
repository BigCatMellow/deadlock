"""Audit deep pushes using local Deadlock API match metadata. Python 3.10+."""
import argparse
import bisect
import csv
import itertools
import json
import math
from pathlib import Path

SEEDS = (154603240, 153203710, 152473142, 152452425)
OTHER = (155639809, 155100159, 155075015, 154246362, 154009325, 153982009,
         153227739, 151183155, 151164476, 150607878, 150576790, 150352565,
         150074578, 150051749)


def read(folder, number):
    path = folder / f"pro{number}.json"
    if not path.exists():
        path = folder / f"{number}.json"
    g = json.loads(path.read_bytes())["match_info"]
    if (int(g["match_id"]) != number or g["match_mode"] != 2 or g["game_mode"] != 1
            or g["bot_difficulty"] or len(g["players"]) != 12 or g["duration_s"] < 1200
            or g["match_paths"]["interval_s"] != 1):
        raise ValueError(f"Unexpected input for {number}")
    return g


def track(g, player, linear=False):
    """Return approximate XY by game second. Use death intervals as clock anchors."""
    paths = g["match_paths"]
    raw = next(p for p in paths["paths"] if p["player_slot"] == player["player_slot"])
    hp = raw["health"]
    end = g["duration_s"]
    runs = []
    for zero, samples in itertools.groupby(range(len(hp)), lambda j: hp[j] == 0):
        if zero:
            indices = list(samples)
            if len(indices) >= 3:
                runs.append((indices[0], len(indices)))
    anchors = [(0, 0)]
    dead = set()
    for event in sorted(player["death_details"], key=lambda e: e["game_time_s"]):
        start = event["game_time_s"]
        length = min(end - start, event["death_duration_s"])
        dead.update(range(start, start + length))
        if linear or not 0 < start < end:
            continue
        last_time, last_sample = anchors[-1]
        target = start + last_sample - last_time
        candidates = [(r, n) for r, n in runs if r > last_sample and abs(n - length) <= 3
                      and abs(r - start) <= abs(len(hp) - end) + 6]
        if candidates and start > last_time:
            r, n = min(candidates, key=lambda x: abs(x[0] - target) + 3 * abs(x[1] - length))
            anchors.append((start, r))
            if start + length < end and r + n < len(hp):
                anchors.append((start + length, r + n))
    anchors.append((end, len(hp) - 1))

    def coord(axis, j):
        low, high = raw[axis + "_min"], raw[axis + "_max"]
        return low + raw[axis + "_pos"][j] / paths[axis + "_resolution"] * (high - low)

    result = []
    for t in range(end):
        i = bisect.bisect_right(anchors, (t, math.inf))
        (a, b), (c, d) = anchors[i-1:i+1]
        j = round(b + (d-b) * (t-a) / (c-a))
        result.append(None if t in dead or not hp[j] else (coord("x", j), coord("y", j)))
    return result


def entries(g, depth=6000, radius=3000, linear=False):
    players = g["players"]
    tracks = [track(g, p, linear) for p in players]
    end = g["duration_s"]
    for p, path in zip(players, tracks):
        team = p["team"]
        sign = 1 if team == 0 else -1
        for t in range(900, end):
            xy = path[t]
            prev = path[t-1]
            if (not xy or not prev
                    or not prev[1] * sign < depth <= xy[1] * sign):
                continue
            counts = [0, 0]
            for other, q in zip(players, tracks):
                if other is not p and q[t] and math.dist(xy, q[t]) <= radius:
                    counts[int(other["team"] != team)] += 1
            yield outcome(g, p, path, t, *counts)
            break


def outcome(g, p, path, t, allies, enemies):
    team = p["team"]
    sign = 1 if team == 0 else -1
    end = g["duration_s"]
    xy = path[t]
    died = min((e["game_time_s"] - t for e in p["death_details"]
                if t < e["game_time_s"] <= t + 45), default=None)
    objectives = [o for o in g["objectives"]
                  if t < (o["destroyed_time_s"] or 0) <= t + 45]
    if died is not None and died <= 15:
        action = "early_death"
    elif t + 15 >= end:
        action = "ended"
    elif not path[t+15]:
        action = "unknown"
    elif (xy[1] - path[t+15][1]) * sign >= 1500:
        action = "back"
    else:
        action = "other"
    return dict(match=g["match_id"], team=team, slot=p["player_slot"],
               second=t, allies=allies, enemies=enemies, at15=action,
               death_s=died if died is not None else "",
               took=int(any(o["team"] != team for o in objectives)),
               lost=int(any(o["team"] == team for o in objectives)),
               seconds_observed=min(45, end-t), won=int(g["winning_team"] == team))


def contacts(g, radius=3000, depth=6000, linear=False, repeat=False):
    players = g["players"]
    tracks = [track(g, p, linear) for p in players]
    end = g["duration_s"]
    for p, path in zip(players, tracks):
        sign = 1 if p["team"] == 0 else -1
        last = -100
        for t in range(900, end):
            xy = path[t]
            if not xy or xy[1] * sign < depth or t - last < 60:
                continue
            allies, enemies = 0, 0
            for other, q in zip(players, tracks):
                if other is not p and q[t] and math.dist(xy, q[t]) <= radius:
                    if other["team"] == p["team"]:
                        allies += 1
                    else:
                        enemies += 1
            if not enemies or allies:
                continue
            last = t
            yield outcome(g, p, path, t, allies, enemies)
            if not repeat:
                break


def summarize(rows):
    for group in (0, 1, 2):
        part = [r for r in rows if min(2, r["allies"]) == group]
        print(group, len(part), sum(r["death_s"] != "" for r in part),
              sum(r["took"] for r in part), sum(r["lost"] for r in part))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("folder", type=Path)
    ap.add_argument("--csv", type=Path)
    args = ap.parse_args()
    games = [read(args.folder, i) for i in SEEDS + OTHER]
    roster = {p["account_id"] for g in games[:4] for p in g["players"]}
    for g in games:
        ids = {p["account_id"] for p in g["players"]}
        if len(ids) != 12 or len(ids & roster) < 10 or 0 in ids:
            raise ValueError("Roster mismatch")
    rows = [r for g in games for r in entries(g)]
    isolated = [r for g in games for r in contacts(g)]
    if args.csv:
        for path, data in [(args.csv, rows), (args.csv.with_name("contacts.csv"), isolated)]:
            with path.open("w", newline="", encoding="utf-8") as out:
                writer = csv.DictWriter(out, fieldnames=rows[0], lineterminator="\n")
                writer.writeheader()
                writer.writerows(data)
    print("allies (2 means 2+), entries, deaths, took, lost")
    for label, subset in [
            ("All", rows), ("Without seeds", [r for r in rows if r["match"] in OTHER]),
            ("45 seconds observed", [r for r in rows if r["seconds_observed"] == 45]),
            ("Winners", [r for r in rows if r["won"]]),
            ("Losers", [r for r in rows if not r["won"]])]:
        print(label)
        summarize(subset)
    for spec in ({}, dict(radius=2000), dict(radius=4000), dict(depth=5500),
                 dict(depth=6500), dict(linear=True)):
        print(spec)
        summarize([r for g in games for r in entries(g, **spec)])
        events = [r for g in games for r in contacts(g, **spec)]
        for many in (False, True):
            group = [r for r in events if (r["enemies"] >= 2) == many]
            print("isolated, defenders", "2+" if many else "1",
                  len(group), sum(r["death_s"] != "" for r in group),
                  sum(r["took"] for r in group))


if __name__ == "__main__":
    main()
