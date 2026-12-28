using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>
/// A big hero walks up to you and swings a heavy punch when you least expect it. Ten turns. With fakes on, it does what players do
/// with the Fleetfoot item: using it in the middle of a punch cancels the punch. Sometimes
/// nothing comes after that. Sometimes a second punch follows a beat later, and lands just after a parry of the first has run out.
/// </summary>
internal sealed class ParryDrill(Drills arena) : Drill(arena) {
	private const int Punches = 10;
	private const float Reach = 170;
	/// <summary>The melee button, and the one for parry (it doubles as "use held item").</summary>
	private const InputButton Punch = InputButton.Weapon1;
	public const InputButton ParryButton = InputButton.AbilityHeld;

	private enum Kind { Real, Fake, FakeThenReal }
	public bool Fakes = Environment.GetEnvironmentVariable("PRACTICE_FAKES") == "on";
	private readonly Kind[] _plan = new Kind[Punches];
	private float _cancelAt, _againAt;
	private int _fooled;
	private bool _shoes;
	private Kind Turn => _done < Punches ? _plan[_done] : Kind.Real;

	private Puppet? _boxer;
	private int _done, _parried;
	private float _swingAt, _swungAt = -1, _parryAt = -1, _hitAt = -99, _reactionSum;
	private bool _early;
	private int _tooEarly;

	public override string Id => Fakes ? "fakes" : "parry";
	public override string Title => Fakes ? "PARRY, BUT WATCH FOR FAKES" : "PARRY THE PUNCH";
	protected override string CardTitle => Fakes ? "PARRY OR FAKE?" : Title;
	public override string Keys => Fakes ? "Wait a moment. If the punch keeps coming, parry." : "When it winds up, parry.";
	public override string Why => Fakes ? "Some punches stop halfway. Some stop and a second one follows. Don't waste your parry on the fake." : "A parry stuns the enemy. Too early and you have to wait before you can try again.";
	public override string Live => $"{_parried} of {_done}";
	public override float Score => _done == 0 ? 0 : 100f * _parried / _done;
	public override string Words => Fakes ? $"{_parried} of {_done} right, fooled {_fooled} times" : $"{_parried} of {_done} parried{(_parried > 0 ? $", {_reactionSum / _parried:F2} s to react" : "")}";
	protected override (string, string, string)[] Numbers => [("RIGHT", $"{_parried}", BeatBar.Green), ("WRONG", $"{_done - _parried}", BeatBar.Orange), ("TO GO", $"{Punches - _done}", BeatBar.Cream)];
	public override string Tip =>
		Fakes && _fooled >= 2 ? "Wait a moment longer. A real punch keeps coming."
		: _tooEarly >= 2 ? "Wait until the arm goes back, then parry."
		: _parried < 8 ? "Parry as soon as the arm goes back." : "";
	public override string Big => $"{_parried} OF {_done} RIGHT";
	public override bool CanHarder => !Fakes;
	public override bool Harder() { if (Fakes) return false; Fakes = true; return true; }
	public override IEnumerable<Puppet?> Puppets => [_boxer];

	public override void SetUp() => _boxer ??= Puppet.Add(Heroes.Atlas, Enemy, Arena.Spot(300, 0));

	public override void Begin() {
		base.Begin();
		_boxer?.Place(Arena.Spot(300, 0));
		for (int i = 0; i < Punches; i++) _plan[i] = !Fakes ? Kind.Real : i < 5 ? Kind.Real : i < 8 ? Kind.Fake : Kind.FakeThenReal;
		Random.Shared.Shuffle(_plan);
		_fooled = _tooEarly = 0;
		_done = _parried = 0; _reactionSum = 0; _hitAt = -99;
		Wait(1);
	}

	private void Wait(float least) {
		_swingAt = Now + least + Random.Shared.NextSingle() * 2.5f;
		_swungAt = _parryAt = -1; _early = false;
		_cancelAt = 0.3f + Random.Shared.NextSingle() * 0.08f; // seconds into the punch
		_againAt = _cancelAt + 0.25f + Random.Shared.NextSingle() * 0.15f;
		if (_boxer is { } b) {
			b.Hold = 0;
			foreach (var a in b.Pawn.AbilityComponent.Abilities) a.ResetCooldown(); // Fleetfoot ready for the next fake
		}
		Arena.Me?.AbilityComponent.Abilities.FirstOrDefault(a => a.AbilitySlot == EAbilitySlot.Innate3)?.ResetCooldown();
	}

