using System.Numerics;
using DeadworksManaged.Api;
using DeadworksManaged.Api.Sounds;

namespace OrbTrainer;

/// <summary>
/// Save a bullet, the user's own wish (2026-12-28): keep denying on your mind, choose which soldiers you shoot so there are bullets left
/// when the orbs come up, and don't lose your own. The lane, soldiers and rival of the endless waves, in short rounds and four steps. Help fades
/// with every step and is gone in the last.
/// </summary>
internal sealed class SaveBullet(Drills arena) : WaveRace(arena) {
	/// <summary>Each: soldiers per side in a wave. Hints: 2 all, 1 only your bullets, 0 none.</summary>
	internal sealed record Plan(string Door, string Goal, int Each, float Every, int Hints, OrbDoors.Skill Rival);
	public static readonly Plan[] Steps = [
		new("ONE AT A TIME", "Finish one soldier, then save your bullets for its orb. Reload in between.", 2, 9, 2, OrbDoors.Skill.Off),
		new("GREEN AND ORANGE", "Both colours come up close together. Keep enough bullets for two orbs.", 3, 10, 2, OrbDoors.Skill.Off),
		new("A RIVAL", "Now somebody shoots your green orbs. Protect those first, then take the orange.", 3, 10, 1, OrbDoors.Skill.Easy),
		new("FULL WAVES", "Everything at once, and no help.", 4, 8, 0, OrbDoors.Skill.Medium),
	];

	private static readonly float Round = Drills.Testing ? 55 : 85; // the first soldiers need about 12 s to meet
	private const float Near = 1700, Weak = 0.3f;
	private static readonly SchemaAccessor<int> Clip = new("CCitadel_Ability_PrimaryWeapon"u8, "m_iClip"u8);
	private static readonly SchemaAccessor<bool> InReload = new("CCitadel_Ability_PrimaryWeapon"u8, "m_bInReload"u8);

	private int _step = Math.Clamp(int.TryParse(Environment.GetEnvironmentVariable("ORB_SAVE_STEP"), out int s) ? s : 1, 1, Steps.Length);
	public int Step { get => _step; set => _step = Math.Clamp(value, 1, Steps.Length); }
	private Plan It => Steps[_step - 1];

	private readonly HashSet<int> _dry = new(), _open = new();
	private int _empty, _early, _slow, _full, _clip;
	private float _ends, _soundAt, _testAt;
	private bool _reloading, _wasSoon, _wasLow;
	private PlayHud.Cue? _cue;
	private string _word = "";
	private PlayHud.Pop? _pop;

	public override string Id => "save";
	public override string SavedAs => $"save{_step}";
	public override string Title => $"STEP {_step}: {It.Door}";
	public override string Keys => It.Goal;
	public override string Live => $"{_denied}";
	protected override int Each => It.Each;
	protected override float Every => It.Every;
	protected override int Most => _step switch { 1 => 2, 2 or 3 => 4, _ => 9 }; // a crowd is no place to learn to pick your kills
	protected override bool NewLanes => false;
	protected override bool ShowsLight => It.Hints == 2;
	/// <summary>The rival of the first steps only shoots soldiers. Without it no orange orbs would come up.</summary>
	protected override (float, float, float, float, float) Plays {
		get {
			if (It.Rival == OrbDoors.Skill.Off) return (0, 0, 0, 0.45f, 0);
			Rival = It.Rival;
			return base.Plays;
		}
	}
	/// <summary>They arrive hurt, each a different amount, so they drop one after the other. In step 2 one of each side drops together.</summary>
	protected override float Fresh(int team, int number) => _step switch {
		1 => 0.3f + 0.4f * number + (team == You ? 0.2f : 0),
		2 or 3 => 0.35f + 0.3f * number,
		_ => 1 };

	/// <summary>What you took from them, minus what they took from you. A green orb that nobody shot still paid you, so it costs nothing.</summary>
	public override float Score => Math.Max(0, Part(_denied, Theirs) - Part(_lost, Mine));
	private static float Part(int some, int all) => all == 0 ? 0 : 100f * some / all;
	public override string Big => _lost == 0 ? $"KEPT ALL {Mine}, DENIED {_denied}" : $"KEPT {Mine - _lost} OF {Mine}, DENIED {_denied}";
	public override string Words => $"Kept {Mine - _lost} of {Mine} green. Denied {_denied} of {Theirs} orange. {(_empty == 1 ? "Once" : $"{_empty} times")} without bullets";
	public override bool CanHarder => _step < Steps.Length;
	public override bool Harder() { if (!CanHarder) return false; _step++; return true; }

	/// <summary>Only the biggest one.</summary>
	public override string Tip {
		get {
			if (_standing.All >= 5 && _standing.Clear < 0.6f * _standing.All) return "Stand where you can see both sides.";
			if (_empty >= 2 && _empty >= _lost) return "Reload right after a kill, before the next soldier is weak.";
			if (_lost >= 2) return "When the rival is up, shoot your green orb first.";
			if (_early >= 2 && _early >= _slow) return "Wait until the orb lights up, then shoot.";
			if (Theirs >= 3 && _denied < 0.5f * Theirs) return "Watch your own weak soldiers. That is where orange comes up.";
			return "";
		}
	}

