using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>They push your Guardian in the middle lane with big waves and two heroes. Keep it standing for two and a half minutes.</summary>
internal sealed class HoldDrill(Drills arena) : Drill(arena) {
	private const float Long = 150, WaveEvery = 15;
	private static readonly Vector3 Mine = new(0, -1792, 376), Behind = new(-1288, -3472, 391), Theirs = new(0, 1792, 376);
	private readonly List<Fighter> _they = new();
	private readonly float[] _backAt = new float[2];
	private OrbDoors.Skill _level = OrbDoors.FromWindow is OrbDoors.Skill.Off ? OrbDoors.Skill.Easy : OrbDoors.FromWindow;
	private float _began, _waveAt, _look;
	private int _waves, _downs, _beat, _killed, _left = 100, _near;
	private Vector3 _start;
	private bool _set;
	private float _giveUp;

	public override string Id => "hold";
	public override string Title => "HOLD YOUR GUARDIAN";
	public override string Keys => "Kill the soldiers first, then the heroes. Stay close to your Guardian.";
	public override string Why => "";
	public override string Live => $"{_left}%";
	/// <summary>What is left of the Guardian, minus ten for every time you went down.</summary>
	public override float Score => Math.Max(0, _left - 10 * _downs);
	public override string Big => _left <= 0 ? "GUARDIAN LOST" : $"GUARDIAN {_left}% LEFT";
	public override string Words => $"{_left}% of your Guardian left, {_killed} soldiers killed, {_beat} heroes beaten, down {_downs} times";
	protected override (string, string, string)[] Numbers => [("TIME", $"{Math.Max(0, Long - (Now - _began)):F0}", BeatBar.Cream), ("GUARDIAN", $"{_left}%", BeatBar.Green), ("DOWN", $"{_downs}", BeatBar.Orange)];
	protected override PlayHud.Cue? Cue => _level != OrbDoors.Skill.Hard && _near >= 3 ? new(PlayHud.Icons.Tower, "SHOOT SOLDIERS") : null;
	public override string Tip => _downs >= 2 ? "Stand behind your Guardian, not in front of it." : _killed < 4 * _waves / 2 ? "Shoot the soldiers first, and the heroes after that." : _left < 60 ? "Meet the soldiers before they reach your Guardian." : "";
	public override string SavedAs => Saved(Id, _level, OrbDoors.Skill.Easy);
	public override bool CanHarder => _level < OrbDoors.Skill.Hard;
	public override bool Harder() { if (!CanHarder) return false; _level = Next(_level); return true; }
	public override bool Rate(OrbDoors.Skill skill) { _level = skill; return true; }
	public override bool Roams => true;
	public override (Vector3 At, float Yaw) Start { get { if (_start == default) _start = Way(Mine, Behind, 300); return (_start, Spots.Yaw(_start, Theirs)); } }
	public override IEnumerable<Puppet?> Puppets => _they.Select(f => f.Bot);

	private static Vector3 Way(Vector3 from, Vector3 to, float far) => Nav.FindPath(Spots.Ground(from), Spots.Ground(to), allowPartial: true) is { } p ? Spots.Ground(Spots.Along(p, Math.Min(far, p.Length))) : from;
	private static CBaseEntity? Guardian => Spots.Standing(Spots.Guardian, You).FirstOrDefault(e => Vector3.Distance(e.Position, Mine) < 900);
	private static IEnumerable<CBaseEntity> Soldiers(int team) => Entities.All.Where(e => e.DesignerName == "npc_trooper" && e.TeamNum == team && e.Health > 0 && e.As<CNPC_Trooper>() is { IsDormant: false });
	private static void Clear() { foreach (var e in Entities.All.Where(e => e.DesignerName == "npc_trooper").ToArray()) e.Remove(); }
	private Vector3 Post(int i) => Way(Mine, Theirs, 1500 + i * 250);

	public override void SetUp() { if (_they.Count == 0) foreach (var h in new[] { Heroes.Haze, Heroes.Wraith }) if (Fighter.Add(h, Enemy, Post(_they.Count)) is { } f) _they.Add(f); }

	public override void Begin() {
		base.Begin();
		Clear();
		_began = Now; _left = 100; _set = false; _giveUp = Now + 10;
		if (Guardian is { } g) Set(g); else Server.ExecuteCommand("citadel_respawn_boss_t1"); // it takes a moment
	}

	private void Set(CBaseEntity g) {
		_set = true;
		g.Health = g.GetMaxHealth();
		_began = Now; _waveAt = Now + 1; _waves = _downs = _beat = _killed = _near = 0; _left = 100; _look = 0;
		for (int i = 0; i < _they.Count; i++) { _they[i].Put(Post(i)); _backAt[i] = 0; }
	}

