using System.Globalization;
using DeadworksManaged.Api;
using DeadworksManaged.Api.UI;

namespace OrbTrainer;

internal enum Tap { Dash, Jump, Slide }

/// <summary>One press in the rhythm of a move. Seconds after the first press. Hold: keep it down until the next one.</summary>
internal readonly record struct Beat(Tap Key, float From, float To, bool Hold = false);

/// <summary>
/// The timing bar of the movement school, like a rhythm game: a white line sweeps over the presses of a move, over and over, at the
/// real speed. Your own presses show as marks, measured from your first one, so it does not matter how late the picture arrives.
/// </summary>
internal sealed class BeatBar {
	// The colours and pictures of Deadlock's own cast bar, health bar and stamina marks. Everything is already in the player's game.
	private const string Id = "beatbar";
	internal const string Green = "#69e799", Orange = "#FF9C4A", Cream = "#FFEFD7", Dark = "#142304";
	internal const string Art = "s2r://panorama/images/", Font = "Radiance, Retail Demo, Noto Sans, sans-serif", Paint = Art + "hud/healthbar/healthbar_fill_texture_png.vtex";
	private const float Wide = 820, Lead = 0.5f, Tail = 0.3f, Rest = 1.6f;
	private const int MostMarks = 8;

	/// <summary>Moves whose timing depends on a wall, a ledge or nothing at all have no bar. Checked with bots: tests\school-tests.ps1.</summary>
	public static Beat[]? For(Move move) => move switch {
		Move.DashSlide => [First(Tap.Dash), new(Tap.Slide, 0.15f, 0.6f, true)],
		Move.SlideJump => [First(Tap.Slide, true), new(Tap.Jump, 0.3f, 0.9f)],
		Move.DashJump or Move.LongDashJump or Move.AirTurn => [First(Tap.Dash), new(Tap.Jump, 0.3f, 0.55f)],
		Move.InstantAirDash => [First(Tap.Jump), new(Tap.Dash, 0.03f, 0.2f)],
		Move.DownDash => [First(Tap.Jump), new(Tap.Slide, 0.2f, 0.4f), new(Tap.Slide, 0.41f, 0.6f)],
		Move.Chain => [First(Tap.Dash), new(Tap.Jump, 0.3f, 0.55f), new(Tap.Slide, 0.6f, 1.4f, true), new(Tap.Jump, 1.55f, 2.2f)],
		Move.SlideHops => [First(Tap.Dash), new(Tap.Jump, 0.3f, 0.55f), new(Tap.Slide, 0.6f, 1.4f, true), new(Tap.Jump, 1.65f, 2.1f), new(Tap.Jump, 2.7f, 3.3f)],
		_ => null,
	};
	private static Beat First(Tap key, bool hold = false) => new(key, 0, 0.1f, hold);

	private Move? _move;
	private Beat[] _beats = [];
	private float _start = -99, _sweepAt;
	private int _next, _marks;
	private bool _up, _waiting;
	private CCitadelPlayerController? _player;

	private float Length => Lead + _beats[^1].To + Tail;
	private string Px(float seconds) => string.Create(CultureInfo.InvariantCulture, $"{seconds / Length * Wide:F0}px");

	/// <summary>The player's screen was wiped, or the map changed.</summary>
	public void Forget() { _up = false; _move = null; _beats = []; _player = null; }

	/// <summary>Several times a second, with the move of this lesson, or null for none.</summary>
	public void Tick(CCitadelPlayerController player, Move? move) {
		_player = player;
		float now = GlobalVars.CurTime;
		if (move != _move) {
			_move = move;
			_beats = move is { } m ? For(m) ?? [] : [];
			_next = _marks = 0; _start = -99; _holding = -1;
			if (_beats.Length == 0) { if (_up) UI.Panel(Id).DestroyLayout(player.Recipients); _up = false; return; }
			Build(player);
			_up = _waiting = true;
			_sweepAt = now + 1;
		}
		Missing();
		if (!_up || now < _sweepAt) return;
		var panel = UI.Panel(Id);
		// Back to the left first. The start has to be a later message, as only the newest value of a message counts.
		if (_waiting) { panel.Animate(player.Recipients, "sweep", "width", $"{Wide:F0}px", string.Create(CultureInfo.InvariantCulture, $"{Length:F2}s")); _sweepAt = now + Length + 0.4f; }
		else { panel.SetStyles(player.Recipients, "sweep", ("transition-duration", "0s"), ("width", "0px")); _sweepAt = now + Rest - 0.4f; }
		_waiting = !_waiting;
	}

