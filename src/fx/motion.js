/* Motion layer (duma). Additive: reads the DOM the app renders, never its state.
   Injected nodes carry data-fx so the offline-copy export can strip them. */
(() => {
  'use strict';
  if (window.__dcMotion) return; window.__dcMotion = true;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const still = () => reduce.matches || document.documentElement.classList.contains('companion-reduce-motion');
  const main = document.getElementById('workspace') || document.body;

  // ---- shared nodes
  const mk = (tag, cls) => { const el = document.createElement(tag); el.className = cls; el.setAttribute('data-fx', ''); el.setAttribute('aria-hidden', 'true'); return el; };
  const progress = mk('div', 'fx-progress');
  const toasts = mk('div', 'fx-toasts'); toasts.removeAttribute('aria-hidden'); toasts.setAttribute('role', 'status'); toasts.setAttribute('aria-live', 'polite');
  document.body.append(progress, toasts);

  // ---- toasts
  function toast(text, icon = '★') {
    const t = document.createElement('div'); t.className = 'fx-toast';
    const i = document.createElement('span'); i.className = 'fx-toast-icon'; i.setAttribute('aria-hidden', 'true'); i.textContent = icon;
    const s = document.createElement('span'); s.textContent = text;
    t.append(i, s); toasts.append(t);
    while (toasts.children.length > 3) toasts.firstChild.remove();
    setTimeout(() => { t.classList.add('fx-out'); setTimeout(() => t.remove(), still() ? 0 : 320); }, 2400);
  }
  window.dcToast = toast;

  // ---- entrance: stagger cards inside the visible page
  const CARDS = '.tile,.panel,.hero,.chapter,.profile-head,.table-wrap';
  const visiblePage = () => main.querySelector('.page:not([hidden])');
  function stagger(root) {
    if (!root) return;
    let i = 0;
    root.querySelectorAll(CARDS).forEach(el => {
      if (el.dataset.fxSeen) return;
      el.dataset.fxSeen = '1';
      if (still()) return;
      el.style.setProperty('--fx-i', i++);
      el.classList.remove('fx-in'); void el.offsetWidth; el.classList.add('fx-in');
      el.addEventListener('animationend', () => el.classList.remove('fx-in'), { once: true });
    });
    root.querySelectorAll('.bar').forEach(b => {
      if (b.dataset.fxSeen) return; b.dataset.fxSeen = '1';
      if (!still()) b.classList.add('fx-bar');
    });
    if (fine.matches && !still()) root.querySelectorAll('.tile').forEach(t => t.classList.add('fx-tilt'));
    countUp(root);
  }

  // ---- count-up for home stats
  function countUp(root) {
    root.querySelectorAll('#stats b').forEach(b => {
      const target = parseInt(b.textContent, 10);
      if (!Number.isFinite(target) || b.dataset.fxCount === String(target)) return;
      b.dataset.fxCount = String(target);
      if (still()) return;
      const t0 = performance.now(), dur = 900;
      const step = now => {
        const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        b.textContent = String(Math.round(target * e));
        if (p < 1) requestAnimationFrame(step); else b.textContent = String(target);
      };
      requestAnimationFrame(step);
      // rAF can stall (background tab, headless); never leave a wrong number on screen.
      setTimeout(() => { if (b.isConnected) b.textContent = String(target); }, dur + 150);
    });
  }

  // ---- route change: page fade, progress bar, re-stagger
  let lastPage = null;
  function onRoute() {
    const page = visiblePage();
    if (!page) return;
    if (page !== lastPage || page.id === 'profile') {
      lastPage = page;
      if (!still()) {
        page.classList.remove('fx-page-in'); void page.offsetWidth; page.classList.add('fx-page-in');
        progress.classList.remove('fx-run'); void progress.offsetWidth; progress.classList.add('fx-run');
      }
    }
    stagger(page);
  }
  window.addEventListener('hashchange', () => requestAnimationFrame(onRoute));

  // App re-renders grids in place (filters, tabs). Watch main for new children, batched per frame.
  let queued = false;
  new MutationObserver(recs => {
    if (queued || !recs.some(r => [...r.addedNodes].some(n => n.nodeType === 1))) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; stagger(visiblePage()); });
  }).observe(main, { childList: true, subtree: true });

  // ---- pointer glow + tilt
  let tiltEl = null, raf = 0, px = 0, py = 0;
  main.addEventListener('pointermove', e => {
    const t = e.target.closest && e.target.closest('.tile');
    if (!t) return;
    tiltEl = t; px = e.clientX; py = e.clientY;
    if (!raf) raf = requestAnimationFrame(() => {
      raf = 0; if (!tiltEl) return;
      const r = tiltEl.getBoundingClientRect();
      const x = (px - r.left) / r.width, y = (py - r.top) / r.height;
      tiltEl.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      tiltEl.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      if (!still() && fine.matches) {
        tiltEl.style.setProperty('--rx', ((0.5 - y) * 5).toFixed(2) + 'deg');
        tiltEl.style.setProperty('--ry', ((x - 0.5) * 6).toFixed(2) + 'deg');
      }
    });
  }, { passive: true });
  main.addEventListener('pointerout', e => {
    const t = e.target.closest && e.target.closest('.tile');
    if (t && !t.contains(e.relatedTarget)) { t.style.removeProperty('--rx'); t.style.removeProperty('--ry'); if (tiltEl === t) tiltEl = null; }
  });

  // ---- clicks: ripple, favorite pop + burst + toast (runs after the app's own handler)
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('button');
    if (!b || b.disabled) return;
    if (!still() && getComputedStyle(b).position === 'static' && !b.classList.contains('star')) {
      const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2;
      const rp = mk('span', 'fx-ripple');
      rp.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
      b.style.position = 'relative'; b.style.overflow = 'hidden';
      b.append(rp);
      rp.addEventListener('animationend', () => { rp.remove(); b.style.removeProperty('position'); b.style.removeProperty('overflow'); }, { once: true });
    }
    if (b.dataset.star !== undefined) {
      const on = b.getAttribute('aria-pressed') === 'true';
      const name = (b.getAttribute('aria-label') || '').replace(/^(Remove|Save)\s+/, '').replace(/\s+favorite$/, '');
      toast(on ? `${name} saved to your heroes` : `${name} removed from your heroes`, on ? '★' : '☆');
      if (!still()) {
        b.classList.remove('fx-pop'); void b.offsetWidth; b.classList.add('fx-pop');
        if (on) burst(e.clientX || b.getBoundingClientRect().left + 20, e.clientY || b.getBoundingClientRect().top + 20);
      }
    }
  });

  function burst(x, y) {
    const box = mk('div', 'fx-burst'); box.style.left = x + 'px'; box.style.top = y + 'px';
    const n = 12;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'), a = (i / n) * Math.PI * 2, d = 30 + Math.random() * 26;
      p.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px');
      p.style.setProperty('--dy', (Math.sin(a) * d).toFixed(1) + 'px');
      if (i % 3 === 1) p.style.background = 'var(--accent)';
      box.append(p);
    }
    document.body.append(box);
    setTimeout(() => box.remove(), 800);
  }

  // ---- header depth on scroll
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => { ticking = false; document.body.classList.toggle('fx-scrolled', scrollY > 8); });
  }, { passive: true });

  // ---- other feedback
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#saveTrial');
    if (b) setTimeout(() => { const m = document.getElementById('saveMessage'); if (m && m.textContent.trim()) toast(m.textContent.trim(), '✓'); }, 60);
  });

  reduce.addEventListener && reduce.addEventListener('change', () => document.querySelectorAll('.fx-tilt').forEach(t => t.classList.toggle('fx-tilt', !still() && fine.matches)));

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onRoute); else onRoute();
})();
