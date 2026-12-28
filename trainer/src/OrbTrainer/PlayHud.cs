using DeadworksManaged.Api;
using DeadworksManaged.Api.UI;

namespace OrbTrainer;

/// <summary>
/// Three screens, so you never read while you fight. Before: the goal, big, in the middle. During: after the game's own tutorial, one small card at
/// the left with the task, its numbers and a strip that turns green or red; under your health bar only what to do right now; left of your hero only what
/// went wrong; facts you must read to decide at the top. After: one thing to fix, and buttons. The lanes and the movement school use it too.
/// </summary>
internal static class PlayHud {
	/// <summary>Numbers go on the card, three in a row. Top is only for what you have to read: facts to decide on, and why it was right or wrong.</summary>
	public readonly record struct Now((string Name, string Value, string Colour)[] Numbers, Card Card, Cue? Cue = null, Pop? Pop = null, string Top = "");
	/// <summary>The card: the task, the numbers of `Now`, and one line below it with a tick.</summary>
	public sealed record Card(string Title, string Line = "", Tick Tick = Tick.None);
	public enum Tick { None, Open, Done, Wrong }
	/// <summary>Do this now. New words with the same icon and Key just change; anything else is stamped in again.</summary>
	public sealed record Cue(string Icon, string Text, string Key = "") { public bool Same(Cue? other) => other != null && other.Icon == Icon && other.Key == Key; }
	/// <summary>The game's own icons (`panorama/images`).</summary>
	public static class Icons {
		public const string Soul = "hud/icons/icon_soul", Aim = "builds/citadel_build_tag_headshots", Ammo = "icons/properties/ammo", Reload = "icons/properties/ammo_reload", Clock = "icons/icon_time_mid",
			Eye = "icons/icon_eye", Blocked = "icons/icon_eye_disabled", Skull = "hud/icons/skull", Leave = "hud/ping/ping_icon_retreat", Go = "hud/ping/ping_icon_going_in", Punch = "icons/properties/melee",
			Parry = "icons/properties/melee_parry", Run = "icons/properties/move_sprint", Dodge = "icons/properties/move_dodge", Tower = "hud/ping/ping_icon_defend", Heal = "hud/ping/ping_icon_heal",
			Shield = "icons/properties/armor_bullet", Slow = "icons/properties/condition_slow", Zip = "icons/properties/zipline", Shop = "icons/icon_cart", Pin = "icons/icon_pin", Urn = "icons/icon_treasure",
			Crystal = "hud/icons/rejuvenator", Cast = "hud/icons/icon_ultimate";
	}
	/// <summary>Why an orb got away (`OrbCoach.Word`, `Standing.Short`): the icon that goes with the words.</summary>
	public static string Why(string word) => word switch { "TOO EARLY" or "TOO LATE" or "TOO SLOW" => Icons.Clock, "RELOADING" => Icons.Reload, "NO SHOT" => Icons.Ammo, "TOO FAR AWAY" or "BEHIND YOU" => Icons.Eye,
		"WALL IN THE WAY" or "SOLDIERS IN WAY" => Icons.Blocked, _ => Icons.Aim };
	/// <summary>What went wrong is red everywhere: orange is the colour of their orbs, and of the cue.</summary>
	public const string Red = "#FF7555";
	/// <summary>Nr goes up with every new one.</summary>
	public sealed record Pop(int Nr, string Word, string Colour, string Icon = Icons.Soul, bool Stay = false);

	private const string Early = "playbefore", Word = "playword", Side = "playside", Top = "playtop", Late = "playafter", Pops = "playpops", Marks = "playtags", Headline = "VALVEOracle, Reaver, sans-serif";
	private enum Page { None, Before, During, After }
	private static Page _page;
	private static string _count = "", _goal = "";
	private static Now _now;
	private static bool _strip;
	private static int _slot;
	private static readonly bool Tested = Environment.GetEnvironmentVariable("ORB_SELFTEST") is { Length: > 0 };

	/// <summary>True if this player can see pages. In the tests the pretend player gets them too, so they really are built.</summary>
	public static bool Can(CCitadelPlayerController player) => player.IsBot ? Tested : UI.HasClientBootstrap(player.Slot);
	private static void Log(string s) { if (Tested) Console.WriteLine($"[PlayHud] {s.Replace("%", " percent").Replace('\n', ' ')}"); }

