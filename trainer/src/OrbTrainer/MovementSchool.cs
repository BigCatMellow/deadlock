using System.Drawing;
using System.Globalization;
using System.Numerics;
using DeadworksManaged.Api;
using DeadworksManaged.Api.UI;

namespace OrbTrainer;

/// <summary>Teaches one move at a time, with nobody shooting at you, then a timed loop to beat.</summary>
public sealed class MovementSchool : DeadworksPluginBase {
	public override string Name => "MovementSchool";

	/// <summary>Set by the starter. The orb lane stays out of the way when this is on.</summary>
	internal static bool On => Practice.School;

	private static readonly string Test = Environment.GetEnvironmentVariable("ORB_SELFTEST") is { } t && (t.StartsWith("school") || t.StartsWith("drill")) ? t : "";
	private static readonly string SaveFile = Environment.GetEnvironmentVariable("PRACTICE_SCHOOL_FILE") ?? Path.Combine(AppContext.BaseDirectory, "movement_school.txt");

	private static readonly SchemaAccessor<int> _attach = new("CCitadel_Ability_ZipLine"u8, "m_eAttachState"u8);
	private const int You = 2;
	private const float Near = 220; // how close counts as reaching a marker, in units (about 5.5 metres)

	/// <summary>How long the loop takes a bot that only runs (Haze, no items). Measured by tests\run-tests.ps1.</summary>
	internal const float JustRunning = 21;

	private readonly MoveWatch _watch;
	private readonly List<CBeam> _pillar = new();
	private readonly BeatBar _bar = new();
	private CPointWorldText? _label;
	private Vector3 _labelAt;
	private int _slot = -1, _step, _count, _marker;
	private float _best, _runStart = -1, _pageAt, _restSince, _holdUntil, _againAt;
	private bool _placed, _panelUp;
	private string _feedback = "";
	private SchoolHud.Page _shown;
	private string _said = "";
	private float _saidAt;

	public MovementSchool() { _watch = new MoveWatch(Did, Missed); _demo = new DemoBot(m => { if (Test != "") Log($"TEST demo did {m}"); }); _me = this; }

	private readonly DemoBot _demo;
	private bool _showMe = true;
	private int _demoStep; private float _demoNext;

	// ─── the warm-up borrows the timed run ─────────────────────────────────

	private static MovementSchool? _me;
	private Action<float>? _whenDone;
	private int _lapsLeft;
	private float _bestLap;

	internal static void Borrow(CCitadelPlayerController player, int laps, Action<float> whenDone) {
		if (_me is not { } s) return;
		s.Load();
		s._slot = player.Slot; s._step = Lessons.All.Length;
		s._whenDone = whenDone; s._lapsLeft = laps; s._bestLap = 0;
		s._panelUp = false; s._placed = true;
		if (Test != "") Practice.Set("citadel_solo_bot_match", "1"); // else the test bot can't run at full speed
		s.StartOver();
	}

	internal static int Leave() {
		if (_me is not { } s) return -1;
		s._demo.Leave();
		if (s.Player is { } p) { s._bar.Tick(p, null); PlayHud.Hide(p); }
		s._bar.Forget();
		int slot = s._slot;
		s._panelUp = false;
		GiveBack();
		return slot;
	}
	internal static void Prepare() { if (_me is not { } s) return; s.Load(); s.Settings(); }
	internal static void Enter(CCitadelPlayerController player) => _me?.Join(player);

	/// <summary>Stops it early, or tidies up after the last lap.</summary>
	internal static void GiveBack() {
		if (_me is not { } s) return;
		s._whenDone = null; s._slot = -1; s._placed = false;
		s.HideLights();
	}

	private static void Log(string s) => Console.WriteLine($"[School] {s}");
	private bool Running => _step >= Lessons.All.Length;
	private CCitadelPlayerController? Player => _slot >= 0 ? Players.FromSlot(_slot) : null;
	private CCitadelPlayerPawn? Me => Player?.GetHeroPawn();

	public override void OnLoad(bool isReload) {
		UI.ClientResync += Resync;
		Timer.Every(100.Milliseconds(), Refresh);
	}

	public override void OnUnload() => UI.ClientResync -= Resync;
	private void Resync(int slot) { if (slot == _slot) { _panelUp = false; _bar.Forget(); } }

