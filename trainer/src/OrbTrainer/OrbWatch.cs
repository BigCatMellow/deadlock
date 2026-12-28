using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>How an orb ended. A popped orb still pays the team it belongs to, exactly as if they had shot it.</summary>
internal enum OrbEnd { Secured, Denied, Popped }

/// <param name="Team">The team the orb pays, unless it is denied.</param>
/// <param name="By">Entity index of the hero who shot it, or -1 if it popped.</param>
/// <param name="Speed">Seconds between the orb becoming hittable and the winning hit.</param>
internal readonly record struct OrbResult(int Entity, int Team, OrbEnd End, int By, Vector3 At, float Speed);

/// <summary>
/// Follows every orb from launch to end. The game keeps a pool of orb entities and launches them again and again: an orb
/// is live while m_lifeState is 0. The claim signal names the hero but not the orb, so the two are matched by team.
/// </summary>
internal sealed class OrbWatch {
	private static readonly SchemaAccessor<float> Opens = new("CItemXP"u8, "m_flAttackableTime"u8);
	private static readonly SchemaAccessor<float> Closes = new("CItemXP"u8, "m_flEndAttackableTime"u8);

	// The server waits this long after a hit before it hands the orb over (measured with orb_timing_debug).
	private const float SecureWait = 0.17f, DenyWait = 0.23f;

	private sealed class Orb(CBaseEntity entity) { public readonly CBaseEntity Entity = entity; public bool Live; }
	private record struct Claim(int Hero, int Team, bool Deny, float Time);

	private readonly Dictionary<int, Orb> _orbs = new();
	private readonly List<Claim> _claims = new();

	/// <summary>Nobody looked for a while: forget what ended in between, not the orbs themselves.</summary>
	public void CatchUp() { _claims.Clear(); Tick(); }
	public void Clear() { _orbs.Clear(); _claims.Clear(); }
	public void Spawned(CBaseEntity e) { if (e.DesignerName == "item_xp") _orbs[e.EntityIndex] = new Orb(e); }
	public void Deleted(CBaseEntity e) => _orbs.Remove(e.EntityIndex);
	public void Claimed(CBaseEntity hero, bool deny) => _claims.Add(new Claim(hero.EntityIndex, hero.TeamNum, deny, GlobalVars.CurTime));

	/// <summary>The orbs in the air right now: which one, where, when it can be shot, and which team it pays.</summary>
	public IEnumerable<(int Id, Vector3 At, float Opens, int Team)> InTheAir() =>
		_orbs.Values.Where(o => o.Live).Select(o => (o.Entity.EntityIndex, o.Entity.Position, Opens.Get(o.Entity.Handle), PaysTeam(o.Entity)));

	/// <summary>An orb carries the team of the trooper it came from. It pays the other side.</summary>
	private static int PaysTeam(CBaseEntity orb) => orb.TeamNum == 2 ? 3 : 2;

	/// <summary>Call once per tick. Returns the orbs that ended in it.</summary>
	public List<OrbResult> Tick() {
		var ended = new List<CBaseEntity>();
		foreach (var orb in _orbs.Values) {
			bool live = orb.Entity.LifeState == LifeState.Alive && Opens.Get(orb.Entity.Handle) > 0;
			if (orb.Live && !live) ended.Add(orb.Entity);
			orb.Live = live;
		}
		var results = new List<OrbResult>();
		// An orb that pops does so at the end of its time, so when several end together the claims go to the others first.
		foreach (var e in ended.OrderByDescending(e => Closes.Get(e.Handle))) {
			int team = PaysTeam(e);
			int i = _claims.FindIndex(c => (c.Team != team) == c.Deny);
			if (i < 0) { results.Add(new(e.EntityIndex, team, OrbEnd.Popped, -1, e.Position, 0)); continue; }
			var claim = _claims[i];
			_claims.RemoveAt(i);
			float speed = Math.Max(0, claim.Time - Opens.Get(e.Handle) - (claim.Deny ? DenyWait : SecureWait));
			results.Add(new(e.EntityIndex, team, claim.Deny ? OrbEnd.Denied : OrbEnd.Secured, claim.Hero, e.Position, speed));
		}
		// Anything left over is a melee kill: the game claims those souls at once, without launching an orb.
		_claims.Clear();
		return results;
	}
}
