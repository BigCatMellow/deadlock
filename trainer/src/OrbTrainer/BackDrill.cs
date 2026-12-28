using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>Between two waves there is time for a camp, a box or the shop. Be back in the lane when the soldiers meet. Five waves.</summary>
internal sealed class BackDrill(Drills arena) : Drill(arena) {
	private const int Waves = 5;
	private const float Gap = 40, Near = 1000, Grace = 7;
	private static readonly Vector3 Mine = new(0, -1792, 376), Theirs = new(0, 1792, 376);
	private int _wave, _onTime, _late, _souls, _spent, _downs;
	private float _due, _look, _way = 3;
	private bool _judged = true, _hints = true, _early, _fell;
	private string _hint = "";
	private Vector3 _meet;

	public override string Id => "back";
	public override string SavedAs => _hints ? "back" : "backhard";
	public override string Title => "BACK FOR THE WAVE";
	public override string Goal => "Take a camp, a box or the shop, and be back in the middle when the next soldiers meet.";
	public override string Keys => _hint == "" ? "Shoot the soldiers, then use the time." : $"Nearest camp: {_hint}.";
	public override string Why => "";
	public override string Live => $"{_onTime} of {_wave}";
	/// <summary>On time is most of it. The rest is what you earned away from the lane, so waiting in the middle is not enough.</summary>
	public override float Score => 60f * _onTime / Waves + Math.Min(40, _souls / 20f);
	public override string Big => $"ON TIME {_onTime} OF {Waves}";
	public override string Words => $"On time for {_onTime} of {Waves} waves, {_souls} souls earned, {_spent} spent{(_downs > 0 ? $", down {_downs} times" : "")}";
	private bool Over => _judged && _wave >= Waves; // no more to come, only the last one to shoot
	private bool Return => _judged && !Over && !_early && _due - Now is > 0 and var left && left < _way + 4;
	protected override (string, PlayHud.Tick) Line => !_hints ? ("", PlayHud.Tick.None) : (Over || _early ? "CLEAR THE WAVE" : Return ? "BACK TO THE LANE" : _judged && _hint != "" ? $"CAMP {Brief(_hint)}" : "BE THERE IN TIME", PlayHud.Tick.Open);
	protected override PlayHud.Cue? Cue => _hints && Return ? new(PlayHud.Icons.Leave, "GO BACK NOW") : null;
	protected override (string, string, string)[] Numbers => [("WAVE IN", Over ? "-" : $"{Math.Max(0, _due - Now):F0}", BeatBar.Cream), ("ON TIME", $"{_onTime}", BeatBar.Green), ("LATE", $"{_late}", BeatBar.Orange)];
	public override string Tip => _late >= 1 ? "Turn around sooner. First the way back, then the camp." : _downs > 0 ? "Pick a smaller camp when you are low." : _souls < 400 ? "Leave right after the last soldier. There is time for one camp." : "";
	public override bool CanHarder => _hints;
	public override bool Harder() { if (!_hints) return false; _hints = false; return true; }
	public override bool Roams => true;
	public override (Vector3 At, float Yaw) Start { get { Plan(); var at = Way(Mine, Theirs, 1100); return (at, Spots.Yaw(at, _meet)); } }

	private static Vector3 Way(Vector3 from, Vector3 to, float far) => Nav.FindPath(Spots.Ground(from), Spots.Ground(to), allowPartial: true) is { } p ? Spots.Ground(Spots.Along(p, Math.Min(far, p.Length))) : Vector3.Lerp(from, to, 0.5f);
	private void Plan() { if (_meet == default) _meet = Way(Mine, Theirs, 1850); }
	private static IEnumerable<CBaseEntity> Creeps => Entities.All.Where(e => e.DesignerName == "npc_trooper_neutral" && e.Health > 0);
	private static void Clear() { foreach (var e in Entities.All.Where(e => e.DesignerName == "npc_trooper").ToArray()) e.Remove(); }

	public override void SetUp() => Plan();