	public override PlayHud.Now? Screens => new([("KEPT", $"{Mine - _lost}", BeatBar.Green), ("LOST", $"{_lost}", BeatBar.Orange), ("DENIED", $"{_denied}", BeatBar.Cream)],
		new($"{_step}. {It.Door}", Line.Item1, Line.Item2), _cue, _pop);
	public override string Heading => Title;

	public override void Begin() {
		base.Begin();
		_dry.Clear(); _open.Clear();
		_empty = _early = _slow = _full = 0;
		_wasSoon = _wasLow = false; _word = ""; _cue = null; _soundAt = 0;
		_ends = Now + Round;
		if (Drills.Testing) Drills.Log($"TEST step {_step} go");
	}

	protected override void Save() { } // a line per round, not per session

	public override void Tick(CCitadelPlayerPawn me) {
		Gun(me); // before the orbs that ended are counted
		base.Tick(me);
		if (Now >= _ends) { Stop(); return; }
		Help(me);
	}

	private void Stop() {
		Finished = true;
		Clear(); // quiet while you read
		if (_enemy is { } r) { r.Hold = 0; r.WalkTo = null; }
		if (Drills.Testing) Drills.Log($"TEST save step {_step} full {_full} empty {_empty} tip {Tip}");
	}

	/// <summary>Bullets left, and which orbs are up while you have none.</summary>
	private void Gun(CCitadelPlayerPawn me) {
		if (me.GetAbilityBySlot(EAbilitySlot.WeaponPrimary) is not { } gun) return;
		_clip = Clip.Get(gun.Handle); _reloading = InReload.Get(gun.Handle);
		_full = Math.Max(_full, _clip);
		if (Drills.Testing && Now > _testAt) { _testAt = Now + 2; Drills.Log($"TEST clip {_clip} of {_full} reloading {_reloading} word '{_word}'"); }
		_open.Clear();
		foreach (var o in _orbs.InTheAir()) {
			if (Vector3.Distance(o.At, me.Position) > Near) continue;
			_open.Add(o.Id);
			if (Now >= o.Opens && (_reloading || _clip <= 0)) _dry.Add(o.Id);
		}
	}

	protected override void Ended(OrbResult orb, bool mine, bool lost, bool clear, string because) {
		bool dry = _dry.Remove(orb.Entity) && clear; // behind a wall, bullets were not the problem
		if (mine || !lost) return; // yours, or it paid you: the number on the card jumps, and the game itself shows a deny
		if (dry) _empty++;
		else if (because.Contains("too early")) _early++;
		else if (clear) _slow++;
		var (word, icon) = !clear ? ("BLOCKED", PlayHud.Icons.Blocked) : dry ? ("NO BULLETS", PlayHud.Icons.Ammo) : because.Contains("too early") ? ("TOO EARLY", PlayHud.Icons.Clock) : (orb.Team == You ? "STOLEN" : "MISSED", PlayHud.Icons.Soul);
		if (It.Hints > 0) _pop = new(PlayHud.NextPop, word, PlayHud.Red, icon);
	}

	/// <summary>The cue under your health bar, only for what to act on. Few bullets left stays in, although the game shows the number too: the user missed it at once (2026-12-28).</summary>
	private void Help(CCitadelPlayerPawn me) {
		if (It.Hints == 0) return;
		bool WeakOne(int team) => Soldiers(team).Any(e => e.Health < Weak * e.GetMaxHealth() && Vector3.Distance(e.Position, me.Position) < Near);
		bool soon = WeakOne(You), quiet = !soon && _open.Count == 0 && !WeakOne(Enemy);
		bool low = !_reloading && _full > 0 && _clip <= Math.Max(1, _full / 4), part = !_reloading && _clip < 0.6f * _full;
		if (soon && !_wasSoon && It.Hints == 2) Play("UI.Shop.Mod.Hover");
		if (low && !_wasLow) Play("Player.WpnLowAmmo.Shared");
		_wasSoon = soon; _wasLow = low;
		_cue = quiet && part ? new(PlayHud.Icons.Reload, "RELOAD") : ShowsLight && _standing.Spot.Danger ? new(PlayHud.Icons.Leave, "BACK OFF")
			: low ? _clip > 0 ? new(PlayHud.Icons.Ammo, $"{_clip} LEFT") : new(PlayHud.Icons.Reload, "RELOAD")
			: soon && It.Hints == 2 ? new(PlayHud.Icons.Soul, "SOON") : null;
		_word = _cue?.Text ?? "";
	}

	/// <summary>The game's own sounds. The game itself already plays one for a deny.</summary>
	private void Play(string sound) {
		if (Now < _soundAt || Arena.Player is not { IsBot: false } p) return;
		_soundAt = Now + 1.5f;
		Sounds.Play(sound, p.Recipients, 0.6f);
	}
}
