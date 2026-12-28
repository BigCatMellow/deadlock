using System.Numerics;
using DeadworksManaged.Api;
using DeadworksManaged.Api.UI;

namespace OrbTrainer;

/// <summary>Endless 2v2 bot lane that counts orbs you secure, orbs you deny, and orbs you get denied.</summary>
public sealed class OrbTrainerPlugin : DeadworksPluginBase {
	public override string Name => "OrbTrainer";

	private const int You = 2, Enemy = 3;

	/// <summary>An orb only counts as your chance if you are alive and this close to it (about 50 metres).</summary>
	private const float ChanceRange = 2000;

	// Left and right as you see them from your side. The value is the game's lane number (citadel_active_lane).
	private enum LaneSide { Left = 1, Middle = 4, Right = 6 }

	/// <summary>"bot": a bot stands in for the player. "join": a fake client goes through the player's join path.</summary>
	private static readonly string SelfTest = Environment.GetEnvironmentVariable("ORB_SELFTEST") ?? "";

	/// <summary>Your picks, "hero,lane". The picker window writes it; /hero and /lane keep it up to date.</summary>
	private static readonly string ChoiceFile = Environment.GetEnvironmentVariable("ORB_CHOICE_FILE") ?? Path.Combine(AppContext.BaseDirectory, "orb_trainer_choice.txt");

	private readonly Tally _tally = new();
	private readonly OrbWatch _orbs = new();
	private readonly OrbCoach _coach = new();
	private readonly Standing _standing = new();
	/// <summary>Why the last orb got away.</summary>
	private string _why = "";
	private readonly HashSet<(int Hero, int Tick)> _deniers = new();
	private readonly HashSet<int> _bots = new();
	private readonly HashSet<int> _wasDead = new();
	private int _slot = -1;
	private Heroes _hero = Heroes.Haze;
	private LaneSide _lane = LaneSide.Middle;
	private bool _panelUp;
	private int _claimsSeen;
	private BotDifficulty _difficulty = BotDifficulty.Medium;

	/// <summary>Your picked hero, also used by the movement school, which runs instead of the lane.</summary>
	internal static Heroes PickedHero { get; private set; } = Heroes.Haze;

	private static void Log(string s) => Console.WriteLine($"[OrbTrainer] {s}");

	// ─── the practice room, from anywhere ──────────────────────────────────

	private static OrbTrainerPlugin? _me;
	public OrbTrainerPlugin() => _me = this;

	internal static int Leave() {
		if (_me is not { } m) return -1;
		m.SaveProgress();
		if (m.Trainee is { } p) PlayHud.Hide(p);
		int slot = m._slot;
		m._slot = -1; m._panelUp = false;
		m._bots.Clear(); m._wasDead.Clear(); m._deniers.Clear();
		return slot;
	}
	internal static void Prepare() { if (_me is not { } m) return; m._orbs.CatchUp(); m._coach.Restart(); m._standing.Restart(); m._why = ""; Progress.NewSession(); m.Settings(); }
	internal static void Enter(CCitadelPlayerController player) => _me?.Join(player);
	internal static void KeepLane(string side) { if (_me is { } m && Enum.TryParse<LaneSide>(side, true, out var lane)) { m._lane = lane; m.SaveChoice(); } }
	internal static void ChooseHero(CCitadelPlayerController player, Heroes hero) {
		if (_me is not { } m) return;
		PickedHero = m._hero = hero;
		m.SaveChoice();
		HeroGuard.Select(player, hero);
	}

	private const float HoldFor = 1.2f;
	private float _heldSince = -1;
	private bool _went;
	/// <summary>Holding reload takes you to the room. A quick press only reloads, as always.</summary>
	public override void OnAbilityAttempt(AbilityAttemptEvent args) {
		if (Practice.Mode == "none" || args.Controller is not { } who || who.IsBot && !Drills.IsTester(args.PlayerSlot)) return;
		if (!args.IsHeld(InputButton.Reload)) { _heldSince = -1; _went = false; return; }
		float now = GlobalVars.CurTime;
		if (_heldSince < 0 || _heldSince > now) _heldSince = now;
		if (_went || now - _heldSince < HoldFor) return;
		_went = true;
		Timer.NextTick(() => Practice.Go("room"));
	}

	[Command("room", Description = "The room with all practices", ChatOnly = true)]
	public void CmdRoom(CCitadelPlayerController caller) { if (Practice.Mode != "none") Practice.Go("room"); }

