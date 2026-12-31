using System.Numerics;
using DeadworksManaged.Api;
using DeadworksManaged.Api.UI;

namespace OrbTrainer;

/// <summary>Runs the drills on a big open square: countdown, round, result, again. The warm-up does each once and ends with the timed run.</summary>
public sealed class Drills : DeadworksPluginBase {
	public override string Name => "Drills";

	private static readonly string Test = Environment.GetEnvironmentVariable("ORB_SELFTEST") is { } t && t.StartsWith("drill") ? t : "";
	internal static bool Testing => Test != "";
	internal static bool IsTester(int slot) => Testing && _me?._tester?.Slot == slot;
	/// <summary>The server's log treats a percent sign as a code, so it is written out.</summary>
	internal static void Log(string s) => Console.WriteLine($"[Drills] {s.Replace("%", " percent")}");

	// Found by letting bots shoot around: flat, and over 1700 units clear all the way across.
	internal readonly Vector3 Home = new(-1468, 5812, 523);
	internal readonly float Yaw = 120;

	private enum Phase { Ready, Go, Result, Summary }
	private const float Count = 3, ShowFor = 7, WaitFor = 60; // the new result waits for a button, but never for good

	private Drill[] _all = [];
	private Room _room;
	private Drill _now;
	private static Drills? _me;
	private Phase _phase;
	private float _phaseAt, _second;
	private int _slot = -1;
	private bool _placed, _panelUp, _dead;
	private SchoolHud.Page _shown;
	private readonly List<string> _summary = new();
	private string _result = "";

	public Drills() { _me = this; Build(); }

	/// <summary>Fresh ones for every map, as the clock starts again and everything in them is gone.</summary>
	[System.Diagnostics.CodeAnalysis.MemberNotNull(nameof(_now), nameof(_room))]
	private void Build() {
		_room = new Room(this);
		_all = [new OrbDoors(this), new AimDrill(this), new ParryDrill(this), new ComboDrill(this), new WaveRace(this),
			new DodgeDrill(this), new FarmDrill(this), new FightDrill(this), new EscapeDrill(this), new TrickDrill(this), new TourDrill(this), new PushDrill(this), new UrnDrill(this), new SaveBullet(this),
			new StayDrill(this), new TeamDrill(this), new BackDrill(this), new ChaseDrill(this), new HoldDrill(this), new MissingDrill(this), new ItemsDrill(this), new BossDrill(this), new RideDrill(this), new LooksDrill(this)];
		_now = Chosen();
	}
	private Drill Chosen() => Practice.Mode == "room" ? _room : _all.FirstOrDefault(d => Mode(d) == Practice.Mode) ?? _all[0];
	private static string Mode(Drill d) => d is ParryDrill ? "parry" : d.Id;

	// ─── the practice room ─────────────────────────────────────────────────

	/// <summary>Another practice was chosen, or the room.</summary>
	internal static void Open() { if (_me is { } m) { m._summary.Clear(); m.Switch(m.Chosen()); } }
	/// <summary>Off to something that isn't a drill.</summary>
	internal static int Leave() {
		if (_me is not { } m) return -1;
		if (Practice.Borrowed) MovementSchool.GiveBack();
		m._now.CleanUp();
		if (m.Player is { IsBot: false } p) { SchoolHud.Hide(p); PlayHud.Hide(p); }
		int slot = m._slot;
		m._slot = -1; m._placed = m._panelUp = false;
		return slot;
	}
	internal static void Prepare() { if (_me is not { } m) return; m._summary.Clear(); m._dead = false; m._now = m.Chosen(); Settings(); }
	internal static void Enter(CCitadelPlayerController player) => _me?.Join(player);
	internal Drill Playing => _now;
	internal static void Later(int ms, Action what) => _me?.Timer.Once(ms.Milliseconds(), what);

