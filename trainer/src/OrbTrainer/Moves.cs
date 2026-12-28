using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

internal enum Move { Dash, Slide, DashSlide, SlideJump, DashJump, DoubleJump, AirDash, WallJump, Climb, Chain,
	SlideHops, InstantAirDash, DownDash, LongDashJump, AirTurn, TwoWallJumps, FastClimb, ClimbSlide }

/// <summary>Works out which moves one player does, from the game's own events and ability state.</summary>
internal sealed unsafe class MoveWatch {
	private static readonly SchemaAccessor<byte> _sliding = new("CCitadel_Ability_Slide"u8, "m_bIsSliding"u8);
	private static readonly SchemaAccessor<float> _climbStart = new("CCitadel_Ability_Mantle"u8, "m_flStartTime"u8);
	private static readonly SchemaAccessor<float> _windowOpens = new("CCitadel_Ability_Jump"u8, "m_flDashJumpStartTime"u8);
	private static readonly SchemaAccessor<float> _windowCloses = new("CCitadel_Ability_Jump"u8, "m_flDashJumpEndTime"u8);

	/// <summary>Space is sent as Mantle by the game, not only as Jump.</summary>
	public const InputButton JumpKeys = InputButton.Jump | InputButton.Mantle;

	private const float ChainGap = 1.0f, SlideCounts = 0.3f;
	private const float HopGap = 1.9f, Instant = 0.2f, DownSpeed = -400, TurnBy = 45, TurnKeeps = 450;

	// For the pro moves.
	private float _slideJumpAt, _jumpAt, _airDashAt, _airSince, _climbedAt, _wallJumpAt, _airJumpAt, _turnFrom, _landedAt = -99, _landedFor;
	private int _wallJumps;
	private bool _wasGround, _turning, _slideFromClimb;
	private Vector3 _speed;

	private readonly Action<Move> _did;
	private readonly Action<Move, string> _missed;
	private float _dashAt, _slideAt, _slideJumpPress, _climbAt = float.NaN, _dashJumpAt, _chainSlideAt;
	private bool _wasSliding, _slideCounted, _slideFromDash, _dashJumpSettled = true;

	public MoveWatch(Action<Move> did, Action<Move, string> missed) { _did = did; _missed = missed; Clear(); }

	public int DashJumps { get; private set; }

	public void Clear() {
		_dashAt = _slideAt = _slideJumpPress = _dashJumpAt = _chainSlideAt = -99;
		_climbAt = float.NaN;
		_wasSliding = _slideFromDash = false;
		_slideCounted = _dashJumpSettled = true;
		DashJumps = 0;
		_slideJumpAt = _jumpAt = _airDashAt = _climbedAt = _wallJumpAt = _airJumpAt = _landedAt = -99;
		_airSince = GlobalVars.CurTime;
		_wallJumps = 0;
		_wasGround = _turning = _slideFromClimb = false;
	}

	/// <summary>How long the current slide has lasted, 0 when not sliding.</summary>
	public float SlidingFor => _wasSliding ? GlobalVars.CurTime - _slideAt : 0;

	public void Event(EModifierEvent e) {
		float now = GlobalVars.CurTime;
		switch (e) {
			case EModifierEvent.PlayerGroundDashStarted: _dashAt = now; _dashJumpSettled = false; _did(Move.Dash); break;
			case EModifierEvent.DashJumpExecuted: _dashJumpSettled = true; _dashJumpAt = now; DashJumps++; _did(Move.DashJump);
				if (!_wasGround && now - _airSince > 0.02f) _did(Move.LongDashJump);
				else _missed(Move.LongDashJump, "Good dash jump, but from the ground. Dash closer to the edge.");
				_turning = true; _turnFrom = float.NaN;
				break;
			case EModifierEvent.AirJumpExecuted: _airJumpAt = now; _did(Move.DoubleJump); break;
			case EModifierEvent.AirDashExecuted: _airDashAt = now; _turning = false; break; // up or down: see Tick
			case EModifierEvent.WallJumpExecuted: _wallJumpAt = now; _turning = false; _did(Move.WallJump); if (++_wallJumps == 2) _did(Move.TwoWallJumps); break;
		}
	}

	/// <summary>Space was pressed this tick.</summary>
	public void JumpPressed(CCitadelPlayerPawn me) {
		float now = GlobalVars.CurTime;
		if (_wasSliding) _slideJumpPress = now;
		if (_dashJumpSettled || now - _dashAt > 1f || _wasSliding) return;
		if (me.GetAbilityBySlot(EAbilitySlot.Ability_Jump) is not { } jump) return;
		float opens = GameTime(_windowOpens, jump), closes = GameTime(_windowCloses, jump);
		if (now >= opens && now <= closes) return; // the game answers with DashJumpExecuted, unless stamina is short
		_dashJumpSettled = true; // only the first press counts, as in the game
		_missed(Move.DashJump, now < opens ? $"Too early by {opens - now:F2} s. Wait a little longer." : $"Too late by {now - closes:F2} s. Press a little sooner.");
	}

