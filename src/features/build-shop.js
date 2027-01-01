/* The look and the filters of the game's own shop, for the Build tab and the Items page (owner requests 2026-12-31).
   Pages on the side (All, Weapon, Spirit, Vitality, Popular), a filter row with tick lists, and four
   price boxes on each category page. build-planner.js owns the draft, the cards and every click on a
   card; this file only decides which cards show and where they stand. The Items page (usability.js) has
   no hero, so no Popular and no Counters, and it also shows the Street Brawl legendaries.
   Which item has which filter: shop-filters-data.js. Pictures: docs/wiki/art/game/shop-catalog. */
(() => {
  'use strict';
  const DATA = () => (typeof window === 'object' && window.ShopFilters) || {menus: [], items: {}};
  const leaves = entry => entry.children ? entry.children.flatMap(leaves) : [entry.id];
  // Several ticks show every item that has at least one of them.
  const matches = (id, ticked, table = DATA().items) => !ticked.length || (table[id] || []).some(f => ticked.includes(f));
  // Popular: in at least two of the hero's popular builds. Against the marks the game showed for Vindicta
  // (2026-12-31) that agreed best of 1 to 5 builds: 20 of 24.
  function popular(builds) {
    const count = new Map();
    for (const build of builds) for (const name of new Set(build.items)) count.set(name, (count.get(name) || 0) + 1);
    return new Set([...count].filter(([, n]) => n >= Math.min(2, builds.length)).map(([name]) => name));
  }
  // The bonus for souls spent in one category. heroes.vdata, m_MapModCostBonuses, build 6965: the same for every hero.
  const BONUS = {
    souls: [800, 1600, 2400, 3200, 4800, 6400, 8000, 11200, 16000, 22400, 28800],
    weapon: [9, 12, 15, 18, 46, 54, 62, 74, 86, 100, 115], spirit: [7, 11, 15, 19, 38, 45, 52, 59, 66, 75, 100], vitality: [9, 12, 15, 20, 38, 42, 46, 50, 54, 60, 66]
  };
  const STAR = 4; // 4,800 souls: the big jump, which the game marks with a star
  /** Where this many souls stand on a ladder. step: -1 before the first one; next: null at the top. */
  function rung(tree, souls) {
    const step = BONUS.souls.filter(s => s <= souls).length - 1, up = step + 1, from = step < 0 ? 0 : BONUS.souls[step], to = BONUS.souls[up];
    return {step, now: step < 0 ? 0 : BONUS[tree][step], next: to ? {step: up, bonus: BONUS[tree][up], need: to - souls, part: (souls - from) / (to - from)} : null};
  }
  if (typeof module === 'object' && module.exports) { module.exports = {matches, popular, leaves, rung, BONUS}; return; }

  const TREES = [['Orange', 'Weapon', 'weapon'], ['Purple', 'Spirit', 'spirit'], ['Green', 'Vitality', 'vitality']]; // the game's order
  const TABS = [['popular', 'Popular'], ['all', 'All'], ['weapon', 'Weapon'], ['spirit', 'Spirit'], ['vitality', 'Vitality']];
  const PRICES = [800, 1600, 3200, 6400];
  const GIVES = {weapon: ['%', 'weapon damage'], spirit: ['', 'spirit power'], vitality: ['%', 'health']};
  const SIGNS = {weapon: 'Fairfax. Artillery bought and sold', spirit: 'Curiosity Catalog, number 777', vitality: 'MPS. Mystic pharmaceutical stores'};
  // The icon the game puts next to each filter (ability_property_icons), by its name in native-ui.js.
  const ICONS = {
    WeaponDamage: 'cmp-gun', WeaponAmmo: 'ammo', WeaponFireRate: 'fire', WeaponBulletVelocity: 'cmp-burst', WeaponRange: 'cmp-range',
    Melee: 'learn-melee', PhysicalAdditionalDamage: 'cmp-class', SpiritDamage: 'cmp-spirit', SpiritCooldownAndCharges: 'learn-cooldown',
    SpiritDuration: 'learn-duration', SpiritRange: 'cmp-range', SpiritAdditionalDamage: 'learn-spirit', SpiritAdditionalDamagePct: 'shop-damage-time',
    HP: 'learn-health', Regen: 'shop-regen', OutOfCombatRegen: 'shop-regen', Barrier: 'shop-barrier', Healing: 'learn-heal', Lifesteal: 'learn-lifesteal',
    PhysicalResist: 'learn-bullet-resist', SpiritResist: 'learn-spirit-resist', MeleeResist: 'shop-melee-resist', DebuffResist: 'learn-cleanse',
    SlowResist: 'learn-slow', AntiCC: 'shop-anti-cc', Invulnerability: 'shop-shield', MoveSpeed: 'learn-movement', Sprint: 'shop-sprint',
    Stamina: 'learn-stamina', JumpAndDash: 'shop-slide', Teleport: 'shop-immobilize', Stealth: 'shop-stealth', AntiHeal: 'antiheal', BulletVuln: 'shred',
    SpiritVuln: 'shop-spirit-shred', BulletDamageReduction: 'shop-less-gun', FireRateReduction: 'shop-less-fire', SpiritDamageReduction: 'shop-less-spirit',
    MobilityReduction: 'shop-less-move', Status_Stun: 'learn-stun', Status_Disarm: 'learn-disarm', Status_Silence: 'learn-silence',
    Status_Curse: 'shop-curse', Status_Immobilize: 'shop-immobilize'
  };
  const node = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const press = (cls, text, onclick) => { const b = node('button', cls, text); b.type = 'button'; b.addEventListener('click', onclick); return b; };
  const has = (item, filter) => (DATA().items[item.id] || []).includes(filter);

  // A picture from the shop, as a value for CSS. The source page uses the files in the repository.
  function art(name) {
    const packed = typeof artEmbedded === 'object' && artEmbedded['shop:' + name];
    return `url("${packed || new URL('../docs/wiki/art/game/shop-catalog/' + name + '.webp', document.baseURI).href}")`;
  }
  const PICTURES = ['paper', 'bar', 'tab-edge', 'banner-popular', ...TREES.flatMap(([, , tree]) => ['banner-' + tree, 'sign-' + tree, 'box2-' + tree, 'box3-' + tree, ...[1, 2, 3, 4].map(t => `card-${tree}-${t}`)])];

  // Pressing anywhere else closes the open list. One listener for the page, for the shop that opened a list last.
  let shutOutside = null;
  document.addEventListener('pointerdown', e => shutOutside?.(e), true);

  // The shop is a screen of its own over the Build tab, like in the game (James, 2026-12-31). Back closes it too.
  let current = null;
  addEventListener('popstate', () => current?.close());
  addEventListener('hashchange', () => current?.close());
  /** inside: what the screen shows. Returns {box, door, strip, open, close}; the door is the button on the Build tab. */
  function screen({hero, inside, tools, onOpen, onClose}) {
    const box = node('dialog', 'bs-screen'), top = node('header', 'bs-top'), strip = node('div', 'bs-have'), done = press('bs-done', 'Done', () => box.close());
    box.setAttribute('aria-label', 'Item shop for ' + hero.name); done.title = 'Back to the build (Esc)'; strip.setAttribute('role', 'group'); strip.setAttribute('aria-label', 'Your build');
    top.append(strip, tools, done); box.append(top, inside);
    const door = press('bs-door', '', () => open()), pic = node('span', 'bs-door-tabs'); pic.setAttribute('aria-hidden', 'true');
    for (const id of ['weapon', 'spirit', 'vitality']) { const t = node('span', 'bs-door-tab'); t.dataset.shop = id; t.style.backgroundImage = art('tab-' + id); pic.append(t); }
    door.style.setProperty('--bs-paper', art('paper')); door.append(pic, node('span', 'bs-door-name', 'Open shop')); door.setAttribute('aria-haspopup', 'dialog');
    function open() { if (box.open) return; box.showModal(); current = box; history.pushState({...history.state, buildShop: true}, ''); onOpen(); }
    box.addEventListener('close', e => { if (e.target !== box) return; if (current === box) current = null; onClose(); if (history.state?.buildShop) history.back(); });
    return {box, door, strip, open, close: () => box.close()};
  }

  /** The shop around the cards. saved: {tab, ticked, counters, search}; draw() shows the cards again. hero: none on the Items page. */
  function create({hero = null, saved, builds = [], search, draw}) {
    const known = popular(builds), root = node('div', 'bs'), page = node('div', 'bs-page'), tabs = node('div', 'bs-tabs');
    for (const name of PICTURES) root.style.setProperty('--bs-' + name, art(name));
    tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Shop pages');
    for (const [id, label] of TABS) {
      if (id === 'popular' && !hero) continue;
      const b = press('bs-tab', '', () => { saved.tab = id; shut(); draw(); });
      const icon = node('span', 'bs-tab-icon'); icon.setAttribute('aria-hidden', 'true'); icon.style.backgroundImage = art('tab-' + id);
      b.dataset.shop = id; b.append(icon, node('span', 'bs-tab-name', label)); tabs.append(b);
    }

    // The filter row. One list is open at a time; it stays open while you tick.
    const listId = hero ? 'bs-list-' : 'bs-items-list-';
    const bar = node('div', 'bs-bar'), row = node('div', 'bs-filters'), menus = new Map(); let open = '';
    row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Shop filters');
    function shut(back) { if (!open) return; const m = menus.get(open); open = ''; m.list.hidden = true; m.button.setAttribute('aria-expanded', 'false'); if (back) m.button.focus(); }
    const setTicks = (ids, on) => { saved.ticked = saved.ticked.filter(f => !ids.includes(f)); if (on) saved.ticked.push(...ids); draw(); };
    function ticks(entry, depth) {
      const ids = leaves(entry), line = node('label', 'bs-tick'), box = node('input'); box.type = 'checkbox'; box.dataset.filters = ids.join(' ');
      line.style.setProperty('--depth', depth); line.append(box);
      const icon = !entry.children && window.CompanionNativeUI?.icon(ICONS[entry.id.replace('EShopFilter', '')], 'bs-tick-icon'); if (icon) line.append(icon);
      line.append(node('span', '', entry.name)); box.addEventListener('change', () => setTicks(ids, box.checked));
      if (entry.children) line.classList.add('is-group');
      return [line, ...(entry.children || []).flatMap(child => ticks(child, depth + 1))];
    }
    for (const menu of DATA().menus) {
      const id = menu.id.toLowerCase(), wrap = node('div', 'bs-menu'), list = node('div', 'bs-list'), sigil = node('span', 'bs-sigil');
      const button = press('bs-filter', '', () => { const again = open === id; shut(); if (again) return; open = id; shutOutside = outside; list.hidden = false; button.setAttribute('aria-expanded', 'true'); });
      sigil.setAttribute('aria-hidden', 'true'); sigil.style.backgroundImage = art('sigil-' + id);
      button.append(sigil, node('span', 'bs-filter-name', menu.name)); button.setAttribute('aria-expanded', 'false'); button.setAttribute('aria-controls', listId + id);
      list.id = listId + id; list.hidden = true; list.setAttribute('role', 'group'); list.setAttribute('aria-label', menu.name + ' filters');
      list.append(...menu.groups.flatMap(g => ticks(g, 0)));
      wrap.dataset.menu = id; wrap.append(button, list); row.append(wrap); menus.set(id, {button, list, ids: menu.groups.flatMap(leaves)});
    }
    root.addEventListener('keydown', e => { if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); shut(true); } });
    const outside = e => { if (open && !(e.target instanceof Element && e.target.closest('.bs-menu')?.dataset.menu === open)) shut(); };
    row.addEventListener('focusout', e => { if (open && e.relatedTarget instanceof Element && !e.relatedTarget.contains(row) && e.relatedTarget.closest('.bs-menu')?.dataset.menu !== open) shut(); });

    // Counters belongs to the enemy picker above, so it is a button of its own.
    const counters = press('bs-counters', '', () => { saved.counters = !saved.counters; if (saved.counters) saved.tab = 'all'; draw(); });
    const shield = window.CompanionNativeUI?.icon('shred', 'bs-tick-icon'); if (shield) counters.append(shield); counters.append(node('span', '', 'Counters'));
    counters.title = 'Only items that answer the enemy team';
    const tools = node('div', 'bs-tools'); if (hero) tools.append(counters); tools.append(search); bar.append(row, tools);
    const active = node('div', 'bs-active'), sign = node('div', 'bs-sign'); active.setAttribute('role', 'group'); active.setAttribute('aria-label', 'Filters that are on');
    sign.setAttribute('role', 'img'); sign.dataset.sign = 'popular'; sign.textContent = 'Popular items'; if (hero) sign.setAttribute('aria-label', 'Popular items for ' + hero.name);
    root.append(tabs, page);

    // The bonus ladder: what the souls of your build give per category. All three on All and Popular, one in full on its own page.
    const bonus = node('div', 'bs-bonus'); let spent = {};
    bonus.setAttribute('role', 'group'); bonus.setAttribute('aria-label', 'Bonus for souls spent');
    function drawBonus() {
      const mine = tree(); bonus.classList.toggle('is-full', Boolean(mine));
      bonus.replaceChildren(...(mine ? [mine] : TREES).map(([color, label, id]) => {
        const souls = spent[color] || 0, r = rung(id, souls), [unit, what] = GIVES[id], n = r.next, star = n && n.step === STAR ? ' ★' : '';
        const card = mine ? node('div', 'bs-ladder') : press('bs-ladder', '', () => { saved.tab = id; draw(); });
        const text = node('span', 'bs-ladder-text'), fill = node('span', 'bs-ladder-fill'); card.dataset.tree = id;
        text.append(node('strong', 'bs-ladder-now', `+${r.now}${unit}`), node('span', 'bs-ladder-what', what));
        const next = node('span', 'bs-ladder-next', n ? `${n.need.toLocaleString('en-US')} more souls: +${n.bonus}${unit}${star}` : 'Max!');
        card.append(text, next);
        if (mine) {
          const list = node('ol', 'bs-steps'); list.setAttribute('aria-label', label + ' bonus steps');
          BONUS.souls.forEach((cost, i) => {
            const li = node('li', 'bs-step'); li.classList.toggle('is-on', i <= r.step); li.classList.toggle('is-next', i === r.step + 1); li.classList.toggle('is-star', i === STAR);
            li.append(node('strong', '', `+${BONUS[id][i]}${unit}`), node('span', '', cost.toLocaleString('en-US'))); if (i === r.step) li.setAttribute('aria-current', 'step'); list.append(li);
          });
          card.append(list);
        } else {
          fill.style.setProperty('--part', n ? n.part : 1); fill.setAttribute('aria-hidden', 'true'); card.append(fill);
          card.title = `Show every ${label} bonus`; card.setAttribute('aria-label', `${label}: +${r.now}${unit} ${what}. ${next.textContent}. Show every step`);
        }
        return card;
      }));
    }
    /** souls: {Orange, Purple, Green}, for the items you still have at the end of the build. */
    const invest = souls => { spent = souls; drawBonus(); };

    // Physical and Spirit both have a "Range": on a chip such a name also says which menu it is from.
    const names = new Map(), seen = new Map(), learn = (e, menu) => { if (e.children) return e.children.forEach(child => learn(child, menu)); names.set(e.id, [e.name, menu.name]); seen.set(e.name, (seen.get(e.name) || 0) + 1); };
    DATA().menus.forEach(m => m.groups.forEach(g => learn(g, m)));
    const nameOf = f => { const [name, menu] = names.get(f) || [f]; return seen.get(name) > 1 ? `${name} (${menu})` : name; };
    const tree = () => TREES.find(([, , id]) => id === saved.tab);
    const filtering = () => !tree(); // like the game: the filter row is on All and Popular only
    /** Does this item belong on the open page? Search and Counters are the planner's. */
    const shows = item => { const t = tree(); return t ? item.color === t[0] : (saved.tab !== 'popular' || known.has(item.name)) && matches(item.id, saved.ticked); };
    function sync() {
      root.dataset.shop = saved.tab;
      for (const b of tabs.children) b.setAttribute('aria-pressed', String(b.dataset.shop === saved.tab));
      row.hidden = !filtering(); counters.setAttribute('aria-pressed', String(saved.counters));
      for (const box of row.querySelectorAll('input')) { const ids = box.dataset.filters.split(' '), n = ids.filter(f => saved.ticked.includes(f)).length; box.checked = n === ids.length; box.indeterminate = n > 0 && n < ids.length; }
      for (const m of menus.values()) { const n = m.ids.filter(f => saved.ticked.includes(f)).length; m.button.classList.toggle('is-on', n > 0); }
      active.replaceChildren(); active.hidden = !filtering() || !saved.ticked.length;
      if (!active.hidden) {
        for (const f of saved.ticked) { const chip = press('bs-chip', nameOf(f), () => { setTicks([f], false); (active.querySelector('button') || row.querySelector('button')).focus(); }); chip.setAttribute('aria-label', 'Remove filter ' + nameOf(f)); active.append(chip); }
        active.append(press('bs-chip bs-clear', 'Clear filters', () => { saved.ticked = []; draw(); row.querySelector('button').focus(); }));
      }
      sign.hidden = saved.tab !== 'popular'; if (hero) drawBonus();
    }

    /** What the game prints on a card: round art for items you use, IMBUE, and the hero's face on popular ones. */
    function dress(tile, item) {
      const mat = tile.querySelector('.ux-shop-mat'); tile.dataset.tier = item.tier;
      tile.classList.toggle('is-long', item.name.split(' ').some(word => word.length > 10)); // smaller letters, as in the game
      tile.classList.toggle('is-round', has(item, 'EShopFilterActive'));
      if (has(item, 'EShopFilterImbue')) { const word = node('span', 'bs-imbue', 'Imbue'); word.setAttribute('aria-hidden', 'true'); mat.append(word); tile.setAttribute('aria-label', tile.getAttribute('aria-label') + ' · Imbue'); }
      if (known.has(item.name)) {
        const face = window.CompanionThreats?.face?.(hero.id, 'bs-face'); if (!face) return;
        face.setAttribute('aria-hidden', 'true'); face.title = 'Popular on ' + hero.name; face.append(node('span', 'bs-up')); mat.append(face);
        tile.setAttribute('aria-label', tile.getAttribute('aria-label') + ' · Popular on ' + hero.name);
      }
    }
    function column([color, label, id], list, card) {
      const col = node('div', 'ux-shop-col'), tiles = node('div', 'ux-shop-items'); col.dataset.color = color; col.dataset.tree = id;
      col.style.setProperty('--ux-color', `var(--${color.toLowerCase()})`); col.append(node('h3', '', label), tiles);
      for (const item of list) tiles.append(card(item)); if (!list.length) col.classList.add('is-empty');
      return col;
    }
    // Only Build's All page has suggestions. Observe the first card's actual size
    // after layout instead of forcing layout on each search or filter change.
    function sizeSuggestions(width) {
      if (!width) return;
      const size = width.toFixed(1) + 'px';
      if (root.style.getPropertyValue('--bp-sug-w') !== size) root.style.setProperty('--bp-sug-w', size);
    }
    const cardSize = hero && typeof ResizeObserver === 'function' ? new ResizeObserver(([entry]) => {
      sizeSuggestions(entry.borderBoxSize?.[0]?.inlineSize ?? entry.target.getBoundingClientRect().width);
    }) : null;
    /** All and Popular: three columns, a row for every price. A category: one page with a box for every price. */
    function grid(shop, visible, card) {
      const mine = tree(), parts = [];
      if (!mine && visible.length) { const heads = node('div', 'bs-heads'); heads.setAttribute('aria-hidden', 'true'); for (const [, , id] of TREES) { const h = node('span', 'bs-head'); h.dataset.tree = id; heads.append(h); } parts.push(heads); }
      PRICES.forEach((souls, i) => {
        const tier = i + 1, list = visible.filter(item => item.tier === tier).sort((a, b) => a.name.localeCompare(b.name)); if (!list.length) return;
        const section = node('section', 'ux-shop-tier'), head = node('div', 'bs-price'), title = node('h2', '', String(souls)); section.dataset.tier = tier;
        title.setAttribute('aria-label', `Tier ${tier}, ${souls.toLocaleString('en-US')} souls`); head.append(title);
        if (mine) { head.append(node('span', 'bs-tier', 'Tier ' + tier)); if (tier === 4) head.append(node('span', 'bs-experts', 'Experts only')); }
        const cols = node('div', 'ux-shop-row'); for (const t of mine ? [mine] : TREES) cols.append(column(t, list.filter(item => item.color === t[0]), card));
        section.append(head, cols); parts.push(section);
      });
      const legends = hero ? [] : visible.filter(item => item.tier === 5).sort((a, b) => a.name.localeCompare(b.name));
      const whole = Boolean(mine) && parts.length === 4;
      if (legends.length) { // not sold in the normal shop, so they have no price
        const section = node('section', 'ux-shop-tier'), head = node('div', 'bs-price'), cols = node('div', 'ux-shop-row'); section.dataset.tier = 5;
        head.append(node('h2', '', 'Street Brawl')); for (const t of mine ? [mine] : TREES) cols.append(column(t, legends.filter(item => item.color === t[0]), card));
        section.append(head, cols); parts.push(section);
      }
      if (mine) { // the shop's sign stands above the 800 box; when a search leaves boxes out, the rest just follow each other
        const sign = node('div', 'bs-sign', mine[1]); sign.dataset.sign = mine[2]; sign.setAttribute('role', 'img'); sign.setAttribute('aria-label', mine[1] + ' items. ' + SIGNS[mine[2]]); parts.unshift(sign);
      }
      shop.classList.toggle('is-whole', whole); shop.dataset.color = '';
      cardSize?.disconnect();
      shop.replaceChildren(...parts);
      if (hero && saved.tab === 'all') {
        const first = shop.querySelector('.ux-shop-tile');
        if (first && cardSize) cardSize.observe(first, {box: 'border-box'});
        else if (first) sizeSuggestions(first.getBoundingClientRect().width);
      }
    }

    // Point at an item: what it upgrades into stands out, the rest of its column steps back. A picked item has its own lights.
    function point(shop, relations) {
      let on = null, timer = 0;
      const off = () => { clearTimeout(timer); if (!on) return; on = null; shop.classList.remove('is-pointing'); shop.querySelectorAll('.is-next,.is-back').forEach(t => t.classList.remove('is-next', 'is-back')); };
      const show = tile => {
        on = tile; const next = new Set(relations(tile.dataset.itemTip)?.into || []); if (!next.size || shop.classList.contains('ux-focus')) return;
        shop.classList.add('is-pointing');
        for (const t of shop.querySelectorAll('.ux-shop-tile')) { if (next.has(t.dataset.itemTip)) t.classList.add('is-next'); else if (t !== tile && t.dataset.color === tile.dataset.color) t.classList.add('is-back'); }
      };
      shop.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const t = e.target.closest('.ux-shop-tile'); if (t === on) return; off(); if (t) { clearTimeout(timer); timer = setTimeout(() => { if (t.isConnected) show(t); }, 90); } });
      shop.addEventListener('pointerleave', off); shop.addEventListener('pointerdown', off, true);
      shop.addEventListener('focusin', e => { const t = e.target.closest('.ux-shop-tile'); off(); if (t?.matches(':focus-visible')) show(t); }); shop.addEventListener('focusout', off);
    }
    const all = () => { saved.tab = 'all'; saved.ticked = []; };
    return {root, page, bar, active, sign, bonus, invest, shows, sync, grid, dress, point, all, get narrowed() { return saved.tab !== 'all' || saved.ticked.length > 0; }};
  }
  window.CompanionBuildShop = {create, screen};

  // The shop's pictures come in early, on any page of a hero, so the shop opens with them in place (James, 2027-01-01).
  // Only the hosted site needs it: the single file has them inside. Four at a time, after the page's own pictures, and
  // not with the artwork off, with data saver on or on a very slow line.
  let coming = false; const fetched = new Set();
  const wanted = () => {
    const net = navigator.connection;
    return /^#hero\//.test(location.hash) && !document.documentElement.classList.contains('art-disabled') && !net?.saveData && !/2g/.test(net?.effectiveType || '');
  };
  const bring = url => new Promise(done => { const img = new Image(); img.fetchPriority = 'low'; img.onload = img.onerror = done; img.src = url; });
  async function early() {
    if (coming || !wanted() || typeof artEmbedded !== 'object') return;
    coming = true;
    await new Promise(r => setTimeout(r, 1200));
    const list = Object.entries(artEmbedded).filter(([key, url]) => /^(item|shop):/.test(key) && /^art\//.test(url) && !fetched.has(url)).map(([, url]) => url);
    const line = async () => { while (list.length && wanted()) { const url = list.shift(); if (fetched.has(url)) continue; fetched.add(url); await bring(url); } };
    await Promise.all([line(), line(), line(), line()]);
    coming = false;
  }
  addEventListener('hashchange', early);
  if (document.readyState === 'complete') early(); else addEventListener('load', early, {once: true});
})();
