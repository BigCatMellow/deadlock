/* Favorite stamp: starring a hero slams a worn "FAVORITE" ink stamp onto their picture
   (hero cards, Home's "Your heroes" and the hero page), in the same ink-stamp style as
   OWNED on Builds. It holds for a moment, then fades away; the star keeps the state.
   Additive only: a temporary decorative node (aria-hidden, data-fx). Reduced motion
   (system or the app's setting): the stamp fades in and out without the slam. */
(() => {
  'use strict';
  const TIMING = { hold: 1500, fade: 450 };
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('companion-reduce-motion');
  const live = new Map(); // picture -> stamp

  function target(button) {
    const host = button.closest('.ux-hero,.tile,.profile-head,.hero-banner');
    return host?.querySelector('.ux-card-stage') || host?.querySelector('.hero-art') || null;
  }
  function clear(pic) { const s = live.get(pic); if (s) { clearTimeout(s._t); s.remove(); live.delete(pic); } }
  function stamp(pic) {
    clear(pic);
    const s = document.createElement('span');
    s.className = 'fav-stamp' + (still() ? ' is-still' : '');
    s.dataset.fx = 'favorite-stamp';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = 'Favorite';
    const w = pic.getBoundingClientRect().width || 180;
    s.style.setProperty('--fav-size', Math.round(Math.min(34, Math.max(15, w * .115))) + 'px');
    if (getComputedStyle(pic).position === 'static') pic.classList.add('fav-stamp-host');
    pic.append(s);
    live.set(pic, s);
    if (!still()) { pic.classList.remove('fav-jolt'); void pic.offsetWidth; pic.classList.add('fav-jolt'); }
    s._t = setTimeout(() => { s.classList.add('is-leaving'); s._t = setTimeout(() => clear(pic), TIMING.fade); }, TIMING.hold);
    document.dispatchEvent(new CustomEvent('companion-favorite-stamp', { detail: { hero: s.closest('[data-hero]')?.dataset.hero || '' } }));
  }

  // After the app's own handler has flipped the star.
  document.addEventListener('click', e => {
    const b = e.target.closest?.('button[data-star]');
    if (!b) return;
    setTimeout(() => {
      const pic = b.isConnected ? target(b) : null;
      if (!pic) return;
      if (b.getAttribute('aria-pressed') === 'true') stamp(pic); else clear(pic);
    });
  });
  window.CompanionFavoriteStamp = { TIMING };
})();
