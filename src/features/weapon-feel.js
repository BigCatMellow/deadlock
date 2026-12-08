/* Gun profile (duma). How each hero's gun operates, in plain labels that need no other game.
   Fires and Magazine come from the app's weapon data; Range, Aiming and Rhythm are editorial
   judgements from the weapon notes and may change with patches.
   Loaded before the app script; the app reads window.WEAPON_FEEL. */
(() => {
  'use strict';
  const F = (fires, range, aim, rhythm, tip) => ({ fires, range, aim, rhythm, tip });
  const heroes = {
    'abrams':        F('Spread', 'Close', 'Point and shoot', 'Slow, heavy hits', "Get right on top of them; it does almost nothing at range."),
    'apollo':        F('Spread', 'Close', 'Point and shoot', 'Steady', 'Fire between ability combos at close range.'),
    'baba':          F('Splash', 'Mid', 'Arcs down', 'Slow, heavy hits', 'Lob shots into groups from a safe spot.'),
    'bebop':         F('Beam', 'Close', 'Hold on target', 'Constant', 'Hold the trigger and keep the beam glued to them.'),
    'billy':         F('Full auto', 'Close', 'Point and shoot', 'Fast, light hits', 'Get in their face and hold the trigger.'),
    'calico':        F('Spread', 'Close', 'Point and shoot', 'Fast, light hits', 'Quick in-and-out blasts of pellets.'),
    'celeste':       F('Single shots', 'Mid', 'Lead your shots', 'Steady', 'Slow shots you lead; trick angles pay off.'),
    'deadman-danny': F('Splash', 'Mid', 'Lead your shots', 'Slow, heavy hits', 'Aim at feet and walls for splash damage.'),
    'drifter':       F('Spread', 'Close', 'Point and shoot', 'Slow, heavy hits', 'Get close, then unload.'),
    'dynamo':        F('Single shots', 'Mid', 'Lead your shots', 'Steady', 'A light sidearm; your abilities do most of the work.'),
    'graves':        F('Beam', 'Close', 'Hold on target', 'Constant', 'Short-range energy; stay close and on target.'),
    'grey-talon':    F('Single shots', 'Long', 'Arcs down', 'Slow, heavy hits', 'Arrows drop; aim above and ahead of moving targets.'),
    'haze':          F('Full auto', 'Close', 'Point and shoot', 'Fast, light hits', 'Two guns at once; spray while strafing.'),
    'holliday':      F('Single shots', 'Mid', 'Point and shoot', 'Slow, heavy hits', 'A six-shooter: make every shot count.'),
    'infernus':      F('Full auto', 'Mid', 'Point and shoot', 'Fast, light hits', 'The burn does the damage; keep tagging them.'),
    'ivy':           F('Full auto', 'Mid', 'Point and shoot', 'Fast, light hits', 'Easy, forgiving spray at short to mid range.'),
    'kelvin':        F('Single shots', 'Mid', 'Lead your shots', 'Steady', 'Heavy shots with travel time; lead your target.'),
    'lady-geist':    F('Single shots', 'Mid', 'Point and shoot', 'Slow, heavy hits', 'Small magazine; every shot hurts.'),
    'lash':          F('Bursts', 'Mid', 'Point and shoot', 'Steady', '3-shot bursts; land the whole burst on the head.'),
    'mcginnis':      F('Full auto', 'Mid', 'Point and shoot', 'Fast, light hits', 'It spins up: start firing early and hold the trigger.'),
    'mina':          F('Single shots', 'Mid', 'Point and shoot', 'Fast, light hits', 'Quick, light shots that feed your Spirit damage.'),
    'mirage':        F('Single shots', 'Long', 'Point and shoot', 'Slow, heavy hits', 'A pistol that hits like a rifle when you aim for the head.'),
    'mo-krill':      F('Spread', 'Close', 'Point and shoot', 'Fast, light hits', 'A fully automatic shotgun; keep the pellets flying.'),
    'nurse-harrow':  F('Single shots', 'Mid', 'Lead your shots', 'Steady', 'Darts travel to the target; lead a little.'),
    'paige':         F('Single shots', 'Mid', 'Lead your shots', 'Steady', 'Steady shots while you buff and shield the team.'),
    'paradox':       F('Bursts', 'Mid', 'Point and shoot', 'Steady', 'Long 5-shot bursts; keep your aim on them the whole time.'),
    'pocket':        F('Spread', 'Close', 'Point and shoot', 'Slow, heavy hits', 'Dart in, blast, dart out.'),
    'rat-king':      F('Spread', 'Close', 'Point and shoot', 'Steady', 'Heavy spread fire for close pressure.'),
    'rem':           F('Single shots', 'Mid', 'Lead your shots', 'Steady', 'Odd, slow shots; you pick him for the utility.'),
    'seven':         F('Bursts', 'Mid', 'Point and shoot', 'Steady', '3-shot bursts that also zap enemies near your target.'),
    'shiv':          F('Spread', 'Close', 'Point and shoot', 'Slow, heavy hits', 'A brawler shotgun for close, aggressive fights.'),
    'silver':        F('Spread', 'Mid', 'Point and shoot', 'Slow, heavy hits', 'A tight spread that reaches further than most shotguns.'),
    'sinclair':      F('Bursts', 'Mid', 'Lead your shots', 'Steady', 'Short 2-shot bursts of slightly slower shots.'),
    'solomon':       F('Splash', 'Mid', 'Arcs down', 'Slow, heavy hits', 'Lob explosives and bounce them around corners.'),
    'the-doorman':   F('Single shots', 'Mid', 'Point and shoot', 'Slow, heavy hits', 'Only 8 shots; make each one count.'),
    'venator':       F('Full auto', 'Mid', 'Lead your shots', 'Steady', 'Automatic bolts with a little travel time.'),
    'victor':        F('Full auto', 'Close', 'Lead your shots', 'Steady', 'A stream of small projectiles up close.'),
    'vindicta':      F('Single shots', 'Long', 'Point and shoot', 'Slow, heavy hits', "Patient long-range shots; wait for the headshot."),
    'violet':        F('Single shots', 'Long', 'Lead your shots', 'Slow, heavy hits', 'Accurate shots with a little travel time.'),
    'viscous':       F('Splash', 'Mid', 'Lead your shots', 'Steady', 'Gooey shots with messy splash damage.'),
    'vyper':         F('Full auto', 'Close', 'Point and shoot', 'Fast, light hits', 'Shreds up close, but empties fast.'),
    'warden':        F('Full auto', 'Mid', 'Point and shoot', 'Steady', 'Hard hits and a small magazine; pace your fire.'),
    'wraith':        F('Full auto', 'Mid', 'Point and shoot', 'Fast, light hits', 'Huge magazine; just keep shooting.'),
    'yamato':        F('Spread', 'Close', 'Point and shoot', 'Steady', 'Throws a fan of blades; best up close.')
  };
  // Filter fields, in card order. Values listed in display order.
  const fields = [
    { key: 'fires',  label: 'Fires',    values: ['Single shots', 'Bursts', 'Full auto', 'Beam', 'Spread', 'Splash'] },
    { key: 'range',  label: 'Range',    values: ['Close', 'Mid', 'Long'] },
    { key: 'aim',    label: 'Aiming',   values: ['Point and shoot', 'Lead your shots', 'Arcs down', 'Hold on target'] },
    { key: 'mag',    label: 'Magazine', values: ['Small', 'Medium', 'Huge'] },
    { key: 'rhythm', label: 'Rhythm',   values: ['Slow, heavy hits', 'Steady', 'Fast, light hits', 'Constant'] }
  ];
  const magSize = n => (n < 12 ? 'Small' : n >= 40 ? 'Huge' : 'Medium');
  // Full profile for a hero object from the app data (adds magazine from its real size).
  const profile = h => { const g = heroes[h.id]; return g ? { ...g, mag: magSize(h.mag) } : null; };
  window.WEAPON_FEEL = { heroes, fields, profile, magSize };
})();
