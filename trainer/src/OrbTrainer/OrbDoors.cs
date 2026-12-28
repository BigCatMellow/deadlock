using System.Numerics;
using DeadworksManaged.Api;
using DeadworksManaged.Game;

namespace OrbTrainer;

/// <summary>
/// Three roll-up doors. One drops open and real orbs come up behind it. An orb is launched the way the game does it: a trooper
/// dies there, unseen. All of them count, or only green (yours) or orange (theirs). A rival on the other side can want them too.
/// Nonstop (the user's idea, 2026-12-28): the doors stay shut, like a wall, and one orb after the other floats up from behind it, until you stop.
/// </summary>
internal sealed class OrbDoors(Drills arena) : Drill(arena) {
	private const int Waves = 14, Doors = 3;
	private const float Away = 520, Behind = 65, DoorWide = 256, DoorHigh = 172, OpenAfter = 0.4f, OpenTime = 0.2f;
	/// <summary>It starts at your speed and follows you: two clean doors in a row and it goes up, two bad ones and it goes down.</summary>
	private static readonly (float Gap, int Orbs)[] Speeds = [(3.4f, 1), (3.0f, 2), (2.7f, 2), (2.4f, 3), (2.1f, 3)];
	private int _speed = -1, _streak, _waveGot, _waveLost;
	private float WaveTime => Speeds[_speed].Gap;
	private readonly OrbCoach _coach = new();
	internal static readonly string Coached = Environment.GetEnvironmentVariable("ORB_COACH") ?? ""; // for the tests: left, high, early, none or camera
	private const string DoorModel = "models/architecture/arch_bodega_01/arch_bodega_rollup_door_256_192_01.vmdl";

	public enum Want { All, Green, Orange }
	public enum Skill { Off, Easy, Medium, Hard }
	public Want Colour = Enum.TryParse<Want>(Environment.GetEnvironmentVariable("PRACTICE_ORBS"), true, out var w) ? w : Want.All;
	public static readonly Skill FromWindow = Enum.TryParse<Skill>(Environment.GetEnvironmentVariable("PRACTICE_RIVAL"), true, out var r) ? r : Skill.Off;
	public Skill Rival = FromWindow;
	/// <summary>The doors stay shut. Never in the warm-up, which has to go on.</summary>
	public bool Nonstop { get => _nonstop && !Practice.Warm; set => _nonstop = value; }
	private bool _nonstop = Environment.GetEnvironmentVariable("PRACTICE_DOORS") == "Nonstop";
	/// <summary>Seconds from one orb to the next, on average. An orb is up for 1.35 s, 0.7 of which you can hit it.</summary>
	private static readonly float[] Gaps = [1.7f, 1.35f, 1.1f, 0.9f, 0.75f];
	private const float SaveEvery = 10;
	private const int Judged = 8;
	private const float Lift = 118; // measured: from 4 they light up as much as 57 below the top of the wall
	private readonly HashSet<(int, float)> _lit = new(); // for the tests
	private float _saveAt, _lastSide;
	private bool _on;

	private sealed class Door { public CBaseEntity? Panel; public Vector3 Shut; public float OpenAt = -99, ShutAt = -99; }
	private readonly Door[] _doors = [new(), new(), new()];
	private readonly OrbWatch _orbs = new();
	private readonly Dictionary<int, float> _rivalAt = new();
	private Puppet? _enemy;
	private int _wave, _got, _wrong, _rivalGot, _missed;
	private float _nextWave, _speedSum;

