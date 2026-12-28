using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>
/// Go for something big, or leave it? You see the facts, and act: take it and get out to the green light, or walk away at once. The enemies
/// really come when the facts say so. Taking it and getting out alive is always good, also when it was a risk.
/// </summary>
internal abstract class RaidDrill(Drills arena) : SceneDrill(arena) {
	/// <summary>Come: seconds until they are there, 0 is never.</summary>
	protected sealed record Case(bool Go, int Soldiers, bool Friends, int Mine, int Left, float Come, string Facts, string Because);

	protected abstract Case[] Cases { get; }
	protected abstract CBaseEntity? Prize { get; }
	protected abstract string Taken { get; }
	/// <summary>Where you start, where you are safe, and where they come from.</summary>
	protected abstract (Vector3 Start, Vector3 Safe, Vector3 They) Places { get; }
	protected abstract float Power { get; }
	protected virtual float High => 90;
	protected virtual void Prepare() { }
	/// <summary>It really dies, and comes back for the next turn. The others keep their last bit of health.</summary>
	protected virtual bool Dies => false;
	/// <summary>Something to pick up after it fell: how much is left, and how much you have.</summary>
	protected virtual (int Left, int Mine) Loot => (0, 0);
	protected virtual void Loose(CCitadelPlayerPawn me) { }
	/// <summary>True if this enemy is busy taking what you should pick up.</summary>
	protected virtual bool Steals(Fighter f) => false;
	/// <summary>False if this hit was not on something you pick up.</summary>
	protected virtual bool HitLoot(TakeDamageEvent e, CCitadelPlayerPawn me) => false;
	protected virtual float Long => 55;

	private static readonly Vector3 Bench = new(-1468, 7000, 523);
	protected Case _c = new(false, 0, false, 100, 100, 0, "", "");
	private readonly List<Case> _plan = new();
	private readonly Beacon _light = new();
	protected readonly List<Fighter> _they = new(), _friends = new();
	protected bool _taken;
	private bool _came;
	private float _waitFor, _moreAt;
	protected float _takenAt;
	private readonly Dictionary<string, float> _hits = new(); // for the tests
	private (Vector3 Start, Vector3 Safe, Vector3 They) _at;

	protected override int Scenes => 6;
	protected override string Facts => _waitFor > 0 ? "It is on its way..." : _taken && Loot.Left > 0 ? $"Crystals are coming down. Hit them with a heavy punch, then get out.\nYou have {Loot.Mine}.{(_came ? " They want them too!" : "")}" : _taken ? "Now get out! Run to the green light." : $"{_c.Facts}\nLeave to the green light when you want.";
	protected override PlayHud.Cue? Cue => Judged ? null : _taken && Loot.Left > 0 && (Loot.Mine == 0 || !_came) ? new(PlayHud.Icons.Punch, "HEAVY PUNCH") : _taken ? new(PlayHud.Icons.Leave, "GET OUT") : _came && Hints ? new(PlayHud.Icons.Eye, "THEY ARE COMING") : null;
	public override bool Roams => true;
	public override (Vector3 At, float Yaw) Start { get { var p = _at.Start == default ? _at = Places : _at; return (p.Start, Spots.Yaw(p.Start, Prize?.Position ?? p.They)); } }
	public override IEnumerable<Puppet?> Puppets => _they.Concat(_friends).Select(f => f.Bot);

	public override void SetUp() {
		_at = Places;
		if (_they.Count == 0) foreach (var h in new[] { Heroes.Haze, Heroes.Wraith }) if (Fighter.Add(h, Enemy, Bench) is { } f) _they.Add(f);
		if (_friends.Count == 0 && Cases.Any(c => c.Friends)) foreach (var h in new[] { Heroes.Inferno, Heroes.Kelvin }) if (Fighter.Add(h, You, Bench) is { } f) _friends.Add(f);
	}

	public override void Begin() {
		Prepare();
		_plan.Clear();
		var good = Cases.Where(c => c.Go).ToArray(); var bad = Cases.Where(c => !c.Go).ToArray();
		bool mix = !(Drills.Testing && Dies); // the Mid Boss test needs a fixed order
		if (mix) { Random.Shared.Shuffle(good); Random.Shared.Shuffle(bad); }
		for (int i = 0; i < Scenes; i++) _plan.Add(i % 2 == 0 ? good[i / 2 % good.Length] : bad[i / 2 % bad.Length]);
		var mixed = _plan.ToArray(); if (mix) Random.Shared.Shuffle(mixed); _plan.Clear(); _plan.AddRange(mixed);
		base.Begin();
	}

