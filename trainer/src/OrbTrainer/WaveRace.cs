using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>
/// The fight in front of an enemy Guardian, without the waiting: a new wave for both sides every few seconds, for as long as you like.
/// The soldiers are the game's own and really fight, so they get in each other's way and behind things: you have to find a place to
/// see them from and read who is about to drop. A rival wants the same orbs. Another lane every time, so no one place is learned.
/// </summary>
internal class WaveRace(Drills arena) : Drill(arena) {
	private const float Range = 2000, Zone = 2600, SaveEvery = 10, Stay = 8, Moved = 250;
	// What Save a bullet does differently.
	protected virtual int Each => 4;
	/// <summary>With more than this on a side, no new ones come.</summary>
	protected virtual int Most => 9;
	/// <summary>How healthy the soldiers arrive, 0 to 1. Not all the same means they don't all drop at once.</summary>
	protected virtual float Fresh(int team, int number) => 1;
	protected virtual bool NewLanes => true;
	protected virtual bool ShowsLight => true;
	/// <summary>False if the card says how your place is, instead of the bar.</summary>
	/// <summary>Reaction, how often it shoots its own orbs and yours, how busy with soldiers, and how often it aims at you.</summary>
	protected virtual (float Slow, float Secures, float Denies, float Busy, float AtYou) Plays => Rival switch {
		OrbDoors.Skill.Easy => (0.42f, 0.5f, 0.2f, 0.45f, 0.12f), OrbDoors.Skill.Medium => (0.28f, 0.7f, 0.45f, 0.65f, 0.22f), _ => (0.14f, 0.9f, 0.75f, 0.9f, 0.32f) };
	protected virtual void Ended(OrbResult orb, bool mine, bool lost, bool clear, string because) { if (lost) Bad(_missWord, PlayHud.Why(_missWord)); }
	private string _missWord = "";
	private static readonly (string Name, Vector3 MyGuardian, Vector3 Guardian, Vector3 Beyond)[] Lanes = [
		("left", new(-8192, -1856, 248), new(-7040, 1984, 248), new(-5416, 5024, 446)),
		("right", new(7040, -1984, 256), new(8128, 1856, 248), new(6444, 4776, 398)),
		("middle", new(0, -1792, 376), new(0, 1792, 376), new(1288, 3472, 391))];
	private int _lane = int.TryParse(Environment.GetEnvironmentVariable("ORB_WAVE_LANE"), out int l) ? l : 0;
	private bool _played;
	private Vector3 MyGuardian => Lanes[_lane].MyGuardian;
	private Vector3 Guardian => Lanes[_lane].Guardian;
	private Vector3 Beyond => Lanes[_lane].Beyond;

	public OrbDoors.Skill Rival = OrbDoors.FromWindow is OrbDoors.Skill.Off ? OrbDoors.Skill.Easy : OrbDoors.FromWindow;

	protected readonly OrbWatch _orbs = new();
	protected readonly Standing _standing = new();
	protected readonly OrbCoach _coach = new();
	private readonly Queue<bool> _lately = new();
	/// <summary>Seconds between waves: 12 at first, down to 7 when you get most of the orbs.</summary>
	protected virtual float Every => _lately.Count < 10 ? 11 : 12 - 5 * Math.Clamp((_lately.Count(b => b) / (float)_lately.Count - 0.15f) / 0.5f, 0, 1);
	private static readonly string Where_ = Environment.GetEnvironmentVariable("ORB_WAVE_SPOT") ?? ""; // for the tests: far, close, hide, move, again, or how far from the Guardian
	private readonly HashSet<int> _denies = new();
	private readonly Dictionary<int, (float Opens, float At)> _rivalAt = new();
	private readonly Walker _walker = new();
	protected Puppet? _enemy;
	private int _wave, _downs, _beat;
	protected int _shot, _popped, _lost, _denied, _missed;
	private float _next, _saveAt, _moveAt, _backAt, _lookAt, _stillSince, _sayUntil, _hurtByRival, _aimedAtMe;
	private Vector3 _anchor, _fight;
	private bool _warned;
	private bool _on;
	private Vector3 _goal, _post, _start, _friends, _foes, _stand;

