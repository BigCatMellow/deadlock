using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>You fight in the lane against two. Now and then one is gone, and comes at you from the side. Be back at your Guardian before that.</summary>
internal sealed class MissingDrill(Drills arena) : SceneDrill(arena) {
	private enum Step { Lane, Walks, Gone, Comes }
	private static readonly Vector3 Mine = new(0, -1792, 376), Theirs = new(0, 1792, 376), Beyond = new(1288, 3472, 391);
	private static readonly Vector3[] Sides = [new(-3920, 1120, -80), new(3920, -1120, -80)];
	private const float SafeAt = 850, Front = 1150;

	private readonly List<Fighter> _they = new();
	private Step _step;
	private float _stepAt, _wait, _waveAt;
	private bool _back, _cameBack;
	private int _who;
	private Vector3 _start, _meet;
	private readonly Vector3[] _posts = new Vector3[2];

	public override string Id => "missing";
	public override string Title => "WHO IS MISSING?";
	public override string Goal => "Two enemies are in your lane. If one is gone, go back to your Guardian until you know where they are.";
	protected override int Scenes => 6;
	protected override string Facts => "";
	protected override (string, PlayHud.Tick) Line => ("COUNT THE ENEMIES", PlayHud.Tick.Open);
	protected override PlayHud.Cue? Cue => Judged ? null : _step == Step.Lane && Arena.Me is { } me && Flat(me.Position - Mine) < Front && Since > 6 ? new(PlayHud.Icons.Go, "MOVE UP")
		: _step == Step.Gone && _done < 2 && Hints && Now > _stepAt + 1.5f ? new(PlayHud.Icons.Eye, "ONE IS MISSING") : null;
	public override bool Roams => true;
	public override (Vector3 At, float Yaw) Start { get { Plan(); return (_start, Spots.Yaw(_start, Theirs)); } }
	public override IEnumerable<Puppet?> Puppets => _they.Select(f => f.Bot);

	private void Plan() { if (_start != default) return; _start = Way(Mine, Theirs, 1300); _meet = Way(Mine, Theirs, 1850); _posts[0] = Way(Theirs, Mine, 900); _posts[1] = Way(Theirs, Mine, 650); }
	public override void SetUp() { Plan(); if (_they.Count == 0) foreach (var h in new[] { Heroes.Haze, Heroes.Wraith }) if (Fighter.Add(h, Enemy, _posts[_they.Count]) is { } f) _they.Add(f); }
	public override void Begin() { RaidSoldiers(); _waveAt = 0; base.Begin(); }

	private static void RaidSoldiers() { foreach (var e in Entities.All.Where(e => e.DesignerName == "npc_trooper").ToArray()) e.Remove(); }
	private static IEnumerable<CBaseEntity> Soldiers(int team) => Entities.All.Where(e => e.DesignerName == "npc_trooper" && e.TeamNum == team && e.Health > 0 && e.As<CNPC_Trooper>() is { IsDormant: false });

	private void To(Step step) { _step = step; _stepAt = Now; if (Drills.Testing) Drills.Log($"TEST missing {step} me {(Arena.Me is { } me ? Flat(me.Position - Mine) : -1):F0}"); }

	protected override void Ask(CCitadelPlayerPawn me) {
		if (_they.Count < 2) { Drills.Log("WARNING: nobody in the lane"); Finished = true; return; }
		if (_done == 0) Arena.PutBack(); // after that you stay where you are: it is one long lane
		for (int i = 0; i < 2; i++) _they[i].Put(_posts[i]);
		NewWait();
	}
	private void NewWait() { _wait = 5 + Random.Shared.NextSingle() * 7; To(Step.Lane); }

	private void Lane(CCitadelPlayerPawn me) {
		if (Now > _waveAt) {
			_waveAt = Now + 12;
			foreach (int team in new[] { You, Enemy }) {
				if (Soldiers(team).Count() > 5) continue;
				var at = Way(team == You ? Mine : Theirs, team == You ? Theirs : Mine, 1200);
				for (int i = 0; i < 3; i++) CNPC_Trooper.Create(Spots.Ground(at + new Vector3(i * 80 - 80, 0, 0)), team, angles: new Vector3(0, team == You ? 90 : -90, 0));
			}
		}
		for (int i = 0; i < 2; i++) {
			var f = _they[i];
			if (_step != Step.Lane && i == _who) continue;
			if (Flat(f.Pawn.Position - _posts[i]) > 350) f.Run(_posts[i], 320);
			else if (Vector3.Distance(me.Position, f.Pawn.Position) < 1300 && (Now + i * 2) % 5 < 1.5f) f.Fight(me, 1000, Miss + 15);
			else if (Soldiers(You).MinBy(s => Vector3.Distance(s.Position, f.Pawn.Position)) is { } s) f.Fight(s, 1000, 20); else f.Stand(me.EyePosition);
		}
	}

