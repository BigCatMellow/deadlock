"""Forecast traffic at a fixed position using match metadata, Python 3.10+."""
import argparse
import csv
import math
from pathlib import Path

from push_study import SEEDS, OTHER, read, track

CHECK = (156625821, 156570799, 155580372, 155517191, 155163785, 154569340,
         153579390, 153278831, 152409039, 152110889, 151885626, 151824976,
         151652821, 151515556, 151368541, 151125565, 151099413, 151053121,
         150921166, 150654016, 150548993)


def returns(player, t):
    for e in player["death_details"]:
        if e["game_time_s"] <= t < e["game_time_s"] + e["death_duration_s"]:
            return e["game_time_s"] + e["death_duration_s"] - t
    return 0


def measure(g, paths, slot, t, radius=3000, horizon=15):
    players = {p["player_slot"]: p for p in g["players"]}
    team = players[slot]["team"]
    sign = 1 if team == 0 else -1
    xy = paths[slot][t]
    if not xy:
        return None
    allies = [s for s, p in players.items() if p["team"] == team and s != slot]
    foes = [s for s, p in players.items() if p["team"] != team]

    def nearby(group, second, point):
        return sum(1 for s in group if paths[s][second] and
                   math.dist(paths[s][second], point) <= radius)

    def support(second):
        pos = paths[slot][second]
        return nearby(allies, second, pos) if pos else None

    timers = [returns(players[s], t) for s in foes]
    incoming = [nearby(foes, sec, xy) for sec in range(t+1, t+horizon+1)]
    first = next((i for i, n in enumerate(incoming, 1) if n), None)
    back = next((sec-t for sec in range(t+1, t+horizon+1)
                 if paths[slot][sec] and sign*(xy[1]-paths[slot][sec][1]) >= 1500), None)
    returning = [s for s in foes if 0 < returns(players[s], t) <= 10]
    arrivals = [sec-t for sec in range(t+1, t+horizon+1)
                if nearby(returning, sec, xy)]
    return dict(match=g["match_id"], team=team, slot=slot, second=t,
                depth=round(sign*xy[1]), allies=support(t), allies_10s_ago=support(t-10),
                enemies=nearby(foes, t, xy),
                allies_alive=1+sum(not returns(players[s], t) for s in allies),
                enemies_alive=timers.count(0),
                return_10=sum(0 < timer <= 10 for timer in timers),
                return_arrival_s=min(arrivals, default=None), first_s=first, peak=max(incoming), back_s=back,
                died=int(any(t < e["game_time_s"] <= t+horizon
                             for e in players[slot]["death_details"])))


def sample(g, radius=3000, depth=4000, linear=False, offset=0, horizon=15):
    paths = {p["player_slot"]: track(g, p, linear) for p in g["players"]}
    for t in range(900+offset, g["duration_s"]-horizon, 15):
        for team in (0, 1):
            sign = 1 if team == 0 else -1
            candidates = []
            for p in g["players"]:
                slot = p["player_slot"]
                if p["team"] == team and paths[slot][t]:
                    candidates.append((sign*paths[slot][t][1], slot))
            if candidates:
                distance, slot = max(candidates)
                if distance >= depth:
                    row = measure(g, paths, slot, t, radius, horizon)
                    if row["enemies"] == 0:
                        yield row

def summarize(rows):
    for flagged in (True, False):
        group = [r for r in rows if bool(r["return_10"]) == flagged]
        print("soon" if flagged else "none", len(group),
              sum(r["peak"] > 0 for r in group), sum(r["peak"] >= 2 for r in group),
              sum(r["return_arrival_s"] is not None for r in group),
              sum(r["back_s"] is not None for r in group), sum(r["died"] for r in group))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("folder", type=Path)
    ap.add_argument("--csv", type=Path)
    args = ap.parse_args()
    games = [read(args.folder, i) for i in SEEDS + OTHER + CHECK]
    roster = {p["account_id"] for g in games[:len(SEEDS)] for p in g["players"]}
    for g in games:
        ids = {p["account_id"] for p in g["players"]}
        overlap = len(ids & roster)
        extra = g["match_id"] in CHECK
        if (len(ids) != 12 or 0 in ids or (overlap != 6 if extra else overlap < 10)):
            raise ValueError(f"Unexpected roster in {g['match_id']}")
    original = [r for g in games if g["match_id"] not in CHECK for r in sample(g)]
    check = [r for g in games if g["match_id"] in CHECK for r in sample(g)]
    rows = original + check
    if args.csv:
        with args.csv.open("w", newline="", encoding="utf-8") as out:
            writer = csv.DictWriter(out, fieldnames=rows[0], lineterminator="\n")
            writer.writeheader()
            writer.writerows(rows)
    print("timer, windows, any opponent, 2+, returning opponent, moved back, died")
    for label, subset in [("original", original), ("additional", check), ("combined", rows),
                          ("6000+", [r for r in rows if r["depth"] >= 6000]),
                          ("below 6000", [r for r in rows if r["depth"] < 6000])]:
        print(label)
        summarize(subset)
    for spec in (dict(offset=7), dict(linear=True), dict(radius=2000),
                 dict(radius=4000), dict(horizon=10), dict(horizon=20)):
        print(spec)
        summarize([r for g in games for r in sample(g, **spec)])


if __name__ == "__main__":
    main()
