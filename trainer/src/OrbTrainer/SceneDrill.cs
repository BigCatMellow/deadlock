using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>
/// A round of short situations. In each one you do something, and then hear if it was a good idea, and why. The top has the facts first and the
/// reason after, and the strip under the card says if it was good. What you got wrong most is the one thing to fix.
/// </summary>
internal abstract class SceneDrill(Drills arena) : Drill(arena) {
	protected abstract int Scenes { get; }
	/// <summary>Sets the next situation up.</summary>
	protected abstract void Ask(CCitadelPlayerPawn me);
	/// <summary>Every tick until it is judged.</summary>
	protected abstract void Play(CCitadelPlayerPawn me);
	/// <summary>Between two situations: everybody stops.</summary>
	protected abstract void Rest(CCitadelPlayerPawn me);
	/// <summary>What you should know now, for the strip.</summary>
	protected abstract string Facts { get; }

	protected OrbDoors.Skill Level = OrbDoors.FromWindow is OrbDoors.Skill.Off ? OrbDoors.Skill.Easy : OrbDoors.FromWindow;
	protected bool Hints => Level != OrbDoors.Skill.Hard;
	protected float Miss => Level switch { OrbDoors.Skill.Easy => 34, OrbDoors.Skill.Medium => 25, _ => 16 };
	protected float Bite => Level switch { OrbDoors.Skill.Easy => 0.7f, OrbDoors.Skill.Medium => 1, _ => 1.4f };

	protected int _done, _right;
	protected float _asked;
	private float _next;
	private string _because = "";
	private readonly Dictionary<string, int> _fixes = new();
	protected bool Judged => _next > 0;
	protected float Since => Now - _asked;

	public override string Keys => Judged ? _because : Facts;
	public override string Why => "";
	protected override string Top => Keys;
	public override string Live => $"{_right} of {_done}";
	public override float Score => _done == 0 ? 0 : 100f * _right / _done;
	public override string Big => $"{_right} OF {_done} RIGHT";
	public override string Words => $"{_right} of {_done} right";
	protected override (string, string, string)[] Numbers => [("RIGHT", $"{_right}", BeatBar.Green), ("WRONG", $"{_done - _right}", BeatBar.Orange), ("TO GO", $"{Scenes - _done}", BeatBar.Cream)];
	public override string Tip => _fixes.Count == 0 ? "" : _fixes.MaxBy(f => f.Value).Key;
	public override string SavedAs => Saved(Id, Level, OrbDoors.Skill.Easy);
	public override bool CanHarder => Level < OrbDoors.Skill.Hard;
	public override bool Harder() { if (!CanHarder) return false; Level = Next(Level); return true; }
	public override bool Rate(OrbDoors.Skill skill) { Level = skill; return true; }
	public override bool Heals => false;

	public override void Begin() {
		base.Begin();
		_done = _right = _again = 0; _fixes.Clear();
		if (Arena.Me is { } me) New(me); else Finished = true;
	}

	private void New(CCitadelPlayerPawn me) { _next = 0; _asked = Now; me.Heal(9999); Ask(me); }

	public override void Tick(CCitadelPlayerPawn me) {
		if (_next == 0) { Play(me); return; }
		Rest(me);
		if (Now < _next) return;
		me.Heal(9999);
		if (_done >= Scenes) Finished = true; else New(me);
	}

	/// <summary>Good or not, in a word, with the reason, and what to do about it.</summary>
	protected void Judge(bool ok, string verdict, string because, string fix = "") {
		if (Judged) return;
		_done++; if (ok) _right++; else if (fix != "") _fixes[fix] = _fixes.GetValueOrDefault(fix) + 1;
		_because = because;
		if (ok) Good(verdict, 4); else Fail(verdict, 4);
		_next = Now + 4;
		if (Drills.Testing) Drills.Log($"TEST {Id} {_done} {(ok ? "right" : "wrong")} {verdict}: {because} after {Since:F0} s");
	}

	private int _again;
	/// <summary>Something went wrong that is not your fault: the same turn once more, and it doesn't count.</summary>
	protected void Again(CCitadelPlayerPawn me, string why) {
		Drills.Log($"WARNING: {Id} turn {_done + 1} again: {why}");
		if (++_again > 3) { Finished = true; return; }
		Open("ONCE MORE", 2); New(me);
	}

	protected static void SetHealth(CBaseEntity who, int percent) => who.Health = Math.Max(1, who.GetMaxHealth() * percent / 100);
	protected static Vector3 Way(Vector3 from, Vector3 to, float far) => Nav.FindPath(Spots.Ground(from), Spots.Ground(to), allowPartial: true) is { } p ? Spots.Ground(Spots.Along(p, Math.Min(far, p.Length))) : Vector3.Lerp(from, to, 0.5f);

	/// <summary>For the tests: do it wrong now and then.</summary>
	protected virtual bool TestWrong => _done % 3 == 2;
	private readonly Walker _testWalker = new();
	protected void TestWalk(Puppet me, Vector3 to) {
		if (Flat(to - me.Pawn.Position) > 40) { me.WalkTo = _testWalker.Next(me.Pawn, to, out bool jump); if (jump) me.Hold |= InputButton.Mantle; }
		me.LookAt = (me.WalkTo ?? to) with { Z = me.Pawn.EyePosition.Z };
	}
	protected static void TestShoot(Puppet me, CBaseEntity at, float high = 45) { me.LookAt = at.Position + new Vector3(0, 0, high); me.Hold |= Now % 4 < 3.3f ? InputButton.Attack : InputButton.Reload; }
}