	// ─── set-up ────────────────────────────────────────────────────────────

	public override void OnLoad(bool isReload) {
		UI.ClientResync += OnResync;
		Timer.Every(1.Seconds(), EverySecond);
		Timer.Every(200.Milliseconds(), Refresh);
		Log("ready");
	}

	public override void OnUnload() => UI.ClientResync -= OnResync;

	public override void OnStartupServer() {
		_slot = -1;
		_panelUp = false;
		_bots.Clear();
		_wasDead.Clear();
		_deniers.Clear();
		_tally.Reset();
		_heldSince = -1;
		HeroGuard.Forget();
		Progress.NewSession();

		LoadChoice();
		if (Practice.FirstMap) return;
		if (!Practice.Lane) { if (!Practice.Drill) TellReady(); return; } // the drills say so themselves
		Settings();
		TellReady();

		if (SelfTest != "") Set("orb_timing_debug", "1"); // the game's own account of every orb, to check ours against
		if (SelfTest is "bot" or "drillmaps") Timer.Once(5.Seconds(), () => {
			if (AddBot(_hero, You) is not { } p) { Log("TEST could not add stand-in"); return; }
			_slot = p.Controller!.Slot;
			_bots.Remove(_slot);
			StartLane();
			Drills.NextTrip();
		});
		if (SelfTest == "join") Timer.Once(5.Seconds(), () => {
			int slot = Server.CreateFakeClient("Tester");
			Log($"TEST fake player in slot {slot}");
			if (Players.FromSlot(slot) is not { } c) return;
			Join(c);
			Timer.Once(1.Seconds(), () => HeroGuard.TestSwap(c));
		});
	}

	private void Settings() {
		Bots.SetAiEnabled(true); // the drills switch it off
		Set("citadel_active_lane", ((int)_lane).ToString());
		Set("citadel_solo_bot_match", "1");
		Set("citadel_allow_duplicate_heroes", "1");
		Set("citadel_allow_purchasing_anywhere", "1");
		Set("citadel_player_spawn_time_max_respawn_time", "5");
		Set("citadel_trooper_spawn_enabled", "1");
		Set("citadel_trooper_spawn_initial", "5");
		// Keep the early-game wave pace for good, and no Urn event to pull the bots off the lane.
		Set("citadel_trooper_spawn_interval_late_time", "99999");
		Set("citadel_trooper_spawn_interval_very_late_time", "99999");
		Set("citadel_koth_enabled", "0");
	}

	internal static void TellReady() {
		if (Environment.GetEnvironmentVariable("ORB_READY_FILE") is { Length: > 0 } ready) File.WriteAllText(ready, "ready");
	}

	private static void Set(string name, string value) {
		if (!Practice.Set(name, value)) Log($"WARNING: could not set {name}");
	}

	// ─── joining and leaving ───────────────────────────────────────────────

	public override void OnClientFullConnect(ClientFullConnectEvent args) {
		if (Practice.Lane && args.Controller is { IsBot: false } player) Join(player);
	}

	private void Join(CCitadelPlayerController player) {
		if (_slot >= 0 && _slot != player.Slot) {
			Chat.PrintToChat(player, "Someone is already practising here. This is a one-player trainer.");
			return;
		}
		_slot = player.Slot;
		_panelUp = false;
		_tally.Reset();
		player.ChangeTeam(You);
		player.AssignedLane = (LaneColor)_lane;
		Practice.GiveHero(player);
		_wasDead.Add(player.Slot); // moved to the lane once the hero is in

		StartLane();
		Timer.Once(6.Seconds(), () => {
			if (!Practice.Lane || _slot != player.Slot) return;
			Say(Practice.Duel ? "1v1: just you and one bot. Win the fights and the orbs. Too easy? Type /bots hard" : "Orb Trainer: shoot the orbs. It never ends, so play as long as you like.");
			Say("Hold reload to go to the practice room.");
			Say("Type in chat:  /hero infernus   /lane left   /bots easy   /stats   /reset   /restart");
		});
	}

	private void StartLane() {
		foreach (int s in _bots.ToArray()) Server.Kick(s);
		_bots.Clear();
		Bots.SetAiEnabled(true);
		var taken = new HashSet<Heroes>();
		if (Trainee?.GetHeroPawn() is { } me) taken.Add(me.HeroID);
		if (!Practice.Duel) { AddBot(Pick(taken), You); AddBot(Pick(taken), Enemy); }
		AddBot(Pick(taken), Enemy);
		// Never touch the match clock: the game schedules waves by it, and winding it back stops them.
		Log($"lane started, bots {_difficulty}");
	}

