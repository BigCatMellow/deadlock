/* Deadlock Companion presentation. Leave the underlying controls and labels intact. */
(() => {
  'use strict';
  const art = window.CompanionPresentation;
  for (const [key, src] of Object.entries(art)) {
    document.documentElement.style.setProperty('--dc-media-' + key, 'url("' + src + '")');
  }
  // Paige already has a manifest-verified intro scene; reuse it, not a second copy.
  if (!art['bg-paige']) {
    const scene = typeof artCandidates === 'function' ? artCandidates('intro-scene:paige')[0] : null;
    document.documentElement.style.setProperty('--dc-media-bg-paige', 'url("' + (scene || '../docs/wiki/art/hero-intros/paige/intro-background.webp') + '")');
  }
  const draft = document.getElementById('draftHero');
  draft?.addEventListener('change', () => window.CompanionSounds.play('draft'));
  document.addEventListener('click', e => {
    if (e.target.closest?.('[data-nav]:not([aria-current="page"])')) window.CompanionSounds.play('navigation');
  }, true);
})();
