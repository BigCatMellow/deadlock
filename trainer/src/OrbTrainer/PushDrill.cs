using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>Take down a Guardian and then a Walker in the right lane, with your waves, in six minutes. It tells you when your wave isn't there.</summary>
internal sealed class PushDrill(Drills arena) : Drill(arena) {
	private const float Long = 360;
	private static readonly Vector3 GuardianAt = new(8128, 1856, 248), WalkerAt = new(6444, 4776, 398), Home = new(7040, -1500, 256);

	private float _began, _guardianDown, _walkerDown, _look, _doneBy;
	private int _downs, _guardianHp, _walkerHp;
	private bool _helped, _tower, _with;

	public override string Id => "push";
	public override string Title => _guardianDown > 0 ? "NOW THE WALKER" : "TAKE THE GUARDIAN";
	public override string Keys => "Kill the enemy wave, walk in behind your own soldiers, and shoot the tower while it shoots at them.";
	public override string Why => "A tower shoots your soldiers first. Without them it shoots you.";
	public override string Live => $"{(_guardianDown > 0 ? $"Walker {_walkerHp}" : $"Guardian {_guardianHp}")}, {Clock(Math.Max(0, Long - (Now - _began)))}";
	/// <summary>Half for each, minus five for every time you went down.</summary>
	public override float Score => Math.Max(0, 50f * (1 - Part(_guardianHp, 5500)) + 50f * (1 - Part(_walkerHp, 6000)) - 5 * _downs);
	public override string Words => $"{(_guardianDown > 0 ? $"Guardian in {Clock(_guardianDown)}" : "Guardian not down yet")}{(_walkerDown > 0 ? $" and Walker in {Clock(_walkerDown)}" : "")}, you went down {_downs} times";
	public override string Heading => "TAKE THE GUARDIAN";
	public override string Goal => "Walk in behind your own soldiers, and shoot the tower while it shoots at them.";
	protected override (string, PlayHud.Tick) Line => ("FOLLOW YOUR SOLDIERS", PlayHud.Tick.Open);
	protected override PlayHud.Cue? Cue => _doneBy > 0 ? null : _tower ? new(PlayHud.Icons.Leave, "BACK OFF") : _with ? new(PlayHud.Icons.Tower, "SHOOT THE TOWER") : null;
	protected override (string, string, string)[] Numbers => [("TIME", Clock(Math.Max(0, Long - (Now - _began))), BeatBar.Cream), ("TOWER", $"{100 * (_guardianDown > 0 ? Part(_walkerHp, 6000) : Part(_guardianHp, 5500)):F0}%", BeatBar.Green), ("DOWN", $"{_downs}", BeatBar.Orange)];
	public override string Big => _walkerDown > 0 ? "BOTH TOWERS DOWN" : _guardianDown > 0 ? "GUARDIAN DOWN" : "GUARDIAN STILL UP";
	public override string Tip =>
		_downs > 0 ? "Wait for your soldiers, then go in behind them."
		: _guardianDown == 0 ? "Kill their soldiers first, so yours reach the tower."
		: _walkerDown == 0 ? "Go to the Walker with the very next wave." : "";
	public override bool Roams => true;
	public override (Vector3 At, float Yaw) Start => (Spots.Ground(Home), 75);

	private static float Part(int health, float full) => Math.Clamp(health / full, 0, 1);
	private static string Clock(float s) => $"{(int)s / 60}:{(int)s % 60:00}";
	private static CBaseEntity? Tower(string kind, Vector3 at) => Spots.Standing(kind, Enemy).FirstOrDefault(e => Vector3.Distance(e.Position, at) < 900);

	public override void SetUp() {
		_helped = false;
		Spots.Set("citadel_active_lane", "6");
		Spots.Set("citadel_trooper_spawn_enabled", "1");
	}

	public override void Begin() {
		base.Begin();
		if (Tower(Spots.Guardian, GuardianAt) == null) Server.ExecuteCommand("citadel_respawn_boss_t1");
		if (Tower(Spots.Walker, WalkerAt) == null) Server.ExecuteCommand("citadel_respawn_boss_t2");
		foreach (var t in new[] { Tower(Spots.Guardian, GuardianAt), Tower(Spots.Walker, WalkerAt) }) if (t != null) t.Health = t.GetMaxHealth();
		_tower = _with = false;
		_began = Now; _guardianDown = _walkerDown = _doneBy = 0; _downs = 0; _guardianHp = 5500; _walkerHp = 6000; _look = Now + 1;
		if (!_helped && Arena.Me is { } me) {
			_helped = true;
			me.ModifyCurrency(ECurrencyType.EGold, 12000, ECurrencySource.ECheats, silent: true, forceGain: true);
			Feedback = "You have 12,000 souls. Buy some items first."; Tell(PlayHud.Icons.Shop, "BUY ITEMS", 5);
		}
	}