	/// <summary>Just behind that team's guardian in the chosen lane.</summary>
	private Vector3 Spot(int team) {
		float laneX = _lane switch { LaneSide.Left => -7600, LaneSide.Right => 7600, _ => 0 };
		var guardian = Entities.All.Where(e => e.DesignerName == "npc_trooper_boss" && e.TeamNum == team).MinBy(e => Math.Abs(e.Position.X - laneX));
		if (guardian == null) { Log("WARNING: no guardian found in the lane"); return new Vector3(laneX, team == You ? -2150 : 2150, 400); }
		var spot = guardian.Position + new Vector3(0, team == You ? -350 : 350, 0);
		return (Nav.GetNearestPoint(spot, 1000f) ?? spot) + new Vector3(0, 0, 24);
	}

	private static Heroes Pick(HashSet<Heroes> taken) {
		Heroes[] simple = [Heroes.Haze, Heroes.Kelvin, Heroes.Inferno, Heroes.Forge, Heroes.Orion, Heroes.Wraith, Heroes.Gigawatt, Heroes.Warden];
		var free = simple.Where(h => !taken.Contains(h)).ToArray();
		var pick = free[Random.Shared.Next(free.Length)];
		taken.Add(pick);
		return pick;
	}

	private CCitadelPlayerPawn? AddBot(Heroes hero, int team) {
		var spot = Spot(team) + new Vector3(_bots.Count * 90 - 90, 0, 0);
		var pawn = Bots.Add(hero, team, spot, _difficulty);
		if (pawn?.Controller is not { } c) { Log($"WARNING: could not add {hero}"); return null; }
		pawn.SetBotLane((LaneColor)_lane);
		c.AssignedLane = (LaneColor)_lane;
		_bots.Add(c.Slot);
		return pawn;
	}

	public override void OnClientDisconnect(ClientDisconnectedEvent args) {
		if (!Practice.Lane) return;
		_bots.Remove(args.Slot);
		_wasDead.Remove(args.Slot);
		if (args.Slot == _slot) {
			SaveProgress();
			_slot = -1;
			foreach (int s in _bots.ToArray()) Server.Kick(s);
		}
		args.Controller?.RemoveWithPawns();
	}

	// ─── keeping it endless ────────────────────────────────────────────────

	public override HookResult OnTakeDamage(TakeDamageEvent args) => Practice.Lane &&
		args.Entity.DesignerName is "npc_trooper_boss" or "npc_boss_tier2" or "npc_boss_tier3" ? HookResult.Stop : HookResult.Continue;

	private void EverySecond() {
		if (_slot < 0 || !GameRules.IsValid) return;

		if (HeroGuard.Check(_slot)) _wasDead.Add(_slot); // back to the lane, below

		// Everyone goes straight back to the lane after dying instead of riding in from base.
		foreach (var c in Players.GetAll()) {
			if (c.GetHeroPawn() is not { } pawn) continue;
			if (pawn.Health <= 0) {
				if (_wasDead.Add(c.Slot) && Practice.Duel) { if (c.Slot == _slot) _tally.YouDied(); else _tally.EnemyDied(); Refresh(); }
			}
			else if (_wasDead.Remove(c.Slot)) pawn.Teleport(position: Spot(pawn.TeamNum));
		}

		if (++_seconds % 30 == 0) SaveProgress();
		if (SelfTest != "") LogTest();
	}

	private int _seconds;

	/// <summary>One line for this session. Only once there is something to say.</summary>
	private void SaveProgress() {
		var t = _tally;
		if (Practice.Duel) { if (t.Kills + t.Deaths > 0) Progress.Session("duel", t.Kills - t.Deaths, $"You won {t.Kills} and lost {t.Deaths}"); }
		else if (t.Denies + t.Missed >= 10 && t.DenyPercent is { } p) Progress.Session("lane", p, $"Denied {p}% and shot {t.Orbs}");
	}

	// ─── counting ──────────────────────────────────────────────────────────

	private CCitadelPlayerController? Trainee => _slot >= 0 ? Players.FromSlot(_slot) : null;

	private bool IsTrainee(CBaseEntity? pawn) =>
		pawn != null && Trainee?.GetHeroPawn() is { } mine && mine.EntityIndex == pawn.EntityIndex;

