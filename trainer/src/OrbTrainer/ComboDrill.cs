using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>Your hero's starter combo on a dummy that never dies, step by step, with a clock. Five times is a round.</summary>
internal sealed class ComboDrill(Drills arena) : Drill(arena) {
	private const int Times = 5;
	private const float TooSlow = 8, Away = 280;

	private Puppet? _dummy;
	private Combo _combo = Combo.For(default);
	private Heroes _hero;
	private int _step, _count, _tried, _wrong, _slow;
	private float _last;
	private float _startedAt = -1, _lastAt, _againAt, _sum, _best;

	public override string Id => "combo";
	public override string Title => _againAt > 0 ? "NICE!" : _combo.Step(_step);
	public override string Keys => _againAt > 0 ? "Again from the start..." : _combo.How(_step);
	public override string Why => string.Join("  >  ", Enumerable.Range(0, _combo.Steps.Length).Select(i => i < _step ? "(done)" : _combo.Step(i)));
	public override string Live => $"{_count} / {Times}";
	public override float Score => _count == 0 ? 0 : _sum / _count;
	public override string Words => $"{_hero.ToDisplayName()}: {Score:F1} s on average, best {_best:F1} s";
	public override bool LowIsGood => true;
	public override string Big => $"{Score:F1} SECONDS";
	public override string Heading => "HERO COMBO";
	public override string Goal { get { var c = Arena.Me is { } me ? Combo.For(me.HeroID) : _combo; return string.Join(", then ", Enumerable.Range(0, c.Steps.Length).Select(c.Step)); } }
	protected override string CardTitle => "HERO COMBO";
	protected override (string, PlayHud.Tick) Line => ($"STEP {_step + 1} OF {_combo.Steps.Length}{(char.IsDigit(_combo.Steps[_step]) ? $": ABILITY {_combo.Steps[_step]}" : "")}", PlayHud.Tick.Open);
	/// <summary>What to do next: here that is all you need to know.</summary>
	protected override PlayHud.Cue? Cue => _againAt > 0 ? null : new(_combo.Steps[_step] switch { 'g' => PlayHud.Icons.Ammo, 'm' => PlayHud.Icons.Punch, _ => PlayHud.Icons.Cast }, _combo.Step(_step), $"{_step}");
	protected override (string, string, string)[] Numbers => [("DONE", $"{_count}/{Times}", BeatBar.Green), ("LAST", _last > 0 ? $"{_last:F1}" : "-", BeatBar.Cream), ("BEST", _best > 0 ? $"{_best:F1}" : "-", BeatBar.Cream)];
	public override string Tip =>
		_wrong >= 2 ? "Say the order out loud before you start."
		: _slow >= 1 ? "Don't stop halfway. Do the next step right away."
		: _count > 0 && _sum / _count > _best * 1.3f ? "Do it the same way every time, like your best one." : "";
	public override IEnumerable<Puppet?> Puppets => [_dummy];

	public override void SetUp() => _dummy ??= Puppet.Add(Heroes.Atlas, Enemy, Arena.Spot(Away, 0));

	public override void Begin() {
		base.Begin();
		_count = _wrong = _slow = 0; _sum = _best = _last = 0;
		Again();
	}

	private void Again() {
		_step = 0; _startedAt = -1; _againAt = 0; _tried++;
		_dummy?.Place(Arena.Spot(Away, 0));
		Arena.PutBack();
		Arena.Me?.ResetAllAbilityCooldowns();
	}

	public override void Tick(CCitadelPlayerPawn me) {
		if (me.HeroID != _hero) { _hero = me.HeroID; _combo = Combo.For(_hero); _count = 0; _sum = _best = 0; Again(); }
		if (_dummy is { } d) {
			d.LookAt = me.EyePosition;
			if (d.Pawn.Health < d.Pawn.GetMaxHealth()) d.Pawn.Heal(9999);
		}
		if (_againAt > 0) {
			if (Now < _againAt) return;
			if (_count >= Times) { Finished = true; return; }
			Again();
		}
		else if (_startedAt > 0 && Now - _lastAt > TooSlow) { _slow++; Feedback = "Too long a wait. From the start!"; Fail("TOO SLOW. START OVER"); Again(); }
	}