	public override void Begin() {
		base.Begin();
		foreach (var e in Creeps.ToArray()) e.Remove(); // else a second set comes on top
		Server.ExecuteCommand("citadel_spawn_all_neutrals"); Server.ExecuteCommand("citadel_respawn_all_breakables");
		Clear();
		_wave = _onTime = _late = _souls = _spent = _downs = 0; _fell = false; _look = 0; _judged = true; _due = Now + 4;
	}

	public override void Tick(CCitadelPlayerPawn me) {
		float far = Flat(me.Position - _meet);
		if (Now > _look) {
			_look = Now + 0.5f; _early = far < Near;
			_way = far < Near ? 0 : (Nav.FindPath(me.Position, Spots.Ground(_meet), allowPartial: true)?.Length ?? far * 1.4f) / 340;
			_hint = Creeps.MinBy(e => Vector3.Distance(e.Position, me.Position)) is { } camp ? Where(me, camp.Position) : "";
		}
		if (_judged && Now >= _due) { // the soldiers meet
			if (_wave >= Waves) { Finished = true; me.Heal(9999); Clear(); return; }
			_wave++; _judged = false;
			Clear();
			foreach (int team in new[] { You, Enemy }) for (int i = 0; i < 4; i++)
				CNPC_Trooper.Create(Spots.Ground(_meet + new Vector3(i % 2 * 90 - 45, (team == You ? -1 : 1) * (380 + i / 2 * 90), 0)), team, angles: new Vector3(0, team == You ? 90 : -90, 0));
		}
		if (_judged) return;
		if (_fell) { _fell = false; _judged = true; _late++; Bad("MISSED WAVE", PlayHud.Icons.Clock); Next(); }
		else if (far < Near) { _judged = true; _onTime++; Good("ON TIME", 1.5f); Next(); }
		else if (Now > _due + Grace) { _judged = true; _late++; Bad("TOO LATE", PlayHud.Icons.Clock); Next(); }
	}

	private void Next() {
		if (Drills.Testing) Drills.Log($"TEST back wave {_wave} on time {_onTime} late {_late} souls {_souls} creeps {Creeps.Count()}");
		_due = _wave >= Waves ? Now + 6 : MathF.Max(_due, Now - Grace) + Gap; // the last wave is still yours to shoot
	}

	public override void Paid(ModifyCurrencyEvent e) { if (e.Source is not (ECurrencySource.ECheats or ECurrencySource.EStartingAmount)) { if (Arena.Me is { } me && Flat(me.Position - _meet) >= Near) _souls += e.Amount; if (Drills.Testing) Drills.Log($"TEST back paid {e.Amount} {e.Source}"); } }
	public override void Spent(int souls) => _spent += souls;

	public override HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) {
		if (e.Entity.DesignerName is Spots.Guardian or Spots.Walker) return HookResult.Stop;
		if (!Fatal(e, me)) return HookResult.Continue;
		_fell |= _judged && _wave < Waves && Flat(me.Position - _meet) >= Near; // no free way back
		_downs++; Bad("DOWN", PlayHud.Icons.Skull); me.Heal(9999); Arena.PutBack();
		return HookResult.Stop;
	}

	public override void CleanUp() { Clear(); foreach (var e in Creeps.ToArray()) e.Remove(); }

	private readonly Walker _walker = new();
	public override void TestPlay(Puppet me) {
		bool back = !_judged || _due - Now < _way + 5;
		if (_wave == 3) back = false; // forgets the time once
		var camp = Creeps.MinBy(e => Vector3.Distance(e.Position, me.Pawn.Position));
		var to = _wave == 3 && _judged || _wave == 4 && !_judged ? Mine with { Y = -3000 } : back || camp == null ? _meet : camp.Position;
		if (Flat(to - me.Pawn.Position) > (back ? 300 : 110)) { me.WalkTo = _walker.Next(me.Pawn, Spots.Ground(to), out bool jump); if (jump) me.Hold |= InputButton.Mantle; me.LookAt = (me.WalkTo ?? to) with { Z = me.Pawn.EyePosition.Z }; return; }
		if (!back && camp != null && _wave != 3) { me.LookAt = camp.Position + new Vector3(0, 0, 35); me.Hold = Now % 5 < 4 ? InputButton.Attack : InputButton.Reload; }
	}
}
