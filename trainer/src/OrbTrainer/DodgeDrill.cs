using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>
/// One enemy uses one big ability at you, at an odd moment. Ten turns. Like a real player it aims once and can't change its mind.
/// Half the time it aims ahead of where you are running. Everything in the list was tried with bots: standing still gets hit,
/// a dash to the side at 0.3 seconds doesn't.
/// </summary>
internal sealed class DodgeDrill(Drills arena) : Drill(arena) {
	/// <summary>Flight is how long it takes to arrive from that distance.</summary>
	private sealed record Threat(Heroes Hero, int Slot, float From, float Flight, string Name, string How);
	private static readonly Threat[] All = [
		new(Heroes.Atlas, 1, 950, 1.2f, "Shoulder Charge", "He runs in a line. Dash to the side, not back."),
		new(Heroes.Yamato, 0, 650, 1.4f, "Power Slash", "She stands and charges a slash. Step out of the line before she lets go."),
		new(Heroes.Viscous, 3, 950, 2f, "Goo Ball", "The big ball turns slowly. Wait, then dash to the side."),
		new(Heroes.Synth, 1, 950, 1.5f, "Flying Cloak", "The cloak flies in a line. Dash to the side."),
		new(Heroes.Orion, 3, 650, 2.7f, "Guided Owl", "The owl is slow. Get out of its path, or behind a wall."),
		new(Heroes.Astro, 3, 650, 0.7f, "Spirit Lasso", "She throws a rope. It is quick, so dash to the side at once."),
		new(Heroes.Chrono, 0, 350, 0.8f, "Pulse Grenade", "It pulses where it lands. Get away from that spot."),
		new(Heroes.Synth, 0, 950, 0.7f, "Barrage", "Several shots in the same place. Keep moving to one side."),
		new(Heroes.Bebop, 2, 900, 0.3f, "Hook", "Too fast to wait for. Keep changing direction, so he can't guess where you go."),
	];
	public static string Known => string.Join(", ", All.Select(t => t.Hero.ToDisplayName().ToLowerInvariant()).Distinct());
	private const int Turns = 10;

	private readonly Dictionary<Heroes, Puppet> _bots = new();
	private readonly HashSet<Heroes> _ready = new();
	private Heroes? _only = Find(Environment.GetEnvironmentVariable("PRACTICE_ENEMY") ?? "");
	private readonly List<Threat> _plan = new();
	private Threat _t = All[0];
	private int _done, _dodged, _tries;
	private float _castAt, _wentAt = -1, _next;
	private bool _hit;
	private Vector3 _aim, _from;
	private readonly Dictionary<string, int> _hitBy = new();

	public override string Id => "dodge";
	public override string Title => _t.Name.ToUpperInvariant();
	public override string Keys => _t.How;
	public override string Why => $"{_t.Hero.ToDisplayName()} is about to use it. Walk out of the way, or dash.";
	public override string Live => $"{_dodged} of {_done}";
	public override float Score => _done == 0 ? 0 : 100f * _dodged / _done;
	public override string Words => $"Dodged {_dodged} of {_done}{(_hitBy.Count > 0 ? $". Watch out for {_hitBy.MaxBy(h => h.Value).Key}" : "")}";
	public override string Heading => "DODGE SCHOOL";
	public override string Goal => "Somebody attacks you. Get out of the way: walk or dash.";
	protected override string CardTitle => _t.Hero.ToDisplayName();
	protected override (string, PlayHud.Tick) Line => (Title, PlayHud.Tick.Open);
	protected override string Top => _t.How;
	protected override (string, string, string)[] Numbers => [("DODGED", $"{_dodged}", BeatBar.Green), ("HIT", $"{_done - _dodged}", BeatBar.Orange), ("TO GO", $"{Turns - _done}", BeatBar.Cream)];
	public override string Big => $"DODGED {_dodged} OF {_done}";
	public override string Tip => _hitBy.Count == 0 ? "" : _hitBy.MaxBy(h => h.Value).Key is var worst ? $"{worst}: {All.First(t => t.Name == worst).How}" : "";
	public override IEnumerable<Puppet?> Puppets => _bots.Values;