	public override string Id => "pop";
	public override string Title => Colour switch { Want.Green => "GREEN ORBS ONLY", Want.Orange => "ORANGE ORBS ONLY", _ => "SHOOT EVERY ORB" };
	public override string Keys => Nonstop ? "Orbs float up behind the wall and don't stop. Keep shooting!" : Rival == Skill.Off ? "A door drops, orbs come up. Shoot them fast!" : "A door drops, orbs come up. Beat the rival to them!";
	public override string Why => $"Speed {Math.Max(0, _speed) + 1} of {Speeds.Length}. It speeds up when you do well. " + Colour switch {
		Want.Green => "Green is yours. Leave the orange ones alone.",
		Want.Orange => "Orange is the enemy's. Leave the green ones alone.",
		_ => "They can be shot as soon as they light up." };
	public override string Live => Rival == Skill.Off ? $"{_got} hit" : $"You {_got} : {_rivalGot} Rival";
	private int Chances => _got + _missed + _rivalGot;
	public override float Score => Chances == 0 ? 0 : Math.Max(0, 100f * (_got - _wrong) / Chances);
	public override string Words => $"Hit {_got} of {Chances}{(_wrong > 0 ? $", {_wrong} wrong colour" : "")}{(_got > 0 ? $", {_speedSum / _got:F2} s each" : "")}{(Rival != Skill.Off ? $". Rival got {_rivalGot}" : "")}. Speed {_speed + 1} of {Speeds.Length}{(_coach.Mostly is { Length: > 0 } m ? $". Most misses: {m}" : "")}";
	protected override (string, string, string)[] Numbers => [("HIT", $"{_got}", BeatBar.Green), ("MISSED", $"{_missed + _rivalGot}", BeatBar.Orange), ("SPEED", $"{Math.Max(0, _speed) + 1}", BeatBar.Cream)];
	public override string Tip =>
		_wrong >= 2 ? "Look at the colour before you shoot."
		: _coach.Tip != "" ? _coach.Tip
		: _rivalGot > _got ? "Shoot the moment an orb lights up." : "";
	public override string Big => $"HIT {_got} OF {Chances}";
	public override string SavedAs => Saved(Nonstop ? "popfree" : "pop", Rival, Skill.Off);
	private void Save() { if (_on && Chances >= 10) Progress.Session(_as, Score, Words); }
	private string _as = ""; // the rival can change before the last bit is saved
	public override bool CanHarder => Rival < Skill.Hard;
	public override bool Harder() { if (!CanHarder) return false; Rival = Next(Rival); return true; }
	public override IEnumerable<Puppet?> Puppets => [_enemy];

	public override void SetUp() {
		// The rival also launches the orange orbs, so it is always there. Switched off, it stands far behind you.
		_enemy ??= Puppet.Add(Heroes.Haze, Enemy, RivalSpot);
		var ground = Arena.Spot(Away, 0);
		for (int i = 0; i < Doors; i++) {
			var at = Arena.Spot(Away, (i - 1) * DoorWide) with { Z = ground.Z - 2 };
			// The map has this door itself, so every player has it loaded already.
			var made = Spawn.prop_dynamic(new() { model = DoorModel, origin = at, angles = new Vector3(0, Arena.Yaw, 0) });
			if (made == null || Entities.All.FirstOrDefault(e => e.Handle == made.Handle) is not { } panel) { Drills.Log("WARNING: could not make a door"); continue; }
			if (panel.Collision is { } size) { // its corner, not its middle, is the point it is placed by
				var middle = (size.Mins + size.Maxs) / 2;
				if (size.Maxs.Y - size.Mins.Y < 200) Drills.Log($"WARNING: the door has the wrong size {size.Maxs - size.Mins}");
				at -= Arena.Turn(new Vector3(middle.X, middle.Y, 0));
				panel.Teleport(position: at);
			}
			_doors[i].Panel = panel; _doors[i].Shut = at;
		}
	}

	private Vector3 RivalSpot => Rival == Skill.Off ? Arena.Spot(-1300, 0) : Arena.Spot(Away + 560, 0);

	public override void Begin() {
		base.Begin();
		Save(); _on = Nonstop;
		if (Nonstop) { Progress.NewSession(); _saveAt = Now + SaveEvery; _as = SavedAs; _orbs.CatchUp(); }
		_enemy?.Place(RivalSpot);
		_wave = _got = _wrong = _rivalGot = _missed = 0;
		_speedSum = 0; _nextWave = Now + 0.3f;
		_rivalAt.Clear(); _coach.Restart();
		_streak = _waveGot = _waveLost = 0;
		if (_speed < 0) _speed = Progress.Usual("pop") switch { null => 1, < 30 => 0, < 50 => 1, < 70 => 2, _ => 3 };
	}

	public override void Spawned(CBaseEntity e) => _orbs.Spawned(e);
	public override void Deleted(CBaseEntity e) => _orbs.Deleted(e);

	public override void On(ModifierEvent e, CCitadelPlayerPawn me) {
		if (e.Event == EModifierEvent.BulletCreated && By(e, me)) _coach.Shot(me);
		if (e.Event != EModifierEvent.OrbClaimed || e.Caster is not { } hero) return;
		_orbs.Claimed(hero, deny: _denied.Remove((hero.EntityIndex, GlobalVars.TickCount)));
	}

	private readonly HashSet<(int, int)> _denied = new();
	public override void Denied(CBaseEntity by) { _denied.RemoveWhere(d => d.Item2 != GlobalVars.TickCount); _denied.Add((by.EntityIndex, GlobalVars.TickCount)); }

	private bool Wanted(int team) => Colour == Want.All || team == You == (Colour == Want.Green);

