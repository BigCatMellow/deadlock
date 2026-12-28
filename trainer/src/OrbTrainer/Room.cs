using System.Drawing;
using System.Numerics;
using System.Text.Json;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>
/// The practice room: a half circle of open portal doors with names. Walk through one and it starts. Questions like "how good is the rival?",
/// your hero and the shopping quiz work the same way. Hold reload in any practice to come back here.
/// </summary>
internal sealed class Room(Drills arena) : Drill(arena) {
	private sealed record Stand(string Name, string About, Color Light, Action Pick, string? Picture = null) { public Vector3 At; }

	private static readonly Color Green = Color.FromArgb(92, 242, 176), Orange = Color.FromArgb(255, 154, 60), Purple = Color.FromArgb(180, 140, 255), Yellow = Color.FromArgb(255, 211, 92), White = Color.FromArgb(230, 230, 230);
	private const float Reach = 50, Gap = 200;

	/// <summary>On the same square. The one place found where you can walk straight to every door, except right behind you.</summary>
	private static readonly Vector3 Middle = new(-1794, 6612, 526);
	public override (Vector3 At, float Yaw) Start => (Middle, 0);

	private readonly List<Stand> _stands = new();
	private readonly List<CBeam> _lights = new(); // only if a door can't be made
	private readonly List<Portal> _doors = new();
	private readonly List<CPointWorldText> _names = new();
	private Stand? _near;
	private string _title = "", _keys = "", _why = "";

	public override string Id => "room";
	public override PlayHud.Now? Screens => null; // you walk around and read signs here
	public override string Title => _title;
	public override string Keys => _keys;
	public override string Why => _near?.About is { Length: > 0 } a ? a : _why;
	public override string Live => _near?.Name ?? "";
	public override float Score => 0;
	public override string Words => "";

	public override void SetUp() => Main();
	public override void CleanUp() {
		CBeam.RemoveAll(_lights);
		foreach (var d in _doors) d.Remove();
		_doors.Clear();
		foreach (var n in _names) if (n.IsValid) n.Remove();
		_names.Clear(); _stands.Clear(); _near = null;
	}

	public override void Tick(CCitadelPlayerPawn me) {
		// The panel tells about the door you look at.
		float Off(Stand s) => MathF.Abs(MathF.IEEERemainder(Spots.Yaw(me.Position, s.At) - me.EyeAngles.Y, 360));
		_near = _stands.Where(s => Off(s) < 12).MinBy(Off);
		if (_stands.FirstOrDefault(s => Flat(me.Position - s.At) < Reach) is not { } into) return;
		if (Drills.Testing) Drills.Log($"TEST room picked {into.Name}");
		into.Pick();
	}

	/// <summary>Puts up a new half circle of doors, with you in the middle.</summary>
	private void Show(string title, string keys, string why, IEnumerable<Stand> stands) {
		CleanUp();
		(_title, _keys, _why, Feedback) = (title, keys, why, "");
		_stands.AddRange(stands);
		int n = _stands.Count;
		// Up to three quarters of a circle, bigger when there is more to choose from.
		float radius = Math.Max(430, (n - 1) * Gap / (1.5f * MathF.PI)), step = n < 2 ? 0 : Math.Min(260 / radius, 1.5f * MathF.PI / (n - 1));
		// Orange glow for fights and hard answers, blue for the rest. If that would make them all the same, they take turns.
		static bool Warm(Stand s) => s.Light == Orange || s.Light == Yellow;
		bool same = _stands.Where(s => s.Light != White).Select(Warm).Distinct().Count() < 2;
		for (int i = 0; i < n; i++) {
			float angle = ((n - 1) / 2f - i) * step;
			var s = _stands[i];
			s.At = Spots.Ground(Middle + new Vector3(MathF.Cos(angle) * radius, MathF.Sin(angle) * radius, 0));
			var door = new Portal();
			if (door.Put(s.At, Middle, same ? i % 2 == 0 : !Warm(s), s.Picture)) _doors.Add(door);
			else if (CBeam.Create(s.At, s.At + new Vector3(0, 0, 100), 22, s.Light) is { } light) _lights.Add(light);
			if (Sign.Put(s.Name, s.At + new Vector3(0, 0, Portal.Height + 8), 100, s.Light, Middle, 0.22f) is { } name) _names.Add(name);
		}
		Arena.PutBack();
	}

