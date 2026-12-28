using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>A steered hero that fights like a simple player: aims a little off, moves from side to side, shoots in bursts and reloads.</summary>
internal sealed class Fighter(Puppet bot) {
	public readonly Puppet Bot = bot;
	/// <summary>It went down, and waits on the bench until the next turn.</summary>
	public bool Out;
	private readonly Walker _walker = new();
	private readonly float _beat = Random.Shared.NextSingle() * 3;
	private float _side = 1, _turnAt;

	public CCitadelPlayerPawn Pawn => Bot.Pawn;
	public bool Is(CBaseEntity? e) => e != null && e.EntityIndex == Pawn.EntityIndex;
	public int Health => 100 * Pawn.Health / Math.Max(1, Pawn.GetMaxHealth());

	public static Fighter? Add(Heroes hero, int team, Vector3 at) => Puppet.Add(hero, team, at) is { } p ? new(p) { Out = true } : null;

	public void Put(Vector3 at, int health = 100) {
		Bot.Place(at); Pawn.Heal(9999); Pawn.Health = Math.Max(1, Pawn.GetMaxHealth() * health / 100);
		Out = false; _walker.Forget();
	}
	public void Bench(Vector3 at) { Bot.Place(at); Pawn.Heal(9999); Out = true; }
	public void Stand(Vector3 look) { Bot.Hold = 0; Bot.WalkTo = null; Bot.LookAt = look; }

	/// <summary>Keeps about this far from the target and shoots at it.</summary>
	public void Fight(CBaseEntity target, float want, float miss, float high = 45, float speed = 300) {
		float now = GlobalVars.CurTime, far = Vector3.Distance(target.Position, Pawn.Position);
		if (far > want + 250) Run(target.Position, speed);
		else {
			if (now > _turnAt) { _turnAt = now + 0.5f + Random.Shared.NextSingle(); _side = -_side; }
			var to = Vector3.Normalize((target.Position - Pawn.Position) with { Z = 0 });
			Bot.WalkTo = Pawn.Position + new Vector3(-to.Y, to.X, 0) * _side * 120 + to * (far < want - 200 ? -120 : 0);
			_walker.Forget();
		}
		Bot.LookAt = target.Position + new Vector3(MathF.Sin(now * 3.1f + _beat) * miss, MathF.Cos(now * 2.3f + _beat) * miss, high);
		float t = (now + _beat) % 4;
		Bot.Hold &= InputButton.Mantle;
		if (far < want + 700) Bot.Hold |= t < 2.8f ? InputButton.Attack : InputButton.Reload;
	}

	/// <summary>Runs there around the walls. A steered bot can't sprint, so it is pushed along.</summary>
	public void Run(Vector3 to, float speed) {
		Bot.Hold = 0;
		Bot.WalkTo = _walker.Next(Pawn, to, out bool jump);
		if (jump) Bot.Hold |= InputButton.Mantle;
		if (Bot.WalkTo is not { } step) return;
		Bot.LookAt = step with { Z = Pawn.EyePosition.Z };
		var way = new Vector2(step.X - Pawn.Position.X, step.Y - Pawn.Position.Y);
		if (MathF.Abs(Pawn.AbsVelocity.Z) > 30 || way.Length() < 30 || new Vector2(Pawn.AbsVelocity.X, Pawn.AbsVelocity.Y).Length() >= speed) return;
		way = Vector2.Normalize(way) * speed;
		Pawn.Teleport(velocity: new Vector3(way.X, way.Y, Pawn.AbsVelocity.Z));
	}
}
