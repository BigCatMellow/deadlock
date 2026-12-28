using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>A hero that does exactly what it is told, with real button presses. Its own AI is off.</summary>
internal sealed class Puppet(CCitadelPlayerPawn pawn, int slot) {
	public CCitadelPlayerPawn Pawn = pawn;
	public readonly int Slot = slot;
	public Vector3? WalkTo;
	public Vector3 LookAt;
	public InputButton Hold;
	private InputButton _held;

	public static Puppet? Add(Heroes hero, int team, Vector3 at) =>
		Bots.Add(hero, team, at, BotDifficulty.Easy) is { } pawn && pawn.Controller is { } c ? new Puppet(pawn, c.Slot) : null;

	public void Place(Vector3 at) { Pawn.Teleport(position: at, velocity: Vector3.Zero); WalkTo = null; Hold = 0; }
	public void Leave() => Server.Kick(Slot);

	public void Write(ProcessUsercmdsEvent args) {
		var to = LookAt - Pawn.EyePosition;
		float yaw = MathF.Atan2(to.Y, to.X), pitch = -MathF.Atan2(to.Z, new Vector2(to.X, to.Y).Length());
		float forward = 0, left = 0;
		var keys = Hold;
		if (WalkTo is { } goal && new Vector2(goal.X - Pawn.Position.X, goal.Y - Pawn.Position.Y) is var way && way.Length() > 20) {
			float turn = MathF.Atan2(way.Y, way.X) - yaw;
			forward = MathF.Cos(turn); left = MathF.Sin(turn);
			if (MathF.Abs(forward) > 0.3f) keys |= forward > 0 ? InputButton.Forward : InputButton.Back;
			if (MathF.Abs(left) > 0.3f) keys |= left > 0 ? InputButton.MoveLeft : InputButton.MoveRight;
		}
		foreach (var cmd in args.Usercmds) {
			var b = cmd.Base ??= new CBaseUserCmdPB();
			b.Forwardmove = forward; b.Leftmove = left;
			b.Viewangles = new CMsgQAngle { X = pitch * 180 / MathF.PI, Y = yaw * 180 / MathF.PI, Z = 0 };
			var s = b.ButtonsPb ??= new CInButtonStatePB();
			s.Buttonstate1 = (ulong)keys; s.Buttonstate2 = (ulong)(keys ^ _held);
			_held = keys;
		}
	}
}