	/// <summary>A key went down. Returns what the bar says about it, for the tests.</summary>
	public string? Press(Tap key) {
		if (_beats.Length == 0) return null;
		float after = GlobalVars.CurTime - _start;
		bool busy = _next > 0 && _next < _beats.Length && after <= Length - Lead;
		if (!busy || _beats[_next].Key != key) {
			if (key == _beats[0].Key && !(busy && after < 0.15f)) { // the first key: a new try
				_start = GlobalVars.CurTime; _next = 1; _holding = -1;
				for (int i = 0; i < _marks; i++) Wipe(i);
				_marks = 0;
				Mark(key, 0, true, "");
				Tell("Go on...", Cream);
				return $"{key} 0.00 start";
			}
			if (!busy) { if (_next == 0) Tell($"Start with {Name(_beats[0].Key)}.", Cream); return null; }
			if (after < 0.15f || key == Tap.Jump && _beats[_next - 1].Key == Tap.Jump && after - _lastAt < 0.15f) return null; // the same press, seen twice
			Mark(key, after, false, "WRONG MOVE");
			Tell($"That was {Name(key)}. Next is {Name(_beats[_next].Key)}.", Orange);
			return string.Create(CultureInfo.InvariantCulture, $"{key} {after:F2} wrong");
		}
		var beat = _beats[_next];
		string off = after < beat.From ? "early" : after > beat.To ? "late" : "";
		float by = after < beat.From ? beat.From - after : after - beat.To;
		Mark(key, after, off == "", off.ToUpperInvariant());
		Tell(off == "" ? $"{Name(key)}: good!" : string.Create(CultureInfo.InvariantCulture, $"{Name(key)} was {Math.Max(by, 0.01f):F2} s too {off}."), off == "" ? Green : Orange);
		_next++;
		return string.Create(CultureInfo.InvariantCulture, $"{key} {after:F2} {(off == "" ? "good" : off)}");
	}

	/// <summary>A key came up again: its block stops growing. Returns how long it was held.</summary>
	public string? Release(Tap key) {
		if (_holding < 0 || key != _holdKey) return null;
		float held = GlobalVars.CurTime - _start - _holdAt;
		if (_up && _player is { } p) UI.Panel(Id).SetStyles(p.Recipients, $"you{_holding}", ("transition-duration", "0s"), ("width", Px(Math.Clamp(held, Thin, Math.Max(Thin, Length - Lead - _holdAt)))));
		_holding = -1;
		return string.Create(CultureInfo.InvariantCulture, $"{key} held {held:F2}");
	}

	/// <summary>The move worked, and the game has the last word: every press that belongs to it is green.</summary>
	public void Worked() {
		if (!_up || _player is not { } p) return;
		for (int i = 0; i < _marks; i++) if (!_wrong[i]) { UI.Panel(Id).SetStyle(p.Recipients, $"you{i}", "background-color", Green); UI.Panel(Id).SetStyle(p.Recipients, $"say{i}", "color", Green); UI.Panel(Id).Set(p.Recipients, $"say{i}", _names[i]); }
		Tell("That's it! It worked.", Green);
		_worked = true;
	}

	/// <summary>Says so when the next key never came.</summary>
	private void Missing() {
		if (_next < 1 || _next >= _beats.Length || _worked || GlobalVars.CurTime - _start < _beats[_next].To + 0.35f) return;
		Tell($"{Name(_beats[_next].Key)} never came. Try again with {Name(_beats[0].Key)}.", Orange);
		_next = _beats.Length;
	}

	private const float Thin = 0.02f; // how wide a short tap is drawn, in seconds
	private readonly bool[] _wrong = new bool[MostMarks];
	private readonly string[] _names = new string[MostMarks];
	private int _holding = -1; private Tap _holdKey; private float _holdAt, _lastAt; private bool _worked;