	public override void OnStartupServer() {
		_slot = -1;
		_restSince = _pageAt = 0;
		_placed = _panelUp = false;
		_whenDone = null;
		_pillar.Clear();
		_label = null;
		_ghost.Forget();
		_bar.Forget();
		_demo.Forget();
		if (Practice.FirstMap || !On) return;
		Load();
		Settings();
		if (Test.StartsWith("school") || Test == "drillmaps") Timer.Once(4.Seconds(), () => { StartTest(); Drills.NextTrip(); });
	}

	private void Settings() {
		// Without the bot match setting bots never sprint. The orb lane has it on too. It is also the switch for the AI of bots.
		foreach (var (name, value) in new[] { ("citadel_solo_bot_match", "1"), ("citadel_trooper_spawn_enabled", "0"), ("citadel_koth_enabled", "0"),
			("citadel_start_players_on_zipline", Test == "schoolzip" ? "1" : "0"),
			("citadel_allow_purchasing_anywhere", "1"), ("citadel_player_spawn_time_max_respawn_time", "3") })
			if (!Practice.Set(name, value)) Log($"WARNING: could not set {name}");
	}

	// ─── joining and leaving ───────────────────────────────────────────────

	public override void OnClientFullConnect(ClientFullConnectEvent args) {
		if (On && args.Controller is { IsBot: false } player) Join(player);
	}

	private void Join(CCitadelPlayerController player) {
		if (_slot >= 0 && _slot != player.Slot) { Chat.PrintToChat(player, "Someone is already practising here."); return; }
		_slot = player.Slot;
		_step = 0; // always from the first lesson
		_panelUp = _placed = false;
		_bar.Forget();
		player.ChangeTeam(You);
		Practice.GiveHero(player);
		Timer.Once(8.Seconds(), () => { if (On && !Practice.Borrowed) Say("Movement school. Type /next to skip a lesson, /back to repeat one, /stuck to go back to the start of it, /showme to send the bot away or get it back, /pro for the pro moves, /run for the timed run."); });
	}

	public override void OnClientDisconnect(ClientDisconnectedEvent args) {
		if (!On) return;
		if (args.Slot == _slot) _slot = -1;
		args.Controller?.RemoveWithPawns();
	}

	public override HookResult OnTakeDamage(TakeDamageEvent args) => On ? HookResult.Stop : HookResult.Continue;

	// ─── the lessons ───────────────────────────────────────────────────────

	private void GoTo(int step) {
		_step = Math.Clamp(step, 0, Lessons.All.Length);
		if (Test == "school" && _step == Lessons.Pro || Test == "schoolpro" && Running) Log("TEST finished");
		_count = 0;
		_feedback = "";
		Save();
		StartOver();
	}

	/// <summary>Puts you at the start of the lesson or run.</summary>
	private void StartOver() {
		if (Me is not { } me) return;
		_watch.Clear();
		_holdUntil = 0;
		_marker = 1;
		_runStart = -1;
		_ghost.Hide();
		var place = Running ? new Place(Lessons.Loop[0] + new Vector3(0, 0, 8), Heading(Lessons.Loop[0], Lessons.Loop[1])) : Lessons.All[_step].Place;
		_againAt = KeepOffZiplines(me) ? GlobalVars.CurTime + 2 : 0; // the pull takes a moment to wear off, so then once more
		me.TeleportWithView(place.At, new Vector3(0, place.Yaw, 0));
		me.Teleport(velocity: Vector3.Zero);
		me.SetStamina(3);
		ShowMarker();
	}

	/// <summary>No ziplines here. One that already has hold of you keeps pulling even after a teleport, so it is made to let go. True if it had.</summary>
	private static bool KeepOffZiplines(CCitadelPlayerPawn me) {
		if (me.ModifierProp is { } state && !state.HasModifierState(EModifierState.ZiplineDisabled)) state.SetModifierState(EModifierState.ZiplineDisabled, true);
		if (me.GetAbilityBySlot(EAbilitySlot.Ability_ZipLine) is not { } zipline || _attach.Get(zipline.Handle) == 0) return false;
		_attach.Set(zipline.Handle, 0);
		if (Test != "") Log("TEST let go of a zipline");
		return true;
	}

	private static float Heading(Vector3 from, Vector3 to) => MathF.Atan2(to.Y - from.Y, to.X - from.X) * 180 / MathF.PI;

