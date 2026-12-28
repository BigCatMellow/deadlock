using System.Numerics;
using DeadworksManaged.Api;
using DeadworksManaged.Game;

namespace OrbTrainer;

/// <summary>A hero that dodges like a player. Hit it enough and it pops up somewhere else. One minute.</summary>
internal sealed class AimDrill(Drills arena) : Drill(arena) {
	private const float Round = 60, Enough = 120; // damage until it moves on: about 3 seconds of good shooting

	private static readonly SchemaAccessor<int> _group = new("CTakeDamageInfo"u8, "m_iHitGroupId"u8);
	private Puppet? _target;
	private Vector3 _base;
	private float _ends, _turnAt, _hurt, _side;
	private int _down, _bullets, _hits, _bodyHits, _heads;

	public override string Id => "aim";
	public override string Title => "HIT THE TARGET";
	public override string Keys => "Keep your aim on it while it dodges.";
	public override string Why => "Go for the head: it does more damage.";
	public override string Live => $"{Math.Max(0, _ends - Now):F0} s   {_down} down";
	private int Accuracy => _bullets == 0 ? 0 : Math.Min(100, 100 * _hits / _bullets);
	public override float Score => Accuracy;
	public override string Words => $"{Accuracy}% hit, {Percent(_heads, _heads + _bodyHits)} of hits to the head, {_down} down";
	protected override (string, string, string)[] Numbers => [("TIME", $"{Math.Max(0, _ends - Now):F0}", BeatBar.Cream), ("DOWN", $"{_down}", BeatBar.Green), ("ON TARGET", $"{Accuracy}%", BeatBar.Cream)];
	public override string Tip =>
		Accuracy < 30 ? "Get your aim on it first, then shoot."
		: _heads < 0.2f * (_heads + _bodyHits) ? "Aim a bit higher. The head takes more damage."
		: _down < 3 ? "Keep shooting while it dodges. Follow its middle." : "";
	public override IEnumerable<Puppet?> Puppets => [_target];

	public override void SetUp() => _target ??= Puppet.Add(Heroes.Haze, Enemy, Arena.Spot(700, 0));

	public override void Begin() {
		base.Begin();
		_ends = Now + Round;
		_down = _bullets = _hits = _bodyHits = _heads = 0;
		Move();
	}

	private void Move() {
		_hurt = 0;
		_base = Arena.Spot(Random.Shared.Next(450, 1300), 0);
		float reach = 0.45f * Vector3.Distance(_base, Arena.Home);
		_base = Arena.Spot(Vector3.Distance(_base, Arena.Home), (Random.Shared.NextSingle() * 2 - 1) * reach);
		_target?.Place(_base);
		_turnAt = 0;
	}

	public override void Tick(CCitadelPlayerPawn me) {
		if (_target is not { } t) return;
		if (Now > _ends) { t.WalkTo = null; Finished = true; return; }
		if (_hurt >= Enough) { _down++; Feedback = "Got it! Find the next one."; Move(); }
		if (Now > _turnAt) { // like a player: changes direction at odd moments, and jumps or ducks now and then
			_turnAt = Now + 0.35f + Random.Shared.NextSingle() * 0.9f;
			_side = _side > 0 ? -Random.Shared.Next(120, 320) : Random.Shared.Next(120, 320);
			t.Hold = Random.Shared.Next(6) switch { 0 => MoveWatch.JumpKeys, 1 => InputButton.Duck, _ => 0 };
		}
		else if (t.Hold == MoveWatch.JumpKeys && _turnAt - Now < 0.25f) t.Hold = 0;
		t.WalkTo = _base + Arena.Turn(new Vector3(0, _side, 0));
		t.LookAt = me.EyePosition;
		if (t.Pawn.Health < t.Pawn.GetMaxHealth()) t.Pawn.Heal(9999);
	}

	public override void On(ModifierEvent e, CCitadelPlayerPawn me) {
		if (Finished || !By(e, me)) return;
		if (e.Event == EModifierEvent.BulletCreated) _bullets++;
		else if (e.Event == EModifierEvent.BulletHit && e.Target?.EntityIndex == _target?.Pawn.EntityIndex) _hits++;
	}

	public override HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) {
		if (e.Entity.EntityIndex == me.EntityIndex) return HookResult.Stop;
		if (e.Entity.EntityIndex != _target?.Pawn.EntityIndex || e.Info.Attacker?.EntityIndex != me.EntityIndex) return HookResult.Continue;
		_hurt += e.Info.Damage;
		if (e.Info.CitadelDamageType != ECitadelDamageType.Bullet) return HookResult.Continue;
		if ((Schema.HitGroup_t)_group.Get(e.Info.Handle) is Schema.HitGroup_t.HITGROUP_HEAD or Schema.HitGroup_t.HITGROUP_HEAD_NO_RESIST) { _heads++; Feedback = "Headshot!"; Good("HEADSHOT", 0.6f); }
		else _bodyHits++;
		return HookResult.Continue;
	}

	public override void CleanUp() { _target?.Leave(); _target = null; }

	public override void TestPlay(Puppet me) {
		if (_target is not { } t) return;
		me.LookAt = t.Pawn.EyePosition - new Vector3(0, 0, (int)(Now / 4) % 3 == 0 ? 0 : 30);
		if ((int)(Now / 2) % 5 == 0) me.LookAt += new Vector3(0, 0, 200); // some misses
		me.Hold = Now % 4 > 3.2f ? InputButton.Reload : InputButton.Attack;
	}
}
