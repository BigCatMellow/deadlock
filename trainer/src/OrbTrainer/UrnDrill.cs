using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>Pick up the urn and carry it to the other side of the map, while somebody tries to stop you. Two runs.</summary>
internal sealed class UrnDrill(Drills arena) : Drill(arena) {
	private const int Runs = 2;
	private enum Step { Falling, Ground, Carrying, Over }

	private readonly Chaser _chaser = new(OrbDoors.FromWindow);
	private readonly Beacon _light = new();
	private Step _step;
	private int _done, _brought, _dropped;
	private float _next, _pickedAt, _began, _sum, _huntAt, _look;
	private Vector3 _urn, _goal, _first;
	private string _where = "";
	private bool _close, _carried, _called, _restarted;
	private float _calledAt;

	public override string Id => "urn";
	public override string Title => _step switch { Step.Falling => "THE URN IS COMING DOWN", Step.Ground => "PICK UP THE URN", _ => "BRING IT TO THE OTHER SIDE" };
	public override string Keys => _step switch {
		Step.Falling => "Wait by the green light until it has landed.",
		Step.Ground => "Walk up to it and melee it.",
		_ => $"Run to the green light: {_where}. Then stay there until it is handed in.",
	};
	public override string Why => "With the urn you are faster, but you can't use ziplines or parry. A punch or a stun makes you drop it.";
	public override string Live => _step == Step.Carrying ? $"{Now - _pickedAt:F0} s" : $"{_brought} of {_done}";
	public override float Score => _done == 0 ? 0 : 100f * _brought / _done;
	public override string Words => $"Delivered {_brought} of {_done}{(_brought > 0 ? $", {_sum / _brought:F0} s each" : "")}{(_dropped > 0 ? $", dropped it {_dropped} times" : "")}";
	public override bool Roams => true;
	public override string Heading => "URN RUN";
	public override string Goal => "Pick up the urn and carry it to the other side of the map. Somebody tries to stop you.";
	protected override string CardTitle => Heading;
	protected override (string, PlayHud.Tick) Line => (_step switch { Step.Falling => "WAIT BY THE LIGHT", Step.Ground => "PUNCH THE URN", Step.Over => "", _ => _close ? "STAY HERE" : _where == "" ? "FOLLOW THE LIGHT" : $"LIGHT {Brief(_where)}" }, PlayHud.Tick.Open);
	protected override (string, string, string)[] Numbers => [("TIME", _step == Step.Carrying ? $"{Now - _pickedAt:F0}" : "-", BeatBar.Cream), ("DELIVERED", $"{_brought}", BeatBar.Green), ("DROPPED", $"{_dropped}", BeatBar.Orange)];
	public override string Big => $"DELIVERED {_brought} OF {_done}";
	public override string Tip =>
		_dropped > 0 ? "Stay away from them. A punch makes you drop the urn."
		: _brought < _done ? "Go around if somebody waits on the short way." : "";
	public override string SavedAs => Saved("urn", _chaser.Skill, OrbDoors.Skill.Easy);
	public override bool CanHarder => _chaser.Skill < OrbDoors.Skill.Hard;
	public override bool Harder() { if (!CanHarder) return false; _chaser.Skill = Next(_chaser.Skill); return true; }
	public override IEnumerable<Puppet?> Puppets => [_chaser.Bot];
	public override bool Rate(OrbDoors.Skill skill) { _chaser.Skill = skill; return true; }
	public override (Vector3 At, float Yaw) Start => (Spots.Ground(new(-6300, -350, 192)), 120);

	private static CBaseEntity? Urn => Entities.All.FirstOrDefault(e => e.DesignerName == "citadel_item_pickup_idol");
	private static readonly Vector3 Bench = new(0, -300, 376);

	public override void SetUp() => _chaser.Join(Spots.Ground(Bench));

	public override void Begin() {
		base.Begin();
		_done = _brought = _dropped = 0; _sum = 0;
		Run();
	}

	/// <summary>If you still have the last urn, no new one comes. A very short stun makes you drop it.</summary>
	private void LetGo() {
		if (_step != Step.Carrying || Arena.Me is not { } me) return;
		using var how = new KeyValues3();
		how.SetFloat("duration", 0.3f);
		me.AddModifier("modifier_citadel_stunned", how, _chaser.Bot?.Pawn ?? (CBaseEntity)me, team: Enemy); // from yourself it does nothing
	}

	private void Run() {
		LetGo();
		_step = Step.Falling; _next = 0; _carried = _called = false; _began = Now; _urn = default;
		_chaser.Put(Spots.Ground(Bench));
		Arena.Me?.Heal(9999);
	}