	private void Did(Move move) {
		if (Test != "") Log($"TEST did {move}");
		if (Running || _holdUntil > 0 || Lessons.All[_step].Move != move) return;
		_count++;
		_bar.Worked();
		_feedback = "Good!";
		if (_count < Lessons.All[_step].Times) return;
		_feedback = "Got it! Next one coming up...";
		if (Test != "") Log($"TEST passed {move} in {_tries} tries");
		_holdUntil = GlobalVars.CurTime + 2;
	}

	/// <summary>A move that nearly worked. Shown when this lesson needs it.</summary>
	private void Missed(Move move, string why) {
		if (Test != "") Log($"TEST missed: {why}");
		if (_holdUntil > 0) return;
		bool dashJump = move == Move.DashJump;
		if (Running ? dashJump : Lessons.All[_step].Move is var now && (now == move || dashJump && now is Move.Chain or Move.SlideHops or Move.LongDashJump or Move.AirTurn)) _feedback = why;
	}

	public override void OnModifierEvent(ModifierEvent args) {
		if (!On || args.Event is not (EModifierEvent.PlayerGroundDashStarted or EModifierEvent.DashJumpExecuted or EModifierEvent.AirJumpExecuted
			or EModifierEvent.AirDashExecuted or EModifierEvent.WallJumpExecuted)) return;
		if (_demo.Is(args.Caster ?? args.Target)) { _demo.Event(args.Event); return; }
		if (Me is not { } me || (args.Caster ?? args.Target)?.EntityIndex != me.EntityIndex) return;
		_watch.Event(args.Event);
	}

	public override void OnAbilityAttempt(AbilityAttemptEvent args) {
		if (On && _demo.Slot >= 0 && args.PlayerSlot == _demo.Slot) { if ((args.HeldButtons & args.ChangedButtons & MoveWatch.JumpKeys) != 0) _demo.JumpPressed(); return; }
		if (!On || args.PlayerSlot != _slot || Me is not { } me) return;
		var down = args.HeldButtons & args.ChangedButtons;
		if ((down & MoveWatch.JumpKeys) != 0) { _watch.JumpPressed(me); Press(Tap.Jump); }
		if ((down & InputButton.Innate1) != 0) Press(Tap.Dash);
		if ((down & InputButton.Duck) != 0) Press(Tap.Slide);
		if ((args.ChangedButtons & ~args.HeldButtons & InputButton.Duck) != 0 && _bar.Release(Tap.Slide) is { } held && Test != "") Log($"TEST bar {Lessons.All[Math.Min(_step, Lessons.All.Length - 1)].Move}: {held}");
	}

	private void Press(Tap key) {
		if (!Running && _holdUntil == 0 && _bar.Press(key) is { } said && Test != "") Log($"TEST beat {Lessons.All[_step].Move} try {_tries}: {said}");
	}

	public override void OnGameFrame(bool simulating, bool firstTick, bool lastTick) {
		if (!On) { if (_demo.Slot >= 0) _demo.Leave(); return; }
		if (Test.StartsWith("schooldemo")) { TestDemo(); return; }
		if (Me is not { } me) { if (_demo.Slot >= 0 && Player == null) _demo.Leave(); return; }
		if (HeroGuard.Check(_slot)) { if (_placed) StartOver(); return; }
		if (me.Health <= 0) { _placed = false; return; }
		if (!_placed) { _placed = true; GoTo(_step); return; }
		if (_report != null && HeroGuard.Fixed > 0) { _report(); _report = null; }
		float now = GlobalVars.CurTime;
		bool pulled = KeepOffZiplines(me);
		if (pulled || _againAt > 0 && now > _againAt) {
			StartOver();
			if (pulled) _againAt = now + 2;
			return;
		}
		_watch.Tick(me);
		if (Player is { IsBot: false }) _demo.Tick(Running || !_showMe ? null : Lessons.All[_step], You, me.Position);
		if (_holdUntil > 0 && now >= _holdUntil) { if (Running) StartOver(); else GoTo(_step + 1); return; }
		if (Running) TickRun(me, now);
		else Rest(me, now);
	}