	private void Pace() {
		if (_waveGot + _waveLost < (Nonstop ? Judged : 1)) return;
		bool good = _waveLost <= (Nonstop ? 1 : 0), bad = _waveLost > _waveGot;
		if (Nonstop) _streak = good || bad ? Math.Sign(_streak) : 0; // eight orbs say enough
		_streak = good ? Math.Max(_streak, 0) + 1 : bad ? Math.Min(_streak, 0) - 1 : 0;
		_waveGot = _waveLost = 0;
		if (Math.Abs(_streak) < 2) return;
		_speed = Math.Clamp(_speed + Math.Sign(_streak), 0, Speeds.Length - 1); _streak = 0;
		if (Drills.Testing) Drills.Log($"TEST speed {_speed + 1}");
	}

	/// <summary>One orb, somewhere: never close to the last one, and never quite when you expect it.</summary>
	private void LaunchAnywhere(CCitadelPlayerPawn me) {
		Pace();
		_wave++;
		_nextWave = Now + Gaps[_speed] * (0.55f + 0.9f * Random.Shared.NextSingle());
		float side; do side = Random.Shared.Next(-340, 341); while (MathF.Abs(side - _lastSide) < 150);
		_lastSide = side;
		bool yours = Colour == Want.All ? Random.Shared.Next(2) == 0 : Colour == Want.Green == Random.Shared.NextSingle() < 0.65f; // mostly your colour, if you chose one
		Orb(me, yours ? You : Enemy, Arena.Spot(Away + Behind + Random.Shared.Next(0, 110), side) + new Vector3(0, 0, Lift));
	}

	private void Orb(CCitadelPlayerPawn me, int team, Vector3 at) {
		// Your orbs come from their troopers, and the other way round.
		CBaseEntity? by = team == You ? me : _enemy?.Pawn;
		if (by == null || CNPC_Trooper.Create(at, team == You ? Enemy : You, snapToGround: false) is not { } trooper) { Drills.Log("WARNING: could not launch an orb"); return; }
		var gun = by.As<CCitadelPlayerPawn>()?.GetAbilityBySlot(EAbilitySlot.WeaponPrimary);
		using var shot = new CTakeDamageInfo(9999, by, by, gun) { CitadelDamageType = ECitadelDamageType.Bullet };
		trooper.ApplyDamage(shot);
	}

	private void Launch(CCitadelPlayerPawn me) {
		Pace();
		_wave++;
		_nextWave = Now + WaveTime;
		int first = Random.Shared.Next(Doors), doors = _speed >= 3 && _wave % 2 == 0 ? 2 : 1;
		int orbs = 1 + Random.Shared.Next(Speeds[_speed].Orbs);
		bool wanted = false;
		for (int n = 0; n < Math.Max(orbs, doors); n++) {
			int door = (first + n % doors) % Doors;
			int team = Random.Shared.Next(2) == 0 ? You : Enemy; // who it pays
			if (n == Math.Max(orbs, doors) - 1 && !wanted && Colour != Want.All) team = Colour == Want.Green ? You : Enemy; // never a wave with nothing to shoot
			wanted |= Wanted(team);
			var at = Arena.Spot(Away + Behind, (door - 1) * DoorWide + (n / doors - (orbs - 1) / 2f) * 65) + new Vector3(0, 0, 4 + n * 12);
			_doors[door].OpenAt = Now + OpenAfter;
			_doors[door].ShutAt = Now + WaveTime - 0.35f;
			Orb(me, team, at);
		}
	}

	public override void Tick(CCitadelPlayerPawn me) {
		_coach.Watch(me, _orbs.InTheAir());
		if (Drills.Testing && Nonstop) foreach (var o in _orbs.InTheAir()) if (Now >= o.Opens && _lit.Add((o.Id, o.Opens))) { // is it above the wall, seen from your eyes?
			var eye = me.EyePosition; float wall = Arena.Home.Z + DoorHigh, far = Flat(o.At - eye), near = Away - Flat(eye - Arena.Home);
			Drills.Log($"TEST lit height {o.At.Z - Arena.Home.Z:F0} over the wall {eye.Z + (o.At.Z - eye.Z) * near / far - wall:F0}");
		}
		foreach (var orb in _orbs.Tick()) {
			bool wanted = Wanted(orb.Team), mine = orb.By == me.EntityIndex;
			if (Drills.Testing) Drills.Log($"TEST orb team {orb.Team} {orb.End} {(mine ? "me" : orb.By < 0 ? "nobody" : "rival")} speed {orb.Speed:F2} height {orb.At.Z - Arena.Home.Z:F0}");
			if (mine) { float off = _coach.Hit(orb.Entity); if (Drills.Testing) Drills.Log($"TEST hit off {off:F0}"); }
			if (mine && wanted) { _got++; _waveGot++; _speedSum += orb.Speed; Feedback = $"Hit! {orb.Speed:F2} s"; }
			else if (mine) { _wrong++; Feedback = "Wrong colour!"; Bad("WRONG COLOUR", PlayHud.Icons.Soul); }
			else if (!wanted) { _coach.Drop(orb.Entity); continue; }
			else if (orb.By >= 0) { _rivalGot++; _waveLost++; Feedback = $"The rival got it. {_coach.Missed(orb.Entity)}"; Bad("RIVAL GOT IT", PlayHud.Icons.Soul); }
			else { _missed++; _waveLost++; Feedback = $"Missed. {_coach.Missed(orb.Entity)}"; Bad(_coach.Word, PlayHud.Why(_coach.Word)); }
		}
		Idle();
		DriveRival();
		if (Nonstop && Now >= _saveAt) { _saveAt = Now + SaveEvery; Save(); if (Drills.Testing) Drills.Log($"TEST nonstop {Chances / 10 * 10} orbs: {Words}"); }
		if (Now < _nextWave) return;
		if (Nonstop) { LaunchAnywhere(me); return; }
		if (_wave >= Waves) { Finished = true; return; }
		Launch(me);
	}