	public override void Tick(CCitadelPlayerPawn me) {
		if (_step == Step.Over) {
			_chaser.Stand(me.EyePosition);
			if (Now < _next) return;
			if (_done >= Runs) { _light.Hide(); Finished = true; } else Run();
			return;
		}
		if (!_called && Now > _began + 0.5f) { _called = true; _calledAt = Now;
			if (Drills.Testing) Drills.Log($"TEST urn there: {Urn?.Position}");
			// One is still around: put that one back where it came down. The game won't send another as long as it knows of one.
			if (Urn is { } old) old.Teleport(position: _first == default ? Spots.Ground(old.Position) : _first);
			else Server.ExecuteCommand("citadel_force_spawn_idol");
		}
		var urn = _called && Now > _calledAt + 0.5f ? Urn : null;
		if (_step == Step.Falling) {
			_chaser.Stand(me.EyePosition);
			if (Now > _began + 30) { Drills.Log("WARNING: no urn came down"); Finished = true; return; }
			if (urn == null) return;
			if (_urn == default) { // now we know where it lands
				_urn = Spots.Ground(urn.Position with { Z = 160 });
				_goal = Entities.All.Where(e => e.DesignerName == "citadel_trigger_idol_return").MaxBy(e => Flat(e.Position - _urn))?.Position ?? -_urn;
				_light.Show(_urn);
				if (Flat(me.Position - _urn) > 1500) Drills.PutAt(me, Spots.Ground(_urn + new Vector3(280, -340, 40)), 120);
				_look = urn.Position.Z;
			}
			else if (urn.Position.Z < _look - 1) _look = urn.Position.Z;
			else if (urn.Position.Z < _urn.Z + 60) { _first = urn.Position; _step = Step.Ground; Feedback = "It has landed!"; Good("IT HAS LANDED", 1.5f); }
			return;
		}
		if (_step == Step.Ground) {
			if (_carried) _chaser.Hunt(me); else _chaser.Stand(me.EyePosition);
			if (urn != null) return;
			_step = Step.Carrying; Feedback = "Got it! Go!"; _where = ""; _close = false; Tell(PlayHud.Icons.Run, "RUN", 1.5f);
			_light.Show(_goal);
			if (!_carried) {
				_carried = true; _pickedAt = Now; _huntAt = Now + 3;
				if (Nav.FindPath(me.Position, Spots.Ground(_goal), allowPartial: true) is { } way) _chaser.Put(Spots.Ground(Spots.Along(way, way.Length * (0.3f + Random.Shared.NextSingle() * 0.2f))));
				Say("picked up");
			}
			return;
		}
		_where = Where(me, _goal); _close = Flat(_goal - me.Position) < 400;
		if (urn != null) { _step = Step.Ground; _dropped++; _light.Show(urn.Position); Feedback = "You dropped it! Hit it again."; Bad("URN DROPPED", PlayHud.Icons.Urn); Say("dropped"); return; }
		// It waits on your way, and comes at you when you are near.
		if (_chaser.Bot is { } b && (Vector3.Distance(b.Pawn.Position, me.Position) < 1700 || Now > _huntAt + 14) && Now > _huntAt) _chaser.Hunt(me);
		else _chaser.Stand(me.EyePosition);
		if (Now - _pickedAt > 45) Feedback = "Hurry! After 45 seconds it starts to lose its worth.";
		if (Now - _pickedAt is > 45 and < 47) Tell(PlayHud.Icons.Clock, "HURRY", 0.3f);
	}

	private void End(bool brought, string text) {
		_done++; if (brought) { _brought++; _sum += Now - _pickedAt; }
		if (brought) Good("DELIVERED", 4); else Fail("URN LOST", 4);
		Feedback = text; Say(brought ? "delivered" : "lost");
		_step = Step.Over; _next = Now + 4;
	}

	private void Say(string what) { if (Drills.Testing) Drills.Log($"TEST urn {_done} {what} after {Now - _pickedAt:F0} s"); }

	/// <summary>The souls of the urn come out at the drop-off.</summary>
	public override void Paid(ModifyCurrencyEvent e) {
		if (_step == Step.Carrying && e.Source == ECurrencySource.EOrbTreasureChest && Arena.Me is { } me && Flat(_goal - me.Position) < 700) End(true, $"Delivered! {Now - _pickedAt:F0} s.");
	}

	public override HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) {
		if (_chaser.Bot is { } b && e.Entity.EntityIndex == b.Pawn.EntityIndex) {
			if (!Fatal(e, b.Pawn)) return HookResult.Continue;
			_chaser.Put(Spots.Ground(Bench)); _huntAt = Now + 10;
			Feedback = "You beat them! They'll be back, so hurry."; Good("YOU BEAT THEM", 2);
			return HookResult.Stop;
		}
		if (e.Entity.EntityIndex != me.EntityIndex) return HookResult.Continue;
		if (_step == Step.Over) return HookResult.Stop;
		if (e.Info.Attacker?.EntityIndex != _chaser.Bot?.Pawn.EntityIndex) { // the Mid Boss and the creeps leave you alone in here
			return HookResult.Stop;
		}
		e.Info.Damage *= _chaser.Bite * 0.5f; // a long way to go
		_chaser.Bit();
		return HookResult.Continue; // this one can really kill you: it is the only thing that makes you let go of the urn
	}

	public override void Died() { if (_step != Step.Over) End(false, "They got you, and the urn is lost."); }

	public override void CleanUp() { LetGo(); _step = Step.Over; _chaser.Leave(); _light.Hide(); Urn?.Remove(); }

	private readonly Walker _walker = new();
	public override void TestPlay(Puppet me) {
		if (_step == Step.Carrying && !_restarted && Now > _pickedAt + 2) { _restarted = true; Say("starts over"); Begin(); return; } // like /again
		if (_step is Step.Falling or Step.Over) return;
		var goal = _step == Step.Ground ? Urn?.Position ?? _urn : _goal;
		if (Flat(goal - me.Pawn.Position) > 60) { me.WalkTo = _walker.Next(me.Pawn, Spots.Ground(goal), out bool jump) ?? goal; if (jump) me.Hold |= InputButton.Mantle; }
		me.LookAt = _step == Step.Ground ? goal + new Vector3(0, 0, 20) : (me.WalkTo ?? goal) with { Z = me.Pawn.EyePosition.Z };
		if (_step == Step.Ground && Flat(goal - me.Pawn.Position) < 110 && Now % 1.2f < 0.1f) me.Hold = InputButton.Weapon1;
	}
}
