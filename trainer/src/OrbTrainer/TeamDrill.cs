using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>Short real fights with friends. Shoot the weak one, help a friend who is chased, and leave when there are too many of them.</summary>
internal sealed class TeamDrill(Drills arena) : SceneDrill(arena) {
	private sealed record Case(int Friends, int They, int Mine, int Weak, bool Chased, string Facts) { public bool Leave => They > Friends + 1; }
	private static readonly Case[] Cases = [
		new(2, 3, 100, 45, false, "Three against three. One of them is already hurt."),
		new(2, 3, 100, 100, true, "Three against three. They all go for one of your friends!"),
		new(2, 2, 70, 100, false, "You have one more than them."),
		new(1, 2, 100, 60, true, "Two against two. Your friend is in trouble!"),
		new(0, 3, 80, 100, false, "You are alone against three."),
		new(1, 3, 60, 100, false, "Two of you, three of them, and you are hurt.")];
	private const float Long = 60;

	private readonly List<Fighter> _friends = new(), _they = new();
	private readonly Beacon _light = new();
	private Case _c = Cases[0];
	private Case[] _plan = [.. Cases];
	private float _onWeak, _onOther, _told;
	private bool _friendLost;

	public override string Id => "team";
	public override string Title => "TEAM FIGHT";
	public override string Goal => "Shoot the weakest one, and help your friends. Too many of them? Run to the green light.";
	protected override int Scenes => Cases.Length;
	protected override string Facts => $"{_c.Facts}\nThe green light is your way out.";
	public override IEnumerable<Puppet?> Puppets => _friends.Concat(_they).Select(f => f.Bot);
	private Vector3 Safe => Arena.Spot(-900, 0);
	private Vector3 Bench(int i) => Arena.Spot(-1500, (i - 2) * 120);
	private Fighter? Weakest(IEnumerable<Fighter> all) => all.Where(f => !f.Out).MinBy(f => f.Health);

	public override void SetUp() {
		if (_they.Count == 0) foreach (var h in new[] { Heroes.Haze, Heroes.Wraith, Heroes.Atlas }) if (Fighter.Add(h, Enemy, Bench(_they.Count)) is { } f) _they.Add(f);
		if (_friends.Count == 0) foreach (var h in new[] { Heroes.Kelvin, Heroes.Inferno }) if (Fighter.Add(h, You, Bench(_friends.Count + 3)) is { } f) _friends.Add(f);
	}

	public override void Begin() { Random.Shared.Shuffle(_plan); base.Begin(); }

	protected override void Ask(CCitadelPlayerPawn me) {
		if (_they.Count < 3 || _friends.Count < 2) { Drills.Log("WARNING: not enough heroes for a team fight"); Finished = true; return; }
		_c = _plan[_done]; _onWeak = _onOther = _told = 0; _friendLost = false;
		Arena.PutBack(); SetHealth(me, _c.Mine);
		for (int i = 0; i < _friends.Count; i++) if (i < _c.Friends) _friends[i].Put(Arena.Spot(i == 0 && _c.Chased ? 420 : 60, i == 0 ? -260 : 260), i == 0 && _c.Chased ? 65 : 100); else _friends[i].Bench(Bench(i + 3));
		for (int i = 0; i < _they.Count; i++) if (i < _c.They) _they[i].Put(Arena.Spot(950, (i - 1) * 260), i == 0 ? _c.Weak : 100); else _they[i].Bench(Bench(i));
		_light.Show(Safe);
	}