	internal void Colour(OrbDoors.Want orbs) => Doors.Colour = orbs;
	internal void Nonstop(bool on) => Doors.Nonstop = on;
	internal void Attacker(Heroes? hero) => _all.OfType<DodgeDrill>().First().Only(hero);
	internal void Step(int step) => _all.OfType<SaveBullet>().First().Step = step;
	internal void Fakes(bool on) => _all.OfType<ParryDrill>().First().Fakes = on;
	internal void Level(string mode, OrbDoors.Skill how) {
		if (mode == "pop") Doors.Rival = how; else if (mode == "wave") Wave.Rival = how; else _all.First(d => d.Id == mode).Rate(how);
	}

	internal CCitadelPlayerController? Player => _slot >= 0 ? Players.FromSlot(_slot) : null;
	internal CCitadelPlayerPawn? Me => Player?.GetHeroPawn();
	private OrbDoors Doors => (OrbDoors)_all[0];
	private WaveRace Wave => (WaveRace)_all[4];

	/// <summary>A place on the square: so far ahead of the starting spot, and so far to the left.</summary>
	internal Vector3 Spot(float ahead, float left) {
		var at = Home + Turn(new Vector3(ahead, left, 0));
		return Nav.GetNearestPoint(at, 150) is { } ground ? at with { Z = ground.Z } : at;
	}

	internal Vector3 Turn(Vector3 v) {
		float a = Yaw * MathF.PI / 180;
		return new(v.X * MathF.Cos(a) - v.Y * MathF.Sin(a), v.X * MathF.Sin(a) + v.Y * MathF.Cos(a), v.Z);
	}

	internal void PutBack() {
		if (Me is not { } me) return;
		var (at, yaw) = _now.Start;
		PutAt(me, at, yaw);
	}

	internal static void PutAt(CCitadelPlayerPawn me, Vector3 at, float yaw) {
		me.TeleportWithView(at + new Vector3(0, 0, 4), new Vector3(0, yaw, 0));
		me.Teleport(velocity: Vector3.Zero);
	}

	// ─── set-up, joining and leaving ───────────────────────────────────────

	public override void OnLoad(bool isReload) {
		UI.ClientResync += Resync;
		PlayHud.Listen((slot, what) => { if (slot == _slot) Choose(what); });
		Timer.Every(100.Milliseconds(), Refresh);
	}

	public override void OnUnload() => UI.ClientResync -= Resync;
	private void Resync(int slot) { if (slot == _slot) { _panelUp = false; PlayHud.Forget(); } }

	public override void OnPrecacheResources() => Portal.Load();

	public override void OnStartupServer() {
		if (Practice.FirstMap) { // it comes up before we can ask for the doors, so load it once more. Nobody is here yet.
			Timer.Once(100.Milliseconds(), () => { Practice.FirstMap = false; if (!Server.ChangeMap("dl_midtown")) { Log("WARNING: could not load the map again"); OrbTrainerPlugin.TellReady(); } });
			return;
		}
		_slot = -1; _tester = null;
		_second = _chatAt = 0; _phase = Phase.Ready;
		_placed = _panelUp = _dead = false;
		Build();
		if (!Practice.Drill) return;
		Settings();
		OrbTrainerPlugin.TellReady();
		if (Testing) Timer.Once(4.Seconds(), StartTest);
	}

	private static void Settings() {
		foreach (var (name, value) in new[] { ("citadel_solo_bot_match", "0"), ("citadel_trooper_spawn_enabled", "0"), ("citadel_koth_enabled", "0"), ("citadel_allow_duplicate_heroes", "1"),
			("citadel_start_players_on_zipline", "0"), ("citadel_allow_purchasing_anywhere", "1"), ("citadel_player_spawn_time_max_respawn_time", "3") })
			if (!Practice.Set(name, value)) Log($"WARNING: could not set {name}");
	}

	public override void OnClientFullConnect(ClientFullConnectEvent args) {
		if (Practice.Drill && args.Controller is { IsBot: false } player) Join(player);
	}

