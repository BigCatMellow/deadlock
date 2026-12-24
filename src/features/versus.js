/* Playing against a hero: tap any enemy to see how to fight them.
   One sheet (the shared dialog): the enemy team across the top, one line on how to play it,
   the two abilities to respect with what to do about each, and two items that answer them.
   "All" lists the one ability to respect from every enemy, for a glance before a fight.

   Advice is src/data/versus.json (hero.versus): rules of thumb written for this guide from
   the game's own ability descriptions, not live matchup data. See docs/versus.md. */
(function (root) {
  'use strict';
  // Your hero: the last one you opened who is not on the enemy team. Looking an enemy up must
  // never make the app think you are playing them.
  function myHero(recent, enemies, valid) {
    return (recent || []).find(id => valid(id) && !enemies.includes(id)) || null;
  }
  if (typeof module === 'object' && module.exports) { module.exports = { myHero }; return; }
  const doc = root.document;
  function el(tag, cls, text) { const n = doc.createElement(tag); if (cls) n.className = cls; n.dataset.fx = 'versus'; if (text !== undefined) n.textContent = text; return n; }
  const team = () => root.CompanionThreats?.team || [];
  const me = () => H.get(myHero(typeof state !== 'undefined' ? state.recent : [], team(), id => H.has(id)));
  const itemById = id => items.find(i => i.id === id);
  const face = (id, cls) => { const f = el('span', 'vs-face ' + (cls || '')); f.setAttribute('aria-hidden', 'true'); f.append(...root.CompanionThreats.face(id, 'vs-face-art').childNodes); return f; };
  function disc(h, ability) {
    const d = el('span', 'vs-disc'), img = el('img');
    d.setAttribute('aria-hidden', 'true');
    img.alt = ''; img.dataset.art = abilityKey(h, ability); img.decoding = 'async';
    d.append(img);
    return d;
  }
  function watchRow(h, [id, text]) {
    const i = h.abilities.findIndex(a => a.id === id), ability = h.abilities[i];
    const row = el('div', 'vs-watch'), words = el('div', 'vs-words'), name = el('b', '', ability.name);
    if (i === 3) name.append(el('small', 'vs-ult', 'Ultimate'));
    words.append(name, el('span', 'vs-do', text));
    row.append(disc(h, ability), words);
    return row;
  }
  let justQueued = '';
  function itemRow([id, why], redraw, foe) {
    const item = itemById(id), hero = me(), qb = root.CompanionQuickBuy;
    const row = el('div', 'vs-item'), words = el('div', 'vs-words');
    const art = el('button', 'vs-item-art');
    art.type = 'button'; art.dataset.item = item.name; art.dataset.tipHover = 'off'; art.dataset.color = item.color;
    art.setAttribute('aria-label', item.name + '. Show details');
    art.innerHTML = itemArt(item);
    const price = [0, 800, 1600, 3200, 6400][item.tier];
    const name = el('b', '', item.name);
    if (price) name.append(el('small', 'vs-price', price.toLocaleString()));
    words.append(name, el('span', 'vs-do', why));
    row.append(art, words);
    if (hero && qb) {
      const bought = qb.bought(hero).includes(item.name), next = !bought && qb.plan(hero).filter(n => !qb.bought(hero).includes(n))[0] === item.name;
      if (bought) row.append(el('span', 'vs-state', '✓ Bought'));
      else {
        // One button, two steps: queue it, then record it.
        const b = el('button', 'vs-buy' + (next ? ' is-next' : ''), next ? 'I bought it' : 'Buy next'); b.type = 'button';
        b.setAttribute('aria-label', next ? 'Mark bought: ' + item.name : 'Make ' + item.name + ' the next buy for ' + hero.name);
        // A quick second tap must not record a purchase: the button says what just happened first.
        if (next && justQueued === item.name) {
          b.textContent = '✓ Next up'; b.setAttribute('aria-disabled', 'true');
          setTimeout(() => { justQueued = ''; b.textContent = 'I bought it'; b.removeAttribute('aria-disabled'); }, 1200);
        }
        b.addEventListener('click', () => {
          if (b.getAttribute('aria-disabled')) return;
          if (next) qb.buy(hero, item.name); else { justQueued = item.name; qb.buyNext(hero, item.name, foe); }
          redraw();
        });
        row.append(b);
      }
    }
    return row;
  }
  // The advice itself, shared by the sheet and the hero's Overview.
  function advice(h, redraw) {
    const box = el('div', 'vs-card');
    box.append(el('p', 'vs-plan', h.versus.plan));
    const watch = el('div', 'vs-list'); h.versus.watch.forEach(w => watch.append(watchRow(h, w)));
    const buy = el('div', 'vs-list vs-items'); h.versus.items.forEach(w => buy.append(itemRow(w, redraw, h.id)));
    box.append(watch, buy);
    return box;
  }
  function open(id, opener) {
    const ux = root.CompanionUX;
    if (!ux?.modal || (id !== 'all' && !H.get(id)?.versus)) return;
    let shown = id;
    ux.modal('versus', 'Playing against', (body, footer, d) => {
      const draw = focus => {
        const enemies = team().filter(x => H.get(x)?.versus), h = H.get(shown);
        d.querySelector('h2').textContent = h ? 'Against ' + h.name : 'Watch out for';
        if (root.CompanionHeroSplash) root.CompanionHeroSplash.paintAccent(d, h);
        body.replaceChildren();
        if (enemies.length > 1 && (!h || enemies.includes(shown))) {
          const strip = el('div', 'vs-strip'); strip.setAttribute('role', 'group'); strip.setAttribute('aria-label', 'Enemy team');
          for (const x of ['all', ...enemies]) {
            const b = el('button', 'vs-tab'); b.type = 'button'; b.dataset.versusTab = x;
            b.setAttribute('aria-pressed', String(x === shown));
            if (x === 'all') b.textContent = 'All'; else { b.append(face(x)); b.setAttribute('aria-label', H.get(x).name); b.title = H.get(x).name; }
            b.addEventListener('click', () => { shown = x; draw(true); });
            strip.append(b);
          }
          body.append(strip);
        }
        if (h) body.append(advice(h, () => draw(false)));
        else {
          const list = el('div', 'vs-list');
          for (const x of enemies) {
            const e = H.get(x), [aid, text] = e.versus.watch[0], ability = e.abilities.find(a => a.id === aid);
            const row = el('button', 'vs-watch vs-row'); row.type = 'button';
            const words = el('span', 'vs-words'), name = el('b', '', ability.name);
            name.append(el('small', 'vs-ult', e.name));
            words.append(name, el('span', 'vs-do', text));
            row.append(face(x, 'is-big'), words);
            row.addEventListener('click', () => { shown = x; draw(true); });
            list.append(row);
          }
          body.append(list);
        }
        footer.replaceChildren();
        if (h) {
          const more = el('button', '', 'All abilities'); more.type = 'button';
          more.addEventListener('click', () => { d.close(); ux.goTo('hero/' + h.id); });
          footer.append(more);
          const done = el('button', 'primary', 'Done'); done.type = 'button'; done.addEventListener('click', () => d.close());
          footer.append(done);
        }
        if (focus) body.querySelector('.vs-tab[aria-pressed="true"]')?.focus({ preventScroll: true });
        if (typeof artRefresh === 'function') artRefresh();
      };
      draw(false);
    }, opener);
  }
  // Any enemy face marked data-versus opens the sheet, wherever it is drawn.
  doc.addEventListener('click', e => {
    const b = e.target.closest?.('[data-versus]');
    if (b) { e.preventDefault(); open(b.dataset.versus, b); }
  });
  doc.addEventListener('keydown', e => {
    const b = (e.key === 'Enter' || e.key === ' ') && e.target.matches?.('span[data-versus]') ? e.target : null;
    if (b) { e.preventDefault(); open(b.dataset.versus, b); }
  });
  // An inline face (a span) becomes a control; faces inside buttons are left alone.
  function link(node, id) {
    const h = H.get(id);
    if (!h?.versus) return node;
    node.dataset.versus = id; node.tabIndex = 0; node.setAttribute('role', 'button');
    node.setAttribute('aria-label', 'How to play against ' + h.name); node.title = h.name;
    return node;
  }
  // Hero page Overview: the same advice, for anyone who looks an enemy up there.
  const profile = doc.getElementById('profileContent');
  function overview() {
    const h = typeof currentHero !== 'undefined' ? currentHero : null;
    if (!profile || !h?.versus || typeof profileTab === 'undefined' || profileTab !== 'overview' || profile.querySelector('.vs-panel')) return;
    const panel = el('div', 'panel vs-panel');
    panel.append(el('h2', '', 'Playing against ' + h.name), advice(h, () => { panel.remove(); overview(); }));
    profile.append(panel);
    if (typeof artRefresh === 'function') artRefresh();
  }
  // An enemy's page has the same tabs as yours, so its Quick Buy is easily taken for your own:
  // the way back to your build sits right under the tabs (same control as Home's).
  function back() {
    const h = typeof currentHero !== 'undefined' ? currentHero : null, mine = me(), bar = profile.querySelector(':scope>.tabbar');
    const old = profile.querySelector(':scope>.vs-back');
    if (!h || !mine || !bar || !team().includes(h.id)) { old?.remove(); return; }
    if (old) return;
    const b = el('button', 'ux-continue vs-back', 'Back to ' + mine.name + '’s Quick Buy'); b.type = 'button';
    b.addEventListener('click', () => root.CompanionUX.goTo('hero/' + mine.id + '/builds'));
    bar.after(b);
  }
  const onProfile = () => { overview(); back(); };
  if (profile) { new MutationObserver(() => queueMicrotask(onProfile)).observe(profile, { childList: true }); onProfile(); }
  // "Watch out for": every place that shows the enemy team gets the same way in.
  function button(cls) {
    if (team().length < 2) return null;
    const b = el('button', 'vs-open ' + (cls || '')); b.type = 'button'; b.dataset.versus = 'all';
    const faces = el('span', 'vs-open-faces'); team().forEach(id => faces.append(face(id)));
    b.append(el('span', '', 'Watch out for'), faces);
    b.setAttribute('aria-label', 'Watch out for: the ability to respect from each enemy');
    return b;
  }
  // A new match in one go, with the usual pickers: you, then them, then what to buy.
  function start(opener) {
    const ux = root.CompanionUX;
    ux.pickHero('', opener, id => {
      if (!H.has(id)) return;
      setTimeout(() => ux.pickTeam([], opener, ids => { root.CompanionThreats.setTeam(ids); root.CompanionQuickBuy.reset(H.get(id)); ux.goTo('hero/' + id + '/builds'); }, { title: 'Enemy team', taken: [id], tone: 'enemy' }));
    }, 'Who are you playing?');
  }
  // Home: one tap to the enemies while a match is on (only when a team is set).
  function home() {
    const page = doc.getElementById('home'), after = page?.querySelector('.lab-resume') || page?.querySelector('.lab-dispatch');
    page?.querySelectorAll('.vs-open').forEach(b => b.remove());
    if (!after || page.hidden) return;
    const watch = button(), fresh = el('button', 'vs-open', 'New match'); fresh.type = 'button';
    fresh.addEventListener('click', () => start(fresh));
    after.after(...(watch ? [watch, fresh] : [fresh]));
    if (typeof artRefresh === 'function') artRefresh();
  }
  root.addEventListener('hashchange', () => queueMicrotask(home));
  if (doc.readyState === 'complete') home(); else root.addEventListener('load', home, { once: true });
  root.CompanionVersus = { open, link, me, button };
})(typeof window !== 'undefined' ? window : globalThis);