	/// <summary>The player's screen was wiped, or somebody else is here now.</summary>
	public static void Forget() { _page = Page.None; _strip = false; _later.Clear(); }

	public static void Listen(Action<int, string> pressed) => UI.Panel(Late).On("pick", e => pressed(e.Caller.Slot, e.ArgAt(0, "again")));

	public static void Hide(CCitadelPlayerController player) => Turn(player, Page.None);

	/// <summary>Takes the old page away. True if the new one has to be built.</summary>
	private static bool Turn(CCitadelPlayerController player, Page to) {
		if (_page == to) return false;
		var all = player.Recipients;
		if (_page == Page.Before) UI.Panel(Early).DestroyLayout(all);
		if (_page == Page.During) { UI.Panel(Word).DestroyLayout(all); UI.Panel(Side).DestroyLayout(all); UI.Panel(Pops).DestroyLayout(all); _later.Clear(); if (_strip) UI.Panel(Top).DestroyLayout(all); _strip = false; }
		if (_page == Page.After) { UI.Panel(Late).ReleaseCursor(all); UI.Panel(Late).DestroyLayout(all); }
		_page = to;
		if (to != Page.None) Log($"page {to}");
		return true;
	}

	public static void Before(CCitadelPlayerController player, string title, string goal, string count) {
		if (_page == Page.Before && _goal != title + goal) Turn(player, Page.None); // another practice was picked while it counted
		if (Turn(player, Page.Before)) { _goal = title + goal; Log($"before {title}: {goal}"); }
		else if (count == _count) return;
		else { UI.Panel(Early).Set(player.Recipients, "count", _count = count); return; }
		_count = count;
		UI.Panel(Early).BuildLayout(player.Recipients, BeforeLayout(title, goal, count));
	}

	public static void During(CCitadelPlayerController player, Now now) {
		var to = player.Recipients;
		if (_page == Page.During && !now.Numbers.Select(n => (n.Name, n.Colour)).SequenceEqual(_now.Numbers.Select(n => (n.Name, n.Colour)))) Turn(player, Page.None);
		bool fresh = Turn(player, Page.During);
		if ((fresh || now.Top != _now.Top) && now.Top != "") Log($"top {now.Top}");
		if (_strip && now.Top == "") { UI.Panel(Top).DestroyLayout(to); _strip = false; }
		else if (!_strip && now.Top != "") { UI.Panel(Top).BuildLayout(to, TopLayout(now.Top)); _strip = true; }
		else if (_strip && now.Top != _now.Top) UI.Panel(Top).Set(to, "top", now.Top);
		Show(to, now, fresh);
		if (fresh) { Log($"card {now.Card.Title} | {now.Card.Line} | {now.Card.Tick}"); UI.Panel(Side).BuildLayout(to, CardLayout(now, now.Card)); _now = now; return; }
		Update(to, now.Card, _now.Card);
		for (int i = 0; i < now.Numbers.Length; i++) if (now.Numbers[i].Value != _now.Numbers[i].Value) {
			UI.Panel(Side).Set(to, $"n{i}", now.Numbers[i].Value);
			if (!Ticks.Contains(now.Numbers[i].Name)) Bump(to, Side, $"n{i}", 1.25f, 0.5f);
		}
		_now = now;
	}
	/// <summary>These change all the time, so they stay calm.</summary>
	private static readonly string[] Ticks = ["TIME", "WAVE IN", "METERS", "TOWER", "GUARDIAN", "ON TARGET"];

	// ─── cues and pops ─────────────────────────────────────────────────────

	private const int Slots = 3, CueTilt = -5, PopTilt = -10, CueIcon = 56, PopIcon = 40; // the icons lead, the words are smaller (user, 2026-12-28)
	private static readonly List<(float At, string Id, Action Do)> _later = new();
	private static readonly float[] _busy = new float[Slots];
	private static float _pulseAt;
	private static bool _large;
	private static int _pops, _popShown;
	/// <summary>A number for a new pop, never used before, so none is missed or shown twice when the screen is built again.</summary>
	public static int NextPop => ++_pops;

