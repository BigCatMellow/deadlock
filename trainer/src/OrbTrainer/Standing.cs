using System.Globalization;
using System.Numerics;
using DeadworksManaged.Api;
using DeadworksManaged.Api.UI;

namespace OrbTrainer;

/// <summary>Why an orb was not yours. Slow and Behind: you had a clear shot. The others are about where you stood.</summary>
internal enum Why { Slow, Behind, Wall, Soldier, Far }

/// <summary>
/// Knows whether you stand well in a fight: could you have hit each orb from where you were, and does your place let you see
/// the soldiers that are about to drop. Measured from the hero's eyes; the camera sits a little beside them.
/// </summary>
internal sealed class Standing {
	/// <summary>Beyond this (about 33 m) an orb is hard to hit in time.</summary>
	public const float Far = 1300;
	/// <summary>The Guardian shoots at heroes inside this.</summary>
	public const float Reach = 1000;
	private const float Enough = 0.35f, Every = 0.3f; // seconds of clear view that count as a fair chance; how often the light looks
	private const int Recent = 30, Warm = 30;

	private sealed class Seen { public int All, Clear, Front, Wall, Soldier, Far; public float First = -1, ClearTime, Last; }
	private readonly Dictionary<int, Seen> _seen = new();
	private readonly Queue<bool> _recent = new();
	private int _clear, _all;

	public int Clear => _clear;
	public int All => _all;
	/// <summary>Of the last orbs, the part you had a clear shot at.</summary>
	private float Lately => _recent.Count == 0 ? 0 : _recent.Count(b => b) / (float)_recent.Count;
	public void Restart() { _seen.Clear(); _clear = _all = 0; } // not _recent: the light stays as faint as you earned

	// ─── what is in the way ────────────────────────────────────────────────

	/// <summary>Only the map itself: walls, stairs, the ground.</summary>
	public static bool Walled(Vector3 from, Vector3 to) {
		var hit = CGameTrace.Create();
		Trace.SimpleTrace(from, to, RayType_t.Line, RnQueryObjectSet.Static, InteractionLayer.Solid, InteractionLayer.None, InteractionLayer.None, CollisionGroup.Always, ref hit);
		return hit.DidHit && hit.Fraction < 0.97f;
	}

	/// <summary>A soldier is about 40 wide and 80 high.</summary>
	private static bool Crowded(Vector3 from, Vector3 to, IEnumerable<Vector3> soldiers) {
		Vector2 a = new(from.X, from.Y), way = new Vector2(to.X, to.Y) - a;
		float len = way.LengthSquared();
		if (len < 1) return false;
		foreach (var s in soldiers) {
			float t = Vector2.Dot(new Vector2(s.X, s.Y) - a, way) / len;
			if (t is < 0.02f or > 0.98f || Vector2.Distance(a + way * t, new(s.X, s.Y)) > 20) continue;
			float z = from.Z + (to.Z - from.Z) * t;
			if (z > s.Z && z < s.Z + 80) return true;
		}
		return false;
	}

	private static Why? Block(Vector3 eye, Vector3 to, IEnumerable<Vector3> soldiers) =>
		Vector3.Distance(eye, to) > Far ? Why.Far : Walled(eye, to) ? Why.Wall : Crowded(eye, to, soldiers) ? Why.Soldier : null;

	// ─── the orbs ──────────────────────────────────────────────────────────

	/// <summary>Every tick: can you hit the orbs that are up right now?</summary>
	public void Watch(CCitadelPlayerPawn me, IEnumerable<(int Id, Vector3 At, float Opens, int Team)> orbs, Func<IEnumerable<CBaseEntity>> soldiers) {
		float now = GlobalVars.CurTime;
		Vector3[]? crowd = null;
		foreach (var orb in orbs) {
			if (now < orb.Opens) continue;
			if (!_seen.TryGetValue(orb.Id, out var s)) _seen[orb.Id] = s = new() { Last = now };
			crowd ??= soldiers().Select(e => e.Position).ToArray();
			var eye = me.EyePosition;
			s.All++;
			switch (Block(eye, orb.At, crowd)) {
				case Why.Far: s.Far++; break;
				case Why.Wall: s.Wall++; break;
				case Why.Soldier: s.Soldier++; break;
				default:
					s.Clear++; s.ClearTime += now - s.Last;
					float turn = Spots.Yaw(eye, orb.At) - me.EyeAngles.Y;
					if (MathF.Abs(((turn + 180) % 360 + 360) % 360 - 180) < 60) s.Front++;
					break;
			}
			s.Last = now;
		}
	}

