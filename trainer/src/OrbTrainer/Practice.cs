using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>What was picked in the window. Every plugin in this dll looks here to see if it is its turn.</summary>
internal static class Practice {
	public static string Mode { get; private set; } = Environment.GetEnvironmentVariable("PRACTICE_MODE") ?? "";

	/// <summary>Drills for one skill at a time, on the open square. "warm" does them all in a row and ends with the timed run.</summary>
	public static bool Warm => Mode == "warm";
	public static bool Drill => Warm || Mode is "room" or "pop" or "aim" or "parry" or "combo" or "wave" or "save" or "dodge" or "farm" or "fight" or "escape" or "trick" or "tour" or "push" or "urn"
		or "stay" or "team" or "back" or "chase" or "hold" or "missing" or "items" or "boss" or "ride" or "looks";
	public static bool Duel => Mode == "duel";

	/// <summary>True for the movement school, and while the warm-up borrows its timed run.</summary>
	public static bool School => Mode == "move" || Borrowed;
	public static bool Borrowed { get; set; }

	public static bool Lane => Mode is "" or "lane" or "duel";

	/// <summary>
	/// True while the very first map is up. Our models can only be asked for before a map loads, so the server loads it a second time
	/// before anybody joins. Nothing else may start until then.
	/// </summary>
	public static bool FirstMap { get; set; } = Mode != "none";

	private static bool _going;

	/// <summary>
	/// Goes to another practice, or to the "room", without loading the map: a player's game can't follow a map load on this server.
	/// It tries to come back to 0.0.0.0:27015 and ends up on the home screen (seen 2026-12-24).
	/// </summary>
	public static void Go(string mode) {
		if (_going) return;
		string from = Mode;
		if (Drill) {
			Mode = mode;
			if (Drill) { Drills.Open(); return; }
			Mode = from; // it tidies up as what it was
		}
		int slot = Drill ? Drills.Leave() : School ? MovementSchool.Leave() : OrbTrainerPlugin.Leave();
		Console.WriteLine($"[Practice] from {from} to {mode}, slot {slot}");
		Mode = mode;
		Borrowed = false;
		_going = true;
		foreach (var bot in Players.GetAll().Where(p => p.IsBot && p.Slot != slot).ToArray()) Server.Kick(bot.Slot);
		HeroGuard.Forget();
		Set("citadel_trooper_spawn_enabled", "0"); // or a wave slips in before the next one starts
		RemoveSoldiers();
		// Pushing breaks these.
		Server.ExecuteCommand("citadel_respawn_boss_t1");
		Server.ExecuteCommand("citadel_respawn_boss_t2");
		Drills.Later(500, () => {
			_going = false;
			RemoveSoldiers();
			foreach (var tower in Entities.All.Where(e => e.DesignerName is Spots.Guardian or Spots.Walker && e.Health > 0)) tower.Health = tower.GetMaxHealth();
			foreach (var (name, value) in _before) ConVar.Find(name)?.SetString(value);
			if (Drill) Drills.Prepare(); else if (School) MovementSchool.Prepare(); else OrbTrainerPlugin.Prepare();
			if (slot < 0 || Players.FromSlot(slot) is not { } player) return;
			if (player.GetHeroPawn() is { } me) {
				me.ResetHero(); // no items or levels from the last practice
				me.ModifierProp?.SetModifierState(EModifierState.ZiplineDisabled, false); // the movement school switches them off
			}
			if (Drill) Drills.Enter(player); else if (School) MovementSchool.Enter(player); else OrbTrainerPlugin.Enter(player);
			if (mode is "room" or "move") Drills.Later(2000, () => { if (Mode == mode) RemoveSoldiers(); }); // a wave that was just on its way
			Drills.NextTrip();
		});
	}

	private static void RemoveSoldiers() { foreach (var e in Entities.All.Where(e => e.DesignerName == "npc_trooper").ToArray()) e.Remove(); }

	/// <summary>The hero you picked. Not asked for again if you are it already.</summary>
	public static void GiveHero(CCitadelPlayerController player) {
		if (player.GetHeroPawn() is { } me && me.HeroID == OrbTrainerPlugin.PickedHero) return;
		HeroGuard.Select(player, OrbTrainerPlugin.PickedHero);
	}

	private static readonly Dictionary<string, string> _before = new();
	/// <summary>Changes a game setting, and remembers how it was for the next practice.</summary>
	public static bool Set(string name, string value) {
		if (ConVar.Find(name) is not { } v) return false;
		_before.TryAdd(name, v.GetString());
		return v.SetString(value);
	}
}
