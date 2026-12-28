using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>
/// Fight or run? You see who is there and how they are doing, and you choose. The answer comes from simple rules of thumb:
/// more people, more health, more souls, your big ability ready, whose tower is near. Only clear cases are asked.
/// </summary>
internal sealed class FightDrill(Drills arena) : Drill(arena) {
	private const int Turns = 10;
	private const float Think = 9;

	private sealed record Case(int Enemies, bool Friend, int MyHealth, int TheirHealth, float MySouls, float TheirSouls, int Tower, bool Ult) {
		/// <summary>What speaks for (+) or against (-) a fight, and how much.</summary>
		public IEnumerable<(int Weight, string Why)> Reasons {
			get {
				int more = (Friend ? 2 : 1) - Enemies;
				if (more != 0) yield return (more * 3, more > 0 ? "there are two of you" : "they are with more");
				int health = Math.Clamp((MyHealth - TheirHealth) / 25, -2, 2);
				if (health != 0) yield return (health, health > 0 ? "you have more health" : "you have less health");
				float rich = MySouls / TheirSouls;
				int souls = rich > 1.35f ? 2 : rich > 1.15f ? 1 : rich < 0.74f ? -2 : rich < 0.87f ? -1 : 0;
				if (souls != 0) yield return (souls, souls > 0 ? "you have more souls" : "they have more souls");
				if (Tower != 0) yield return (Tower * 2, Tower > 0 ? "your Guardian helps you here" : "their Guardian would shoot you");
				if (Ult) yield return (1, "your big ability is ready");
			}
		}
		public int Sum => Reasons.Sum(r => r.Weight);
	}

	private readonly Puppet?[] _enemies = new Puppet?[2];
	private Puppet? _friend;
	private Case _c = new(1, false, 100, 100, 5, 5, 0, false);
	private readonly List<bool> _plan = new();
	private int _done, _right, _brave, _shy;
	private float _askedAt, _next, _start;

	public override string Id => "fight";
	public override string Title => "FIGHT OR RUN?";
	public override string Keys => $"YOU: {_c.MyHealth}% health, {_c.MySouls:F0},000 souls{(_c.Ult ? ", big ability ready" : "")}{(_c.Friend ? ", a friend beside you" : "")}\nTHEM: {(_c.Enemies == 2 ? "two enemies" : "one enemy")}, {_c.TheirHealth}% health, {_c.TheirSouls:F0},000 souls{(_c.Tower > 0 ? "\nYour Guardian is right here." : _c.Tower < 0 ? "\nTheir Guardian is right here." : "")}";
	public override string Why => "Shoot them to fight. Walk or dash away to run.";
	public override string Live => $"{_right} of {_done}";
	public override float Score => _done == 0 ? 0 : 100f * _right / _done;
	public override string Words => $"{_right} of {_done} right{(_brave > _shy ? $", too brave: {_brave}" : _shy > 0 ? $", too careful: {_shy}" : "")}";
	public override bool Heals => false;
	public override string Goal => "Look at the top of the screen: who is stronger? Shoot them to fight. Walk or dash away to run.";
	protected override string Top => _next > 0 ? Explain() : Keys;
	protected override (string, string, string)[] Numbers => [("RIGHT", $"{_right}", BeatBar.Green), ("WRONG", $"{_done - _right}", BeatBar.Orange), ("TO GO", $"{Turns - _done}", BeatBar.Cream)];
	public override string Big => $"{_right} OF {_done} RIGHT";
	public override string Tip =>
		_brave >= 2 && _brave >= _shy ? "You fight too often. First count: who has more people?"
		: _shy >= 2 ? "Take the fight when you have more people or more health."
		: _done - _right - _brave - _shy >= 2 ? "Decide faster. Look at the people first, then the health." : "";
	public override IEnumerable<Puppet?> Puppets => [.. _enemies, _friend];

	public override void SetUp() {
		_enemies[0] ??= Puppet.Add(Heroes.Atlas, Enemy, Away(0));
		_enemies[1] ??= Puppet.Add(Heroes.Wraith, Enemy, Away(1));
		_friend ??= Puppet.Add(Heroes.Kelvin, You, Away(2));
	}

	private Vector3 Away(int i) => Arena.Spot(-1300, (i - 1) * 150);