	private static Heroes? Find(string name) => name.Length < 2 ? null :
		All.Where(t => t.Hero.ToString().Equals(name, StringComparison.OrdinalIgnoreCase) || t.Hero.ToDisplayName().Contains(name, StringComparison.OrdinalIgnoreCase)).Select(t => (Heroes?)t.Hero).FirstOrDefault();

	public static IEnumerable<Heroes> Attackers => All.Select(t => t.Hero).Distinct();
	/// <summary>Before it starts: who attacks. Null is all of them.</summary>
	public void Only(Heroes? hero) => _only = hero;

	/// <summary>One enemy, or "mixed" for all of them.</summary>
	public bool Choose(string name) {
		var hero = Find(name);
		if (hero == null && !name.Equals("mixed", StringComparison.OrdinalIgnoreCase)) return false;
		_only = hero;
		SetUp();
		return true;
	}

	/// <summary>The server has room for about seven. Mixed takes six of them, a different six each time you start.</summary>
	private readonly HashSet<Heroes> _team = new();
	private void PickTeam() {
		var all = All.Select(t => t.Hero).Distinct().ToArray();
		if (_only is { } one) { if (_team.Contains(one)) return; _team.Clear(); _team.Add(one); return; }
		if (_team.Count > 1) return;
		_team.Clear();
		Random.Shared.Shuffle(all);
		_team.UnionWith(all.Where(h => h != Heroes.Bebop).Take(5).Append(Heroes.Bebop)); // his hook is the one everybody meets
	}

	private Vector3 Bench(int i) => Arena.Spot(1450, (i - 4) * 110);

	/// <summary>They all wait at the back, so nobody has to join in the middle of a round.</summary>
	public override void SetUp() {
		PickTeam();
		foreach (var (hero, bot) in _bots.Where(b => !_team.Contains(b.Key)).ToArray()) { bot.Leave(); _bots.Remove(hero); _ready.Remove(hero); }
		int i = 0;
		foreach (var hero in _team) {
			if (!_bots.ContainsKey(hero) && Puppet.Add(hero, Enemy, Bench(i)) is { } bot) _bots[hero] = bot;
			i++;
		}
	}

	public override void Begin() {
		base.Begin();
		_done = _dodged = 0; _hitBy.Clear(); _plan.Clear();
		var can = All.Where(t => _only == null ? _bots.ContainsKey(t.Hero) : t.Hero == _only).ToArray();
		while (_plan.Count < Turns) { Random.Shared.Shuffle(can); _plan.AddRange(can); }
		Turn();
	}

	private void Turn() {
		_t = _plan[_done]; _tries = 0;
		Place();
	}

	private void Place() {
		SendBack();
		_wentAt = -1; _hit = false; _next = 0;
		_castAt = Now + 1.3f + Random.Shared.NextSingle() * 2.5f;
		if (Arena.Me is not { } me || !_bots.TryGetValue(_t.Hero, out var bot)) return;
		if (Vector3.Distance(me.Position, Arena.Home) > 350) Arena.PutBack();
		_from = Arena.Spot(_t.From, (Random.Shared.NextSingle() - 0.5f) * _t.From * 0.5f);
		bot.Place(_from);
		if (_ready.Add(_t.Hero)) foreach (var a in bot.Pawn.AbilityComponent.Abilities) if (a.IsSignature) a.UpgradeBits |= 1;
		bot.Pawn.ResetAllAbilityCooldowns();
	}

	private void SendBack() {
		int i = 0;
		foreach (var bot in _bots.Values) { bot.Hold = 0; bot.LookAt = Arena.Home; var at = Bench(i++); if (Vector3.Distance(bot.Pawn.Position, at) > 60) bot.Place(at); }
	}

	public override void Idle() => SendBack();

