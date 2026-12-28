using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>Where the player's crosshair is. Their camera hangs beside the hero, and the game sends its place with every input. Bots have none: they aim from the eyes.</summary>
internal static class Crosshair {
	private static Vector3 _camera, _angles;
	private static float _at = -99;

	public static void Read(ProcessUsercmdsEvent args) {
		if (args.Usercmds.LastOrDefault() is not { VecCameraPosition: { } c, Base.Viewangles: { } a } || c.X == 0 && c.Y == 0 && c.Z == 0) return;
		_camera = new(c.X, c.Y, c.Z); _angles = new(a.X, a.Y, a.Z); _at = GlobalVars.CurTime;
	}

	/// <summary>Sure is false for a player whose camera we don't know: then the side of a miss can't be told.</summary>
	public static (Vector3 From, Vector3 Way, bool Sure) Of(CCitadelPlayerPawn me) {
		bool own = MathF.Abs(GlobalVars.CurTime - _at) < 0.2f && Vector3.Distance(_camera, me.Position) < 600;
		var angles = (own ? _angles : me.ViewAngles) * (MathF.PI / 180);
		return (own ? _camera : me.EyePosition, new(MathF.Cos(angles.X) * MathF.Cos(angles.Y), MathF.Cos(angles.X) * MathF.Sin(angles.Y), -MathF.Sin(angles.X)), own || me.Controller is { IsBot: true });
	}
}

/// <summary>What went wrong with an orb you could have hit.</summary>
internal enum Miss { NoShot, Elsewhere, Early, Reloading, Left, Right, High, Low, Wide, Late }

/// <summary>Watches your shots while orbs are up, and says why one got away.</summary>
internal sealed class OrbCoach {
	/// <summary>A shot that passes this close was on target. Further than Aimed, it was not meant for this orb.</summary>
	private const float OnIt = 30, Aimed = 220;
	private static readonly SchemaAccessor<bool> InReload = new("CCitadel_Ability_PrimaryWeapon"u8, "m_bInReload"u8);

	private sealed class Track { public Vector3 At; public float Opens, Best = float.MaxValue, Side, Up; public bool Sure; public int Early, Shots, Ticks, Reload; }
	private readonly Dictionary<int, Track> _up = new();
	private readonly Dictionary<Miss, int> _misses = new();

	public void Restart() { _up.Clear(); _misses.Clear(); }
	public void Drop(int id) => _up.Remove(id);

	/// <summary>Every tick, before the orbs that ended are handled.</summary>
	public void Watch(CCitadelPlayerPawn me, IEnumerable<(int Id, Vector3 At, float Opens, int Team)> orbs) {
		bool? reload = null;
		foreach (var o in orbs) {
			if (!_up.TryGetValue(o.Id, out var t) || t.Opens != o.Opens) _up[o.Id] = t = new() { Opens = o.Opens };
			t.At = o.At;
			if (GlobalVars.CurTime < o.Opens) continue;
			t.Ticks++;
			if (reload ??= me.GetAbilityBySlot(EAbilitySlot.WeaponPrimary) is { } gun && InReload.Get(gun.Handle)) t.Reload++;
		}
	}

	/// <summary>You fired. How far past each orb did it go?</summary>
	public void Shot(CCitadelPlayerPawn me) {
		if (_up.Count == 0) return;
		var (from, way, sure) = Crosshair.Of(me);
		var right = Vector3.Normalize(Vector3.Cross(way, Vector3.UnitZ));
		foreach (var t in _up.Values) {
			float far = Vector3.Dot(t.At - from, way);
			var off = from + way * Math.Max(far, 0) - t.At;
			float miss = off.Length();
			if (GlobalVars.CurTime < t.Opens) { if (miss < Aimed) t.Early++; continue; }
			t.Shots++;
			if (miss < t.Best) { t.Best = miss; t.Sure = sure; t.Side = Vector3.Dot(off, right); t.Up = off.Z; }
		}
	}