	private void Join(CCitadelPlayerController player) {
		if (_slot >= 0 && _slot != player.Slot) { Chat.PrintToChat(player, "Someone is already practising here."); return; }
		_slot = player.Slot;
		PlayHud.Forget();
		_panelUp = _placed = false;
		player.ChangeTeam(2);
		Practice.GiveHero(player);
		Timer.Once(8.Seconds(), () => {
			if (!Practice.Drill || _slot != player.Slot) return;
			if (_now == _room) { Say("Welcome!", "Walk through a door to start a practice."); return; }
			if (Practice.Warm) { Say("Warm-up. You can type:", "/skip: next part", "/again: start over"); return; }
			Say("Rounds start by themselves.", "Hold reload: all practices", "/again: start over");
			if (_now is ParryDrill) Say("/fakes on: some punches are fake", "/fakes off: only real ones");
			if (_now == Doors) Say("/orbs all, green or orange", "/rival off, easy, medium or hard");
		});
	}

	public override void OnClientDisconnect(ClientDisconnectedEvent args) {
		if (!Practice.Drill) return;
		if (args.Slot == _slot) { _slot = -1; _placed = false; _now.CleanUp(); Practice.Borrowed = false; }
		args.Controller?.RemoveWithPawns();
	}

	// ─── rounds ────────────────────────────────────────────────────────────

	private void Switch(Drill next) {
		if (Practice.Borrowed) { Practice.Borrowed = false; MovementSchool.GiveBack(); _panelUp = false; }
		if (_now != next) { _now.CleanUp(); _now = next; }
		if (!_now.Roams) ClearSquare();
		_now.SetUp();
		Ready();
	}

	internal void Ready() {
		Bots.SetAiEnabled(Test == "drillfake"); // a pretend player only gets button presses with the AI on
		_phase = Phase.Ready; _phaseAt = GlobalVars.CurTime + Count;
		_now.Feedback = "";
		PutBack();
		if (_now == _room) _phase = Phase.Go; // nothing to count down to
	}

	/// <summary>A button on the result, or the same typed in chat.</summary>
	private void Choose(string what) {
		if (!Busy || _phase is not (Phase.Result or Phase.Summary)) return;
		if (Testing) Log($"TEST chose {what}");
		if (what == "room") { Practice.Go("room"); return; }
		if (what == "next" || Practice.Warm && _phase == Phase.Result) { Next(); return; }
		if (_phase == Phase.Summary) { _summary.Clear(); Switch(_all[0]); return; }
		if (what == "harder") _now.Harder();
		Ready();
	}

	private void Over() {
		float? usual = Progress.Usual(_now.SavedAs);
		Progress.Add(_now.SavedAs, _now.Score, _now.Words);
		_result = usual is not { } u ? "Saved. Next time you'll see if you got better."
			: Math.Abs(_now.Score - u) < 0.02f * Math.Max(u, 1) ? "About the same as usual."
			: _now.Score > u != _now.LowIsGood ? "Better than usual!" : "A bit below your usual.";
		_summary.Add($"{Name_(_now.Id)}: {_now.Words}");
		Log($"round over: {_now.Id} {_now.Score:F2} {_now.Words}. {_result}");
		_phase = Phase.Result; _phaseAt = GlobalVars.CurTime + (Practice.Warm || Testing && _now is not SaveBullet ? ShowFor : WaitFor);
		Refresh(); // the result at once
		if (Testing && _now is SaveBullet { CanHarder: true }) Timer.Once(500.Milliseconds(), () => Choose("harder"));
	}

	private static string Name_(string id) => id switch { "pop" => "Doors", "aim" => "Aim", "parry" => "Parry", "fakes" => "Parry", "wave" => "Waves", "save" => "Bullet", "dodge" => "Dodge", "farm" => "Farm", "fight" => "Fight",
		"escape" => "Escape", "trick" => "Trick", "tour" => "Map", "push" => "Push", "urn" => "Urn", "stay" => "Building", "team" => "Team", "back" => "Back", "chase" => "Finish", "hold" => "Hold", "missing" => "Missing", "items" => "Items", "boss" => "Boss", "ride" => "Zipline", "looks" => "Popups", "room" => "Practice room", _ => "Combo" };

