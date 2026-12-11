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
  // What your team lacks. Each gap names up to three heroes (not already picked) who fill it.
  function gaps(team, all, taken) {
    if (team.length < 2) return [];
    const free = all.filter(h => !taken.has(h.id));
    const pick = test => free.filter(test).slice(0, 3).map(h => h.id);
    const out = [];
    const has = tag => team.some(h => h.tags.includes(tag));
    if (!has('Healing')) out.push({ id: 'heal', name: 'No healing', color: '#82d5a0', note: 'Someone to keep you alive', heroes: pick(h => h.tags.includes('Healing')) });
    const guns = team.filter(gunny).length, spirit = team.filter(spirity).length;
    if (guns >= team.length - 1 && spirit <= 1) out.push({ id: 'spirit', name: 'Mostly gun damage', color: '#b495ed', note: 'Add spirit damage', heroes: pick(h => (h.ratio?.[2] || 0) >= 60) });
    else if (spirit >= team.length - 1 && guns <= 1) out.push({ id: 'gun', name: 'Mostly spirit damage', color: '#efa64a', note: 'Add gun damage', heroes: pick(h => (h.ratio?.[0] || 0) >= 50) });
    if (!has('Control')) out.push({ id: 'stun', name: 'Little control', color: '#8fb6e8', note: 'Someone to stun and hold', heroes: pick(h => h.tags.includes('Control')) });
    if (!has('Tank / brawler')) out.push({ id: 'tank', name: 'No front line', color: '#cdbb94', note: 'Someone to take the hits', heroes: pick(h => h.tags.includes('Tank / brawler')) });
    return out.filter(g => g.heroes.length);
  }
  function clean(value, valid) {
    return [...new Set((Array.isArray(value) ? value : []).filter(id => typeof id === 'string' && valid(id)))].slice(0, SIZE);
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { SIZE, STORE, HEADS, norm, role, gaps, clean };
    return;
  }

  const doc = root.document;
  const reduce = () => root.matchMedia('(prefers-reduced-motion: reduce)').matches || doc.documentElement.classList.contains('companion-reduce-motion');
  let mine = [];
  try { mine = clean(JSON.parse(root.localStorage.getItem(STORE) || '[]'), id => H.has(id)); } catch {}
  const saveMine = () => { try { root.localStorage.setItem(STORE, JSON.stringify(mine)); } catch {} };
  const theirs = () => root.CompanionThreats ? root.CompanionThreats.team : [];
  const setTheirs = ids => root.CompanionThreats?.setTeam(ids);
  const page = () => doc.getElementById('team');
  function el(tag, cls, text) { const n = doc.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  const art = (key, fallback) => { const u = typeof artCandidates === 'function' ? artCandidates(key) : []; return u[0] || fallback || ''; };
  const plate = n => { const v = typeof artEmbedded !== 'undefined' ? artEmbedded['intro-name:' + n] : null; return typeof v === 'string' && /^(?:data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+|art\/[0-9a-f]{16}\.svg)$/.test(v) ? v : ''; };

  function strip(id, i, side, open) {
    const b = el('button', 'tb-strip' + (id ? '' : ' is-empty'));
    b.type = 'button';
    b.style.setProperty('--i', String(i));
    b.addEventListener('click', () => open(b));
    if (!id) {
      b.append(el('span', 'tb-add', '+'), el('small', 'tb-add-label', 'Add hero'));
      b.setAttribute('aria-label', 'Add heroes to ' + (side === 'enemy' ? 'the enemy team' : 'your team'));
      return b;
    }
    const h = H.get(id), n = norm(h.name), [r, what] = role(h), cfg = root.CompanionHeroIntro?.HEROES?.[n];
    b.dataset.hero = id;
    b.setAttribute('aria-label', h.name + ', ' + r + ': ' + what + '. Change ' + (side === 'enemy' ? 'the enemy team' : 'your team'));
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
    b.append(pic, name, el('b', 'tb-role', r), el('small', 'tb-what', what));
    return b;
  }

  let shown = { mine: [], theirs: [] }, wasVisible = false;
  function render() {
    const p = page();
    if (!p || p.hidden) { wasVisible = false; return; }
    const entering = !wasVisible; wasVisible = true;
    const enemy = theirs().filter(id => H.has(id));
    mine = mine.filter(id => !enemy.includes(id));
    p.replaceChildren();
    const head = el('div', 'tb-head');
    head.append(el('h1', '', 'Team builder'), el('p', 'tb-sub', 'Pick both teams. See what yours is missing and what to buy against theirs.'));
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
        h.append(clear);
      }
      const row = el('div', 'tb-row');
      const open = b => root.CompanionUX?.pickTeam?.(ids, b, value => {
        if (key === 'enemy') setTheirs(value); else { mine = clean(value, x => H.has(x)); saveMine(); }
        render();
      }, { max: SIZE, title: label, taken: key === 'enemy' ? mine : enemy });
      for (let i = 0; i < SIZE; i++) row.append(strip(ids[i], i, key, open));
      box.append(h, row);
      return box;
    };
    const vs = el('div', 'tb-vs', 'VS'); vs.setAttribute('aria-hidden', 'true');
    board.append(side('Your team', mine, 'mine'), vs, side('Enemy team', enemy, 'enemy'));
    // Notes: your gaps, and what to buy against them.
    const notes = el('div', 'tb-notes');
    const face = id => { const f = el('span', 'tb-face'); f.innerHTML = heroArt(H.get(id)); return f; };
    const needs = el('section', 'tb-card'); needs.append(el('h3', '', 'Your team needs'));
    const taken = new Set([...mine, ...enemy]);
    const g = gaps(mine.map(id => H.get(id)), heroes, taken);
    if (mine.length < 2) needs.append(el('p', 'tb-hint', 'Add at least two of your heroes to see what the team is missing.'));
    else if (!g.length) needs.append(el('p', 'tb-hint', 'No obvious gaps. Nice balance.'));
    for (const x of g) {
      const line = el('div', 'tb-line'); line.style.setProperty('--c', x.color);
      const row = el('div', 'tb-row-line'), faces = el('span', 'tb-faces');
      x.heroes.forEach(id => faces.append(face(id)));
      row.append(faces, el('span', 'tb-to', '→'), el('span', 'tb-note', x.note));
      line.append(el('b', '', x.name), row);
      needs.append(line);
    }
    const against = el('section', 'tb-card is-enemy'); against.append(el('h3', '', 'Against them'));
    const T = root.CompanionThreats;
    const rows = T ? T.THREATS.map(t => ({ t, from: enemy.filter(id => T.heroThreats(H.get(id)).includes(t.id)) })).filter(r => r.from.length).sort((a, b) => b.from.length - a.from.length).slice(0, 3) : [];
    if (!enemy.length) against.append(el('p', 'tb-hint', 'Add the enemy heroes to see what to buy against them.'));
    else if (!rows.length) against.append(el('p', 'tb-hint', 'No clear threat from these heroes.'));
    for (const r of rows) {
      const line = el('div', 'tb-line'); line.style.setProperty('--c', r.t.color);
      const row = el('div', 'tb-row-line'), faces = el('span', 'tb-faces');
      r.from.forEach(id => faces.append(face(id)));
      row.append(faces, el('span', 'tb-to', '→'));
      line.append(el('b', '', r.t.name), row);
      const item = el('button', 'tb-item'); item.type = 'button'; item.dataset.item = r.t.items[0]; item.dataset.tipHover = 'off';
      item.setAttribute('aria-label', r.t.items[0] + ': ' + r.t.why + '. Show details');
      item.innerHTML = itemArt(I.get(r.t.items[0]));
      item.append(el('span', '', r.t.items[0]));
      row.append(item);
      against.append(line);
    }
    notes.append(needs, against);
    p.append(head, board, notes, el('p', 'tb-foot', 'Roles and suggestions are rules of thumb from hero tags, not matchup data. The enemy team is shared with Builds.'));
    if (typeof artRefresh === 'function') artRefresh();
    jump(p, entering);
    shown = { mine: mine.slice(), theirs: enemy.slice() };
  }
  // Everyone jumps in at once, a little staggered: yours from the left, theirs from the
  // right. On a change only the new heroes jump.
  function jump(p, all) {
    if (reduce()) return;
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
  const go = () => render();
  root.addEventListener('hashchange', go);
  if (doc.readyState === 'complete') go(); else root.addEventListener('load', go, { once: true });
  root.CompanionTeamBuilder = { role, gaps, render, get mine() { return mine.slice(); } };
})(typeof window !== 'undefined' ? window : globalThis);
