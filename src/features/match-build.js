/* Quick Buy uses the existing hero builds and item details. Purchases are marked manually. */
(() => {
  'use strict';
  const OWNED = 'deadlock-match-build-v2';
  const LEGACY = 'deadlock-match-build-v1';
  const QUEUE = 'deadlock-quick-buy-v1';
  const unique = values => [...new Set(values)];
  const owns = (table, key) => Object.hasOwn(table, key);

  function convertMarks(raw, roster, resolve, key) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    return Object.fromEntries(roster.filter(h => Array.isArray(raw[h.id])).map(h => [
      h.id, unique(raw[h.id].map(ref => typeof ref === 'string' ? resolve(ref)?.[key] : undefined).filter(Boolean))
    ]));
  }

  function activeQueue(stages, custom, bought, lookup) {
    const planned = custom ?? stages.flatMap(stage => stage.items);
    const owned = new Set(bought);
    return unique(planned).filter(name => lookup(name) && !owned.has(name));
  }

  // Explanations and connections are drawn from the retained guide and item catalog.
  // Never turn a tag heuristic into a verified matchup claim or change the queue automatically.
  function purchaseContext(item, hero, stages, plan, bought, lookup, relation, custom = false) {
    const tags = String(item.tags || '').toLowerCase();
    const traits = hero.tags || [];
    const has = value => tags.includes(value);
    const rel = relation || {from:[],into:[],works:[],similar:[]};
    const marked = new Set(bought);
    const parts = rel.from.filter(name => marked.has(name));
    let why = '';
    if (parts.length) why = 'Upgrades '+parts.join(' + ')+' already marked bought.';
    else if (hero.id === 'wraith' && !has('reduction') && has('fire rate'))
      why = 'Faster shooting supports Wraith’s weapon-damage-based Card Trick generation.';
    else if (hero.id === 'wraith' && has('ammo'))
      why = 'More rounds between reloads help sustain the gunfire that generates cards.';
    else if (traits.includes('Gunplay') && !has('reduction') && ['fire rate','weapon damage','ammo','reload','on hit'].some(has))
      why = 'Supports your gun-focused playstyle and sustained weapon pressure.';
    else if (traits.includes('Precision') && ['headshot','range'].some(has))
      why = 'Supports your precision-focused weapon playstyle.';
    else if ((traits.includes('Support') || traits.includes('Healing')) && !has('anti heal') && ['healing','support','barrier'].some(has))
      why = 'Supports your healing or team protection role.';
    else if (traits.includes('Control') && ['crowd control','slow','range','cooldown'].some(has))
      why = 'Fits your control-focused playstyle.';
    else if (traits.includes('Mobility') && ['mobility','stamina'].some(has))
      why = 'Supports movement and repositioning.';
    else if (traits.includes('Tank / brawler') && ['health','resistance','melee','lifesteal'].some(has))
      why = 'Supports close-range fighting and survival.';
    else if (traits.includes('Area damage') && ['area damage','spirit power'].some(has))
      why = 'Fits your area-damage playstyle.';
    const stage = stages.find(s => s.items.includes(item.name));
    if (!why) why = custom ? 'Next in your chosen purchase queue.' :
      stage ? 'Part of your '+stage.label.toLowerCase()+' item shortlist.' : 'Next in your selected build.';
    const valid = name => {
      const other = lookup(name);
      return other && other.name !== item.name && (other.tier < 5 || item.tier === 5);
    };
    const state = name => marked.has(name) ? 'Bought' : plan.includes(name) ? 'Queued' : 'Optional';
    const candidates = ['from','into','works','similar'].map(kind => {
      const names = unique(rel[kind] || []).filter(valid)
        .filter(name => kind === 'from' || kind === 'works' || !marked.has(name));
      // Purchased components and pairings are relevant now; otherwise prefer the current plan.
      names.sort((a,b) => Number(marked.has(b))-Number(marked.has(a)) ||
        Number(plan.includes(b))-Number(plan.includes(a)) ||
        (plan.includes(a)&&plan.includes(b) ? plan.indexOf(a)-plan.indexOf(b) : 0));
      return names.map(name => ({name,kind,state:state(name)}));
    });
    // Represent distinct relationships before filling spare space. Similar is an alternative,
    // never an asserted upgrade or synergy.
    const related = [];
    for(const group of candidates.slice(0,3)) if(group.length) related.push(group.shift());
    for(const group of candidates.slice(0,3)) while(group.length && related.length<3) related.push(group.shift());
    if(related.length<3 && !related.some(x=>x.kind==='into') && candidates[3].length) related.push(candidates[3][0]);
    return {why,related:related.slice(0,3)};
  }

  function itemBonuses(selection, snapshot, lookup = () => undefined) {
    const labels = new Map(Object.entries(snapshot.definitions).map(([key, definition]) => [definition[0].toLowerCase(),key]));
    const rows = new Map();
    let uncovered = 0;
    for (const id of unique(selection)) {
      const fromSnapshot = snapshot.items[id];
      const bonuses = new Map(fromSnapshot);
      // When the app has a verified stat for the current item, prefer that value.
      for (const [text, label] of lookup(id)?.stats || []) {
        const key = labels.get(label.toLowerCase());
        if (!key) continue;
        const unit = snapshot.definitions[key][1];
        const number = unit ? text.slice(0,-unit.length) : text;
        if (text.endsWith(unit) && /^[+-]?\d+(\.\d+)?$/.test(number)) bonuses.set(key,Number(number));
      }
      if (!fromSnapshot && !bonuses.size) { uncovered++; continue; }
      for (const [key, value] of bonuses) {
        if (!snapshot.definitions[key] || !Number.isFinite(value)) continue;
        if (!rows.has(key)) rows.set(key, []);
        rows.get(key).push(value);
      }
    }
    return {rows, uncovered};
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = {convertMarks, activeQueue, itemBonuses, purchaseContext};
    return;
  }

  function read(key, fallback = '{}') {
    try { return convertMarks(JSON.parse(localStorage.getItem(key) ?? fallback), heroes, findItem, 'name'); }
    catch { return {}; }
  }
  function write(key, table) {
    try { localStorage.setItem(key, JSON.stringify(convertMarks(table, heroes, findItem, 'id'))); }
    catch {}
    if (key === QUEUE) tellMatchApp();
  }
  // The Match App is on the same web address, so it can read this: every list you made here waits for you there
  // (owner, 2026-12-29: build in the Companion, play with the Match App). The format is in docs/match-app-link.md.
  const READY = 'deadlock-match-ready-v1', MATCH_APP = 'https://bigcatmellow.github.io/deadlock_app/';
  function readyLists() {
    try { const r = JSON.parse(localStorage.getItem(READY)); if (r?.v === 1 && r.builds && typeof r.builds === 'object') return r; } catch {}
    return {v:1, hero:'', builds:{}};
  }
  function tellMatchApp(at = Date.now()) {
    const was = readyLists(), now = {v:1, hero:was.hero, builds:{}}, lists = convertMarks(plans, heroes, findItem, 'id');
    for (const [id, items] of Object.entries(lists)) {
      if (!items.length) continue;
      const same = was.builds[id]?.items?.join() === items.join();
      now.builds[id] = same ? was.builds[id] : {items, at};
      if (!same && at > 1) now.hero = id;
    }
    if (!now.builds[now.hero]) now.hero = '';
    // The builds you gave a name go along, to choose from on the Match tab.
    const named = window.CompanionBuildPlanner?.builds;
    if (!named) { if (was.guides) now.guides = was.guides; }
    else for (const h of heroes) {
      const list = named(h.id).map(b => ({name:String(b.name), items:b.items.map(n => I.get(n)?.id).filter(Boolean)})).filter(b => b.items.length).slice(0,12);
      if (list.length) (now.guides ||= {})[h.id] = list;
    }
    try { if (JSON.stringify(was) !== JSON.stringify(now)) localStorage.setItem(READY, JSON.stringify(now)); } catch {}
  }
  const legacy = (() => { try { return localStorage.getItem(LEGACY) || '{}'; } catch { return '{}'; } })();
  let bought = read(OWNED, legacy);
  let plans = read(QUEUE);
  // The queue as it was before this match changed it (counters moved up, items skipped), so
  // "Reset match" can put it back. Editing the build itself makes that the new starting point.
  const BASE = 'deadlock-quick-buy-start-v1';
  let base = read(BASE);
  tellMatchApp(1); // lists from before there was a link
  addEventListener('load', () => tellMatchApp(1)); // and named builds, once the planner is there
  const matchChange = hero => { if (!base[hero.id]) { base[hero.id] = getPlan(hero,hero.stages).slice(); write(BASE,base); } };
  const newBase = hero => { if (base[hero.id]) { delete base[hero.id]; write(BASE,base); } };
  let root = null;
  let mountedKey = '';
  let mountedHero = '';
  let edit = false;
    let plannedBonuses = false;
  let query = '';
  const notNow = {};
  const queuedFor = {};
  const needFor = {};
  const snapshot = window.CompanionQuickBuyData;
  const category = {Orange:'Weapon', Green:'Vitality', Purple:'Spirit'};
  const prices = [0, 800, 1600, 3200, 6400];
  const getPlan = (hero, stages) => plans[hero.id] ?? unique(stages.flatMap(stage => stage.items)).filter(name => I.has(name));

  function planBonus(order) {
    const active = new Set();
    for (const name of order) {
      const item = I.get(name);
      if (!item) continue;
      for (const component of item.components || []) active.delete(component);
      active.add(item.id);
    }
    return renderBonus([...active],0,new Set(),true);
  }
  // Used by the Build planner page: read and save a hero's Quick Buy list.
  window.CompanionQuickBuy = {
    plan: hero => getPlan(hero, hero.stages),
    save(hero, order) {
      newBase(hero);
      plans[hero.id] = order.filter(name => I.has(name));
      write(QUEUE, plans);
      if (root?.isConnected) render();
    },
    bought: hero => (bought[hero.id] || []).slice(),
    skipped: hero => new Set(notNow[hero.id] || []),
    // Search and other pages: make an item this hero's next buy (front of the queue).
    // `foe`: the enemy it was queued for, so Buy next can say so.
    buyNext(hero, name, foe) {
      if (!I.has(name)) return false;
      (queuedFor[hero.id] ||= {})[name] = foe || '';
      matchChange(hero);
      plans[hero.id] = [name, ...getPlan(hero, hero.stages).filter(n => n !== name)];
      write(QUEUE, plans);
      if (root?.isConnected) render();
      return true;
    },
    // The enemy sheet: record a purchase without leaving it.
    buy(hero, name) { if (I.has(name) && !(bought[hero.id] || []).includes(name)) { mark(name, hero, hero.stages, ''); } },
    reset: hero => resetMatch(hero),
    command: (...args) => command(...args),
    bonus: order => planBonus(order),
    matchBar, tellMatchApp
  };
  // One bar on Build and Quick Buy: is this list in the Match App, and the way there.
  function matchBar(hero, order, save) {
    const there = readyLists().builds[hero.id]?.items, ids = order.map(name => I.get(name)?.id).filter(Boolean);
    const ready = !!there && there.join() === ids.join(), bar = node('div','mb-link'+(ready ? ' is-ready' : ''));
    bar.setAttribute('role','status');
    const count = order.filter(name => I.get(name)?.tier <= 4).length; // Street Brawl items can't be bought in a normal match
    const sign = node('span','mb-link-sign'); sign.setAttribute('aria-hidden','true');
    sign.innerHTML = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4"><circle cx="24" cy="24" r="14"/><path d="M24 2v12M24 34v12M2 24h12M34 24h12"/><circle cx="24" cy="24" r="3" fill="currentColor" stroke="none"/></svg>';
    const words = node('span','mb-link-words');
    words.append(node('b','',ready ? 'Ready in the Match App' : there ? 'You changed this build' : 'Not in the Match App yet'),
      node('small','',ready ? count+(count === 1 ? ' item is' : ' items are')+' waiting for you there' : 'Save it and it’s waiting for you there'));
    bar.append(sign,words);
    if (ready) { const open = node('a','mb-link-open','Open Match App'); open.href = MATCH_APP; open.target = '_blank'; open.rel = 'noopener'; bar.append(open); }
    else { const b = command('Save for match',save,'mb-link-save','',true); b.disabled = !ids.length; bar.append(b); }
    return bar;
  }
  window.companionMatchData = {
    get: () => JSON.parse(JSON.stringify(bought)),
    backup: () => convertMarks(bought, heroes, findItem, 'id'),
    backupQueue: () => convertMarks(plans, heroes, findItem, 'id'),
    set: (old, queue) => {
      bought = convertMarks(old, heroes, findItem, 'name');
      if (queue !== undefined) { plans = convertMarks(queue, heroes, findItem, 'name'); base = {}; write(BASE,base); }
      write(OWNED, bought);
      write(QUEUE, plans);
      if (root?.isConnected) render();
    }
  };

  function node(tag, cls = '', text) {
    const el = document.createElement(tag);
    el.className = cls;
    el.dataset.fx = 'match-build';
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function button(text, action, cls = '', label = '') {
    const el = node('button', cls, text);
    el.type = 'button';
    if (label) el.setAttribute('aria-label', label);
    el.addEventListener('click', action);
    return el;
  }
  function command(text, action, cls = '', label = '', primary = false) {
    const el = button(text,action,cls ? 'qb-command '+cls : 'qb-command',label);
    if (primary) el.dataset.qbPrimary = '';
    window.CompanionNativeUI?.button(el,'action');
    return el;
  }
  function focusControl(el, key) {
    el.dataset.qbFocus = key;
    return el;
  }
  function focusAfter(key) {
    if (!key) return;
    // What is next has changed from further down the page: show it.
    if (key === 'next-top') {
      key = 'next';
      const card = root.querySelector('.lab-im-next'), bar = window.CompanionUX?.heroSticky?.measure?.() || 0, r = card?.getBoundingClientRect();
      if (r && (r.top < bar || r.bottom > innerHeight - 80)) window.scrollTo({top:Math.max(0,r.top+window.scrollY-12-bar),behavior:'instant'});
    }
    const options = [...root.querySelectorAll('[data-qb-focus]')];
    const available = el => !el.disabled && el.getClientRects().length > 0;
    (options.find(el => el.dataset.qbFocus === key && available(el)) ||
      options.find(el => el.dataset.qbFocus === 'next' && available(el)) ||
      options.find(el => el.dataset.qbFocus === 'add' && available(el)))?.focus({preventScroll:true});
    // A need button answers with a card; bring that card into view where the player is looking.
    if (key.startsWith('need-')) {
      const card = root.querySelector('.lab-im-counter'), r = card?.getBoundingClientRect();
      if (r && (r.top < 0 || r.bottom > innerHeight - 80)) card.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    }
  }

  // A fresh match for this hero: nothing bought, and the build back in its own order.
  function resetMatch(hero) {
    delete bought[hero.id];
    if (base[hero.id]) { plans[hero.id] = base[hero.id]; write(QUEUE,plans); newBase(hero); }
    delete notNow[hero.id];
    delete needFor[hero.id];
    delete queuedFor[hero.id];
    write(OWNED,bought);
  }

  function mark(name, hero, stages, image, focus) {
    const owned = new Set(bought[hero.id] || []);
    const nowOwned = !owned.delete(name);
    if (nowOwned) owned.add(name);
    bought[hero.id] = [...owned];
    write(OWNED, bought);
    const plan = getPlan(hero, stages);
    const done = plan.filter(item => owned.has(item)).length;
    document.dispatchEvent(new CustomEvent('companion:owned', {
      detail: {hero:hero.id, heroName:hero.name, style:'Quick Buy', name, owned:nowOwned, done, total:plan.length, img:image,
        undo:() => { if (currentHero?.id === hero.id && (bought[hero.id]||[]).includes(name) === nowOwned) mark(name,hero,stages,image,focus); }}
    }));
    window.CompanionItemTips?.hide();
    if (root?.isConnected) render(focus);
  }

  const contextFor = (item,hero,stages) => purchaseContext(
    item,hero,stages,getPlan(hero,stages),bought[hero.id]||[],name=>I.get(name),
    window.CompanionItemConnections?.relations(item.name),owns(plans,hero.id));

  // Use the Items tab's real tile renderer, not a second invented item-card design.
  function liveTile(item, cls = '') {
    const tile = window.CompanionUX.shopTile(item);
    tile.classList.add('lab-live-tile');
    if (cls) tile.classList.add(cls);
    delete tile.dataset.itemTip;
    tile.dataset.item = item.name;
    tile.dataset.tipHover = 'off';
    tile.removeAttribute('aria-pressed');
    tile.setAttribute('aria-label',item.name+'. Show details');
    return tile;
  }

  function connectionTable(item,hero,stages,context) {
    if(!context.related.length)return null;
    const region=node('section','lab-connected-table bp-shopview');
    region.setAttribute('aria-label','Connections for '+item.name);
    region.append(node('h4','lab-connection-root','Connected to '+item.name));
    const graph=document.createElementNS('http://www.w3.org/2000/svg','svg');
    graph.setAttribute('class','lab-connection-lines');
    graph.setAttribute('viewBox','0 0 300 32');
    graph.setAttribute('preserveAspectRatio','none');
    graph.setAttribute('aria-hidden','true');
    const grid=node('div','lab-connection-grid');
    grid.style.setProperty('--connection-count',String(context.related.length));
    const labels={from:'Builds from',into:'Upgrades into',works:'May pair with',similar:'Alternative'};
    for(const [i,entry] of context.related.entries()){
      const other=I.get(entry.name);
      const x=(i+.5)*300/context.related.length;
      const line=document.createElementNS('http://www.w3.org/2000/svg','path');
      line.setAttribute('d','M150 0 V10 H'+x+' V32');
      line.setAttribute('data-kind',entry.kind);
      graph.append(line);
      const cell=node('div','lab-connection-cell');
      cell.dataset.kind=entry.kind;
      cell.dataset.state=entry.state;
      cell.append(node('span','lab-connection-label',labels[entry.kind]),liveTile(other));
      const caption=node('span','lab-connection-caption',entry.state);
      cell.append(caption);
      if(entry.state!=='Bought'){
        const queue=button('Make next',()=>{
          const plan=getPlan(hero,stages);
          matchChange(hero);
          plans[hero.id]=[entry.name,...plan.filter(name=>name!==entry.name)];
          write(QUEUE,plans);
          render('next');
        },'lab-connection-queue','Make '+entry.name+' next purchase');
        cell.append(queue);
      }
      grid.append(cell);
    }
    region.append(graph,grid);
    if(context.related.some(x=>x.kind==='works'||x.kind==='similar'))
      region.append(node('p','lab-connection-note','Pairings and alternatives are guide suggestions.'));
    return region;
  }

  function itemRow(item, hero, stages, mode, note = '') {
    const owned = (bought[hero.id] || []).includes(item.name);
    const row = node('div', 'qb-item mb-item' + (owned ? ' is-owned' : ''));
    row.dataset.itemId = item.id;
    row.dataset.buyMode = mode;
    row.dataset.color = item.color;
    row.dataset.tipOwner = '';
    const detailed = (mode==='counter'||mode==='next'&&!edit) && !!window.CompanionUX?.shopTile;
    const open = detailed ? liveTile(item,'qb-item-main') :
      button('', () => {}, 'qb-item-main', item.name + '. Show details');
    open.classList.add('mb-open');
    open.dataset.item = item.name;
    open.dataset.tipHover = 'off';
    const art = detailed ? open.querySelector('.ux-shop-mat') : node('span','qb-item-art');
    if(!detailed){art.setAttribute('aria-hidden','true');art.innerHTML=itemArt(item)}
    const text = node('span','qb-item-label');
    const price = item.tier === 5 ? 'Brawl legendary' : (prices[item.tier]?.toLocaleString() || '') + ' souls';
    if(detailed){
      row.classList.add('lab-buy-detail','bp-shopview');
      text.append(node('small','qb-price',category[item.color]+' · '+price));
      text.append(node('p','lab-live-effect',item.effect||'Exact effect not verified.'));
      if(item.stats?.length){
        const stats=node('span','lab-live-stats');
        item.stats.slice(0,2).forEach(([value,label])=>stats.append(node('span','',value+' '+label)));
        stats.title='Retained item stat snapshot';
        text.append(stats);
      }
      const why=node('div','lab-live-why');
      why.append(node('strong','','Why buy it'),node('span',note?'mb-effect':'lab-live-reason',note||contextFor(item,hero,stages).why));
      text.append(why);
      if(item.limited)text.append(node('small','muted','Exact effect or trigger not verified.'));
    }else{
      text.append(node('strong','',item.name),node('small','qb-price',category[item.color]+' · '+price));
      if(note)text.append(node('small','mb-effect',note));
      open.append(art,text);
    }
    if(note)open.dataset.counterReason=note;

    const toggle = focusControl(command(owned ? 'Undo' : (mode==='next'||mode==='counter'?'Mark bought':'Bought'), () => {
      mark(item.name,hero,stages,art.querySelector('img')?.currentSrc || '',owned ? 'add' : 'next');
    },'qb-bought mb-toggle', (owned ? 'Undo purchase of ' : 'Mark bought: ') + item.name, mode==='next'&&!owned), mode==='next'?'next':'buy-'+item.id);
    toggle.dataset.matchName = item.name;
    toggle.dataset.tipOwn = '';
    toggle.setAttribute('aria-pressed', String(owned));
    row.append(open);
    if(detailed)row.append(text);
    row.append(toggle);
    return row;
  }

  function panel(cls, label, openPanels) {
    const details = node('details', cls);
    details.dataset.qbPanel = cls;
    details.open = openPanels.has(cls);
    details.append(node('summary','',label));
    return details;
  }

  function paintResults(container, hero, stages, plan, owned) {
    container.replaceChildren();
    if (query.trim().length < 2) return;
    const text = query.trim().toLowerCase();
    // Names first; then what an item does ("anti heal", "antiheal", "stop healing"), same as global search.
    const q2 = window.CompanionUX?.searchQuery ? window.CompanionUX.searchQuery(text) : text;
    const byWhat = item => typeof matches === 'function' && typeof itemText === 'function' && matches(q2, itemText(item));
    const hits = items.filter(item => item.name.toLowerCase().includes(text) || byWhat(item))
      .sort((a,b) => Number(!a.name.toLowerCase().includes(text)) - Number(!b.name.toLowerCase().includes(text)) ||
        Number(!a.name.toLowerCase().startsWith(text)) - Number(!b.name.toLowerCase().startsWith(text)) ||
        a.name.localeCompare(b.name)).slice(0,6);
    if (!hits.length) { container.append(node('p','qb-note','No items match.')); return; }
    for (const item of hits) {
      const row = itemRow(item,hero,stages,'search');
      if (!owned.has(item.name) && !plan.includes(item.name)) {
        const add = command('Queue', () => {
          newBase(hero);
          plans[hero.id] = [item.name,...plan];
          write(QUEUE,plans);
          query = '';
          container.closest('details').open = false;
          render('next');
        },'qb-queue', 'Queue ' + item.name);
        row.insertBefore(add,row.lastChild);
      }
      container.append(row);
    }
    artRefresh();
  }

  function renderBonus(ids, total, openPanels, draft = false) {
    const section = node('section','qb-card qb-bonuses');
    const title = node('h3','qb-title',draft?'Planned bonuses':'Item bonuses');
    if (draft) section.append(title);
    else {
      const control = focusControl(command(plannedBonuses ? 'Show bought' : 'Include queue', () => {
        plannedBonuses = !plannedBonuses;
        render('bonus-mode');
      },'',plannedBonuses ? 'Show bought bonuses' : 'Include queued bonuses'),'bonus-mode');
      control.setAttribute('aria-pressed',String(plannedBonuses));
      const head = node('div','qb-head');
      head.append(title,control);
      section.append(head,node('p','qb-note',plannedBonuses ? 'Bought + queued items' : total + ' bought'));
    }
    const stats = itemBonuses(ids,snapshot,findItem);
    const list = node('dl','qb-stats');
    const special = node('dl','qb-stats');
    for (const [key,[text,unit,icon,additive]] of Object.entries(snapshot.definitions)) {
      const values = stats.rows.get(key);
      if (!values?.length) continue;
      const group = additive ? list : special;
      const name = node('dt');
      const iconKey = 'qb-icon:'+icon;
      const vector = node('img','qb-stat-icon');
      vector.alt = '';
      const embedded = artEmbedded[iconKey];
      vector.src = embeddedSvg(embedded) ? embedded : '../docs/wiki/art/game/companion-ui/property-icons/'+icon+'.svg';
      name.append(vector,document.createTextNode(text));
      const format = n => (n > 0 ? '+' : '') + Number(n.toFixed(2)).toLocaleString() + unit;
      const value = additive ? format(values.reduce((a,b) => a+b,0)) : values.map(format).join(' · ');
      group.append(name,node('dd','',value));
    }
    if (list.children.length) section.append(list);
    if (special.children.length) {
      const details = panel('qb-separate','Bonuses shown per item',openPanels);
      details.append(special);
      section.append(details);
    }
    if (!list.children.length && !special.children.length && ids.length) section.append(node('p','qb-note','No supported passive bonuses for these items.'));
    if (stats.uncovered) section.append(node('p','qb-note',stats.uncovered + (stats.uncovered===1 ? ' item has' : ' items have') + ' no bonus data in this snapshot.'));
    const note = node('p','qb-note qb-source');
    const source = node('a','','Stat data');
    source.href = snapshot.source;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    note.append(source);
    section.append(note);
    return section;
  }

  /* In match: one decision at a time (docs/testing-lab/experiments/2026-12-14-in-match.md).
     Buy next is the biggest thing on screen with one labelled action; a counter appears only
     while a threat is unhandled; everything for study lives in Plan build or under More. */
  // What the shop actually charges: owned components count toward an upgrade (same rule as the planner).
  const priceText = (item, owned) => {
    if (item.tier === 5) return 'Legendary';
    const full = prices[item.tier] || 0;
    const credit = owned ? upgradesOwned(item,owned).reduce((sum,name) => sum + (prices[I.get(name)?.tier] || 0),0) : 0;
    return full ? Math.max(0,full-credit).toLocaleString() : '';
  };
  const shortEffect = item => String(item.effect || '').replace(/;.*$/,'').replace(/\.$/,'');
  function upgradesOwned(item, owned) {
    return (item.components || []).map(id => findItem(id)?.name).filter(name => name && owned.has(name));
  }
  function moveToFront(hero, plan, name) {
    matchChange(hero);
    plans[hero.id] = [name,...plan.filter(n => n !== name)];
    write(QUEUE,plans);
  }
  function soul(text) {
    const s = node('span','lab-im-price');
    s.append(node('i','lab-im-soul'),document.createTextNode(text));
    s.firstChild.setAttribute('aria-hidden','true');
    return s;
  }
  function bigArt(item, cls) {
    const b = node('button','lab-im-art '+cls);
    b.type = 'button';
    b.dataset.item = item.name;
    b.dataset.tipHover = 'off';
    b.dataset.color = item.color;
    b.setAttribute('aria-label',item.name+'. Show details');
    b.innerHTML = itemArt(item);
    return b;
  }
  function boughtButton(item, hero, stages, text, cls, focus) {
    const b = focusControl(button('',() => mark(item.name,hero,stages,'',focus),'lab-im-bought '+cls,'Mark bought: '+item.name),focus === 'next-top' ? 'dock' : focus);
    b.dataset.matchName = item.name;
    b.dataset.tipOwn = '';
    b.setAttribute('aria-pressed','false');
    b.append(node('b','lab-im-check','✓'),document.createTextNode(' '+text));
    b.firstChild.setAttribute('aria-hidden','true');
    return b;
  }
  function counterCard(live, hero, stages, plan, rerender) {
    const item = I.get(live.answer);
    const card = node('section','lab-im-counter');
    card.setAttribute('aria-label',(live.need ? 'You need '+live.name.toLowerCase()+': buy ' : 'Counter: buy ')+item.name+(live.need ? '' : ' against '+live.name.toLowerCase()));
    const who = node('div','lab-im-who');
    live.from.forEach(id => { const f = window.CompanionThreats.face(id,'lab-im-face'); who.append(window.CompanionVersus?.link(f,id) || f); });
    const head = node('div','lab-im-counter-head');
    const glyph = live.need ? window.CompanionNativeUI?.icon(live.glyph,'native-filter-glyph') : window.CompanionThreats.icon?.(live.id);
    if (glyph) glyph.classList.add('lab-im-glyph');
    head.append(node('span','lab-kicker',live.need ? 'You need' : 'If you struggle with'),...(glyph?[glyph]:[]),node('b','lab-im-threat',live.name),who);
    card.append(head);
    const row = node('div','lab-im-row');
    const label = node('div','lab-im-label');
    const name = node('strong','lab-im-name',item.name);
    label.append(name,soul(priceText(item,new Set(bought[hero.id]||[]))),node('span','lab-im-why',live.why));
    const open = bigArt(item,'lab-im-art-mid');
    row.append(open,label);
    card.append(row);
    const actions = node('div','lab-im-counter-actions');
    actions.append(
      focusControl(button('Buy '+item.name+' next',() => {moveToFront(hero,plan,item.name);rerender('next-top')},'lab-im-swap','Make '+item.name+' your next purchase'),'swap'),
      focusControl(button('Not now',() => {if (live.need) delete needFor[hero.id]; else (notNow[hero.id] ||= new Set()).add(live.id);rerender('next')},'lab-im-notnow','Hide the '+live.name.toLowerCase()+' counter for this match'),'notnow'));
    card.append(actions);
    return card;
  }
  // "Filter by need" in Quick Buy: the Items page's need buttons, answered with one item.
  // Needs that match a counter threat reuse its answer list; the rest use the Items filter.
  const NEED_THREAT = {antiheal:'heal', mobility:'dive', cleanse:'stun'};
  const NEED_WHY = {defense:'Take less damage', control:'Slow or stop enemies', survival:'More health to stay alive', damage:'Kill faster', shred:'Break through tanky enemies'};
  function needAnswer(need, owned, plan) {
    const T = window.CompanionThreats, ux = window.CompanionUX;
    const [id,label,glyph] = need;
    let threatId = NEED_THREAT[id];
    if (id === 'defense') {
      const rows = T?.analyseTeam?.() || [];
      threatId = rows.find(r => r.id === 'gun' || r.id === 'spirit')?.id || 'gun';
    }
    const threat = T?.THREATS?.find(t => t.id === threatId);
    let answer = threat?.items.find(name => !owned.has(name) && I.has(name));
    if (!answer && ux?.shopMatches) {
      const rank = name => { const i = plan.indexOf(name); return i < 0 ? 1e3 : i; };
      answer = items.filter(item => item.tier < 5 && !owned.has(item.name) && ux.shopMatches(item,{purpose:id}))
        .sort((a,b) => rank(a.name)-rank(b.name) || a.tier-b.tier || a.name.localeCompare(b.name))[0]?.name;
    }
    if (!answer) return null;
    const team = T?.team || [];
    const from = threat ? team.filter(h => T.heroThreats(H.get(h)).includes(threat.id)) : [];
    return {id:'need-'+id, need:id, glyph, name:label, why:threat?.why || NEED_WHY[id] || label, answer, from};
  }

  // Quick build sheet (owner request 2026-12-15): pick a style and what to counter, and it builds
  // and saves a list. Saved builds are listed so you can switch to any of them. Reuses the shared
  // dialog, the .ux-segments control and the Filter by need buttons.
  const quickChoice = {};
  function openQuickBuild(hero, owned, opener) {
    const P = window.CompanionBuildPlanner, ux = window.CompanionUX, T = window.CompanionThreats;
    const pick = quickChoice[hero.id] ||= {style:'balanced', needs:[]};
    ux.modal('quickbuild','Quick build',(body,footer,d) => {
      const section = (title, ...kids) => { const s = node('section','qb-quick-part'); s.append(node('h3','lab-kicker',title),...kids); body.append(s); return s; };
      // Popular builds: the most-played in-game published builds for this hero (offline snapshot).
      const popular = P.metaBuilds?.(hero.id) || [];
      if (popular.length) {
        const list = node('ul','qb-quick-builds qb-quick-popular');
        for (const build of popular) {
          const li = node('li','');
          const text = node('span','qb-quick-name');
          text.append(node('strong','',build.name),node('small','',[build.tag,build.matches30d.toLocaleString()+' games',build.winRate+'% wins'].filter(Boolean).join(' · ')));
          // The in-game build code: search it in the game's build browser instead of retyping the build.
          if (build.buildId) {
            const code = node('span','qb-quick-code');
            code.append(node('small','','In-game code '),node('code','',String(build.buildId)));
            const copy = command('Copy',async () => {
              let ok = false;
              try { await navigator.clipboard.writeText(String(build.buildId)); ok = true; } catch {}
              window.dcToast?.({title:ok ? 'Copied build code '+build.buildId : 'Build code '+build.buildId});
            },'qb-quick-copy','Copy in-game build code for '+build.name);
            code.append(copy);
            text.append(code);
          }
          li.append(text,command('Use',() => use(build.items.filter(n => I.has(n)),build.name),'','Use '+build.name));
          list.append(li);
        }
        const info = P.metaInfo?.();
        const part = section('Popular builds',list);
        if (info) part.append(node('p','qb-quick-source','Most played in the last 30 days · in-game builds via deadlock-api.com · '+info.fetchedOn));
      }
      const styles = node('div','ux-segments qb-quick-style');
      styles.setAttribute('role','group'); styles.setAttribute('aria-label','Play for');
      for (const [id,label] of P.QUICK_STYLES) {
        const b = button(label,() => { pick.style = id; for (const x of styles.children) x.setAttribute('aria-pressed',String(x.dataset.value === id)); });
        b.dataset.value = id; b.setAttribute('aria-pressed',String(pick.style === id)); styles.append(b);
      }
      section('Play for',styles);
      const needs = node('div','lab-needs qb-quick-needs');
      needs.setAttribute('role','group'); needs.setAttribute('aria-label','Counter');
      for (const [id,label,glyph] of ux.needs) {
        const b = ux.needButton(id,label,glyph,() => {
          pick.needs = pick.needs.includes(id) ? pick.needs.filter(x => x !== id) : [...pick.needs,id];
          b.setAttribute('aria-pressed',String(pick.needs.includes(id)));
        });
        b.setAttribute('aria-pressed',String(pick.needs.includes(id)));
        needs.append(b);
      }
      const counter = section('Counter',needs);
      const team = T?.team || [];
      if (team.length) {
        const vs = node('p','qb-quick-vs');
        vs.append(node('span','','Enemies'));
        team.forEach(id => { const f = T.face?.(id,'lab-im-face'); if (f) vs.append(f); });
        counter.append(vs);
      }
      const builds = P.builds(hero.id);
      if (builds.length) {
        const list = node('ul','qb-quick-builds');
        for (const build of builds) {
          const li = node('li','');
          const text = node('span','qb-quick-name');
          text.append(node('strong','',build.name),node('small','',build.items.length+' items'));
          li.append(text,command('Use',() => use(build.items,build.name),'','Use '+build.name));
          list.append(li);
        }
        section('Your builds',list);
      }
      // Switching Quick Buy always offers Undo, so trying a build is safe mid-match.
      function use(items,name) {
        const before = window.CompanionQuickBuy.plan(hero);
        window.CompanionQuickBuy.save(hero,items); d.close();
        window.dcToast?.({title:'Using '+name,action:{label:'Undo',run:() => window.CompanionQuickBuy.save(hero,before)}});
      }
      const make = () => {
        const {items} = P.quickBuild(hero,{style:pick.style,needs:pick.needs,owned:[...owned]});
        const name = P.quickName(pick.style,pick.needs,team);
        P.saveBuild(hero.id,name,items);
        return {items,name};
      };
      footer.append(
        command('Cancel',() => d.close()),
        command('Save only',() => { const {name} = make(); d.close(); window.dcToast?.({title:'Saved '+name}); }),
        command('Save and use',() => { const {items,name} = make(); use(items,name); },'','',true));
    },opener);
  }

  function renderMatch({hero,stages,plan,marked,owned,pending,openPanels,modes,approach}) {
    const rerender = key => render(key);
    const threats = window.CompanionThreats;
    const chosen = needFor[hero.id];
    if (chosen && owned.has(chosen.item)) delete needFor[hero.id];
    const needDef = needFor[hero.id] && window.CompanionUX?.needs?.find(n => n[0] === needFor[hero.id].id);
    const needLive = needDef ? needAnswer(needDef,owned,plan) : null;
    if (needFor[hero.id] && needLive) needFor[hero.id].item = needLive.answer;
    const live = needLive || threats?.live?.(owned,notNow[hero.id]);
    const nextName = pending[0];
    const view = node('div','lab-im');
    view.append(matchBar(hero,plan,() => window.CompanionQuickBuy.save(hero,plan)));

    const enemies = node('div','lab-im-enemies');
    enemies.append(node('span','lab-kicker lab-im-enemy-label','Enemies'));
    if (threats?.enemyPicker) enemies.append(threats.enemyPicker(() => render()));
    if (window.CompanionBuildPlanner?.quickBuild && window.CompanionUX?.modal) {
      const quick = focusControl(command('Quick build',() => openQuickBuild(hero,owned,quick),'lab-im-quick','Make a Quick Buy list for this match'),'quick');
      enemies.append(quick);
    }
    if (threats?.team?.length > 1 && window.CompanionVersus) {
      const fight = focusControl(command('Watch out for',() => window.CompanionVersus.open('all',fight),'lab-im-fight','The ability to watch from each enemy'),'fight');
      enemies.append(fight);
    }
    view.append(enemies);
    const ux = window.CompanionUX;
    if (ux?.needs && ux.needButton) {
      const needs = node('div','lab-needs lab-im-needs');
      needs.setAttribute('role','group');
      needs.setAttribute('aria-label','What do you need?');
      needs.append(node('span','lab-kicker','Filter by need'));
      for (const [id,label,glyph] of ux.needs) {
        const b = ux.needButton(id,label,glyph,() => {
          if (needFor[hero.id]?.id === id) delete needFor[hero.id]; else needFor[hero.id] = {id,item:''};
          render('need-'+id);
        });
        focusControl(b,'need-'+id);
        b.setAttribute('aria-pressed',String(needFor[hero.id]?.id === id));
        needs.append(b);
      }
      view.append(needs);
    }

    const main = node('div','lab-im-main');
    const next = node('section','lab-im-next');
    next.setAttribute('aria-label','Buy next');
    if (nextName) {
      const item = I.get(nextName);
      const counters = live && live.answer === item.name && !queuedFor[hero.id]?.[item.name] ? live : null;
      const row = node('div','lab-im-row');
      row.dataset.itemId = item.id;
      row.dataset.buyMode = 'next';
      const label = node('div','lab-im-label');
      const parts = upgradesOwned(item,owned);
      // Queued to answer one enemy: say who and why, so it still makes sense ten minutes later.
      // Several enemies can share an answer: name the one it was queued for, else show them all.
      const answers = h => h?.versus?.items.find(([id]) => id === item.id)?.[1];
      const shared = counters ? [] : (threats?.team || []).filter(id => answers(H.get(id)));
      const asked = queuedFor[hero.id]?.[item.name], foes = shared.includes(asked) ? [asked] : shared;
      const why = counters ? counters.why : foes.length === 1 ? answers(H.get(foes[0])) : parts.length ? 'Upgrades '+parts.join(' + ') : shortEffect(item);
      label.append(node('strong','lab-im-name',item.name),soul(priceText(item,owned)),node('span','lab-im-why',why));
      if (counters) {
        const who = node('span','lab-im-for');
        who.append(node('span','',counters.name+':'));
        counters.from.forEach(id => who.append(threats.face(id,'lab-im-face')));
        label.append(who);
      } else if (foes.length) {
        const who = node('span','lab-im-for');
        who.append(node('span','',foes.length === 1 ? 'Against '+H.get(foes[0]).name : 'Against'));
        foes.forEach(id => { const f = threats.face(id,'lab-im-face'); who.append(window.CompanionVersus?.link(f,id) || f); });
        label.append(who);
      }
      row.append(bigArt(item,'lab-im-art-big'),label);
      next.append(node('div','lab-kicker','Buy next'),row,boughtButton(item,hero,stages,'I bought it','lab-im-bought-main','next'));
      const minor = node('div','lab-im-minor');
      const skip = focusControl(button('Skip for now',() => {
        const order = plan.filter(n => n !== item.name);
        const after = pending[1] ? order.indexOf(pending[1])+1 : order.length;
        order.splice(after,0,item.name);
        matchChange(hero);plans[hero.id] = order;write(QUEUE,plans);render('next');
      },'lab-im-link','Skip '+item.name+' for now'),'skip');
      skip.disabled = pending.length < 2;
      const details = button('Details ›',() => {},'lab-im-link','Details: '+item.name);
      details.dataset.item = item.name;
      details.dataset.tipHover = 'off';
      minor.append(skip);
      // Phone: the Bought shelf is far below, so a wrong tap can be taken back right here too.
      if (marked.length) {
        const last = marked[marked.length-1];
        minor.append(focusControl(button('Undo last',() => mark(last,hero,stages,'','next'),'lab-im-link lab-im-undo-top','Undo purchase of '+last),'undo-top'));
      }
      minor.append(details);
      next.append(minor);
    } else {
      if (marked.length) {
        // Mid-match: stay here. The counter card stays the next action; planning is a quiet link.
        next.classList.add('is-complete');
        next.append(node('div','lab-kicker','Buy next'),node('p','lab-im-done','✓ Build complete'),
          node('p','lab-im-empty','Buy the counter if one shows, or add an item under More.'),
          focusControl(button('Plan more in Build ›',() => go('hero/'+hero.id+'/planner'),'lab-im-link'),'add'));
      } else {
        next.append(node('div','lab-kicker','Buy next'),node('p','lab-im-empty','No items queued.'));
        next.append(focusControl(button('Plan a build',() => go('hero/'+hero.id+'/planner'),'lab-im-swap'),'add'));
      }
    }
    main.append(next);

    const rest = pending.slice(1);
    const then = node('section','lab-im-then');
    then.setAttribute('aria-label','Then');
    const thenHead = node('div','lab-im-head');
    thenHead.append(node('span','lab-kicker','Then'));
    then.append(thenHead);
    const chain = node('ol','lab-im-chain');
    rest.slice(0,3).forEach(name => {
      const item = I.get(name);
      const li = node('li','lab-im-step');
      const tile = focusControl(button('',() => mark(name,hero,stages,'','then-'+item.id),'lab-im-tile','Mark bought: '+name),'then-'+item.id);
      tile.dataset.color = item.color;
      const art = node('span','lab-im-tile-art');
      art.innerHTML = itemArt(item);
      if (upgradesOwned(item,owned).length) art.append(node('span','lab-im-upgrade','Upgrade'));
      tile.append(art,node('span','lab-im-tile-name',name),node('span','lab-im-tile-price',priceText(item,new Set([...owned,...pending.slice(0,pending.indexOf(name))]))));
      li.append(tile);
      chain.append(li);
    });
    if (rest.length > 3) chain.append(node('li','lab-im-more','+'+(rest.length-3)+' more'));
    // One place to edit order: the Build planner, opened on this live Quick Buy (reuse, not a second editor).
    const edit2 = focusControl(button('Edit order',() => go('hero/'+hero.id+'/planner/queue'),'lab-im-link','Edit '+hero.name+'’s order on the Build tab'),'edit');
    if (rest.length) { then.append(chain); } else then.append(node('p','lab-im-hint','Nothing else queued.'));
    then.append(edit2);
    main.append(then);
    view.append(main);

    const side = node('div','lab-im-side');
    if (live && live.answer !== nextName) side.append(counterCard(live,hero,stages,plan,rerender));
    const shelf = node('section','lab-im-shelf');
    shelf.setAttribute('aria-label','Bought');
    const shelfHead = node('div','lab-im-head');
    const spent = marked.reduce((sum,name) => sum + (prices[I.get(name)?.tier] || 0),0);
    const tally = node('span','lab-kicker','Bought · '+marked.length+(spent ? ' · '+spent.toLocaleString() : ''));
    tally.dataset.spent = spent;
    shelfHead.append(tally);
    if (marked.length) {
      const last = marked[marked.length-1];
      shelfHead.append(focusControl(button('Undo last',() => mark(last,hero,stages,'','next'),'lab-im-link lab-undo-buy','Undo purchase of '+last),'undo-last'));
    }
    shelf.append(shelfHead);
    if (marked.length) {
      const row = node('div','lab-im-owned');
      marked.forEach(name => {
        const item = I.get(name);
        if (!item) return;
        const b = focusControl(button('',() => mark(name,hero,stages,'','next'),'lab-im-owned-item','Undo purchase of '+name),'own-'+item.id);
        b.innerHTML = itemArt(item)+'<span class="lab-im-owned-check" aria-hidden="true">✓</span>';
        b.append(node('span','lab-im-owned-name',name));
        b.title = name+' · tap to undo';
        row.append(b);
      });
      shelf.append(row,node('span','lab-im-hint','Tap an item to undo'));
    }
    side.append(shelf);
    const shelfFoot = node('div','qb-footer lab-im-shelf-foot');
    shelf.append(shelfFoot);
    view.append(side);

    // Study material, closed by default.
    const more = panel('lab-im-more-panel','More: add an item, bonuses',openPanels);
    const add = panel('qb-add','Add an item',openPanels);
    const search = node('input','qb-search');
    search.type = 'search';
    search.placeholder = 'Search by item name';
    search.setAttribute('aria-label','Search Quick Buy items');
    search.value = query;
    const results = node('div','qb-results');
    search.addEventListener('input',() => {query=search.value;paintResults(results,hero,stages,plan,owned)});
    add.append(search,results);
    const bonusIds = unique(marked.map(name => I.get(name)?.id).filter(Boolean));
    const reset = focusControl(command('Reset match',async () => {
      const ok = window.dcConfirm ? await window.dcConfirm({title:'Reset match?',body:'Clears bought items and the enemy team, and puts your build back in its own order.',ok:'Reset match',danger:true}) : confirm('Clear bought items and the enemy team?');
      if (!ok || !root?.isConnected || currentHero.id !== hero.id) return;
      resetMatch(hero);
      threats?.clear();
      render('next-top');
    }),'reset');
    reset.dataset.matchReset = '';
    reset.disabled = !marked.length && !threats?.team?.length;
    // Between matches this is the first thing you need, so it sits under the Bought shelf, not in More.
    if (!reset.disabled) shelfFoot.append(reset);
    more.append(add,renderBonus(bonusIds,marked.length,openPanels));
    if (approach) { const hidden = node('div'); hidden.hidden = true; hidden.append(approach); more.append(hidden); }

    // Phone: the same action, pinned where the thumb is.
    const dock = node('div','lab-im-dock');
    if (nextName) dock.append(boughtButton(I.get(nextName),hero,stages,'I bought '+nextName,'lab-im-bought-dock','next-top'));

    root.setAttribute('aria-label','In match');
    root.replaceChildren(modes,view,more,dock);
    if (add.open) paintResults(results,hero,stages,plan,owned);
  }

  function render(focus) {
    if (!root?.isConnected || !currentHero || profileTab !== 'builds') return;
    const hero = currentHero;
    const stages = buildStyle === 'hybrid' ? hero.stages : altBuild(hero,buildStyle);
    const plan = getPlan(hero,stages);
    const marked = bought[hero.id] || [];
    const owned = new Set(marked);
    const pending = activeQueue(stages,plan,marked,name => I.get(name));
    const openPanels = new Set([...root.querySelectorAll('details[open][data-qb-panel]')].map(el => el.dataset.qbPanel));
    const approach = root.querySelector('#profileStyle')?.closest('label') || document.getElementById('profileStyle')?.closest('label');

    // The full planner is the hero's Build tab (#hero/<id>/planner). This tab keeps Quick Buy and counters.
    const modes = node('div','qb-modes lab-im-top');
    // On the hero page the hero tabs already hold Quick Buy, so no second Explore | Build | Quick Buy
    // row here (owner request 2026-12-15). "Edit order" under Then opens the Build planner.
    modes.hidden = true;
    if (!edit) {
      renderMatch({hero,stages,plan,marked,owned,pending,openPanels,modes,approach});
      artRefresh();
      focusAfter(focus);
      return;
    }
    const layout = node('div','qb-layout');
    layout.classList.toggle('lab-match-editing',edit);
    const queue = node('section','qb-card qb-shop');
    const tail = node('section','lab-queue-tail');
    tail.setAttribute('aria-label','Remaining purchase queue');
    const head = node('div','qb-head');
    const toggleEdit = focusControl(command(edit ? 'Done' : 'Edit queue', () => {
      edit = !edit;
      render('edit');
    },'',edit ? 'Done editing queue' : ''),'edit');
    toggleEdit.setAttribute('aria-pressed',String(edit));
    head.append(node('h3','qb-title','Edit order'),toggleEdit);
    queue.append(head);
    if (edit) {
      const controls = node('div','qb-edit-controls');
      if (approach) controls.append(approach);
      if (owns(plans,hero.id)) controls.append(command('Restore suggested queue',() => {
        newBase(hero);delete plans[hero.id];write(QUEUE,plans);render('edit');
      }));
      queue.append(controls);
    } else if (approach) {
      const hidden = node('div');
      hidden.hidden = true;
      hidden.append(approach);
      queue.append(hidden);
    }

    const add = panel('qb-add','Add an item',openPanels);
    focusControl(add.firstChild,'add');
    const search = node('input','qb-search');
    search.type = 'search';
    search.placeholder = 'Search by item name';
    search.setAttribute('aria-label','Search Quick Buy items');
    search.value = query;
    const results = node('div','qb-results');
    search.addEventListener('input',() => {query=search.value;paintResults(results,hero,stages,plan,owned)});
    add.addEventListener('toggle',() => {
      if (add.open && add.isConnected && document.activeElement === add.firstChild) search.focus();
    });
    add.append(search,results);
    const visible = edit ? pending : pending.slice(0,3);
    const createRow = (name,index) => {
      const row = itemRow(I.get(name),hero,stages,index===0?'next':'queue');
      if (index===0 && !edit) row.classList.add('is-next');
      if (edit) {
        const editActions = node('div','qb-edit-actions');
        const move = (offset,label) => {
          const neighbor = pending[index+offset];
          const control = focusControl(command(label,() => {
            const order = [...plan];
            const a = order.indexOf(name), b = order.indexOf(neighbor);
            [order[a],order[b]] = [order[b],order[a]];
            newBase(hero);plans[hero.id] = order;write(QUEUE,plans);
            render('move-'+offset+name);
          },'',(offset<0?'Move earlier: ':'Move later: ')+name),'move-'+offset+name);
          control.disabled = !neighbor;
          return control;
        };
        editActions.append(move(-1,'Up'),move(1,'Down'),command('Remove',() => {
          newBase(hero);plans[hero.id] = plan.filter(item => item!==name);write(QUEUE,plans);render('edit');
        },'','Remove from queue: '+name));
        row.append(editActions);
      }
      return row;
    };
    if (visible.length) {
      if(edit){
        queue.append(node('p','qb-note',pending.length+' queued'));
        visible.forEach((name,index)=>queue.append(createRow(name,index)));
      }else{
        const lead=node('div','lab-next-purchase');
        lead.append(node('div','lab-kicker','Buy next'),createRow(visible[0],0));
        const item=I.get(visible[0]);
        if(window.CompanionUX?.shopTile){
          const connected=connectionTable(item,hero,stages,contextFor(item,hero,stages));
          if(connected)lead.append(connected);
        }
        queue.append(lead);
        if(visible.length>1)tail.append(node('h3','lab-upcoming','Coming up'));
        visible.slice(1).forEach((name,index)=>tail.append(createRow(name,index+1)));
      }
    } else queue.append(node('p','qb-note','Queue empty. Add an item to plan your next buy.'));
    if (!edit && pending.length>3) {
      const rest = panel('qb-more','Show '+(pending.length-3)+' more in queue',openPanels);
      pending.slice(3).forEach((name,index) => rest.append(createRow(name,index+3)));
      tail.append(rest);
    }

    tail.append(add);
    const bonusIds = unique((plannedBonuses ? [...marked,...pending] : marked).map(name => I.get(name)?.id).filter(Boolean));
    const bonus = renderBonus(bonusIds,marked.length,openPanels);
    layout.append(queue);
    const bonusDetails=panel('lab-bonus-details','Item bonuses · '+marked.length+' bought',openPanels);
    bonusDetails.append(bonus);
    const inventory = panel('qb-owned','Bought items · '+marked.length,openPanels);
    if (marked.length) marked.forEach(name => {if (I.has(name)) inventory.append(itemRow(I.get(name),hero,stages,'owned'))});
    else inventory.append(node('p','qb-note','No purchases marked yet.'));
    const threats = window.CompanionThreats?.section?.({
      owned,card:(name,note) => itemRow(I.get(name),hero,stages,'counter',note),
      rerender:() => render()
    });
    if(threats){
      threats.node.prepend(node('h3','qb-title qb-counter-title','Enemy counters'));
      layout.append(threats.node);
    }
    layout.append(tail);
    const reset = focusControl(command('Reset match',async () => {
      const ok = window.dcConfirm ? await window.dcConfirm({title:'Reset match?',body:'Clears bought items and the enemy team, and puts your build back in its own order.',ok:'Reset match',danger:true}) : confirm('Clear bought items and the enemy team?');
      if (!ok || !root?.isConnected || currentHero.id !== hero.id) return;
      resetMatch(hero);
      window.CompanionThreats?.clear();
      render('add');
    }),'reset');
    reset.dataset.matchReset = '';
    reset.disabled = !marked.length && !window.CompanionThreats?.team?.length;
    const actions = node('div','qb-footer');
    actions.append(reset);
    root.setAttribute('aria-label','Match Quick Buy');
    const secondary=node('div','lab-build-secondary');
    secondary.append(inventory,bonusDetails,actions);
    const status=node('div','lab-match-status');
    const tally=node('div','lab-match-tally');
    tally.append(node('strong','',marked.length+' bought'),node('span','',pending.length+' remaining'));
    status.append(tally);
    if(marked.length){
      const last=marked[marked.length-1];
      const undo=focusControl(command('Undo last buy',()=>mark(last,hero,stages,'','next'),'lab-undo-buy','Undo purchase of '+last),'undo-last');
      status.append(undo);
    }
    status.setAttribute('aria-label','Match purchase progress');
    root.replaceChildren(modes,status,layout,secondary);
    if (add.open) paintResults(results,hero,stages,plan,owned);
    artRefresh();
    focusAfter(focus);
  }

  function mount() {
    const select = document.getElementById('profileStyle');
    const host = select?.closest('.panel');
    if (!host || !currentHero || profileTab !== 'builds' || document.getElementById('profile').hidden || !snapshot) return;
    const key = currentHero.id+'|'+buildStyle;
    if (root?.isConnected && host.contains(root) && mountedKey===key) return;
    if (mountedHero!==currentHero.id) { edit=false;plannedBonuses=false;query=''; }
    mountedHero=currentHero.id;
    mountedKey=key;
    for (const el of host.children) {
      if (el.matches('.notice,.bar,.bar-label,h3') || (el.tagName==='DIV' && el.querySelector(':scope > .itembtn'))) el.dataset.matchOriginal='';
    }
    for (const heading of host.querySelectorAll(':scope > h3')) {
      if (heading.nextElementSibling?.tagName==='DIV') heading.nextElementSibling.dataset.matchOriginal='';
    }
    root=node('div','mb-root qb-root');
    root.setAttribute('aria-label','Match Quick Buy');
    select.closest('label').after(root);
    render();
    // Phone, mid-match: open straight onto Buy next instead of the hero banner.
    if (matchMedia('(max-width:760px)').matches) {
      let landed = -1;
      const land = () => {
        const card = root?.isConnected && root.querySelector('.lab-im-next');
        if (!card || (landed >= 0 && Math.abs(window.scrollY-landed) > 2)) return; // the player scrolled: leave them be
        // Land below the sticky hero bar (it shows once the portrait card scrolls away).
        const bar = window.CompanionUX?.heroSticky?.measure?.() || 0;
        window.scrollTo({top:Math.max(0,card.getBoundingClientRect().top+window.scrollY-12-bar),behavior:'instant'});
        landed = window.scrollY;
      };
      // Twice: once now, once after late art and fonts settle the layout.
      setTimeout(() => requestAnimationFrame(land),60);
      setTimeout(land,500);
    }
  }
  const target=document.getElementById('profileContent');
  if (target) {
    new MutationObserver(mount).observe(target,{childList:true,subtree:true});
    window.addEventListener('hashchange',mount);
    mount();
    // usability.js (shared need buttons, shop tiles) loads after this file: redraw once it is ready.
    window.addEventListener('load',() => { if (root?.isConnected) render(); },{once:true});
  }
})();