	/// <summary>Moves are played by the player's own game. The start and the end must be separate messages, so the end always comes a bit later.
	/// If the two do land together you only miss the movement, not the sign.</summary>
	private static void Show(RecipientFilter to, Now now, bool fresh) {
		float time = GlobalVars.CurTime;
		var old = fresh ? null : _now.Cue;
		if (fresh) { UI.Panel(Word).BuildLayout(to, CueLayout()); UI.Panel(Pops).BuildLayout(to, PopLayout()); Array.Clear(_busy); _slot = 0; }
		for (int i = 0; i < _later.Count; i++) if (time >= _later[i].At) { _later[i].Do(); _later.RemoveAt(i--); }
		if (old != null && !old.Same(now.Cue)) { Drop($"cue{_slot}"); UI.Panel(Word).SetStyles(to, $"cue{_slot}", ("transition-duration", "0.15s"), ("opacity", "0")); }
		if (now.Cue is { } cue) {
			if (!cue.Same(old)) { // in the other of the two places, while the old one still fades
				Log($"word {cue.Text}");
				_slot = 1 - _slot;
				UI.Panel(Word).SetStyles(to, $"cue{_slot}icon", Drawn(cue.Icon, BeatBar.Orange, CueIcon));
				UI.Panel(Word).Set(to, $"cue{_slot}say", cue.Text);
				Stamp(to, Word, $"cue{_slot}", time);
				_pulseAt = time + 1.4f; _large = false;
			}
			else if (cue.Text != old!.Text) UI.Panel(Word).Set(to, $"cue{_slot}say", cue.Text);
			if (cue.Icon == Icons.Reload && time >= _pulseAt) { _large = !_large; _pulseAt = time + 0.4f; Move(to, Word, $"cue{_slot}", 0.4f, "ease-in-out", _large ? 1.08f : 1, 1); }
		}
		if (now.Pop is { } news && news.Nr > _popShown) { _popShown = news.Nr; Float(to, news, time); }
	}

	/// <summary>What was still to come for this one. Without this, a cue that is already gone could come back.</summary>
	private static void Drop(string id) => _later.RemoveAll(l => l.Id == id);

	/// <summary>One step of a movement: how large, how visible, how fast. Never rotate, move or brighten the thing itself: the game then draws it as a small picture first
	/// and turns that, which looks jagged (user's screenshot, 2026-12-28). The tilt is on the panel around it, like the game's health number, and this kind of scaling stays sharp.</summary>
	private static void Move(RecipientFilter to, string panel, string id, float seconds, string curve, float size, float seen) {
		string N(float f) => f.ToString("0.##", System.Globalization.CultureInfo.InvariantCulture);
		UI.Panel(panel).SetStyles(to, id, ("transition-property", "opacity, pre-transform-scale2d"), ("transition-duration", $"{N(seconds)}s"), ("transition-timing-function", curve), ("pre-transform-scale2d", N(size)), ("opacity", N(seen)));
	}

	/// <summary>How the game puts up its own effect names (`Anim_Stamp`): large, then in 0.2 s into place, a little past it first. Seen from the start, or one that is short would never show (soma).</summary>
	private static void Stamp(RecipientFilter to, string panel, string id, float now) {
		Drop(id);
		Move(to, panel, id, 0, "linear", 1.5f, 1);
		_later.Add((now + 0.1f, id, () => Move(to, panel, id, 0.2f, "cubic-bezier(0.3, 1.5, 0.6, 1)", 1, 1)));
	}
	/// <summary>A number that changed: large at once and slowly back, like the game's souls.</summary>
	private static void Bump(RecipientFilter to, string panel, string id, float size, float seconds) {
		Drop(id);
		Move(to, panel, id, 0, "linear", size, 1);
		_later.Add((GlobalVars.CurTime + 0.1f, id, () => Move(to, panel, id, seconds, "ease-out", 1, 1)));
	}
	private static void Update(RecipientFilter to, Card card, Card old) {
		if (card == old) return;
		var side = UI.Panel(Side);
		if (card with { Line = Still(card.Line) } != old with { Line = Still(old.Line) }) Log($"card {card.Title} | {card.Line} | {card.Tick}");
		if (card.Title != old.Title) side.Set(to, "cardtitle", card.Title);
		if (card.Line != old.Line && card.Line != "") side.Set(to, "cardline", card.Line); // the old words stay while it fades out
		side.SetStyles(to, "cardrow", Strip(card));
		if (card.Tick != old.Tick && card.Tick != Tick.None) { Drop("cardtick"); side.SetStyles(to, "cardtick", Ticked(card.Tick)); if (card.Tick == Tick.Done) Bump(to, Side, "cardtick", 1.5f, 0.3f); }
	}
	private static string Still(string line) => new([.. line.Where(c => !char.IsDigit(c))]); // a distance is not news for the log
	private static int Rest(int slot) => 104 - 52 * slot;