	public override void OnEntitySpawned(EntitySpawnedEvent args) => _orbs.Spawned(args.Entity); // always: orbs are made once and used again
	public override void OnEntityDeleted(EntityDeletedEvent args) => _orbs.Deleted(args.Entity);

	public override void OnProcessUsercmds(ProcessUsercmdsEvent args) { if (Practice.Lane && args.PlayerSlot == _slot) Crosshair.Read(args); }

	private void Lost(OrbResult orb) {
		var where = _standing.Ended(orb.Entity, false);
		_why = $"{(orb.Team == You ? "They denied you." : "Missed one.")} {(where == Why.Slow ? _coach.Missed(orb.Entity) : Standing.Say(where))}";
		string word = where == Why.Slow ? _coach.Word : Standing.Short(where);
		_pop = new(PlayHud.NextPop, word, PlayHud.Red, PlayHud.Why(word));
		if (SelfTest != "") Log($"TEST why {where}: {_why}");
	}

	public override void OnGameFrame(bool simulating, bool firstTick, bool lastTick) {
		if (!Practice.Lane) return;
		if (Trainee?.GetHeroPawn() is { Health: > 0 } you) {
			_coach.Watch(you, _orbs.InTheAir());
			_standing.Watch(you, _orbs.InTheAir(), () => Entities.All.Where(e => e.DesignerName == "npc_trooper" && e.Health > 0));
		}
		foreach (var orb in _orbs.Tick()) {
			if (SelfTest != "") Log($"TEST ORB {orb.Entity} {orb.End} by {orb.By} team {orb.Team}");
			if (Trainee?.GetHeroPawn() is not { } me) continue;
			if (orb.By == me.EntityIndex) { _tally.YourHit(orb.Speed); _coach.Drop(orb.Entity); _standing.Skip(orb.Entity); _why = ""; Refresh(); continue; }
			if (me.Health <= 0 || Vector3.Distance(me.Position, orb.At) > ChanceRange) { _coach.Drop(orb.Entity); _standing.Skip(orb.Entity); continue; }
			if (orb.Team == me.TeamNum) {
				if (orb.End == OrbEnd.Popped) _tally.YoursPopped();
				else if (orb.End == OrbEnd.Secured) _tally.MateSecured();
				else Lost(orb);
			}
			else if (orb.End != OrbEnd.Denied) { _tally.EnemyGotAway(popped: orb.End == OrbEnd.Popped); Lost(orb); }
			_coach.Drop(orb.Entity); _standing.Skip(orb.Entity);
			Refresh();
		}
	}

	/// <summary>Why the last orb got away. The goal is under the card for the first few seconds.</summary>
	private PlayHud.Pop? _pop;
	private float _goalUntil;

	private void Refresh() {
		if (!Practice.Lane || Trainee is not { } player || !PlayHud.Can(player)) return;
		float now = GlobalVars.CurTime;
		if (!_panelUp) { _panelUp = true; _goalUntil = now + 9; PlayHud.Forget(); }
		var t = _tally;
		(string, string, string)[] orbs = [("SHOT", $"{t.Orbs}", BeatBar.Green), ("DENIED", $"{t.Denies}", BeatBar.Cream), ("LOST", $"{t.Denied}", BeatBar.Orange)];
		PlayHud.During(player, new(Practice.Duel ? [("WON", $"{t.Kills}", BeatBar.Green), ("DOWN", $"{t.Deaths}", BeatBar.Orange), ("MISSED", $"{t.Missed}", BeatBar.Orange), .. orbs] : orbs,
			now < _goalUntil ? new(Practice.Duel ? "1V1 LANE" : "ORB LANE", "DENY THE ORANGE ONES", PlayHud.Tick.Open) : new(Practice.Duel ? "1V1 LANE" : "ORB LANE"), Pop: _pop));
	}

	[GameEventHandler("currency_denied")]
	public HookResult OnDenied(GameEvent e) {
		if (e.GetBool("is_denier") && e.GetPlayerPawn("userid") is { } denier) {
			_deniers.RemoveWhere(d => d.Tick != GlobalVars.TickCount);
			_deniers.Add((denier.EntityIndex, GlobalVars.TickCount));
		}
		if (e.GetInt("type") != (int)ECurrencyType.EGold || !IsTrainee(e.GetPlayerPawn("userid"))) return HookResult.Continue;
		if (e.GetBool("is_denier")) { _tally.YouDenied(GlobalVars.TickCount); Changed("DENY!"); }
		else { _tally.YouWereDenied(); Changed("They denied you."); }
		return HookResult.Continue;
	}