	public override void Tick(CCitadelPlayerPawn me) {
		if (_boxer is not { } b) return;
		b.LookAt = me.EyePosition;
		if (Fakes && !_shoes && b.Pawn.HeroID == Heroes.Atlas) _shoes = b.Pawn.AddItem("upgrade_fleetfoot_boots") != null;
		var gap = b.Pawn.Position - me.Position;
		float far = new Vector2(gap.X, gap.Y).Length();
		b.WalkTo = _swungAt < 0 && far > Reach + 30 ? me.Position + Vector3.Normalize(gap with { Z = 0 }) * Reach : null;
		if (me.Health < me.GetMaxHealth()) me.Heal(9999);
		if (b.Pawn.Health < b.Pawn.GetMaxHealth()) b.Pawn.Heal(9999);
		if (_done >= Punches) { b.Hold = 0; if (Now > _swingAt) Finished = true; return; }
		if (_swungAt < 0) {
			if (Now > _swingAt && far < Reach + 80) b.Hold = Punch;
			if (Now > _swingAt + 3 && far < Reach + 80) Wait(0.5f); // something kept it from swinging
		}
		else if (Turn != Kind.Real && Now < _swungAt + (Turn == Kind.Fake ? 1.2f : 1.9f)) {
			float t = Now - _swungAt;
			// Melee has to be held for a moment, or it becomes a light punch.
			b.Hold = t < 0.24f || Turn == Kind.FakeThenReal && t > _againAt && t < _againAt + 0.4f ? Punch : 0;
			if (t > _cancelAt && t < _cancelAt + 0.1f) b.Hold |= InputButton.Item1;
		}
		else if (Turn == Kind.Fake) {
			_done++;
			if (_parryAt < 0 && !_early) { _parried++; Feedback = "Good! That was a fake, and you didn't fall for it."; Good("FAKE! WELL WAITED", 2); Say("ignored"); }
			else { _fooled++; Feedback = "Fooled! It stopped halfway. Now you'd have to wait before you can parry again."; Fail("FOOLED"); Say("fooled"); }
			Wait(1);
		}
		else if (Now > _swungAt + 2.2f) { Feedback = "It missed you. Stay close, that one didn't count."; Tell(PlayHud.Icons.Go, "MOVE CLOSER", 1.5f); Wait(1); }
	}

	public override void On(ModifierEvent e, CCitadelPlayerPawn me) {
		if (_boxer is not { } b || _done >= Punches && Now > _hitAt + 0.5f) return;
		if (e.Event == EModifierEvent.MeleeAttackStarted && _swungAt < 0 && b.Hold == Punch && By(e, b.Pawn)) _swungAt = Now;
		else if (e.Event == EModifierEvent.AbilityExecuted && By(e, me) && e.ReadEntity(4)?.DesignerName == "citadel_ability_melee_parry") {
			if (Now - _hitAt < 0.5f && _swungAt < 0) { Feedback = $"Too late by {Now - _hitAt:F2} s. Press as soon as it winds up."; }
			else if (_swungAt < 0) { if (!_early) _tooEarly++; _early = true; Feedback = "Too early! Wait until it winds up."; Bad("TOO EARLY", PlayHud.Icons.Clock); }
			else if (_parryAt < 0) _parryAt = Now;
		}
		else if (e.Event == EModifierEvent.ParrySuccess && By(e, me) && _swungAt > 0) {
			float took = Math.Max(0, (_parryAt < 0 ? Now : _parryAt) - _swungAt);
			_reactionSum += took;
			Feedback = Turn == Kind.Real || !Fakes ? $"Parried! {took:F2} s" : "Parried the real one! Well waited.";
			Good("PARRIED", 2);
			_done++; _parried++;
			Say("parried");
			Wait(3); // it is stunned for a while
		}
	}

	public override HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) {
		if (e.Entity.EntityIndex != me.EntityIndex) return HookResult.Continue;
		if (_swungAt < 0 || e.Info.Attacker?.EntityIndex != _boxer?.Pawn.EntityIndex || e.Info.CitadelDamageType != ECitadelDamageType.Melee) return HookResult.Stop;
		bool second = Turn == Kind.FakeThenReal, tricked = second && _parryAt > 0;
		if (tricked) _fooled++;
		if (Drills.Testing && Turn == Kind.Fake) Drills.Log("WARNING: a fake punch landed");
		_done++;
		_hitAt = Now;
		Feedback = tricked ? "Fooled! You parried the fake, and the real punch came right after." : second ? "Hit! That was a fake with a real one behind it." : _early ? "You parried too early, so you couldn't parry this one." : "Hit! Press as soon as it winds up.";
		Fail(tricked ? "FOOLED" : second ? "SECOND PUNCH HIT YOU" : _early ? "PARRIED TOO EARLY" : "TOO LATE");
		Say(tricked ? "tricked" : _early ? "early" : "hit");
		Wait(1.2f);
		return HookResult.Continue; // you feel it, and are healed at once
	}

	private void Say(string what) { if (Drills.Testing) Drills.Log($"TEST punch {_done} {what}: {Feedback} ({_plan[_done - 1]}, cancel {_cancelAt:F2}, parry {(_parryAt < 0 ? -1 : _parryAt - _swungAt):F2}, end {Now - _swungAt:F2})"); }

	public override void CleanUp() { _boxer?.Leave(); _boxer = null; _shoes = false; }

	public override void TestPlay(Puppet me) {
		me.LookAt = _boxer?.Pawn.EyePosition ?? default;
		if (Fakes) { // half the time it knows better
			float press = (Turn, _done % 2) switch { (Kind.Real, _) => 0.42f, (Kind.Fake, 0) => 99, (Kind.FakeThenReal, 0) => 0.9f, _ => 0.2f };
			me.Hold = _swungAt > 0 && Now > _swungAt + press && Now < _swungAt + press + 0.15f ? ParryButton : 0;
			return;
		}
		me.Hold = (_done % 5) switch {
			1 => _swungAt < 0 && _swingAt - Now is > 0.5f and < 0.6f ? ParryButton : 0, // too early on purpose
			2 => Now - _hitAt is > 0.1f and < 0.2f ? ParryButton : 0,
			3 => _swungAt < 0 && Now - _hitAt is > 0.1f and < 0.2f || _swungAt > 0 && Now > _swungAt + 0.3f ? ParryButton : 0, // too late for the one before
			_ => _swungAt > 0 && Now > _swungAt + 0.3f ? ParryButton : 0,
		};
	}
}
