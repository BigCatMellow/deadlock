using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>Four items you have to press yourself. Something happens, and one of them is the answer. The first four times it says which.</summary>
internal sealed class ItemsDrill(Drills arena) : SceneDrill(arena) {
	private sealed record Item(string Id, string Name, string When, string What, string Icon);
	private static readonly Item[] Mine = [
		new("upgrade_health_nova", "HEALING NOVA", "YOU ARE LOW", "It heals you and everybody near you.", PlayHud.Icons.Heal),
		new("upgrade_metal_skin", "METAL SKIN", "THEY SHOOT AT YOU", "Bullets do nothing to you for a moment.", PlayHud.Icons.Shield),
		new("upgrade_cold_front", "COLD FRONT", "ONE RUNS AWAY", "It slows them, so they can't get away.", PlayHud.Icons.Slow),
		new("upgrade_self_bubble", "ETHEREAL SHIFT", "ABRAMS CHARGES", "Nothing can touch you for a moment.", PlayHud.Icons.Dodge)];
	private const float Window = 3;

	private readonly List<Fighter> _they = new();
	private readonly List<int> _plan = new();
	private int _what, _early;
	private float _at, _sum, _hitAt, _earlyAt;
	private bool _on;
	private readonly HashSet<string> _added = new();

	public override string Id => "items";
	public override string Title => _on ? Mine[_what].When : "WAIT FOR IT...";
	public override string Heading => "USE YOUR ITEMS";
	public override string Goal => "You get four items. Something happens: press the one that helps.\nLow: Healing Nova. Bullets: Metal Skin.\nSomebody runs: Cold Front. A charge: Ethereal Shift.";
	protected override int Scenes => 12;
	protected override string Facts => "";
	protected override string CardTitle => Heading;
	protected override (string, PlayHud.Tick) Line => (Title, PlayHud.Tick.Open);
	protected override PlayHud.Cue? Cue => _on && !Judged && _done < 4 ? new(Mine[_what].Icon, Mine[_what].Name) : null;
	public override string Words => $"{_right} of {_done} right{(_right > 0 ? $", {_sum / _right:F1} s to react" : "")}";
	public override bool CanHarder => false;
	public override IEnumerable<Puppet?> Puppets => _they.Select(f => f.Bot);
	private Vector3 Bench(int i) => Arena.Spot(1500, i * 300 - 150);

	public override void SetUp() { if (_they.Count == 0) foreach (var h in new[] { Heroes.Atlas, Heroes.Haze }) if (Fighter.Add(h, Enemy, Bench(_they.Count)) is { } f) _they.Add(f); }

	public override void Begin() {
		_plan.Clear(); _early = 0; _sum = 0; _earlyAt = 0;
		if (Arena.Me is { } me) foreach (var m in Mine) // in this order, so they keep their numbers. A new hero has none.
			if (!Has(m)) { if (me.AddItem(m.Id) == null) Drills.Log($"WARNING: no {m.Name}"); else _added.Add(m.Id); }
		while (_plan.Count < Scenes) { int[] four = [.. Enumerable.Range(0, Mine.Length).Where(i => Has(Mine[i]))]; if (four.Length == 0) { Finished = true; return; } if (!Drills.Testing) Random.Shared.Shuffle(four); _plan.AddRange(four); }
		base.Begin();
	}

	private bool Has(Item item) => Arena.Me is { } me && me.AbilityComponent.Abilities.Any(a => a.DesignerName == item.Id);
	private void Ready(CCitadelPlayerPawn me) { foreach (var a in me.AbilityComponent.Abilities) if (Mine.Any(m => m.Id == a.DesignerName)) a.ResetCooldown(); }

	protected override void Ask(CCitadelPlayerPawn me) {
		_what = _plan[_done]; _on = false; _at = Now + 1.5f + Random.Shared.NextSingle() * 2.5f;
		Arena.PutBack(); Ready(me);
		if (_done == 0 && _they.Count > 0) foreach (var a in _they[0].Pawn.AbilityComponent.Abilities) if (a.IsSignature) a.UpgradeBits |= 1; // not there yet when it is made
		for (int i = 0; i < _they.Count; i++) _they[i].Bench(Bench(i));
	}

