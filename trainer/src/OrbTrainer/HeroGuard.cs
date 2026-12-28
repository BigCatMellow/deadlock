using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>
/// Makes sure you get the hero you picked. When a real game joins, something can still swap it (seen: picked Vindicta, played Haze;
/// never with pretend players), so this looks at who you really are and asks again. And the game's own "pick this hero" quietly refuses
/// a dozen heroes (Lash, Pocket, Mirage, ...), though a bot can be any of them. So when asking doesn't help, a bot of that hero
/// joins for a moment and you take over its hero.
/// </summary>
internal static class HeroGuard {
	private const float AskAgain = 1.5f, Settled = 30, TakeOverAfter = 7; // seconds

	private static readonly string LogFile = Environment.GetEnvironmentVariable("PRACTICE_LOG") ?? "";
	private static int _slot = -1, _asks;
	private static Heroes _want, _seen;
	private static float _askedAt, _until;
	private static CCitadelPlayerPawn? _helper;
	private static bool _wrong;

	/// <summary>How often a wrong hero was put right. For the tests.</summary>
	public static int Fixed { get; private set; }

	public static void Select(CCitadelPlayerController player, Heroes hero) {
		_slot = player.Slot; _want = hero; _seen = default; _asks = 0; _wrong = false;
		_until = GlobalVars.CurTime + Settled;
		DropHelper();
		Ask(player);
	}

	private static void Ask(CCitadelPlayerController player) {
		_askedAt = GlobalVars.CurTime;
		_asks++;
		Note($"asking for {_want} (time {_asks})");
		player.SelectHero(_want);
	}

	/// <summary>Call often. True at the moment a wrong hero has been put right, so you can be put back in your place.</summary>
	public static bool Check(int slot) {
		if (slot < 0 || slot != _slot || Players.FromSlot(slot) is not { } player || player.GetHeroPawn() is not { } me) return false;
		float now = GlobalVars.CurTime;
		if (me.HeroID != _seen && me.HeroID != default) { _seen = me.HeroID; Note($"playing {_seen}"); }
		if (me.HeroID == _want) {
			if (!_wrong) return false;
			_wrong = false; _asks = 0; Fixed++;
			return true;
		}
		// Only right after joining or /hero: later on, a change of hero was meant.
		if (now > _until || _asks > 8 || now - _askedAt < AskAgain) return false;
		_wrong = true;
		if (now < _until - Settled + TakeOverAfter) { Ask(player); return false; }
		if (_helper is not { } helper) {
			_askedAt = now;
			var at = Nav.GetNearestPoint(me.Position, 500) ?? new(-1468, 5812, 523);
			_helper = Bots.Add(_want, player.TeamNum, at, BotDifficulty.Easy);
			Note($"the game won't give {_want}, so a bot gets it for you");
		}
		else if (helper.HeroID == _want && helper.Controller is { } bot) {
			int leaving = bot.Slot; // from here on its hero is yours
			_helper = null;
			Note($"taking over {_want}: {player.TakeOverHero(bot)}");
			Server.Kick(leaving);
		}
		return false;
	}

	/// <summary>A new map: whoever was helping is gone.</summary>
	public static void Forget() { _slot = -1; _helper = null; _wrong = false; }

	private static void DropHelper() {
		if (_helper is { IsValid: true, Controller: { IsBot: true } bot }) Server.Kick(bot.Slot);
		_helper = null;
	}

	/// <summary>For the tests: swaps you to Haze behind our back, the way it went wrong for real.</summary>
	public static void TestSwap(CCitadelPlayerController player) { Note("TEST swapped to Haze"); player.SelectHero(Heroes.Haze); }

	public static void Note(string text) {
		Console.WriteLine($"[Hero] {text}");
		if (LogFile == "") return;
		try { File.AppendAllText(LogFile, $"{DateTime.Now:HH:mm:ss.fff} {text}\n"); } catch (IOException) { }
	}
}