	public override void OnModifierEvent(ModifierEvent args) {
		if (!Practice.Lane || args.Caster == null) return;
		if (args.Event == EModifierEvent.BulletCreated && IsTrainee(args.Caster) && Trainee?.GetHeroPawn() is { } me) _coach.Shot(me);
		if (args.Event != EModifierEvent.OrbClaimed) return;
		_orbs.Claimed(args.Caster, deny: _deniers.Contains((args.Caster.EntityIndex, GlobalVars.TickCount)));
		if (!IsTrainee(args.Caster)) return;
		_claimsSeen++;
		int before = _tally.Orbs;
		_tally.YouClaimed(GlobalVars.TickCount);
		if (_tally.Orbs != before) Changed("Orb!");
	}

	private void Changed(string what) {
		if (Trainee is not { IsBot: false } player) return;
		if (_panelUp) Refresh();
		else Say($"{what}  Your orbs: shot {_tally.Orbs}, lost {_tally.Denied}  |  Enemy orbs: denied {_tally.Denies}, missed {_tally.Missed}");
	}

	private void OnResync(int slot) { if (slot == _slot) _panelUp = false; }

	private void Say(string text) { if (_slot >= 0) Chat.PrintToChat(_slot, text); }

	// ─── chat commands ─────────────────────────────────────────────────────

	[Command("stats", Description = "Everything counted so far, in words", ChatOnly = true)]
	public void CmdStats(CCitadelPlayerController caller) {
		if (!Practice.Lane) return;
		var t = _tally;
		Say($"Your orbs: you shot {t.Orbs}, your teammate shot {t.MateShot}, {t.Popped} popped (still paid you), {t.Denied} were denied.");
		Say($"Enemy orbs: you denied {t.Denies}, missed {t.Missed} ({t.MissedShot} they shot, {t.MissedPopped} popped and paid them).");
		if (t.DenyPercent is { } p) Say($"You denied {p}% of the enemy orbs you had a chance at.");
		if (t.Speed is { } s) Say($"You hit an orb {s:F2} seconds after it can be shot, on average.");
	}

	[Command("reset", Description = "Set all counters back to zero", ChatOnly = true)]
	public void CmdReset(CCitadelPlayerController caller) {
		if (!Practice.Lane) return;
		_tally.Reset(); _coach.Restart(); _why = "";
		Changed("Counters reset.");
	}

	[Command("restart", Description = "Start the whole lane again from the beginning", ChatOnly = true)]
	public void CmdRestart(CCitadelPlayerController caller) { if (Practice.Lane) Practice.Go(Practice.Mode); }

	[Command("bots", Description = "Bot skill: /bots easy, medium or hard", ChatOnly = true)]
	public void CmdBots(CCitadelPlayerController caller, string level) {
		if (!Practice.Lane) return;
		if (!Enum.TryParse<BotDifficulty>(level, true, out var d) || !Enum.IsDefined(d)) { Say("Type /bots easy, /bots medium or /bots hard."); return; }
		_difficulty = d;
		StartLane();
		Say($"Bots are now {level.ToLowerInvariant()}.");
	}

	[Command("hero", Description = "Change hero: /hero infernus", ChatOnly = true)]
	public void CmdHero(CCitadelPlayerController caller, params string[] name) {
		if (caller.Slot != _slot && Practice.Lane) return;
		if (FindHero(string.Join(' ', name)) is not { } hero) { Chat.PrintToChat(caller, "I don't know that hero. Try the name as the game spells it, like /hero infernus."); return; }
		if (Practice.Lane) _wasDead.Add(_slot);
		ChooseHero(caller, hero);
	}

	private static Heroes? FindHero(string text) {
		static string Plain(string s) => new(s.Where(char.IsLetterOrDigit).Select(char.ToLowerInvariant).ToArray());
		string want = Plain(text);
		if (want == "") return null;
		var all = Enum.GetValues<Heroes>().Where(h => h.GetHeroData()?.AvailableInGame == true).ToArray();
		bool Match(Heroes h, Func<string, bool> test) => test(Plain(h.ToDisplayName())) || test(Plain(h.ToString()));
		foreach (Func<string, bool> test in new Func<string, bool>[] { s => s == want, s => s.StartsWith(want), s => s.Contains(want) })
			foreach (var h in all) if (Match(h, test)) return h;
		return null;
	}