	/// <summary>You hit it. For the tests: how far from the middle the crosshair was.</summary>
	public float Hit(int id) => _up.Remove(id, out var t) ? t.Best : -1;

	/// <summary>It got away. Counted, and in words.</summary>
	public string Missed(int id) {
		var why = _up.Remove(id, out var t) ? Judge(t) : Miss.NoShot;
		_misses[why] = _misses.GetValueOrDefault(why) + 1;
		if (Drills.Testing) Drills.Log($"TEST miss {why} best {(t is { Shots: > 0 } ? t.Best : -1):F0} early {t?.Early} shots {t?.Shots}");
		Word = Short(why);
		if (Drills.Testing) Drills.Log($"TEST coach says {Word}");
		return Say(why);
	}

	private static Miss Judge(Track t) {
		if (t.Shots > 0 && t.Best < OnIt) return Miss.Late;
		if (t.Shots > 0 && t.Best < Aimed) return !t.Sure ? Miss.Wide : MathF.Abs(t.Side) > MathF.Abs(t.Up) ? t.Side < 0 ? Miss.Left : Miss.Right : t.Up > 0 ? Miss.High : Miss.Low;
		if (t.Early > 0) return Miss.Early;
		if (t.Reload * 2 > t.Ticks) return Miss.Reloading;
		return t.Shots > 0 ? Miss.Elsewhere : Miss.NoShot;
	}

	/// <summary>The last miss in a word or three, for under the crosshair.</summary>
	public string Word { get; private set; } = "TOO LATE";
	private static string Short(Miss why) => why switch {
		Miss.NoShot => "NO SHOT", Miss.Elsewhere => "AIMED ELSEWHERE", Miss.Early => "TOO EARLY", Miss.Reloading => "RELOADING", Miss.Left => "TOO FAR LEFT", Miss.Right => "TOO FAR RIGHT",
		Miss.High => "TOO HIGH", Miss.Low => "TOO LOW", Miss.Wide => "JUST PAST IT", _ => "TOO LATE" };

	/// <summary>What to do about most of your misses.</summary>
	public string Tip => _misses.Values.Sum() < 3 ? "" : _misses.MaxBy(m => m.Value).Key switch {
		Miss.NoShot => "Shoot at every orb, also when you are not sure.", Miss.Elsewhere => "Look for the next orb sooner.", Miss.Early => "Wait until the orb lights up, then shoot.",
		Miss.Reloading => "Reload when no orb is up.", Miss.Left => "You shoot too far left. Aim a bit more to the right.", Miss.Right => "You shoot too far right. Aim a bit more to the left.",
		Miss.High => "You shoot over them. Aim a bit lower.", Miss.Low => "You shoot under them. Aim a bit higher.", Miss.Wide => "Aim at the middle of the orb before you shoot.", _ => "Your aim is good. Shoot a little sooner." };

	private static string Say(Miss why) => why switch {
		Miss.NoShot => "You didn't shoot at it.", Miss.Elsewhere => "You were aiming at something else.", Miss.Early => "You shot too early. Wait until it lights up.", Miss.Reloading => "You were reloading.",
		Miss.Left => "You shot to the left of it.", Miss.Right => "You shot to the right of it.", Miss.High => "You shot over it.", Miss.Low => "You shot under it.", Miss.Wide => "Your shot went past it.", _ => "Your aim was right, just too late." };

	/// <summary>The most common one, once there are a few.</summary>
	public string Mostly => _misses.Values.Sum() < 3 ? "" : _misses.MaxBy(m => m.Value).Key switch {
		Miss.NoShot => "not shooting", Miss.Elsewhere => "aiming at something else", Miss.Early => "shooting too early", Miss.Reloading => "reloading",
		Miss.Left => "shooting left of it", Miss.Right => "shooting right of it", Miss.High => "shooting over it", Miss.Low => "shooting under it", Miss.Wide => "shooting past it", _ => "just too late" };
}
