using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>Take the zipline and drop off at the green light. Three lanes, up and back.</summary>
internal sealed class RideDrill(Drills arena) : SceneDrill(arena) {
	private const float Close = 450;
	private static readonly SchemaAccessor<int> _attach = new("CCitadel_Ability_ZipLine"u8, "m_eAttachState"u8);
	private static readonly (Vector3 Walker, Vector3 Guardian, string Lane)[] Lanes = [
		(new(-6272, -4736, 398), new(-8192, -1856, 248), "left"), (new(-1288, -3472, 391), new(0, -1792, 376), "middle"), (new(5628, -5060, 414), new(7040, -1984, 256), "right")];
	private readonly Beacon _light = new();
	private readonly List<int> _plan = new();
	private Vector3 _from, _to;
	private bool _rode, _on;
	private float _pause, _ridden, _landAt;
	private Vector3 _last;
	/// <summary>Most of the way on the zipline, not just a touch.</summary>
	private bool Enough => _ridden > 0.6f * Flat(_to - _from);
	private string _where = "";

	public override string Id => "ride";
	public override string Title => _on ? "LET GO AT THE GREEN LIGHT" : _rode ? "RUN TO THE LIGHT" : "TAKE THE ZIPLINE";
	public override string Heading => "ZIPLINE";
	public override string Goal => "Grab the zipline above you, and drop off at the green light.";
	protected override int Scenes => 6;
	protected override string Facts => _where;
	protected override string CardTitle => Heading;
	protected override (string, PlayHud.Tick) Line => (_on ? "LET GO AT THE LIGHT" : Title, PlayHud.Tick.Open);
	protected override PlayHud.Cue? Cue => _on && Hints && Arena.Me is { } me && Flat(me.Position - _to) < Close + 250 ? new(PlayHud.Icons.Zip, "LET GO") : null;
	public override bool Roams => true;
	public override bool CanHarder => false;
	public override (Vector3 At, float Yaw) Start => (_from == default ? Under(Lanes[1].Walker) : _from, Spots.Yaw(_from, _to));

	private static bool Riding(CCitadelPlayerPawn me) => me.GetAbilityBySlot(EAbilitySlot.Ability_ZipLine) is { } z && _attach.Get(z.Handle) > 0;
	private static void LetGo(CCitadelPlayerPawn me) { if (me.GetAbilityBySlot(EAbilitySlot.Ability_ZipLine) is { } z) _attach.Set(z.Handle, 0); }
	private static CBaseEntity? Node(Vector3 near) => Entities.All.Where(e => e.DesignerName == "citadel_zipline_path_node").MinBy(e => Flat(e.Position - near));
	/// <summary>The ground under the zipline, close to a tower.</summary>
	private static Vector3 Under(Vector3 tower) => Spots.Ground((Node(tower)?.Position ?? tower) with { Z = tower.Z + 40 });

	/// <summary>The same, but a bit along the rope: right at its end you can't get on in that direction.</summary>
	private static Vector3 Along(Vector3 tower, Vector3 to) {
		var end = Node(tower)?.Position ?? tower;
		var on = Entities.All.Where(e => e.DesignerName == "citadel_zipline_path_node" && e.TeamNum == You && Flat(e.Position - end) is > 350 and < 1300 && Flat(e.Position - to) < Flat(end - to)).MinBy(e => Flat(e.Position - end));
		return on == null ? Under(tower) : Spots.Ground(on.Position with { Z = tower.Z + 40 });
	}

	public override void Begin() {
		int[] all = [0, 1, 2, 3, 4, 5]; Random.Shared.Shuffle(all);
		_plan.Clear(); _plan.AddRange(all);
		base.Begin();
	}