	public override void Tick(CCitadelPlayerPawn me) {
		if (_doneBy > 0 ? Now > _doneBy : Now - _began > Long) { me.Heal(9999); Finished = true; return; }
		if (Now < _look || _doneBy > 0) return;
		_look = Now + 0.5f;
		var guardian = Tower(Spots.Guardian, GuardianAt); var walker = Tower(Spots.Walker, WalkerAt);
		_guardianHp = guardian?.Health ?? 0; _walkerHp = walker?.Health ?? 0;
		if (guardian == null && _guardianDown == 0) { _guardianDown = Now - _began; Feedback = "The Guardian is down! The Walker is next."; Good("GUARDIAN DOWN", 3); Say("guardian"); }
		if (walker == null && _walkerDown == 0) { _walkerDown = Now - _began; Feedback = "The Walker is down! Well done."; Good("WALKER DOWN", 3); Say("walker"); _doneBy = Now + 3; return; }
		var at = guardian?.Position ?? WalkerAt;
		bool near = Flat(at - me.Position) < 1300, wave = Entities.All.Any(e => e.DesignerName == "npc_trooper" && e.TeamNum == You && e.Health > 0 && Flat(at - e.Position) < 1000);
		_with = near && wave;
		if (near && !wave) { if (!_tower) Say("alone"); _tower = true; Feedback = "Back off! Your soldiers are gone, so it will shoot you."; }
		else if (near) { _tower = false; Feedback = "Your soldiers are here. Shoot the tower!"; }
		else if (_tower || !near && Feedback.StartsWith("Your soldiers")) { _tower = false; Feedback = "Good. Come back with the next wave."; }
	}

	private void Say(string what) { if (Drills.Testing) Drills.Log($"TEST push {what} at {Now - _began:F0} s, guardian {_guardianHp}, walker {_walkerHp}"); }

	public override HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) {
		if (Drills.Testing && e.Info.Attacker?.EntityIndex == me.EntityIndex && e.Entity.DesignerName is Spots.Guardian or Spots.Walker) e.Info.Damage *= 12; // so a test fits in a minute
		if (!Fatal(e, me)) return HookResult.Continue;
		_downs++; Feedback = $"Down! {(e.Info.Attacker?.DesignerName is Spots.Guardian or Spots.Walker ? "The tower got you. Go in with your soldiers." : "Too many soldiers at once. Step back when you are low.")}";
		Bad("DOWN", PlayHud.Icons.Skull);
		Say($"down by {e.Info.Attacker?.DesignerName}");
		me.Heal(9999); Arena.PutBack();
		return HookResult.Stop;
	}

	public override void Died() => _downs++;

	public override void CleanUp() {
		Spots.Set("citadel_trooper_spawn_enabled", "0");
		foreach (var e in Entities.All.Where(e => e.DesignerName == "npc_trooper").ToArray()) e.Remove();
	}

	/// <summary>It walks behind the front soldier. In the first minute it goes in alone, to see what happens then.</summary>
	public override void TestPlay(Puppet me) {
		var tower = Tower(Spots.Guardian, GuardianAt) ?? Tower(Spots.Walker, WalkerAt);
		if (tower == null) return;
		var foe = Entities.All.Where(e => e.DesignerName == "npc_trooper" && e.TeamNum == Enemy && e.Health > 0 && Vector3.Distance(e.Position, me.Pawn.Position) < 1100).MinBy(e => Vector3.Distance(e.Position, me.Pawn.Position));
		var front = Entities.All.Where(e => e.DesignerName == "npc_trooper" && e.TeamNum == You && e.Health > 0).MinBy(e => Vector3.Distance(e.Position, tower.Position));
		bool alone = Now - _began < 40;
		var goal = alone ? tower.Position : front?.Position ?? Home;
		float far = Vector3.Distance(me.Pawn.Position, tower.Position);
		if (Flat(goal - me.Pawn.Position) > (alone ? 700 : 250) && !(front != null && !alone && far < 800)) me.WalkTo = Nav.FindPath(me.Pawn.Position, Spots.Ground(goal), allowPartial: true) is { } p ? Spots.Along(p, 120) : null;
		me.LookAt = (far < 1100 ? tower.Position + new Vector3(0, 0, 90) : foe?.Position + new Vector3(0, 0, 40)) ?? goal;
		if (far < 1100 || foe != null) me.Hold = Now % 5 < 4.4f ? InputButton.Attack : InputButton.Reload;
	}
}
