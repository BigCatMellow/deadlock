/* The strip of worn paper behind the page you are on, in the sidebar and in the phone bar. It slides to the next one and is
   torn a little differently every time. paperStrip is an exact copy of the practice app's (trainer/app/paper.js). */
(() => {
'use strict';
// Clockwise paths in viewBox pixels. A seeded random function keeps a button's wear repeatable.
function paperStrip(w, h, random = Math.random) {
  const range = (a, b) => a + (b - a) * random();
  const menu = h <= 30, limit = menu ? 5 : 7, wear = random();
  const edge = [], face = [], marks = [];
  const point = (x, y) => +x.toFixed(2) + ' ' + +y.toFixed(2);
  const tornCorner = random() < .32 + .55 * wear ? Math.floor(random() * 4) : -1;
  const corners = Array.from({ length: 4 }, (_, i) => {
    const size = i === tornCorner ? limit : range(1.6, 2.8);
    return [size * range(.76, 1), size * range(.76, 1)];
  });

  for (let side = 0; side < 4; side++) {
    const length = side % 2 ? h : w;
    const depth = menu && side === 3 ? 3.1 : limit;
    const xy = (s, d) => {
      if (side === 0) return point(s, d);
      if (side === 1) return point(w - d, s);
      if (side === 2) return point(w - s, h - d);
      return point(d, h - s);
    };
    // Both layers share the same increasing positions, including inside a tear.
    // The reserved ends leave room for the adjacent side and its clipped corner.
    function add(s, d, rim = range(.68, 1.06), shift = 0) {
      edge.push(xy(s, d));
      face.push(xy(s + shift, Math.min(depth, d + rim)));
    }
    add(corners[side][1], .24, .97, .54);
    const margin = limit + 1.5;
    let cursor = margin;
    add(cursor, range(.12, .45));

    function straight(end) {
      const gap = end - cursor;
      if (gap > 14 && marks.length < 4 && random() < .12 + .32 * wear) {
        const start = cursor + range(1, gap - 11);
        marks.push('M' + xy(start, 2.1) + 'L' + xy(start + range(3, 6), 2.65)
          + 'L' + xy(start + range(7, 10), range(2.45, depth - .25)));
      }
      for (let s = cursor + range(9, 24); s < end - 4; s += range(10, 28))
        add(s, range(.08, .55));
      add(end, range(.12, .42));
      cursor = end;
    }

    // Give each nick its own interval, with a strip of intact paper on either side.
    const room = length - 2 * margin;
    const count = Math.floor(room / range(55, 90) * (.5 + .85 * wear) + random());
    const span = room / Math.max(1, count);
    for (let i = 0; i < count; i++) {
      const kind = random();
      const width = Math.min(span - 5, kind < .4 ? range(3, 7)
        : kind < .7 ? range(10, 21) : range(7, 15));
      const start = margin + i * span + range(2, span - width - 2);
      straight(start);
      const deep = (depth - 1.3) * range(.58, .88 + .12 * wear);
      function nick(t, amount) {
        add(start + width * t, .2 + deep * amount, range(1.12, 1.53));
      }
      if (kind < .4) {
        nick(range(.21, .8), 1);
      } else if (kind < .7) {
        nick(range(.1, .28), .32);
        nick(range(.37, .6), .54);
        nick(range(.68, .93), range(.2, .48));
      } else {
        const teeth = 3 + Math.floor(random() * 3);
        const peak = 1 + Math.floor(random() * teeth);
        for (let j = 1; j <= teeth; j++)
          nick((j + range(-.33, .33)) / (teeth + 1), j === peak ? 1 : j % 2 ? range(.42, .8) : range(.12, .34));
      }
      cursor = start + width;
      add(cursor, range(.12, .46));
    }
    straight(length - margin);
    add(length - corners[(side + 1) % 4][0], .24, .97, -.54);
  }
  const close = points => 'M' + points.join('L') + 'Z';
  return { edge: close(edge), face: close(face), marks: marks.join('') };
}

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('companion-reduce-motion');
const SVG = 'http://www.w3.org/2000/svg';
function follow(nav) {
  if (!nav) return;
  const slip = document.createElement('span'); slip.className = 'paper-slip'; slip.dataset.fx = 'paper-strip'; slip.setAttribute('aria-hidden', 'true');
  let last = null, size = '', turn = 0;
  function lay() {
    const on = nav.querySelector('button[data-nav][aria-pressed=true],.ux-mobile-nav>button[aria-pressed=true],a[aria-current=page]');
    if (!on || !on.offsetWidth) { nav.classList.toggle('has-slip', false); slip.hidden = true; last = null; return; }
    if (!slip.isConnected) nav.firstElementChild.after(slip); // the logo stays first
    const w = on.offsetWidth, h = on.offsetHeight, moved = on !== last, from = slip.style.transform, old = last;
    if (moved || size !== w + ' ' + h) {
      if (moved) turn = (Math.random() < .5 ? -1 : 1) * (.5 + Math.random() * .8) * Math.min(1, 200 / w);
      const { edge, face, marks } = paperStrip(w, h), svg = document.createElementNS(SVG, 'svg');
      for (const [k, v] of Object.entries({ width: w, height: h, viewBox: `0 0 ${w} ${h}` })) svg.setAttribute(k, v);
      for (const [name, d] of [['near', edge], ['edge', edge], ['face', face], ['marks', marks]]) { const p = document.createElementNS(SVG, 'path'); p.setAttribute('class', name); p.setAttribute('d', d); svg.append(p); }
      slip.replaceChildren(svg); size = w + ' ' + h;
    }
    const x = on.offsetLeft, y = on.offsetTop, to = `translate(${x}px,${y}px) rotate(${turn}deg)`;
    slip.hidden = false; slip.style.transform = to; nav.classList.toggle('has-slip', true); last = on;
    if (!moved || !old || !from || still()) return;
    const dx = Math.sign(x - old.offsetLeft) * 7, dy = Math.sign(y - old.offsetTop) * 6, sideways = Math.abs(x - old.offsetLeft) > Math.abs(y - old.offsetTop);
    slip.animate([{ transform: from }, { transform: `translate(${x + (sideways ? dx : 0)}px,${y + (sideways ? 0 : dy)}px) rotate(${turn * 2}deg)`, offset: .7 }, { transform: to }], { duration: 260, easing: 'ease-out' });
    on.querySelector('.ux-nav-art')?.animate([{ transform: 'none' }, { transform: 'translateY(-6px)', offset: .4 }, { transform: 'none' }], { duration: 240, delay: 110, easing: 'ease-out' });
  }
  new MutationObserver(lay).observe(nav, { subtree: true, attributes: true, attributeFilter: ['aria-current', 'aria-pressed'] });
  // The logo and the icons arrive late and push the buttons down, so every part of the menu is watched, not only its frame.
  const sizes = new ResizeObserver(lay), watch = () => { for (const part of [nav, ...nav.children]) if (part !== slip) sizes.observe(part, { box: 'border-box' }); };
  new MutationObserver(() => { watch(); lay(); }).observe(nav, { childList: true });
  watch(); lay();
}
for (const nav of document.querySelectorAll('#nav,.ux-mobile-nav')) follow(nav);

// The other picked buttons (views, filters, hero tabs, Learn): the same paper, inside the button because these bars are drawn again
// all the time. It takes the colour the button had, so hero tabs stay in their hero's colour, and slides over from the one before.
const PICKED = ':is(.ux-segments,.tabbar,.hb-groups)>button[aria-pressed=true],.lab-need[aria-pressed=true],.hb-toc>button[aria-current=page]';
const places = new Map(); let tapped = 0, due = 0;
document.addEventListener('click', () => { tapped = performance.now(); }, true);
function shape(name, d) { const p = document.createElementNS(SVG, 'path'); p.setAttribute('class', name); p.setAttribute('d', d); return p; }
// What the button looks like without the strip, and not halfway a fade.
function colour(b) { b.classList.remove('on-paper'); b.style.transition = 'none'; const c = getComputedStyle(b).backgroundColor; b.style.transition = ''; return c; }
// Several bars can look alike in one filter window, so a bar is known by where it is and which one of its kind it is.
function nameOf(bar) {
  const kind = [...bar.classList].filter(c => !c.startsWith('is-')), alike = [...document.querySelectorAll('.' + kind.map(CSS.escape).join('.'))].filter(e => e.offsetWidth);
  return (bar.closest('dialog')?.id || '') + '.' + kind.join('.') + '#' + alike.indexOf(bar);
}
function papers() {
  due = 0;
  for (const b of document.querySelectorAll('.on-paper')) if (!b.matches(PICKED)) { b.classList.remove('on-paper'); b.querySelector(':scope>.paper-pick')?.remove(); }
  const bars = new Map();
  for (const b of document.querySelectorAll(PICKED)) if (b.offsetWidth) bars.set(b.parentNode, [...(bars.get(b.parentNode) || []), b]);
  const seen = new Set();
  for (const [bar, picked] of bars) {
    const key = nameOf(bar), before = places.get(key), box = bar.getBoundingClientRect(), now = [];
    for (const b of picked) {
      const w = b.offsetWidth, h = b.offsetHeight, r = b.getBoundingClientRect(), place = { x: r.left - box.left, y: r.top - box.top, w }; now.push(place);
      let slip = b.querySelector(':scope>.paper-pick'); const fresh = !slip;
      if (!fresh && slip.dataset.size === w + ' ' + h && b.classList.contains('on-paper')) continue;
      const paper = colour(b);
      if (/, 0\)$|transparent/.test(paper)) continue;
      if (fresh) { slip = document.createElement('span'); slip.className = 'paper-pick'; slip.dataset.fx = 'paper-strip'; slip.setAttribute('aria-hidden', 'true'); slip.style.rotate = (Math.random() < .5 ? -1 : 1) * (.4 + Math.random() * .7) * Math.min(1, 170 / w) + 'deg'; }
      const { edge, face, marks } = paperStrip(w, h), svg = document.createElementNS(SVG, 'svg');
      for (const [k, v] of Object.entries({ width: w, height: h, viewBox: `0 0 ${w} ${h}` })) svg.setAttribute(k, v);
      svg.append(shape('near', edge), shape('edge', edge), shape('face', face), shape('marks', marks));
      slip.replaceChildren(svg); slip.dataset.size = w + ' ' + h; slip.style.setProperty('--paper', paper); b.append(slip); b.classList.add('on-paper');
      if (!fresh || still() || performance.now() - tapped > 900) continue;
      const from = before?.length === 1 && picked.length === 1 ? before[0] : null, dx = from ? from.x - place.x : 0, dy = from ? from.y - place.y : 0;
      if (Math.abs(dx) + Math.abs(dy) > 3) slip.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: `translate(${-Math.sign(dx) * 7}px,${dx ? 0 : -Math.sign(dy) * 6}px)`, offset: .7 }, { transform: 'none' }], { duration: 260, easing: 'ease-out', id: 'small-move' });
      else if (!from) slip.animate([{ transform: 'scale(1.25)', opacity: 0 }, { transform: 'scale(.97)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 190, easing: 'ease-out', id: 'small-move' });
    }
    places.set(key, now); seen.add(key);
  }
  for (const key of places.keys()) if (!seen.has(key)) places.delete(key); // nothing picked there any more
}
const soon = () => { due ||= requestAnimationFrame(papers); };
new MutationObserver(list => { if (list.some(m => m.type === 'attributes' || [...m.addedNodes].some(n => n.nodeType === 1 && !n.matches('.paper-pick,.paper-slip,.paper-pick *,.paper-slip *')))) soon(); })
  .observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-current', 'hidden', 'open'] });
addEventListener('resize', soon); soon();
let light = document.body.classList.contains('light');
new MutationObserver(() => { // light or dark: the same paper in the other colour
  if (light === document.body.classList.contains('light')) return; light = !light;
  for (const p of document.querySelectorAll('.on-paper>.paper-pick')) { const b = p.parentNode; p.style.setProperty('--paper', colour(b)); b.classList.add('on-paper'); }
}).observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