	private void Next() {
		if (!Practice.Warm) { Ready(); return; }
		int i = Array.IndexOf(_all, _now) + 1;
		if (i < _all.Length && _all[i] is not ComboDrill) { Switch(_all[i]); return; }
		_now.CleanUp();
		if (Player is not { } player) return;
		// Bots only run at full speed with this on, and then their own AI drives them. In here that is just the test player.
		Practice.Borrowed = true;
		_panelUp = false;
		MovementSchool.Borrow(player, laps: 2, best => {
			_summary.Add($"Run: {best:F1} s");
			Practice.Borrowed = false;
			_panelUp = false;
			_phase = Phase.Summary;
			PutBack();
			Log($"TEST warm-up done: {string.Join(" | ", _summary)}");
		});
	}

	public override void OnGameFrame(bool simulating, bool firstTick, bool lastTick) {
		if (!Practice.Drill || Practice.Borrowed || Me is not { } me) return;
		if (HeroGuard.Check(_slot)) _placed = false;
		if (me.Health <= 0) {
			if (_now.Roams && _phase == Phase.Go) { if (!_dead) { _dead = true; _now.Died(); } }
			else _placed = false;
			return;
		}
		if (_dead) { _dead = false; PutBack(); }
		float now = GlobalVars.CurTime;
		if (!_placed) { _placed = true; Switch(_now); return; }
		if (now > _second) {
			_second = now + 1;
			foreach (var a in me.AbilityComponent.Abilities) if (a.IsSignature && !a.IsUnlocked) a.UpgradeBits |= 1; // all four abilities, from the start
			if ((_now.Heals || _phase != Phase.Go) && me.Health < me.GetMaxHealth()) me.Heal(9999);
			if (!_now.Roams && Vector3.Distance(me.Position, _now == _room ? _room.Start.At : Home) > 1700) PutBack();
		}
		switch (_phase) {
			case Phase.Ready:
				_now.Idle();
				if (now >= _phaseAt) { _now.Begin(); _phase = Phase.Go; if (_now is not OrbDoors) _now.Feedback = "Go!"; }
				break;
			case Phase.Go:
				var was = _now;
				_now.Tick(me);
				if (_now != was || _phase != Phase.Go || !Practice.Drill) break; // you picked something in the room
				if (_heroes.Count > 0) NextHero(me);
				if (_now.Finished) Over();
				break;
			case Phase.Result:
				_now.Idle();
				if (now >= _phaseAt) Next();
				break;
		}
	}

	/// <summary>
	/// The square belongs to the other team in a real match, so the guards of its base would shoot at you. Guardians and Walkers stay:
	/// they are over 3600 away, and the middle lane needs them (once removed they can't be brought back).
	/// </summary>
	private void ClearSquare() {
		foreach (var e in Entities.All.Where(e => e.DesignerName is "npc_barrack_boss" or "npc_base_defense_sentry" && Vector3.Distance(e.Position, Home) < 5000).ToArray()) e.Remove();
	}

	// ─── passing things on to the drill ────────────────────────────────────

	private static float Flat(Vector3 v) => new Vector2(v.X, v.Y).Length();
	private bool Busy => Practice.Drill && !Practice.Borrowed;

	public override void OnEntitySpawned(EntitySpawnedEvent args) { foreach (var d in _all) d.Spawned(args.Entity); } // always: orbs are made once and used again
	public override void OnEntityDeleted(EntityDeletedEvent args) { foreach (var d in _all) d.Deleted(args.Entity); }

	public override void OnModifierEvent(ModifierEvent args) { if (Busy && _phase == Phase.Go && Me is { } me) _now.On(args, me); }

	public override HookResult OnTakeDamage(TakeDamageEvent args) {
		if (!Busy || Me is not { } me) return HookResult.Continue;
		if (_phase == Phase.Go) return _now.Hurt(args, me);
		return args.Entity.DesignerName == "player" ? HookResult.Stop : HookResult.Continue;
	}

	[GameEventHandler("currency_denied")]
	public HookResult OnDenied(GameEvent e) {
		if (Busy && e.GetBool("is_denier") && e.GetPlayerPawn("userid") is { } by) _now.Denied(by);
		return HookResult.Continue;
	}

