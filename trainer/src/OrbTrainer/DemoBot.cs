using System.Drawing;
using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>
/// A bot next to you that does the move of the lesson, goes back and does it again, with what it is doing over its head.
/// It presses the real buttons, like the bots in the tests. Its AI stays on (bots get no button presses without it), but every
/// press of the AI is replaced.
/// </summary>
internal sealed class DemoBot {
	private const InputButton Space = MoveWatch.JumpKeys, Shift = InputButton.Innate1, Ctrl = InputButton.Duck;
	private static readonly Color Words = Color.FromArgb(255, 239, 215);

	private readonly MoveWatch _watch;
	private Lesson? _lesson;
	private int _slot = -1;
	private float _start, _addAt, _wordAt;
	private bool _wasSliding;
	private InputButton _held;
	private string _word = "";
	private CPointWorldText? _sign;

	public DemoBot(Action<Move> did) { _watch = new MoveWatch(did, (_, _) => { }); }

	public int Slot => _slot;
	private CCitadelPlayerPawn? Pawn => _slot >= 0 ? Players.FromSlot(_slot)?.GetHeroPawn() : null;

	/// <summary>After a map change the bot is gone already.</summary>
	public void Forget() { _slot = -1; _lesson = null; _sign = null; _addAt = 0; }

	public void Leave() {
		if (_sign is { IsValid: true } s) s.Remove();
		if (_slot >= 0 && Players.FromSlot(_slot) is { IsBot: true }) Server.Kick(_slot);
		Forget();
	}

	/// <summary>Every tick, with the lesson to show, or null for none.</summary>
	public void Tick(Lesson? lesson, int team, Vector3 reader) {
		if (lesson == null) { if (_slot >= 0) Leave(); return; }
		float now = GlobalVars.CurTime;
		if (_slot < 0) {
			if (now < _addAt) return;
			_addAt = now + 5; // only tried again after a while
			if (Bots.Add(Heroes.Haze, team, Start(lesson).At, BotDifficulty.Easy)?.Controller is not { } c) { Console.WriteLine("[School] WARNING: no room for the bot that shows the moves"); return; }
			_slot = c.Slot;
			_start = now + 1.5f; // the game needs a moment to put it down
			_lesson = null;
			return;
		}
		if (Pawn is not { } me || me.Health <= 0) return;
		if (_start > now && _lesson == null) return;
		if (lesson != _lesson || now - _start > Lasts(lesson.Move)) { _lesson = lesson; Again(me); }
		_watch.Tick(me);
		bool sliding = _watch.SlidingFor > 0;
		if (sliding && !_wasSliding) Say("SLIDING");
		_wasSliding = sliding;
		if (now - _wordAt > 1.2f && !sliding && _word != "") Say("");
		if (_sign is { IsValid: true } sign) Sign.Face(sign, me.Position + new Vector3(0, 0, 125), reader);
	}

	private static float Lasts(Move move) => move is Move.SlideHops or Move.Chain ? 5.5f : 4;

	/// <summary>Next to where you start, seen along the way you run. Every one was tried: tests\school-tests.ps1.</summary>
	private static Place Start(Lesson l) {
		float side = Environment.GetEnvironmentVariable("ORB_DEMO_SIDE") is { Length: > 0 } s ? float.Parse(s) : l.Side, a = (l.Place.Yaw + 90) * MathF.PI / 180;
		return l.Place with { At = l.Place.At + new Vector3(MathF.Cos(a), MathF.Sin(a), 0) * side };
	}

	private void Again(CCitadelPlayerPawn me) {
		_start = GlobalVars.CurTime;
		_watch.Clear();
		_wasSliding = false;
		me.RemoveAbility("citadel_ability_zip_line"); // or it rides off to its lane
		var place = Start(_lesson!);
		me.TeleportWithView(place.At, new Vector3(0, place.Yaw, 0));
		me.Teleport(velocity: Vector3.Zero);
		me.SetStamina(3);
		Say("WATCH ME");
	}

	private void Say(string word) {
		_word = word; _wordAt = GlobalVars.CurTime;
		if (_sign is { IsValid: true } old) old.Remove();
		_sign = null;
		if (word != "" && Pawn is { } me) _sign = Sign.Put(word, me.Position + new Vector3(0, 0, 125), 110, Words, me.Position - Vector3.UnitX);
	}

	public void Event(EModifierEvent e) => _watch.Event(e);
	public bool Is(CBaseEntity? who) => who != null && Pawn is { } p && p.EntityIndex == who.EntityIndex;
	public void JumpPressed() { if (Pawn is { } me) _watch.JumpPressed(me); }

