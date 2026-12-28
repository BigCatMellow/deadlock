using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>"Go to the secret shop." Eight places a round. If it takes long, a light and an arrow in words help you.</summary>
internal sealed class TourDrill(Drills arena) : Drill(arena) {
	private const int Stops = 8;
	private sealed record Place(string Name, string Tip, Vector3 At, float Near = 450);

	private static readonly Place[] All = [
		new("The Mid Boss", "In the pit under the middle of the map.", new(0, 0, -823), 800),
		new("The secret shop on the left", "Under the street, between the middle and left lane.", new(-3920, 1120, -80)),
		new("The secret shop on the right", "Under the street, between the middle and right lane.", new(3920, -1120, -80)),
		new("Your shop in the middle lane", "Next to your Guardian there.", new(1024, -1248, 440)),
		new("The enemy shop in the middle lane", "Next to their Guardian there. It sells to you too.", new(-910, 1248, 440)),
		new("Your shop in the left lane", "Beside your left Guardian.", new(-8832, -1944, 312)),
		new("Your shop in the right lane", "Beside your right Guardian.", new(6432, -1760, 312)),
		new("The urn spot on the left", "Halfway up the left side of the map.", new(-6592, -8, 192)),
		new("The urn spot on the right", "Halfway up the right side of the map.", new(6304, -96, 192)),
		new("Your Guardian in the middle lane", "The first tower of your team there.", new(0, -1792, 376)),
		new("Your Walker in the middle lane", "The big one, behind your Guardian.", new(-1288, -3472, 391), 600),
		new("Your Walker in the left lane", "Behind your left Guardian.", new(-6272, -4736, 398), 600),
		new("Your Walker in the right lane", "Behind your right Guardian.", new(5628, -5060, 414), 600),
		new("The enemy Walker in the middle lane", "Behind their Guardian. Nothing can hurt you in here.", new(1288, 3472, 391), 600),
	];

	private readonly Beacon _light = new();
	private readonly List<Place> _todo = new();
	private Place _p = All[0];
	private int _done, _alone;
	private float _since, _help, _sum, _next, _long;
	private bool _helped;
	private string _hint = "";

	public override string Id => "tour";
	public override string Title => $"GO TO: {_p.Name.ToUpperInvariant()}";
	public override string Keys => _helped ? $"{_p.Tip}\n{_hint}" : _p.Tip;
	public override string Why => "After a while a green light shows you the way. Try to get there before that.";
	public override string Live => $"{_done} of {Stops}, {Now - _since:F0} s";
	public override float Score => _done == 0 ? 0 : 100f * _alone / Stops;
	public override string Words => $"Found {_alone} of {Stops} without help, {(_done == 0 ? 0 : _sum / _done):F0} s each";
	public override string Heading => "MAP TOUR";
	public override string Goal => "The top of the screen names a place. Go there.";
	protected override string CardTitle => Heading;
	protected override (string, PlayHud.Tick) Line => (_helped ? "FOLLOW THE LIGHT" : "FIND THE SPOT", PlayHud.Tick.Open);
	protected override string Top => $"{_p.Name.ToUpperInvariant()}\n{Keys}";
	protected override (string, string, string)[] Numbers => [("TIME", $"{(_next > 0 ? 0 : Now - _since):F0}", BeatBar.Cream), ("FOUND", $"{_alone}", BeatBar.Green), ("WITH HELP", $"{_done - _alone}", BeatBar.Orange)];
	public override string Big => $"FOUND {_alone} OF {Stops}";
	public override string Tip => _alone < 6 ? "Look at the small map before you run." : "";
	public override bool Roams => true;
	public override (Vector3 At, float Yaw) Start => (Spots.Ground(new(0, -900, 350)), 90);

	public override void Begin() {
		base.Begin();
		_done = _alone = 0; _sum = 0;
		_todo.Clear(); _todo.AddRange(All);
		if (Arena.Me is { } me) Pick(me);
	}

	/// <summary>One of the four nearest you haven't had, so you don't spend the round running.</summary>
	private void Pick(CCitadelPlayerPawn me) {
		var near = _todo.Where(p => Vector3.Distance(p.At, me.Position) > 1200).OrderBy(p => Vector3.Distance(p.At, me.Position)).Take(4).ToArray();
		_p = near[Random.Shared.Next(near.Length)];
		_todo.Remove(_p);
		_long = Nav.FindPath(me.Position, Spots.Ground(_p.At), allowPartial: true)?.Length ?? Vector3.Distance(_p.At, me.Position) * 1.4f;
		_since = Now; _help = Now + 8 + _long / 330; _helped = false; _next = 0;
		_light.Hide();
	}

	public override void Tick(CCitadelPlayerPawn me) {
		if (_next > 0) {
			if (Now < _next) return;
			if (_done >= Stops) { _light.Hide(); Finished = true; } else Pick(me);
			return;
		}
		if (!_helped && Now > _help) { _helped = true; _light.Show(_p.At); Feedback = "Here, follow the green light."; }
		if (_helped) _hint = $"It is {Where(me, _p.At)}.";
		if (Flat(_p.At - me.Position) > _p.Near || MathF.Abs(_p.At.Z - me.Position.Z) > 330) return;
		float took = Now - _since;
		_done++; _sum += took; if (!_helped) _alone++;
		Feedback = _helped ? $"There it is. {took:F0} s, with help." : $"Found it! {took:F0} s.";
		Good(_helped ? "THERE IT IS" : "FOUND IT", 2);
		if (Drills.Testing) Drills.Log($"TEST place {_done} {_p.Name}: way {_long:F0}, {Feedback}");
		_next = Now + 2;
	}

	public override void CleanUp() => _light.Hide();

	private NavPathFollower? _path;
	private float _pathAt;
	public override void TestPlay(Puppet me) {
		if (_next > 0) return;
		if (_done == 1 && !_helped) return; // the second place is always with help
		if (Now > _pathAt) { _pathAt = Now + 0.6f; _path = Nav.FindPath(me.Pawn.Position, Spots.Ground(_p.At), allowPartial: true) is { } p ? new(p) : null; }
		// Halfway it is put near the end: this checks the places, not the walking.
		if (Now - _since > (_done % 2 == 0 ? 4 : _help - _since + 2) && _path is { } far && far.Path.Length > 1500) { me.Pawn.Teleport(position: Spots.Along(far.Path, far.Path.Length - 900)); _pathAt = 0; return; }
		if (Now > _help + 20) { me.Pawn.Teleport(position: Spots.Ground(_p.At)); _pathAt = 0; return; } // caught on a ledge close by
		me.WalkTo = _path?.Update(me.Pawn.Position);
		me.LookAt = (me.WalkTo ?? _p.At) with { Z = me.Pawn.EyePosition.Z };
		if (_path?.ShouldJump(me.Pawn.Position) == true) me.Hold |= InputButton.Mantle;
	}
}