	public override void OnProcessUsercmds(ProcessUsercmdsEvent args) {
		if (!Busy) return;
		if (args.PlayerSlot == _slot) Crosshair.Read(args);
		if (args.PlayerSlot == _tester?.Slot) {
			_tester.Hold = 0; _tester.WalkTo = null;
			if (Me is { } now) _tester.Pawn = now; // it can get a new body with a new hero
			if (Test == "drillroom") RoomTest(_tester);
			else if (_phase == Phase.Go) _now.TestPlay(_tester);
			_tester.Write(args);
			if (OrbDoors.Coached == "camera") foreach (var cmd in args.Usercmds) { // aims like a person: from a camera beside the hero
				var eye = _tester.Pawn.EyePosition; var side = Vector3.Normalize(Vector3.Cross(_tester.LookAt - eye, Vector3.UnitZ));
				var from = eye + side * 40 + new Vector3(0, 0, 12); var to = _tester.LookAt - from;
				cmd.VecCameraPosition = new CMsgVector { X = from.X, Y = from.Y, Z = from.Z };
				cmd.Base.Viewangles = new CMsgQAngle { X = -MathF.Atan2(to.Z, Flat(to)) * 180 / MathF.PI, Y = MathF.Atan2(to.Y, to.X) * 180 / MathF.PI, Z = 0 };
				Crosshair.Read(args);
			}
			return;
		}
		foreach (var p in _now.Puppets) if (p?.Slot == args.PlayerSlot) p.Write(args);
	}

	// ─── the panel ─────────────────────────────────────────────────────────

	/// <summary>Only the room still has the panel at the side.</summary>
	private SchoolHud.Page Page() => new(Name_(_now.Id).ToUpperInvariant(), _now.Title, _now.Keys, _now.Why, _now.Live, _now.Feedback);

	/// <summary>What you can pick on the result.</summary>
	private string[] Buttons => Practice.Warm && _phase == Phase.Result ? ["next", "room"] : _now.CanHarder && _phase == Phase.Result ? ["again", "harder", "room"] : ["again", "room"];

	private float _chatAt;
	private string _said = "";
	private void Refresh() {
		if (!Busy || !_placed || Player is not { } player || player.IsBot && !Testing) return;
		if (_now.Screens is { } screens) {
			if (_panelUp) { SchoolHud.Hide(player); _panelUp = false; }
			if (!PlayHud.Can(player)) { // no add-on: the main things in chat
				string key = $"{_now.Id} {_phase} {(_phase == Phase.Go ? screens.Top : "")}";
				if (key == _said) return;
				_said = key;
				Say(_phase switch { Phase.Ready => $"{_now.Heading}\n{_now.Goal}", Phase.Result => $"{_now.Words}\n{_now.Tip}\nType /{string.Join(" or /", Buttons)}",
					Phase.Summary => $"All warmed up!\n{string.Join("\n", _summary)}", _ => screens.Top == "" ? "Go!" : screens.Top });
				return;
			}
			if (_phase == Phase.Ready) PlayHud.Before(player, _now.Heading, _now.Goal, $"{Math.Max(1, MathF.Ceiling(_phaseAt - GlobalVars.CurTime)):F0}");
			else if (_phase == Phase.Go) PlayHud.During(player, screens);
			else if (_phase == Phase.Summary) PlayHud.After(player, "ALL WARMED UP!", string.Join("\n", _summary), "All saved. See My progress in the window.", "", Buttons);
			else PlayHud.After(player, _now.Big.ToUpperInvariant(), _now.Words, _result, _now.Tip, Buttons);
			return;
		}
		PlayHud.Hide(player);
		if (player.IsBot) return;
		if (_panelUp) { var page = Page(); SchoolHud.Update(player, page, _shown); _shown = page; }
		else if (UI.HasClientBootstrap(_slot)) { _shown = Page(); SchoolHud.Show(player, _shown); _panelUp = true; }
		else if (GlobalVars.CurTime - _chatAt > 1) { // no add-on: the main things in chat
			_chatAt = GlobalVars.CurTime;
			var page = Page();
			if (page.Title != _shown.Title) Say(page.Title, page.Keys);
			_shown = page;
		}
	}

	private void Say(params string[] lines) => Talk.Say(_slot, lines);

