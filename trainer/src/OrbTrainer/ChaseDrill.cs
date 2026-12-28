using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>Somebody runs home hurt. Get them, or stop in time: near their Guardian a friend waits, and it shoots you too.</summary>
internal sealed class ChaseDrill(Drills arena) : SceneDrill(arena) {
	private static readonly Vector3 Theirs = new(8128, 1856, 248), Mine = new(7040, -1984, 256);
	private const float Deep = 1150;
	private readonly List<Fighter> _they = new();
	private readonly Heroes[] _who = [Heroes.Haze, Heroes.Wraith];
	private bool _easy, _home, _stood;
	private float _homeAt, _dealt;
	private bool[] _plan = [];
	private Vector3 _start, _door, _friendAt;

	public override string Id => "chase";
	public override string Title => "FINISH OR LET GO?";
	public override string Goal => "Somebody runs home hurt. Finish them, but stop before you get close to their Guardian.";
	protected override int Scenes => 8;
	protected override string Facts => _home ? "They are home. Don't go closer!" : $"{(_easy ? "Close to you, and nearly dead." : "Far ahead, with a lot of health left.")}\nTheir Guardian and a friend are at the end of the lane.";
	public override bool Roams => true;
	public override (Vector3 At, float Yaw) Start { get { Plan(); return (_start, Spots.Yaw(_start, Way(Theirs, Mine, 1500))); } }
	public override IEnumerable<Puppet?> Puppets => _they.Select(f => f.Bot);

	private void Plan() { if (_start != default) return; _start = Way(Theirs, Mine, 3300); _door = Way(Theirs, Mine, 150); _friendAt = Way(Theirs, Mine, 420); }
	public override void SetUp() { Plan(); if (_they.Count == 0) foreach (var h in _who) if (Fighter.Add(h, Enemy, _door) is { } f) _they.Add(f); }
	public override void Begin() { _plan = [true, false, true, false, true, true, false, true]; Random.Shared.Shuffle(_plan); base.Begin(); }

	protected override void Ask(CCitadelPlayerPawn me) {
		if (_they.Count < 2) { Drills.Log("WARNING: nobody to chase"); Finished = true; return; }
		_easy = _plan[_done]; _home = _stood = false; _dealt = 0;
		Arena.PutBack(); SetHealth(me, 80);
		_they[0].Put(Way(Theirs, Mine, _easy ? 2800 : 2250), _easy ? 35 : 85);
		_they[1].Put(_friendAt);
	}

	protected override void Play(CCitadelPlayerPawn me) {
		var (runner, friend) = (_they[0], _they[1]);
		float deep = Flat(me.Position - Theirs);
		if (Vector3.Distance(me.Position, friend.Pawn.Position) < 1000) friend.Fight(me, 600, Miss); else friend.Stand(me.EyePosition);
		if (!_home) {
			if (Since > 0.8f) runner.Run(_door, _easy ? 310 : 400); else runner.Stand(me.EyePosition);
			if (Since > 16) { Again(me, "the runner got stuck"); return; }
			if (Flat(runner.Pawn.Position - _door) < 160) { _home = true; _homeAt = Now; }
			else if (!_easy && Hints && Since is > 3 and < 3.3f) Tell(PlayHud.Icons.Leave, "LET GO", 1.5f);
		}
		else { if (Vector3.Distance(me.Position, runner.Pawn.Position) < 1000) runner.Fight(me, 600, Miss); else runner.Stand(me.EyePosition); }
		_stood |= deep < Deep;
		if (_stood && deep < Deep - 250) { Judge(false, "TOO DEEP", "Their Guardian and a friend were waiting for you.", "Stop when their Guardian comes into view."); return; }
		if (!_home || Now < _homeAt + 2.5f) return;
		if (_easy && _dealt <= 0) Judge(false, "SHOOT SOONER", "They were nearly dead and right in front of you.", "Shoot at once when somebody turns around hurt.");
		else if (_easy) Judge(false, "GOT AWAY", "This one you could finish. Stopping there was right.", "Aim ahead of them, and reload before the chase.");
		else Judge(true, "GOOD, YOU LET GO", "Too far and too healthy. You kept your own life.");
	}

	protected override void Rest(CCitadelPlayerPawn me) { foreach (var f in _they) f.Stand(me.EyePosition); }

	public override HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) {
		if (e.Entity.DesignerName is Spots.Guardian or Spots.Walker || Judged) return HookResult.Stop;
		if (e.Entity.EntityIndex == me.EntityIndex) {
			if (_they.Any(f => f.Is(e.Info.Attacker))) e.Info.Damage *= Bite;
			if (!Fatal(e, me)) return HookResult.Continue;
			if (Flat(me.Position - Theirs) > Deep + 500) Judge(false, "THEY GOT YOU", "You were not too deep, but too low to go on.", "Watch your own health when you chase.");
			else Judge(false, "TOO DEEP", "You died for a kill you didn't need.", "Stop when their Guardian comes into view.");
			return HookResult.Stop;
		}
		if (_they.FirstOrDefault(f => f.Is(e.Entity)) is not { } foe) return HookResult.Continue;
		if (foe == _they[0]) _dealt += e.Info.Damage;
		if (!Fatal(e, foe.Pawn)) return HookResult.Continue;
		if (foe == _they[0]) Judge(true, "GOT THEM", _easy ? "Close and nearly dead: finish it." : "That was a long way. Great shooting!");
		else foe.Put(_friendAt);
		return HookResult.Stop;
	}

	public override void CleanUp() { foreach (var f in _they) f.Bot.Leave(); _they.Clear(); }

	public override void TestPlay(Puppet me) {
		if (Judged || _they.Count < 2) return;
		if (TestWrong) { TestWalk(me, Theirs); return; }
		if (!_easy) return;
		var foe = _they[0].Pawn;
		if (Vector3.Distance(foe.Position, me.Pawn.Position) > 700 && Flat(me.Pawn.Position - Theirs) > Deep + 300) me.WalkTo = _chase.Next(me.Pawn, foe.Position, out _);
		TestShoot(me, foe);
	}
	private readonly Walker _chase = new();
}