	private Stand Back(Action? to = null) => new("BACK", "", White, to ?? Main, "back");
	private static Stand Go(string name, string about, Color light, string mode, string? picture = null) => new(name, about, light, () => Practice.Go(mode), picture ?? mode);
	private static string Face(Heroes h) => h.ToHeroName().ToLowerInvariant(); // the portrait page is called hero_haze and so on

	// ─── the main room ─────────────────────────────────────────────────────

	public void Main() => Show("PICK A PRACTICE", "Walk through a door.", "In a practice, hold reload to come back here.", [
		new("CHANGE HERO", "Play as somebody else.", White, () => PickHero(0), Face(OrbTrainerPlugin.PickedHero)),
		Go("WARM-UP", "Doors, aim, parry and the timed run. About 5 minutes.", Green, "warm"),
		new("ORBS AND LANE", "Orbs, soldiers, and where to stand.", Green, Lane, "lane"),
		new("AIM AND FIGHT", "Aim, dodge, parry, combos and team fights.", Orange, Fighting, "fight"),
		new("GOOD CHOICES", "Go on or go home? Stay or leave?", Orange, Choices, "stay"),
		new("MAP AND SOULS", "Camps, buildings, the urn and getting around.", Purple, Map, "tour"),
		new("ITEMS", "What to buy, and when to press it.", Yellow, Items, "shop"),
	]);
	private void Lane() => Show("ORBS AND LANE", Walk, "", [
		new("ORB LANE", "The endless 2v2 lane.", Green, () => PickLane("lane"), "lane"),
		new("1V1 LANE", "Just you against one bot.", Green, () => PickLane("duel"), "duel"),
		new("ORB DOORS", "Doors drop open and orbs come up. Shoot them fast.", Green, PickPlace, "doors"),
		new("ENDLESS WAVES", "Learn where to stand. Soldiers keep coming: fight for the orbs.", Green, () => PickLevel("wave", "HOW GOOD IS THE RIVAL?"), "wave"),
		new("SAVE A BULLET", "Keep bullets for the orbs: protect your green ones, then take the orange.", Green, PickStep, "save"),
		Go("BACK FOR THE WAVE", "Use the time between waves, and be back when the soldiers meet.", Purple, "back", "backlane"),
		new("HOLD YOUR GUARDIAN", "They push. Keep it standing.", Orange, () => PickLevel("hold", Foes), "hold"), Back()]);
	private void Fighting() => Show("AIM AND FIGHT", Walk, "", [
		Go("AIM", "One minute on a target that dodges.", Green, "aim"),
		new("DODGE SCHOOL", "One big ability at a time comes at you.", Orange, PickEnemy, "dodge"),
		new("PARRY", "A big hero swings at you.", Orange, PickFakes, "parry"),
		Go("FAKE PUNCHES", "Trick a bot into wasting its parry.", Orange, "trick"),
		Go("HERO COMBOS", "A simple combo for your hero.", Green, "combo"),
		new("ESCAPE", "Low health, somebody behind you. Get home.", Orange, () => PickLevel("escape", "HOW GOOD IS THE HUNTER?"), "escape"),
		new("TEAM FIGHT", "Short fights with friends. Shoot the weak one, and know when to leave.", Orange, () => PickLevel("team", Foes), "team"), Back()]);
	private void Choices() => Show("GOOD CHOICES", Walk, "", [
		Go("FIGHT OR RUN?", "See who is there, then choose.", Orange, "fight"),
		new("ONE MORE BUILDING?", "Their Guardian fell. Go on, or go home?", Orange, () => PickLevel("stay", Foes), "stay"),
		new("FINISH OR LET GO?", "Somebody runs home hurt. Chase, or stop?", Orange, () => PickLevel("chase", Foes), "chase"),
		new("WHO IS MISSING?", "One of them left the lane. Get back in time.", Green, () => PickLevel("missing", Foes), "missing"),
		new("MID BOSS: NOW?", "Is this the moment? Take it and get out.", Purple, () => PickLevel("boss", Foes), "boss"), Back()]);
	private void Map() => Show("MAP AND SOULS", Walk, "", [
		Go("MOVEMENT", "Every move, one at a time.", Purple, "move"),
		Go("ZIPLINE", "Ride it, and drop off at the right place.", Green, "ride"),
		Go("MAP TOUR", "Find eight places.", Purple, "tour"),
		Go("FARM ROUTE", "Three minutes of camps and boxes.", Green, "farm"),
		Go("PUSHING", "Take a Guardian and a Walker.", Orange, "push"),
		new("URN RUN", "Carry the urn while somebody hunts you.", Purple, () => PickLevel("urn", "HOW GOOD IS THE HUNTER?"), "urn"), Back()]);
	private void Items() => Show("ITEMS", Walk, "", [
		new("SHOPPING", "What is killing you, and which item helps?", Yellow, StartShop, "shop"),
		Go("USE YOUR ITEMS", "Something happens: press the item that helps.", Green, "items"), Back()]);
	private const string Walk = "Walk through a door.", Foes = "HOW GOOD ARE THEY?";