	// These two are a small struct in the game. The time is 8 bytes in.
	private static float GameTime(SchemaAccessor<float> field, CBaseEntity ability) => *(float*)(field.GetAddress(ability.Handle) + 8);

	public void Tick(CCitadelPlayerPawn me) {
		float now = GlobalVars.CurTime;
		InTheAir(me, now);
		if (me.GetAbilityBySlot(EAbilitySlot.Ability_Mantle) is { } mantle) {
			float at = _climbStart.Get(mantle.Handle);
			if (!float.IsNaN(_climbAt) && at != _climbAt && at > now - 1f) {
				_climbedAt = now;
				_did(Move.Climb);
				if (now - _wallJumpAt < 1.5f) {
					if (_airJumpAt < _wallJumpAt) _did(Move.FastClimb);
					else _missed(Move.FastClimb, "Close! That used a double jump. Keep holding jump after the wall jump.");
				}
			}
			_climbAt = at;
		}
		if (me.GetAbilityBySlot(EAbilitySlot.Ability_Slide) is not { } slide) return;
		bool sliding = _sliding.Get(slide.Handle) != 0;
		if (sliding && !_wasSliding) {
			_slideAt = now;
			_slideCounted = false;
			_slideFromDash = now - _dashAt < 0.75f && _dashJumpAt < _dashAt;
			if (now - _dashJumpAt < 2.5f) { _chainSlideAt = now; _missed(Move.Chain, "You're sliding! Now jump."); }
			_slideFromClimb = now - _climbedAt < 1f;
		}
		if (_landedAt > 0 && now - _landedAt > 0.25f) {
			if (!sliding && _chainSlideAt < _landedAt - 0.1f) _missed(Move.Chain, "You landed on your feet. Hold slide while you are still in the air.");
			_landedAt = -99;
		}
		if (sliding && _wasSliding && _chainSlideAt > 0 && now - _chainSlideAt > ChainGap) { _chainSlideAt = -99; _missed(Move.Chain, "Too long. Jump sooner, while you still slide fast."); }
		if (sliding && _slideFromClimb && now - _slideAt > 0.15f) { _slideFromClimb = false; _did(Move.ClimbSlide); }
		if (sliding && !_slideCounted && now - _slideAt >= SlideCounts) {
			_slideCounted = true;
			_did(Move.Slide);
			if (_slideFromDash) _did(Move.DashSlide);
		}
		if (_slideJumpPress > 0 && !me.IsOnGround) {
			if (now - _slideJumpPress < 0.2f) {
				_did(Move.SlideJump);
				if (now - _chainSlideAt < ChainGap) _did(Move.Chain);
				if (now - _slideJumpAt < HopGap) { _did(Move.SlideHops); _slideJumpAt = -99; }
				else { _slideJumpAt = now; _missed(Move.SlideHops, "One! Now land holding slide and jump again."); }
			}
			_slideJumpPress = -99;
		}
		_wasSliding = sliding;
	}

	private void InTheAir(CCitadelPlayerPawn me, float now) {
		bool ground = me.IsOnGround;
		var speed = me.AbsVelocity;
		if (_airDashAt > 0 && (now - _airDashAt > 0.05f || ground)) {
			if (Math.Min(speed.Z, _speed.Z) < DownSpeed) _did(Move.DownDash);
			else {
				float after = _airDashAt - _jumpAt;
				_did(Move.AirDash);
				if (after <= Instant) _did(Move.InstantAirDash);
				else if (after < 2) _missed(Move.InstantAirDash, $"The dash came {after:F2} s after the jump. Aim for under {Instant:F1} s.");
			}
			_airDashAt = -99;
		}
		if (_turning && !ground && float.IsNaN(_turnFrom)) _turnFrom = Way(speed);
		if (ground && !_wasGround) {
			_wallJumps = 0;
			if (now - _dashJumpAt is > 0.2f and < 2.5f && _landedFor != _dashJumpAt) { _landedAt = now; _landedFor = _dashJumpAt; } // the first landing only
			if (_turning && !float.IsNaN(_turnFrom)) {
				float turned = Math.Abs(MathF.IEEERemainder(Way(_speed) - _turnFrom, 360)), kept = new Vector2(_speed.X, _speed.Y).Length();
				if (turned < TurnBy) _missed(Move.AirTurn, $"You turned {turned:F0} degrees. Aim for {TurnBy}.");
				else if (kept < TurnKeeps) _missed(Move.AirTurn, "Good turn, but you lost your speed. Turn the mouse slower.");
				else _did(Move.AirTurn);
			}
			_turning = false;
		}
		if (!ground && _wasGround) { _airSince = now; if (speed.Z > 150) _jumpAt = now; }
		_wasGround = ground;
		_speed = speed;
	}

	private static float Way(Vector3 v) => MathF.Atan2(v.Y, v.X) * 180 / MathF.PI;
}