	protected static void ClearSoldiers() { foreach (var e in Entities.All.Where(e => e.DesignerName == "npc_trooper").ToArray()) e.Remove(); }

	protected override void Ask(CCitadelPlayerPawn me) {
		_c = _plan[_done]; _taken = _came = false;
		ClearSoldiers();
		foreach (var f in _they.Concat(_friends)) f.Bench(Bench);
		_light.Hide();
		_waitFor = Prize == null ? Now + 15 : 0;
		if (_waitFor == 0) Set(me, Prize!);
	}

	private void Soldiers(int many, CBaseEntity prize) {
		var to = Vector3.Normalize((prize.Position - _at.Start) with { Z = 0 });
		for (int i = 0; i < many; i++) CNPC_Trooper.Create(Spots.Ground(_at.Start + to * 250 + new Vector3(i % 2 * 90 - 45, i / 2 * 90 - 45, 0)), You, angles: new Vector3(0, Spots.Yaw(_at.Start, prize.Position), 0));
	}

	private void Set(CCitadelPlayerPawn me, CBaseEntity prize) {
		_asked = Now;
		SetHealth(prize, _c.Left); _hits.Clear();
		Arena.PutBack(); SetHealth(me, _c.Mine);
		var to = Vector3.Normalize((prize.Position - _at.Start) with { Z = 0 });
		Soldiers(_c.Soldiers, prize); _moreAt = Now + 8;
		if (_c.Friends) for (int i = 0; i < _friends.Count; i++) _friends[i].Put(Spots.Ground(_at.Start + to * 120 + new Vector3(i * 140 - 70, 0, 0)));
		_light.Show(_at.Safe);
	}

	protected override void Play(CCitadelPlayerPawn me) {
		if (_waitFor > 0) {
			foreach (var f in _they.Concat(_friends)) f.Stand(me.EyePosition);
			if (Prize is { } back) { _waitFor = 0; Set(me, back); }
			else if (Now > _waitFor) { Drills.Log($"WARNING: nothing to take in {Id}"); Finished = true; }
			return;
		}
		var prize = Prize;
		// A tower takes hardly any damage without soldiers next to it, so a good moment keeps its wave.
		if (_c.Go && _c.Soldiers > 0 && !_taken && prize != null && Now > _moreAt) {
			_moreAt = Now + 2;
			if (Entities.All.Count(e => e.DesignerName == "npc_trooper" && e.TeamNum == You && e.Health > 0) < 4) { Soldiers(3, prize); _moreAt = Now + 6; }
		}
		if (prize == null && !_taken) { Finished = true; return; }
		if (_taken && Dies && prize != null) { if (Now > _takenAt + 4) Again(me, "it did not die"); else prize.Hurt(99999, me, me); return; } // its armour can leave it a last bit of health
		if (_taken) Loose(me);
		if (!_came && _c.Come > 0 && Since > _c.Come) {
			_came = true;
			foreach (var (f, i) in _they.Select((f, i) => (f, i))) f.Put(Spots.Ground(_at.They + new Vector3(i * 130 - 65, 0, 0)));
			if (Drills.Testing) Drills.Log($"TEST {Id} they come at {Since:F0} s");
		}
		foreach (var f in _they) if (_came && !f.Out && _taken && Steals(f)) { } else if (_came && !f.Out) f.Fight(me, 550, Miss, speed: 430); else f.Stand(me.EyePosition);
		foreach (var f in _friends) if (f.Out) f.Stand(me.EyePosition); else if (_taken && Loot.Left > 0) { if (_came && _they.FirstOrDefault(o => !o.Out) is { } foe) f.Fight(foe.Pawn, 550, 25); else f.Stand(me.EyePosition); } else if (_taken || prize == null) f.Run(_at.Safe, 380); else f.Fight(prize, 450, 20, High);
		if (Since > 2 && Flat(me.Position - _at.Safe) < 330) { Leave(); return; }
		if (Since > Long) Judge(false, "TOO LONG", _taken ? "You had it. After that, leave right away." : "Decide sooner: take it, or go.", "Decide faster. Take it or leave, but don't wait.");
	}

