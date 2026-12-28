using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>
/// The other way round from the parry drill: this bot is good at parrying. Start a heavy punch, stop it with Fleetfoot, and punch again
/// while the bot has no parry. Now and then the bot waits, so always doing the same doesn't work.
/// </summary>
internal sealed class TrickDrill(Drills arena) : Drill(arena) {
	private const float Long = 60;
	private Puppet? _bot;
	private float _began, _swungAt = -99, _pressAt = -1, _parriedAt = -99;
	private int _landed, _caught, _wasted, _light;
	private bool _shoes, _waits;

	public override string Id => "trick";
	public override string Title => "FAKE A PUNCH";
	public override string Keys => "Hold melee for a heavy punch. Use Fleetfoot, your first item, to stop it halfway. When the bot has parried nothing, punch for real.";
	public override string Why => "A missed parry leaves them open for over 4 seconds. That is your free hit.";
	public override string Live => $"{_landed} landed, {Math.Max(0, Long - (Now - _began)):F0} s";
	public override float Score => _landed;
	public override string Big => $"{_landed} hits";
	public override string Words => $"{_landed} heavy punches landed, {_caught} parried, tricked it {_wasted} times";
	protected override (string, string, string)[] Numbers => [("TIME", $"{Math.Max(0, Long - (Now - _began)):F0}", BeatBar.Cream), ("LANDED", $"{_landed}", BeatBar.Green), ("PARRIED", $"{_caught}", BeatBar.Orange)];
	public override string Tip =>
		_light >= 3 ? "Hold melee longer. A short tap is only a light punch."
		: _caught >= 3 && _caught >= _landed ? "Stop the first punch halfway, every time."
		: _wasted > _landed + 1 ? "When it falls for the fake, punch right away." : "";
	public override IEnumerable<Puppet?> Puppets => [_bot];

	public override void SetUp() => _bot ??= Puppet.Add(Heroes.Haze, Enemy, Arena.Spot(170, 0));

	public override void Begin() {
		base.Begin();
		_bot?.Place(Arena.Spot(170, 0));
		_began = Now; _swungAt = -99; _pressAt = _parriedAt = -99; _landed = _caught = _wasted = _light = 0;
		if (Arena.Me is { } me) {
			// A new hero means a new body, without the shoes.
			_shoes = me.AbilityComponent.Abilities.Any(a => a.DesignerName.Contains("fleetfoot")) || me.AddItem("upgrade_fleetfoot_boots") != null;
			if (!_shoes) Drills.Log("WARNING: no Fleetfoot");
		}
	}

	public override void Tick(CCitadelPlayerPawn me) {
		if (_bot is not { } b) return;
		if (Now - _began > Long) { b.Hold = 0; Finished = true; return; }
		b.LookAt = me.EyePosition;
		if (b.Pawn.Health < b.Pawn.GetMaxHealth()) b.Pawn.Heal(9999);
		var gap = b.Pawn.Position - me.Position;
		b.WalkTo = Flat(gap) > 260 && Now - _swungAt > 2 ? me.Position + Vector3.Normalize(gap with { Z = 0 }) * 170 : null;
		b.Hold = _pressAt > 0 && Now > _pressAt && Now < _pressAt + 0.12f ? ParryDrill.ParryButton : 0;
		if (_pressAt > 0 && Now > _pressAt + 0.95f) { // it pressed, and nothing came
			if (_parriedAt < _pressAt) { _wasted++; Feedback = "It fell for it! Punch now!"; Tell(PlayHud.Icons.Punch, "PUNCH NOW", 2.5f); if (Drills.Testing) Drills.Log("TEST trick wasted"); }
			_pressAt = -1;
		}
		// Your shoes are ready again for the next try. In a real game they take a while.
		if (Now - _swungAt > 1.5f) foreach (var a in me.AbilityComponent.Abilities) if (a.DesignerName.Contains("fleetfoot")) a.ResetCooldown();
	}

	public override void On(ModifierEvent e, CCitadelPlayerPawn me) {
		if (_bot is not { } b) return;
		if (e.Event == EModifierEvent.MeleeAttackStarted && By(e, me)) {
			_swungAt = Now;
			if (_pressAt < 0 && b.Pawn.AbilityComponent.Abilities.FirstOrDefault(a => a.AbilitySlot == EAbilitySlot.Innate3) is { } parry && !parry.IsOnCooldown) {
				_waits = Random.Shared.Next(4) == 0;
				_pressAt = Now + (_waits ? 0.46f : 0.24f + Random.Shared.NextSingle() * 0.08f);
			}
		}
		else if (e.Event == EModifierEvent.ParrySuccess && By(e, b.Pawn)) {
			_parriedAt = Now; _caught++; Bad(_waits ? "IT WAITED" : "PARRIED", PlayHud.Icons.Parry);
			Feedback = _waits ? "Parried! It waited this time." : "Parried! It saw that coming. Stop the first one halfway.";
			if (Drills.Testing) Drills.Log("TEST trick parried");
		}
	}

	public override HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) {
		if (e.Entity.EntityIndex == me.EntityIndex) return HookResult.Stop;
		if (e.Entity.EntityIndex == _bot?.Pawn.EntityIndex && e.Info.CitadelDamageType == ECitadelDamageType.Melee) {
			if (Now - _swungAt > 0.45f) { _landed++; Feedback = "Landed!"; Told(); Good("LANDED"); if (Drills.Testing) Drills.Log("TEST trick landed"); }
			else { _light++; Feedback = "That was a light punch. Hold the key for a heavy one."; Bad("TOO LIGHT", PlayHud.Icons.Punch); }
		}
		return HookResult.Continue;
	}

	public override void CleanUp() { _bot?.Leave(); _bot = null; }

	public override void TestPlay(Puppet me) {
		me.LookAt = _bot?.Pawn.EyePosition ?? default;
		if (_bot != null && Vector3.Distance(me.Pawn.Position, _bot.Pawn.Position) > 200) me.WalkTo = _bot.Pawn.Position;
		float t = (Now - _began) % 6;
		bool fake = (int)((Now - _began) / 6) % 3 != 2;
		me.Hold = t is > 0.5f and < 0.76f || fake && t is > 1.5f and < 1.9f ? InputButton.Weapon1 : 0;
		if (fake && t is > 0.83f and < 0.93f) me.Hold |= InputButton.Item1;
	}
}
