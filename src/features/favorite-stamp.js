/* Favorite stamp: starring a hero brings a worn "FAVORITE" ink stamp down onto their
   picture (hero cards, Home's "Your heroes" and the hero page), in the same ink-stamp style
   as OWNED on Builds. It first fills the screen, then comes down and lands on the portrait,
   holds for a moment and fades away; the star keeps the state.
   Additive only: a temporary decorative node (aria-hidden, data-fx). Reduced motion
   (system or the app's setting): the stamp fades in and out without the slam. */
(() => {
  'use strict';
  const TIMING = { fly: 760, hold: 1500, fade: 450 };
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('companion-reduce-motion');
  const live = new Map(); // picture -> stamp

  function target(button) {
    const host = button.closest('.ux-hero,.tile,.profile-head,.hero-banner');
    return host?.querySelector('.ux-card-stage') || host?.querySelector('.hero-art') || null;
  }
  function clear(pic) { const s = live.get(pic); if (s) { clearTimeout(s._t); s._flight?.remove(); s.remove(); live.delete(pic); } }
  // The flight: a copy of the stamp, fixed over the whole page, starts as big as the screen
  // and comes down onto the stamp's place on the portrait. The real stamp shows on landing.
  function fly(s, done) {
    const r = s.getBoundingClientRect(), w = s.offsetWidth, h = s.offsetHeight;
    if (!w || !h) return done();
    const f = s.cloneNode(true);
    f.classList.remove('is-waiting'); f.classList.add('is-flying');
    f.style.setProperty('--fav-size', s.style.getPropertyValue('--fav-size'));
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    Object.assign(f.style, { left: cx + 'px', top: cy + 'px' });
    document.body.append(f);
    s._flight = f;
    const big = Math.max(2, innerWidth * .92 / w), dx = innerWidth / 2 - cx, dy = innerHeight / 2 - cy;
    const at = (x, y, k, deg) => `translate(-50%,-50%) translate(${x}px,${y}px) rotate(${deg}deg) scale(${k})`;
    const a = f.animate([
      { offset: 0, opacity: 0, transform: at(dx, dy, big * 1.12, -4) },
      { offset: .18, opacity: 1, transform: at(dx, dy, big, -6), easing: 'cubic-bezier(.3,0,.6,.4)' },
      { offset: .34, opacity: 1, transform: at(dx, dy, big * .94, -7), easing: 'cubic-bezier(.6,0,.9,.5)' },
      { offset: 1, opacity: 1, transform: at(0, 0, 1, -12) }], { duration: TIMING.fly, fill: 'forwards' });
    const land = () => { if (s._flight === f) { f.remove(); s._flight = null; } done(); };
    a.finished.then(land, land);
  }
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
    const settle = () => {
      if (live.get(pic) !== s) return;
      s.classList.remove('is-waiting');
      if (!still()) { pic.classList.remove('fav-jolt'); void pic.offsetWidth; pic.classList.add('fav-jolt'); }
      s._t = setTimeout(() => { s.classList.add('is-leaving'); s._t = setTimeout(() => clear(pic), TIMING.fade); }, TIMING.hold);
    };
    if (still() || !s.animate) settle();
    else { s.classList.add('is-waiting'); fly(s, settle); }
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