	/// <summary>Stamped in, stays a second, then gone. The lowest free slot, so two at once don't cover each other.</summary>
	private static void Float(RecipientFilter to, Pop pop, float now) {
		if (pop.Word == "") { for (int i = 0; i < Slots; i++) { Drop($"pop{i}"); Move(to, Pops, $"pop{i}", 0.15f, "linear", 1, 0); _busy[i] = now + 0.2f; } return; }
		int slot = Array.FindIndex(_busy, b => now >= b);
		if (slot < 0) slot = Array.IndexOf(_busy, _busy.Min()); // all in use: the oldest makes room
		_busy[slot] = pop.Stay ? float.MaxValue : now + 1.5f;
		Log($"pop {pop.Word}");
		var panel = UI.Panel(Pops);
		string id = $"pop{slot}";
		panel.Set(to, id + "say", pop.Word);
		panel.SetStyle(to, id + "say", "color", pop.Colour);
		panel.SetStyles(to, id + "icon", Drawn(pop.Icon, pop.Colour, PopIcon, PopSlot));
		Stamp(to, Pops, id, now);
		if (pop.Stay) return;
		_later.Add((now + 1.2f, id, () => Move(to, Pops, id, 0.3f, "ease-in", 1, 0)));
	}

	public static void After(CCitadelPlayerController player, string big, string words, string usual, string tip, params string[] buttons) {
		if (!Turn(player, Page.After)) return;
		Log($"after {big} | {words} | {tip} | {string.Join(' ', buttons)}");
		UI.Panel(Late).BuildLayout(player.Recipients, AfterLayout(big, words, usual, tip, buttons));
		UI.Panel(Late).RequestCursor(player.Recipients); // you can't move or shoot until you pick, and nothing can hurt you
	}

	// ─── how they look ─────────────────────────────────────────────────────

	private static UILabel Line(string id, string text, int size, string colour, string font = BeatBar.Font, int gap = 4) => UI.Label(id, text)
		.WithStyles(("horizontal-align", "center"), ("text-align", "center"), ("font-family", font), ("font-size", $"{size}px"), ("font-weight", "bold"), ("color", colour), ("margin-top", $"{gap}px"));

	private static UIContainer Box(string wide) => UI.Vertical().WithStyles(("horizontal-align", "center"), ("vertical-align", "center"), ("width", wide), ("background-color", BeatBar.Dark + "f0"), ("border-radius", "4px"));

	private static UIContainer Paper() => UI.Vertical().WithStyles(("width", "100%"), ("padding", "10px 24px 10px 24px"), ("background-color", BeatBar.Cream), ("background-image", $"url('{BeatBar.Paint}')"), ("background-size", "100% 250%"), ("border-radius", "4px"));

	internal static UINode BeforeLayout(string title, string goal, string count) => Box("720px").Add(
		Paper().Add(Line("title", title, 46, BeatBar.Dark, Headline)),
		UI.Vertical().WithStyles(("width", "100%"), ("padding", "14px 30px 16px 30px")).Add(Line("goal", goal, 28, BeatBar.Cream), Line("count", count, 72, BeatBar.Green, Headline, 8), Line("room", "Hold reload at any time: all practices", 16, BeatBar.Cream + "90")));

	private const string Black = "#10130D"; // the game's own, around all its words

