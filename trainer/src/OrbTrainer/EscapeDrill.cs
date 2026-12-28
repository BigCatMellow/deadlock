using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>You are in the jungle with little health and somebody is after you. Reach your own Guardian. Six tries from six places.</summary>
internal sealed class EscapeDrill(Drills arena) : Drill(arena) {
	private const float Safe = 420;
	private static readonly Vector3[] Places = [new(-4288, -1024, -128), new(4288, 1024, -128), new(-4480, 2560, 264), new(-1201, 800, 384), new(4544, 1856, 256), new(2208, -200, 400)];

	private readonly Chaser _chaser = new(OrbDoors.FromWindow);
	private readonly Beacon _light = new();
	private readonly int[] _order = [0, 1, 2, 3, 4, 5];
	private int _done, _away, _percent, _slowest;
	private float _next, _go, _long, _left;
	private Vector3 _home, _at;

	public override string Id => "escape";
	public override string Title => "GET HOME ALIVE";
	public override string Keys => "Run to the green light. Dash and slide to go faster.";
	public override string Why => "Put walls and corners between you and them. A straight line in the open gets you shot.";
	public override string Live => _next > 0 ? $"{_away} of {_done}" : $"{_left:F0} m to go";
	public override float Score => _done == 0 ? 0 : 100f * _away / _done;
	public override string Words => $"Got away {_away} of {_done}{(_away > 0 ? $", with {_percent / _away}% health left" : "")}";
	public override bool Roams => true;
	protected override (string, string, string)[] Numbers => [("METERS", $"{_left:F0}", BeatBar.Cream), ("SAFE", $"{_away}", BeatBar.Green), ("CAUGHT", $"{_done - _away}", BeatBar.Orange)];
	protected override (string, PlayHud.Tick) Line => ("FOLLOW THE LIGHT", PlayHud.Tick.Open);
	public override string Big => $"SAFE {_away} OF {_done}";
	public override string Tip =>
		_slowest > 0 ? "Keep running towards the green light."
		: _done - _away >= 2 ? "Go around corners. In the open they can shoot you."
		: _away > 0 && _percent / _away < 25 ? "Dash and slide more, so fewer shots hit you." : "";
	public override string SavedAs => Saved("escape", _chaser.Skill, OrbDoors.Skill.Easy);
	public override bool CanHarder => _chaser.Skill < OrbDoors.Skill.Hard;
	public override bool Harder() { if (!CanHarder) return false; _chaser.Skill = Next(_chaser.Skill); return true; }
	public override IEnumerable<Puppet?> Puppets => [_chaser.Bot];
	public override bool Rate(OrbDoors.Skill skill) { _chaser.Skill = skill; return true; }

	public override void SetUp() => _chaser.Join(Spots.Ground(new(0, 0, 376)));

	public override void Begin() {
		base.Begin();
		_done = _away = _percent = _slowest = 0;
		Random.Shared.Shuffle(_order);
		Try();
	}

	private void Try() {
		_next = 0; _go = Now + 1.5f;
		if (Arena.Me is not { } me) return;
		_at = Spots.Ground(Places[_order[_done]]);
		var ways = Spots.Standing(Spots.Guardian, You).Select(g => Nav.FindPath(_at, Spots.Ground(g.Position))).OfType<NavPath>().Where(p => p.Length > 500).ToArray();
		if (ways.Length == 0) { Drills.Log($"WARNING: no way home from {_at}"); Finished = true; return; }
		var way = ways.MinBy(p => p.Length)!;
		_home = way.End; _long = way.Length;
		var first = Spots.Along(way, 200);
		Drills.PutAt(me, _at, Spots.Yaw(_at, first));
		me.Heal(9999);
		me.Health = me.GetMaxHealth() * 45 / 100;
		_chaser.Put(Spots.Ground(_at - Vector3.Normalize(first - _at) * 600));
		_light.Show(_home);
		Feedback = "Run!"; Tell(PlayHud.Icons.Run, "RUN", 1.5f);
	}

	public override void Tick(CCitadelPlayerPawn me) {
		_left = Flat(_home - me.Position) / 39.37f;
		if (_chaser.Bot is { } b && b.Pawn.Health < b.Pawn.GetMaxHealth()) b.Pawn.Heal(9999);
		if (_next > 0) {
			_chaser.Stand(me.EyePosition);
			if (Now < _next) return;
			if (_done >= Places.Length) { _light.Hide(); me.Heal(9999); Finished = true; } else Try();
			return;
		}
		if (Now < _go) _chaser.Stand(me.EyePosition); else _chaser.Hunt(me);
		if (Flat(_home - me.Position) < Safe) {
			int health = 100 * me.Health / me.GetMaxHealth();
			_percent += health;
			End(true, $"Safe! {health}% health left.");
		}
		else if (Now - _go > 75) { _slowest++; End(false, "Too slow. Keep going towards the light."); }
	}

	private void End(bool away, string text) {
		_done++; if (away) _away++;
		Feedback = text;
		if (away) Good("SAFE", 3); else Fail(text.StartsWith("Too slow") ? "TOO SLOW" : "THEY GOT YOU", 3);
		if (Drills.Testing) Drills.Log($"TEST escape {_done} {(away ? "away" : "caught")} from {_at} way {_long:F0} in {Now - _go:F0} s: {text}");
		_next = Now + 3;
	}

	public override HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) {
		if (e.Entity.EntityIndex != me.EntityIndex) return HookResult.Continue;
		if (_next > 0) return HookResult.Stop;
		if (e.Info.Attacker?.EntityIndex == _chaser.Bot?.Pawn.EntityIndex) { e.Info.Damage *= _chaser.Bite; _chaser.Bit(); }
		if (!Fatal(e, me)) return HookResult.Continue;
		End(false, $"They got you, {_left:F0} m from home.");
		return HookResult.Stop;
	}

	public override void Died() { if (_next == 0) End(false, "They got you."); }
	public override void CleanUp() { _chaser.Leave(); _light.Hide(); }

	private readonly Walker _walker = new();
	public override void TestPlay(Puppet me) {
		if (_next > 0 || _done == 3 && Now - _go < 70) { me.LookAt = _home; return; } // once it stands still
		me.WalkTo = _walker.Next(me.Pawn, _home, out bool jump);
		me.LookAt = (me.WalkTo ?? _home) with { Z = me.Pawn.EyePosition.Z };
		if (jump) me.Hold |= InputButton.Mantle;
		if (Now % 3 < 0.1f) me.Hold |= InputButton.Innate1;
	}
}
