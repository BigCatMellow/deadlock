/* Deadlock Companion presentation. Leave the underlying controls and labels intact. */
(() => {
  'use strict';
  const art = window.CompanionPresentation;
  for (const [key, src] of Object.entries(art)) {
    document.documentElement.style.setProperty('--dc-media-' + key, 'url("' + src + '")');
  }
  const draft = document.getElementById('draftHero');
  draft?.addEventListener('change', () => window.CompanionSounds.play('draft'));
  document.addEventListener('click', e => {
    if (e.target.closest?.('[data-nav]:not([aria-current="page"])')) window.CompanionSounds.play('navigation');
  }, true);
})();