	[Command("lane", Description = "Change lane: /lane left, middle or right", ChatOnly = true)]
	public void CmdLane(CCitadelPlayerController caller, string side) {
		if (caller.Slot != _slot) return;
		if (!Enum.TryParse<LaneSide>(side, true, out var lane) || !Enum.IsDefined(lane)) { Say("Type /lane left, /lane middle or /lane right."); return; }
		ChangeLane(lane);
	}

	private void ChangeLane(LaneSide lane) {
		_lane = lane;
		SaveChoice();
		Set("citadel_active_lane", ((int)lane).ToString());
		if (Trainee is { } me) { me.AssignedLane = (LaneColor)lane; me.GetHeroPawn()?.Teleport(position: Spot(You)); }
		StartLane();
		Say($"Now in the {lane.ToString().ToLowerInvariant()} lane. The next wave is on its way.");
	}

	private void LoadChoice() {
		try {
			var parts = File.ReadAllText(ChoiceFile).Trim().Split(',');
			if (Enum.TryParse<Heroes>(parts[0], out var hero) && hero.GetHeroData()?.AvailableInGame == true) PickedHero = _hero = hero;
			if (parts.Length > 1 && Enum.TryParse<LaneSide>(parts[1], out var lane) && Enum.IsDefined(lane)) _lane = lane;
		} catch (IOException) { }
		Log($"hero {_hero}, lane {_lane}");
	}

	private void SaveChoice() {
		try { File.WriteAllText(ChoiceFile, $"{_hero},{_lane}"); } catch (IOException e) { Log($"could not save your pick: {e.Message}"); }
	}

	// ─── unattended test output, read by tests\run-tests.ps1 ───────────────

	private int _testSeconds;
	private void LogTest() {
		_testSeconds++;
		if (SelfTest == "join" && _testSeconds == 15) { Log("TEST switching bots to hard"); _difficulty = BotDifficulty.Hard; StartLane(); }
		if (SelfTest == "join" && _testSeconds == 18) { Log("TEST changing lane"); ChangeLane(LaneSide.Right); }
		if (SelfTest == "join" && _testSeconds == 45) {
			Log("TEST player leaves");
			Server.Kick(_slot);
			Timer.Once(3.Seconds(), () => Log($"TEST after leaving: players={Players.GetAll().Count()} bots={_bots.Count} slot={_slot}"));
			return;
		}
		if (_testSeconds % 2 != 0) return;
		string where = string.Join(' ', Players.GetAll().Select(c => c.GetHeroPawn()).OfType<CCitadelPlayerPawn>().Select(x => $"{x.Position.X:F0}:{x.Position.Y:F0}"));
		var troopers = Entities.All.Where(e => e.DesignerName == "npc_trooper").Select(e => e.As<CNPC_Trooper>()).OfType<CNPC_Trooper>().Where(n => !n.IsDormant && n.Health > 0).ToArray();
		string bosses = string.Join('/', Entities.All.Where(e => e.DesignerName == "npc_trooper_boss" && Math.Abs(e.Position.X - Spot(You).X) < 1300).Select(e => e.Health));
		var t = Trainee; var p = t?.GetHeroPawn();
		var all = Players.GetAll().Select(c => c.GetHeroPawn()).OfType<CCitadelPlayerPawn>().ToArray();
		Log($"TEST orbs={_tally.Orbs} denies={_tally.Denies} denied={_tally.Denied} claims={_claimsSeen} gameDenies={t?.PlayerDataGlobal.Denies} " +
			$"kills={_tally.Kills} deaths={_tally.Deaths} popped={_tally.Popped} mate={_tally.MateShot} missed={_tally.MissedShot}+{_tally.MissedPopped} percent={_tally.DenyPercent} speed={_tally.Speed:F2} " +
			$"clock={GameRules.GameClock:F0} lane={_lane} at=[{where}] state={GameRules.GameState} mine={all.Count(x => x.TeamNum == You)} enemy={all.Count(x => x.TeamNum == Enemy)} " +
			$"troopers={troopers.Count(x => x.TeamNum == You)}v{troopers.Count(x => x.TeamNum == Enemy)} trooperHp={(troopers.Length > 0 ? troopers.Max(x => x.MaxHealth) : 0)} guardians={bosses} hero={p?.HeroID} hp={p?.Health} pos={p?.Position} heroFind={FindHero("infernus")}/{FindHero("grey talon")}/{FindHero("zzz")}");
	}
}
