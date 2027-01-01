using System.Globalization;

namespace OrbTrainer;

/// <summary>One line per round in my-progress.csv: when, what, score, and the same in words. The window draws it.
/// A round that can't be written now (the file is open in another program) waits here and is tried again. Old rounds are never written over.</summary>
internal static class Progress {
	private static readonly string File_ = Environment.GetEnvironmentVariable("PRACTICE_PROGRESS_FILE") ?? "";
	private static string Started = Now();
	/// <summary>Not in the file yet. Starts: the line it takes the place of, if there is one.</summary>
	private static readonly List<(string? Starts, string Text)> Waiting = [];
	private static readonly Lock Gate = new();
	private static bool again;

	private static string Now() => DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture);

	/// <summary>The next lane session gets its own line.</summary>
	public static void NewSession() => Started = Now();

	/// <summary>The average of your last ten rounds before this one, or null the first time.</summary>
	public static float? Usual(string what) {
		string[] lines;
		lock (Gate) {
			try { lines = With(Read()); } catch (Exception e) when (e is IOException or UnauthorizedAccessException) { return null; }
		}
		var past = lines.Select(l => l.Split(',')).Where(p => p.Length > 2 && p[1] == what)
			.Select(p => float.TryParse(p[2], CultureInfo.InvariantCulture, out float v) ? v : float.NaN).Where(v => !float.IsNaN(v)).TakeLast(10).ToArray();
		return past.Length == 0 ? null : past.Average();
	}

	public static void Add(string what, float score, string words) => Save(null, Line(Now(), what, score, words));

	/// <summary>For the endless lane: one line for this session, kept up to date while you play.</summary>
	public static void Session(string what, float score, string words) => Save($"{Started},{what},", Line(Started, what, score, words));

	private static string Line(string when, string what, float score, string words) =>
		string.Create(CultureInfo.InvariantCulture, $"{when},{what},{score:F2},{words.Replace(',', ' ')}");

	private static void Save(string? starts, string text) {
		if (File_ == "") return;
		lock (Gate) {
			if (starts != null) Waiting.RemoveAll(w => w.Starts == starts);
			Waiting.Add((starts, text));
			Write();
		}
	}

	/// <summary>Throws if the file is there but can't be read. That is not the same as an empty file: writing then would lose every old round.</summary>
	private static string[] Read() => File_ != "" && File.Exists(File_) ? File.ReadAllLines(File_).Where(l => l != "").ToArray() : [];

	private static string[] With(string[] lines) {
		foreach (var (starts, text) in Waiting) lines = [.. lines.Where(l => starts == null || !l.StartsWith(starts, StringComparison.Ordinal)), text];
		return lines;
	}

	private static void Write() {
		if (Waiting.Count == 0) return;
		try {
			// The window adds its quiz rounds to the same file, and holds this lock while it does (app/score.js).
			using var mine = new FileStream(File_ + ".lock", FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None);
			File.WriteAllLines(File_ + ".new", With(Read()));
			File.Move(File_ + ".new", File_, true); // in one go, so a crash can't leave half a file
			Waiting.Clear();
		} catch (Exception e) when (e is IOException or UnauthorizedAccessException) {
			if (again) return;
			again = true; Console.WriteLine($"[Progress] could not save yet, trying again: {e.Message}");
			_ = Task.Delay(2000).ContinueWith(_ => { lock (Gate) { again = false; Write(); } }, TaskScheduler.Default);
		}
	}
}
