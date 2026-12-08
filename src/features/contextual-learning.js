/* Contextual learning. Additive, offline, no game-state changes. */
(() => {
  'use strict';
  const terms = {
    'Build mix': ['Suggested proportions of item picks in each category.','30% Weapon, 55% Vitality and 15% Spirit means favor defensive items. It is not a damage split, a fixed budget or a required purchase order.'],
    'Weapon': ['Items that improve gun performance or weapon-related effects.','Look for weapon damage, fire rate, ammunition or reload speed.'],
    'Vitality': ['Items that help you survive and recover from damage.','Look for health, healing, resistance or movement.'],
    'Spirit': ['Items that improve abilities and other Spirit-related effects.','Look for Spirit Power, cooldown reduction, charges or ability range.'],
    'Spirit Power': ['A stat that increases effects with Spirit scaling.','Check the ability tooltip to see which effects scale.'],
    'Spirit scaling': ['The change in an ability effect when Spirit Power changes.','Not every ability effect increases with Spirit Power.'],
    'Spirit damage': ['A damage type that Spirit resistance can reduce.','Spirit damage and Spirit Power are different things.'],
    'Bullet resistance': ['Reduces incoming bullet damage.','Choose it when enemy guns are the main threat.'],
    'Spirit resistance': ['Reduces incoming Spirit damage.','Choose it when Spirit damage is the main threat.'],
    'Resistance shred': ['An effect that reduces a target’s resistance.','Your team can deal more damage of the relevant type.'],
    'Resistance': ['Reduces incoming damage of a specified type.','Check whether an item protects against bullet or Spirit damage.'],
    'Health': ['Your current ability to withstand damage before you die.','More maximum health gives you a larger health pool.'],
    'Regeneration': ['Restores health over time.','Recover between fights without relying on an immediate heal.'],
    'Lifesteal': ['Restores health when you deal eligible damage.','Check which damage type and targets the effect applies to.'],
    'Sustain': ['Your ability to remain in combat or recover between fights.','Healing, regeneration and lifesteal can help.'],
    'Barrier': ['Temporary protection that absorbs eligible damage.','Check the barrier type, amount and duration.'],
    'Anti-heal': ['Reduces the health an enemy can recover.','Use it against enemies with strong healing.'],
    'Cooldown reduction': ['Reduces the time before an ability or eligible item can be used again.','Check which cooldowns the item affects.'],
    'Cooldown': ['The time before you can use an ability or item again.','Keep an escape ability ready when you enter a dangerous fight.'],
    'Charges': ['Stored uses of an ability or effect.','Some abilities let you use more than one charge before recovery.'],
    'Duration': ['The length of time an effect lasts.','Longer duration can keep a useful effect active for longer.'],
    'Crowd control': ['Effects that restrict movement or actions.','Stuns, slows and other restrictions can help your team catch an enemy.'],
    'CC': ['Short for crowd control.','Effects that restrict enemy movement or actions.'],
    'Stun': ['Temporarily prevents a target from acting.','Use it to interrupt an enemy at an important moment.'],
    'Slow': ['Reduces movement speed or another speed specified by the effect.','A movement slow makes it harder to escape.'],
    'Silence': ['Prevents the use of affected abilities for a short time.','Check the effect tooltip for its restrictions.'],
    'Debuff': ['A harmful effect applied to a target.','A slow or reduced resistance is a debuff.'],
    'Buff': ['A beneficial effect applied to a target.','A temporary increase in movement speed is a buff.'],
    'Cleanse': ['Removes eligible harmful effects.','Check which effects the item can remove.'],
    'Proc': ['An effect that activates when a condition is met.','An item may activate after a hit or after an ability is used.'],
    'On-hit': ['An effect that activates when an eligible attack hits.','Check the trigger and any cooldown.'],
    'Active item': ['An item with an effect you activate yourself.','Put the item on a key you can reach during combat.'],
    'Passive': ['An effect that works automatically when its conditions are met.','You do not need a separate activation key.'],
    'Synergy': ['Two effects that work well together.','Faster fire can help an effect that triggers on eligible bullet hits.'],
    'Tier': ['An item group based on its upgrade level.','Higher tiers are not always the best choice for your current problem.'],
    'Souls': ['The resource used to obtain upgrades in standard matches.','Earn souls and use them to buy useful items.'],
    'Farm': ['Earn resources from non-player enemies and other sources.','Clear available enemies when it is safe to do so.'],
    'Lane': ['A route through the map where teams fight and advance.','Protect friendly objectives and push when it is safe.'],
    'Gank': ['An unexpected attack on an enemy, often with teammates.','Leave your usual position to help create a local advantage.'],
    'Rotate': ['Move to a different area to help your team.','Leave a lane when another objective or fight needs you.'],
    'Power spike': ['A point when an upgrade makes you substantially stronger.','Look for a safe fight after you obtain an important item.'],
    'Peeling': ['Protect a teammate by disrupting enemies that attack them.','Slow a pursuer so your teammate can escape.'],
    'Zoning': ['Make an area dangerous so enemies avoid it.','Use abilities to protect a route or restrict an enemy’s movement.'],
    'Tank / brawler': ['A hero suited to close fights and absorbing pressure.','Stay near enemies when your defenses and abilities are ready.'],
    'Control': ['A playstyle that restricts enemy actions or positioning.','Stop enemies from moving or fighting where they want.'],
    'Gunplay': ['A playstyle that relies on effective weapon use.','Aim, manage ammunition and choose good firing positions.'],
    'Precision': ['A playstyle that rewards accurate shots.','Take time to aim when the weapon rewards accuracy.'],
    'Support': ['A playstyle that helps teammates fight or survive.','Use healing, protection or control to assist allies.'],
    'Healing': ['Restores lost health.','Use healing when you or a teammate need to recover.'],
    'Mobility': ['The ability to move quickly or change position.','Use movement to escape, approach or take a better angle.'],
    'Area damage': ['Damage that can affect multiple targets in an area.','Aim at groups when it is safe.'],
    'Stamina': ['A resource used for certain movement actions.','Keep enough stamina to escape when needed.'],
    'Parry': ['A defensive action used against eligible melee attacks.','Time it to meet an incoming melee attack.'],
    'Ultimate': ['A hero’s fourth core ability.','Plan important fights around its availability.'],
    'DPS': ['Damage per second.','This is a rate, not the total damage from one attack.'],
    'Fire rate': ['How often a weapon fires.','A higher rate can increase damage over time if the shots hit.'],
    'RPM': ['Rounds per minute.','A higher number means more rounds fired per minute, not necessarily more damage.'],
    'Magazine': ['The number of rounds available before reloading.','A large magazine lets you shoot for longer before a reload.'],
    'Burst': ['Several rounds fired in a short group.','Keep your aim on the target until the burst ends.'],
    'Full auto': ['The gun continues firing while you hold the trigger.','Track the target while you shoot.'],
    'Single shots': ['The gun fires individual shots.','Aim each shot carefully.'],
    'Spread': ['The weapon fires multiple pellets or shots across an area.','Move closer if too many pellets miss.'],
    'Beam': ['A continuous or repeated beam attack.','Keep the beam on the target.'],
    'Splash': ['A shot can damage targets near its impact point.','Aim near groups or use surfaces when the weapon allows it.'],
    'Falloff': ['Damage can decrease at longer distances.','Move closer if distance reduces your weapon damage.'],
    'Projectile speed': ['How fast a shot travels.','Slow projectiles may need you to aim ahead of a moving target.'],
    'Lead your shots': ['Aim ahead of a moving target.','Allow time for your projectile to reach the target.'],
    'Arcs down': ['The shot travels in a curved path.','Aim higher when a distant target requires it.'],
    'Point and shoot': ['Aim directly at the target in ordinary situations.','This is a companion label, not a claim that all shots have no travel time.'],
    'Hold on target': ['Keep your aim on the target while firing.','Follow enemy movement instead of making a single shot.'],
    'Fires': ['How the gun releases shots.','Examples: single shots, bursts, full auto and spread.'],
    'Range': ['The distance at which the gun is useful.','The companion uses broad close, mid and long labels, not exact distances.'],
    'Aiming': ['How to aim the gun to hit moving targets.','Some guns need you to aim ahead or above the target.'],
    'Rhythm': ['The pattern of shots and pauses.','A slow heavy gun rewards different timing than a fast light gun.'],
    'Close range': ['A gun that generally works best near an enemy.','This is an editorial label, not an exact distance.'],
    'Mid range': ['A gun that generally works well at moderate distance.','This is an editorial label, not an exact distance.'],
    'Long range': ['A gun that generally works well from farther away.','This is an editorial label, not an exact distance.'],
    'Fast, light hits': ['Many shots with relatively small individual impacts.','Keep aim on the enemy across several shots.'],
    'Slow, heavy hits': ['Fewer shots with relatively large individual impacts.','Make each shot count.'],
    'Steady': ['A regular firing pattern.','Learn the timing and keep aim consistent.'],
    'Constant': ['An attack that works through continuous pressure.','Keep it on target as long as practical.'],
    'Street Brawl': ['A mode with item choices offered during a match.','Select from the actual items the game offers.'],
    'Draft': ['Choose an item from the available offers.','Compare the choices with your hero, needs and items you own.'],
    'Heuristic': ['A rule-based estimate, not a measured result.','The companion ranks items using build fit and other signals. It does not predict win chance.'],
    'Build': ['The items and upgrade choices that shape how you play a hero.','Change your choices when the enemy team creates a different problem.'],
    'Hybrid': ['A build that combines different types of upgrades.','Mix Weapon, Vitality and Spirit according to what your hero needs.'],
    'Combat loop': ['The actions you repeat during fights.','For example, shoot, use an ability, then move to safety.'],
    'Matchup': ['How your hero or team interacts with particular opponents.','Change your items if the enemy has strong healing or control.'],
    'Utility': ['An effect that helps without relying only on damage.','Movement, protection and control can help your team.']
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
  function entry(key){
    const box=make('div','dl-help-entry');
    box.append(make('h3','',key),make('p','',terms[key][0]),make('p','dl-help-example',terms[key][1]));
    return box;
  }
  function openHelp(key, trigger){
    hideTip(); currentTrigger=trigger; dialog.replaceChildren();
    const header=make('div','dialog-head'), title=make('h2','',key||'Deadlock glossary'), close=make('button','','Close'); close.type='button'; close.addEventListener('click',()=>dialog.close()); header.append(title,close); dialog.append(header);
    if(key){
      dialog.append(make('p','',terms[key][0]),make('h3','','In practice'),make('p','',terms[key][1]));
      if(key==='Build mix')for(const category of ['Weapon','Vitality','Spirit'])dialog.append(entry(category));
      if(['Fires','Range','Aiming','Magazine','Rhythm'].includes(key)){
        const fieldTerms={Fires:['Full auto','Single shots','Burst','Spread','Beam','Splash'],Range:['Close range','Mid range','Long range','Falloff'],Aiming:['Point and shoot','Lead your shots','Arcs down','Hold on target'],Magazine:[],Rhythm:['Fast, light hits','Slow, heavy hits','Steady','Constant']};
        for(const name of fieldTerms[key])dialog.append(entry(name));
      }
      const all=make('button','','Open full glossary'); all.type='button'; all.onclick=()=>openHelp(null,trigger); dialog.append(all);
    }else{
      dialog.append(make('p','','Search for a game term. The definitions explain general mechanics; check current game tooltips for exact values.'));
      const label=make('label','dl-help-mode','Explanation level: '), select=make('select'); select.setAttribute('aria-label','Explanation level');
      for(const [v,t] of [['beginner','Beginner — extra guidance'],['standard','Standard — help on demand'],['compact','Compact — glossary only']]){const o=make('option','',t);o.value=v;select.append(o)} select.value=mode;
      select.onchange=()=>{mode=select.value;try{localStorage.setItem('deadlock-learning-mode',mode)}catch{}; document.querySelectorAll('[data-learning-inline]').forEach(x=>x.remove()); clearLabels(); scan()}; label.append(select);dialog.append(label);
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
      for(const row of scope.querySelectorAll('.bar-label')){
        const bar=row.previousElementSibling;
        if(bar?.classList.contains('bar'))mark(bar,'Build mix');
        for(const span of row.querySelectorAll(':scope > span:not([data-fx])')){
          const key=span.textContent.match(/^(Weapon|Vitality|Spirit)\s+\d+%/)?.[1];
          if(key)mark(span,key);
        }
      }
      for(const label of scope.querySelectorAll('.gun-mini dt,.gun-table dt,.compare-grid th')){
        const key=names.get(label.textContent.trim().toLowerCase());
        if(key)mark(label,key);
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