	private void Tell(string words, string colour) {
		if (!_up || _player is not { } p) return;
		UI.Panel(Id).Set(p.Recipients, "how", words);
		UI.Panel(Id).SetStyle(p.Recipients, "how", "color", colour);
	}

	private void Wipe(int i) {
		if (!_up || _player is not { } p) return;
		UI.Panel(Id).SetStyles(p.Recipients, $"you{i}", ("transition-duration", "0s"), ("opacity", "0"));
		UI.Panel(Id).Set(p.Recipients, $"say{i}", "");
	}

	private void Mark(Tap key, float after, bool good, string word) {
		if (after == 0) _worked = false;
		_lastAt = after;
		if (_marks >= MostMarks) return;
		int i = _marks++;
		_wrong[i] = word == "WRONG MOVE"; _names[i] = Name(key);
		if (key == Tap.Slide) { _holding = i; _holdKey = key; _holdAt = after; } // you jump while still holding it, so other keys leave it alone
		if (!_up || _player is not { } p) return;
		string left = Px(Lead + Math.Min(after, Length - Lead - Thin)), colour = good ? Green : Orange;
		var panel = UI.Panel(Id);
		// A held key grows by itself on the player's screen until it is let go.
		float room = Math.Max(Thin, Length - Lead - after);
		panel.SetStyles(p.Recipients, $"you{i}", ("transition-property", "width"), ("transition-timing-function", "linear"), ("transition-duration", key == Tap.Slide ? string.Create(CultureInfo.InvariantCulture, $"{room:F2}s") : "0s"),
			("margin-left", left), ("width", key == Tap.Slide ? Px(room) : "10px"), ("background-color", colour), ("opacity", "1"));
		panel.SetStyles(p.Recipients, $"say{i}", ("margin-left", left), ("color", colour));
		panel.Set(p.Recipients, $"say{i}", word == "" ? Name(key) : $"{Name(key)} {word}");
	}

	/// <summary>The move, not the key: that is what you learn here. The keys are on the lesson panel.</summary>
	private static string Name(Tap key) => key switch { Tap.Dash => "DASH", Tap.Jump => "JUMP", _ => "SLIDE" };

	private const float Row = 30;

	/// <summary>The lowest free row for each key name, so that they never cover each other.</summary>
	internal static int[] Rows(Beat[] beats) {
		float length = Lead + beats[^1].To + Tail;
		var rows = new int[beats.Length]; var ends = new List<float>();
		for (int i = 0; i < beats.Length; i++) {
			float x = (Lead + beats[i].From) / length * Wide;
			int row = ends.FindIndex(e => e <= x);
			if (row < 0) { row = ends.Count; ends.Add(0); }
			ends[row] = x + 60 + 12 * Word(beats[i]).Length; // the icon, the edges, and room for wide letters
			rows[i] = row;
		}
		return rows;
	}

	private static string Word(Beat b) => Name(b.Key);
	private static UIContainer Picture(string src, string colour, string width, string height, string? id = null) => UI.Container(id)
		.WithStyles(("width", width), ("height", height), ("background-image", $"url('{src}')"), ("background-size", "contain"), ("background-repeat", "no-repeat"), ("background-position", "50% 50%"), ("wash-color", colour));

	private void Build(CCitadelPlayerController player) => UI.Panel(Id).BuildLayout(player.Recipients, Layout(_beats));