	protected override void Ask(CCitadelPlayerPawn me) {
		var lane = Lanes[_plan[_done] / 2]; bool up = _plan[_done] % 2 == 0;
		(_from, _to) = up ? (Under(lane.Walker), Under(lane.Guardian)) : (Along(lane.Guardian, lane.Walker), Under(lane.Walker));
		_where = $"The {lane.Lane} lane. Go to your {(up ? "Guardian" : "Walker, back the way you came")}.";
		_rode = _on = false; _pause = Now + 1.5f; _ridden = _landAt = 0;
		LetGo(me); Arena.PutBack(); _light.Show(_to);
	}

	protected override void Play(CCitadelPlayerPawn me) {
		if (_pause > 0 && Now < _pause) { LetGo(me); return; } // the last pull takes a moment to wear off
		if (_pause > 0) { _pause = 0; if (Flat(me.Position - _from) > 300) Arena.PutBack(); _asked = Now; }
		bool on = Riding(me);
		if (on != _on && Drills.Testing) Drills.Log($"TEST ride {(on ? "grabbed" : "let go")} at {Since:F0} s in the {(_plan[_done] % 2 == 0 ? "up" : "back")} {_plan[_done] / 2}, {Flat(me.Position - _to):F0} to go, from {_from:F0} to {_to:F0} at {me.Position:F0}");
		if (on && _on) _ridden += Flat(me.Position - _last);
		_last = me.Position;
		if (on) _rode = true;
		_on = on;
		float far = Flat(me.Position - _to);
		if (on || MathF.Abs(me.AbsVelocity.Z) >= 5) _landAt = 0; else if (_landAt == 0) _landAt = Now;
		bool ground = _landAt > 0 && Now > _landAt + 0.15f; // the top of a jump is not the ground
		if (ground && far < Close) {
			if (_rode && !Enough) Judge(false, "YOU LET GO TOO EARLY", "You had to run a big part of the way.", "Stay on until the light is right below you.");
			else if (_rode) Judge(true, "RIGHT ON THE SPOT", $"{Since:F0} seconds. On foot it takes much longer.");
			else Judge(false, "ON FOOT", "The zipline is faster, and you arrive with full stamina.", "Look up near your towers, and grab the zipline.");
		}
		else if (on && far > Close + 900 && Flat(me.Position - _from) > Flat(_to - _from) + 700) Judge(false, "TOO FAR", "You rode past the light. Out there they can shoot you off it.", "Let go a little before the place where you want to land.");
		else if (Since > 35) { if (Drills.Testing) Drills.Log($"TEST ride stuck plan {_plan[_done]} at {me.Position:F0} from {_from:F0} rode {_rode}"); Judge(false, "TOO SLOW", _rode ? Enough ? "You had most of the way, and then it took too long." : "You let go too early, and had to run." : "Look up near your tower: the zipline runs above the lane.", _rode ? "Stay on until the light is right below you." : "Look up near your towers, and grab the zipline."); }
	}

	protected override void Rest(CCitadelPlayerPawn me) { _light.Hide(); if (_on) { LetGo(me); _on = false; } }
	public override HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) => HookResult.Stop;
	public override void CleanUp() { _light.Hide(); if (Arena.Me is { } me) LetGo(me); }

	public override void TestPlay(Puppet me) {
		if (Judged || _pause > 0) return;
		if (TestWrong) { TestWalk(me, _to); return; } // on foot
		bool tap = GlobalVars.TickCount % 32 < 8;
		if (_on) { me.LookAt = _to with { Z = me.Pawn.EyePosition.Z }; if (Flat(me.Pawn.Position - _to) < Close - 50 && tap) me.Hold = InputButton.Mantle; return; }
		if (_rode) { TestWalk(me, _to); return; }
		var rope = Entities.All.Where(e => e.DesignerName == "citadel_zipline_path_node" && e.TeamNum == You && Flat(e.Position - _to) < Flat(_from - _to)).OrderBy(e => Flat(e.Position - me.Pawn.Position)).Take(3).ToArray();
		if (rope.Length > 0) me.LookAt = rope[GlobalVars.TickCount / 64 % rope.Length].Position;
		if (tap) me.Hold = InputButton.Zipline;
	}
}