	/// <summary>Width by height of each icon, and how much larger or smaller to draw it so they all look the same size: some have empty space around them, some are very narrow or wide.
	/// The black edge is cut off at the panel's border, so the panel must be larger than the icon, and the icon needs its exact size.</summary>
	private static readonly Dictionary<string, (float Shape, float Grow)> Shapes = new() { [Icons.Soul] = (35 / 67f, 1.15f), [Icons.Leave] = (55 / 45f, 0.95f), [Icons.Go] = (60 / 45f, 0.95f), [Icons.Tower] = (44 / 52f, 1),
		[Icons.Eye] = (42 / 30f, 0.85f), [Icons.Blocked] = (42 / 30f, 0.85f), [Icons.Skull] = (24 / 26f, 1.25f), [Icons.Punch] = (1, 1.15f), [Icons.Reload] = (1, 1.08f), [Icons.Ammo] = (1, 0.9f), [Icons.Clock] = (1, 0.95f), [Icons.Aim] = (1311 / 1211f, 1),
		[Icons.Heal] = (42 / 45f, 0.95f), [Icons.Shop] = (24 / 18f, 0.9f), [Icons.Urn] = (70 / 51f, 0.85f), [Icons.Crystal] = (20 / 21f, 1.1f), [Icons.Zip] = (1, 0.95f), [Icons.Cast] = (1, 0.95f) };
	private const int Edge = 6, PopSlot = 60;
	/// <summary>Slot: the least width, so that the words under each other start at the same place.</summary>
	private static (string, string)[] Drawn(string path, string colour, int size, int slot = 0) {
		var (shape, grow) = Shapes.GetValueOrDefault(path, (1, 1));
		float high = size * grow, wide = high * shape;
		return [("width", $"{Math.Max(slot, wide + 2 * Edge):F0}px"), ("height", $"{size * 1.25f + 2 * Edge:F0}px"), ("background-image", $"url('{BeatBar.Art}{path}.vsvg')"), ("background-size", $"{wide:F0}px {high:F0}px"), ("background-texture-size", $"{2 * wide:F0}px {2 * high:F0}px"), ("wash-color", colour)];
	}
	/// <summary>An icon with the same thick black edge as the words, the way the game draws its own soul icon. No disc behind it: that looked wrong (user, 2026-12-28).</summary>
	private static UIContainer Icon(string id, string path, string colour, int size, int slot = 0) => UI.Container(id).WithStyles(("vertical-align", "center"), ("background-repeat", "no-repeat"), ("background-position", "50% 50%"), ("img-shadow", $"0px 0px 0px 4.0 {Black}"))
		.WithStyles(Drawn(path, colour, size, slot));
	private static UILabel Say(string id, int size, string colour, string text = "") => UI.Label(id, text).WithStyles(("vertical-align", "center"), ("margin-left", "0px"), ("padding", "6px 10px 6px 4px"), ("font-family", Headline), ("font-size", $"{size}px"),
		("font-weight", "bold"), ("font-style", "italic"), ("text-transform", "uppercase"), ("color", colour), ("text-shadow", $"0px 0px 0px 4.0 {Black}"));

	/// <summary>Under the end of your health bar, between the items and the abilities (the user's idea, 2026-12-28; it was right of the hero before). Tilted as a whole.</summary>
	internal static UINode CueLayout() => UI.Container().WithStyles(("horizontal-align", "left"), ("vertical-align", "bottom"), ("margin-left", "408px"), ("margin-bottom", "52px"), ("width", "380px"), ("height", "82px"), ("overflow", "noclip"), ("transform", $"rotateZ({CueTilt}deg)"))
		.Add([.. Enumerable.Range(0, 2).Select(i => (UINode)UI.Horizontal($"cue{i}").WithStyles(("horizontal-align", "left"), ("vertical-align", "center"), ("opacity", "0"), ("overflow", "noclip"))
			.Add(Icon($"cue{i}icon", Icons.Soul, BeatBar.Orange, CueIcon), Say($"cue{i}say", 30, BeatBar.Orange)))]);

	/// <summary>Left of your hero, above the health, tilted the same way: where the game also shows what happened to you.</summary>
	internal static UINode PopLayout() => UI.Container().WithStyles(("horizontal-align", "center"), ("vertical-align", "bottom"), ("margin-right", "960px"), ("margin-bottom", "448px"), ("width", "300px"), ("height", "166px"), ("overflow", "noclip"), ("transform", $"rotateZ({PopTilt}deg)"))
		.Add([.. Enumerable.Range(0, Slots).Select(i => (UINode)UI.Horizontal($"pop{i}").WithStyles(("margin-top", $"{Rest(i)}px"), ("opacity", "0"), ("overflow", "noclip"))
			.Add(Icon($"pop{i}icon", Icons.Soul, BeatBar.Cream, PopIcon, PopSlot), Say($"pop{i}say", 24, BeatBar.Cream)))]);