	protected override void Play(CCitadelPlayerPawn me) {
		if (_they.Count < 2) { Drills.Log("WARNING: nobody to use items on"); Finished = true; return; }
		var (abrams, haze) = (_they[0], _they[1]);
		if (!_on) {
			foreach (var f in _they) f.Stand(me.EyePosition);
			if (Now < _at) return;
			_on = true; _at = Now;
			switch (_what) {
				case 0: SetHealth(me, 18); break;
				case 1: haze.Put(Arena.Spot(600, 120)); abrams.Put(Arena.Spot(600, -120)); break;
				case 2: haze.Put(Arena.Spot(220, 40), 25); break;
				case 3: abrams.Put(Arena.Spot(950, 0)); abrams.Pawn.ResetAllAbilityCooldowns(); break;
			}
			if (Drills.Testing) Drills.Log($"TEST items now {Mine[_what].Name}");
		}
		float t = Now - _at;
		if (_what == 1) foreach (var f in _they) f.Fight(me, 600, 15);
		else if (_what == 2) haze.Run(Arena.Spot(1500, 150), 280);
		else if (_what == 3) { abrams.Stand(me.EyePosition); abrams.Bot.Hold = t is > 0.8f and < 0.95f ? InputButton.Ability2 : 0; }
		if (t > Window) Judge(false, $"TOO LATE: {Mine[_what].Name}", Mine[_what].What, $"{Mine[_what].Name}: {Mine[_what].What}");
	}

	public override void On(ModifierEvent e, CCitadelPlayerPawn me) {
		if (Judged || e.Event is not (EModifierEvent.AbilityExecuted or EModifierEvent.AbilityCastStarted) || !By(e, me) || e.ReadEntity(4)?.DesignerName is not { } name) return;
		int i = Array.FindIndex(Mine, m => m.Id == name);
		if (i < 0) return;
		if (!_on) { if (Now > _at - 0.2f || Since < 0.3f || Now < _earlyAt + 1) return; _earlyAt = Now; _early++; Bad("TOO EARLY", PlayHud.Icons.Clock); _at = Now + 2; Drills.Later(300, () => { if (Arena.Me is { } p) Ready(p); }); return; }
		var m = Mine[_what];
		if (i == _what) { _sum += Now - _at; Judge(true, $"YES: {m.Name}", m.What); }
		else Judge(false, $"BETTER: {m.Name}", m.What, $"{m.Name}: {m.What}");
	}

	protected override void Rest(CCitadelPlayerPawn me) { for (int i = 0; i < _they.Count; i++) { _they[i].Stand(me.EyePosition); } }

	public override HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) {
		if (Judged) return HookResult.Stop;
		if (Drills.Testing && _on && e.Entity.EntityIndex == me.EntityIndex && Now > _hitAt + 0.5f) { _hitAt = Now; Drills.Log($"TEST items hit by {e.Info.Ability?.DesignerName ?? e.Info.Attacker?.DesignerName} for {e.Info.Damage:F0}"); }
		if (_on && _what == 3 && e.Entity.EntityIndex == me.EntityIndex && _they.Count > 0 && _they[0].Is(e.Info.Attacker)) Judge(false, $"TOO LATE: {Mine[3].Name}", "The charge had already hit you.", $"{Mine[3].Name}: press it when Abrams starts to run.");
		return Fatal(e, e.Entity) ? HookResult.Stop : HookResult.Continue; // you feel it, but it never ends the round
	}

	public override void CleanUp() {
		foreach (var f in _they) f.Bot.Leave();
		_they.Clear();
		if (Arena.Me is { } me) foreach (var m in Mine) if (_added.Contains(m.Id) && Has(m)) me.RemoveItem(m.Id);
		_added.Clear();
	}

	public override void TestPlay(Puppet me) {
		me.LookAt = Arena.Spot(600, 0) + new Vector3(0, 0, 60);
		if (!_on || Judged || Now - _at is not (> 0.5f and < 0.62f)) return;
		if (_done == 3) return; // too late, so Abrams really comes
		me.Hold = (InputButton)((ulong)InputButton.Item1 << (_done == 4 ? (_what + 1) % 4 : _what));
	}
}