	/// <summary>In a lesson, stamina comes back as soon as you stand on the ground for a moment. In the run it is the real thing.</summary>
	private void Rest(CCitadelPlayerPawn me, float now) {
		if (!me.IsOnGround || me.ModifierProp?.HasModifierState(EModifierState.GroundDashing) == true) _restSince = now;
		else if (now - _restSince > 0.8f) { me.SetStamina(3); _restSince = now; }
	}

	// ─── the timed run ─────────────────────────────────────────────────────

	private readonly Ghost _ghost = new(SaveFile + ".ghost");

	private void TickRun(CCitadelPlayerPawn me, float now) {
		if (_holdUntil > 0) return;
		if (_label is { IsValid: true } label) Sign.Face(label, _labelAt, me.Position);
		if (_runStart > 0) _ghost.Tick(now - _runStart, me.Position);
		if (_runStart < 0) {
			if (Flat(me.Position, Lessons.Loop[0]) > 60) { _runStart = now; _feedback = _ghost.Known ? "Go! The orange light is your best run." : "Go!"; _ghost.Start(); }
			return;
		}
		var target = Lessons.Loop[_marker % Lessons.Loop.Length];
		if (Flat(me.Position, target) > Near || Math.Abs(me.Position.Z - target.Z) > 300) return;
		float time = now - _runStart;
		if (_ghost.Pass(_marker - 1, time) is { } gap && _marker < Lessons.Loop.Length) {
			_feedback = gap <= 0 ? $"{-gap:F1} s ahead of your best!" : $"{gap:F1} s behind your best.";
			if (Test != "") Log($"TEST gap {gap:F2} at light {_marker}, ghost {_ghost.Gap(me.Position):F0} away");
		}
		if (_marker++ < Lessons.Loop.Length) { ShowMarker(); return; }
		bool record = _best == 0 || time < _best;
		_feedback = record ? "New best! Again in 6 seconds." : $"{time - _best:F1} s off your best. Again in 6 seconds.";
		if (record) { _best = time; Save(); _ghost.Keep(); }
		_ghost.Hide();
		Progress.Add("run", time, $"{time:F1} s, best {_best:F1} s");
		_runStart = -1;
		_shownTime = time;
		_holdUntil = now + 6;
		_bestLap = _bestLap == 0 ? time : Math.Min(_bestLap, time);
		if (_whenDone is { } done && --_lapsLeft <= 0) {
			var best = _bestLap;
			Timer.Once(4.Seconds(), () => { if (_whenDone != done) return; GiveBack(); done(best); });
			_holdUntil = now + 60; // stand still until then
			_feedback = "Warm-up nearly done...";
		}
		if (Test != "") Log($"TEST run {time:F2} best {_best:F2} dashjumps {_watch.DashJumps}");
		if (Test != "" && !record) Log("TEST finished");
	}

	private float _shownTime;
	private static float Flat(Vector3 a, Vector3 b) => new Vector2(a.X - b.X, a.Y - b.Y).Length();

	/// <summary>A tall light with a number at the next place to run to.</summary>
	private void HideLights() {
		CBeam.RemoveAll(_pillar);
		_label?.Remove();
		_label = null;
		_ghost.Hide();
	}

	private void ShowMarker() {
		CBeam.RemoveAll(_pillar);
		_label?.Remove();
		_label = null;
		if (!Running || _marker > Lessons.Loop.Length) return;
		var at = Lessons.Loop[_marker % Lessons.Loop.Length];
		if (CBeam.Create(at, at + new Vector3(0, 0, 1500), 24, Color.FromArgb(92, 242, 176)) is { } beam) _pillar.Add(beam);
		_label = Sign.Put(_marker == Lessons.Loop.Length ? "FINISH" : _marker.ToString(), _labelAt = at + new Vector3(0, 0, 140), 200, Color.FromArgb(255, 211, 92), Player?.GetHeroPawn()?.Position ?? Lessons.Loop[0]);
	}

	// ─── the panel ─────────────────────────────────────────────────────────