	private void Leave() {
		if (_taken && Dies && Loot.Mine == 0) Judge(false, "YOU LEFT THE CRYSTALS", "Without them, beating it gives your team almost nothing.", "Wait for the crystals, and hit one with a heavy punch.");
		else if (_taken) Judge(true, "GOT IT AND GOT OUT", _c.Go ? _c.Because : $"It worked, but it was a risk. {_c.Because}");
		else if (_c.Go) Judge(false, "YOU COULD TAKE IT", _c.Because, "Take it when your team is there and nobody is close.");
		else Judge(true, "GOOD, YOU LEFT", _c.Because);
	}

	protected override void Rest(CCitadelPlayerPawn me) { _light.Hide(); foreach (var f in _they.Concat(_friends)) f.Stand(me.EyePosition); }

	/// <summary>Somebody else is there to be shot at. A good moment keeps its soldiers.</summary>
	private bool Covered => _c.Friends ? _c.Go || _friends.Any(f => !f.Out) : _c.Soldiers >= 4 && (_c.Go || Entities.All.Any(e => e.DesignerName == "npc_trooper" && e.TeamNum == You && e.Health > 0));

	public override HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) {
		if (HitLoot(e, me)) return Judged ? HookResult.Stop : HookResult.Continue;
		if (Prize is { } prize && e.Entity.EntityIndex == prize.EntityIndex) {
			if (_taken && Dies) return HookResult.Continue;
			if (Judged || _taken || e.Info.Attacker?.TeamNum != You) return HookResult.Stop;
			if (e.Info.Attacker?.DesignerName == "player") e.Info.Damage *= Power * (Drills.Testing ? 3 : 1);
			if (!Fatal(e, prize)) return HookResult.Continue;
			_taken = true; _takenAt = Now; Good(Taken, 2); // it stays, for the next turn
			if (Drills.Testing) Drills.Log($"TEST {Id} taken at {Since:F0} s, health {me.Health}, hit by {string.Join(", ", _hits.Select(h => $"{h.Key} {h.Value:F0}"))}");
			return Dies ? HookResult.Continue : HookResult.Stop;
		}
		if (_they.Concat(_friends).FirstOrDefault(f => f.Is(e.Entity)) is { } hero) {
			if (Judged || hero.Out) return HookResult.Stop;
			if (!Fatal(e, hero.Pawn)) return HookResult.Continue;
			if (_they.Contains(hero)) Good("ENEMY DOWN");
			hero.Bench(Bench);
			return HookResult.Stop;
		}
		if (e.Entity.EntityIndex != me.EntityIndex) return e.Entity.DesignerName is Spots.Guardian or Spots.Walker ? HookResult.Stop : HookResult.Continue;
		if (Judged) return HookResult.Stop;
		if (_they.Any(f => f.Is(e.Info.Attacker))) e.Info.Damage *= Bite;
		else e.Info.Damage *= Covered ? 0.15f : 0.6f; // it looks at the others first, and in a real game you have more health by now
		if (Drills.Testing) { string by = e.Info.Attacker?.DesignerName ?? "?"; _hits[by] = _hits.GetValueOrDefault(by) + e.Info.Damage; }
		if (!Fatal(e, me)) return HookResult.Continue;
		if (_taken) Judge(false, "STAYED TOO LONG", $"You had it, but you didn't get out. {_c.Because}", Dies ? "Punch one crystal, and go. Leave the others when they come." : "The moment it falls, turn around and go.");
		else if (_c.Go) Judge(false, "THEY GOT YOU", "It was a good moment, but watch your health.", "Step back when you are low, even at a good moment.");
		else Judge(false, "TOO GREEDY", _c.Because, "Look at the facts first: your health, your team, and where they are.");
		return HookResult.Stop;
	}

	public override void CleanUp() {
		foreach (var f in _they.Concat(_friends)) f.Bot.Leave();
		_they.Clear(); _friends.Clear(); _light.Hide(); ClearSoldiers();
	}

	protected virtual void TestLoot(Puppet me) { }
	public override void TestPlay(Puppet me) {
		if (Judged || _waitFor > 0) return;
		if (_taken && Loot.Left > 0 && !TestWrong) { TestLoot(me); return; }
		bool go = _c.Go != TestWrong;
		if (_taken && !TestWrong || !go) { TestWalk(me, _at.Safe); return; }
		if (_taken || Prize is not { } prize) return;
		if (Flat(prize.Position - me.Pawn.Position) > 650) { TestWalk(me, prize.Position); return; }
		TestShoot(me, prize, High);
	}
}

