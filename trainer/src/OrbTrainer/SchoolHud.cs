using DeadworksManaged.Api;
using DeadworksManaged.Api.UI;

namespace OrbTrainer;

/// <summary>One lesson at a time, big, on the left of the screen.</summary>
internal static class SchoolHud {
	private const string Id = "moveschool";

	/// <summary>What the panel says. Feedback is the last thing that happened.</summary>
	public readonly record struct Page(string Step, string Title, string Keys, string Why, string Score, string Feedback);

	public static void Hide(CCitadelPlayerController player) => UI.Panel(Id).DestroyLayout(player.Recipients);
	public static void Show(CCitadelPlayerController player, Page p) => UI.Panel(Id).BuildLayout(player.Recipients, Layout(p));

	/// <summary>The same look as the timing bar: the game's own paint, colours and fonts.</summary>
	internal static UINode Layout(Page p) => UI.Vertical()
		.WithStyles(("horizontal-align", "left"), ("vertical-align", "center"), ("margin-left", "24px"), ("width", "400px"), ("background-color", BeatBar.Dark + "e0"), ("border-radius", "4px"))
		.Add(
			UI.Vertical().WithStyles(("width", "100%"), ("padding", "8px 18px 8px 18px"), ("background-color", BeatBar.Cream), ("background-image", $"url('{BeatBar.Paint}')"), ("background-size", "100% 250%"), ("border-radius", "4px"))
				.Add(Line("step", p.Step, 16, BeatBar.Dark + "c0", BeatBar.Font, true), Line("title", p.Title, 38, BeatBar.Dark, Headline, true)),
			UI.Vertical().WithStyles(("width", "100%"), ("padding", "8px 18px 12px 18px"))
				.Add(Line("keys", p.Keys, 24, BeatBar.Cream, BeatBar.Font, true), Line("why", p.Why, 18, BeatBar.Cream + "cc", BeatBar.Font),
					Line("score", p.Score, 46, BeatBar.Green, Headline, true), Line("feedback", p.Feedback, 20, BeatBar.Cream, BeatBar.Font, true),
					Line("room", "Hold reload: all practices", 16, BeatBar.Cream + "90", BeatBar.Font)));

	public static void Update(CCitadelPlayerController player, Page now, Page before) {
		var panel = UI.Panel(Id);
		void Set(string id, string a, string b) { if (a != b) panel.Set(player.Recipients, id, a); }
		Set("step", now.Step, before.Step); Set("title", now.Title, before.Title); Set("keys", now.Keys, before.Keys);
		Set("why", now.Why, before.Why); Set("score", now.Score, before.Score); Set("feedback", now.Feedback, before.Feedback);
	}

	private const string Headline = "VALVEOracle, Reaver, sans-serif";
	private static UINode Line(string id, string text, int size, string colour, string font, bool bold = false) => UI.Label(id, text)
		.WithStyles(("width", "100%"), ("font-family", font), ("font-size", $"{size}px"), ("color", colour), ("font-weight", bold ? "bold" : "normal"), ("margin-top", "4px"));
}
