using System.Drawing;
using System.Numerics;
using DeadworksManaged.Api;
using DeadworksManaged.Game;

namespace OrbTrainer;

/// <summary>Things on the real map. Your team starts at the bottom, so left and right are as you see them looking at the enemy.</summary>
internal static class Spots {
	public static IEnumerable<CBaseEntity> Standing(string kind, int team) => Entities.All.Where(e => e.DesignerName == kind && e.TeamNum == team && e.Health > 0);
	public const string Guardian = "npc_trooper_boss", Walker = "npc_boss_tier2";

	public static Vector3 Ground(Vector3 at) => Nav.GetNearestPoint(at, 600) ?? at;

	public static float Yaw(Vector3 from, Vector3 to) => MathF.Atan2(to.Y - from.Y, to.X - from.X) * 180 / MathF.PI;

	/// <summary>The point so far along a path.</summary>
	public static Vector3 Along(NavPath path, float far) {
		for (int i = 1; i < path.Waypoints.Count; i++) {
			Vector3 a = path.Waypoints[i - 1].Position, b = path.Waypoints[i].Position;
			float leg = Vector3.Distance(a, b);
			if (leg >= far && leg > 0) return Vector3.Lerp(a, b, far / leg);
			far -= leg;
		}
		return path.End;
	}

	public static void Set(string name, string value) { if (!Practice.Set(name, value)) Drills.Log($"WARNING: could not set {name}"); }
}

/// <summary>Walks somewhere along the nav mesh. A bot that hangs on a step for two seconds is helped past it, further each time.</summary>
internal sealed class Walker {
	private NavPathFollower? _way;
	private float _wayAt, _movedAt, _hop = 220;
	private Vector3 _was;

	public void Forget() { _way = null; _wayAt = 0; _movedAt = GlobalVars.CurTime; }

	public Vector3? Next(CCitadelPlayerPawn who, Vector3 goal, out bool jump) {
		float now = GlobalVars.CurTime; var at = who.Position;
		if (now > _wayAt) {
			_wayAt = now + 0.5f;
			_way = Nav.FindPath(at, goal, allowPartial: true) is { } path ? new(path) : null;
		}
		if (Vector3.Distance(at, goal) < 150) _movedAt = now;
		else if (Vector3.Distance(at, _was) > 160) { _was = at; _movedAt = now; _hop = 220; }
		if (now - _movedAt > 2 && _way is { } way) { who.Teleport(position: Spots.Ground(Spots.Along(way.Path, _hop)) + new Vector3(0, 0, 10), velocity: Vector3.Zero); _hop = Math.Min(_hop + 250, 1200); Forget(); }
		jump = _way?.ShouldJump(at) == true;
		return _way?.Update(at);
	}
}

/// <summary>
/// Floating words that stand upright, face you and are centred. Text lies flat on the ground by itself, and the game's own
/// "reorient" only spins it while it lies there.
/// </summary>
internal static class Sign {
	public static CPointWorldText? Put(string words, Vector3 at, float size, Color colour, Vector3 reader, float? scale = null) {
		if (CPointWorldText.Create(words, at, size, scale, r: colour.R, g: colour.G, b: colour.B) is not { } sign) return null;
		sign.JustifyHorizontal = (HorizontalJustify)1; // the middle of the words is over the spot
		Face(sign, at, reader);
		return sign;
	}

	/// <summary>Stands it up (roll 90), then turns it so the reader sees it from the front, left to right.</summary>
	public static void Face(CPointWorldText sign, Vector3 at, Vector3 reader) => sign.Teleport(at, new Vector3(0, Spots.Yaw(reader, at) - 90, 90));