	private const string Checks = BeatBar.Art + "getting_started/checklist_task_";
	private static (string, string)[] Ticked(Tick tick) => [("background-image", tick == Tick.Wrong ? $"url('{BeatBar.Art}icons/icon_x.vsvg')" : $"url('{Checks}{(tick == Tick.Done ? "complete" : "empty")}_png.vtex')"),
		("wash-color", BeatBar.Cream), ("visibility", tick == Tick.None ? "collapse" : "visible")];

	/// <summary>The strip under the card: green when it is good, red when it is not, black while it is open (the user's idea, 2026-12-28).</summary>
	private static (string, string)[] Strip(Card card) => [("background-color", card.Tick switch { Tick.Done => "#2C7A4Bf0", Tick.Wrong => "#A83A28f0", _ => Black + "d8" }), ("opacity", card.Line == "" ? "0" : "1")];

	/// <summary>
	/// The game's own tutorial card (`hud_sandbox_tutorial`): straight, the task in its headline letters, a dim line, and a box that gets a tick.
	/// At the left, not top right like the game: the user liked it there (2026-12-28). It must stay clear of the pops, which start 330 in.
	/// Everything is centred and the numbers fill the width in three equal parts: with all of it at the left it looked out of balance (user).
	/// The numbers are drawn like the souls at the bottom left (`hud_gold_and_ap_container`): black edge, small dim name.
	/// </summary>
	internal static UINode CardLayout(Now now, Card card) => CardBody(now, card).WithStyles(("horizontal-align", "left"), ("vertical-align", "center"), ("margin-left", "24px"));
	private static UIContainer CardBody(Now now, Card card, string pre = "") {
		UINode One((string Name, string Value, string Colour) n, int i) => UI.Vertical().WithStyles(("width", "fill-parent-flow(1.0)"), ("overflow", "noclip")).Add(
			UI.Label($"{pre}n{i}", n.Value).WithStyles(("horizontal-align", "center"), ("font-family", Headline), ("font-size", "34px"), ("font-weight", "bold"), ("color", n.Colour), ("padding", "2px 6px 0px 6px"), ("text-shadow", $"0px 0px 0px 4.0 {Black}")),
			UI.Label($"{pre}n{i}name", n.Name).WithStyles(("horizontal-align", "center"), ("margin-top", "-6px"), ("font-family", BeatBar.Font), ("font-size", "14px"), ("font-weight", "bold"), ("color", BeatBar.Cream), ("opacity", "0.7")));
		// The strip keeps its room when it is empty, so the card never moves.
		return UI.Vertical().WithStyles(("width", "264px"), ("overflow", "noclip")).Add(
			UI.Vertical().WithStyles(("width", "100%"), ("padding", "9px 8px 9px 8px"), ("background-color", Black + "b0"), ("world-blur", "gaussian(2,2,2)"), ("border-radius", "5px"))
				.Add(UI.Label(pre + "cardtitle", card.Title).WithStyles(("horizontal-align", "center"), ("text-align", "center"), ("white-space", "nowrap"), ("font-family", Headline), ("font-size", "21px"), ("font-weight", "bold"), ("text-transform", "uppercase"), ("color", BeatBar.Cream)),
					UI.Vertical().WithStyles(("width", "100%"), ("overflow", "noclip")).Add([.. now.Numbers.Select(One).Chunk(3).Select(row => (UINode)UI.Horizontal().WithStyles(("width", "100%"), ("overflow", "noclip")).Add(row))])),
			UI.Container(pre + "cardrow").WithStyles(("width", "100%"), ("height", "38px"), ("margin-top", "7px"), ("border-radius", "5px"), ("transition-property", "background-color, opacity"), ("transition-duration", "0.2s")).WithStyles(Strip(card)).Add(
				UI.Horizontal().WithStyles(("horizontal-align", "center"), ("vertical-align", "center"), ("overflow", "noclip")).Add(
					UI.Container(pre + "cardtick").WithStyles(("width", "22px"), ("height", "22px"), ("vertical-align", "center"), ("margin-right", "7px"), ("background-size", "contain"), ("background-repeat", "no-repeat")).WithStyles(Ticked(card.Tick)),
					UI.Label(pre + "cardline", card.Line).WithStyles(("vertical-align", "center"), ("white-space", "nowrap"), ("font-family", BeatBar.Font), ("font-size", "17px"), ("font-weight", "bold"), ("color", BeatBar.Cream)))));
	}

