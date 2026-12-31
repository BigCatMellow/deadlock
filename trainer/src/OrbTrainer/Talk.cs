using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>Words in the game's chat. It shows them as said by the player's own hero, so a long message is one block of text.
/// Every line is a message of its own: that always starts a new line. Keep them short, and one command per line.</summary>
internal static class Talk {
	public static void Say(int slot, params string[] lines) {
		if (slot < 0) return;
		foreach (string line in lines.SelectMany(l => l.Split('\n')).Select(l => l.Trim()).Where(l => l != "")) {
			Chat.PrintToChat(slot, line);
			if (Drills.Testing) Drills.Log($"chat {line}");
		}
	}

	/// <summary>A long list in rows of a few names.</summary>
	public static string Rows(IEnumerable<string> names, int each = 5) => string.Join("\n", names.Chunk(each).Select(row => string.Join(", ", row)));
}
