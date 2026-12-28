using System.Numerics;

namespace OrbTrainer;

/// <summary>A place on the map and the way to face there. All were tried out by bots, see tests\run-tests.ps1.</summary>
internal readonly record struct Place(Vector3 At, float Yaw);

internal sealed record Lesson(Move Move, string Title, string Keys, string Why, int Times, Place Place) {
	/// <summary>How far to the left of you the bot that shows it starts.</summary>
	public float Side { get; init; } = 70;
}

internal static class Lessons {
	private static readonly Place Field = new(new(4789, -3658, 396), 0), Wall = new(new(-1484, -1567, 275), 180), Ledge = new(new(3146, -1899, 403), 0),
		Edge = new(new(1464, -3738, 645), 90), TallWall = new(new(-5548, -3889, 399), 0), Box = new(new(3610, -6093, 542), 0);

	/// <summary>The lessons from here on are the pro moves.</summary>
	public const int Pro = 10;

	public static readonly Lesson[] All = [
		new(Move.Dash, "DASH", "Run and dash.", "Uses 1 stamina.", 3, Field),
		new(Move.Slide, "SLIDE", "Run fast, then hold slide.", "Free. Works best downhill.", 3, Field),
		new(Move.DashSlide, "DASH SLIDE", "Dash, then hold slide right after.", "Smaller target than a plain dash.", 3, Field),
		new(Move.SlideJump, "SLIDE JUMP", "Hold slide, then jump out of it.", "Leave the slide before it gets slow.", 3, Field),
		new(Move.DashJump, "DASH JUMP", "Dash, short wait, then jump.", "Press when your stamina bar turns blue. Uses 2 stamina.", 5, Field),
		new(Move.DoubleJump, "DOUBLE JUMP", "Jump, then jump again in the air.", "Uses 1 stamina.", 3, Field),
		new(Move.AirDash, "AIR DASH", "Jump, then dash in the air.", "Crosses gaps. Uses 1 stamina.", 3, Field),
		new(Move.WallJump, "WALL JUMP", "Jump at the wall. When you touch it, jump again.", "The first one is free, even with no stamina.", 3, Wall),
		new(Move.Climb, "CLIMB", "Run at the ledge and hold jump.", "Free. Gets you onto boxes and low roofs.", 3, Ledge) { Side = 35 },
		new(Move.Chain, "KEEP YOUR SPEED", "Dash, then jump. In the air, hold slide so you land in a slide. Then jump out of it.", "Yes, you should be sliding for a moment. This is how good players cross the map.", 3, Field),
		new(Move.SlideHops, "SLIDE HOPS", "Dash jump. Land holding slide, jump. Land holding slide, jump again.", "Two slide jumps in a row, free. Slide about half a second each time.", 3, Field),
		new(Move.InstantAirDash, "INSTANT AIR DASH", "Jump, then dash right away.", "Stays low and has no slow ending like a normal dash. Uses 1 stamina.", 3, Field),
		new(Move.DownDash, "DOWN DASH", "Jump, then tap slide twice fast in the air.", "Drops you to the ground at once. Uses half a stamina.", 3, Field),
		new(Move.LongDashJump, "LONG DASH JUMP", "Dash off the edge, then jump in the air.", "The dash jump still works just after you leave the edge. Goes much further.", 3, Edge) { Side = -70 },
		new(Move.AirTurn, "TURN IN THE AIR", "Dash jump. Let go of forward, hold left or right and turn the mouse the same way, slowly.", "Goes around corners without losing speed.", 3, Field),
		new(Move.TwoWallJumps, "TWO WALL JUMPS", "Wall jump, steer back to the wall, jump again before you land.", "The first is free. The second uses half a stamina.", 3, Wall),
		new(Move.FastClimb, "FAST CLIMB", "Jump at the wall. Jump again and keep holding it.", "A wall jump that ends in a climb. Free, and no double jump needed.", 3, TallWall),
		new(Move.ClimbSlide, "CLIMB SLIDE", "Climb the ledge, then hold slide as soon as you start climbing.", "You leave the top sliding instead of standing still.", 3, Box),
	];

	/// <summary>The timed loop, through the jungle between the middle and right lanes. It ends where it starts.</summary>
	public static readonly Vector3[] Loop = [
		new(3891, -5145, 387), new(5510, -3619, 387), new(5279, -2569, 269), new(1602, -2808, 397), new(2027, -3750, 411), new(2397, -5793, 537),
	];
}
