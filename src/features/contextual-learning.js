/* Contextual learning. Additive, offline, no game-state changes. */
(() => {
  'use strict';
  const terms = {
    'Gun terms': ['Firing pattern, range, aiming, magazine size and rhythm describe how a gun handles. These are useful comparisons, not a rating of the hero’s strength.', 'For example, a burst rifle fires several shots together; a full-auto gun keeps firing while you hold the trigger.'],
    'Build mix': ["A suggested balance between stronger gun attacks, staying alive, and improving your special abilities.","For example, 30% Weapon, 55% Vitality and 15% Spirit means choose defensive upgrades more often. These are not damage percentages, a fixed budget or a required purchase order."],
    'Weapon': ["Orange items mainly help you deal damage by shooting enemies. They can make bullets hit harder, let you shoot faster, or reduce the time you spend reloading.","Choose these items when you want to rely more on your gun. Some orange items also provide other benefits."],
    'Vitality': ["Green items mainly help you stay alive. They can let you take more damage, recover lost health, or escape dangerous fights.","Choose these items when you die too quickly or need to stay in a fight longer. Some green items also provide other benefits."],
    'Spirit': ["Purple items mainly improve your hero’s special abilities, such as attacks, healing or effects that stop enemies. They can make these abilities stronger, last longer, or become ready to use sooner.","For example, choose these items to make Wraith’s card attacks more effective, or to use a special ability more often. Some purple items also provide other benefits."],
    'Spirit Power': ["A number that increases the strength of certain special abilities and other effects. The game specifies which effects benefit from it.","For example, an ability may deal more damage or restore more health as this number increases. Check each ability description."],
    'Spirit scaling': ["How much an ability changes when you increase the stat called Spirit Power.","If a damage effect gains 0.5 damage per point of Spirit Power, 20 extra points add 10 damage. This is an example, not an actual hero value."],
    'Spirit damage': ["A type of damage, separate from bullet damage. Many special abilities deal this type, but not all do.","An enemy’s protection against this damage type can reduce its effect. Increasing Spirit Power does not automatically increase all damage of this type."],
    'Bullet resistance': ["Protection that reduces the damage you take from enemy bullets and other attacks of the same damage type.","Choose it when enemies do most of their damage by shooting you."],
    'Spirit resistance': ["Protection against the type of damage dealt by many special abilities, rather than ordinary bullet damage.","Choose it when enemy ability attacks are your main problem. Check the damage type of the attacks that hurt you."],
    'Resistance shred': ["An effect that reduces an enemy’s protection against a specific type of damage.","If an enemy has strong protection against bullets, reducing that protection can make your gun attacks deal more damage."],
    'Resistance': ["Protection that reduces the damage you take from a particular type of attack.","Check whether an upgrade protects you against bullets or the damage dealt by many special abilities."],
    'Health': ["The amount of damage you can still take before dying, if no other effects intervene.","If you have 300 health remaining and take 100 damage after protection, you have 200 left."],
    'Regeneration': ["Restores lost health gradually rather than all at once.","Recover between fights instead of needing an immediate heal."],
    'Lifesteal': ["Gives you back some lost health when you damage an enemy.","For example, if an effect returns 10% of eligible damage as health, 100 damage restores 10 health. Check which attacks count."],
    'Sustain': ["How well you can keep fighting or recover without returning to safety.","Items that restore lost health or help you take less damage can keep you in a fight longer."],
    'Barrier': ['Temporary protection that absorbs eligible damage.','Check the barrier type, amount and duration.'],
    'Anti-heal': ['Reduces the health an enemy can recover.','Use it against enemies with strong healing.'],
    'Cooldown reduction': ["Shortens the wait before you can use certain special abilities or items again.","If an ability normally takes 20 seconds to become ready, a shorter wait lets you use it more often."],
    'Cooldown': ['The time before you can use an ability or item again.','Keep an escape ability ready when you enter a dangerous fight.'],
    'Charges': ["Extra uses of an ability that you can store until you need them.","An ability with two available uses may let you activate it twice before you must wait for another use."],
    'Duration': ["How long an effect continues after it starts.","An effect that lasts 6 seconds instead of 4 can protect you for 2 extra seconds."],
    'Crowd control': ["Effects that stop or limit what an enemy can do, such as moving, attacking or using abilities.","Slow an enemy who is trying to run away so your team can catch them."],
    'CC': ["A short name for effects that stop or limit what an enemy can do, such as moving or using abilities.","For example, stop an enemy from moving so your teammate can escape."],
    'Stun': ['Temporarily prevents a target from acting.','Use it to interrupt an enemy at an important moment.'],
    'Slow': ['Reduces movement speed or another speed specified by the effect.','A movement slow makes it harder to escape.'],
    'Silence': ['Prevents the use of affected abilities for a short time.','Check the effect tooltip for its restrictions.'],
    'Debuff': ['A harmful effect applied to a target.','A slow or reduced resistance is a debuff.'],
    'Buff': ['A beneficial effect applied to a target.','A temporary increase in movement speed is a buff.'],
    'Cleanse': ["Removes certain harmful effects that an enemy has applied to you or an ally.","For example, an item might remove a movement slow. Check which effects it can remove."],
    'Proc': ["An automatic effect that starts when something specific happens.","For example, an item may deal extra damage when a bullet hits an enemy."],
    'On-hit': ["An extra effect that happens when an attack connects with a target.","For example, a bullet may also slow the enemy it hits. Check which attacks count."],
    'Active item': ['An item with an effect you activate yourself.','Put the item on a key you can reach during combat.'],
    'Passive': ['An effect that works automatically when its conditions are met.','You do not need a separate activation key.'],
    'Synergy': ['Two effects that work well together.','Faster fire can help an effect that triggers on eligible bullet hits.'],
    'Tier': ["A group of items at a particular upgrade level. Higher groups generally cost more in standard matches.","An inexpensive item that solves your immediate problem may be better than a more expensive one."],
    'Souls': ["The currency you earn and spend on upgrades in standard matches.","Use the currency you earn during a match to buy items that help your hero."],
    'Farm': ['Earn resources from non-player enemies and other sources.','Clear available enemies when it is safe to do so.'],
    'Lane': ['A route through the map where teams fight and advance.','Protect friendly objectives and push when it is safe.'],
    'Gank': ['An unexpected attack on an enemy, often with teammates.','Leave your usual position to help create a local advantage.'],
    'Rotate': ['Move to a different area to help your team.','Leave a lane when another objective or fight needs you.'],
    'Power spike': ['A point when an upgrade makes you substantially stronger.','Look for a safe fight after you obtain an important item.'],
    'Peeling': ['Protect a teammate by disrupting enemies that attack them.','Slow a pursuer so your teammate can escape.'],
    'Zoning': ['Make an area dangerous so enemies avoid it.','Use abilities to protect a route or restrict an enemy’s movement.'],
    'Tank / brawler': ["A hero who can fight near enemies and survive pressure from their attacks.","Stay close to the enemy when your protection and special abilities are ready."],
    'Control': ["A way of playing that limits where enemies can move or what they can do.","Block an escape route or stop an enemy from attacking a teammate."],
    'Gunplay': ["A way of playing that relies on shooting enemies and managing your ammunition.","Choose good positions, aim accurately and reload when it is safe."],
    'Precision': ['A playstyle that rewards accurate shots.','Take time to aim when the weapon rewards accuracy.'],
    'Support': ["A way of playing that focuses on helping teammates survive or defeat enemies.","Restore a teammate’s health, protect them from damage or stop enemies from reaching them."],
    'Healing': ["Gives back health that you or a teammate have lost.","Use it after taking damage, before another enemy attack can defeat you."],
    'Mobility': ["How easily a hero can reach a different position or escape danger.","Use fast movement to get behind cover, reach a fight or avoid an attack."],
    'Area damage': ["An attack that can hurt several enemies near the same location.","Aim at a group of enemies instead of trying to hit each one separately."],
    'Stamina': ["A limited supply of energy used for certain movement actions, such as dashing.","Keep some available so you can move away from danger."],
    'Parry': ['A defensive action used against eligible melee attacks.','Time it to meet an incoming melee attack.'],
    'Ultimate': ['A hero’s fourth core ability.','Plan important fights around its availability.'],
    'DPS': ['Damage per second.','This is a rate, not the total damage from one attack.'],
    'Fire rate': ["How many shots a gun can fire in a given amount of time.","Shooting more often may increase the damage you deal if your shots hit."],
    'RPM': ["The number of rounds, or shots, a gun can fire in one minute.","A gun rated at 600 RPM fires 10 rounds per second while firing continuously. This does not include time spent reloading."],
    'Magazine': ["The supply of ammunition in your gun before you need to reload.","A gun with 30 rounds can fire those rounds before it needs more ammunition."],
    'Burst': ['Several rounds fired in a short group.','Keep your aim on the target until the burst ends.'],
    'Full auto': ['The gun continues firing while you hold the trigger.','Track the target while you shoot.'],
    'Single shots': ["The gun releases one shot at a time instead of a group of shots.","Aim each shot carefully."],
    'Spread': ['The weapon fires multiple pellets or shots across an area.','Move closer if too many pellets miss.'],
    'Beam': ["An attack that sends a stream of energy toward the enemy instead of separate ordinary shots.","Keep your aim on the enemy while the attack continues."],
    'Splash': ['A shot can damage targets near its impact point.','Aim near groups or use surfaces when the weapon allows it.'],
    'Falloff': ['Damage can decrease at longer distances.','Move closer if distance reduces your weapon damage.'],
    'Projectile speed': ['How fast a shot travels.','Slow projectiles may need you to aim ahead of a moving target.'],
    'Lead your shots': ['Aim ahead of a moving target.','Allow time for your projectile to reach the target.'],
    'Arcs down': ['The shot travels in a curved path.','Aim higher when a distant target requires it.'],
    'Point and shoot': ['Aim directly at the target in ordinary situations.','This is a companion label, not a claim that all shots have no travel time.'],
    'Hold on target': ['Keep your aim on the target while firing.','Follow enemy movement instead of making a single shot.'],
    'Fires': ['How the gun releases shots.','Examples: single shots, bursts, full auto and spread.'],
    'Range': ["How far away an enemy can be while your gun is still useful.","Close, mid and long describe general distances, not exact limits."],
    'Aiming': ["Where you need to point the gun to hit an enemy.","Some shots take time to reach the enemy. Point ahead of a moving enemy so the shot reaches them."],
    'Rhythm': ['The pattern of shots and pauses.','A slow heavy gun rewards different timing than a fast light gun.'],
    'Close range': ['A gun that generally works best near an enemy.','This is an editorial label, not an exact distance.'],
    'Mid range': ['A gun that generally works well at moderate distance.','This is an editorial label, not an exact distance.'],
    'Long range': ['A gun that generally works well from farther away.','This is an editorial label, not an exact distance.'],
    'Fast, light hits': ['Many shots with relatively small individual impacts.','Keep aim on the enemy across several shots.'],
    'Slow, heavy hits': ['Fewer shots with relatively large individual impacts.','Make each shot count.'],
    'Steady': ["Shots come at a regular pace.","Learn the timing and keep your aim on the enemy."],
    'Constant': ["The attack can keep applying pressure without separate groups of shots.","Keep the attack on the enemy as long as it is safe."],
    'Street Brawl': ['A mode with item choices offered during a match.','Select from the actual items the game offers.'],
    'Draft': ['Choose an item from the available offers.','Compare the choices with your hero, needs and items you own.'],
    'Heuristic': ["An estimate made using rules, not a result measured in actual matches.","The companion compares items with your hero and current needs. Its score does not predict your chance of winning."],
    'Build': ['The items and upgrade choices that shape how you play a hero.','Change your choices when the enemy team creates a different problem.'],
    'Hybrid': ["An upgrade plan that balances shooting, survival and special abilities instead of focusing on just one.","Choose a mix of orange, green and purple items according to what you need in the fight."],
    'Combat loop': ['The actions you repeat during fights.','For example, shoot, use an ability, then move to safety.'],
    'Matchup': ["How well your hero or team can deal with the specific enemies you are fighting.","If enemies recover health quickly, choose an item that reduces their healing."],
    'Utility': ["Help that does not depend on dealing more damage.","For example, help a teammate escape, reach a better position or stop an enemy from moving."]
  };
  const aliases = {'anti heal':'Anti-heal','antiheal':'Anti-heal','on hit':'On-hit','lifesteal':'Lifesteal','burst fire':'Burst','bursts':'Burst','mag':'Magazine','aoe':'Area damage','area of effect':'Area damage','shred':'Resistance shred','brawler':'Tank / brawler','tank':'Tank / brawler','peel':'Peeling','rotate':'Rotate','rotations':'Rotate','farming':'Farm','firing rate':'Fire rate','rounds per minute':'RPM','crowd control cleanse debuff':'Cleanse','build distribution':'Build mix','best heuristic fit':'Heuristic'};
  const names = new Map(Object.keys(terms).map(k => [k.toLowerCase(), k]));
  Object.entries(aliases).forEach(([k,v]) => names.set(k,v));
  const regex = new RegExp('\\b(?:'+[...names.keys()].sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')).join('|')+')\\b','gi');
  const match = s => [...new Set([...String(s).matchAll(regex)].map(m=>names.get(m[0].toLowerCase())))];
  const make = (tag, cls, value) => {
    const el = document.createElement(tag);
    el.dataset.fx = 'learning'; el.className = cls || '';
    if (value !== undefined) el.textContent = value;
    return el;
  };
  let mode = 'standard';
  try { const saved = localStorage.getItem('deadlock-learning-mode'); if (['beginner','standard','compact'].includes(saved)) mode=saved; } catch {}
  const style = make('style');
  style.textContent = '.dl-help{display:inline-flex;align-items:center;gap:4px;vertical-align:middle;flex-wrap:wrap}.dl-help-btn{font:inherit;font-size:.75rem;padding:1px 5px;margin:0 2px;border:1px solid var(--line);border-radius:5px;background:var(--surface2);color:var(--fg);cursor:help;line-height:1.5}.dl-help-btn:hover,.dl-help-btn:focus-visible{border-color:var(--accent);outline:2px solid var(--accent);outline-offset:2px}.dl-help-group{display:flex;flex-wrap:wrap;gap:3px;margin:4px 0;color:var(--muted)}.dl-help-note{font-size:.83rem;color:var(--muted);margin:5px 0}.dl-help-dialog{max-width:min(680px,94vw);max-height:85vh;overflow:auto;background:var(--surface);color:var(--fg);border:1px solid var(--line);border-radius:12px;padding:20px}.dl-help-dialog::backdrop{background:#0008}.dl-help-dialog input{width:100%;margin:8px 0}.dl-help-dialog h3{margin:12px 0 2px}.dl-help-dialog p{margin:3px 0 10px}.dl-help-tooltip{position:fixed;z-index:10000;max-width:min(320px,90vw);background:var(--surface);color:var(--fg);border:1px solid var(--accent);padding:9px 12px;border-radius:8px;box-shadow:var(--shadow);font-size:.83rem;pointer-events:none}.dl-help-tooltip[hidden]{display:none!important}.dl-help-dialog .dl-help-list{display:grid;gap:8px}.dl-help-dialog .dl-help-entry{border-top:1px solid var(--line);padding:5px 0}.dl-help-dialog .dl-help-entry p{margin:3px 0}.dl-help-dialog .dl-help-example{color:var(--muted)}.dl-help-mode{margin:8px 0}.dl-help-score{font-weight:600;color:var(--accent)}@media print{[data-fx="learning"]{display:none!important}}';
  style.textContent += '.dl-help-btn{min-height:0!important;min-width:0!important;border:0;background:none;padding:0 2px;margin:0;color:var(--accent);text-decoration:underline dotted;text-underline-offset:3px;font-size:inherit;line-height:inherit}.dl-help-btn:hover{background:none}.dl-help-group{display:inline;gap:0;margin:0 0 0 5px}.dl-help-group .dl-help-btn{font-size:.8em}[data-learning-key]{cursor:help;text-decoration:underline dotted;text-underline-offset:3px}[data-learning-key]:focus-visible{outline:2px solid var(--accent);outline-offset:3px;border-radius:2px}.bar[data-learning-key]{text-decoration:none}.bar[data-learning-key]:hover{outline:1px solid var(--accent)}.dl-help-note{margin:5px 0}';
  document.head.append(style);
  const tip=make('div','dl-help-tooltip'); tip.hidden=true; tip.setAttribute('aria-hidden','true'); document.body.append(tip);
  const dialog=make('dialog','dl-help-dialog'); dialog.setAttribute('aria-label','Deadlock learning help'); document.body.append(dialog);
  let currentTrigger=null;
  function hideTip(){tip.hidden=true}
  function showTip(btn, key){
    if(dialog.open || !btn.isConnected) return;
    tip.textContent=key+': '+terms[key][0]; tip.hidden=false;
    const r=btn.getBoundingClientRect(), t=tip.getBoundingClientRect();
    tip.style.left=Math.max(8,Math.min(r.left,window.innerWidth-t.width-8))+'px';
    tip.style.top=(r.bottom+t.height+8<=window.innerHeight?r.bottom+6:Math.max(8,r.top-t.height-6))+'px';
  }
  style.textContent += '.dl-block-help{display:inline-flex!important;align-items:center;min-height:40px!important;padding:4px 8px!important;border:1px solid var(--line)!important;border-radius:6px!important;text-decoration:none!important;margin:4px 0!important;font-size:.78rem!important}';
  function entry(key){
    const box=make('div','dl-help-entry');
    box.append(make('h3','',key),make('p','',terms[key][0]),make('p','dl-help-example',terms[key][1]));
    return box;
  }
  function setLearningMode(value){
    if(!['beginner','standard','compact'].includes(value))return;
    mode=value;try{localStorage.setItem('deadlock-learning-mode',mode)}catch{}
    document.querySelectorAll('[data-learning-inline]').forEach(x=>x.remove());clearLabels();scan();
  }
  window.companionLearning={get:()=>mode,set:setLearningMode,open:trigger=>openHelp(null,trigger),openTerm:(key,trigger)=>openHelp(terms[key]?key:null,trigger),search:q=>Object.keys(terms).filter(k=>String(q).toLowerCase().split(/\s+/).filter(Boolean).every(w=>[k,...terms[k]].join(' ').toLowerCase().includes(w))).map(k=>({name:k,description:terms[k][0]}))};
  function openHelp(key, trigger){
    hideTip(); currentTrigger=trigger; dialog.replaceChildren();
    const header=make('div','dialog-head'), title=make('h2','',key||'Deadlock glossary'), close=make('button','','Close'); close.type='button'; close.addEventListener('click',()=>dialog.close()); header.append(title,close); dialog.append(header);
    if(key){
      dialog.append(make('p','',terms[key][0]),make('h3','','In practice'),make('p','',terms[key][1]));
      if(key==='Build mix')for(const category of ['Weapon','Vitality','Spirit'])dialog.append(entry(category));
      if(key==='Gun terms')for(const field of ['Fires','Range','Aiming','Magazine','Rhythm'])dialog.append(entry(field));
      if(['Fires','Range','Aiming','Magazine','Rhythm'].includes(key)){
        const fieldTerms={Fires:['Full auto','Single shots','Burst','Spread','Beam','Splash'],Range:['Close range','Mid range','Long range','Falloff'],Aiming:['Point and shoot','Lead your shots','Arcs down','Hold on target'],Magazine:[],Rhythm:['Fast, light hits','Slow, heavy hits','Steady','Constant']};
        for(const name of fieldTerms[key])dialog.append(entry(name));
      }
      const all=make('button','','Open full glossary'); all.type='button'; all.onclick=()=>openHelp(null,trigger); dialog.append(all);
    }else{
      dialog.append(make('p','','Search for a game term. The definitions explain general mechanics; check current game tooltips for exact values.'));
      const label=make('label','dl-help-mode','Explanation level: '), select=make('select'); select.setAttribute('aria-label','Explanation level');
      for(const [v,t] of [['beginner','Beginner — extra guidance'],['standard','Standard — help on demand'],['compact','Compact — glossary only']]){const o=make('option','',t);o.value=v;select.append(o)} select.value=mode;
      select.onchange=()=>setLearningMode(select.value); label.append(select);dialog.append(label);
      const search=make('input');search.type='search';search.placeholder='Search terms or definitions';search.setAttribute('aria-label','Search glossary');const list=make('div','dl-help-list');dialog.append(search,list);
      const render=()=>{let q=search.value.trim().toLowerCase();let keys=Object.keys(terms).sort().filter(k=>[k,...terms[k],...[...names].filter(x=>x[1]===k).map(x=>x[0])].join(' ').toLowerCase().includes(q));list.replaceChildren(...(keys.length?keys.map(entry):[make('p','','No matching terms.')]))};search.oninput=render;render();
    }
    if(!dialog.open)dialog.showModal(); (dialog.querySelector('input')||close).focus();
  }
  dialog.addEventListener('close',()=>{if(currentTrigger?.isConnected)currentTrigger.focus();currentTrigger=null});
  function btn(key,label){
    const b=make('button','dl-help-btn',label||key);b.type='button';
    b.setAttribute('aria-label',key+': '+terms[key][0]+' Open explanation.');
    b.addEventListener('pointerenter',()=>showTip(b,key));b.addEventListener('pointerleave',hideTip);
    b.addEventListener('focus',()=>showTip(b,key));b.addEventListener('blur',hideTip);
    b.addEventListener('click',()=>openHelp(key,b));return b;
  }
  // The existing label is the help target. Never add a duplicate label or '?'.
  // Preserve native filter actions; only enhance their hover descriptions.
  function mark(el,key){
    if(!terms[key])return;
    if(!el.hasAttribute('data-learning-key')){
      el.dataset.learningRole=el.getAttribute('role')||'';
      el.dataset.learningTab=el.getAttribute('tabindex')||'';
      el.dataset.learningAria=el.getAttribute('aria-label')||'';
    }
    el.dataset.learningKey=key;
    el.setAttribute('role','button');el.tabIndex=0;
    el.setAttribute('aria-label',(el.dataset.learningAria||el.textContent.trim())+'. '+terms[key][0]+' Open explanation.');
  }
  function clearLabels(){
    for(const el of document.querySelectorAll('[data-learning-key]')){
      for(const [attr,value] of [['role',el.dataset.learningRole],['tabindex',el.dataset.learningTab],['aria-label',el.dataset.learningAria]]){if(value)el.setAttribute(attr,value);else el.removeAttribute(attr)}
      for(const name of ['learningKey','learningRole','learningTab','learningAria'])delete el.dataset[name];
    }
    for(const el of document.querySelectorAll('[data-learning-original-title]')){
      if(el.dataset.learningOriginalTitle)el.title=el.dataset.learningOriginalTitle;else el.removeAttribute('title');
      delete el.dataset.learningOriginalTitle;
    }
  }
  function describe(el,description){
    if(!el.hasAttribute('data-learning-original-title'))el.dataset.learningOriginalTitle=el.getAttribute('title')||'';
    el.title=description+(el.dataset.learningOriginalTitle?' · '+el.dataset.learningOriginalTitle:'');
  }
  function helpTarget(e){return e.target.closest?.('[data-learning-key]')}
  document.addEventListener('pointerover',e=>{const el=helpTarget(e);if(el&&!el.contains(e.relatedTarget))showTip(el,el.dataset.learningKey)});
  document.addEventListener('pointerout',e=>{const el=helpTarget(e);if(el&&!el.contains(e.relatedTarget))hideTip()});
  document.addEventListener('focusin',e=>{const el=helpTarget(e);if(el)showTip(el,el.dataset.learningKey)});
  document.addEventListener('focusout',e=>{if(helpTarget(e))hideTip()});
  document.addEventListener('click',e=>{const el=helpTarget(e);if(el){e.preventDefault();openHelp(el.dataset.learningKey,el)}});
  document.addEventListener('keydown',e=>{const el=helpTarget(e);if(el&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openHelp(el.dataset.learningKey,el)}});
  function note(el,text){
    if(el.querySelector(':scope > [data-learning-note]'))return;
    const p=make('p','dl-help-note',text);p.dataset.learningNote='';p.dataset.learningInline='';el.append(p);
  }
  const guidance={
    home:'Start with Heroes to find a weapon and playstyle you enjoy. Open a hero build to see suggested upgrades.',
    heroes:'Choose a gun type or a playstyle to filter the roster. Select a hero to learn how to fight and what to buy.',
    profile:'Start with Overview. Read Abilities, then Builds. The suggested build mix shows item priorities, not required purchases.',
    items:'Filter by category or tier. Open an item to learn what it does. Check the live game for exact values.',
    draft:'Choose your hero and the items the game offers. Select a matchup need if you have a problem to solve. Rank the offers, then record the item you actually pick.',
    compare:'Choose two heroes. Compare their weapons, playstyles and suggested items to find a hero you enjoy.',
    weapons:'Choose how you like to shoot. Combine firing pattern, range and aiming filters to find a suitable hero.',
    learn:'Search the guide or open the glossary to learn an unfamiliar term.',
    tracker:'Record your experience after a match. The ratings describe your enjoyment, not your skill.'
  };
  function scan(){
    const top=document.querySelector('.top-controls');
    if(top&&!top.querySelector('.dl-glossary-open')){const b=make('button','dl-glossary-open','Help / glossary');b.type='button';b.onclick=()=>openHelp(null,b);top.append(b)}
    const page=document.querySelector('.page:not([hidden])');
    const scopes=[page,...document.querySelectorAll('dialog[open]:not(.dl-help-dialog)')].filter(Boolean);
    for(const scope of scopes){
      if(mode==='beginner'&&guidance[scope.id]){
        const anchor=scope.querySelector('.page-title')||scope.querySelector('.hero-banner')||scope;
        note(anchor,guidance[scope.id]);
      }
      if(mode==='compact')continue;
      // One explicit help control per information block; native filter chips retain their actions.
      for(const row of scope.querySelectorAll('.bar-label')){
        if(row.closest('[data-match-original],.tile')||row.querySelector('[data-learning-block]'))continue;
        const help=btn('Build mix','Build mix ⓘ');help.dataset.learningBlock='';help.dataset.learningInline='';help.classList.add('dl-block-help');row.append(help);
      }
      for(const table of scope.querySelectorAll('.gun-mini,.gun-table')){
        if(table.closest('.tile')||table.previousElementSibling?.hasAttribute('data-learning-block'))continue;
        const help=btn('Gun terms','Gun terms ⓘ');help.dataset.learningBlock='';help.dataset.learningInline='';help.classList.add('dl-block-help');table.before(help);
      }
      for(const chip of scope.querySelectorAll('button[data-tag],button[data-gun]')){
        const value=chip.dataset.tag||chip.dataset.gun?.split('|')[1]||chip.textContent;
        const key=names.get(value.toLowerCase())||names.get(chip.textContent.trim().toLowerCase())||match(value)[0];
        if(key)describe(chip,terms[key][0]);
      }
      // Do not add help buttons to every sentence, especially on dense hero cards.
      // Full explanations remain in the glossary and existing interactive labels.
      const selector=scope.id==='learn'?'.chapter-body p,.chapter-body li,.chapter-body td':'.panel p,.panel li,.offer-preview span,#itemDialogBody p';
      for(const el of scope.querySelectorAll(selector)){
        if(el.closest('[data-fx],.tile,details:not([open]),button,a,select,summary')||el.querySelector('button,a,input,select,textarea'))continue;
        const keys=match(el.textContent).filter(k=>!['Health','Healing','Build','Range','Weapon','Spirit','Vitality','Control','Support','Draft'].includes(k));
        if(keys.length)describe(el,keys.slice(0,mode==='beginner'?5:2).map(k=>k+': '+terms[k][0]).join(' · '));
      }
      if(scope.id==='draft'){
        const root=scope.querySelector('#draftResults');
        if(root?.querySelector('.rank'))note(root,'The order is a companion estimate, not a win probability. Read the reasons below each item. A close ranking does not mean one choice is clearly better.');
        for(const card of root?.querySelectorAll('.rank')||[]){
          if(card.querySelector(':scope > [data-learning-inline]'))continue;
          const pick=card.querySelector('[data-pick]');
          if(!pick)continue;
          try{
            const result=scoreItem(H.get(document.getElementById('draftHero').value),I.get(pick.dataset.pick),document.getElementById('draftStyle').value,document.getElementById('draftNeed').value,owned);
            const line=make('div','dl-help-note');line.dataset.learningInline='';line.append(make('span','dl-help-score','Companion score: '+Number(result.score.toFixed(2))),btn('Heuristic','How to read this'));card.append(line);
          }catch{}
        }
      }
    }
  }
  let queued=false;
  function schedule(){if(queued)return;queued=true;queueMicrotask(()=>{queued=false;scan()})}
  const observer=new MutationObserver(records=>{
    if(records.some(r=>!r.target.closest?.('[data-fx]')&&(r.type==='attributes'||[...r.addedNodes].some(n=>n.nodeType===1&&!n.matches('[data-fx]')))))schedule();
  });
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open']});
  document.addEventListener('toggle',schedule,true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')hideTip()});
  window.addEventListener('scroll',hideTip,true);window.addEventListener('resize',hideTip);window.addEventListener('hashchange',()=>{hideTip();schedule()});
  if(mode==='compact')clearLabels();
  scan();
})();