	// ─── the questions ─────────────────────────────────────────────────────

	private const string Choose = "Walk through your answer.";

	private void PickLane(string mode) => Show("WHICH LANE?", Choose, "", [.. new[] { "Left", "Middle", "Right" }.Select(l => new Stand(l.ToUpperInvariant(), "", Green, () => { OrbTrainerPlugin.KeepLane(l); Practice.Go(mode); }, l.ToLowerInvariant())), Back()]);

	private void PickLevel(string mode, string title) => Show(title, Choose, "", [.. new[] { OrbDoors.Skill.Easy, OrbDoors.Skill.Medium, OrbDoors.Skill.Hard }
		.Select(s => new Stand(s.ToString().ToUpperInvariant(), "", s == OrbDoors.Skill.Easy ? Green : s == OrbDoors.Skill.Medium ? Yellow : Orange, () => { Arena.Level(mode, s); Practice.Go(mode); }, s.ToString().ToLowerInvariant())), Back()]);

	private void PickStep() => Show("WHICH STEP?", Choose, "Start with 1. After a round you can go on to the next.", [.. SaveBullet.Steps
		.Select((s, i) => new Stand($"{i + 1}: {s.Door}", s.Goal, i == SaveBullet.Steps.Length - 1 ? Orange : Green, () => { Arena.Step(i + 1); Practice.Go("save"); }, "save")), Back()]);

	private void PickPlace() => Show("WHERE DO THEY COME UP?", Choose, "Nonstop: the doors stay shut and it has no end.", [
		new("DOORS THAT OPEN", "", Green, () => { Arena.Nonstop(false); PickOrbs(); }, "doors"), new("OVER THE WALL, NONSTOP", "", Orange, () => { Arena.Nonstop(true); PickOrbs(); }, "orbs"), Back()]);

	private void PickOrbs() => Show("WHICH ORBS?", Choose, "Green ones are yours, orange ones are the enemy's.", [
		new("ALL", "", White, () => PickRival(OrbDoors.Want.All), "orbs"), new("ONLY GREEN", "", Green, () => PickRival(OrbDoors.Want.Green), "green"), new("ONLY ORANGE", "", Orange, () => PickRival(OrbDoors.Want.Orange), "orange"), Back(PickPlace)]);