	public override string Id => "wave";
	public override string Title => "SHOOT THE ORBS";
	public override string Keys => "Find a place where you can see both sides. Green orbs are yours, orange ones you deny.";
	public override string Why => _standing.All < 5 ? "Watch for soldiers that are nearly dead: that is where the next orb comes up. /again goes to another lane."
		: $"Where you stand: {Percent(_standing.Clear, _standing.All)} of orbs were a clear shot.\nYour aim: you hit {Percent(_shot + _denied, _standing.Clear)} of those.{(_coach.Mostly is { Length: > 0 } m ? $"\nMost misses: {m}." : "")}";
	protected int Mine => _shot + _popped + _lost;
	protected int Theirs => _denied + _missed;
	public override string Live => $"{_shot + _denied} orbs";
	/// <summary>The orbs you shot, of both colours, out of all there were near you.</summary>
	public override float Score => Mine + Theirs == 0 ? 0 : 100f * (_shot + _denied) / (Mine + Theirs);
	public override string Words => $"Shot {_shot} of {Mine} green, denied {_denied} of {Theirs} orange, lost {_lost}, clear shot at {_standing.Clear} of {_standing.All}";
	public override bool Roams => true;
	public override (Vector3 At, float Yaw) Start { get { Plan(); return (_start, Spots.Yaw(_start, Guardian)); } }
	public override string Heading => $"ENDLESS WAVES: {Lanes[_lane].Name.ToUpperInvariant()} LANE";
	protected override string CardTitle => "ENDLESS WAVES";
	/// <summary>If this is a good place. It goes away when you are used to it, danger always shows.</summary>
	protected override (string, PlayHud.Tick) Line { get {
		var (words, good, danger) = ShowsLight ? _standing.Spot : ("", true, false);
		return (words.Replace("DANGER: ", "").Replace("TOO CLOSE TO THE GUARDIAN", "TOO CLOSE TO GUARDIAN").Replace("YOU CAN'T", "CAN'T"), words == "" ? PlayHud.Tick.None : good ? PlayHud.Tick.Done : danger ? PlayHud.Tick.Wrong : PlayHud.Tick.Open);
	} }
	protected override PlayHud.Cue? Cue => ShowsLight && _standing.Spot.Danger ? new(PlayHud.Icons.Leave, "BACK OFF") : null;
	protected override (string, string, string)[] Numbers => [("SHOT", $"{_shot}", BeatBar.Green), ("DENIED", $"{_denied}", BeatBar.Cream), ("LOST", $"{_lost}", BeatBar.Orange)];
	public override IEnumerable<Puppet?> Puppets => [_enemy];

	/// <summary>Everything is measured along the lane, from the Guardian.</summary>
	private void Plan() {
		if (_start != default) return;
		Vector3 Back(Vector3 to, float far) => Spots.Ground(Nav.FindPath(Spots.Ground(Guardian), Spots.Ground(to), allowPartial: true) is { } p ? Spots.Along(p, far) : Vector3.Lerp(Guardian, to, 0.4f));
		_friends = Back(MyGuardian, 2300); _start = Back(MyGuardian, 1900); _post = Back(MyGuardian, 1250); _stand = Back(MyGuardian, 330); _foes = Back(Beyond, 900); _fight = Back(MyGuardian, 750);
		if (Drills.Testing) { _post = TestSpot(_post); if (Where_ != "" && Where_ != "move") _start = _post; }
		if (Drills.Testing) Drills.Log($"TEST plan {Lanes[_lane].Name} friends {_friends:F0} start {_start:F0} rival {_stand:F0} foes {_foes:F0}");
	}

	private void NextLane() { if (!_played || !NewLanes) return; _played = false; _lane = (_lane + 1) % Lanes.Length; _start = default; Plan(); }

	public override void SetUp() {
		NextLane();
		Plan();
		_enemy ??= Puppet.Add(Heroes.Haze, Enemy, _stand);
	}

	public override void Begin() {
		base.Begin();
		Save(); Progress.NewSession();
		if (_played) { NextLane(); Arena.PutBack(); }
		_played = true;
		Clear();
		_enemy?.Place(_stand); _enemy?.Pawn.Heal(9999);
		_wave = _shot = _popped = _lost = _denied = _missed = _downs = _beat = 0;
		_orbs.CatchUp(); _denies.Clear(); _rivalAt.Clear(); _standing.Restart(); _coach.Restart(); // not _lately: it stays at your speed
		_stillSince = Now; _anchor = default; _sayUntil = _hurtByRival = _aimedAtMe = 0; _warned = false;
		_next = Now; _saveAt = Now + SaveEvery; _backAt = _moveAt = _lookAt = 0; _goal = _stand; _on = true;
		Feedback = $"The {Lanes[_lane].Name} lane. Here they come!";
	}