	protected override void Play(CCitadelPlayerPawn me) {
		Lane(me);
		var f = _they[_who];
		float home = Flat(me.Position - Mine), t = Now - _stepAt;
		switch (_step) {
			case Step.Lane:
				if (t > _wait && home > Front) { _who = Random.Shared.Next(2); _back = Drills.Testing ? _done == 1 && !_cameBack : Random.Shared.Next(3) == 0; To(Step.Walks); } // only while you are up front, so hiding doesn't help
				break;
			case Step.Walks: // you can see it go
				f.Run(Way(Theirs, Beyond, 900), 380);
				if (t > 4.5f) { f.Bench(Beyond + new Vector3(0, 600, 0)); _wait = 5 + Random.Shared.NextSingle() * 5; To(Step.Gone); }
				break;
			case Step.Gone:
				f.Stand(me.EyePosition);
				if (t < _wait) break;
				if (_back) { f.Put(_posts[_who]); _cameBack = true; Open("THEY ARE BACK", 2); NewWait(); break; }
				var side = Sides.MinBy(s => Vector3.Distance(s, me.Position));
				f.Put(Nav.FindPath(Spots.Ground(side), Spots.Ground(me.Position), allowPartial: true) is { } p ? Spots.Ground(Spots.Along(p, Math.Max(0, p.Length - 1900))) : side);
				To(Step.Comes);
				break;
			case Step.Comes:
				f.Fight(me, 450, Miss, speed: 470);
				if (Vector3.Distance(f.Pawn.Position, me.Position) > 750 && t < 12) break;
				if (home >= SafeAt && Vector3.Distance(f.Pawn.Position, me.Position) > 750) { if (t > 20) Again(me, "the one from the side got stuck"); break; }
				if (home < SafeAt) Judge(true, "SAFE", "You were at your Guardian when they came from the side.");
				else Judge(false, "THEY CAME FROM THE SIDE", "One was gone for a while, and you were still up front.", "Count them all the time. One gone? Go back to your Guardian.");
				break;
		}
	}

	protected override void Rest(CCitadelPlayerPawn me) => Lane(me);

	public override HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) {
		if (e.Entity.DesignerName is Spots.Guardian or Spots.Walker) return HookResult.Stop;
		if (_they.FirstOrDefault(f => f.Is(e.Entity)) is { } foe) {
			if (!Fatal(e, foe.Pawn)) return HookResult.Continue;
			if (_step == Step.Comes && foe == _they[_who]) Judge(true, "YOU BEAT THEM", "They came from the side and you were ready.");
			else foe.Pawn.Heal(9999);
			return HookResult.Stop;
		}
		if (e.Entity.EntityIndex != me.EntityIndex) return HookResult.Continue;
		if (Judged) return HookResult.Stop;
		if (_they.Any(f => f.Is(e.Info.Attacker))) e.Info.Damage *= Bite * (_step == Step.Comes ? 1.2f : 0.4f);
		if (!Fatal(e, me)) return HookResult.Continue;
		me.Heal(9999);
		if (_step == Step.Comes) Judge(false, "THEY GOT YOU", "One was gone, and came from the side.", "Count them all the time. One gone? Go back to your Guardian.");
		else { Bad("DOWN", PlayHud.Icons.Skull); Arena.PutBack(); }
		return HookResult.Stop;
	}

	public override void CleanUp() { foreach (var f in _they) f.Bot.Leave(); _they.Clear(); RaidSoldiers(); }

	public override void TestPlay(Puppet me) {
		bool back = _step is Step.Gone or Step.Comes && !TestWrong && !Judged;
		var to = back ? Way(Mine, Theirs, 300) : _start;
		if (Flat(to - me.Pawn.Position) > 60) TestWalk(me, to); else if (Soldiers(Enemy).MinBy(s => Vector3.Distance(s.Position, me.Pawn.Position)) is { } s) TestShoot(me, s);
	}
}
