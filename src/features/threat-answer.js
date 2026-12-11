/* Builds tab: what to buy against the enemy team, at a glance.
   Tap the enemy heroes once; the biggest threat they bring and the item that answers it
   show as one card, with the other threats on one line underneath (tap one to make it the
   main answer). Built for a few seconds' glance during a match.

   The threats and answer items come from this guide's own data: the "Adapt to opponents"
   lists that used to be the Counters tab, and each hero's tags and build mix. They are a
   rule of thumb, not verified per-matchup advice; the rules are listed in
   docs/threat-answer.md. Match-build.js draws the section; this file holds the model,
   the saved team and the markup. */
(function (root) {
  'use strict';
  // Threat -> what answers it (first one not yet owned is suggested), in tie-break order.
  const THREATS = [
    { id: 'heal', name: 'Healing', color: '#82d5a0', why: 'Cuts their healing', items: ['Healbane', 'Toxic Bullets', 'Decay'] },
    { id: 'gun', name: 'Gunfire', color: '#efa64a', why: 'Take less gun damage', items: ['Bullet Resilience', 'Metal Skin'] },
    { id: 'spirit', name: 'Spirit', color: '#b495ed', why: 'Take less spirit damage', items: ['Spirit Resilience', 'Spellbreaker'] },
    { id: 'stun', name: 'Stuns', color: '#8fb6e8', why: 'Shake off stuns and disables', items: ['Dispel Magic', 'Unstoppable'] },
    { id: 'dive', name: 'Divers', color: '#7fd4c1', why: 'Get away when they jump you', items: ['Warp Stone', 'Extra Stamina'] }
  ];
  const TEAM_SIZE = 6;
  const STORE = 'deadlock-enemy-team-v1';
  // Which threats a hero brings, from their tags and build mix ([weapon, vitality, spirit] %).
  function heroThreats(h) {
    const tags = h?.tags || [], [weapon = 0, , spirit = 0] = h?.ratio || [];
    const out = [];
    if (tags.includes('Healing')) out.push('heal');
    if (weapon >= 35 || (tags.includes('Gunplay') && weapon >= 25)) out.push('gun');
    if (spirit >= 45) out.push('spirit');
    if (tags.includes('Control')) out.push('stun');
    if (tags.includes('Assassin')) out.push('dive');
    return out;
  }
  // Rank the team's threats: most enemies first, then the fixed order above. A threat whose
  // answers are all owned is covered and drops out. `pin` moves one threat to the front.
  function analyse(team, lookupHero, owned, pin) {
    const has = name => owned.has(name);
    const rows = THREATS.map((t, order) => {
      const from = team.filter(id => heroThreats(lookupHero(id)).includes(t.id));
      const answer = t.items.find(n => !has(n)) || null;
      return { ...t, order, from, answer };
    }).filter(r => r.from.length && r.answer);
    rows.sort((a, b) => b.from.length - a.from.length || a.order - b.order);
    const i = rows.findIndex(r => r.id === pin);
    if (i > 0) rows.unshift(...rows.splice(i, 1));
    return rows;
  }
  function cleanTeam(value, valid) {
    const ids = Array.isArray(value) ? value : [];
    return [...new Set(ids.filter(id => typeof id === 'string' && valid(id)))].slice(0, TEAM_SIZE);
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { THREATS, TEAM_SIZE, STORE, heroThreats, analyse, cleanTeam };
    return;
  }

  for (const threat of THREATS) threat.items = threat.items.map(ref => findItem(ref)?.name).filter(Boolean);
  const doc = root.document;
  let team = [], pin = '';
  try {
    const raw = JSON.parse(root.localStorage.getItem(STORE) || '{}');
    team = cleanTeam(raw.team, id => typeof H !== 'undefined' && H.has(id));
    pin = typeof raw.pin === 'string' ? raw.pin : '';
  } catch {}
  const save = () => { try { root.localStorage.setItem(STORE, JSON.stringify({ team, pin })); } catch {} };
  const GLYPH = {
    heal: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
    gun: '<path d="M3 10h12l6 2-6 2H3z"/>',
    spirit: '<path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z"/>',
    stun: '<path d="M13 2L4 14h6l-2 8 9-12h-6z"/>',
    dive: '<path d="M4 6l6 6-6 6M11 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linejoin="round"/>'
  };
  const glyph = (id, size) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true" focusable="false">${GLYPH[id]}</svg>`;
  function el(tag, cls, text) { const n = doc.createElement(tag); if (cls) n.className = cls; n.dataset.fx = 'threat-answer'; if (text !== undefined) n.textContent = text; return n; }
  function face(id, cls) {
    const h = H.get(id), f = el('span', cls || 'mb-face');
    f.innerHTML = heroArt(h);
    return f;
  }

  // The section at the top of Builds. ctx: { owned:Set, card(name, note), rerender(), next:{name, done, total} }
  function section(ctx) {
    const box = el('section', 'mb-threat');
    // Enemy team: tap any face or + to pick the whole team at once (tap heroes on and off).
    const row = el('div', 'mb-team');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', 'Enemy team');
    // Heroes marked banned in the Team builder can't be on the enemy team.
    const banned = () => { try { const v = JSON.parse(root.localStorage.getItem('deadlock-banned-v1') || '[]'); return Array.isArray(v) ? v.filter(id => H.has(id)) : []; } catch { return []; } };
    const open = b => {
      if (typeof root.CompanionUX?.pickTeam !== 'function') return;
      root.CompanionUX.pickTeam(team, b, value => {
        team = cleanTeam(value, x => H.has(x));
        save(); ctx.rerender();
      }, { max: TEAM_SIZE, title: 'Enemy team', tone: 'enemy', banned: banned() });
    };
    team.forEach(id => {
      const b = el('button', 'mb-slot is-on'); b.type = 'button';
      b.append(face(id, 'mb-slot-face'));
      b.setAttribute('aria-label', 'Enemy: ' + H.get(id).name + '. Change enemy team');
      b.addEventListener('click', () => open(b));
      row.append(b);
    });
    if (team.length < TEAM_SIZE) {
      const b = el('button', 'mb-slot'); b.type = 'button'; b.textContent = '+';
      b.setAttribute('aria-label', team.length ? 'Add enemy heroes' : 'Pick the enemy team');
      b.addEventListener('click', () => open(b));
      row.append(b);
    }
    const label = el('span', 'mb-team-label', 'Enemy team');
    row.append(label);
    if (team.length) {
      const clear = el('button', 'mb-team-clear', 'Clear');
      clear.type = 'button';
      clear.setAttribute('aria-label', 'Clear the enemy team');
      clear.addEventListener('click', () => { team = []; pin = ''; save(); ctx.rerender(); });
      row.append(clear);
    }
    box.append(row);
    const rows = team.length ? analyse(team, id => H.get(id), ctx.owned, pin) : [];
    if (!team.length) { box.append(el('p', 'mb-threat-hint', 'Add who you’re up against to see what to buy for it.')); return { node: box, answered: false }; }
    if (!rows.length) { box.append(el('p', 'mb-threat-hint', 'No clear threat from these heroes yet. Follow your build.')); return { node: box, answered: false }; }
    // The answer: biggest threat -> the item for it.
    const top = rows[0], answer = el('div', 'mb-answer');
    answer.style.setProperty('--threat', top.color);
    const threat = el('div', 'mb-threat-main');
    const ring = el('span', 'mb-threat-ring'); ring.innerHTML = glyph(top.id, 44);
    const what = el('div', 'mb-threat-what'); what.append(el('b', '', top.name));
    const src = el('span', 'mb-threat-src');
    top.from.forEach(id => src.append(face(id, 'mb-face')));
    src.setAttribute('aria-label', 'From ' + top.from.map(id => H.get(id).name).join(', '));
    what.append(src); threat.append(ring, what);
    const arrow = el('span', 'mb-threat-arrow', '→'); arrow.setAttribute('aria-hidden', 'true');
    const card = ctx.card(top.answer, top.why);
    card.classList.add('mb-answer-card');
    answer.append(threat, arrow, card);
    box.append(answer);
    // The other threats, one tap to make any of them the main answer.
    if (rows.length > 1) {
      const also = el('div', 'mb-also');
      also.setAttribute('role', 'group');
      also.setAttribute('aria-label', 'Other threats');
      rows.slice(1).forEach(r => {
        const b = el('button', 'mb-also-item'); b.type = 'button';
        b.style.setProperty('--threat', r.color);
        b.setAttribute('aria-label', r.name + ' from ' + r.from.length + ': ' + r.answer + '. Show as main answer');
        const g = el('span', 'mb-also-glyph'); g.innerHTML = glyph(r.id, 18);
        const art = el('span', 'mb-also-art'); art.innerHTML = itemArt(I.get(r.answer));
        b.append(g, el('span', 'mb-also-name', r.name), el('span', 'mb-also-to', '→'), art, el('span', 'mb-also-item-name', r.answer));
        b.addEventListener('click', () => { pin = r.id; save(); ctx.rerender(); });
        also.append(b);
      });
      box.append(also);
    }
    return { node: box, answered: true, top: top.id };
  }

  root.CompanionThreats = {
    THREATS, heroThreats, section,
    get team() { return team.slice(); },
    setTeam(ids) { team = cleanTeam(ids, x => H.has(x)); save(); },
    clear() { team = []; pin = ''; save(); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