	// ─── chat commands ─────────────────────────────────────────────────────

	private bool Mine(CCitadelPlayerController caller) => Practice.Drill && caller.Slot == _slot;

	[Command("again", Description = "Drills: start over", ChatOnly = true)]
	public void CmdAgain(CCitadelPlayerController caller) {
		if (!Mine(caller)) return;
		if (Practice.Warm) { _summary.Clear(); Switch(_all[0]); } else Ready();
	}

	[Command("harder", Description = "The next step, on the result page", ChatOnly = true)]
	public void CmdHarder(CCitadelPlayerController caller) { if (Mine(caller)) Choose("harder"); }

	[Command("skip", Description = "Warm-up: go to the next part", ChatOnly = true)]
	public void CmdSkip(CCitadelPlayerController caller) { if (Mine(caller) && Practice.Warm && !Practice.Borrowed && _phase != Phase.Summary) Next(); }

	[Command("drill", Description = "Drills: switch, like /drill aim", ChatOnly = true)]
	public void CmdDrill(CCitadelPlayerController caller, string name) {
		if (!Mine(caller) || Practice.Warm) return;
		if (_all.FirstOrDefault(d => Name_(d.Id).StartsWith(name, StringComparison.OrdinalIgnoreCase)) is { } d) Practice.Go(Mode(d));
		else Say("I don't know that practice.", "Hold reload to see them all.", "Or type a name, like /drill aim");
	}

	[Command("orbs", Description = "Doors: /orbs all, green or orange", ChatOnly = true)]
	public void CmdOrbs(CCitadelPlayerController caller, string which) {
		if (!Mine(caller) || _now != Doors) return;
		if (!Enum.TryParse<OrbDoors.Want>(which, true, out var w) || !Enum.IsDefined(w)) { Say("Type one of these:", "/orbs all", "/orbs green", "/orbs orange"); return; }
		Doors.Colour = w; Ready();
	}

	[Command("fakes", Description = "Parry: /fakes on or off", ChatOnly = true)]
	public void CmdFakes(CCitadelPlayerController caller, string how) {
		if (!Mine(caller) || Practice.Warm || _now is not ParryDrill parry) return;
		parry.Fakes = how.Equals("on", StringComparison.OrdinalIgnoreCase);
		Ready();
	}

	[Command("rival", Description = "How good the bot is, /rival off, easy, medium or hard", ChatOnly = true)]
	public void CmdRival(CCitadelPlayerController caller, string how) {
		if (!Mine(caller)) return;
		if (!Enum.TryParse<OrbDoors.Skill>(how, true, out var s) || !Enum.IsDefined(s)) { Say("Type /rival and one of these:", "off, easy, medium, hard"); return; }
		if (_now == Doors) Doors.Rival = s;
		else if (_now is SaveBullet) { Say("The steps choose the rival here.", "Finish a round and pick HARDER."); return; }
		else if (s == OrbDoors.Skill.Off) { Say("This one always has a rival.", "Try /rival easy"); return; }
		else if (_now == Wave) Wave.Rival = s;
		else if (!_now.Rate(s)) { Say("There is no rival in this one."); return; }
		Ready();
	}

	[Command("enemy", Description = "Dodge: who attacks you, /enemy bebop or /enemy mixed", ChatOnly = true)]
	public void CmdEnemy(CCitadelPlayerController caller, params string[] name) {
		if (!Mine(caller) || _now is not DodgeDrill dodge) return;
		if (!dodge.Choose(string.Join(' ', name))) { Say("Type /enemy and one of these:", "mixed", Talk.Rows(DodgeDrill.Known)); return; }
		Ready();
	}

	public override HookResult OnModifyCurrency(ModifyCurrencyEvent args) {
		if (Busy && _phase == Phase.Go && args.CurrencyType == ECurrencyType.EGold && args.Amount > 0 && args.Pawn.EntityIndex == Me?.EntityIndex) _now.Paid(args);
		if (Busy && _phase == Phase.Go && args.CurrencyType == ECurrencyType.EGold && args.Amount < 0 && args.Pawn.EntityIndex == Me?.EntityIndex) _now.Spent(-args.Amount);
		return HookResult.Continue;
	}

