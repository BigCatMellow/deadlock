/* Compare: a little motion when the comparison appears. The two heroes cross the page into
   their places (the left one comes in from the right and the right one from the left), the
   gun stamps land, numbers count up and the bars fill in from the middle.
   Additive only: it animates what ux.compare renders and never changes the table or state.
   Reduced motion (system or the app's setting): nothing moves; the table is shown as is. */
(() => {
  'use strict';
  const TIMING = { cross: 760, crossDelay: 100, rowStep: 35, rowFrom: 240, stamp: 430, fill: 520, fillFor: 700, count: 700 };
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('companion-reduce-motion');
  const result = () => document.getElementById('compareResult');
  const page = () => document.getElementById('compare');
  const out = 'cubic-bezier(.2,.8,.25,1)';
  let last = null, entering = false, queued = false;
  const names = r => [...(r?.querySelectorAll('.ux-compare-table tr:first-child h3') || [])].map(h => h.textContent);

  function run(node, frames, opts) { if (!node?.animate) return null; return node.animate(frames, { fill: 'backwards', easing: out, ...opts }); }

  // The heroes cross: each slides in from the other hero's place.
  function cross(cells, which) {
    const [a, b] = cells;
    const ra = a.querySelector('.hero-art')?.getBoundingClientRect(), rb = b.querySelector('.hero-art')?.getBoundingClientRect();
    if (!ra || !rb) return;
    const dx = (rb.left + rb.width / 2) - (ra.left + ra.width / 2);
    // The left hero passes in front (a touch larger), the right one behind (a touch smaller).
    const side = [{ cell: a, from: dx, lift: -10, scale: 1.05, z: 2 }, { cell: b, from: -dx, lift: 10, scale: .95, z: 1 }];
    side.forEach((s, i) => {
      if (!which[i]) return;
      s.cell.style.position = 'relative'; s.cell.style.zIndex = String(s.z);
      for (const n of s.cell.children) {
        run(n, [
          { opacity: 0, transform: `translate3d(${s.from}px,0,0) scale(${s.scale})` },
          { opacity: 1, offset: .25 },
          { transform: `translate3d(${s.from * .45}px,${s.lift}px,0) scale(${s.scale})`, offset: .5 },
          { opacity: 1, transform: 'translate3d(0,0,0) scale(1)' }], { duration: TIMING.cross, delay: TIMING.crossDelay, easing: 'cubic-bezier(.45,.05,.25,1)' });
      }
    });
  }

  function details(table) {
    const rows = [...table.querySelectorAll('tr')].slice(1);
    rows.forEach((tr, i) => run(tr, [{ opacity: 0, transform: 'translate3d(0,6px,0)' }, { opacity: 1, transform: 'none' }],
      { duration: 320, delay: TIMING.rowFrom + Math.min(i, 12) * TIMING.rowStep }));
    // Gun stamps land like a rubber stamp.
    table.querySelectorAll('.zip-compare-stamp').forEach((s, i) => run(s, [
      { opacity: 0, scale: '1.7', rotate: (i % 2 ? 7 : -7) + 'deg' }, { opacity: 1, scale: '.94', rotate: '0deg', offset: .7 }, { opacity: 1, scale: '1', rotate: '0deg' }],
    { duration: 300, delay: TIMING.stamp + i * 70, easing: 'cubic-bezier(.3,0,.5,1)' }));
    // Number bars grow out from the middle; their numbers count up alongside.
    for (const bar of table.querySelectorAll('.ux-cmp-bar i')) {
      run(bar, [{ width: '0%' }, { width: bar.style.width }], { duration: TIMING.fillFor, delay: TIMING.fill });
      const cell = bar.closest('td'), text = [...cell.childNodes].find(n => n.nodeType === 3 && /\d/.test(n.textContent));
      if (text) count(text, cell);
    }
    // Build mix bars wipe in from the middle line.
    table.querySelectorAll('td .bar').forEach(b => {
      const left = !!b.closest('td:first-child');
      run(b, [{ clipPath: left ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: TIMING.fillFor, delay: TIMING.fill + 80 });
    });
  }
  function count(node, cell) {
    const target = Number(node.textContent.trim());
    if (!Number.isFinite(target) || target <= 0) return;
    const final = node.textContent, start = performance.now() + TIMING.fill;
    cell.classList.add('ux-cmp-counting');
    node.textContent = '0';
    const tick = now => {
      if (!node.isConnected) return;
      const k = Math.min(1, Math.max(0, (now - start) / TIMING.count)), e = 1 - Math.pow(1 - k, 3);
      node.textContent = k >= 1 ? final : String(Math.round(target * e));
      if (k < 1) requestAnimationFrame(tick); else cell.classList.remove('ux-cmp-counting');
    };
    requestAnimationFrame(tick);
  }

  function play() {
    queued = false;
    const r = result(), table = r?.querySelector('.ux-compare-table'), now = names(r);
    const prev = last; last = now;
    const enter = entering; entering = false;
    if (!table || page()?.hidden || now.length !== 2 || reduce()) return;
    if (window.CompanionSplash?.active) { addEventListener('companion-splash', e => { if (e.detail.phase === 'end') { entering = true; last = prev; schedule(); } }, { once: true }); return; }
    const swapped = prev && prev[0] === now[1] && prev[1] === now[0] && now[0] !== now[1];
    const changed = prev ? [prev[0] !== now[0], prev[1] !== now[1]] : [true, true];
    let which;
    if (enter || swapped || !prev) which = [true, true];
    else if (changed[0] || changed[1]) which = changed;
    else return; // same heroes re-rendered: leave it still
    const cells = [...table.querySelectorAll('tr:first-child td')];
    if (cells.length === 2) cross(cells, which);
    details(table);
    document.dispatchEvent(new CustomEvent('companion-compare-motion', { detail: { heroes: now, which, swapped: !!swapped, entered: enter } }));
  }
  function schedule() { if (queued) return; queued = true; requestAnimationFrame(() => requestAnimationFrame(play)); }

  const watch = () => {
    const r = result();
    if (!r) return setTimeout(watch, 200);
    new MutationObserver(schedule).observe(r, { childList: true });
    addEventListener('hashchange', () => { if (location.hash.replace(/^#/, '').split('/')[0] === 'compare') { entering = true; schedule(); } });
    if (location.hash.replace(/^#/, '').split('/')[0] === 'compare') { entering = true; schedule(); }
  };
  watch();
  window.CompanionCompareMotion = { TIMING };
})();
