// Approved-look lock (owner rule 2026-12-14): once James approves how a component looks,
// it must look that way everywhere it appears and must not drift back.
// Each check reads computed styles in the real web build, so a later CSS override fails here.
// Run: node tests/approved_ui_check.js   (needs playwright + chromium; builds dist/web first via tests/build.py)
const http = require('http'), fs = require('fs'), path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('SKIP approved UI: playwright not installed'); process.exit(0); }

const WEB = path.join(__dirname, '..', 'dist', 'web');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const file = path.join(WEB, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!file.startsWith(WEB) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

const fails = [];
const check = (ok, label) => { console.log((ok ? 'PASS ' : 'FAIL ') + label); if (!ok) fails.push(label); };
const SEED = `if(!sessionStorage.getItem('approved-seeded')){sessionStorage.setItem('approved-seeded','1');
localStorage.setItem('deadlock-enemy-team-v1',JSON.stringify({team:['haze','infernus','abrams','seven','mcginnis','ivy'],pin:''}));}`;

// Approved 2026-12-14: Filter by need = caps, icon stacked above label, even boxes.
async function needGrid(p, scope, tag, oneRow) {
  const r = await p.evaluate(sel => [...document.querySelectorAll(sel)].filter(b => b.offsetParent).map(b => {
    const s = getComputedStyle(b), g = b.querySelector('.native-filter-glyph'), box = b.getBoundingClientRect();
    return { tt: s.textTransform, fd: s.flexDirection, gw: g ? g.getBoundingClientRect().width : 0, w: Math.round(box.width), top: Math.round(box.top) };
  }), scope + ' .lab-need');
  check(r.length >= 6, `${tag} need buttons present (${r.length})`);
  // Approved 2026-12-15: Items and Quick Buy also offer More damage and Kill tanks.
  if (!/Shop for/.test(tag)) { const names = await p.evaluate(sel => [...document.querySelectorAll(sel)].filter(b => b.offsetParent).map(b => b.textContent.trim()), scope + ' .lab-need');
    check(names.includes('More damage') && names.includes('Kill tanks') && names.length === 8, `${tag} needs include More damage and Kill tanks (${names.length})`); }
  check(r.every(x => x.tt === 'uppercase'), `${tag} need labels in caps`);
  check(r.every(x => x.fd === 'column'), `${tag} need icon above label`);
  check(r.every(x => x.gw >= 26), `${tag} need icons large (>=26px)`);
  check(r.length && Math.max(...r.map(x => x.w)) - Math.min(...r.map(x => x.w)) <= 2, `${tag} need boxes equal width`);
  if (oneRow) check(new Set(r.map(x => x.top)).size === 1, `${tag} need boxes fill one row`);
}

// Approved 2026-12-14: choosing a hero shows name-plate banners (scene + head close-up + name logo).
async function plates(p, tag, what) {
  await p.waitForSelector('dialog[open] .lab-plate', { timeout: 8000 }).catch(() => {});
  const r = await p.evaluate(() => { const t = [...document.querySelectorAll('dialog[open] button.lab-plate')];
    return { n: t.length, closeup: t.filter(b => b.querySelector('.lab-plate-closeup')).length, mark: t.filter(b => b.querySelector('.lab-plate-mark')).length }; });
  check(r.n >= 30, `${tag} ${what}: hero choices are name plates (${r.n})`);
  check(r.n && r.closeup === r.n && r.mark === r.n, `${tag} ${what}: every plate has head close-up and name logo`);
  await p.keyboard.press('Escape');
}

// Approved 2026-12-14: heroes mentioned inline = minimap cutout, black outline, no ring.
async function outlined(p, sel, tag, what) {
  const r = await p.evaluate(s => [...document.querySelectorAll(s)].filter(i => i.offsetParent).map(i => ({
    f: getComputedStyle(i).filter, ring: getComputedStyle(i.closest('.mb-slot,.lab-im-face,.tb-face') || i).borderTopWidth })), sel);
  check(r.length > 0, `${tag} ${what}: hero icons present (${r.length})`);
  check(r.length && r.every(x => /drop-shadow/.test(x.f)), `${tag} ${what}: icons have the black outline`);
  check(r.length && r.every(x => parseFloat(x.ring) === 0), `${tag} ${what}: no ring around icons`);
}

(async () => {
  await new Promise(r => server.listen(0, r));
  const U = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const tag = `[${w}]`, desk = w > 1050;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    await ctx.addInitScript(SEED);
    await ctx.route(/^https?:\/\/(?!localhost)/, r => r.abort());
    const p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    const open = async hash => { await p.goto(U + '#' + hash); await p.waitForTimeout(2500); };

    // Asked for 2026-12-31: Items has the look and filters of the game's shop. It replaces Filter by need.
    await open('items'); { const r = await p.evaluate(() => ({ tabs: [...document.querySelectorAll('#items .bs-tab')].map(b => b.textContent.trim()).join(), menus: document.querySelectorAll('#items .bs-filter').length, needs: document.querySelectorAll('#items .lab-need').length, wide: document.documentElement.scrollWidth > innerWidth }));
      check(r.tabs === 'All,Weapon,Spirit,Vitality' && r.menus === 6 && !r.needs && !r.wide, `${tag} Items is the game's shop (${JSON.stringify(r)})`); }
    // Owner, 2026-12-29: the Companion is for building, the Match App for playing. No Quick Buy tab; old links open the Build tab with the saved list.
    await p.evaluate(() => localStorage.setItem('deadlock-quick-buy-v1', JSON.stringify({ haze: ['Extra Health', 'Burst Fire'] })));
    await open('home'); await p.reload(); await open('hero/haze/builds');
    { const r = await p.evaluate(() => ({ hash: location.hash, names: [...document.querySelectorAll('.bp-order-list [data-bp-name]')].map(e => e.dataset.bpName).join(), ready: !!document.querySelector('.mb-link.is-ready') }));
      check(r.hash === '#hero/haze/planner' && r.names === 'Extra Health,Burst Fire' && r.ready, `${tag} an old Quick Buy link opens the Build tab with that list, ready in the Match App (${JSON.stringify(r)})`); }
    await open('hero/wraith/planner'); await outlined(p, '.mb-slot.is-on img', tag, 'Build tab enemies');
    // The paper edge comes from a masked layer. A solid button behind it fills in the tears.
    const paperSave = await p.locator('#builder .mb-link-save').evaluate(b => ({
      background: getComputedStyle(b).backgroundColor, mask: getComputedStyle(b, '::before').maskImage
    }));
    check(paperSave.background === 'rgba(0, 0, 0, 0)' && paperSave.mask !== 'none', `${tag} Save for Match keeps its torn paper edge`);
    // Approved 2026-12-16: minimap hero heads 15% bigger everywhere (enemy slot faces 46px box -> about 55px on screen).
    { const w = await p.evaluate(() => Math.round(document.querySelector('.qb-root .mb-slot.is-on')?.getBoundingClientRect().width || 0)); check(w >= 52, `${tag} Build tab enemy faces are the bigger size (${w}px)`); }

    // Approved 2026-12-16: Heroes has no search box, legend or Gallery/Index row; Filters sits on the title row; layout lives in the Filters dialog.
    { await open('heroes'); const r = await p.evaluate(() => ({ search: !!document.querySelector('#heroSearch')?.offsetParent, legend: document.querySelectorAll('.lab-mix-legend,.lab-roster-views').length,
        title: !!document.querySelector('#heroes .page-title #filterToggle')?.offsetParent }));
      check(!r.search && !r.legend && r.title, `${tag} Heroes: no search/legend/layout row, Filters on title row (${JSON.stringify(r)})`);
      await p.locator('#filterToggle').click(); check(await p.locator('#ux-filters .lab-roster-layout button').count() === 2, `${tag} Heroes Filters dialog holds Gallery/Index`); await p.keyboard.press('Escape'); }
    // Approved 2026-12-16: Learn contents never scroll inside the page; on phones they start closed and name the current lesson.
    { await open('learn'); const r = await p.evaluate(() => { const t = document.querySelector('#learn .zip-toc'), d = document.querySelector('#learn .lab-contents');
        return { inner: t && t.scrollHeight > t.clientHeight + 2 && getComputedStyle(t).overflowY !== 'visible', open: d?.open, cur: document.querySelector('#learn .lab-contents-current')?.textContent || '' }; });
      check(!r.inner, `${tag} Learn contents have no inner scroll`);
      if (!desk) check(!r.open && /^01 · /.test(r.cur), `${tag} Learn contents closed on phone, naming the lesson (${JSON.stringify(r)})`); }
    await open('compare'); await p.locator('#compare .ux-cmp-name.is-left').click(); await plates(p, tag, 'Compare');
    // Approved 2026-12-16: the Build planner is each hero's Build tab (Abilities | How to play | Build | Overview); old #builder links land there.
    await open('hero/wraith/planner'); check(/#hero\/wraith\/planner$/.test(p.url()) && await p.locator('#profile #builder .bp-root').count() === 1, `${tag} #builder/wraith opens Wraith's Build tab (${p.url()})`);
    check(JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('#profileContent > .tabbar [data-tab]')].map(b => b.textContent.trim()))) === JSON.stringify(['Abilities', 'How to play', 'Build', 'Overview']), `${tag} hero tabs are Abilities, How to play, Build, Overview`);
    check(await p.locator('#nav a[data-nav="builder"]').count() === 0, `${tag} no Build planner entry in the sidebar`);
    await p.locator('#profileContent > .tabbar [data-tab="play"]').click();
    await p.locator('.play-tips li').first().waitFor();
    check(await p.evaluate(() => {
      const guide = document.querySelector('.play-guide');
      return guide.querySelector('.play-plan').textContent && guide.querySelectorAll('.play-combo li').length === 4 &&
        guide.querySelectorAll('.play-tips li').length === 8 &&
        [...guide.querySelectorAll('li')].every(row => row.querySelector('img[data-art]') && row.querySelector('.play-move').textContent && row.scrollWidth <= row.clientWidth + 1) &&
        guide.scrollWidth <= guide.clientWidth + 1;
    }), `${tag} How to play shows Wraith's plan, combo and eight illustrated tips`);
    // Asked for 2026-12-31: every Buy together combo says what it is for, for every hero.
    { const none = await p.evaluate(() => heroes.flatMap(h => CompanionSynergy.bundles(h).filter(b => !b.goal).map(b => h.id + '/' + b.target))); check(!none.length, `${tag} every combo has a goal (${none})`); }
    // Asked for 2026-12-31: boxes on a hero page have a border on every side.
    { const sides = await p.evaluate(() => { const e = document.createElement('div'); e.className = 'panel'; document.querySelector('#profileContent').append(e); const s = getComputedStyle(e), r = ['Top', 'Right', 'Bottom', 'Left'].map(k => parseFloat(s['border' + k + 'Width'])); e.remove(); return r; });
      check(sides.every(w => w >= 2), `${tag} hero page boxes have a border all round (${sides})`); }
    // Asked for 2026-12-31: the splash's scene stands still behind the whole hero page and darkens on the way down.
    { const g = () => p.evaluate(() => { const e = document.querySelector('.hp-ground'), i = e?.querySelector('img:last-child'); return e ? { y: Math.round(e.getBoundingClientRect().top), full: e.getBoundingClientRect().height >= innerHeight && e.getBoundingClientRect().width >= innerWidth - 20, img: !!i?.naturalWidth, dim: +getComputedStyle(e.querySelector('.hp-ground-dim')).opacity } : null; });
      await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400); const a = await g(); await p.evaluate(() => scrollTo(0, 900)); await p.waitForTimeout(400); const b = await g(); await p.evaluate(() => scrollTo(0, 0));
      check(a && b && a.y === 0 && b.y === 0 && a.full && a.img && b.dim > a.dim + .3, `${tag} hero scene is a still page background (${JSON.stringify([a, b])})`); }
    // Asked for 2026-12-31: no solid box or heading strip on the patterned page; the cards themselves are solid.
    { const g = await p.evaluate(() => { const bare = e => [getComputedStyle(e), getComputedStyle(e, '::before'), getComputedStyle(e, '::after')].every((s, i) => (i && s.content === 'none') || (s.backgroundColor === 'rgba(0, 0, 0, 0)' && s.backgroundImage === 'none' && s.boxShadow === 'none'));
        return { box: bare(document.querySelector('.play-guide')), head: bare(document.querySelector('.play-plan')), cards: [...document.querySelectorAll('.play-guide li')].every(e => !/rgba\(|\/ 0?\./.test(getComputedStyle(e).backgroundColor)) }; });
      check(g.box && g.head && g.cards, `${tag} How to play has no box behind it, and solid cards (${JSON.stringify(g)})`); }
    // Asked for 2026-12-31 (replaces the slim bar of 2026-12-16 while the poster shows): scrolling folds the splash into a half
    // banner that stays, with the tabs under it; changing tab does not move it, in any frame.
    { const st = () => p.evaluate(() => { const r = s => { const b = document.querySelector(s)?.getBoundingClientRect(); return b && { top: Math.round(b.top), bottom: Math.round(b.bottom) }; };
        return { half: document.querySelector('.hp-poster').classList.contains('is-half'), poster: r('.hp-poster').bottom, mark: r('.hp-poster .hp-mark'), tabs: r('#profileContent>.tabbar'), bar: !!document.querySelector('.lab-hero-sticky.is-on'), vh: innerHeight }; });
      const end = () => p.evaluate(() => scrollTo(0, 1e6));
      for (const t of ['abilities', 'play', 'overview', 'planner']) {
        await open('hero/wraith/' + t); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400);
        check(!(await st()).half, `${tag} ${t}: full splash at the top`);
        await end(); await p.waitForTimeout(500); const r = await st();
        check(r.half && !r.bar && r.mark.top >= 0 && r.mark.bottom < r.poster && r.tabs.top >= r.poster && r.tabs.top < r.poster + 30 && r.tabs.bottom < r.vh * .5, `${tag} ${t}: half banner and tabs stay (${JSON.stringify(r)})`);
      }
      const frames = await p.evaluate(async () => { const seen = new Set(); let go = true; const f = () => { const e = document.querySelector('.hp-poster'); seen.add(e ? Math.round(e.getBoundingClientRect().bottom) : 'gone'); if (go) requestAnimationFrame(f); };
        document.querySelector('#profileContent>.tabbar [data-tab="overview"]').click(); requestAnimationFrame(() => requestAnimationFrame(f)); await new Promise(r => setTimeout(r, 900)); go = false; return [...seen]; });
      const now = await st(); check(now.half && frames.length === 1 && frames[0] === now.poster, `${tag} changing tab leaves the banner still (${frames})`);
      check(/#hero\/wraith\/overview$/.test(p.url()) && await p.locator('#profileContent .vs-panel').count() === 1, `${tag} Overview tab switches to Overview`);
      const faded = await p.evaluate(() => [...document.querySelectorAll('#profileContent>.tabbar>button:not([aria-pressed="true"])')].every(e => !/, 0\)$|transparent/.test(getComputedStyle(e).backgroundColor)));
      check(faded, `${tag} tabs you are not on have a faded background`); }
    await open('team'); await p.locator('#team .tb-strip').first().click(); await plates(p, tag, 'Team builder');
    // Approved 2026-12-14: hero choosers have no search box, and plates are big (desktop >=100px tall, phone one full-width plate per row).
    for (const [route, opener] of [['compare', '#compare .ux-cmp-name.is-left'], ['team', '#team .tb-strip']]) {
      await open(route); await p.locator(opener).first().click(); await p.waitForSelector('dialog[open] .lab-plate', { timeout: 8000 }).catch(() => {});
      const r = await p.evaluate(() => { const d = document.querySelector('dialog[open]'), t = [...d.querySelectorAll('button.lab-plate')].filter(b => b.offsetParent), g = t[0]?.parentElement.getBoundingClientRect();
        return { search: d.querySelectorAll('input[type=search]').length, h: Math.min(...t.map(b => b.getBoundingClientRect().height)), w: t[0] ? t[0].getBoundingClientRect().width / g.width : 0 }; });
      check(r.search === 0, `${tag} ${route} hero chooser has no search box`);
      check(r.h >= (desk ? 100 : route === "team" ? 70 : 90), `${tag} ${route} name plates are big (${Math.round(r.h)}px)`);
      if (!desk) check(route === "team" ? r.w > 0.45 && r.w < 0.5 : r.w > 0.95, `${tag} ${route} phone plates: team picker two across, single hero full width (${r.w})`);
      await p.keyboard.press('Escape');
    }
    // Approved 2026-12-14: no filler instructions and no Play music button.
    const FILLER = /Tap heroes to select them|Tap one if you bought it|Nothing marked yet|Mark a purchase to see|Choose both teams to identify|Choose allies above|Choose enemies above|Banned heroes won|Pick a hero and build your list|Pick the opposing heroes to see|Spare copies for other matchups|Completion tracks reviewed|Item bonuses only|Choose by playstyle|How they play/;
    for (const r of ['home', 'hero/wraith/planner', 'team', 'learn', 'compare']) {
      await open(r);
      const hit = await p.evaluate(src => { const re = new RegExp(src); const t = document.querySelector('.page:not([hidden])')?.innerText || ''; return (t.match(re) || [''])[0]; }, FILLER.source);
      check(!hit, `${tag} ${r}: no filler text ${hit}`);
    }
    // Approved 2026-12-14: Explore | Compare switch on Heroes and Compare. 2026-12-16: Items has no switch (planner moved to the hero page).
    await open('items'); check(await p.locator('#items .lab-items-switch').count() === 0, `${tag} Items has no Explore/Build switch`);
    for (const [r, on] of [['heroes', 'Explore'], ['compare', 'Compare']]) {
      await open(r);
      const sw = await p.evaluate(() => { const s = document.querySelector('.page:not([hidden]) .lab-items-switch'); return s && s.offsetParent ? [...s.querySelectorAll('button')].map(b => b.textContent + ':' + b.getAttribute('aria-pressed')) : null; });
      check(sw && sw.length >= 2 && sw.includes(on + ':true'), `${tag} ${r}: Explore switch, ${on} on (${sw})`);
    }
    // Approved 2026-12-15: a filter on Items keeps the icon cards (no description rows).
    await open('items'); { const menu = p.locator('#items .bs-menu[data-menu=disruption]'); await menu.locator('.bs-filter').click(); await menu.locator('.bs-tick', { hasText: 'Spirit Vulnerability' }).click(); await p.keyboard.press('Escape'); await p.waitForTimeout(600);
      const r = await p.evaluate(() => ({ cards: document.querySelectorAll('#itemGrid .ux-shop-tile').length, eff: document.querySelectorAll('#itemGrid .lab-item-effect').length }));
      check(r.cards > 0 && r.cards < 60 && !r.eff, `${tag} a filter keeps icon cards (${JSON.stringify(r)})`); await p.locator('#items .bs-clear').click(); }
    // Approved 2026-12-14: picking an item on Items shows Details and ✕ on the card itself, no floating bar.
    await open('items'); await p.locator('#itemGrid .ux-shop-tile', { hasText: 'Extra Health' }).first().click(); await p.waitForTimeout(800);
    const sel = await p.evaluate(() => { const r = document.querySelector('.ux-rel-panel')?.getBoundingClientRect(); const t = document.querySelector('#itemGrid .ux-shop-tile[aria-pressed=true]');
      return { bar: r ? r.width > 2 : false, details: !!t?.querySelector('.ux-tile-details'), x: !!t?.querySelector('.ux-tile-x') }; });
    check(!sel.bar && sel.details && sel.x, `${tag} Items selection: no floating bar, Details and ✕ on the card (${JSON.stringify(sel)})`);
    // Approved 2026-12-15: Build planner the same, no selection bar; the card's back has Details › only (no +), ✕ in the corner.
    await open('hero/wraith/planner'); await p.locator('#builder .bs-door').click(); await p.waitForTimeout(400);
    { const t = p.locator('#builder .bp-shop .ux-shop-tile:not(.is-in-build)').first(); await t.scrollIntoViewIfNeeded(); await t.click(); await p.waitForTimeout(700);
      const ps = await p.evaluate(() => { const r = document.querySelector('.ux-rel-panel')?.getBoundingClientRect(); const t = document.querySelector('#builder .bp-shop .ux-shop-tile[aria-pressed=true]');
        return { bar: r ? r.width > 2 : false, details: !!t?.querySelector('.ux-tile-details'), x: !!t?.querySelector('.ux-tile-x'), plus: !!t?.querySelector('.ux-shop-back .ux-tile-act') }; });
      check(!ps.bar && ps.details && ps.x && !ps.plus, `${tag} Build planner selection: no bar, Details on the back (no +), ✕ corner (${JSON.stringify(ps)})`);
      await p.locator('#builder .bp-shop .ux-tile-x').click(); await p.waitForTimeout(400);
      check(await p.locator('#builder .bp-shop .ux-shop-tile[aria-pressed=true]').count() === 0, `${tag} ✕ unselects the planner card`); }
    if (desk) { await p.mouse.click(1430, 450); await p.waitForTimeout(400);
      check(await p.locator('#itemGrid .ux-shop-tile[aria-pressed=true]').count() === 0, `${tag} clicking off a card unselects it (Items)`); }
    if (!desk) {
      // Approved 2026-12-14: phone scrolls inside the page so the bottom bar stays locked.
      await open('items'); await p.mouse.move(200, 400); for (let i = 0; i < 5; i++) await p.mouse.wheel(0, 500); await p.waitForTimeout(400);
      const lock = await p.evaluate(() => ({ inner: document.documentElement.classList.contains('lab-inner-scroll'), y: scrollY, doc: document.documentElement.scrollTop, nav: Math.round(document.querySelector('.ux-mobile-nav').getBoundingClientRect().bottom), ih: innerHeight }));
      check(lock.inner && lock.y > 0 && lock.doc === 0 && lock.nav === lock.ih, `${tag} phone bottom bar locked while scrolling (${JSON.stringify(lock)})`);
    }
    await open('compare'); check(await p.locator('button', { hasText: 'Swap heroes' }).count() === 0, `${tag} no Swap heroes button on Compare`);
    // Approved 2026-12-15: each Compare name has a down arrow; the left side (scene + hero) is mirrored to fill its half; big name plates.
    await p.waitForTimeout(1500);
    { const r = await p.evaluate(() => { const q = s => document.querySelector(s), sc = e => e ? getComputedStyle(e).scale : '';
        const plate = q('#compare .ux-cmp-plate');
        return { carets: document.querySelectorAll('#compare .ux-cmp-name .ux-cmp-caret').length, bg: sc(q('#compare .ux-cmp-bg.is-left img')), fig: sc(q('#compare .ux-cmp-fig.is-left img')),
          plate: plate ? Math.round(parseFloat(getComputedStyle(plate).getPropertyValue('--plate-base'))) || Math.round(plate.getBoundingClientRect().width) : 0 }; });
      check(r.carets === 2, `${tag} Compare names have a down arrow (${r.carets})`);
      if (r.bg) check(r.bg === '-1 1' && r.fig === '-1 1', `${tag} Compare left scene and hero are mirrored (${r.bg} / ${r.fig})`);
      check(r.plate >= (desk ? 96 : 70), `${tag} Compare name plates are large (${r.plate})`); }
    // Approved 2026-12-15: Compare abilities sit in one row per pair, so both sides line up.
    const abTops = await p.evaluate(() => [...document.querySelectorAll('#compare tr.ux-cmp-ability')].map(r => [...r.querySelectorAll('td .ability h3')].map(h => Math.round(h.getBoundingClientRect().top))));
    check(abTops.length >= 4 && abTops.every(t => t.length < 2 || Math.abs(t[0] - t[1]) <= 2), `${tag} Compare abilities line up in pairs (${JSON.stringify(abTops)})`);
    // Approved 2026-12-15: Compare row labels are in-game icons, not words (word kept for screen readers).
    const lbl = await p.evaluate(() => [...document.querySelectorAll('#compare .ux-compare-table th')].map(th => ({ icon: !!th.querySelector('.ux-cmp-icon'), text: [...th.childNodes].map(n => n.nodeType === 3 ? n.textContent : [...n.querySelectorAll?.('*') || []].concat(n).filter(e => e.nodeType === 1 && !e.closest('.ux-cmp-word') && e.children.length === 0).map(e => e.textContent).join('')).join('').trim() })));
    check(lbl.filter(l => l.icon).length >= 13 && lbl.every(l => !l.text), `${tag} Compare row labels are icons only (${JSON.stringify(lbl.filter(l => l.text).map(l => l.text))})`);
    // Approved 2026-12-15: each Compare icon opens the shared tooltip naming the row, no explanation (hover or tap).
    { const bt = p.locator('#compare th button.ux-cmp-label[data-ability-tip="Burst size"]'); await bt.scrollIntoViewIfNeeded();
      if (desk) { await bt.hover(); await p.waitForTimeout(900); } else { await bt.click(); await p.waitForTimeout(500); }
      const t = await p.evaluate(() => { const t = document.getElementById('companion-item-tooltip'); return t && !t.hidden ? t.innerText : ''; });
      check(/^burst size$/i.test(t.trim()), `${tag} Compare icon tooltip just names the row (${JSON.stringify(t.slice(0, 60))})`); await p.keyboard.press('Escape'); }
    if (desk) {
      await p.evaluate(() => localStorage.removeItem('deadlock-build-planner-v1'));
      await open('hero/wraith/planner'); await p.locator('#builder .bs-door').click(); await p.waitForTimeout(400);
      const before = await p.locator('#builder .bp-order-list > li').count();
      const t = p.locator('#builder .bp-shop .ux-shop-tile:not(.is-in-build)').first(); const nm = await t.getAttribute('data-item-tip');
      await t.click({ button: 'right' }); await p.waitForTimeout(600);
      const after = await p.locator('#builder .bp-order-list > li').count();
      check(after === before + 1, `${tag} right-click adds ${nm} to the build (${before} -> ${after})`);
      const blocked = await p.evaluate(() => { const r = []; for (const sel of ['#builder .bp-catalog', '#builder .bp-order', '#builder h1', '#builder']) { const el = document.querySelector(sel); if (!el) continue; const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }); el.dispatchEvent(ev); r.push(ev.defaultPrevented); } return r; });
      check(blocked.length > 2 && blocked.every(Boolean), `${tag} browser right-click menu never opens on the Build planner (${blocked})`);
      // Firefox can hide contextmenu from pages: right-click must still add, once.
      await p.evaluate(() => window.addEventListener('contextmenu', e => e.stopImmediatePropagation(), true));
      const t2 = p.locator('#builder .bp-shop .ux-shop-tile:not(.is-in-build)').first();
      await t2.click({ button: 'right' }); await p.waitForTimeout(700);
      const after2 = await p.locator('#builder .bp-order-list > li').count();
      check(after2 === after + 1, `${tag} right-click adds without contextmenu (Firefox) (${after} -> ${after2})`);
      const t3 = p.locator('#builder .bp-shop .ux-shop-tile:not(.is-in-build)').first();
      const n3 = await t3.getAttribute('data-item-tip');
      await t3.click({ modifiers: ['Control'] }); await p.waitForTimeout(700);
      const after3 = await p.locator('#builder .bp-order-list > li').count();
      check(after3 === after2 + 1, `${tag} Ctrl+click adds to the build (${after2} -> ${after3})`);
      const t4 = p.locator('#builder .bp-shop .ux-shop-tile:not(.is-in-build)').first();
      await t4.click(); await p.waitForTimeout(500);
      const after4 = await p.locator('#builder .bp-order-list > li').count();
      check(after4 === after3, `${tag} plain click only looks, never adds (${after3} -> ${after4})`);
      check(await p.locator('#builder .bp-builder').isHidden(), `${tag} no Build mode switch with a mouse`);
      await p.locator(`#builder .bp-shop .ux-shop-tile[data-item-tip="${n3}"]`).click({ button: 'right' }); await p.waitForTimeout(700);
      const after5 = await p.locator('#builder .bp-order-list > li').count();
      check(after5 === after4 - 1, `${tag} right-click on an item in the build removes it (${after4} -> ${after5})`);
      await p.locator('#builder .bp-shop .ux-shop-tile').first().click(); await p.waitForTimeout(400);
      await p.mouse.click(1430, 450); await p.waitForTimeout(400);
      check(await p.locator('#builder .ux-shop-tile.is-flipped, #builder .ux-focus').count() === 0, `${tag} clicking off a card unselects it (Build planner)`);
    }
    check(await p.locator('#nav a[data-nav="quickbuy"]:visible, .ux-mobile-nav a[data-nav="quickbuy"]').count() === 0, `${tag} no Quick Buy nav entry`);
    await open('home'); check(await p.locator('.hp-ground').count() === 0, `${tag} the hero scene stays on hero pages`);
    check(await p.locator('.dc-home-music').count() === 0, `${tag} no Play music button`);
    // Approved 2026-12-28: the page you are on lies on a strip of worn paper, in the sidebar and in the phone bar.
    await open('items'); await p.waitForTimeout(500);
    const strip = await p.evaluate(sel => { const n = document.querySelector(sel), on = n.querySelector('a[aria-current=page]'), s = n.querySelector('.paper-slip:not([hidden])');
      if (!on || !s) return null; const a = on.getBoundingClientRect(), b = s.getBoundingClientRect();
      return { x: Math.abs(a.left + a.right - b.left - b.right) / 2, y: Math.abs(a.top + a.bottom - b.top - b.bottom) / 2, fill: getComputedStyle(s.querySelector('.face')).fill, plain: getComputedStyle(on).backgroundColor }; }, desk ? '#nav' : '.ux-mobile-nav');
    check(strip && strip.x <= 2 && strip.y <= 2 && strip.fill === 'rgb(229, 219, 196)' && strip.plain === 'rgba(0, 0, 0, 0)', `${tag} paper strip behind the current page (${JSON.stringify(strip)})`);
    if (desk) { // the logo loads late and pushes the menu down: the strip has to follow (seen by James 2026-12-28)
      const gap = await p.evaluate(async () => { const n = document.querySelector('#nav'), b = n.querySelector('.ux-sidebar-brand'); b.style.paddingBottom = '60px'; await new Promise(r => setTimeout(r, 200));
        const a = n.querySelector('a[aria-current=page]').getBoundingClientRect(), s = n.querySelector('.paper-slip').getBoundingClientRect(); b.style.paddingBottom = ''; return Math.abs(a.top + a.bottom - s.top - s.bottom) / 2; });
      check(gap <= 2, `${tag} paper strip follows when the menu moves (${gap})`);
    }
    if (!desk) {
      await open('home');
      const fill = await p.evaluate(() => { const n = document.querySelector('.ux-mobile-nav'), k = [...n.children].filter(e => !e.hidden && !e.matches('.paper-slip')); const w = k.reduce((a, e) => a + e.getBoundingClientRect().width, 0);
        return { ratio: w / n.clientWidth, art: Math.min(...[...n.querySelectorAll('.ux-nav-art')].map(a => a.getBoundingClientRect().height)) }; });
      check(fill.ratio > 0.95, `${tag} phone bar tabs fill the width (${Math.round(fill.ratio * 100)}%)`);
      check(fill.art >= 38, `${tag} phone bar icons are large (${Math.round(fill.art)}px)`);
      const bar = await p.evaluate(() => [...document.querySelectorAll('.ux-mobile-nav > :not([hidden]):not(.paper-slip)')].map(e => e.textContent.replace(/[^A-Za-z]/g, '')));
      check(JSON.stringify(bar) === JSON.stringify(['Home', 'Heroes', 'Items', 'Team', 'More']), `${tag} phone bar is Home, Heroes, Items, Team, More (${bar.join(',')})`);
      await p.locator('.ux-mobile-nav .lab-more').click();
      check(await p.locator('dialog[open] .ux-selection', { hasText: 'Search' }).count() === 1, `${tag} Search is in More`);
      await p.keyboard.press('Escape');
    }
    await open('team'); await outlined(p, '#team .tb-face.is-mini img', tag, 'Team inline faces');
    // Approved 2026-12-15: Team builder opens in Cinematic.
    await open('team'); check(await p.evaluate(() => !document.getElementById('team').classList.contains('lab-team-compact') && document.querySelector('#team .lab-team-views button[aria-pressed=true]')?.textContent === 'Cinematic'), `${tag} Team builder opens in Cinematic`);

    // Approved 2026-12-15: hero header is one component — same size portrait, name and banner on every hero tab.
    // Since 2026-12-21 every hero opens as the full-page poster, which stands in for the portrait card on every tab.
    const head = async r => { await open(r); return p.evaluate(() => { const ps = document.querySelector('#profile .hp-poster'); const h = ps || document.querySelector('#profile .profile-head'), a = ps ? ps.querySelector('.hp-art') : h?.querySelector(':scope > .hero-art.large');
      return { h: Math.round(h?.getBoundingClientRect().height || 0), art: Math.round(a?.getBoundingClientRect().width || 0) }; }); };
    const ha = await head('hero/wraith/abilities'), hb = await head('hero/wraith/overview'), hc = await head('hero/wraith/planner');
    check(ha.art > 0 && Math.abs(ha.art - hb.art) <= 2 && Math.abs(ha.h - hb.h) <= 4, `${tag} hero header matches on Abilities and Overview (${JSON.stringify([ha, hb])})`);
    check(Math.abs(ha.art - hc.art) <= 2 && Math.abs(ha.h - hc.h) <= 4, `${tag} hero header matches on Abilities and Build (${JSON.stringify([ha, hc])})`);
    // Approved 2026-12-16 (final): Build tab keeps the portrait card, no medium banner.
    check(hc.art > 0, `${tag} Build tab shows the same hero header as other tabs (${JSON.stringify(hc)})`);
    // Approved 2026-12-15: every page title has the same font, weight and emblem.
    const titles = [];
    for (const r of ['heroes', 'items', 'compare', 'team', 'tracker', 'learn']) {
      await open(r);
      titles.push(await p.evaluate(r => { const h = document.querySelector('.page:not([hidden]) h1'), s = getComputedStyle(h);
        return { r, f: s.fontFamily.split(',')[0], w: s.fontWeight, fs: s.fontSize, mark: !!h.querySelector('[data-fx="scene-title"]') }; }, r));
    }
    const t0 = titles[0];
    check(titles.every(t => t.f === t0.f && t.w === t0.w && t.fs === t0.fs), `${tag} page titles share one style (${titles.filter(t => t.f !== t0.f || t.w !== t0.w || t.fs !== t0.fs).map(t => t.r)})`);
    check(titles.every(t => t.mark), `${tag} every page title has its emblem (${titles.filter(t => !t.mark).map(t => t.r)})`);
    // Approved 2026-12-15: no usage hints in dialogs (no Esc/Back chip, no search/filter/gun-label explanations).
    await open('heroes'); await p.locator('#filterToggle').click(); await p.waitForTimeout(500);
    check(await p.locator('dialog[open] .ux-escape-hint').count() === 0, `${tag} dialogs have no Esc/Back chip`);
    check(!/Dimmed options/.test(await p.locator('dialog[open]').innerText()), `${tag} filters have no explanation line`);
    await p.keyboard.press('Escape');
    await open('home'); await p.evaluate(() => document.getElementById('globalButton')?.click() || window.CompanionUX?.openSearch?.()); await p.waitForTimeout(500);
    const sd = await p.evaluate(() => { const d = document.getElementById('globalDialog'); return d?.open ? { hint: /Search heroes, items, abilities/.test(d.innerText), x: !!d.querySelector('.dialog-head .ux-icon-control svg') } : null; });
    if (sd) check(!sd.hint && sd.x, `${tag} search has no hint line and a ✕ close (${JSON.stringify(sd)})`);
    await p.keyboard.press('Escape');

    // Approved 2026-12-15, on the Build tab since 2026-12-29: Quick build — shared dialog, Play for segments, Counter need grid,
    // outlined enemy heads; every result is saved as a named build; Save and use offers Undo.
    await open('hero/wraith/planner');
    const qbBtn = p.locator('#profile .bp-quick');
    check(await qbBtn.count() === 1, `${tag} the Build tab has a Quick build button`);
    if (await qbBtn.count()) {
      await qbBtn.click(); await p.waitForSelector('#ux-quickbuild[open]', { timeout: 5000 }).catch(() => {});
      const qs = await p.evaluate(() => { const d = document.getElementById('ux-quickbuild');
        return { open: !!d?.open, seg: d?.querySelectorAll('.ux-segments button').length || 0, faces: d?.querySelectorAll('.qb-quick-vs img').length || 0 }; });
      check(qs.open && qs.seg === 4, `${tag} Quick build uses the shared dialog with Play for segments (${JSON.stringify(qs)})`);
      check(qs.faces > 0, `${tag} Quick build shows enemy heads`);
      // Approved 2026-12-15: Popular builds (most-played in-game published builds) sit first in Quick build, one tap to use.
      const pop = await p.evaluate(() => { const d = document.getElementById('ux-quickbuild'), first = d.querySelector('.qb-quick-part h3')?.textContent;
        return { first, n: d.querySelectorAll('.qb-quick-popular li').length, src: !!d.querySelector('.qb-quick-source') }; });
      check(/Popular builds/i.test(pop.first) && pop.n >= 1 && pop.src, `${tag} Quick build lists popular builds first, with source (${JSON.stringify(pop)})`);
      if (qs.faces) await outlined(p, '#ux-quickbuild .qb-quick-vs img', tag, 'Quick build enemy faces');
      await needGrid(p, '#ux-quickbuild .qb-quick-needs', `${tag} Quick build Counter`, false);
      await p.locator('#ux-quickbuild .lab-need', { hasText: 'Kill tanks' }).click();
      const prev = await p.evaluate(() => JSON.stringify(window.CompanionQuickBuy.plan(heroes.find(h => h.id === 'wraith'))));
      await p.locator('#ux-quickbuild button', { hasText: 'Save and use' }).click(); await p.waitForTimeout(500);
      const after = await p.evaluate(() => { const b = window.CompanionBuildPlanner.builds('wraith')[0];
        return { name: b?.name || '', same: JSON.stringify(b?.items) === JSON.stringify(window.CompanionQuickBuy.plan(heroes.find(h => h.id === 'wraith'))) }; });
      check(/^Quick: .*Kill tanks/.test(after.name) && after.same, `${tag} Save and use saves a named build and makes it your build (${JSON.stringify(after)})`);
      const undo = p.locator('.dc-toast button, [class*=toast] button', { hasText: 'Undo' }).first();
      if (await undo.count()) { await undo.click(); await p.waitForTimeout(400);
        check(await p.evaluate(() => JSON.stringify(window.CompanionQuickBuy.plan(heroes.find(h => h.id === 'wraith')))) === prev, `${tag} Undo restores the previous build`); }
      else check(false, `${tag} Save and use offers Undo`);
    }

    await open('hero/wraith/planner');
    // Asked for 2026-12-31: the shop is a screen of its own, opened from the Build tab, with your build along the top.
    { const box = p.locator('#builder dialog.bs-screen'), door = p.locator('#builder .bs-door');
      check(!await box.isVisible() && await p.locator('#builder .bp-shop:visible').count() === 0, `${tag} the Build tab itself shows no shop`);
      const top = await door.evaluate(e => e.getBoundingClientRect().top - document.querySelector('#builder .bp-root').getBoundingClientRect().top);
      check(top < 40, `${tag} Open shop is the first thing on the Build tab (${Math.round(top)})`);
      const url = p.url(); await door.click(); await p.waitForTimeout(400);
      const full = await box.evaluate(e => { const r = e.getBoundingClientRect(); return r.left === 0 && r.top === 0 && r.width >= innerWidth - 1 && r.height >= innerHeight - 1 && e.scrollWidth <= e.clientWidth; });
      const own = () => p.locator('#builder .bs-own').count(), list = () => p.locator('#builder .bp-order-list > li').count();
      check(full && await own() === await list(), `${tag} the shop fills the window, with the build along the top (${await own()})`);
      const n = await own(); await p.locator('#builder .bp-shop .bp-shop-cell:not(:has(.is-in-build)) .bp-shop-add').first().click(); await p.waitForTimeout(300);
      check(await own() === n + 1 && await list() === n + 1, `${tag} an added item shows up along the top`);
      await p.locator('#builder .bs-undo').click(); await p.waitForTimeout(300); check(await own() === n, `${tag} Undo works in the shop`);
      await p.keyboard.press('Escape'); await p.waitForTimeout(200); if (await box.isVisible()) await p.keyboard.press('Escape'); await p.waitForTimeout(400);
      check(!await box.isVisible() && p.url() === url, `${tag} Esc leaves the shop`);
      await door.click(); await p.waitForTimeout(300); check(await p.evaluate(() => window.history.state?.buildShop === true), `${tag} the open shop has its own Back step`); await p.goBack(); await p.waitForTimeout(400);
      check(!await box.isVisible() && p.url() === url, `${tag} Back leaves the shop, not the page`);
      await door.click(); await p.waitForTimeout(300); await p.locator('#builder .bs-done').click(); await p.waitForTimeout(400);
      check(!await box.isVisible() && await door.evaluate(e => e === document.activeElement), `${tag} Done leaves the shop and returns to the button`);
      await door.click(); await p.waitForTimeout(400); }
    // Asked for 2026-12-31: the game's own shop. Side pages, a filter row with tick lists, four price boxes per category. It replaces "Shop for".
    { const shop = await p.evaluate(() => ({ tabs: [...document.querySelectorAll('#builder .bs-tab')].map(b => b.textContent.trim()).join(), menus: [...document.querySelectorAll('#builder .bs-filter')].map(b => b.textContent.trim()).join(),
        cols: [...document.querySelectorAll('#builder .bp-shop .ux-shop-tier:first-of-type .ux-shop-col')].map(c => c.dataset.color).join(), lists: document.querySelectorAll('#builder .bs-list:not([hidden])').length }));
      check(shop.tabs === 'Popular,All,Weapon,Spirit,Vitality' && shop.menus === 'Physical,Spirit,Defense,Mobility,Disruption,Misc' && shop.cols === 'Orange,Purple,Green' && !shop.lists, `${tag} Build shop has the game's pages and filters (${JSON.stringify(shop)})`);
      const count = () => p.locator('#builder .bp-shop .ux-shop-tile').count(), menu = p.locator('#builder .bs-menu[data-menu=physical]');
      await menu.locator('.bs-filter').click(); await menu.getByLabel('Melee', { exact: true }).check(); const melee = await count();
      await menu.getByLabel('Ammo', { exact: true }).check(); const both = await count();
      const inside = await p.evaluate(() => { const r = document.querySelector('#builder .bs-list:not([hidden])').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; });
      check(melee === 7 && both > melee && inside, `${tag} filters narrow the shop, a second tick adds items, the list fits the window (${melee}, ${both})`);
      await p.keyboard.press('Escape'); check(await p.locator('#builder .bs-list:visible').count() === 0, `${tag} Escape closes the filter list`);
      await p.locator('#builder .bs-clear').click(); check(await count() === 156, `${tag} Clear filters shows every item again`);
      for (const [page, want] of [['weapon', '7,16,19,11'], ['spirit', '8,12,13,16'], ['vitality', '8,15,14,17']]) { await p.locator(`#builder .bs-tab[data-shop=${page}]`).click();
        const got = await p.evaluate(() => [...document.querySelectorAll('#builder .bp-shop .ux-shop-tier')].map(t => t.querySelectorAll('.ux-shop-tile').length).join());
        check(got === want, `${tag} ${page} page: four price boxes with ${want} items (${got})`); }
      await p.locator('#builder .bs-tab[data-shop=popular]').click(); const pop = await count(), faces = await p.locator('#builder .bp-shop .bs-face').count();
      const wide = await p.evaluate(() => [...document.querySelectorAll('#builder .bs *')].filter(e => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1).length);
      check(wide === 0, `${tag} nothing on the Popular page is wider than the window (${wide})`);
      check(pop > 5 && pop === faces, `${tag} Popular page: every card has the hero's face (${pop}, ${faces})`);
      await p.locator('#builder .bs-tab[data-shop=all]').click();
      const cut = await p.evaluate(() => [...document.querySelectorAll('#builder .bp-shop .ux-shop-name')].filter(n => { const t = document.createTreeWalker(n, 4).nextNode(); if (!t) return false;
        return [...t.data.matchAll(/[^\s-]+/g)].some(m => { const r = document.createRange(); r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length); return new Set([...r.getClientRects()].map(b => Math.round(b.top))).size > 1; }); }).map(n => n.textContent));
      check(!cut.length, `${tag} no item name breaks inside a word (${cut.join()})`);
      // Found in review 2026-12-31: a picked card must not leave the shop dimmed when its page is left.
      await p.locator('#builder .bp-shop [data-item-tip="Extended Magazine"]').click(); await p.locator('#builder .bs-tab[data-shop=spirit]').click(); await p.locator('#builder .bs-tab[data-shop=all]').click();
      check(await p.locator('#builder .bp-shop.ux-focus').count() === 0 && await p.locator('.ux-rel-panel').count() === 0, `${tag} leaving a page puts out the lights of the picked card`);
      await menu.locator('.bs-filter').click(); await menu.getByLabel('Range', { exact: true }).check();
      const magic = p.locator('#builder .bs-menu[data-menu=spirit]'); await magic.locator('.bs-filter').click(); await magic.getByLabel('Range', { exact: true }).check();
      const chips = await p.evaluate(() => [...document.querySelectorAll('#builder .bs-active .bs-chip:not(.bs-clear)')].map(b => b.textContent).join());
      check(chips === 'Range (Physical),Range (Spirit)', `${tag} two filters called Range can be told apart (${chips})`);
      await magic.locator('input').last().focus(); await p.keyboard.press('Tab');
      check(await p.locator('#builder .bs-list:visible').count() === 0, `${tag} tabbing out of a filter list closes it`);
      await p.locator('#builder .bs-clear').click(); 
      // Asked for 2027-01-01: the bonus ladder. Three small ones on All; the full one on a category page; it follows the build.
      const ladders = () => p.evaluate(() => [...document.querySelectorAll('#builder .bs-ladder')].map(e => ({ tree: e.dataset.tree, now: e.querySelector('.bs-ladder-now').textContent, steps: e.querySelectorAll('.bs-step').length, on: e.querySelectorAll('.bs-step.is-on').length })));
      const small = await ladders(); check(small.map(l => l.tree).join() === 'weapon,spirit,vitality' && small.every(l => !l.steps), `${tag} All shows a small bonus ladder per category (${JSON.stringify(small)})`);
      await p.locator('#builder button.bs-ladder[data-tree=weapon]').click(); const before = (await ladders())[0];
      check(before.steps === 11 && before.now === small[0].now, `${tag} a click opens the full weapon ladder (${JSON.stringify(before)})`);
      const plus = p.locator('#builder .bp-shop [data-tier="4"] .bp-shop-add:visible').first(); await plus.click(); await p.waitForTimeout(300); const after = (await ladders())[0];
      check(after.on > before.on || before.on === 11, `${tag} a 6,400 item moves the weapon ladder up (${before.on} to ${after.on})`);
      check(await p.evaluate(() => { const d = document.querySelector('#builder dialog.bs-screen'); return d.scrollWidth <= d.clientWidth; }), `${tag} the ladder never scrolls sideways`);
      await p.locator('#builder .bs-undo').click(); await p.waitForTimeout(300); check((await ladders())[0].on === before.on, `${tag} Undo moves the ladder back`);
      await p.locator('#builder .bs-tab[data-shop=all]').click(); }
    // Approved 2026-12-15: suggested items are the same shop cards as the tiers, + in the corner, effect on the back, no extra text.
    const sug = await p.evaluate(() => { const li = [...document.querySelectorAll('#builder .bs .bp-sug-item')], shopT = document.querySelector('#builder .bp-shop .ux-shop-tile');
      return { n: li.length, cards: li.every(l => l.querySelector('.ux-shop-tile .ux-shop-mat') && l.querySelector('.bp-sug-add')?.textContent === '+'),
        text: li.some(l => /Pairs with|Counters /.test(l.innerText)), w: li[0] ? Math.abs(li[0].querySelector('.ux-shop-tile').getBoundingClientRect().width - shopT.getBoundingClientRect().width) : 99,
        bg: li[0] ? getComputedStyle(li[0].querySelector('.ux-shop-tile')).backgroundColor : '' }; });
    check(sug.n > 0 && sug.cards && !sug.text && sug.w <= 3 && sug.bg !== 'rgba(0, 0, 0, 0)', `${tag} suggested items are tier-style cards with a + (${JSON.stringify(sug)})`);
    if (sug.n) { await p.locator('#builder .bs .bp-sug-item .ux-shop-tile').first().click(); await p.waitForTimeout(400);
      check(await p.locator('#builder .bs .bp-sug-item .ux-shop-tile.is-flipped .ux-shop-effect').count() === 1, `${tag} tapping a suggested card shows its effect on the back`);
      check(await p.locator('#builder .bs .bp-sug-item').first().locator('.bp-sug-add').isHidden(), `${tag} + only on the front of a suggested card`);
      await p.locator('#builder .bs .bp-sug-item .ux-shop-tile').first().click(); await p.waitForTimeout(300);
      const before = await p.locator('#builder .bp-order-list > li').count(); await p.locator('#builder .bs .bp-sug-add').first().click(); await p.waitForTimeout(500);
      check(await p.locator('#builder .bp-order-list > li').count() === before + 1, `${tag} suggested + adds the item to the build`); }
    // Approved 2026-12-17: every shop card in the Build tab has the + (front only, hidden once in the build).
    { const r = await p.evaluate(() => { const c = [...document.querySelectorAll('#builder .bp-shop .bp-shop-cell')], out = c.filter(x => !x.querySelector('.ux-shop-tile.is-in-build'));
        return { cells: c.length, plus: out.filter(x => { const b = x.querySelector('.bp-shop-add'); return b && getComputedStyle(b).display !== 'none'; }).length, out: out.length,
          inPlus: c.filter(x => x.querySelector('.ux-shop-tile.is-in-build') && getComputedStyle(x.querySelector('.bp-shop-add')).display !== 'none').length }; });
      check(r.cells > 100 && r.plus === r.out && r.inPlus === 0, `${tag} every Build tab shop card not in the build has a + (${JSON.stringify(r)})`);
      const before = await p.locator('#builder .bp-order-list > li').count(); const b = p.locator('#builder .bp-shop .bp-shop-cell:not(:has(.is-in-build)) .bp-shop-add').first(); await b.scrollIntoViewIfNeeded(); await b.click(); await p.waitForTimeout(500);
      check(await p.locator('#builder .bp-order-list > li').count() === before + 1, `${tag} shop + adds the item to the build`); }
    const tiles = await p.evaluate(() => document.querySelectorAll('#builder .bp-shop .ux-shop-tile').length);
    check(tiles >= 156, `${tag} Build planner shows all 156 shop items (${tiles})`);

    check(errs.length === 0, `${tag} no page errors ${errs.slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(fails.length ? `${fails.length} approved-look check(s) failed` : 'approved looks intact');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
