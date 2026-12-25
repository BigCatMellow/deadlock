/* Team builder (Tools > Team builder): your team on the left, the enemy on the right.
   Each hero is a tall, thin card (full-body character over their background art, name
   plate, role and a few words on what they do). They all jump in at once, a little
   staggered. Underneath: what your team is missing (with heroes who fill the gap) and what
   to buy against theirs (the same threat rules as Builds).

   Roles, gaps and threats are rules of thumb from this guide's hero tags and build mix, not
   matchup data; see docs/team-builder.md. The enemy team is shared with Builds. */
(function (root) {
  'use strict';
  const SIZE = 6;
  const STORE = 'deadlock-your-team-v1';
  // Heroes banned this match (Deadlock's ranked bans). Nobody can play them.
  const BAN_STORE = 'deadlock-banned-v1';
  // Where each hero's head sits in their character picture (x, y as fractions), so the
  // thin cards always show the face.
  const HEADS = { abrams: [.5, .1], apollo: [.4, .06], baba: [.55, .22], bebop: [.5, .06], billy: [.58, .1], calico: [.39, .07], celeste: [.55, .1], deadmandanny: [.38, .12], drifter: [.53, .1], dynamo: [.32, .12], graves: [.47, .12], greytalon: [.39, .08], haze: [.45, .08], holliday: [.47, .14], infernus: [.76, .12], ivy: [.52, .14], kelvin: [.25, .12], ladygeist: [.45, .08], lash: [.53, .12], mcginnis: [.4, .1], mina: [.45, .27], mirage: [.51, .08], mokrill: [.4, .07], nurseharrow: [.62, .1], paige: [.32, .12], paradox: [.55, .07], pocket: [.58, .08], ratking: [.52, .12], rem: [.38, .32], seven: [.48, .33], shiv: [.65, .1], silver: [.58, .15], sinclair: [.67, .12], solomon: [.5, .12], thedoorman: [.55, .14], venator: [.58, .1], victor: [.43, .1], vindicta: [.68, .07], violet: [.65, .1], viscous: [.56, .06], vyper: [.45, .12], warden: [.47, .1], wraith: [.48, .15], yamato: [.38, .06] };
  const norm = x => String(x ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
  // One role per hero, by the first tag that defines it.
  function role(h) {
    const t = h?.tags || [];
    if (t.includes('Healing')) return ['Healer', 'Keeps allies alive'];
    if (t.includes('Tank / brawler')) return ['Tank', 'Soaks damage up front'];
    if (t.includes('Assassin')) return ['Diver', 'Jumps the backline'];
    if (t.includes('Control')) return ['Control', 'Stuns and locks down'];
    if (t.includes('Gunplay')) return ['Gunner', 'Steady gun damage'];
    return ['Spirit', 'Burst from abilities'];
  }
  const gunny = h => (h.ratio?.[0] || 0) >= 35, spirity = h => (h.ratio?.[2] || 0) >= 45;
  // What your team lacks. Each gap names up to `limit` heroes (not already picked) who fill it.
  function gaps(team, all, taken, limit = 3) {
    if (team.length < 2) return [];
    const free = all.filter(h => !taken.has(h.id));
    const out = [];
    const add = (g, test) => { g.test = test; g.heroes = free.filter(test).slice(0, limit).map(h => h.id); out.push(g); };
    const has = tag => team.some(h => h.tags.includes(tag));
    if (!has('Healing')) add({ id: 'heal', name: 'No healing', color: '#82d5a0', note: 'Someone to keep you alive', fix: 'Adds healing' }, h => h.tags.includes('Healing'));
    const guns = team.filter(gunny).length, spirit = team.filter(spirity).length;
    if (guns >= team.length - 1 && spirit <= 1) add({ id: 'spirit', name: 'Mostly gun damage', color: '#b495ed', note: 'Add spirit damage', fix: 'Adds spirit damage' }, h => (h.ratio?.[2] || 0) >= 60);
    else if (spirit >= team.length - 1 && guns <= 1) add({ id: 'gun', name: 'Mostly spirit damage', color: '#efa64a', note: 'Add gun damage', fix: 'Adds gun damage' }, h => (h.ratio?.[0] || 0) >= 50);
    if (!has('Control')) add({ id: 'stun', name: 'Little control', color: '#8fb6e8', note: 'Someone to stun and hold', fix: 'Adds control' }, h => h.tags.includes('Control'));
    if (!has('Tank / brawler')) add({ id: 'tank', name: 'No front line', color: '#cdbb94', note: 'Someone to take the hits', fix: 'Adds a front line' }, h => h.tags.includes('Tank / brawler'));
    return out.filter(g => g.heroes.length);
  }
  // Heroes who handle what the enemy brings (rule of thumb, by tag).
  const ANSWERS = {
    dive: { why: 'Locks down their divers', test: h => h.tags.includes('Control') },
    heal: { why: 'Bursts through their healing', test: h => h.tags.includes('Assassin') },
    gun: { why: 'Soaks their gunfire', test: h => h.tags.includes('Tank / brawler') },
    spirit: { why: 'Soaks their spirit burst', test: h => h.tags.includes('Tank / brawler') }
  };
  // Bringing a role your team does not have yet: what that adds.
  const BRINGS = { Healer: 'Brings a healer', Tank: 'Brings a tank', Diver: 'Brings a diver', Control: 'Brings control', Gunner: 'Brings a gunner', Spirit: 'Brings spirit burst' };
  // Suggested heroes for your team: anyone who fills a gap or answers one of the enemy's two
  // biggest threats; heroes who do more of these rank first. While the team has open slots
  // and that leaves room, heroes who bring a role you don't have yet fill the rest, so a
  // balanced team still gets suggestions. `prefer(id)` (favorites, playtests) breaks ties.
  // taken: picked, enemy and banned heroes. At most `max`. Map id -> reasons.
  function suggestions(team, enemy, all, taken, threatsOf, max = 6, prefer = () => 0) {
    const reasons = new Map();
    const note = (h, why) => { if (taken.has(h.id)) return; const r = reasons.get(h.id) || []; if (!r.includes(why)) r.push(why); reasons.set(h.id, r); };
    for (const g of gaps(team, all, taken, Infinity)) all.filter(g.test).forEach(h => note(h, g.fix));
    if (enemy.length && threatsOf) {
      const count = new Map();
      for (const e of enemy) for (const t of threatsOf(e)) count.set(t, (count.get(t) || 0) + 1);
      const top = [...count].filter(([t]) => ANSWERS[t]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([t]) => ANSWERS[t]);
      for (const a of top) all.filter(a.test).forEach(h => note(h, a.why));
    }
    const order = new Map(all.map((h, i) => [h.id, i]));
    const rank = list => list.sort((a, b) => b[1].length - a[1].length || prefer(b[0]) - prefer(a[0]) || order.get(a[0]) - order.get(b[0]));
    const out = rank([...reasons]).slice(0, max);
    if (out.length < max && team.length && team.length < SIZE) {
      const have = new Set(team.map(h => role(h)[0])), seen = new Set(out.map(x => x[0]));
      const fill = all.filter(h => !taken.has(h.id) && !seen.has(h.id) && !have.has(role(h)[0])).map(h => [h.id, [BRINGS[role(h)[0]]]]);
      out.push(...rank(fill).slice(0, max - out.length));
    }
    return new Map(out);
  }
  // How you have felt about a hero lately: the average of your last `n` playtests (1-10).
  function feel(trials, id, n = 3) {
    const last = (Array.isArray(trials) ? trials : []).filter(t => t && t.hero === id && Array.isArray(t.ratings) && t.ratings.length).slice(-n);
    if (!last.length) return null;
    const avg = last.reduce((a, t) => a + t.ratings.reduce((x, y) => x + y, 0) / t.ratings.length, 0) / last.length;
    return { score: Math.round(avg * 10) / 10, count: last.length };
  }
  function clean(value, valid) {
    return [...new Set((Array.isArray(value) ? value : []).filter(id => typeof id === 'string' && valid(id)))].slice(0, SIZE);
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { SIZE, STORE, BAN_STORE, HEADS, ANSWERS, BRINGS, norm, role, gaps, suggestions, feel, clean };
    return;
  }

  const doc = root.document;
  const reduce = () => root.matchMedia('(prefers-reduced-motion: reduce)').matches || doc.documentElement.classList.contains('companion-reduce-motion');
  let mine = [];
  try { mine = clean(JSON.parse(root.localStorage.getItem(STORE) || '[]'), id => H.has(id)); } catch {}
  // One hero on your team is you: they become the hero the app shops for.
  const saveMine = () => { if (mine.length === 1 && typeof state !== 'undefined' && state.recent[0] !== mine[0]) { state.recent = [mine[0], ...state.recent.filter(x => x !== mine[0])].slice(0, 8); persist(); }
    try { root.localStorage.setItem(STORE, JSON.stringify(mine)); } catch {} };
  let bans = [];
  try { bans = clean(JSON.parse(root.localStorage.getItem(BAN_STORE) || '[]'), id => H.has(id)); } catch {}
  const saveBans = () => { try { root.localStorage.setItem(BAN_STORE, JSON.stringify(bans)); } catch {} };
  // Favorites and heroes you enjoyed lately win ties between suggestions.
  const prefer = id => {
    const st = typeof state !== 'undefined' ? state : null, f = feel(st?.trials, id);
    return (st?.favorites?.includes(id) ? 1 : 0) + (f ? (f.score - 5) / 5 : 0);
  };
  const theirs = () => root.CompanionThreats ? root.CompanionThreats.team : [];
  const setTheirs = ids => root.CompanionThreats?.setTeam(ids);
  const page = () => doc.getElementById('team');
  function el(tag, cls, text) { const n = doc.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  const art = (key, fallback) => { const u = typeof artCandidates === 'function' ? artCandidates(key) : []; return u[0] || fallback || ''; };
  const plate = n => { const v = typeof artEmbedded !== 'undefined' ? artEmbedded['intro-name:' + n] : null; return typeof v === 'string' && /^(?:data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+|art\/[0-9a-f]{16}\.svg)$/.test(v) ? v : ''; };

  let compact=false; // Cinematic is the default view (owner decision 2026-12-15)
  function strip(id, i, side, open) {
    const b = el('button', 'tb-strip' + (id ? '' : ' is-empty'));
    b.type = 'button';
    b.style.setProperty('--i', String(i));
    // An enemy opens how to fight them; Edit in the heading changes the team.
    if (id && side === 'enemy' && H.get(id).versus) b.dataset.versus = id;
    else b.addEventListener('click', () => open(b));
    if (!id) {
      b.append(el('span', 'tb-add', '+'), el('small', 'tb-add-label', 'Add hero'));
      b.setAttribute('aria-label', 'Add heroes to ' + (side === 'enemy' ? 'the enemy team' : 'your team'));
      return b;
    }
    const h = H.get(id), n = norm(h.name), [r, what] = role(h), cfg = root.CompanionHeroIntro?.HEROES?.[n];
    b.dataset.hero = id;
    b.setAttribute('aria-label', h.name + ', ' + r + ': ' + what + '. ' + (side === 'enemy' ? 'How to play against them' : 'Change your team'));
    if(compact){
      const portrait=el('span','tb-compact-face');
      portrait.setAttribute('aria-hidden','true');portrait.innerHTML=teamIcon(h);
      const name=el('span','tb-compact-name',h.name);
      const roleLabel=el('small','tb-compact-role',r);
      b.append(portrait,name,roleLabel);
      // Same hero name plate as every other picker (owner choice); the role stays as a small label.
      root.CompanionUX?.heroPlate?.(b, id);
      return b;
    }
    const pic = el('span', 'tb-pic'); pic.setAttribute('aria-hidden', 'true');
    const scene = art('intro-scene:' + n, cfg?.scene), fig = art('intro:' + n, cfg?.src);
    if (scene) { const s = el('img', 'tb-scene'); s.alt = ''; s.decoding = 'async'; s.src = scene; pic.append(s); }
    if (fig) {
      const f = el('img', 'tb-fig'); f.alt = ''; f.decoding = 'async';
      const [hx, hy] = HEADS[n] || [.5, .1];
      pic.style.setProperty('--hx', hx); pic.style.setProperty('--hy', hy);
      f.addEventListener('load', () => { if (f.naturalHeight) pic.style.setProperty('--ar', (f.naturalWidth / f.naturalHeight).toFixed(3)); }, { once: true });
      f.src = fig; pic.append(f);
    } else {
      pic.classList.add('is-card');
      pic.insertAdjacentHTML('beforeend', heroArt(h));
    }
    const mark = plate(n), name = el('span', 'tb-name');
    if (mark) { const im = el('img', 'tb-plate'); im.alt = ''; im.src = mark; im.addEventListener('error', () => { name.textContent = h.name; im.remove(); }, { once: true }); name.append(im); }
    else name.textContent = h.name;
    pic.append(el('b', 'tb-role', r));
    b.append(pic, name);
    return b;
  }

  let shown = { mine: [], theirs: [] }, wasVisible = false;
  function render() {
    const p = page();
    if (!p || p.hidden) { wasVisible = false; return; }
    const entering = !wasVisible; wasVisible = true;
    // A banned hero can't be on either team.
    if (theirs().some(id => bans.includes(id))) setTheirs(theirs().filter(id => !bans.includes(id)));
    const enemy = theirs().filter(id => H.has(id));
    const before = mine.length;
    mine = mine.filter(id => !enemy.includes(id) && !bans.includes(id));
    if (mine.length !== before) saveMine();
    p.replaceChildren();p.classList.toggle('lab-team-compact',compact);
    // Heading straight under the page, so it gets the shared page-title style.
    const heading=el('div','lab-team-head');
    heading.append(el('h1','','Team builder'));
    const views=el('div','ux-segments lab-team-views');views.setAttribute('role','group');views.setAttribute('aria-label','Team layout');
    for(const [label,value] of [['Compact',true],['Cinematic',false]]){
      const control=el('button','',label);control.type='button';control.setAttribute('aria-pressed',String(compact===value));
      control.addEventListener('click',()=>{if(compact===value)return;compact=value;render();p.querySelector('.lab-team-views button[aria-pressed="true"]')?.focus({preventScroll:true})});
      views.append(control);
    }
    heading.append(views);
    const head=[heading];
    // Bans: tap + to mark the heroes banned this match.
    const banRow = el('section', 'tb-bans'); banRow.setAttribute('aria-label', 'Banned heroes');
    const banHead = el('h2', 'tb-side-head');
    banHead.append(el('span', '', 'Banned'));
    const openBans = b => root.CompanionUX?.pickTeam?.(bans, b, value => { bans = clean(value, x => H.has(x)); saveBans(); render(); }, { max: SIZE, title: 'Banned heroes', tone: 'enemy' });
    const banList = el('div', 'tb-ban-list');
    for (const id of bans) {
      const b = el('button', 'tb-ban'); b.type = 'button'; b.dataset.hero = id;
      b.innerHTML = heroArt(H.get(id)) + '<span class="tb-ban-x" aria-hidden="true"></span>';
      b.title = H.get(id).name + ' (banned)';
      b.setAttribute('aria-label', H.get(id).name + ' is banned. Change bans');
      b.addEventListener('click', () => openBans(b));
      banList.append(b);
    }
    if (bans.length < SIZE) {
      const plus = el('button', 'tb-ban is-empty'); plus.type = 'button';
      plus.append(el('span', 'tb-add', '+'));
      plus.setAttribute('aria-label', bans.length ? 'Change bans' : 'Add banned heroes');
      plus.addEventListener('click', () => openBans(plus));
      banList.append(plus);
    }
    if (bans.length) {
      const clear = el('button', 'tb-clear', 'Clear'); clear.type = 'button'; clear.setAttribute('aria-label', 'Clear bans');
      clear.addEventListener('click', () => { bans = []; saveBans(); render(); });
      banList.append(clear);
    }
    banRow.append(banHead, banList);
    const board = el('div', 'tb-board');
    const side = (label, ids, key) => {
      const box = el('section', 'tb-side' + (key === 'enemy' ? ' is-enemy' : ''));
      box.setAttribute('aria-label', label);
      const h = el('h2', 'tb-side-head');
      h.append(el('span', '', label), el('span', 'tb-count', ids.length + ' / ' + SIZE));
      if (ids.length) {
        const clear = el('button', 'tb-clear', 'Clear'); clear.type = 'button';
        clear.setAttribute('aria-label', 'Clear ' + label.toLowerCase());
        clear.addEventListener('click', () => { if (key === 'enemy') setTheirs([]); else { mine = []; saveMine(); } render(); });
        if (key === 'enemy') {
          const edit = el('button', 'tb-clear', 'Edit'); edit.type = 'button';
          edit.setAttribute('aria-label', 'Edit the enemy team');
          edit.addEventListener('click', () => open(edit));
          h.append(edit);
        }
        h.append(clear);
      }
      const row = el('div', 'tb-row');
      if(compact)row.classList.add('lab-team-slots');
      const open = b => root.CompanionUX?.pickTeam?.(ids, b, value => {
        if (key === 'enemy') setTheirs(value); else { mine = clean(value, x => H.has(x)); saveMine(); }
        render();
        // The next step (Watch out for, Quick Buy) must be on screen, not hidden under the phone's bottom bar.
        if (key === 'enemy') page().querySelector('.tb-quick')?.scrollIntoView({ block: 'nearest' });
      }, key === 'enemy' ? { max: SIZE, title: label, taken: mine, banned: bans, tone: 'enemy' } : {
        max: SIZE, title: label, taken: enemy, banned: bans, feel: id => feel(typeof state !== 'undefined' ? state.trials : [], id),
        // Suggestions follow your picks as you make them.
        suggest: picked => suggestions(picked.map(x => H.get(x)), enemy.map(x => H.get(x)), heroes, new Set([...picked, ...enemy, ...bans]), threatsOf, SIZE, prefer)
      });
      for (let i = 0; i < SIZE; i++) row.append(strip(ids[i], i, key, open));
      box.append(h, row);
      return box;
    };
    // With the enemies in, the next step comes first: no scrolling past both teams for it.
    const quick = el('div', 'tb-quick'), watch = root.CompanionVersus?.button(), hero = root.CompanionVersus?.me();
    if (watch) quick.append(watch);
    if (watch && hero) {
      const buy = el('button', 'vs-open', hero.name + '’s Quick Buy'); buy.type = 'button';
      buy.addEventListener('click', () => root.CompanionUX.goTo('hero/' + hero.id + '/builds'));
      quick.append(buy);
    }
    const vs = el('div', 'tb-vs', 'VS'); vs.setAttribute('aria-hidden', 'true');
    board.append(side('Your team', mine, 'mine'), vs, side('Enemy team', enemy, 'enemy'));
    // Notes: your gaps, and what to buy against them.
    const notes = el('div', 'tb-notes');
    // Inline mentions use the outlined minimap heads, exactly like Quick Buy's enemy row (owner rule).
    const mini = (host, id) => { const f = root.CompanionThreats?.face?.(id, 'tb-mini'); if (f) host.append(...f.childNodes); else host.innerHTML = teamIcon(H.get(id)); };
    const face = id => { const f = el('span', 'tb-face is-mini'); mini(f, id); return f; };
    // A suggested hero's face adds them to your team.
    const add = (id, why) => {
      const b = el('button', 'tb-face tb-add-face is-mini'); b.type = 'button'; b.dataset.hero = id;
      mini(b, id); b.insertAdjacentHTML('beforeend', '<span class="tb-plus" aria-hidden="true">+</span>');
      const full = mine.length >= SIZE;
      b.disabled = full;
      b.title = H.get(id).name + ' · ' + why;
      b.setAttribute('aria-label', (full ? 'Your team is full. ' : 'Add ') + H.get(id).name + (full ? '' : ' to your team') + ': ' + why.toLowerCase());
      b.addEventListener('click', () => { if (mine.length < SIZE && !mine.includes(id)) { mine.push(id); root.CompanionSounds?.heroPick(id); saveMine(); render(); } });
      return b;
    };
    const threatsOf = h => root.CompanionThreats ? root.CompanionThreats.heroThreats(h) : [];
    const needs = el('section', 'tb-card'); needs.append(el('h3', '', 'Your team needs'));
    const taken = new Set([...mine, ...enemy, ...bans]);
    const g = gaps(mine.map(id => H.get(id)), heroes, taken);

    if (mine.length >= SIZE && !g.length) needs.append(el('p', 'tb-hint', 'Team full. No obvious gaps.'));
    for (const x of g) {
      const line = el('div', 'tb-line'); line.style.setProperty('--c', x.color);
      const row = el('div', 'tb-row-line'), faces = el('span', 'tb-faces');
      x.heroes.forEach(id => faces.append(add(id, x.fix)));
      row.append(faces, el('span', 'tb-to', '→'), el('span', 'tb-note', x.note));
      line.append(el('b', '', x.name), row);
      needs.append(line);
    }
    // No gaps (or fewer than two picks) but open slots: still suggest who to fill them with.
    if (mine.length && mine.length < SIZE && !g.length) {
      const fill = [...suggestions(mine.map(id => H.get(id)), enemy.map(id => H.get(id)), heroes, taken, threatsOf, 4, prefer)];
      if (fill.length) {
        const open = SIZE - mine.length;
        const line = el('div', 'tb-line'); line.style.setProperty('--c', '#bca477');
        const row = el('div', 'tb-row-line'), faces = el('span', 'tb-faces tb-fill');
        fill.forEach(([id, why]) => faces.append(add(id, why[0])));
        row.append(faces, el('span', 'tb-to', '\u2192'), el('span', 'tb-note', open + ' more to pick'));
        line.append(el('b', '', mine.length >= 2 ? 'Balanced so far' : 'Fill the team'), row);
        needs.append(line);
      }
    }
    const against = el('section', 'tb-card is-enemy'); against.append(el('h3', '', 'Against them'));
    const T = root.CompanionThreats;
    // Same ranking Quick Buy uses, with what you've already bought or skipped this match.
    const qb = root.CompanionQuickBuy, me = root.CompanionVersus?.me();
    const owned = new Set(me && qb ? qb.bought(me) : []), skip = me && qb?.skipped ? qb.skipped(me) : new Set();
    const ranked = T?.ranked ? T.ranked(owned, skip) : [];
    const firstLive = ranked.find(r => !r.handled);
    const rows = ranked.slice(0, 3).map(r => ({ t: r, from: r.from, item: r.answer, handled: r.handled, now: r === firstLive }));
    if (enemy.length && !rows.length) against.append(el('p', 'tb-hint', 'No clear threat from these heroes.'));
    for (const r of rows) {
      const line = el('div', 'tb-line'); line.style.setProperty('--c', r.t.color);
      const row = el('div', 'tb-row-line'), faces = el('span', 'tb-faces');
      r.from.forEach(id => { const f = face(id); faces.append(root.CompanionVersus?.link(f, id) || f); });
      row.append(faces, el('span', 'tb-to', '→'));
      const title = el('b', '', '');
      if (T.icon) title.append(T.icon(r.t.id));
      title.append(document.createTextNode(r.t.name));
      if (r.now && me) { const tag = el('span', 'tb-now', 'In Quick Buy'); tag.title = 'This is the counter ' + me.name + '’s Quick Buy shows right now'; title.append(tag); }
      if (r.handled) { line.classList.add('is-handled'); title.append(el('span', 'tb-done', owned.has(r.item) || r.t.items.some(n => owned.has(n)) ? '✓ Bought' : 'Skipped')); }
      line.append(title, row);
      const item = el('button', 'tb-item'); item.type = 'button'; item.dataset.item = r.item; item.dataset.tipHover = 'off';
      item.setAttribute('aria-label', r.item + ': ' + r.t.why + '. Show details');
      item.dataset.counterReason=r.t.why;
      item.innerHTML = itemArt(I.get(r.item));
      item.append(el('span', '', r.item));
      row.append(item);
      line.append(el('p','lab-team-reason',r.t.why));
      // Or bring a hero who handles it.
      const answer = ANSWERS[r.t.id];
      const bring = answer ? heroes.filter(h => !taken.has(h.id) && answer.test(h)).sort((a, b) => prefer(b.id) - prefer(a.id)).slice(0, 3) : [];
      if (bring.length) {
        const or = el('div', 'tb-row-line tb-bring'), faces = el('span', 'tb-faces');
        bring.forEach(h => faces.append(add(h.id, answer.why)));
        or.append(el('span', 'tb-or', 'or bring'), faces, el('span', 'tb-note', answer.why));
        line.append(or);
      }
      against.append(line);
    }
    // An empty card is just a heading with nothing under it; show each once it has something to say.
    needs.hidden = needs.children.length < 2; against.hidden = against.children.length < 2;
    notes.append(needs, against);
    p.append(...head, ...(quick.children.length ? [quick] : []), board, notes, banRow);
    if (typeof artRefresh === 'function') artRefresh();
    jump(p, entering);
    shown = { mine: mine.slice(), theirs: enemy.slice() };
  }
  // Everyone jumps in at once, a little staggered: yours from the left, theirs from the
  // right. On a change only the new heroes jump.
  function jump(p, all) {
    if (reduce() || compact) return;
    p.querySelectorAll('.tb-strip[data-hero]').forEach(s => {
      const enemy = !!s.closest('.is-enemy'), id = s.dataset.hero, k = Number(s.style.getPropertyValue('--i')) || 0;
      if (!all && (enemy ? shown.theirs : shown.mine).includes(id)) return;
      const delay = k * 55 + (enemy ? 30 : 0) + (k % 2) * 25;
      s.animate([
        { opacity: 0, transform: `translate(${enemy ? 60 : -60}px,${-30 - (k % 3) * 12}px) rotate(${enemy ? 6 : -6}deg) scale(.9)` },
        { opacity: 1, transform: 'translate(0,6px) rotate(0deg) scale(1.02)', offset: .75 },
        { opacity: 1, transform: 'none' }], { duration: 520, delay, easing: 'cubic-bezier(.2,.8,.3,1.2)', fill: 'backwards' });
    });
  }
  const show = () => render();
  root.addEventListener('hashchange', show);
  if (doc.readyState === 'complete') show(); else root.addEventListener('load', show, { once: true });
  root.CompanionTeamBuilder = { role, gaps, render, get mine() { return mine.slice(); } };
})(typeof window !== 'undefined' ? window : globalThis);