	private SchoolHud.Page Now() {
		if (!Running) {
			var l = Lessons.All[_step];
			return new(_step < Lessons.Pro ? $"LESSON {_step + 1} OF {Lessons.Pro}" : $"PRO MOVE {_step + 1 - Lessons.Pro} OF {Lessons.All.Length - Lessons.Pro}", l.Title, l.Keys, l.Why, $"{_count} / {l.Times}", _feedback);
		}
		string time = _holdUntil > 0 ? $"{_shownTime:F1} s" : _runStart > 0 ? $"{MathF.Floor((GlobalVars.CurTime - _runStart) * 2) / 2:F1} s" : "0.0 s";
		string goal = _best > 0 ? $"Your best: {_best:F1} s. Just running: about {JustRunning:F0} s." : $"Just running takes about {JustRunning:F0} s. Beat that!";
		return new("TIMED RUN", "FOLLOW THE LIGHTS", "Starts when you move.", goal, time, _feedback);
	}

	/// <summary>The move and how to do it stay at the top. The timing bar says when.</summary>
	private PlayHud.Now Screen() {
		var page = Now();
		if (Running) return new([("TIME", page.Score.Replace(" s", ""), BeatBar.Green), ("BEST", _best > 0 ? $"{_best:F1}" : "-", BeatBar.Cream)],
			new("TIMED RUN", "FOLLOW THE LIGHTS", PlayHud.Tick.Open), Top: _feedback != "" ? _feedback : page.Keys);
		if (_feedback != _said) { _said = _feedback; _saidAt = GlobalVars.CurTime; }
		string last = _feedback != "" && GlobalVars.CurTime < _saidAt + 5 ? _feedback : page.Why;
		bool just = GlobalVars.CurTime < _saidAt + 2, done = _feedback.StartsWith("Good!") || _feedback.StartsWith("Got it!");
		return new([(_step < Lessons.Pro ? "LESSON" : "PRO MOVE", _step < Lessons.Pro ? $"{_step + 1}/{Lessons.Pro}" : $"{_step + 1 - Lessons.Pro}/{Lessons.All.Length - Lessons.Pro}", BeatBar.Cream), ("DONE", page.Score.Replace(" ", ""), BeatBar.Green)],
			new(page.Title, done && just ? "GOOD" : "", done && just ? PlayHud.Tick.Done : PlayHud.Tick.None), Top: $"{page.Keys}\n{last}");
	}

	private void Refresh() {
		if (!On || Player is not { } player || !_placed) return;
		if (_panelUp || Test != "") _bar.Tick(player, Running ? null : Lessons.All[_step].Move);
		if (PlayHud.Can(player)) {
			if (!_panelUp) { _panelUp = true; if (!Practice.Borrowed) PlayHud.Forget(); }
			PlayHud.During(player, Screen());
		}
		else if (GlobalVars.CurTime - _pageAt > 1) { // no add-on: the same thing in chat, only when it changes
			_pageAt = GlobalVars.CurTime;
			var page = Now();
			if (page.Title != _shown.Title) Say($"{page.Step}: {page.Title}. {page.Keys} {page.Why}");
			if (page.Feedback != _shown.Feedback && page.Feedback != "" || !Running && page.Score != _shown.Score) Say($"{page.Score}  {page.Feedback}");
			_shown = page;
		}
	}

	private void Say(string text) { if (_slot >= 0) Chat.PrintToChat(_slot, text); }

	// ─── chat commands ─────────────────────────────────────────────────────

	[Command("next", Description = "Movement school: skip to the next lesson", ChatOnly = true)]
	public void CmdNext(CCitadelPlayerController caller) { if (On && caller.Slot == _slot && !Practice.Borrowed) GoTo(_step + 1); }

	[Command("back", Description = "Movement school: the lesson before this one", ChatOnly = true)]
	public void CmdBack(CCitadelPlayerController caller) { if (On && caller.Slot == _slot && !Practice.Borrowed) GoTo(_step - 1); }

	[Command("lesson", Description = "Movement school: go to a lesson, /lesson 5", ChatOnly = true)]
	public void CmdLesson(CCitadelPlayerController caller, int number) { if (On && caller.Slot == _slot && !Practice.Borrowed) GoTo(number - 1); }

	[Command("run", Description = "Movement school: go to the timed run", ChatOnly = true)]
	public void CmdRun(CCitadelPlayerController caller) { if (On && caller.Slot == _slot && !Practice.Borrowed) GoTo(Lessons.All.Length); }

	[Command("pro", Description = "Movement school: go to the pro moves", ChatOnly = true)]
	public void CmdPro(CCitadelPlayerController caller) { if (On && caller.Slot == _slot && !Practice.Borrowed) GoTo(Lessons.Pro); }

