using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>
/// An enemy that runs after you and shoots. It keeps a certain distance, whatever your hero's speed: slow down and it closes in.
/// Its bullets are real, so walls and corners stop them.
/// </summary>
internal sealed class Chaser(OrbDoors.Skill skill) {
	public OrbDoors.Skill Skill = skill is OrbDoors.Skill.Off ? OrbDoors.Skill.Easy : skill;
	public Puppet? Bot { get; private set; }
	private readonly Walker _walker = new();
	private float _burst, _bitAt;
	/// <summary>It hit you just now. If it hasn't for a while, you are behind something, and it comes closer.</summary>
	public void Bit() => _bitAt = GlobalVars.CurTime;

	private float Gap => Skill switch { OrbDoors.Skill.Easy => 850, OrbDoors.Skill.Medium => 650, _ => 480 };
	/// <summary>What its bullets do to you, next to a normal one.</summary>
	public float Bite => Skill switch { OrbDoors.Skill.Easy => 1f, OrbDoors.Skill.Medium => 1.25f, _ => 1.5f };
	private float Miss => Skill switch { OrbDoors.Skill.Easy => 28, OrbDoors.Skill.Medium => 23, _ => 18 };

	public void Join(Vector3 at) => Bot ??= Puppet.Add(Heroes.Wraith, 3, at);
	public void Leave() { Bot?.Leave(); Bot = null; }

	public void Put(Vector3 at) { Bot?.Place(at); Bot?.Pawn.Heal(9999); _walker.Forget(); _burst = _bitAt = GlobalVars.CurTime; }

	public void Stand(Vector3 look) { if (Bot is { } b) { b.Hold = 0; b.WalkTo = null; b.LookAt = look; } }

	public void Hunt(CCitadelPlayerPawn me) {
		if (Bot is not { } b) return;
		float now = GlobalVars.CurTime, gap = Vector3.Distance(b.Pawn.Position, me.Position);
		float want = Gap * Math.Clamp(1.3f - (now - _bitAt) / 8, 0.25f, 1);
		b.LookAt = me.Position + new Vector3(MathF.Sin(now * 3.1f) * Miss, MathF.Cos(now * 2.3f) * Miss, 45);
		b.Hold = gap < 1500 && (now - _burst) % 2.4f < 1.7f ? InputButton.Attack : 0;
		if (gap > 1500) b.Hold |= InputButton.Reload;
		bool jump = false;
		if (gap > want * 0.8f) b.WalkTo = _walker.Next(b.Pawn, me.Position, out jump); else { b.WalkTo = null; _walker.Forget(); }
		if (jump) b.Hold |= InputButton.Mantle;
		// A steered bot can't sprint, so it is pushed along: faster the further it falls behind.
		if (b.WalkTo is { } to && MathF.Abs(b.Pawn.AbsVelocity.Z) < 30) {
			var way = to - b.Pawn.Position; var flat = new Vector2(way.X, way.Y);
			float speed = Math.Clamp(330 + (gap - want) * 0.6f, 250, 620);
			if (flat.Length() > 30 && new Vector2(b.Pawn.AbsVelocity.X, b.Pawn.AbsVelocity.Y).Length() < speed) {
				flat = Vector2.Normalize(flat) * speed;
				b.Pawn.Teleport(velocity: new Vector3(flat.X, flat.Y, b.Pawn.AbsVelocity.Z));
			}
		}
	}
}