	/// <summary>For the tests: 1 is upright, 1 is the front towards the reader, 1 is reading left to right.</summary>
	public static (float Up, float Front, float Reads) Check(CPointWorldText sign, Vector3 reader) {
		var a = sign.Rotation * (MathF.PI / 180); // pitch, yaw, roll
		float sp = MathF.Sin(a.X), cp = MathF.Cos(a.X), sy = MathF.Sin(a.Y), cy = MathF.Cos(a.Y), sr = MathF.Sin(a.Z), cr = MathF.Cos(a.Z);
		Vector3 along = new(cp * cy, cp * sy, -sp), up = new(sr * sp * cy - cr * sy, sr * sp * sy + cr * cy, sr * cp), front = Vector3.Cross(along, up);
		var look = sign.Position - reader; look.Z = 0; look = Vector3.Normalize(look);
		return (up.Z, -Vector3.Dot(front, look), Vector3.Dot(along, new Vector3(look.Y, -look.X, 0)));
	}
}

/// <summary>
/// The Doorman's double door with its glowing portal, standing open: his red one with the orange glow, or his blue one. You can walk
/// right through. A picture hangs in it: a small menu page from assets\client, which start.ps1 puts in the player's own game.
/// </summary>
internal sealed class Portal {
	private const string Door = "models/heroes_wip/doorman/doorman_door.vmdl";
	public const float Height = 186;

	private readonly List<CBaseEntity> _parts = new();
	private DeadworksManaged.Game.Schema.CPointClientUIWorldPanel? _picture;
	public int Parts => _parts.Count(p => p.IsValid);
	public bool Picture => _picture?.Entity is { IsValid: true };
	public bool Blue { get; private set; }

	/// <summary>The map doesn't have this model, so the player's game must be told to load it.</summary>
	public static void Load() => Precache.AddResource(Door);

	/// <summary>Facing the reader. False if the door could not be made.</summary>
	public bool Put(Vector3 at, Vector3 reader, bool blue, string? picture) {
		float yaw = Spots.Yaw(at, reader);
		if (!Add(new() { model = Door, origin = at, angles = new Vector3(0, yaw, 0), solid = 0, StartingAnim = "door_open", HoldAnimation = true, skin = blue ? "door_end" : "default" })) return false;
		Blue = blue;
		if (picture == null) return true;
		if (Drills.Testing) Drills.Log($"TEST picture {picture}");
		var front = Vector3.Normalize(new Vector3(reader.X - at.X, reader.Y - at.Y, 0));
		bool hero = picture.StartsWith("hero_"); // a portrait is tall, the others are square
		// Stands up and turns like the signs do. The game's own maps use the same settings.
		_picture = Spawn.point_clientui_world_panel(new() {
			dialog_layout_name = $"file://{{resources}}/layout/orbtrainer/{picture}.xml", origin = at + front * 14 + new Vector3(0, 0, 88), angles = new Vector3(0, Spots.Yaw(reader, at) - 90, 90),
			width = hero ? 90 : 108, height = hero ? 150 : 108, panel_dpi = 4, window_ui_scale = 1, horizontal_align = 1, vertical_align = 1, orientation = 0, lit = false, ignore_input = true, enabled = true, render_backface = true });
		if (_picture == null) Drills.Log($"WARNING: could not hang picture {picture}");
		else if (_picture.Entity is { } p) _parts.Add(p);
		return true;
	}

	private bool Add(DeadworksManaged.Game.Keys.CDynamicProp keys) {
		var made = Spawn.prop_dynamic(keys);
		if (made == null || Entities.All.FirstOrDefault(e => e.Handle == made.Handle) is not { } part) { Drills.Log($"WARNING: could not make {keys.model}"); return false; }
		if (part.Collision is { } c) { c.SetSolid(SolidType.None); c.DisableCollision(); } // you run through it
		_parts.Add(part);
		return true;
	}

	public string Size => string.Join(" ", _parts.Select(p => p.Collision is { } c ? $"{c.Maxs - c.Mins:F0} solid {c.SolidType}" : "none"));
	public void Remove() { foreach (var p in _parts) if (p.IsValid) p.Remove(); _parts.Clear(); }
}

/// <summary>A tall green light that shows where to go.</summary>
internal sealed class Beacon {
	private CBeam? _light;
	public void Show(Vector3 at) { Hide(); _light = CBeam.Create(at, at + new Vector3(0, 0, 1500), 30, Color.FromArgb(92, 242, 176)); }
	public void Hide() { if (_light is { IsValid: true } l) l.Remove(); _light = null; }
}