	public override void Tick(CCitadelPlayerPawn me) {
		if (!_bots.TryGetValue(_t.Hero, out var bot)) { Drills.Log($"WARNING: no {_t.Hero}"); Finished = true; return; }
		if (bot.Pawn.Health < bot.Pawn.GetMaxHealth()) bot.Pawn.Heal(9999);
		if (_next > 0) { // time to read what happened
			bot.Hold = 0;
			if (Now < _next) return;
			if (_done >= Turns) Finished = true; else Turn();
			return;
		}
		float t = Now - _castAt;
		// It walks after you a bit, so the distance stays right.
		if (t < 0) { float far = Vector3.Distance(me.Position, bot.Pawn.Position); bot.WalkTo = far > _t.From + 80 ? me.Position : null; }
		else bot.WalkTo = null;
		if (_wentAt < 0) {
			var v = me.AbsVelocity with { Z = 0 };
			_aim = me.Position + v * (_done % 2 == 0 ? _t.Flight * 0.8f : 0) + new Vector3(0, 0, 45);
		}
		bot.LookAt = _aim;
		bot.Hold = t is > 0 and < 0.12f ? (InputButton)((ulong)InputButton.Ability1 << _t.Slot) : t is > 0.4f and < 0.5f ? InputButton.Attack : 0;
		if (_wentAt < 0 && t > 1.2f) { // something kept it from doing it
			if (++_tries > 3) { Drills.Log($"WARNING: {_t.Hero} could not use {_t.Name}"); _next = Now; _done++; return; }
			Place();
			return;
		}
		if (_wentAt > 0 && (_hit || Now > _wentAt + _t.Flight + 1.3f)) {
			_done++;
			if (!_hit) _dodged++; else _hitBy[_t.Name] = _hitBy.GetValueOrDefault(_t.Name) + 1;
			Feedback = _hit ? $"Hit! {_t.How}" : "Dodged!";
			if (_hit) Fail("HIT", 2.5f); else Good("DODGED", 1.5f);
			if (Drills.Testing) Drills.Log($"TEST dodge {_done} {_t.Hero} {(_hit ? "hit" : "dodged")} after {Now - _wentAt:F2}");
			_next = Now + (_hit ? 2.5f : 1.5f);
		}
	}

	public override void On(ModifierEvent e, CCitadelPlayerPawn me) {
		if (_wentAt > 0 || Now < _castAt || e.Event is not (EModifierEvent.AbilityExecuted or EModifierEvent.AbilityCastStarted)) return;
		if (_bots.TryGetValue(_t.Hero, out var bot) && By(e, bot.Pawn) && e.ReadEntity(4)?.DesignerName == bot.Pawn.GetAbilityBySlot((EAbilitySlot)_t.Slot)?.DesignerName) _wentAt = Now;
	}

	public override HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) {
		if (e.Entity.EntityIndex != me.EntityIndex) return HookResult.Continue;
		if (e.Info.CitadelDamageType == ECitadelDamageType.Bullet || Fatal(e, me)) return HookResult.Stop;
		if (_wentAt > 0 && _next == 0) _hit = true;
		return HookResult.Continue; // you feel it, and are healed again
	}

	public override void CleanUp() { foreach (var b in _bots.Values) b.Leave(); _bots.Clear(); _ready.Clear(); }

	/// <summary>Every other round of the list it stands still and gets hit.</summary>
	public override void TestPlay(Puppet me) {
		me.LookAt = _bots.TryGetValue(_t.Hero, out var bot) ? bot.Pawn.EyePosition : default;
		if (_next > 0 || _wentAt < 0 || _done % 3 == 2) return;
		float s = Now - _wentAt;
		if (s < 0.25f && _t.Flight > 0.5f) return;
		var to = bot!.Pawn.Position - me.Pawn.Position;
		me.WalkTo = me.Pawn.Position + Vector3.Normalize(new Vector3(-to.Y, to.X, 0)) * 300;
		if (s < 0.4f) me.Hold = InputButton.Innate1;
	}
}
