/* Small moves on the Build tab, as in the match app: what you add travels into your build, the rest makes room,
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

const view = () => { const e = profile.querySelector('.bp-root'); return e?.offsetWidth ? e : null; };
const foesOf = home => all('.mb-team [data-versus]', home).map(e => e.dataset.versus);
const namesOf = home => all('[data-bp-name]', home).map(e => e.dataset.bpName).join();

// Every item on the page with its place, measured from the corner of its own page so that scrolling in between does no harm.
function read() {
  const home = view(); if (!home) return null;
  const c = home.getBoundingClientRect(), items = new Map();
  const add = (key, spot, e) => { if (!e || !key) return; const r = e.getBoundingClientRect(); items.set(key, { spot, e, x: r.left - c.left, y: r.top - c.top, w: r.width, seen: seen(r) }); };
  for (const e of all('[data-bp-name]', home)) add(e.dataset.bpName, 'plan', e);
  return { home, hero: heroNow(), c, items };
}

let before = null, at = 0, pressed = null, last = null, forget = 0;
const old = () => { before = pressed = null; };
function remember() {
  if (calm() || before && performance.now() - at < 60) return; // the tap itself already took this one
  before = read(); at = performance.now(); clearTimeout(forget); forget = setTimeout(old, 700);
}
function press(e) {
  const home = e.target.closest?.('#profile .bp-root'); if (!home || calm() || e.target.closest('.bp-grip')) return;
  const plus = e.target.closest('.bp-sug-add'), tile = plus ? plus.parentNode.querySelector('.ux-shop-tile') : e.target.closest('.ux-shop-tile');
  before = null; remember();
  pressed = tile && { name: tile.dataset.itemTip || plus?.title.replace(/^Add /, ''), r: (tile.querySelector('.ux-shop-mat') || tile).getBoundingClientRect() };
}
document.addEventListener('click', press, true); // the keyboard sends a click too
document.addEventListener('mousedown', e => { if (e.button === 2) press(e); }, true);
document.addEventListener('contextmenu', press, true);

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
  for (const x of e.parentNode.children) if (x !== e) move(x.firstElementChild, [{ transform: 'none' }, { transform: 'translateY(4px)', offset: .35 }, { transform: 'none' }], 130, 335, 'linear');
}
function flow(was, now) {
  const added = [...now.items].filter(([k, b]) => was.items.get(k)?.spot !== b.spot );
  const left = [...was.items.keys()].some(k => !now.items.has(k));
  if (!added.length && !left) return; // a drag on the Build tab has its own moves
  if (added.length > 1) return; // a whole build was put in: nothing to follow
  const mine = added[0]?.[0] === pressed?.name; // only what you added yourself, not an undo or a saved build
  for (const [key, b] of now.items) {
    const a = was.items.get(key), fresh = mine && added[0]?.[0] === key;
    if (fresh && !b.seen) { // your build is off the screen: the shop tile gets its number stamped on
      move(profile.querySelector(`[data-bp-item="${CSS.escape(key)}"] .bp-in-build`), [{ transform: 'scale(2.8) rotate(-20deg)', opacity: 0 }, { transform: 'scale(.88) rotate(3deg)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], 190, 0, 'linear');
      continue;
    }
    if (!a) {
      if (fresh && pressed && seen(pressed.r)) land(b, `translate(${pressed.r.left - now.c.left - b.x}px,${pressed.r.top - now.c.top - b.y}px) scale(${pressed.r.width / b.w})`);
      else if (fresh) move(b.e, [{ transform: 'scale(1.18)', opacity: 0 }, { transform: 'scale(.97)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], 220, 0, 'ease-out');
      continue;
    }
    const x = a.x - b.x, y = a.y - b.y; if (Math.abs(x) + Math.abs(y) < 3 || !a.seen && !b.seen) continue;
    const from = `translate(${x}px,${y}px) scale(${a.w / b.w})`;
    if (fresh) land(b, from); else travel(b.e, [{ transform: from, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], 260);
  }
}
// A new enemy: the face pops in, then every item and card that helps against them lights up, one after the other.
function enemies(now, fresh) {
  all('.mb-team [data-versus]', now.home).filter(e => fresh.includes(e.dataset.versus)).forEach((e, i) =>
    move(e.firstElementChild, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.16)', opacity: 1, offset: .65 }, { transform: 'none', opacity: 1 }], 240, i * 45, 'ease-out'));
  const who = fresh.map(id => heroes.find(h => h.id === id)).filter(Boolean), good = new Set(who.flatMap(h => (h.versus?.items || []).map(([item]) => artKey('item', item))));
  const lit = [...now.items.values()].filter(b => good.has(b.e.querySelector('[data-art^="item:"]')?.dataset.art)).map(b => b.e);
  for (const face of all(who.map(h => `[data-art="${artKey('hero-minimap', h.name)}"]`).join(), now.home)) {
    const card = face.closest('.bp-threat'); if (card && !lit.includes(card)) lit.push(card);
  }
  lit.filter(e => seen(e.getBoundingClientRect())).slice(0, 14).forEach((e, i) => move(e, [{ transform: 'none', filter: 'none' }, { transform: e.offsetWidth > 200 ? 'scale(1.02)' : 'scale(1.08)', filter: 'brightness(1.32)', offset: .3 }, { transform: 'none', filter: 'none' }], 380, 190 + i * 75, 'ease-out'));
}
function changed() {
  const home = view(); if (!home) return;
  // Cheap questions first: nothing is measured unless an item or an enemy really changed.
  const hero = heroNow(), foes = foesOf(home), names = namesOf(home);
  const was = last; last = { home: new WeakRef(home), hero, foes, names };
  if (!was || calm() || was.hero !== hero) return;
  const fresh = foes.filter(id => !was.foes.includes(id)), moved = was.names !== names;
  const start = moved && before?.hero === hero ? before : null;
  if (!start && !fresh.length) return;
  const now = read();
  if (start) { flow(start, now); old(); }
  if (fresh.length) enemies(now, fresh);
}
new MutationObserver(list => {
  if (list.some(m => m.target.nodeType === 1 && (m.target.matches('.bp-root,.bp-root *') || [...m.addedNodes].some(n => n.nodeType === 1 && (n.matches('.bp-root') || n.querySelector('.bp-root')))))) changed();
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