	private void Did(char what) {
		if (_againAt > 0 || Finished) return;
		if (_combo.Steps[_step] == what) {
			if (_step == 0) _startedAt = Now;
			_lastAt = Now;
			if (Drills.Testing) Drills.Log($"TEST step {_hero} {what}");
			Feedback = "Good!";
			if (++_step < _combo.Steps.Length) return;
			_step--;
			float time = Now - _startedAt;
			_count++; _sum += time; _last = time;
			Good($"{time:F1} SECONDS", 2);
			if (_best == 0 || time < _best) _best = time;
			Feedback = $"Whole combo in {time:F1} s!";
			if (Drills.Testing) Drills.Log($"TEST combo {_hero} done in {time:F1}");
			_againAt = Now + 2;
		}
		// Shooting in between is fine. So is an ability you already used: many send their signal twice.
		else if (char.IsDigit(what) && !_combo.Steps[.._step].Contains(what)) {
			Feedback = $"That was {_combo.Names[what - '1']}. First: {_combo.Step(0)}.";
			_wrong++; Fail("WRONG. START OVER");
			if (Drills.Testing) Drills.Log($"TEST wrong {_hero} {what}");
			Again();
		}
	}

	public override void On(ModifierEvent e, CCitadelPlayerPawn me) {
		if (e.Event is not (EModifierEvent.AbilityExecuted or EModifierEvent.AbilityCastStarted) || !By(e, me) || e.ReadEntity(4) is not { } ability) return;
		for (int i = 0; i < 4; i++)
			if (me.GetAbilityBySlot((EAbilitySlot)i)?.EntityIndex == ability.EntityIndex) Did((char)('1' + i));
	}

	public override HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) {
		if (e.Entity.EntityIndex == me.EntityIndex) return e.Info.Attacker?.EntityIndex == me.EntityIndex ? HookResult.Continue : HookResult.Stop;
		if (e.Entity.EntityIndex == _dummy?.Pawn.EntityIndex && e.Info.Attacker?.EntityIndex == me.EntityIndex) {
			if (e.Info.Ability?.DesignerName == "citadel_ability_hold_melee") Did('m');
			else if (e.Info.CitadelDamageType == ECitadelDamageType.Bullet) Did('g');
		}
		return HookResult.Continue;
	}

	public override void CleanUp() { _dummy?.Leave(); _dummy = null; }

	/// <summary>For the test that goes through all heroes.</summary>
	internal int Done => _count;
	internal string At => $"step {_step + 1} of {_combo.Steps}";

	private float _pressAt;
	private int _pressed = -1;
	public override void TestPlay(Puppet me) {
		me.Hold = 0;
		if (_dummy is not { } d || _againAt > 0) { _pressed = -1; return; }
		me.LookAt = d.Pawn.EyePosition - new System.Numerics.Vector3(0, 0, 35);
		if (_pressed != _step + _tried * 10) { _pressed = _step + _tried * 10; _pressAt = Now + (_step == 0 ? 0.8f : 0.5f); }
		float t = Now - _pressAt;
		if (t < 0) return;
		char now = _combo.Steps[_step];
		if (_tried == 3 && _step == 1) now = _combo.Steps.Last(char.IsDigit); // a wrong one on purpose
		me.WalkTo = System.Numerics.Vector3.Distance(d.Pawn.Position, me.Pawn.Position) > 110 && (now == 'm' || t > 1.5f) ? d.Pawn.Position : null;
		float beat = t % 1.6f; // press, then fire, as some abilities want aiming first. Again and closer if nothing happened.
		me.Hold = now switch {
			'g' => InputButton.Attack,
			'm' => beat < 0.1f ? InputButton.Weapon1 : 0,
			_ => beat < 0.15f || beat is > 0.6f and < 1.1f && t > 1.6f ? (InputButton)((ulong)InputButton.Ability1 << (now - '1')) : beat is > 0.35f and < 0.5f ? InputButton.Attack : 0,
		};
	}
}
