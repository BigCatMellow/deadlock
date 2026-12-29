/* Small moves on Quick Buy and the Build tab, as in the match app: what you buy travels to the Bought shelf, the next item moves up,
   and a new enemy lights up everything that helps against them. It only watches: it never changes the page's own state,
   and nothing waits for a move. */
(() => {
'use strict';
const profile = document.getElementById('profile'); if (!profile) return;
const OUT = 'cubic-bezier(.16,.84,.3,1)', DROP = 'cubic-bezier(.5,0,.9,.5)';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('companion-reduce-motion');
const move = (e, frames, duration, delay = 0, easing = OUT) => e?.animate(frames, { duration, delay, easing, fill: 'backwards', id: 'small-move' });
const all = (q, from = profile) => [...from.querySelectorAll(q)];
const seen = r => r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
const heroNow = () => location.hash.split('/')[1] || '';

const view = () => { const e = profile.querySelector('.lab-im') || profile.querySelector('.bp-root'); return e?.offsetWidth ? e : null; };
const foesOf = home => all('.mb-team [data-versus]', home).map(e => e.dataset.versus);
const namesOf = home => all('[data-bp-name]', home).map(e => e.dataset.bpName).join();

// Every item on the page with its place, measured from the corner of its own page so that scrolling in between does no harm.
function read() {
  const home = view(); if (!home) return null;
  const quick = home.matches('.lab-im'), c = home.getBoundingClientRect(), items = new Map();
  const add = (key, spot, e) => { if (!e || !key) return; const r = e.getBoundingClientRect(); items.set(key, { spot, e, x: r.left - c.left, y: r.top - c.top, w: r.width, seen: seen(r) }); };
  if (quick) {
    for (const e of all('[data-qb-focus^="own-"]', home)) add(e.dataset.qbFocus.slice(4), 'own', e);
    for (const e of all('[data-qb-focus^="then-"]', home)) add(e.dataset.qbFocus.slice(5), 'then', e.querySelector('.lab-im-tile-art'));
    const row = home.querySelector('[data-buy-mode=next]'); if (row) add(row.dataset.itemId, 'next', row.querySelector('.lab-im-art-big'));
  } else for (const e of all('[data-bp-name]', home)) add(e.dataset.bpName, 'plan', e);
  const count = home.querySelector('[data-spent]');
  return { home, quick, hero: heroNow(), c, items, count, spent: Number(count?.dataset.spent || 0) };
}

let before = null, at = 0, pressed = null, last = null, forget = 0;
const old = () => { before = pressed = null; };
function remember() {
  if (calm() || before && performance.now() - at < 60) return; // the tap itself already took this one
  before = read(); at = performance.now(); clearTimeout(forget); forget = setTimeout(old, 700);
}
function press(e) {
  const home = e.target.closest?.('#profile :is(.lab-im,.bp-root)'); if (!home || calm() || e.target.closest('.bp-grip')) return;
  const plus = e.target.closest('.bp-sug-add'), tile = plus ? plus.parentNode.querySelector('.ux-shop-tile') : e.target.closest('.ux-shop-tile');
  before = null; remember();
  pressed = tile && { name: tile.dataset.itemTip || plus?.title.replace(/^Add /, ''), r: (tile.querySelector('.ux-shop-mat') || tile).getBoundingClientRect() };
}
document.addEventListener('click', press, true); // the keyboard sends a click too
document.addEventListener('mousedown', e => { if (e.button === 2) press(e); }, true);
document.addEventListener('contextmenu', press, true);
document.addEventListener('companion:owned', remember, true); // sent just before Quick Buy draws itself again

// What travels lets every tap through, so a quick second tap never hits something that is only passing by.
function travel(e, frames, duration, easing) {
  e.style.pointerEvents = 'none'; const a = move(e, frames, duration, 0, easing);
  a.onfinish = a.oncancel = () => { e.style.pointerEvents = e.style.zIndex = ''; };
}
function land(b, from) { // lifts, travels and drops into place; the shelf gives a little
  const e = b.e; e.style.zIndex = 3;
  travel(e, [
    { transform: from, transformOrigin: '0 0', easing: 'cubic-bezier(.3,.1,.3,1)' },
    { transform: 'translate(-6%,-20px) scale(1.12)', transformOrigin: '0 0', offset: .66, easing: DROP },
    { transform: 'translateY(4px) scale(.96)', transformOrigin: '0 0', offset: .84, easing: 'ease-out' },
    { transform: 'none', transformOrigin: '0 0' }], 400, 'linear');
  if (b.spot === 'own') move(e.querySelector('.item-art'), [{ opacity: 1 }, { opacity: 1, offset: .7 }, {}], 640, 0, 'linear'); // it dims once the tick is on it
  move(e.querySelector('.lab-im-owned-check'), [{ transform: 'scale(2.6) rotate(-24deg)', opacity: 0 }, { transform: 'scale(.9) rotate(4deg)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], 160, 330, 'linear');
  for (const x of e.parentNode.children) if (x !== e) move(x.firstElementChild, [{ transform: 'none' }, { transform: 'translateY(4px)', offset: .35 }, { transform: 'none' }], 130, 335, 'linear');
}
function count(e, from, to) {
  const end = e.textContent, head = end.replace(/[\d,]+$/, ''), start = performance.now();
  const timer = setInterval(() => {
    const t = Math.max(0, Math.min(1, (performance.now() - start - 200) / 280));
    if (t === 1 || !e.isConnected) { clearInterval(timer); e.textContent = end; } else e.textContent = head + Math.round(from + (to - from) * t).toLocaleString();
  }, 16);
  if (to > from) move(e, [{ color: 'var(--fg)' }, { color: 'var(--fg)', offset: .6 }, {}], 800);
}
function flow(was, now) {
  const added = [...now.items].filter(([k, b]) => was.items.get(k)?.spot !== b.spot && (b.spot === 'own' || b.spot === 'plan'));
  const left = [...was.items.keys()].some(k => !now.items.has(k));
  if (!now.quick && !added.length && !left) return; // a drag on the Build tab has its own moves
  if (added.length > 1) return; // a whole build was put in: nothing to follow
  const mine = now.quick || added[0]?.[0] === pressed?.name; // on the Build tab only what you added yourself, not an undo or a saved build
  for (const [key, b] of now.items) {
    const a = was.items.get(key), fresh = mine && added[0]?.[0] === key;
    if (fresh && !b.seen) { // your build is off the screen: the shop tile gets its number stamped on
      if (!now.quick) move(profile.querySelector(`[data-bp-item="${CSS.escape(key)}"] .bp-in-build`), [{ transform: 'scale(2.8) rotate(-20deg)', opacity: 0 }, { transform: 'scale(.88) rotate(3deg)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], 190, 0, 'linear');
      continue;
    }
    if (!a) {
      if (now.quick) move(b.e, [{ transform: 'translateX(18px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 200, 90);
      else if (fresh && pressed && seen(pressed.r)) land(b, `translate(${pressed.r.left - now.c.left - b.x}px,${pressed.r.top - now.c.top - b.y}px) scale(${pressed.r.width / b.w})`);
      else if (fresh) move(b.e, [{ transform: 'scale(1.18)', opacity: 0 }, { transform: 'scale(.97)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], 220, 0, 'ease-out');
      continue;
    }
    const x = a.x - b.x, y = a.y - b.y; if (Math.abs(x) + Math.abs(y) < 3 || !a.seen && !b.seen) continue;
    const from = `translate(${x}px,${y}px) scale(${a.w / b.w})`;
    if (fresh) land(b, from); else travel(b.e, [{ transform: from, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], 260);
  }
  if (now.quick) {
    const shelf = added[0]?.[1];
    // Phone: the shelf is far below, so the card itself says that it went through.
    if (shelf && !shelf.seen) move(now.home.querySelector('.lab-im-next .lab-im-label'), [{ transform: 'translateX(26px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 220);
    if (now.count && now.spent && was.spent !== now.spent) count(now.count, was.spent, now.spent);
  }
}
// A new enemy: the face pops in, then every item and card that helps against them lights up, one after the other.
function enemies(now, fresh) {
  all('.mb-team [data-versus]', now.home).filter(e => fresh.includes(e.dataset.versus)).forEach((e, i) =>
    move(e.firstElementChild, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.16)', opacity: 1, offset: .65 }, { transform: 'none', opacity: 1 }], 240, i * 45, 'ease-out'));
  const who = fresh.map(id => heroes.find(h => h.id === id)).filter(Boolean), good = new Set(who.flatMap(h => (h.versus?.items || []).map(([item]) => artKey('item', item))));
  const lit = [...now.items.values()].filter(b => b.spot !== 'own' && good.has(b.e.querySelector('[data-art^="item:"]')?.dataset.art)).map(b => b.e);
  for (const face of all(who.map(h => `[data-art="${artKey('hero-minimap', h.name)}"]`).join(), now.home)) {
    const card = face.closest('.lab-im-counter,.lab-im-for,.bp-threat'); if (card && !lit.includes(card)) lit.push(card);
  }
  lit.filter(e => seen(e.getBoundingClientRect())).slice(0, 14).forEach((e, i) => move(e, [{ transform: 'none', filter: 'none' }, { transform: e.offsetWidth > 200 ? 'scale(1.02)' : 'scale(1.08)', filter: 'brightness(1.32)', offset: .3 }, { transform: 'none', filter: 'none' }], 380, 190 + i * 75, 'ease-out'));
}
function changed() {
  const home = view(); if (!home) return;
  // Cheap questions first: nothing is measured unless an item or an enemy really changed.
  const quick = home.matches('.lab-im'), hero = heroNow(), foes = foesOf(home), names = quick ? '' : namesOf(home);
  const was = last; last = { home: new WeakRef(home), hero, quick, foes, names };
  if (!was || calm() || was.hero !== hero || was.quick !== quick) return;
  const fresh = foes.filter(id => !was.foes.includes(id)), moved = quick ? was.home.deref() !== home : was.names !== names;
  const start = moved && before?.hero === hero && before.quick === quick ? before : null;
  if (!start && !fresh.length) return;
  const now = read();
  if (start) { flow(start, now); old(); }
  if (fresh.length) enemies(now, fresh);
}
new MutationObserver(list => {
  if (list.some(m => m.target.nodeType === 1 && (m.target.matches('.lab-im,.bp-root,.bp-root *') || [...m.addedNodes].some(n => n.nodeType === 1 && (n.matches('.lab-im,.bp-root') || n.querySelector('.lab-im,.bp-root')))))) changed();
}).observe(profile, { childList: true, subtree: true });

// Team builder: a new enemy lights up the lines that say what to do about them.
const team = document.getElementById('team'), theirs = () => [...(window.CompanionThreats?.team || [])]; let known = theirs(), planned = 0;
function answers() {
  planned = 0; if (!team.offsetWidth) { known = theirs(); return; }
  const fresh = theirs().filter(id => !known.includes(id)); known = theirs(); if (!fresh.length || calm()) return;
  const faces = fresh.map(id => `[data-art$=":${artKey('', heroes.find(h => h.id === id)?.name || '').slice(1)}"]`).join();
  all('.tb-line', team).filter(e => e.querySelector('.tb-faces')?.querySelector(faces)).forEach((e, i) => {
    move(e, [{ transform: 'none', filter: 'none' }, { transform: 'scale(1.015)', filter: 'brightness(1.35)', offset: .3 }, { transform: 'none', filter: 'none' }], 420, 420 + i * 110, 'ease-out');
    move(e.querySelector('.tb-item'), [{ transform: 'none' }, { transform: 'scale(1.1)', offset: .35 }, { transform: 'none' }], 300, 480 + i * 110, 'ease-out');
  });
}
if (team) new MutationObserver(() => { planned ||= requestAnimationFrame(answers); }).observe(team, { childList: true, subtree: true });

// Hero cards: point at one and the scene of that hero's splash fades in behind them. Loaded the first time, kept after that.
function sceneBehind(card) {
  const stage = card?.querySelector('.ux-card-stage'), h = heroes.find(x => x.id === card?.dataset.hero);
  if (!stage || !h || stage.querySelector('.ux-card-scene') || document.documentElement.classList.contains('art-disabled')) return;
  const src = artCandidates('intro-scene:' + artNorm(h.name)).find(Boolean); if (!src) return;
  const scene = document.createElement('img'); scene.className = 'ux-card-scene'; scene.alt = ''; scene.setAttribute('aria-hidden', 'true'); scene.referrerPolicy = 'no-referrer';
  scene.onload = () => requestAnimationFrame(() => requestAnimationFrame(() => scene.classList.add('is-in'))); scene.onerror = () => scene.remove();
  stage.prepend(scene); scene.src = src;
}
let resting = 0;
document.addEventListener('pointerover', e => {
  if (e.pointerType === 'touch') return; clearTimeout(resting);
  const card = e.target.closest?.(':is(#heroGrid,#homeHeroes) .ux-hero'); if (card) resting = setTimeout(sceneBehind, 50, card); // not for every card the mouse only passes
});
document.addEventListener('focusin', e => { if (e.target.matches?.('.ux-hero-open:focus-visible')) sceneBehind(e.target.closest('.ux-hero')); });

// Items: pick a need, and what helps lights up, one after the other.
let wave = 0;
document.addEventListener('click', e => {
  const need = e.target.closest?.('#items .lab-need'); if (!need || calm()) return;
  const mine = ++wave, id = need.dataset.purpose;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (mine !== wave || !document.querySelector(`#items .lab-need[data-purpose="${CSS.escape(id || '')}"][aria-pressed=true]`)) return; // another one was picked since, or this one let go
    all('#itemGrid .ux-shop-tile', document).filter(t => seen(t.getBoundingClientRect())).slice(0, 24).forEach((t, i) =>
      move(t, [{ transform: 'translateY(10px) scale(.94)', filter: 'brightness(.7)' }, { transform: 'translateY(-3px) scale(1.05)', filter: 'brightness(1.3)', offset: .55 }, { transform: 'none', filter: 'none' }], 300, i * 32, 'ease-out'));
  }));
});
})();