	internal static UINode Layout(Beat[] beats) {
		float length = Lead + beats[^1].To + Tail;
		string Px(float seconds) => string.Create(CultureInfo.InvariantCulture, $"{seconds / length * Wide:F0}px");
		var rows = Rows(beats);
		float high = (rows.Max() + 1) * Row + 4;
		string Down(float px) => string.Create(CultureInfo.InvariantCulture, $"{px:F0}px");
		var words = UI.Container().WithStyles(("width", "100%"), ("height", Down(high)));
		var lane = UI.Container().WithStyles(("width", "100%"), ("height", "32px"), ("background-color", Dark + "e0"), ("border-radius", "4px"));
		var you = UI.Container().WithStyles(("width", "100%"), ("height", "20px"), ("margin-top", "4px"), ("background-color", Dark + "a0"), ("border-radius", "4px"));
		var says = UI.Container().WithStyles(("width", "100%"), ("height", "38px"));
		// A thin line from a name higher up to its block. All of them first, so they go behind the names.
		for (int i = 0; i < beats.Length; i++)
			if (rows[i] > 0) words.Add(UI.Container().WithStyles(("margin-left", Px(Lead + beats[i].From)), ("margin-top", Down(high - rows[i] * Row - 30)), ("width", "2px"), ("height", Down(rows[i] * Row + 30)), ("background-color", Cream)));
		for (int i = 0; i < beats.Length; i++) {
			var b = beats[i];
			float top = high - 4 - (rows[i] + 1) * Row;
			string left = Px(Lead + b.From), icon = b.Key switch { Tap.Dash => "move_dash", Tap.Jump => "move_double_jump", _ => "move_slide" };
			words.Add(UI.Horizontal().WithStyles(("margin-left", Down((Lead + b.From) / length * Wide + (rows[i] > 0 ? 5 : 0))), ("margin-top", Down(top)), ("height", "26px")).Add(
				Picture($"{Art}icons/properties/{icon}.vsvg", Cream, "26px", "26px"),
				new UILabel { Text = Word(b) }.WithStyles(("margin-left", "5px"), ("padding", "2px 8px 2px 8px"), ("vertical-align", "center"), ("background-color", Cream), ("border-radius", "4px"),
					("font-family", Font), ("font-size", "16px"), ("font-weight", "bold"), ("color", Dark), ("text-transform", "uppercase"))));
			// Hold it all the way to the next jump: a fainter part up to there.
			if (b.Hold && i + 1 < beats.Length && beats[i + 1].From > b.To) lane.Add(UI.Container().WithStyles(("margin-left", Px(Lead + b.To)), ("width", Px(beats[i + 1].From - b.To)), ("height", "100%"), ("background-color", (b.From == 0 ? Cream : Green) + "60")));
			lane.Add(UI.Container().WithStyles(("margin-left", left), ("width", Px(b.To - b.From)), ("height", "100%"), ("border-radius", "4px"),
				("background-color", b.From == 0 ? Cream : Green), ("background-image", $"url('{Paint}')"), ("background-size", "100% 250%"), ("wash-color", b.From == 0 ? "#FFFFFF" : Green)));
		}
		lane.Add(UI.Container("sweep").WithStyles(("width", "0px"), ("height", "100%"), ("background-color", Cream + "3a"), ("border-right", "4px solid #FFFFFF")));
		you.Add(UI.Label("yours", "YOU").WithStyles(("margin-left", "8px"), ("vertical-align", "center"), ("font-family", Font), ("font-size", "14px"), ("font-weight", "bold"), ("color", Cream + "a0")));
		for (int i = 0; i < MostMarks; i++) {
			you.Add(UI.Container($"you{i}").WithStyles(("width", "10px"), ("height", "100%"), ("background-color", Green), ("border-radius", "2px"), ("opacity", "0")));
			// Two rows in turn, so that quick presses don't cover each other's words.
			says.Add(UI.Label($"say{i}", "").WithStyles(("margin-top", i % 2 == 0 ? "1px" : "19px"), ("font-family", Font), ("font-size", "15px"), ("font-weight", "bold"), ("color", Green), ("text-shadow", $"1px 1px 0px 3.0 {Dark}")));
		}
		return UI.Vertical()
			.WithStyles(("horizontal-align", "center"), ("vertical-align", "bottom"), ("margin-bottom", "190px"), ("width", $"{Wide:F0}px"))
			.Add(words, lane, you, says, UI.Label("how", "Press with the line. Your own moves show in the row below it.")
				.WithStyles(("horizontal-align", "center"), ("font-family", Font), ("font-size", "18px"), ("font-weight", "bold"), ("color", Cream), ("text-transform", "uppercase"), ("text-shadow", $"1px 1px 0px 3.0 {Dark}"), ("margin-top", "2px")));
	}
}