	protected static IEnumerable<CBaseEntity> Soldiers(int team) => Entities.All.Where(e => e.DesignerName == "npc_trooper" && e.TeamNum == team && e.Health > 0 && e.As<CNPC_Trooper>() is { IsDormant: false });
	protected static void Clear() { foreach (var e in Entities.All.Where(e => e.DesignerName == "npc_trooper").ToArray()) e.Remove(); }

	private void Launch() {
		_wave++; _next = Now + (_wave < 3 ? 4 : Every); // a quick start
		foreach (int team in new[] { You, Enemy }) {
			if (Soldiers(team).Count() > Most) continue; // enough there already
			var at = team == You ? _friends : _foes;
			float yaw = Spots.Yaw(at, Guardian);
			for (int i = 0; i < Each; i++)
				if (CNPC_Trooper.Create(Spots.Ground(at + new Vector3(i % 2 * 90 - 45, i / 2 * 90 - 45, 0)), team, angles: new Vector3(0, yaw, 0)) is not { } made) Drills.Log("WARNING: could not make a trooper");
				else if (Fresh(team, i) is < 1 and var part) made.Health = Math.Max(1, (int)(made.GetMaxHealth() * part));
		}
	}

	public override void Tick(CCitadelPlayerPawn me) {
		_coach.Watch(me, _orbs.InTheAir());
		_standing.Watch(me, _orbs.InTheAir(), () => Soldiers(You).Concat(Soldiers(Enemy)));
		foreach (var orb in _orbs.Tick()) Count(orb, me);
		if (ShowsLight) _standing.Shine(me, Guardian, _fight, Soldiers(You).ToArray(), Soldiers(Enemy).ToArray());
		if (Flat(me.Position - _anchor) > Moved) { _anchor = me.Position; _stillSince = Now; _warned = false; }
		if (!_warned && Plays.AtYou > 0 && Now - _stillSince > Stay) { _warned = true; Say("You stood still too long. The rival is after you!", true); Tell(PlayHud.Icons.Run, "MOVE", 2); }
		if (Now >= _next) Launch();
		if (Now >= _saveAt) { _saveAt = Now + SaveEvery; Save(); }
		if (Drills.Testing && Now >= _lookAt) {
			_lookAt = Now + 5;
			string At(int team) => Soldiers(team).ToArray() is { Length: > 0 } s ? $"{s.Length} front {s.Min(e => Flat(e.Position - Guardian)):F0}" : "0";
			Drills.Log($"TEST waves {_wave} mine {At(You)} theirs {At(Enemy)} meet {(Soldiers(Enemy).Any() ? Soldiers(Enemy).Max(e => Flat(e.Position - Beyond)) : 0):F0} me {Flat(me.Position - Guardian):F0} hp {me.Health} rival {(_enemy is { } r ? Flat(r.Pawn.Position - Guardian) : -1):F0} | {Words} | downs {_downs} beat {_beat} | light {_standing.Light} | rival hurt me {_hurtByRival:F0} aimed {_aimedAtMe:F1} s");
		}
		DriveRival(me);
		if (Where_ == "again" && _wave == 4) { Drills.Log($"TEST again after the {Lanes[_lane].Name} lane, me {Flat(me.Position - Guardian):F0}, {Words}"); Arena.Ready(); } // what /again does
	}

	private void Count(OrbResult orb, CCitadelPlayerPawn me) {
		bool mine = orb.By == me.EntityIndex;
		if (Drills.Testing) Drills.Log($"TEST orb team {orb.Team} {orb.End} {(mine ? "me" : orb.By < 0 ? "nobody" : "rival")}");
		if (!mine && Vector3.Distance(me.Position, orb.At) > Zone) { _standing.Skip(orb.Entity); _coach.Drop(orb.Entity); return; } // another fight
		var why = _standing.Ended(orb.Entity, mine);
		if (Drills.Testing && !mine) Drills.Log($"TEST why {why}");
		bool lost = !mine && !(orb.Team == You && orb.End != OrbEnd.Denied); // a green one that pops still pays you
		if (mine || lost) { _lately.Enqueue(mine); if (_lately.Count > 20) _lately.Dequeue(); }
		string because = lost && why == OrbTrainer.Why.Slow ? _coach.Missed(orb.Entity) : Standing.Say(why);
		_coach.Drop(orb.Entity);
		_missWord = why == OrbTrainer.Why.Slow ? _coach.Word : Standing.Short(why);
		Ended(orb, mine, lost, why is OrbTrainer.Why.Slow or OrbTrainer.Why.Behind, because); // yours: the number jumps, and the game shows a deny itself
		if (orb.Team == You) {
			if (mine) { _shot++; Say($"Yours! {orb.Speed:F2} s"); }
			else if (orb.End == OrbEnd.Denied) { _lost++; Say($"The rival denied you. {because}", true); }
			else _popped++; // it still paid you
		}
		else if (mine) { _denied++; Say($"Denied! {orb.Speed:F2} s"); }
		else { _missed++; Say($"Missed an orange one. {because}", true); }
	}