	/// <summary>Moves the doors. An open one has dropped into the ground.</summary>
	public override void Idle() {
		foreach (var d in _doors) {
			if (d.Panel is not { } panel) continue;
			float down = Math.Clamp((Now - d.OpenAt) / OpenTime, 0, 1) * (1 - Math.Clamp((Now - d.ShutAt) / OpenTime, 0, 1));
			var at = d.Shut - new Vector3(0, 0, down * DoorHigh);
			if (Vector3.Distance(at, panel.Position) > 0.5f) panel.Teleport(position: at);
		}
	}

	private void DriveRival() {
		if (_enemy is not { } rival) return;
		rival.Hold = 0;
		if (Rival == Skill.Off) return;
		float slow = Rival switch { Skill.Easy => 0.45f, Skill.Medium => 0.28f, _ => 0.14f };
		foreach (var orb in _orbs.InTheAir().Where(o => Wanted(o.Team)).OrderBy(o => o.Opens)) {
			// A little different for every orb, so you can win some against the hard one too.
			int key = HashCode.Combine(orb.Id, (int)(orb.Opens * 10));
			if (!_rivalAt.TryGetValue(key, out float at)) _rivalAt[key] = at = orb.Opens + slow + Random.Shared.NextSingle() * 0.22f;
			rival.LookAt = orb.At;
			if (Now >= at) rival.Hold = InputButton.Attack;
			return;
		}
		rival.LookAt = Arena.Spot(Away, 0) + new Vector3(0, 0, 120);
		if (_nextWave - Now < 0.7f && _wave % 4 == 0) rival.Hold = InputButton.Reload;
	}

	public override HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) => e.Entity.DesignerName == "player" ? HookResult.Stop : HookResult.Continue;

	public override void CleanUp() {
		Save(); _on = false;
		_enemy?.Leave(); _enemy = null;
		foreach (var d in _doors) { if (d.Panel is { IsValid: true } p) p.Remove(); d.Panel = null; }
	}

	public override void TestPlay(Puppet me) {
		me.Hold = 0;
		if (Coached != "") { // one mistake, over and over
			if (_orbs.InTheAir().Where(o => Wanted(o.Team)).OrderBy(o => o.Opens).Select(o => ((Vector3, float)?)(o.At, o.Opens)).FirstOrDefault() is not var (at, opens)) return;
			var side = Vector3.Normalize(Vector3.Cross(at - me.Pawn.EyePosition, Vector3.UnitZ));
			me.LookAt = at + (Coached == "left" ? side * -90 : Coached == "high" ? new Vector3(0, 0, 90) : default);
			if (Coached is "left" or "high" or "camera" ? Now > opens : Coached == "early" && Now < opens - 0.1f) me.Hold = InputButton.Attack;
			return;
		}
		me.LookAt = Arena.Spot(Away, 0) + new Vector3(0, 0, 100);
		foreach (var orb in _orbs.InTheAir().Where(o => _wave % 3 == 0 || Wanted(o.Team)).OrderBy(o => _wave % 3 == 0 && Wanted(o.Team)).ThenBy(o => o.Opens)) { // every third wave it goes for the wrong colour, on purpose
			me.LookAt = orb.At;
			if (Now > orb.Opens + 0.25f && _wave % 7 != 0) me.Hold = InputButton.Attack; // and every seventh it sleeps
			return;
		}
		if (_nextWave - Now < 0.6f && _wave % 3 == 0) me.Hold = InputButton.Reload;
	}
}
