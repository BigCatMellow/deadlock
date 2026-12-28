using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>One skill to practise in short rounds. Drills.cs runs them: countdown, round, result, again.</summary>
internal abstract class Drill(Drills arena) {
	protected const int You = 2, Enemy = 3;
	protected readonly Drills Arena = arena;
	protected static float Now => GlobalVars.CurTime;

	/// <summary>Short name, also used in my-progress.csv and in chat: /drill aim.</summary>
	public abstract string Id { get; }
	public abstract string Title { get; }
	public abstract string Keys { get; }
	public abstract string Why { get; }
	/// <summary>The big yellow number during the round.</summary>
	public abstract string Live { get; }
	public string Feedback = "";

	/// <summary>What the screen before the round says, if the title and text change during it.</summary>
	public virtual string Heading => Title;
	public virtual string Goal => Keys;
	/// <summary>What you see during the round. Null (only the room): the panel at the side.</summary>
	public virtual PlayHud.Now? Screens => new(Numbers, Now < _lineUntil ? _line with { Title = CardTitle } : new(CardTitle, Line.Words, Line.Tick), Doing(), _pop, Top);
	/// <summary>The card: 19 letters fit.</summary>
	protected virtual string CardTitle => Title;
	/// <summary>Three numbers, or six in two rows.</summary>
	protected virtual (string Name, string Value, string Colour)[] Numbers => [];
	/// <summary>The strip under the card when nothing just happened: what to do, 24 letters.</summary>
	protected virtual (string Words, PlayHud.Tick Tick) Line => ("", PlayHud.Tick.None);
	/// <summary>Under your health bar: only what you have to do right now.</summary>
	protected virtual PlayHud.Cue? Cue => null;
	/// <summary>At the top: only what you have to read to decide, and the reason after it.</summary>
	protected virtual string Top => "";

	private PlayHud.Card _line = new("");
	private PlayHud.Cue? _tell;
	private PlayHud.Pop? _pop;
	private float _lineUntil, _tellUntil;
	private void Show(string words, PlayHud.Tick tick, float seconds) { _line = new("", words, tick); _lineUntil = Now + seconds; }
	/// <summary>The strip turns green for a moment. Not for what a number or the game itself already shows.</summary>
	protected void Good(string words, float seconds = 1.2f) => Show(words, PlayHud.Tick.Done, seconds);
	/// <summary>It turns red: this turn did not work.</summary>
	protected void Fail(string words, float seconds = 1.8f) => Show(words, PlayHud.Tick.Wrong, seconds);
	protected void Open(string words, float seconds) => Show(words, PlayHud.Tick.Open, seconds);
	/// <summary>Left of your hero: something went wrong, but it goes on. 16 letters.</summary>
	protected void Bad(string word, string icon) => _pop = new(PlayHud.NextPop, word, PlayHud.Red, icon);
	/// <summary>Do this now, for a moment.</summary>
	protected void Tell(string icon, string words, float seconds) { _tell = new(icon, words, words); _tellUntil = Now + seconds; }
	protected void Told() => _tellUntil = 0;
	/// <summary>Danger goes before everything else.</summary>
	private PlayHud.Cue? Doing() { var cue = Cue; if (cue?.Icon == PlayHud.Icons.Leave) Told(); return Now < _tellUntil ? _tell : cue; }

	protected static OrbDoors.Skill Next(OrbDoors.Skill s) => s < OrbDoors.Skill.Hard ? s + 1 : s;
	/// <summary>Rounds against a better bot can't be compared with the others, so they get their own name.</summary>
	protected static string Saved(string id, OrbDoors.Skill s, OrbDoors.Skill normal) => s <= normal ? id : id + s.ToString().ToLowerInvariant();

	/// <summary>One thing to fix, for the result. Nothing if it went well.</summary>
	public virtual string Tip => "";
	/// <summary>The next step, for the HARDER button. False if this is the last.</summary>
	public virtual bool Harder() => false;
	public virtual bool CanHarder => false;
	/// <summary>The name in my-progress.csv. Different for steps that can't be compared.</summary>
	public virtual string SavedAs => Id;

