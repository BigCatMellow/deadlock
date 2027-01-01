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
  // Structured notifications retain the legacy dcToast(text, icon) API.
  const icons={ok:'✓',warn:'!',err:'✕'},active=new Map();
  const el=(tag,cls,txt)=>{const n=document.createElement(tag);n.className=cls||'';n.dataset.fx='motion';if(txt!==undefined)n.textContent=txt;return n};
  function toast(value,legacyIcon){
    const o=typeof value==='string'?{title:value,icon:legacyIcon}:value||{},kind=Object.hasOwn(icons,o.kind)?o.kind:'ok';
    if(o.key)for(const [n,entry] of active)if(n.dataset.key===o.key)entry.remove();
    const t=el('div','fx-toast fx-'+kind+(o.stamp?' fx-stamped':'')+(o.variant==='telegram'?' fx-telegram':''));
    if(o.key)t.dataset.key=o.key;
    const icon=()=>{const i=el('span','fx-toast-icon',o.icon||icons[kind]);i.setAttribute('aria-hidden','true');return i};
    if(o.variant==='telegram'){
      t.append(el('span','fx-tg-head',o.head||'Telegram'),el('span','fx-tg-time',new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})),el('p','fx-tg-body',o.title||''));
    }else{
      if(o.img&&!document.documentElement.classList.contains('art-disabled')){const im=el('img','fx-toast-img');im.alt='';im.onerror=()=>im.replaceWith(icon());im.src=o.img;t.append(im)}else t.append(icon());
      const txt=el('span','fx-toast-text');txt.append(el('b','',o.title||''));if(o.sub)txt.append(el('small','',o.sub));t.append(txt);
      if(o.stamp){const g=el('span','fx-grain'),st=el('span','fx-stamp',o.stamp.text);g.setAttribute('aria-hidden','true');if(o.stamp.ink)st.style.setProperty('--ink',o.stamp.ink);g.append(st);t.append(g)}
    }
    let timer=null,removal=null,remaining=o.ms||(o.action?6000:4000),started=0,closed=false;
    const pause=()=>{if(timer===null)return;clearTimeout(timer);timer=null;remaining=Math.max(0,remaining-(Date.now()-started))};
    const remove=()=>{closed=true;pause();clearTimeout(removal);active.delete(t);t.remove()};
    const close=()=>{if(closed)return;closed=true;pause();t.classList.add('fx-out');removal=setTimeout(remove,still()?0:320)};
    const resume=()=>{if(closed||timer!==null||t.matches(':hover')||t.contains(document.activeElement))return;started=Date.now();timer=setTimeout(close,remaining)};
    const acts=el('span','fx-toast-acts');
    if(o.action){const b=el('button','fx-toast-act',o.action.label);b.type='button';b.onclick=()=>{if(closed)return;close();o.action.run?.()};acts.append(b)}
    const x=el('button','fx-toast-x','✕');x.type='button';x.setAttribute('aria-label','Dismiss notification');x.onclick=close;acts.append(x);t.append(acts);
    t.addEventListener('pointerenter',pause);t.addEventListener('pointerleave',resume);
    t.addEventListener('focusin',pause);t.addEventListener('focusout',e=>{if(!t.contains(e.relatedTarget))queueMicrotask(resume)});
    // Keep actionable feedback inside the active native modal, not behind its backdrop.
    const host=[...document.querySelectorAll('dialog[open]')].at(-1)||document.body;
    if(toasts.parentElement!==host)host.append(toasts);
    toasts.append(t);active.set(t,{remove});
    while(active.size>3)active.values().next().value.remove();
    resume();return close;
  }
  document.addEventListener('close',e=>{if(e.target===toasts.parentElement)([...document.querySelectorAll('dialog[open]')].at(-1)||document.body).append(toasts)},true);
  new MutationObserver(()=>{if(!toasts.isConnected)document.body.append(toasts)}).observe(document.body,{childList:true,subtree:true});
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
  let lastPage = null, lastHero = '';
  function onRoute() {
    const page = visiblePage();
    if (!page) return;
    // Another tab of the same hero is not a new page: the banner stays, so no fade of the whole page.
    const hero = page.id === 'profile' ? location.hash.split('/')[1] : '';
    if (page !== lastPage || hero !== lastHero) {
      lastHero = hero;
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

  // ---- clicks: favorite pop + burst + toast (runs after the app's own handler)
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.star !== undefined) {
      const on = b.getAttribute('aria-pressed') === 'true';
      const name = (b.getAttribute('aria-label') || '').replace(/^(Remove|Save)\s+/, '').replace(/\s+favorite$/, '');
      const art=b.closest('.tile,.profile-head,.hero-banner')?.querySelector('.hero-art img.ready');
      if(on)toast({key:'fav',title:name,sub:'Added to favorites',img:art?.currentSrc||''}); // the FAVORITE stamp lands on their picture (favorite-stamp.js)
      else toast({key:'fav',title:name,sub:'Removed from favorites',icon:'☆'});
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
    if (b && !window.CompanionFeedback) setTimeout(() => { const m = document.getElementById('saveMessage'); if (m && m.textContent.trim()) toast(m.textContent.trim(), '✓'); }, 60);
  });

  reduce.addEventListener && reduce.addEventListener('change', () => document.querySelectorAll('.fx-tilt').forEach(t => t.classList.toggle('fx-tilt', !still() && fine.matches)));

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onRoute); else onRoute();
})();