	[Command("showme", Description = "Movement school: the bot that shows the move, on or off", ChatOnly = true)]
	public void CmdShowMe(CCitadelPlayerController caller) { if (On && caller.Slot == _slot && !Practice.Borrowed) { _showMe = !_showMe; Say(_showMe ? "The bot is back." : "The bot is gone. Type /showme to get it back."); } }

	[Command("stuck", Description = "Movement school: back to the start of the lesson or run", ChatOnly = true)]
	public void CmdStuck(CCitadelPlayerController caller) { if (On && caller.Slot == _slot) StartOver(); }

	// ─── saved between sessions: the best time (the 0 in front was the lesson, once) ──────────────────

	private void Load() {
		try {
			var parts = File.ReadAllText(SaveFile).Trim().Split(',');
			if (parts.Length > 1 && float.TryParse(parts[1], CultureInfo.InvariantCulture, out float best)) _best = best;
		} catch (IOException) { }
	}

	private void Save() {
		try { File.WriteAllText(SaveFile, string.Create(CultureInfo.InvariantCulture, $"0,{_best:F2}")); } catch (IOException e) { Log($"could not save: {e.Message}"); }
	}

	// ─── unattended tests: a bot presses the real buttons, see tests\run-tests.ps1 ───

	private const InputButton Space = MoveWatch.JumpKeys, Shift = InputButton.Innate1, Ctrl = InputButton.Duck;
	private InputButton _held;
	private float _tryAt, _yaw;
	private int _tries, _tryStep = -1;
	private int _zipSlot = -1;
	private Vector3 _was;
	private NavPathFollower? _path;
	private int _pathMarker = -1;
	private Action? _report;
	private bool _strafe;

	private void StartTest() {
		if (Test.StartsWith("schooldemo")) return;
		if (Test == "schooljoin") { // a pretend player, through the same door as you
			int slot = Server.CreateFakeClient("Tester");
			if (Players.FromSlot(slot) is { } fake) { Join(fake); Timer.Once(1.Seconds(), () => HeroGuard.TestSwap(fake)); }
			// Looked at one frame after it is put in place, as the game's AI walks a pretend player away at once.
			_report = () => Log($"TEST joined {Me?.HeroID} team {Me?.TeamNum} off by {(Me is { } me ? Flat(me.Position, Lessons.All[_step].Place.At) : -1):F0} lesson {_step + 1} players {Players.GetAll().Count()} keys {string.Join(" ", Lessons.All.Select(l => l.Keys))}");
			return;
		}
		var pawn = Bots.Add(Heroes.Haze, You, Test == "schoolzip" ? new Vector3(52, -1738, 384) : Lessons.All[0].Place.At, // right under the middle zipline
			 BotDifficulty.Easy);
		if (pawn?.Controller is not { } c) { Log("TEST could not add a bot"); return; }
		_step = Test == "schoolrun" ? Lessons.All.Length : Test == "schoolpro" ? Lessons.Pro : 0;
		if (Test == "schoolzip") _zipSlot = c.Slot; // grabs the zipline first, then is taken to the lesson mid-ride
		else Timer.Once(2.Seconds(), () => {
			pawn.RemoveAbility("citadel_ability_zip_line"); // the AI can't be off (see OnStartupServer), and it would keep riding off to its lane
			_slot = c.Slot;
		});
	}

	/// <summary>Only the bot that shows the moves: two turns for each lesson.</summary>
	private void TestDemo() {
		int end = Test == "schooldemo" ? 9 : Lessons.All.Length; // the test is split in two
		if (_demoStep >= end) return;
		float now = GlobalVars.CurTime;
		if (_demoNext == 0) { if (now < 4) return; if (end > 9) _demoStep = 9; _demoNext = now + 12; Log($"TEST demo {Lessons.All[_demoStep].Move}"); }
		if (now > _demoNext) {
			if (++_demoStep >= end) { _demo.Leave(); Log("TEST finished"); return; }
			_demoNext = now + (Lessons.All[_demoStep].Move is Move.Chain or Move.SlideHops ? 10.8f : 7.8f);
			Log($"TEST demo {Lessons.All[_demoStep].Move}");
		}
		_demo.Tick(Lessons.All[_demoStep], You, Lessons.All[_demoStep].Place.At);
	}