	/// <summary>Set when the round is over.</summary>
	public bool Finished { get; protected set; }
	public abstract float Score { get; }
	public abstract string Words { get; }
	public virtual bool LowIsGood => false;
	/// <summary>The big number on the result page.</summary>
	public virtual string Big => $"{Score:F0}%";
	/// <summary>True if you go anywhere on the map. You aren't pulled back to the square then, and not healed all the time.</summary>
	public virtual bool Roams => false;
	public virtual bool Heals => !Roams;
	/// <summary>Where you are put at the start of a round, and the way you look.</summary>
	public virtual (Vector3 At, float Yaw) Start => (Arena.Home, Arena.Yaw);
	/// <summary>How good the bot is, for drills that have one. False if this drill has no use for it.</summary>
	public virtual bool Rate(OrbDoors.Skill skill) => false;
	/// <summary>You got souls.</summary>
	public virtual void Paid(ModifyCurrencyEvent e) { }
	/// <summary>You bought something.</summary>
	public virtual void Spent(int souls) { }
	/// <summary>You really died, which most drills prevent.</summary>
	public virtual void Died() { }

	/// <summary>Puts bots and scenery in place, once.</summary>
	public virtual void SetUp() { }
	public virtual void Begin() { Finished = false; _lineUntil = _tellUntil = 0; _pop = null; }
	public abstract void Tick(CCitadelPlayerPawn me);
	/// <summary>Between rounds.</summary>
	public virtual void Idle() { }
	public virtual void CleanUp() { }
	public virtual void Spawned(CBaseEntity e) { }
	public virtual void Deleted(CBaseEntity e) { }
	/// <summary>The game says who denied an orb, just before it says who claimed it.</summary>
	public virtual void Denied(CBaseEntity by) { }
	public virtual void On(ModifierEvent e, CCitadelPlayerPawn me) { }
	/// <summary>Something got hurt. You never do, unless a drill says so.</summary>
	public virtual HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) => e.Entity.EntityIndex == me.EntityIndex ? HookResult.Stop : HookResult.Continue;
	public virtual IEnumerable<Puppet?> Puppets => [];

	/// <summary>For the tests: what the pretend player does now.</summary>
	public virtual void TestPlay(Puppet me) { }

	/// <summary>True if this would kill you. Drills then stop it and say "they got you", so you never wait to come back.</summary>
	protected static bool Fatal(TakeDamageEvent e, CBaseEntity who) => e.Entity.EntityIndex == who.EntityIndex && who.Health - e.Info.Damage * 1.15f < 2;

	/// <summary>"40 m, to your left".</summary>
	protected static string Where(CCitadelPlayerPawn me, Vector3 at) {
		var to = at - me.Position;
		float turn = MathF.Atan2(to.Y, to.X) * 180 / MathF.PI - me.EyeAngles.Y;
		turn = ((turn + 180) % 360 + 360) % 360 - 180;
		string side = MathF.Abs(turn) < 40 ? "straight ahead" : MathF.Abs(turn) > 140 ? "behind you" : turn > 0 ? "to your left" : "to your right";
		return $"{Flat(to) / 39.37f:F0} m {side}{(to.Z > 220 ? ", higher up" : to.Z < -220 ? ", lower down" : "")}";
	}
	/// <summary>The same for the strip: "40 M LEFT".</summary>
	protected static string Brief(string where) => where.Replace("straight ahead", "ahead").Replace("to your ", "").Replace("behind you", "behind").Replace(", higher up", " up").Replace(", lower down", " down").ToUpperInvariant();
	protected static float Flat(Vector3 v) => new Vector2(v.X, v.Y).Length();

	protected static bool By(ModifierEvent e, CBaseEntity who) => (e.Caster ?? e.Target)?.EntityIndex == who.EntityIndex;
	protected static string Percent(int part, int whole) => whole == 0 ? "-" : $"{100 * part / whole}%";
}