	public override void Tick(CCitadelPlayerPawn me) {
		if (Guardian is not { } g) { if (_set || Now > _giveUp) { Drills.Log("WARNING: no Guardian to hold"); _left = 0; Finished = true; } return; }
		if (!_set) Set(g);
		_left = (int)MathF.Ceiling(100f * g.Health / g.GetMaxHealth());
		if (Now - _began > Long) { End(me); return; }
		if (Now > _waveAt) {
			_waveAt = Now + WaveEvery; _waves++;
			int many = _level switch { OrbDoors.Skill.Easy => 4, OrbDoors.Skill.Medium => 5, _ => 6 };
			void Make(int team, int n, Vector3 at) { if (Soldiers(team).Count() < 14) for (int i = 0; i < n; i++) CNPC_Trooper.Create(Spots.Ground(at + new Vector3(i % 3 * 80 - 80, i / 3 * 80, 0)), team, angles: new Vector3(0, team == You ? 90 : -90, 0)); }
			Make(Enemy, many, Way(Mine, Theirs, 1700)); Make(You, 2, Way(Mine, Theirs, 350));
		}
		if (Now > _look) { _look = Now + 0.4f; _near = Soldiers(Enemy).Count(s => Flat(s.Position - Mine) < 700); if (Drills.Testing && (int)(Now - _began) % 15 == 0) Drills.Log($"TEST hold at {Now - _began:F0} s guardian {_left} soldiers {Soldiers(Enemy).Count()} near {_near} killed {_killed} me {me.Health}"); }
		float bite = Vector3.Distance(me.Position, g.Position);
		for (int i = 0; i < _they.Count; i++) {
			var f = _they[i];
			if (f.Out) { f.Stand(g.Position); if (Now > _backAt[i]) f.Put(Post(i)); continue; }
			if (f.Health < 35) { f.Run(Post(1), 380); if (Flat(f.Pawn.Position - Post(1)) < 200) f.Pawn.Heal(4); continue; } // it steps back, like you should
			bool atYou = (Now + i * 5) % 10 < 5 && Vector3.Distance(me.Position, f.Pawn.Position) < 1500;
			f.Fight(atYou ? me : g, atYou ? 800 : 950, _level switch { OrbDoors.Skill.Easy => 34, OrbDoors.Skill.Medium => 25, _ => 17 }, atYou ? 45 : 90);
		}
	}

	private void End(CCitadelPlayerPawn me) { Finished = true; me.Heal(9999); Clear(); foreach (var f in _they) f.Stand(me.EyePosition); }

	public override HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) {
		if (e.Entity.DesignerName is Spots.Guardian or Spots.Walker) {
			if (Guardian is not { } g || e.Entity.EntityIndex != g.EntityIndex) return HookResult.Stop;
			if (!Fatal(e, g)) return HookResult.Continue;
			_left = 0; Fail("GUARDIAN LOST", 3); End(me); // it stays, for the next round
			return HookResult.Stop;
		}
		if (_they.FirstOrDefault(f => f.Is(e.Entity)) is { } foe) {
			if (foe.Out) return HookResult.Stop;
			if (!Fatal(e, foe.Pawn)) return HookResult.Continue;
			_beat++; Good("ENEMY DOWN"); foe.Bench(Post(1)); _backAt[_they.IndexOf(foe)] = Now + 14;
			return HookResult.Stop;
		}
		if (e.Entity.DesignerName == "npc_trooper" && e.Entity.TeamNum == Enemy && e.Info.Attacker?.EntityIndex == me.EntityIndex && e.Info.Damage >= e.Entity.Health) _killed++;
		if (!Fatal(e, me)) return HookResult.Continue;
		_downs++; Bad("DOWN", PlayHud.Icons.Skull); me.Heal(9999); Arena.PutBack();
		return HookResult.Stop;
	}

	public override void CleanUp() { foreach (var f in _they) f.Bot.Leave(); _they.Clear(); Clear(); if (Guardian is { } g) g.Health = g.GetMaxHealth(); }

	public override void TestPlay(Puppet me) {
		var foe = Soldiers(Enemy).Where(s => Vector3.Distance(s.Position, me.Pawn.Position) < 1600).MinBy(s => Vector3.Distance(s.Position, me.Pawn.Position)) ?? _they.FirstOrDefault(f => !f.Out)?.Pawn;
		if (foe == null) return;
		me.LookAt = foe.Position + new Vector3(0, 0, 40); me.Hold = Now % 4 < 3.3f ? InputButton.Attack : InputButton.Reload;
	}
}