	private void PickRival(OrbDoors.Want orbs) => Show("SOMEBODY AGAINST YOU?", Choose, "A rival shoots the same orbs.", [.. new[] { OrbDoors.Skill.Off, OrbDoors.Skill.Easy, OrbDoors.Skill.Medium, OrbDoors.Skill.Hard }
		.Select(s => new Stand(s == OrbDoors.Skill.Off ? "NOBODY" : s.ToString().ToUpperInvariant(), "", s == OrbDoors.Skill.Off ? White : s == OrbDoors.Skill.Hard ? Orange : Green, () => { Arena.Colour(orbs); Arena.Level("pop", s); Practice.Go("pop"); }, s == OrbDoors.Skill.Off ? null : s.ToString().ToLowerInvariant())), Back(PickOrbs)]);

	private void PickEnemy() => Show("WHO ATTACKS YOU?", Choose, "", [new("ALL OF THEM", "", Yellow, () => { Arena.Attacker(null); Practice.Go("dodge"); }, "dodge"),
		.. DodgeDrill.Attackers.Select(h => new Stand(h.ToDisplayName().ToUpperInvariant(), "", Orange, () => { Arena.Attacker(h); Practice.Go("dodge"); }, Face(h))), Back()]);

	private void PickFakes() => Show("WITH FAKES?", Choose, "Some players stop a punch halfway to trick you.", [
		new("NO FAKES", "", Green, () => { Arena.Fakes(false); Practice.Go("parry"); }, "parry"), new("SOMETIMES A FAKE", "", Orange, () => { Arena.Fakes(true); Practice.Go("parry"); }, "trick"), Back()]);

	private const int PerPage = 14;
	private void PickHero(int page) {
		var all = Enum.GetValues<Heroes>().Where(h => h.GetHeroData()?.AvailableInGame == true).OrderBy(h => h.ToDisplayName()).ToArray();
		int pages = (all.Length + PerPage - 1) / PerPage;
		Show("PICK YOUR HERO", Choose, $"Page {page + 1} of {pages}. Some heroes take a few seconds longer to appear.", [Back(), .. all.Skip(page * PerPage).Take(PerPage).Select(h => new Stand(h.ToDisplayName().ToUpperInvariant(), "", Green, () => {
			Main();
			if (Arena.Me?.Controller is { } c && Players.FromSlot(c.Slot) is { } me) OrbTrainerPlugin.ChooseHero(me, h);
		}, Face(h))), new("MORE", "", White, () => PickHero((page + 1) % pages), "more")]);
	}

	// ─── the shopping quiz, with the same questions as the window ──────────

	private sealed record Item(string id, string name, string? why);
	private sealed record Question(string hero, string problem, string item, string[] also);
	private sealed record Shop(Item[] items, Question[] questions);
	private static Shop? _shop;
	private static Shop Book => _shop ??= JsonSerializer.Deserialize<Shop>(typeof(Room).Assembly.GetManifestResourceStream("shop.json")!)!;
	private static string NameOf(string item) => Book.items.First(i => i.id == item).name;

	private Question[] _quiz = [];
	private int _asked, _right;

	private void StartShop() {
		_quiz = [.. Book.questions]; Random.Shared.Shuffle(_quiz); _quiz = _quiz[..10];
		_asked = _right = 0;
		Ask();
	}

	private void Ask() {
		var q = _quiz[_asked];
		var wrong = Book.items.Select(i => i.id).Where(i => i != q.item && !q.also.Contains(i)).ToArray();
		Random.Shared.Shuffle(wrong);
		string[] choices = [.. wrong[..3], q.item];
		Random.Shared.Shuffle(choices);
		Show("WHAT DO YOU BUY?", q.problem, $"Question {_asked + 1} of {_quiz.Length}. {_right} right so far.", choices.Select(c => new Stand(NameOf(c).ToUpperInvariant(), "", Yellow, () => Answer(q, c), c)));
	}

