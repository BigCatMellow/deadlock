namespace OrbTrainer;

/// <summary>
/// Your numbers. A deny makes the game send two signals in the same tick: "denied" (naming the denier) and then
/// "orb claimed" by that same player. The second one must not also count as an orb of your own.
/// </summary>
public sealed class Tally {
	private int _denyTick = -1;
	private int _claimsToSkip;

	public int Orbs { get; private set; }
	public int Denies { get; private set; }
	public int Denied { get; private set; }

	/// <summary>Your team's orbs near you that nobody shot. They still paid you.</summary>
	public int Popped { get; private set; }
	public int MateShot { get; private set; }
	/// <summary>Enemy orbs near you that nobody denied: the enemy shot them, or they popped and paid the enemy.</summary>
	public int Missed => MissedShot + MissedPopped;
	public int MissedShot { get; private set; }
	public int MissedPopped { get; private set; }

	/// <summary>Of the enemy orbs you had a chance at, how many you denied.</summary>
	public int? DenyPercent => Denies + Missed == 0 ? null : (int)Math.Round(100.0 * Denies / (Denies + Missed));

	/// <summary>In the 1v1: fights won and lost.</summary>
	public int Kills { get; private set; }
	public int Deaths { get; private set; }
	public void EnemyDied() => Kills++;
	public void YouDied() => Deaths++;

	private float _speedSum;
	private int _speedCount;
	/// <summary>Average seconds from an orb becoming hittable to your winning hit.</summary>
	public float? Speed => _speedCount == 0 ? null : _speedSum / _speedCount;

	public void YourHit(float seconds) { _speedSum += seconds; _speedCount++; }
	public void MateSecured() => MateShot++;
	public void YoursPopped() => Popped++;
	public void EnemyGotAway(bool popped) { if (popped) MissedPopped++; else MissedShot++; }

	public void YouDenied(int tick) {
		if (tick != _denyTick) { _denyTick = tick; _claimsToSkip = 0; }
		_claimsToSkip++;
		Denies++;
	}

	public void YouWereDenied() => Denied++;

	public void YouClaimed(int tick) {
		if (tick == _denyTick && _claimsToSkip > 0) { _claimsToSkip--; return; }
		Orbs++;
	}

	public void Reset() { Kills = Deaths = Orbs = Denies = Denied = Popped = MateShot = MissedShot = MissedPopped = _speedCount = 0; _speedSum = 0; _denyTick = -1; _claimsToSkip = 0; }
}