	// ─── unattended tests, see tests\drill-tests.ps1 ───────────────────────

	private Puppet? _tester;

	/// <summary>Walks to every light in the room, plays a second of what it starts, and holds reload to get back.</summary>
	private readonly Queue<string> _visit = new(["ORB DOORS", "ENDLESS WAVES", "SAVE A BULLET", "AIM", "DODGE SCHOOL", "PARRY", "FAKE PUNCHES", "HERO COMBOS", "FIGHT OR RUN?", "ESCAPE", "MAP TOUR", "FARM ROUTE", "PUSHING", "URN RUN", "ONE MORE BUILDING?", "TEAM FIGHT", "BACK FOR THE WAVE", "FINISH OR LET GO?", "HOLD YOUR GUARDIAN", "WHO IS MISSING?", "USE YOUR ITEMS", "MID BOSS: NOW?", "ZIPLINE", "WARM-UP", "SHOPPING", "CHANGE HERO"]);
	private string _visiting = "";
	private bool _asked;
	private void RoomTest(Puppet me) {
		if (_now != _room) {
			if (_phase != Phase.Go || GlobalVars.CurTime < _phaseAt + 1) return;
			if (_visiting != "") Log($"TEST room {_visiting} started {Mode(_now)} mode {Practice.Mode} live '{_now.Live}' level {OrbDoors.FromWindow}");
			_visiting = "";
			me.Hold = InputButton.Reload;
			if (GlobalVars.CurTime > _phaseAt + 4) { Log("TEST room key did nothing"); Practice.Go("room"); }
			return;
		}
		if (_phase != Phase.Go) return;
		if (_room.IsMain) {
			if (_visiting == "SHOPPING" && _room.TestWant == "BACK") _visiting = "";
			if (_visiting == "CHANGE HERO" && _asked) {
				if (Me is not { } now || now.HeroID != OrbTrainerPlugin.PickedHero) return;
			 Log($"TEST room hero now {Me?.HeroID}, bots {Players.GetAll().Count() - 1}"); Log("TEST room done"); _visiting = "over"; }
			if (_visiting == "over") return;
			if (_visiting == "" && _visit.Count > 0) _visiting = _visit.Dequeue();
			_room.TestWant = Room.TestGroup(_visiting);
		}
		else if (_visiting == "CHANGE HERO") { if (!_asked) Log($"TEST heroes {_room.TestDoors}"); _asked = true; _room.TestWant = "BEBOP"; }
		else if (_room.TestNames.Contains(_visiting)) _room.TestWant = _visiting;
		else _room.TestWant = _room.Title.EndsWith("OF 10 RIGHT") ? "BACK" : _room.TestAny();
		_room.TestPlay(me);
	}

	/// <summary>From the room to the lane, back, to the movement school, back. Never loading the map, or a real player would drop out.</summary>
	private static readonly Queue<string> _trips = new(["lane", "room", "duel", "room", "move", "room", "lane", "move", "duel", "room"]);
	internal static void NextTrip() {
		if (Test != "drillmaps" || _me is not { } m) return;
		m.Timer.Once(3.Seconds(), () => {
			Log($"TEST trip in {Practice.Mode} players {Players.GetAll().Count()} mine {Players.GetAll().Count(p => p.TeamNum == 2)} troopers {Entities.All.Count(e => e.DesignerName == "npc_trooper" && e.Health > 0 && e.As<CNPC_Trooper>() is { IsDormant: false })} " +
				$"guardians {Entities.All.Count(e => e.DesignerName == "npc_trooper_boss")} walkers {Entities.All.Count(e => e.DesignerName == "npc_boss_tier2")} hero {m.TripHero()} bot match {ConVar.Find("citadel_solo_bot_match")?.GetString()} waves {ConVar.Find("citadel_trooper_spawn_enabled")?.GetString()} {m.Where()}");
			if (_trips.TryDequeue(out var to)) Practice.Go(to); else Log("TEST trips done");
		});
	}
	private string TripHero() => Players.GetAll().Where(p => p.TeamNum == 2).Select(p => p.GetHeroPawn()).OfType<CCitadelPlayerPawn>().FirstOrDefault(p => p.HeroID == OrbTrainerPlugin.PickedHero) is { } p
		? $"{p.HeroID} hp {p.Health} souls {p.GetCurrency(ECurrencyType.EGold)} at {p.Position.X:F0},{p.Position.Y:F0} towers {Entities.All.Count(e => e.DesignerName is Spots.Guardian or Spots.Walker && e.Health == e.GetMaxHealth())}" : "none";
	private string Where() => Practice.Mode == "room" ? $"off {(Me is { } me ? Vector3.Distance(me.Position, _room.Start.At) : -1):F0} lights {_room.TestNames.Length} signs {_room.TestSigns} {_room.TestDoors}" : "";