	/// <summary>The reason for a miss stays long enough to read.</summary>
	private void Say(string words, bool important = false) {
		if (!important && Now < _sayUntil) return;
		Feedback = words; _sayUntil = important ? Now + 1.8f : 0;
	}

	protected virtual void Save() { if (_on && Mine + Theirs >= 10) Progress.Session("wave", Score, Words); }

	// ─── the rival ─────────────────────────────────────────────────────────

	private void DriveRival(CCitadelPlayerPawn me) {
		if (_enemy is not { } rival) return;
		rival.Hold = 0; rival.WalkTo = null;
		if (Now < _backAt) return;
		var (slow, secures, denies, busy, atYou) = Plays;
		if (atYou > 0) atYou += Math.Clamp((Now - _stillSince - Stay) / 8, 0, 1) * 0.45f; // standing still makes you an easy target
		var here = rival.Pawn.Position;
		// It keeps moving around in front of the stairs.
		if (Now > _moveAt) { _moveAt = Now + 1.2f + Random.Shared.NextSingle() * 1.6f; float a = Random.Shared.NextSingle() * MathF.Tau; _goal = Spots.Ground(_stand + new Vector3(MathF.Cos(a), MathF.Sin(a), 0) * 220); }
		if (Flat(_goal - here) > 40) { rival.WalkTo = _walker.Next(rival.Pawn, _goal, out bool jump); if (jump) rival.Hold |= InputButton.Mantle; }
		foreach (var orb in _orbs.InTheAir().Where(o => Vector3.Distance(o.At, here) < Range).OrderBy(o => o.Opens)) {
			if (!_rivalAt.TryGetValue(orb.Id, out var plan) || plan.Opens != orb.Opens) // decided once for every orb: shoot it or leave it
				_rivalAt[orb.Id] = plan = (orb.Opens, Random.Shared.NextSingle() < (orb.Team == Enemy ? secures : denies) ? orb.Opens + slow + Random.Shared.NextSingle() * 0.2f : float.MaxValue);
			if (plan.At > Now + 0.15f) continue;
			rival.LookAt = orb.At;
			if (Now >= plan.At) rival.Hold |= InputButton.Attack;
			return;
		}
		float beat = Now % 6 / 6;
		if (beat < atYou && Vector3.Distance(me.Position, here) < 1600) {
			_aimedAtMe += GlobalVars.IntervalPerTick;
			rival.LookAt = me.Position + new Vector3(MathF.Sin(Now * 3.1f) * 26, MathF.Cos(Now * 2.3f) * 26, 45);
			rival.Hold |= InputButton.Attack;
			return;
		}
		if (Soldiers(You).Where(e => Vector3.Distance(e.Position, here) < 1700).OrderBy(e => e.Health).FirstOrDefault() is not { } target) { rival.LookAt = me.Position + new Vector3(0, 0, 45); rival.Hold |= InputButton.Reload; return; }
		rival.LookAt = target.Position + new Vector3(0, 0, 45);
		if (Now % 1.5f < busy * 1.5f) rival.Hold |= InputButton.Attack;
	}

	public override void On(ModifierEvent e, CCitadelPlayerPawn me) {
		if (e.Event == EModifierEvent.BulletCreated && By(e, me)) _coach.Shot(me);
		if (e.Event == EModifierEvent.OrbClaimed && e.Caster is { } hero) _orbs.Claimed(hero, deny: _denies.Remove(hero.EntityIndex));
	}