	public override void OnProcessUsercmds(ProcessUsercmdsEvent args) {
		if (On && _demo.Slot >= 0 && args.PlayerSlot == _demo.Slot) { _demo.Steer(args); return; }
		if (_zipSlot >= 0 && args.PlayerSlot == _zipSlot && args.Controller?.GetHeroPawn() is { } z) {
			int state = z.GetAbilityBySlot(EAbilitySlot.Ability_ZipLine) is { } zip ? _attach.Get(zip.Handle) : -1;
			foreach (var cmd in args.Usercmds) {
				var look = cmd.Base ??= new CBaseUserCmdPB();
				look.Viewangles = new CMsgQAngle { X = GlobalVars.TickCount / 64 % 4 * -25, Y = GlobalVars.TickCount / 256 % 4 * 90, Z = 0 };
				var st = look.ButtonsPb ??= new CInButtonStatePB();
				st.Buttonstate1 = st.Buttonstate2 = GlobalVars.TickCount % 32 < 8 ? (ulong)InputButton.Zipline : 0;
			}
			if (state > 0) { Log($"TEST grabbed a zipline, state {state}"); _slot = _zipSlot; _zipSlot = -1; }
			return;
		}
		if (Test is "" or "schooljoin" || !On || args.PlayerSlot != _slot || !_placed || Me is not { } me) return;
		var (keys, yaw) = Running ? RunKeys(me) : LessonKeys();
		foreach (var cmd in args.Usercmds) {
			var b = cmd.Base ??= new CBaseUserCmdPB();
			b.Forwardmove = _strafe ? 0 : 1; b.Leftmove = _strafe ? -1 : 0;
			b.Viewangles = new CMsgQAngle { X = 0, Y = yaw, Z = 0 };
			var s = b.ButtonsPb ??= new CInButtonStatePB();
			if (!_strafe) keys |= InputButton.Forward;
			s.Buttonstate1 = (ulong)keys; s.Buttonstate2 = (ulong)(keys ^ _held);
			_held = keys;
		}
	}

	/// <summary>Tries the current lesson's move again every 3.5 seconds. The first two dash jumps are badly timed on purpose.</summary>
	private (InputButton, float) LessonKeys() {
		float now = GlobalVars.CurTime;
		if (_tryStep != _step) { _tryStep = _step; _tries = 0; _tryAt = -99; }
		if (now - _tryAt > (Lessons.All[Math.Min(_step, Lessons.All.Length - 1)].Move == Move.SlideHops ? 5 : 3.5f) && _holdUntil == 0) { _tries++; _tryAt = now; int had = _count; StartOver(); if (_tries > 9) { Log($"TEST stuck on {Lessons.All[_step].Move} at {had}"); GoTo(_step + 1); } }
		float t = now - _tryAt;
		(var keys, _yaw, _strafe) = DemoBot.Keys(Lessons.All[Math.Min(_step, Lessons.All.Length - 1)], t, _tries, _watch.SlidingFor, false);
		return (keys, _yaw);
	}

	private (InputButton, float) RunKeys(CCitadelPlayerPawn me) {
		if (_holdUntil > 0) return (0, _yaw);
		float now = GlobalVars.CurTime;
		if (now - _tryAt > 1) { // off the path, or hardly moved for a second: look for the way again
			_tries = Flat(me.Position, _was) < 150 ? _tries + 1 : 0;
			if (_tries > 0 || _path?.DistanceFromPath(me.Position) > 90) { _pathMarker = -1; Log($"TEST stuck at {me.Position}, going to {_path?.Target?.Position} {_path?.Target?.Traverse}"); }
			_was = me.Position; _tryAt = now;
		}
		if (_pathMarker != _marker) {
			_pathMarker = _marker;
			_path = Nav.FindPath(me.Position, Lessons.Loop[_marker % Lessons.Loop.Length]) is { } p ? new NavPathFollower(p, 25) : null;
			Log($"TEST marker {_marker} path {_path?.Path.Length:F0} at {me.Position}");
		}
		if (_path?.Update(me.Position) is not { } next) return (0, _yaw);
		_yaw = Heading(me.Position, next);
		return ((_tries > 2 || _path.ShouldJump(me.Position)) && GlobalVars.TickCount % 16 < 8 ? Space : 0, _yaw);
	}
}