	public override void Begin() {
		base.Begin();
		_done = _right = _brave = _shy = 0;
		_plan.Clear();
		for (int i = 0; i < Turns; i++) _plan.Add(i % 2 == 0);
		for (int i = Turns - 1; i > 0; i--) { int j = Random.Shared.Next(i + 1); (_plan[i], _plan[j]) = (_plan[j], _plan[i]); }
		Ask();
	}

	private static Case Make(bool fight) {
		var r = Random.Shared;
		while (true) {
			int enemies = r.Next(10) < 4 ? 2 : 1;
			float mine = r.Next(3, 16);
			var c = new Case(enemies, r.Next(10) < 4, r.Next(3, 11) * 10, r.Next(3, 11) * 10, mine, Math.Max(2, MathF.Round(mine * (0.6f + r.NextSingle() * 0.9f))), r.Next(6) switch { 0 => 1, 1 => -1, _ => 0 }, r.Next(3) == 0);
			if (fight ? c.Sum >= 3 : c.Sum <= -3) return c;
		}
	}

	private void Ask() {
		_c = Make(_plan[_done]);
		_next = 0; _askedAt = Now;
		Arena.PutBack();
		_enemies[0]?.Place(Arena.Spot(800, 0));
		_enemies[1]?.Place(_c.Enemies == 2 ? Arena.Spot(850, 220) : Away(1));
		_friend?.Place(_c.Friend ? Arena.Spot(60, -170) : Away(2));
		foreach (var e in _enemies) if (e != null) SetHealth(e.Pawn, _c.TheirHealth);
		if (Arena.Me is { } me) SetHealth(me, _c.MyHealth);
		_start = 800;
	}

	private static void SetHealth(CCitadelPlayerPawn who, int percent) => who.Health = Math.Max(1, who.GetMaxHealth() * percent / 100);

	public override void Tick(CCitadelPlayerPawn me) {
		foreach (var p in Puppets) if (p != null) p.LookAt = p == _friend ? _enemies[0]?.Pawn.EyePosition ?? default : me.EyePosition;
		if (_next > 0) {
			if (Now < _next) return;
			if (_done >= Turns) { me.Heal(9999); Finished = true; } else Ask();
			return;
		}
		if (_enemies[0] is not { } enemy) { Finished = true; return; }
		float far = Vector3.Distance(me.Position, enemy.Pawn.Position);
		if (far > _start + 260) Answer(false);
		else if (far < _start - 350) Answer(true);
		else if (Now - _askedAt > Think) { _done++; Feedback = $"Too slow! {Explain()}"; Fail("TOO SLOW", 4); Log("slow"); _next = Now + 4; }
	}

	private string Explain() {
		int sign = Math.Sign(_c.Sum);
		return $"{(sign > 0 ? "Fight" : "Run")}: {string.Join(" and ", _c.Reasons.Where(r => Math.Sign(r.Weight) == sign).OrderByDescending(r => Math.Abs(r.Weight)).Take(2).Select(r => r.Why))}.";
	}

	private void Answer(bool fight) {
		if (_next > 0) return;
		bool ok = fight == _c.Sum > 0;
		_done++;
		if (ok) _right++; else if (fight) _brave++; else _shy++;
		Feedback = $"{(ok ? "Good choice." : "Not this time.")} {Explain()}";
		if (ok) Good("GOOD CHOICE", 4); else Fail("NOT THIS TIME", 4);
		Log(fight ? "fight" : "run");
		_next = Now + 4;
	}

	private void Log(string what) { if (Drills.Testing) Drills.Log($"TEST choice {_done} {what} sum {_c.Sum}: {Feedback}"); }

	public override HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) {
		if (e.Info.Attacker?.EntityIndex == me.EntityIndex && _enemies.Any(p => p?.Pawn.EntityIndex == e.Entity.EntityIndex)) Answer(true);
		return HookResult.Stop; // nobody gets hurt, it is about the choice
	}

	public override void CleanUp() { foreach (var p in Puppets) p?.Leave(); _enemies[0] = _enemies[1] = _friend = null; }

	public override void TestPlay(Puppet me) {
		if (_enemies[0] is not { } enemy) return;
		me.LookAt = enemy.Pawn.Position + new Vector3(0, 0, 45);
		if (_next > 0 || Now - _askedAt < 0.7f || _done == 4) return; // once it can't decide
		bool fight = _done % 4 == 3 ? _c.Sum < 0 : _c.Sum > 0; // and sometimes it is wrong
		if (fight) me.Hold = InputButton.Attack; else me.WalkTo = Arena.Spot(-700, 0);
	}
}