	/// <summary>An orb ended. Says what kept you from it, and counts whether your place was good.</summary>
	public Why Ended(int id, bool mine) {
		_seen.Remove(id, out var s);
		var why = Why.Slow;
		if (!mine && s is { All: > 0 } && s.ClearTime < Enough && s.Clear < 0.7f * s.All)
			why = s.Far >= s.Wall && s.Far >= s.Soldier ? Why.Far : s.Wall >= s.Soldier ? Why.Wall : Why.Soldier;
		else if (!mine && s is { Clear: > 0, Front: 0 }) why = Why.Behind;
		bool clear = why is Why.Slow or Why.Behind;
		_all++; if (clear) _clear++;
		_recent.Enqueue(clear); if (_recent.Count > Recent) _recent.Dequeue();
		return why;
	}
	/// <summary>Not an orb that counts.</summary>
	public void Skip(int id) => _seen.Remove(id);

	public static string Short(Why why) => why switch {
		Why.Far => "TOO FAR AWAY", Why.Wall => "WALL IN THE WAY", Why.Soldier => "SOLDIERS IN WAY", Why.Behind => "BEHIND YOU", _ => "TOO SLOW" };
	public static string Say(Why why) => why switch {
		Why.Far => "Too far away.", Why.Wall => "Blocked by a wall.", Why.Soldier => "Blocked by soldiers.", Why.Behind => "It was behind you.", _ => "You could see it, just too slow." };

	// ─── the light ─────────────────────────────────────────────────────────

	private const string Red = "#FF6B5C";
	private float _lookAt;
	private (string Words, string Colour) _shown, _next;
	private string _faint = "";
	/// <summary>How your place is right now, for a card. "" when you don't need to be told any more.</summary>
	public (string Words, bool Good, bool Danger) Spot => _faint is "" or "0" or "0.0" ? ("", true, false) : (_shown.Words, _shown.Colour == BeatBar.Green, _shown.Colour == Red);
	public string Light => $"{_shown.Words} {_faint}";

	/// <summary>How bright: full until you are used to it, gone when nine in ten orbs were clear. Danger always shows.</summary>
	private string Bright(string colour) => colour == Red || _recent.Count < Warm ? "1" : Math.Clamp((0.9f - Lately) / 0.3f, 0, 1).ToString("F1", CultureInfo.InvariantCulture);

	public void Shine(CCitadelPlayerPawn me, Vector3 guardian, Vector3 fight, IReadOnlyList<CBaseEntity> mine, IReadOnlyList<CBaseEntity> theirs) {
		if (GlobalVars.CurTime < _lookAt) return;
		_lookAt = GlobalVars.CurTime + Every;
		var now = Judge(me, guardian, fight, mine, theirs);
		bool sure = now == _next || now.Colour == Red; // the same twice, so it doesn't flicker
		_next = now;
		if (!sure) return;
		string faint = Bright(now.Colour);
		_shown = now; _faint = faint;
	}

	private static (string Words, string Colour) Judge(CCitadelPlayerPawn me, Vector3 guardian, Vector3 fight, IReadOnlyList<CBaseEntity> mine, IReadOnlyList<CBaseEntity> theirs) {
		if (Vector3.Distance(me.Position, guardian) < Reach) return ("DANGER: TOO CLOSE TO THE GUARDIAN", Red);
		if (me.Health < 0.35f * me.GetMaxHealth()) return ("DANGER: LOW HEALTH", Red);
		var eye = me.EyePosition;
		var all = mine.Concat(theirs).Select(e => e.Position).ToArray();
		// The nearly dead ones matter. If there are none, all that are fighting. Orbs come up over the head.
		Why? Lost(IReadOnlyList<CBaseEntity> side) {
			var here = side.Where(e => Vector3.Distance(e.Position, fight) < 1100).ToArray();
			var weak = here.Where(e => e.Health < 0.5f * e.MaxHealth).ToArray();
			if (weak.Length == 0) weak = here;
			var blocks = weak.Select(e => Block(eye, e.Position + new Vector3(0, 0, 85), all.Where(p => p != e.Position))).ToArray();
			return blocks.Count(b => b == null) * 2 >= blocks.Length ? null : blocks.Where(b => b != null).GroupBy(b => b).MaxBy(g => g.Count())!.Key;
		}
		if (all.Length == 0) return ("SOLDIERS ARE COMING", BeatBar.Cream);
		Why? a = Lost(theirs), b = Lost(mine);
		if (a == null && b == null) return ("GOOD SPOT", BeatBar.Green);
		if (a == Why.Far || b == Why.Far) return ("TOO FAR AWAY", BeatBar.Orange);
		return (a != null && b != null ? "YOU CAN'T SEE THE FIGHT" : a != null ? "YOU CAN'T SEE THEIR SOLDIERS" : "YOU CAN'T SEE YOUR SOLDIERS", BeatBar.Orange);
	}
}