	public void Steer(ProcessUsercmdsEvent args) {
		InputButton keys = 0; float yaw = 0; bool strafe = false, stand = _lesson == null;
		if (_lesson is { } l) (keys, yaw, strafe) = Keys(l, GlobalVars.CurTime - _start, 99, _watch.SlidingFor, true);
		foreach (var cmd in args.Usercmds) {
			var b = cmd.Base ??= new CBaseUserCmdPB();
			b.Forwardmove = strafe || stand ? 0 : 1; b.Leftmove = strafe ? -1 : 0;
			b.Viewangles = new CMsgQAngle { X = 0, Y = yaw, Z = 0 };
			var s = b.ButtonsPb ??= new CInButtonStatePB();
			if (!strafe && !stand) keys |= InputButton.Forward;
			s.Buttonstate1 = (ulong)keys; s.Buttonstate2 = (ulong)(keys ^ _held);
			var down = keys & ~_held;
			_held = keys;
			if ((down & Shift) != 0) Say("DASH");
			else if ((down & Space) != 0) Say("JUMP");
			else if ((down & Ctrl) != 0) Say(_lesson?.Move == Move.DownDash ? "TAP SLIDE" : "HOLD SLIDE");
		}
	}

	/// <summary>
	/// The buttons for a move, so many seconds after setting off. The first tries of some moves are badly timed on purpose, for the
	/// tests. "Clearly" makes the slides long enough to see.
	/// </summary>
	public static (InputButton Keys, float Yaw, bool Strafe) Keys(Lesson lesson, float t, int tries, float slidingFor, bool clearly) {
		bool In(float from, float to) => t >= from && t < to;
		float yaw = lesson.Place.Yaw;
		bool strafe = lesson.Move == Move.AirTurn && In(1.5f, 2.6f);
		if (strafe) yaw -= (t - 1.5f) * (tries == 1 ? 100 : 60); // the first turn is too fast on purpose
		float late = tries == 1 ? 1.45f : 1.1f, edge = tries == 1 ? 0.8f : 1.35f;
		float dashJump = tries == 1 ? 1.1f : tries == 2 ? 1.65f : 1.42f;
		return (lesson.Move switch {
			Move.Dash => In(1, 1.1f) ? Shift : 0,
			Move.Slide => In(1.2f, 2.2f) ? Ctrl : 0,
			Move.DashSlide => In(1, 1.1f) ? Shift : In(1.35f, 2.2f) ? Ctrl : 0,
			Move.SlideJump => clearly ? In(1.2f, 1.9f) ? Ctrl : In(1.9f, 2) ? Ctrl | Space : 0 : In(1.2f, 1.6f) ? Ctrl : In(1.6f, 1.7f) ? Ctrl | Space : 0,
			Move.DashJump => In(1, 1.1f) ? Shift : In(dashJump, dashJump + 0.08f) ? Space : 0,
			Move.DoubleJump => In(1, 1.1f) || In(1.4f, 1.5f) ? Space : 0,
			Move.AirDash => In(1, 1.1f) ? Space : In(1.4f, 1.5f) ? Shift : 0,
			Move.WallJump => In(1, 1.08f) || In(1.3f, 1.38f) ? Space : 0,
			Move.Climb => In(0.75f, 0.82f) || In(0.95f, 1.6f) ? Space : 0,
			Move.SlideHops => In(1, 1.1f) ? Shift : In(1.42f, 1.5f) ? Space : t > 1.6f && (!clearly || t < 4.6f) ? slidingFor > (clearly ? 0.45f : 0.3f) && GlobalVars.TickCount % 6 < 3 ? Ctrl | Space : Ctrl : 0,
			Move.InstantAirDash => In(1, 1.05f) ? Space : In(late, late + 0.05f) ? Shift : 0,
			Move.DownDash => In(1, 1.1f) ? Space : In(1.3f, 1.37f) || In(1.45f, 1.52f) ? Ctrl : 0,
			Move.LongDashJump => In(edge, edge + 0.1f) ? Shift : In(edge + 0.42f, edge + 0.5f) ? Space : 0,
			Move.AirTurn => In(1, 1.1f) ? Shift : In(1.42f, 1.5f) ? Space : 0,
			Move.TwoWallJumps => In(1, 1.08f) || In(1.3f, 1.38f) || In(1.9f, 1.98f) ? Space : 0,
			Move.FastClimb => In(0.6f, 0.67f) || (tries == 1 ? In(0.85f, 0.92f) || In(1.0f, 2f) : In(0.85f, 2f)) ? Space : 0,
			Move.ClimbSlide => In(0.5f, 0.57f) ? Space : t > 0.62f && (!clearly || t < 3) ? Ctrl : 0,
			// Dash jump, hold slide in the air, land sliding, jump out of it.
			_ when clearly => In(1, 1.1f) ? Shift : In(1.42f, 1.5f) ? Space : In(1.8f, 3.6f) ? slidingFor > 0.6f && GlobalVars.TickCount % 6 < 3 ? Ctrl | Space : Ctrl : 0,
			_ => In(1, 1.1f) ? Shift : In(1.42f, 1.5f) ? Space : In(1.8f, 2.95f) ? (In(2.6f, 2.7f) || In(2.8f, 2.9f) ? Ctrl | Space : Ctrl) : 0,
		}, yaw, strafe);
	}
}