	private static UIContainer Mark(string n, int left, int top, int size = 36) => UI.Container().WithStyles(("margin-left", $"{left}px"), ("margin-top", $"{top}px"), ("width", $"{size}px"), ("height", $"{size}px"), ("border-radius", "50%"), ("background-color", "#FFD84A"))
		.Add(UI.Label("mark" + n, n).WithStyles(("horizontal-align", "center"), ("vertical-align", "center"), ("font-family", BeatBar.Font), ("font-size", $"{size * 2 / 3}px"), ("font-weight", "bold"), ("color", "#000000")));

	/// <summary>Every popup there is, all at once and standing still, each with a number (the user's idea, 2026-12-28). In four messages, to keep each one small.
	/// The real places stay free: A the card, B the cue, C the pops.</summary>
	public static void Board(CCitadelPlayerController player, Now now, Card[] cards, Cue[] cues, Pop[] pops) {
		if (!Can(player)) return;
		Log($"board {cards.Length} cards, {cues.Length} cues, {pops.Length} pops");
		NoTags(player);
		int number = 0;
		UIContainer All() => UI.Container().WithStyles(("width", "100%"), ("height", "100%"));
		UINode Name(string words, int left, int top) => UI.Label("board" + left, words).WithStyles(("margin-left", $"{left}px"), ("margin-top", $"{top}px"), ("font-family", BeatBar.Font), ("font-size", "18px"), ("font-weight", "bold"), ("color", "#FFD84A"), ("text-shadow", "0px 0px 3px 3.0 #000000"));
		var one = All().Add(Name("CARD", 60, 116), Mark("A", 291, 540), Mark("B", 404, 905), Mark("C", 330, 430));
		for (int i = 0; i < cards.Length; i++) {
			int left = 24 + i % 3 * 276, top = 144 + i / 3 * 158;
			one.Add(CardBody(now, cards[i], $"b{i}").WithStyles(("margin-left", $"{left}px"), ("margin-top", $"{top}px")), Mark($"{++number}", left + 236, top + 5, 24));
		}
		var two = All().Add(Name("DO THIS NOW", 1300, 116));
		// Looks only. A and B should be identical white circles. No fallback here.
		UINode Sample(string file, int left, int w, int h) => Tilted(left, 142, 340, 82, CueTilt,
			UI.Container().WithStyles(("width", $"{w}px"), ("height", $"{h}px"),
				("background-image", $"url('{BeatBar.Art}orbpopup/{file}.vsvg')"),
				("background-size", $"{w}px {h}px"), ("background-texture-size", $"{2*w}px {2*h}px"),
				("background-repeat", "no-repeat")));
		two.Add(Name("A  GAME", 858, 116), Sample("disc_original", 864, 56, 56),
			Name("B  PACKED", 952, 116), Sample("disc_repacked", 966, 56, 56),
			Name("C  RELOAD", 1068, 116), Sample("reload_plain", 1048, 194, 82), Name("CURRENT", 1460, 116));
		var more = All();
		for (int i = 0; i < cues.Length; i++) (i < 7 ? two : more).Add(Mark($"{++number}", 1262, 182 + i * 64, 24), Tilted(1296, 142 + i * 64, 340, 82, CueTilt, Icon($"bcue{i}", cues[i].Icon, BeatBar.Orange, CueIcon), Say($"bcuesay{i}", 30, BeatBar.Orange, cues[i].Text)));
		var three = All().Add(Name("WHAT WENT WRONG", 1660, 116));
		for (int i = 0; i < pops.Length; i++) three.Add(Mark($"{++number}", 1632, 178 + i * 64, 24), Tilted(1660, 142 + i * 64, 250, 62, PopTilt, Icon($"bpop{i}", pops[i].Icon, pops[i].Colour, PopIcon, PopSlot), Say($"bpopsay{i}", 24, pops[i].Colour, pops[i].Word)));
		UI.Panel(Marks).BuildLayout(player.Recipients, one); UI.Panel(Marks + "2").BuildLayout(player.Recipients, two); UI.Panel(Marks + "3").BuildLayout(player.Recipients, three); UI.Panel(Marks + "4").BuildLayout(player.Recipients, more);
	}
	private static UINode Tilted(int left, int top, int wide, int high, int tilt, params UINode[] what) => UI.Container().WithStyles(("margin-left", $"{left}px"), ("margin-top", $"{top}px"), ("width", $"{wide}px"), ("height", $"{high}px"), ("overflow", "noclip"), ("transform", $"rotateZ({tilt}deg)"))
		.Add(UI.Horizontal().WithStyles(("vertical-align", "center"), ("overflow", "noclip")).Add(what));