	private void Answer(Question q, string choice) {
		bool ok = choice == q.item;
		if (ok) _right++;
		_asked++;
		if (Drills.Testing) Drills.Log($"TEST shop {_asked} {(ok ? "right" : "wrong")}");
		string also = q.also.Length == 0 ? "" : $"Also good here: {string.Join(", ", q.also.Take(3).Select(NameOf))}.";
		Show(ok ? $"YES! {NameOf(q.item).ToUpperInvariant()}" : $"{NameOf(q.item).ToUpperInvariant()} HELPS MORE", Book.items.First(i => i.id == q.item).why ?? "", also,
			[new(_asked < _quiz.Length ? "NEXT" : "HOW DID I DO?", "", ok ? Green : Orange, _asked < _quiz.Length ? Ask : ShopDone, "more")]);
	}

	private void ShopDone() {
		Progress.Add("shop", 100f * _right / _quiz.Length, $"{_right} of {_quiz.Length} right");
		Show($"{_right} OF {_quiz.Length} RIGHT", "See what is killing you. There is an item against each thing.", "Saved.", [new("AGAIN", "", Yellow, StartShop, "shop"), Back()]);
	}

	// ─── the test player walks through the doors it is told to ───────────────

	public string? TestWant;
	private Stand? _testTo;
	private float _testSince;
	public override void TestPlay(Puppet me) {
		if (_stands.FirstOrDefault(s => s.Name == TestWant) is not { } to) return;
		if (to != _testTo) { _testTo = to; _testSince = Now; }
		else if (Now - _testSince > 8) { // it can't get there: say so and go on
			Drills.Log($"TEST room can't reach {to.Name} number {_stands.IndexOf(to)} at {to.At}, stuck at {me.Pawn.Position}");
			_testTo = null; to.Pick(); return;
		}
		me.WalkTo = to.At; me.LookAt = to.At + new Vector3(0, 0, 60);
	}
	/// <summary>Any door but BACK, and the wrong shop item every third time.</summary>
	public string? TestAny() {
		if (_quiz.Length > 0 && _asked < _quiz.Length && _title == "WHAT DO YOU BUY?") { string right = NameOf(_quiz[_asked].item).ToUpperInvariant(); return _stands.First(s => s.Name == right == (_asked % 3 != 2)).Name; }
		return _stands.FirstOrDefault(s => s.Name != "BACK")?.Name;
	}
	/// <summary>How many names stand upright, face the middle, read left to right and are centred.</summary>
	public string TestSigns => $"{_names.Count(n => Sign.Check(n, Middle) is { Up: > 0.99f, Front: > 0.99f, Reads: > 0.99f } && (int)n.JustifyHorizontal == 1)} of {_stands.Count}";
	/// <summary>Doors that stand, and pictures in them.</summary>
	public string TestDoors => $"doors {_doors.Count(d => d.Parts > 0)} of {_stands.Count} pictures {_doors.Count(d => d.Picture)} of {_stands.Count(s => s.Picture != null)} blue {_doors.Count(d => d.Blue)} first {_doors.FirstOrDefault()?.Size} last {_doors.LastOrDefault(d => d.Picture)?.Size}";
	public bool IsMain => _title == "PICK A PRACTICE";
	/// <summary>The door in the main room that leads to this one.</summary>
	public static string TestGroup(string name) => name switch {
		"ORB LANE" or "1V1 LANE" or "ORB DOORS" or "ENDLESS WAVES" or "SAVE A BULLET" or "BACK FOR THE WAVE" or "HOLD YOUR GUARDIAN" => "ORBS AND LANE",
		"AIM" or "DODGE SCHOOL" or "PARRY" or "FAKE PUNCHES" or "HERO COMBOS" or "ESCAPE" or "TEAM FIGHT" => "AIM AND FIGHT",
		"FIGHT OR RUN?" or "ONE MORE BUILDING?" or "FINISH OR LET GO?" or "WHO IS MISSING?" or "MID BOSS: NOW?" => "GOOD CHOICES",
		"MOVEMENT" or "ZIPLINE" or "MAP TOUR" or "FARM ROUTE" or "PUSHING" or "URN RUN" => "MAP AND SOULS",
		"SHOPPING" or "USE YOUR ITEMS" => "ITEMS", _ => name };
	public string[] TestNames => [.. _stands.Select(s => s.Name)];
}
