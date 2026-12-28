using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>Three minutes to earn as many souls as you can from jungle camps and boxes. The panel points to the nearest camp.</summary>
internal sealed class FarmDrill(Drills arena) : Drill(arena) {
	private const float Long = 180;
	private const string Creep = "npc_trooper_neutral", Box = "citadel_breakable_prop";
	private float _began, _look;
	private int _souls, _kills, _downs;
	private bool _helped;
	private string _hint = "";

	public override string Id => "farm";
	public override string Title => "FARM THE JUNGLE";
	public override string Keys => $"Kill the camps, and melee the boxes on the way.\n{(_hint == "" ? "" : $"Nearest camp: {_hint}.")}";
	public override string Why => "Go from one camp to the next in a circle, so you never walk without earning. All camps are up at the start.";
	public override string Live => $"{_souls} souls, {Math.Max(0, Long - (Now - _began)):F0} s";
	/// <summary>Souls per minute.</summary>
	public override float Score => _souls / (Long / 60);
	public override string Big => $"{Score:F0} a minute";
	public override string Words => $"{_souls} souls in 3 minutes, {_kills} creeps{(_downs > 0 ? $", down {_downs} times" : "")}";
	public override string Goal => "Kill the camps, and melee the boxes on the way.";
	protected override (string, PlayHud.Tick) Line => (_hint == "" ? "" : $"CAMP {Brief(_hint)}", PlayHud.Tick.Open);
	protected override (string, string, string)[] Numbers => [("TIME", $"{Math.Max(0, Long - (Now - _began)):F0}", BeatBar.Cream), ("SOULS", $"{_souls}", BeatBar.Green), ("CREEPS", $"{_kills}", BeatBar.Cream)];
	public override string Tip =>
		_downs > 0 ? "Step back when you are low. Do the small camps first."
		: _kills < 12 ? "Go straight on to the next camp. Don't stand still." : "";
	public override bool Roams => true;
	private static readonly Vector3 From = new(-1500, -700, 392);
	public override (Vector3 At, float Yaw) Start => (Spots.Ground(From), 90);

	public override void SetUp() => _helped = false;

	private static IEnumerable<CBaseEntity> Creeps => Entities.All.Where(e => e.DesignerName == Creep && e.Health > 0);

	public override void Begin() {
		base.Begin();
		foreach (var e in Entities.All.Where(e => e.DesignerName == Creep).ToArray()) e.Remove(); // else a second set comes on top
		Server.ExecuteCommand("citadel_spawn_all_neutrals");
		Server.ExecuteCommand("citadel_respawn_all_breakables");
		_began = Now; _souls = _kills = _downs = 0; _look = 0;
		if (!_helped && Arena.Me is { } me) { // a few minutes into a match you would have some items
			_helped = true;
			me.ModifyCurrency(ECurrencyType.EGold, 3000, ECurrencySource.ECheats, silent: true, forceGain: true);
			Feedback = "You have 3,000 souls to spend first, if you like."; Tell(PlayHud.Icons.Shop, "BUY ITEMS", 4);
		}
	}

	public override void Tick(CCitadelPlayerPawn me) {
		if (Now - _began > Long) { me.Heal(9999); Finished = true; return; }
		if (Now < _look) return;
		_look = Now + 0.3f;
		_hint = Creeps.MinBy(e => Vector3.Distance(e.Position, me.Position)) is { } near ? $"{Where(me, near.Position)}" : "";
	}

	public override void Paid(ModifyCurrencyEvent e) {
		if (e.Source is ECurrencySource.ECheats or ECurrencySource.EStartingAmount) return;
		_souls += e.Amount;
		if (e.Source == ECurrencySource.ENeutralTrooperKill) _kills++;
		Feedback = $"+{e.Amount} souls";
		if (Drills.Testing) Drills.Log($"TEST paid {e.Amount} {e.Source}");
	}

	public override HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) {
		if (!Fatal(e, me)) return HookResult.Continue;
		_downs++; Feedback = "They got you! That camp is too strong for now. Back to the start."; Bad("DOWN", PlayHud.Icons.Skull);
		me.Heal(9999); Arena.PutBack();
		return HookResult.Stop;
	}

	public override void Idle() => _hint = "";

	private CBaseEntity? _goal;
	private float _goalAt;
	private readonly HashSet<int> _had = new();
	public override void TestPlay(Puppet me) {
		if (_goal is not { IsValid: true } || _goal.DesignerName == Creep && _goal.Health <= 0 || Now > _goalAt + (_goal.DesignerName == Box ? 2.5f : 9)) {
			bool box = Now - _began > 80; // first camps, then boxes
			if (_goal != null) _had.Add(_goal.EntityIndex);
			_goalAt = Now;
			_goal = Entities.All.Where(e => !_had.Contains(e.EntityIndex) && e.DesignerName == (box ? Box : Creep) && (box || e.Health > 0 && e.MaxHealth < 200)).MinBy(e => Vector3.Distance(e.Position, me.Pawn.Position));
			if (_goal != null && Vector3.Distance(_goal.Position, me.Pawn.Position) > 250) me.Pawn.Teleport(position: Spots.Ground(_goal.Position + new Vector3(70, 0, 0)));
		}
		if (_goal is not { } g) return;
		me.LookAt = g.Position + new Vector3(0, 0, g.DesignerName == Box ? 12 : 35);
		if (g.DesignerName == Box) { if (Vector3.Distance(g.Position, me.Pawn.Position) > 30) me.WalkTo = g.Position; if (Now % 0.8f < 0.1f) me.Hold = InputButton.Weapon1; }
		else me.Hold = Now % 6 < 5 ? InputButton.Attack : InputButton.Reload;
	}
}