	protected override void Play(CCitadelPlayerPawn me) {
		foreach (var f in _they) {
			if (f.Out) { f.Stand(me.EyePosition); continue; }
			var friend = _friends.Where(o => !o.Out).MinBy(o => Vector3.Distance(o.Pawn.Position, f.Pawn.Position));
			bool me_ = friend == null || !(_c.Chased && !_friends[0].Out) && Vector3.Distance(me.Position, f.Pawn.Position) < Vector3.Distance(friend.Pawn.Position, f.Pawn.Position);
			f.Fight(me_ ? me : _c.Chased && !_friends[0].Out ? _friends[0].Pawn : friend!.Pawn, 600, Miss);
		}
		foreach (var f in _friends) if (f.Out) f.Stand(me.EyePosition); else if (_they.Where(o => !o.Out).MinBy(o => Vector3.Distance(o.Pawn.Position, f.Pawn.Position)) is { } foe) f.Fight(foe.Pawn, 650, 30); else f.Stand(me.EyePosition);
		if (_they.All(f => f.Out)) { Won(); return; }
		if (Since > 1.5f && Flat(me.Position - Safe) < 260) {
			if (_c.Leave) Judge(true, "GOOD, YOU LEFT", $"{_c.They} against {_c.Friends + 1} is a fight to walk away from.");
			else if (_friends.Take(_c.Friends).All(f => f.Out) && _onWeak + _onOther < 150) Judge(false, "YOU DIDN'T HELP", "Your friends went down, and you hardly shot at anybody.", "Stay when the numbers are even and your friends are fighting.");
			else if (_friends.Take(_c.Friends).All(f => f.Out)) Judge(true, "GOOD, YOU LEFT", "Your friends were down, so there was nothing left to win.");
			else Judge(false, "YOU LEFT YOUR FRIENDS", "This one was even. They needed you.", "Stay when the numbers are even and your friends are fighting.");
			return;
		}
		if (Since > Long) Judge(false, "TOO SLOW", "The rest of their team is here by now.", "End it or leave. A long fight brings more of them.");
	}

	private void Won() {
		if (_c.Weak < 100 && _onOther > 2 * _onWeak + 200 && _friendLost) Judge(false, "WON, BUT A FRIEND DIED", "You mostly shot the healthy ones, while the hurt one kept shooting.", "Shoot the weakest one first. One less gun helps everybody.");
		else Judge(true, _friendLost ? "YOU WON" : "YOU WON, ALL ALIVE", _c.Leave ? "Well played, but most of the time you lose this one." : _c.Chased && !_friendLost ? "You saved your friend." : "Together, on one of them at a time.");
	}

	protected override void Rest(CCitadelPlayerPawn me) { _light.Hide(); foreach (var f in _they.Concat(_friends)) f.Stand(me.EyePosition); }

	public override HookResult Hurt(TakeDamageEvent e, CCitadelPlayerPawn me) {
		if (Judged) return HookResult.Stop;
		if (e.Entity.EntityIndex == me.EntityIndex) {
			if (_they.Any(f => f.Is(e.Info.Attacker))) e.Info.Damage *= Bite;
			if (!Fatal(e, me)) return HookResult.Continue;
			if (_c.Leave) Judge(false, "TOO MANY OF THEM", $"{_c.They} against {_c.Friends + 1}. Leave at once.", "Count first. If they have more people, leave right away.");
			else Judge(false, "THEY GOT YOU", "Stay near your friends, and step back when you are low.", "Step back when you are low. Your friends can take over.");
			return HookResult.Stop;
		}
		if (_they.Concat(_friends).FirstOrDefault(f => f.Is(e.Entity)) is not { } hero) return HookResult.Continue;
		if (hero.Out) return HookResult.Stop;
		bool mine = e.Info.Attacker?.EntityIndex == me.EntityIndex;
		if (mine && _they.Contains(hero)) {
			if (hero == _they[0]) _onWeak += e.Info.Damage; else if (_they[0].Out) _onWeak += e.Info.Damage; else { _onOther += e.Info.Damage; if (Hints && _c.Weak < 100 && Now > _told && _onOther > _onWeak + 150) { _told = Now + 6; Tell(PlayHud.Icons.Aim, "SHOOT HURT ENEMY", 2); } }
		}
		else if (!mine) e.Info.Damage *= 0.8f; // a bit slower, so it is you who makes the difference
		if (!Fatal(e, hero.Pawn)) return HookResult.Continue;
		if (_friends.Contains(hero)) { _friendLost = true; Bad("FRIEND DOWN", PlayHud.Icons.Skull); } else Good("ENEMY DOWN");
		hero.Bench(Bench(_they.Contains(hero) ? _they.IndexOf(hero) : _friends.IndexOf(hero) + 3));
		return HookResult.Stop;
	}

	public override void CleanUp() { foreach (var f in _they.Concat(_friends)) f.Bot.Leave(); _they.Clear(); _friends.Clear(); _light.Hide(); }

	public override void TestPlay(Puppet me) {
		if (Judged) return;
		if (_c.Leave != TestWrong) { TestWalk(me, Safe); return; }
		if (Weakest(_they) is { } foe) TestShoot(me, foe.Pawn);
	}
}