	/// <summary>For the popup overview: which one this is, and numbers next to all places.</summary>
	public static void Tags(CCitadelPlayerController player, string place, string about, bool all) {
		if (!Can(player)) return;
		Log($"tags {place}: {about}");
		NoTags(player);
		var root = UI.Container().WithStyles(("width", "100%"), ("height", "100%")).Add(UI.Vertical().WithStyles(("horizontal-align", "right"), ("vertical-align", "top"), ("margin-top", "330px"), ("margin-right", "50px"), ("width", "300px"), ("padding", "10px 16px 10px 16px"), ("background-color", "#000000d0"), ("border-radius", "4px"))
			.Add(Line("place", place, 28, "#FFD84A", gap: 0), Line("about", about, 22, "#FFFFFF", gap: 0)));
		if (all) root.Add(Mark("1", 24, 430), Mark("2", 404, 905), Mark("3", 330, 430));
		UI.Panel(Marks).BuildLayout(player.Recipients, root);
	}
	public static void NoTags(CCitadelPlayerController player) { if (Can(player)) foreach (var more in new[] { "", "2", "3", "4" }) UI.Panel(Marks + more).DestroyLayout(player.Recipients); }

	/// <summary>Under the game's own bar with the heroes and the clock, in the look of the card.</summary>
	internal static UINode TopLayout(string words) => UI.Vertical().WithStyles(("horizontal-align", "center"), ("vertical-align", "top"), ("margin-top", "130px"), ("max-width", "720px"), ("padding", "9px 22px 11px 22px"),
		("background-color", Black + "b0"), ("world-blur", "gaussian(2,2,2)"), ("border-radius", "5px")).Add(Line("top", words, 23, BeatBar.Cream, gap: 0));

	internal static UINode AfterLayout(string big, string words, string usual, string tip, string[] buttons) {
		UINode Button(string text, string what, string colour) => UI.Button("pick" + what, text, "pick", what)
			.WithStyles(("width", "200px"), ("height", "64px"), ("margin", "0px 10px 0px 10px"), ("background-color", colour), ("border-radius", "4px"))
			.WithTextStyles(("horizontal-align", "center"), ("vertical-align", "center"), ("font-family", BeatBar.Font), ("font-size", "26px"), ("font-weight", "bold"), ("color", BeatBar.Dark))
			.WithHoverStyles(("background-color", "#FFFFFF"));
		var row = UI.Horizontal().WithStyles(("horizontal-align", "center"), ("margin-top", "18px"));
		foreach (var what in buttons) row.Add(Button(what.ToUpperInvariant(), what, what is "harder" or "next" ? BeatBar.Green : BeatBar.Cream));
		bool good = tip == "";
		if (good) tip = buttons.Contains("harder") ? "Nothing big to fix. Try HARDER." : "Nothing big to fix. Do this in a real match!";
		return Box("800px").Add(
			Paper().Add(Line("big", big, 50, BeatBar.Dark, Headline)),
			UI.Vertical().WithStyles(("width", "100%"), ("padding", "12px 30px 22px 30px")).Add(
				Line("words", words, 24, BeatBar.Cream), Line("usual", usual, 20, BeatBar.Cream + "b0"),
				Line("fix", good ? "WELL DONE" : "FIX THIS", 18, BeatBar.Orange, gap: 16), Line("tip", tip, 32, BeatBar.Cream, gap: 0), row,
				Line("typed", $"Or type {string.Join(" or ", buttons.Select(b => b == "next" ? "/skip" : "/" + b))}.", 16, BeatBar.Cream + "90", gap: 12)));
	}
}