	public override void Spawned(CBaseEntity e) => _orbs.Spawned(e);
	public override void Deleted(CBaseEntity e) => _orbs.Deleted(e);
	public override void Denied(CBaseEntity by) => _denies.Add(by.EntityIndex);
	public override bool Rate(OrbDoors.Skill skill) { Rival = skill; return true; }

	public override HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) {
		if (e.Entity.DesignerName is Spots.Guardian or Spots.Walker) return HookResult.Stop; // the stairs stay theirs
		if (_enemy is { } rival && Fatal(e, rival.Pawn)) {
			_beat++; Feedback = "You beat the rival! Free orbs until it is back."; Good("RIVAL DOWN", 2);
			rival.Pawn.Heal(9999); rival.Place(_foes); _walker.Forget();
			_backAt = Now + 6;
			return HookResult.Stop;
		}
		if (e.Entity.EntityIndex == me.EntityIndex && e.Info.Attacker is { } by) {
			if (by.EntityIndex == _enemy?.Pawn.EntityIndex) _hurtByRival += e.Info.Damage;
			if (Drills.Testing && by.DesignerName == Spots.Guardian) Drills.Log($"TEST guardian hits from {Vector3.Distance(by.Position, me.Position):F0}");
		}
		if (!Fatal(e, me)) return HookResult.Continue;
		_downs++; _stillSince = Now; _warned = false; _sayUntil = Now + 1.8f;
		Feedback = e.Info.Attacker?.DesignerName == Spots.Guardian ? "Down! You were too close to the Guardian." : "Down! Step back when you are low.";
		if (e.Info.Attacker?.DesignerName == Spots.Guardian) Bad("TOO CLOSE", PlayHud.Icons.Tower); else Bad("DOWN", PlayHud.Icons.Skull);
		me.Heal(9999); Arena.PutBack();
		return HookResult.Stop;
	}

	public override void Died() => _downs++;

	/// <summary>The player's screen was wiped.</summary>

	public override void CleanUp() { Save(); _on = false; Clear(); _enemy?.Leave(); _enemy = null; }

	/// <summary>Bad places on purpose, to see that they are recognised.</summary>
	private Vector3 TestSpot(Vector3 normal) {
		var path = Nav.FindPath(Spots.Ground(Guardian), Spots.Ground(MyGuardian), allowPartial: true);
		if (path == null) return normal;
		if (Where_ == "far") return Spots.Ground(Spots.Along(path, 2900));
		if (Where_ == "close") return Spots.Ground(Spots.Along(path, 600));
		if (int.TryParse(Where_, out int off)) return Spots.Ground(Spots.Along(path, off));
		if (Where_ != "hide") return normal;
		for (float far = 700; far < 1500; far += 100)
			for (int i = 0; i < 24; i++) {
				float a = i * MathF.Tau / 24;
				if (Nav.GetNearestPoint(_fight + new Vector3(MathF.Cos(a), MathF.Sin(a), 0) * far, 80) is not { } at || Vector3.Distance(at, Guardian) < 1200) continue;
				if (new[] { -250f, 0, 250 }.All(d => new[] { -250f, 0, 250 }.All(f => Standing.Walled(at + new Vector3(0, 0, 65), _fight + new Vector3(d, f, 110))))) return at;
			}
		Drills.Log("WARNING: nowhere to hide");
		return normal;
	}

	/// <summary>Shoots orbs and soldiers. Every fourth wave it only watches.</summary>
	public override void TestPlay(Puppet me) {
		me.Hold = 0;
		me.WalkTo = _post + (Where_ == "move" ? Vector3.Normalize(Vector3.Cross(Guardian - _post, Vector3.UnitZ)) * (Now % 10 < 5 ? 200 : -200) : default); // you start further back and have to find a place
		if (_wave % 4 == 0) return;
		foreach (var orb in _orbs.InTheAir().Where(o => Vector3.Distance(o.At, me.Pawn.Position) < Range).OrderBy(o => o.Opens)) {
			me.LookAt = orb.At;
			if (Now > orb.Opens + 0.2f) me.Hold = InputButton.Attack;
			return;
		}
		var target = Soldiers(Enemy).Where(e => Vector3.Distance(e.Position, me.Pawn.Position) < 1700).OrderBy(e => e.Health).FirstOrDefault();
		if (target == null) { if (Now % 1 < 0.3f) me.Hold = InputButton.Reload; return; } // a tap: holding it goes back to the room
		me.LookAt = target.Position + new Vector3(0, 0, 45);
		me.Hold = InputButton.Attack;
	}
}
