using DeadworksManaged.Api;

using I = OrbTrainer.PlayHud.Icons;

namespace OrbTrainer;

/// <summary>
/// Shows every popup, so the user can judge them (their idea, 2026-12-28). First all of them at once, numbered and standing still, for as long as you like.
/// /again switches to every text on its own, in its real place and moving like in a round, and back. What other practices would show is here before they have it.
/// </summary>
internal sealed class LooksDrill(Drills arena) : Drill(arena) {
	private sealed record Step(float Long, string Place, string About, PlayHud.Card Card, PlayHud.Cue? Cue = null, PlayHud.Pop[]? Pops = null, int Kept = 9, bool All = false);

	private static readonly PlayHud.Card Usual = new("2. Green and orange", "GOOD SPOT", PlayHud.Tick.Done), Bad_ = Usual with { Line = "CAN'T SEE THEIR SOLDIERS", Tick = PlayHud.Tick.Open };
	private static PlayHud.Pop P(string word, string icon = PlayHud.Icons.Soul, bool stay = false) => new(0, word, PlayHud.Red, icon, stay);
	private static Step Card(string about, PlayHud.Card card, int kept = 9) => new(3, "1  THE CARD", about, card, Kept: kept);
	private static new Step Cue(string icon, string text) => new(2.4f, "2  DO THIS NOW", text, Usual, new(icon, text));
	private static Step Pop(PlayHud.Pop pop) => new(2, "3  WHAT WENT WRONG", pop.Word, Usual, Pops: [pop]);

	private static readonly Step[] Steps = [
		new(16, "ALL PLACES", "Tell me the number", Usual, new(I.Reload, "RELOAD"), [P("STOLEN", stay: true), P("BLOCKED", I.Blocked, true), P("NO BULLETS", I.Ammo, true)], All: true),
		Card("save a bullet", Usual), Card("a number goes up", Usual, 10), Card("a bad spot", Bad_), Card("a good spot again", Usual),
		Card("a task", new("Mid Boss?", "TWO ENEMIES ARE MISSING", PlayHud.Tick.Open)), Card("done right", new("Mid Boss?", "GOOD, YOU LEFT", PlayHud.Tick.Done)), Card("done wrong", new("Mid Boss?", "TOO GREEDY", PlayHud.Tick.Wrong)),
		Cue(I.Reload, "RELOAD"), Cue(I.Ammo, "3 LEFT"), Cue(I.Soul, "SOON"), Cue(I.Leave, "BACK OFF"), Cue(I.Punch, "HEAVY PUNCH"), Cue(I.Eye, "ONE IS MISSING"), Cue(I.Go, "MOVE UP"),
		Cue(I.Run, "RUN"), Cue(I.Tower, "SHOOT THE TOWER"), Cue(I.Shop, "BUY ITEMS"), Cue(I.Zip, "LET GO"), Cue(I.Heal, "HEALING NOVA"), Cue(I.Cast, "SLEEP DAGGER"),
		Pop(P("STOLEN")), Pop(P("BLOCKED", I.Blocked)), Pop(P("NO BULLETS", I.Ammo)), Pop(P("TOO EARLY", I.Clock)), Pop(P("TOO FAR LEFT", I.Aim)), Pop(P("FRIEND DOWN", I.Skull)),
		Pop(P("PARRIED", I.Parry)), Pop(P("TOO LIGHT", I.Punch)), Pop(P("URN DROPPED", I.Urn)), Pop(P("CRYSTAL STOLEN", I.Crystal)), Pop(P("TOO CLOSE", I.Tower)),
		new(5, "A BUSY MOMENT", "all from one fight", Bad_, new(I.Leave, "BACK OFF"), [P("STOLEN"), P("BLOCKED", I.Blocked)])];

	private bool _still;
	private int _at = -1, _rounds, _popped;
	private float _until, _popAt;
	private PlayHud.Pop? _pop;
	private Step It => Steps[Math.Max(0, _at)];

	public override string Id => "looks";
	public override string Title => "SEE THE POPUPS";
	public override string Goal => "At the top, A and B should show white circles and C should say RELOAD. Which are blank? /again shows the moving popups.";
	public override string Keys => Goal;
	public override string Why => "";
	public override string Live => $"{Math.Max(0, _at)}";
	public override float Score => 0;
	public override string Words => "";
	public override PlayHud.Now? Screens => new([("KEPT", $"{It.Kept}", BeatBar.Green), ("LOST", "1", BeatBar.Orange), ("DENIED", "4", BeatBar.Cream)], It.Card, It.Cue, _pop);

	public override void SetUp() => _still = false; // every visit starts with all of them
	public override void Begin() { base.Begin(); _still = !_still; _at = -1; _until = 0; _pop = null; _popped = 0; _rounds = 0; }

	public override void Tick(CCitadelPlayerPawn me) {
		if (Now >= _until) {
			if (++_at >= Steps.Length) { _at = 0; if (Drills.Testing) Drills.Log($"TEST looks round {++_rounds}"); }
			_until = !_still ? Now + It.Long : Drills.Testing ? Now + 4 : float.MaxValue; _popped = 0; _popAt = Now + 0.1f;
			if (_pop is { Stay: true }) _pop = new(PlayHud.NextPop, "", ""); // takes the ones that stayed away
			if (Arena.Player is { } p) { if (_still) Board(p); else PlayHud.Tags(p, It.Place, It.About, It.All); }
			if (Drills.Testing) _still = false; // the test then sees them one by one
		}
		if (It.Pops is { } pops && _popped < pops.Length && Now > _popAt) { _popAt = Now + 0.3f; _pop = pops[_popped++] with { Nr = PlayHud.NextPop }; }
	}
	private void Board(CCitadelPlayerController p) => PlayHud.Board(p, Screens!.Value, [.. Steps.Where(s => s.Place[0] == '1').Select(s => s.Card).Distinct()],
		[.. Steps.Where(s => s.Place[0] == '2').Select(s => s.Cue!)], [.. Steps.Where(s => s.Place[0] == '3').Select(s => s.Pops![0])]);
	public override void CleanUp() { if (Arena.Player is { } p) PlayHud.NoTags(p); }
	public override HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) => HookResult.Stop;
}