/// <summary>Their Guardian is down. Do you go on to the Walker, or home?</summary>
internal sealed class StayDrill(Drills arena) : RaidDrill(arena) {
	private static readonly Vector3 GuardianAt = new(8128, 1856, 248), WalkerAt = new(6444, 4776, 398), Mine = new(7040, -1984, 256), Beyond = new(1280, 8048, 632);
	public override string Id => "stay";
	public override string Title => "ONE MORE BUILDING?";
	public override string Goal => "Their Guardian just fell. Read the facts at the top: take the Walker too, or run to the green light.";
	protected override string Taken => "WALKER DOWN";
	protected override float Power => 2.5f;
	protected override CBaseEntity? Prize => Spots.Standing(Spots.Walker, Enemy).FirstOrDefault(e => Vector3.Distance(e.Position, WalkerAt) < 900);
	protected override (Vector3, Vector3, Vector3) Places => (Way(WalkerAt, GuardianAt, 1150), Way(GuardianAt, Mine, 500), Way(WalkerAt, Beyond, 1500));
	protected override Case[] Cases => [
		new(true, 6, false, 100, 25, 0, "Six soldiers with you. The Walker is nearly down.\nTwo enemies are dead, the rest are far away.", "Soldiers with you and nobody near: take it."),
		new(true, 6, false, 80, 25, 32, "Six soldiers with you. The Walker is nearly down.\nTwo enemies come back in half a minute.", "You had half a minute, and that was enough."),
		new(true, 4, false, 90, 15, 24, "Four soldiers with you. The Walker has a little health left.\nTheir team is in the other lane.", "It was nearly down and they were far away."),
		new(false, 0, false, 100, 25, 9, "Your soldiers are gone. The Walker is nearly down.\nNobody knows where two enemies are.", "Without soldiers the Walker shoots you, and two of them were missing."),
		new(false, 6, false, 35, 85, 10, "Six soldiers with you. The Walker is nearly full.\nYou are low, and two enemies are on their way.", "You were low, and it takes too long. Heal first."),
		new(false, 2, false, 70, 70, 7, "Two soldiers with you. The Walker has most of its health.\nTwo enemies just came back to life.", "They were already back, and the Walker takes too long.")];

	protected override void Prepare() {
		if (Prize == null) Server.ExecuteCommand("citadel_respawn_boss_t2");
		// It dies the normal way. One that is taken away can't be brought back.
		if (Arena.Me is { } me && Spots.Standing(Spots.Guardian, Enemy).FirstOrDefault(e => Vector3.Distance(e.Position, GuardianAt) < 900) is { } guardian) guardian.Hurt(99999, me, me);
	}
	public override void CleanUp() {
		base.CleanUp();
		Server.ExecuteCommand("citadel_respawn_boss_t1"); Server.ExecuteCommand("citadel_respawn_boss_t2");
		if (Prize is { } walker) walker.Health = walker.GetMaxHealth();
	}
}

