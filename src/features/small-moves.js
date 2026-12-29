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

// Every item on the page with its place, measured from the corner of its own page so that scrolling in between does no harm.
function read() {
  const quick = profile.querySelector('.lab-im'), plan = profile.querySelector('.bp-root'), home = quick || plan;
  if (!home?.offsetWidth) return null;
  const c = home.getBoundingClientRect(), items = new Map();
  const add = (key, spot, e) => { if (!e || !key) return; const r = e.getBoundingClientRect(); items.set(key, { spot, e, x: r.left - c.left, y: r.top - c.top, w: r.width, seen: seen(r) }); };
  if (quick) {
    for (const e of all('[data-qb-focus^="own-"]', quick)) add(e.dataset.qbFocus.slice(4), 'own', e);
    for (const e of all('[data-qb-focus^="then-"]', quick)) add(e.dataset.qbFocus.slice(5), 'then', e.querySelector('.lab-im-tile-art'));
    const row = quick.querySelector('[data-buy-mode=next]'); if (row) add(row.dataset.itemId, 'next', row.querySelector('.lab-im-art-big'));
  } else for (const e of all('[data-bp-name]', plan)) add(e.dataset.bpName, 'plan', e);
  const count = quick?.querySelector('.lab-im-shelf .lab-kicker');
  return { home, quick: !!quick, hero: heroNow(), c, items, count, spent: Number(/· ([\d,]+)$/.exec(count?.textContent || '')?.[1].replace(/,/g, '') || 0), foes: all('.mb-team [data-versus]', home).map(e => e.dataset.versus) };
}

let before = null, at = 0, pressed = null, last = null;
const remember = () => { if (!calm()) { before = read(); at = performance.now(); } };
for (const kind of ['click', 'contextmenu', 'keydown', 'mousedown']) document.addEventListener(kind, e => {
  if (!e.target.closest?.('#profile')) return;
  const plus = e.target.closest('.bp-sug-add'), tile = plus ? plus.parentNode.querySelector('.ux-shop-tile') : e.target.closest('.ux-shop-tile,[data-item-id]'), r = (tile?.querySelector('.ux-shop-mat') || tile)?.getBoundingClientRect();
  pressed = r ? { r } : null; remember();
}, true);
document.addEventListener('companion:owned', remember, true); // sent just before Quick Buy draws itself again

function land(b, from) { // lifts, travels and drops into place; the shelf gives a little
  const e = b.e; e.style.zIndex = 3;
  const done = move(e, [
    { transform: from, transformOrigin: '0 0', easing: 'cubic-bezier(.3,.1,.3,1)' },
    { transform: 'translate(-6%,-20px) scale(1.12)', transformOrigin: '0 0', offset: .66, easing: DROP },
    { transform: 'translateY(4px) scale(.96)', transformOrigin: '0 0', offset: .84, easing: 'ease-out' },
    { transform: 'none', transformOrigin: '0 0' }], 400, 0, 'linear');
  done.onfinish = done.oncancel = () => { e.style.zIndex = ''; };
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
function flow(old, now) {
  const added = [...now.items].filter(([k, b]) => old.items.get(k)?.spot !== b.spot && (b.spot === 'own' || b.spot === 'plan'));
  const left = [...old.items.keys()].some(k => !now.items.has(k));
  if (!now.quick && !added.length && !left) return; // a drag on the Build tab has its own moves
  if (added.length > 1) return; // a whole build was put in: nothing to follow
  for (const [key, b] of now.items) {
    const a = old.items.get(key), fresh = added[0]?.[0] === key;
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
    if (fresh) land(b, from); else move(b.e, [{ transform: from, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], 260);
  }
  if (now.quick) {
    const shelf = added[0]?.[1];
    // Phone: the shelf is far below, so the card itself says that it went through.
    if (shelf && !shelf.seen) move(now.home.querySelector('.lab-im-next .lab-im-label'), [{ transform: 'translateX(26px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 220);
    if (now.count && now.spent && old.spent !== now.spent) count(now.count, old.spent, now.spent);
  }
}
// A new enemy: the face pops in, then every item and card that helps against them lights up, one after the other.
function enemies(now, fresh) {
  all('.mb-team [data-versus]', now.home).filter(e => fresh.includes(e.dataset.versus)).forEach((e, i) =>
    move(e.firstElementChild, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.16)', opacity: 1, offset: .65 }, { transform: 'none', opacity: 1 }], 240, i * 45, 'ease-out'));
  const good = new Set(fresh.flatMap(id => (heroes.find(h => h.id === id)?.versus?.items || []).map(([item]) => 'item:' + item)));
  const lit = [...now.items.values()].filter(b => b.spot !== 'own' && good.has(b.e.querySelector('[data-art^="item:"]')?.dataset.art)).map(b => b.e);
  for (const face of all(fresh.map(id => `[data-art="hero-minimap:${CSS.escape(id)}"]`).join(), now.home)) {
    const card = face.closest('.lab-im-counter,.lab-im-for,.bp-threat'); if (card && !lit.includes(card)) lit.push(card);
  }
  lit.filter(e => seen(e.getBoundingClientRect())).slice(0, 14).forEach((e, i) => move(e, [{ transform: 'none', filter: 'none' }, { transform: e.offsetWidth > 200 ? 'scale(1.02)' : 'scale(1.08)', filter: 'brightness(1.32)', offset: .3 }, { transform: 'none', filter: 'none' }], 380, 190 + i * 75, 'ease-out'));
}
function changed() {
  const now = read(); if (!now) { last = null; return; }
  if (last?.home === now.home && now.quick && last.foes.join() === now.foes.join()) return;
  const same = last && last.hero === now.hero && last.quick === now.quick;
  if (!calm() && same) {
    if (before?.hero === now.hero && before.quick === now.quick && performance.now() - at < 700) { flow(before, now); before = null; }
    const fresh = now.foes.filter(id => !last.foes.includes(id)); if (fresh.length) enemies(now, fresh);
  }
  last = { home: now.home, hero: now.hero, quick: now.quick, foes: now.foes };
}
new MutationObserver(list => { if (list.some(m => m.type === 'childList' && m.target.nodeType === 1 && (m.target.matches('.lab-im,.bp-root,.bp-root *') || [...m.addedNodes].some(n => n.nodeType === 1 && (n.matches('.lab-im,.bp-root') || n.querySelector('.lab-im,.bp-root')))))) changed(); }).observe(profile, { childList: true, subtree: true });
})();
