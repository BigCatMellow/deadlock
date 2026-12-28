using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>
/// One simple starter combo per hero. Steps: 1 to 4 are abilities, g is "shoot them", m is "melee them".
/// Made from what the abilities do, not copied from a guide. The tests check that every step can be done.
/// </summary>
internal sealed record Combo(string Steps, string[] Names) {
	private static Combo C(string steps, params string[] names) => new(steps, names);

	public static Combo For(Heroes hero) => All.GetValueOrDefault(hero) ?? C("gm", "", "", "", "");

	public string Step(int i) => Steps[i] switch { 'g' => "SHOOT", 'm' => "MELEE", var n => Names[n - '1'].ToUpperInvariant() };
	public string How(int i) => Steps[i] switch { 'g' => "Shoot the dummy.", 'm' => "Use your melee on the dummy.", var n => $"Use {Names[n - '1']}. It is ability {n}." };

	public static readonly Dictionary<Heroes, Combo> All = new() {
		[Heroes.Inferno] = C("241g", "Napalm", "Flame Dash", "Afterburn", "Concussive Combustion"),
		[Heroes.Gigawatt] = C("213g", "Lightning Ball", "Static Charge", "Power Surge", "Storm Cloud"),
		[Heroes.Hornet] = C("13g4", "Stake", "Flight", "Crow Familiar", "Assassinate"),
		[Heroes.Ghost] = C("312", "Essence Bomb", "Life Drain", "Malice", "Soul Exchange"),
		[Heroes.Atlas] = C("21mg", "Siphon Life", "Shoulder Charge", "Infernal Resilience", "Seismic Impact"),
		[Heroes.Wraith] = C("43g1", "Card Trick", "Project Mind", "Full Auto", "Telekinesis"),
		[Heroes.Forge] = C("134", "Mini Turret", "Medicinal Specter", "Spectral Wall", "Heavy Barrage"),
		[Heroes.Chrono] = C("31g", "Pulse Grenade", "Time Wall", "Kinetic Carbine", "Paradoxical Swap"),
		[Heroes.Dynamo] = C("1gm", "Kinetic Pulse", "Quantum Entanglement", "Rejuvenating Aurora", "Singularity"),
		[Heroes.Kelvin] = C("13g", "Frost Grenade", "Ice Path", "Arctic Beam", "Frozen Shelter"),
		[Heroes.Haze] = C("214", "Sleep Dagger", "Smoke Bomb", "Fixation", "Bullet Dance"),
		[Heroes.Astro] = C("41g", "Powder Keg", "Bounce Pad", "Crackshot", "Spirit Lasso"),
		[Heroes.Bebop] = C("321g", "Exploding Uppercut", "Sticky Bomb", "Grapple Arm", "Hyper Beam"),
		[Heroes.Nano] = C("12g4", "Gloom Bombs", "Leaping Slash", "Ava", "Return to Shadows"),
		[Heroes.Orion] = C("312g", "Charged Shot", "Rain of Arrows", "Spirit Snare", "Guided Owl"),
		[Heroes.Krill] = C("2134", "Scorn", "Burrow", "Sand Blast", "Combo"),
		[Heroes.Shiv] = C("12g4", "Serrated Knives", "Slice and Dice", "Bloodletting", "Killing Blow"),
		[Heroes.Tengu] = C("13g", "Entangling Thorns", "Kudzu Connection", "Stone Form", "Air Drop"),
		[Heroes.Warden] = C("13g4", "Alchemical Flask", "Willpower", "Binding Word", "Last Stand"),
		[Heroes.Yamato] = C("231", "Power Slash", "Flying Slash", "Crimson Slash", "Shadow Transformation"),
		[Heroes.Lash] = C("213g", "Ground Strike", "Grapple", "Flog", "Death Slam"),
		[Heroes.Viscous] = C("31mg", "Splatter", "The Cube", "Puddle Punch", "Goo Ball"),
		[Heroes.Synth] = C("143", "Barrage", "Flying Cloak", "Enchanter's Satchel", "Affliction"),
		[Heroes.Mirage] = C("21g", "Fire Scarabs", "Dust Devil", "Djinn's Mark", "Traveler"),
		[Heroes.Viper] = C("41g2", "Screwjab Dagger", "Lethal Venom", "Slither", "Petrifying Bola"),
		[Heroes.Magician] = C("31g", "Vexing Bolt", "Spectral Assistant", "Rabbit Hex", "Audience Participation"),
		[Heroes.VampireBat] = C("1g4", "Rake", "Sanguine Retreat", "Love Bites", "Nox Nostra"),
		[Heroes.Drifter] = C("21g", "Rend", "Stalker's Mark", "Bloodscent", "Eternal Night"),
		[Heroes.Priest] = C("312g", "Consecrating Grenade", "Gutshot", "Hex-Lined Snap Trap", "Ira Domini"),
		[Heroes.Frank] = C("231g", "Pain Battery", "Jumpstart", "Aura of Suffering", "Shocking Reanimation"),
		[Heroes.Bookworm] = C("31g", "Bookwyrm", "Plot Armor", "Captivating Read", "Rallying Charge"),
		[Heroes.Doorman] = C("31g", "Call Bell", "Doorway", "Luggage Cart", "Hotel Guest"),
		[Heroes.PunkGoat] = C("21mg", "Bashdown", "Rising Ram", "Blasted", "Chain Gang"),
		[Heroes.Necro] = C("21g", "Jar of Dead", "Grasping Hands", "Essence Theft", "Borrowed Decree"),
		[Heroes.Fencer] = C("3g4", "Disengaging Sigil", "Riposte", "Flawless Advance", "Itani Lo Sahn"),
		[Heroes.Deadpack] = C("31g", "Strix Salvo", "Chimera Mk1", "Jettison Fuel", "Close The Deal"),
		[Heroes.Familiar] = C("1g4", "Pillow Toss", "Tag Along", "Lil Helpers", "Naptime"),
		[Heroes.Werewolf] = C("321g", "Slam Fire", "Boot Kick", "Entangling Bola", "Lycan Curse"),
		[Heroes.Unicorn] = C("13g4", "Light Eater", "Dazzling Trick", "Radiant Daggers", "Shining Wonder"),
		[Heroes.RatKing] = C("21g", "Scrap Grenade", "Rat Swarm", "Royal Pestments", "Rule, Ratannia!"),
		[Heroes.Chessmaster] = C("314g", "Setup Bishop", "Kingside Knight", "Rook Battery", "Develop Queen"),
		[Heroes.Artist] = C("23g", "Living Ink", "Flow State", "Still Life", "Abstract Landscape"),
		[Heroes.Nurse] = C("13g", "Leech Therapy", "Wretched Vapors", "Healing Needles", "Lurking Terrors"),
		[Heroes.Baba] = C("41g", "Threadsap", "Granny Long Legs", "Baba's Brew", "Feed The Birds"),
	};
}