	/// <summary>One hero after the other does its combo once. ORB_HEROES is "part,parts,bot or fake".</summary>
	private readonly Queue<Heroes> _heroes = new();
	private float _heroUntil;
	private void NextHero(CCitadelPlayerPawn me) {
		var combo = (ComboDrill)_all[3];
		float now = GlobalVars.CurTime;
		if (_heroUntil > 0 && me.HeroID == _heroes.Peek() && combo.Done > 0) { Log($"TEST hero {me.HeroID} ok"); _heroes.Dequeue(); _heroUntil = 0; }
		else if (_heroUntil > 0 && now > _heroUntil) { Log($"TEST hero {_heroes.Peek()} STUCK as {me.HeroID} at {combo.At}"); _heroes.Dequeue(); _heroUntil = 0; }
		if (_heroUntil > 0) return;
		if (_heroes.Count == 0) { Log("TEST heroes finished"); _heroUntil = float.MaxValue; _heroes.Enqueue(default); return; }
		_heroUntil = now + 40;
		if (Player is { } player) HeroGuard.Select(player, _heroes.Peek());
	}
	private void StartTest() {
		if (Environment.GetEnvironmentVariable("ORB_HEROES")?.Split(',') is { Length: 2 } part)
			foreach (var h in Enum.GetValues<Heroes>().Where(h => h.GetHeroData()?.AvailableInGame == true).Where((_, i) => i % int.Parse(part[1]) == int.Parse(part[0]))) _heroes.Enqueue(h);
		if (Test == "drilljoin") { // a pretend player, through the same door as you
			int slot = Server.CreateFakeClient("Tester");
			if (Players.FromSlot(slot) is { } fake) Join(fake);
			Timer.Once(9.Seconds(), () => Log($"TEST joined {Me?.HeroID} team {Me?.TeamNum} off by {(Me is { } me ? Vector3.Distance(me.Position, Home) : -1):F0} unlocked {Me?.AbilityComponent.Abilities.Count(a => a.IsSignature && a.IsUnlocked)} keys {_now.Keys}"));
			return;
		}
		if (Test == "drillfake") { // for the heroes that bots can't play
			int slot = Server.CreateFakeClient("Tester");
			if (Players.FromSlot(slot) is not { } fake) return;
			Join(fake);
			Timer.Once(1.Seconds(), () => { if (Me is { } me) _tester = new Puppet(me, slot); });
			return;
		}
		_tester = Puppet.Add(OrbTrainerPlugin.PickedHero, 2, Home);
		if (_tester == null) { Log("TEST could not add a player"); return; }
		Timer.Once(1.Seconds(), () => _slot = _tester?.Slot ?? -1);
		NextTrip();
		if (Test != "drillswitch") return;
		for (int i = 0; i <= _all.Length; i++) { // like typing /drill and a name, one after the other
			int n = i;
			Timer.Once((3000 + i * 1700).Milliseconds(), () => { // real time, so about 14 seconds in the game
				if (n > 0) Log($"TEST switch {_now.Id} {_phase} live '{_now.Live}' bots {_now.Puppets.Count(p => p != null)} players {Players.GetAll().Count()} off {(Me is { } me ? Vector3.Distance(me.Position, _now.Start.At) : -1):F0}");
				if (n < _all.Length) Switch(_all[n]); else Log("TEST switch done");
			});
		}
	}
}