/// <summary>The Mid Boss in its pit. Start it, or not now?</summary>
internal sealed class BossDrill(Drills arena) : RaidDrill(arena) {
	private static readonly Vector3 Pit = new(0, 0, -823), Mine = new(0, -1792, 376), Theirs = new(0, 1792, 376);
	public override string Id => "boss";
	public override string Title => "MID BOSS: NOW?";
	public override string Goal => "Read the facts at the top. Beat the Mid Boss, punch the crystals before they do, and get out. Or leave it and run to the green light.";
	protected override string Taken => "MID BOSS DOWN";
	protected override float Power => 3;
	protected override float High => 120;
	protected override CBaseEntity? Prize => Entities.All.FirstOrDefault(e => e.DesignerName == "npc_super_neutral" && e.Health > 0);
	protected override (Vector3, Vector3, Vector3) Places => (Way(Pit, Mine, 900), Way(Pit, Mine, 2900), Way(Pit, Theirs, 2300));
	protected override Case[] Cases => [
		new(true, 0, true, 100, 45, 0, "Two friends are with you.\nFour enemies are dead.", "They were dead and your friends were there: the best moment there is."),
		new(true, 0, true, 90, 30, 24, "Two friends are with you.\nTheir whole team is pushing the left lane.", "They were far away, so you could be there first."),
		new(true, 0, true, 80, 22, 20, "Two friends are with you. The Mid Boss is already hurt.\nTwo enemies come back in 20 seconds.", "They were dead and it was nearly down."),
		new(false, 0, false, 100, 90, 12, "You are alone.\nTwo enemies are missing.", "Alone it takes far too long, and they were near."),
		new(false, 0, true, 40, 30, 7, "Two friends are with you, but you are low.\nThe Mid Boss is already hurt. Nobody on their team is dead.", "You were low and all of them were alive."),
		new(false, 0, false, 80, 70, 8, "Your friends are dead.\nTwo enemies were seen in the middle lane.", "No friends, and they were right next to it.")];

	// Three crystals float down after it dies. A heavy punch takes one, for the whole team. A light punch does nothing.
	private const string Crystal = "citadel_item_pickup_rejuv", Trail = "rejuv_tracking_projectile";
	private static readonly SchemaAccessor<bool> Picked = new("CCitadelItemPickupRejuv"u8, "m_bPickedUp"u8);
	private static readonly SchemaAccessor<float> Bonus = new("CCitadelGameRules"u8, "m_tSapphireRejuvExpireTime"u8), Bonus2 = new("CCitadelGameRules"u8, "m_tAmberRejuvExpireTime"u8);
	private static readonly SchemaAccessor<int> Count = new("CCitadelGameRules"u8, "m_iSapphireRejuvCount"u8), Count2 = new("CCitadelGameRules"u8, "m_iAmberRejuvCount"u8);
	private int _left, _mine, _seen, _fell;
	private readonly Dictionary<int, bool> _hitByMe = new(), _gone = new(); // crystal: was it you?
	private float _thiefAt, _firstAt;
	private float _light1;
	protected override bool Dies => true;
	protected override bool TestWrong => _done == 3;
	protected override float Long => 75;
	protected override (int, int) Loot => (_left, _mine);
	private static CBaseEntity[] Crystals => [.. Entities.All.Where(e => e.DesignerName == Crystal)];
	private static void Clear() { foreach (var e in Entities.All.Where(e => e.DesignerName is Crystal or Trail).ToArray()) e.Remove(); }

	protected override void Prepare() { _fell = 0; if (!Practice.Set("citadel_midboss_spawn_interval_override", "600")) Drills.Log("WARNING: could not hold the Mid Boss back"); }
	protected override void Ask(CCitadelPlayerPawn me) { Clear(); _left = _mine = _seen = 0; _hitByMe.Clear(); _gone.Clear(); _thiefAt = _firstAt = 0; _light1 = 0; NoBonus(); if (Prize == null) Return(); base.Ask(me); }
	/// <summary>What the crystals gave the team is taken back, so it doesn't change the other practices.</summary>
	private static void NoBonus() {
		if (!GameRules.IsValid) return;
		var rules = GameRules.Pointer;
		if (Drills.Testing) Drills.Log($"TEST boss bonus {Count.Get(rules)} {Count2.Get(rules)} until {Bonus.Get(rules):F0} {Bonus2.Get(rules):F0} at {GlobalVars.CurTime:F0}");
		Count.Set(rules, 0); Count2.Set(rules, 0); Bonus.Set(rules, 0); Bonus2.Set(rules, 0);
	}
	/// <summary>The next one comes now.</summary>
	private void Return() {
		Server.ExecuteCommand("citadel_spawn_all_neutrals"); // it counts as a camp. The other camps are not needed here
		foreach (int ms in new[] { 60, 400 }) Drills.Later(ms, () => { if (Arena.Playing is FarmDrill or BackDrill) return; foreach (var e in Entities.All.Where(e => e.DesignerName is "npc_trooper_neutral" or "npc_neutral_sinners_sacrifice").ToArray()) e.Remove(); });
	}

	protected override void Loose(CCitadelPlayerPawn me) {
		var all = Crystals;
		if (_seen == 0 && _left == 0) _fell++;
		_seen = Math.Max(_seen, all.Length);
		if (_seen == 0) { _left = 3; if (Now > _takenAt + 12) Again(me, "no crystals came"); return; } // they come a moment after it dies
		if (_firstAt == 0) _firstAt = Now;
		_left = all.Count(c => !Picked.Get(c.Handle));
		foreach (var c in all) if (Picked.Get(c.Handle) && _gone.TryAdd((int)c.EntityIndex, _hitByMe.GetValueOrDefault((int)c.EntityIndex)) && !_gone[(int)c.EntityIndex]) {
			Bad("CRYSTAL STOLEN", PlayHud.Icons.Crystal);
			if (Drills.Testing) Drills.Log($"TEST boss crystal stolen at {Since:F0} s, {_left} left");
		}
		int mine = _gone.Values.Count(m => m);
		if (_left == 0 && mine == 0 && _gone.Count >= _seen && Now > _firstAt + 1.5f) { Judge(false, "THEY TOOK ALL OF THEM", "You beat it, and they got the reward.", "Stand by a crystal and punch it the moment it lands."); return; }
		if (mine > _mine) { _mine = mine; Good(_mine == _seen ? "ALL OF THEM" : $"CRYSTAL {_mine} OF {_seen}", 1.5f); if (Drills.Testing) Drills.Log($"TEST boss crystal {_mine} of {_seen} at {Since:F0} s"); }
		else if (_light1 > 0 && Now > _light1) { Bad("TOO LIGHT", PlayHud.Icons.Punch); _light1 = 0; }
		if (mine == _mine && _left == 0) _light1 = 0;
	}
	protected override bool HitLoot(TakeDamageEvent e, CCitadelPlayerPawn me) {
		if (e.Entity.DesignerName != Crystal) return false;
		if (e.Info.CitadelDamageType == ECitadelDamageType.Melee && !Picked.Get(e.Entity.Handle)) _hitByMe[(int)e.Entity.EntityIndex] = e.Info.Attacker?.EntityIndex == me.EntityIndex;
		if (e.Info.Attacker?.EntityIndex == me.EntityIndex && e.Info.CitadelDamageType == ECitadelDamageType.Melee && !Picked.Get(e.Entity.Handle)) _light1 = Now + 0.4f;
		return true;
	}
	/// <summary>One of them goes for the nearest crystal and really punches it. Beat them to it, or stop them. The other one fights you.</summary>
	protected override bool Steals(Fighter f) {
		if (_they.FirstOrDefault(o => !o.Out) != f || Crystals.Where(c => !Picked.Get(c.Handle)).MinBy(c => Flat(c.Position - f.Pawn.Position)) is not { } c) return false;
		if (Flat(c.Position - f.Pawn.Position) > 70) { _thiefAt = 0; f.Run(Spots.Ground(c.Position), 430); return true; }
		f.Stand(c.Position + new Vector3(0, 0, 10));
		if (c.Position.Z > -780) return true; // still coming down
		if (_thiefAt == 0) _thiefAt = Now + Level switch { OrbDoors.Skill.Easy => 1.5f, OrbDoors.Skill.Medium => 0.8f, _ => 0.2f };
		if (Now > _thiefAt && (Now - _thiefAt) % 2.5f < 1) f.Bot.Hold = InputButton.Weapon1;
		return true;
	}

	public override void CleanUp() { base.CleanUp(); Clear(); NoBonus(); if (Prize is { } boss) boss.Health = boss.GetMaxHealth(); else Return(); }

	protected override void TestLoot(Puppet me) {
		if (_fell == 2) { TestWalk(me, Places.Item2); return; } // forgets them once
		if (_c.Come > 0 && _gone.Count == 0) return; // slow, so one gets stolen
		if (Crystals.Where(c => !Picked.Get(c.Handle)).MinBy(c => Flat(c.Position - me.Pawn.Position)) is not { } c) return;
		if (Flat(c.Position - me.Pawn.Position) > 60) TestWalk(me, Spots.Ground(c.Position));
		else if (c.Position.Z < -780) { me.LookAt = c.Position + new Vector3(0, 0, 10); if (Since % 2.5f < (_mine == 0 && Since % 5 < 2.5f ? 0.12f : 1)) me.Hold = InputButton.Weapon1; }
	}
}
