/* Game sounds: a few Deadlock clips on deliberate actions. On by default; the player can
   turn them off (Settings > Game sounds). Plays only local/embedded clips (window.CompanionSoundData); with
   no clips present it does nothing and the switch is hidden. Additive: no app state changes. */
(() => {
  'use strict';
  const KEY = 'companion-game-sounds';
  const VOLUME = { ui: 0.4, hero: 0.5 };
  // Some shop sounds ring on for ~5 s and a few hero lines run long: fade them out after this.
  const MAX_MS = { ui: 1800, hero: 8000 };
  const FADE_MS = 400;
  const fades = new Map(), caps = new Map();
  const data = () => window.CompanionSoundData || {};
  const available = () => Object.keys(data()).length > 0;
  const read = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };
  let on = read();
  const set = v => { on = !!v; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* storage off: session only */ } };
  const cache = new Map();
  let voice = null;
  function play(key, kind = 'ui') {
    const src = data()[key];
    if (!on || !src || document.hidden) return;
    let a = cache.get(key);
    if (!a) { a = new Audio(src); a.preload = 'auto'; cache.set(key, a); }
    if (kind === 'hero') { if (voice && voice !== a) { voice.pause(); } voice = a; }
    clearInterval(fades.get(a)); clearTimeout(caps.get(a));
    a.volume = VOLUME[kind]; a.currentTime = 0;
    a.play()?.catch(() => {});
    caps.set(a, setTimeout(() => fadeOut(a), MAX_MS[kind]));
  }
  function fadeOut(a) {
    if (a.paused) return;
    const step = a.volume / (FADE_MS / 40);
    fades.set(a, setInterval(() => {
      a.volume = Math.max(0, a.volume - step);
      if (a.volume <= 0.001) { clearInterval(fades.get(a)); a.pause(); }
    }, 40));
  }
  const heroLines = id => Object.keys(data()).filter(k => k.startsWith('hero.' + id + '.'));
  const itemColor = name => (typeof I !== 'undefined' && I.get(name)?.color) || '';

  // Marking an item owned: the shop's buy sound for its category.
  document.addEventListener('companion:owned', e => { if (e.detail?.owned) play('own.' + itemColor(e.detail.name)); });
  document.addEventListener('click', e => {
    const t = e.target instanceof Element ? e.target : null; if (!t) return;
    // Confirming Reset match.
    if (t.closest('.pol-confirm.danger .pol-c-ok')) return play('reset');
    // Starring a favourite (not un-starring).
    const star = t.closest('button[data-star]');
    if (star) { setTimeout(() => { if (star.getAttribute('aria-pressed') === 'true') play('star'); }); return; }
    // Selecting an item on the Items tab (not turning the selected card over again).
    const tile = t.closest('#itemGrid .ux-shop-tile');
    if (tile) { const was = tile.getAttribute('aria-pressed') === 'true'; setTimeout(() => { if (!was && tile.getAttribute('aria-pressed') === 'true') play('pick.' + itemColor(tile.dataset.itemTip)); }); }
  }, true); // capture: see the card's state before the click changes it
  // Opening a hero's page from elsewhere: one of their character-select lines.
  let lastHero = null;
  const heroOf = h => { const [page, id] = (h || '').replace(/^#/, '').split('/'); return page === 'hero' ? id : null; };
  window.addEventListener('hashchange', () => {
    const id = heroOf(location.hash);
    if (id && id !== lastHero) { const lines = heroLines(id); if (lines.length) play(lines[Math.floor(Math.random() * lines.length)], 'hero'); }
    if (!id && voice) { voice.pause(); }
    lastHero = id;
  });
  lastHero = heroOf(location.hash);
  document.addEventListener('visibilitychange', () => { if (document.hidden && voice) voice.pause(); });

  // Settings row hook (called by the settings dialog). Hidden when no clips are present.
  function settingsRow(row, button) {
    if (!available()) return;
    const s = button('', () => { set(!on); s.setAttribute('aria-checked', String(on)); if (on) play('star'); }, 'ux-switch');
    s.setAttribute('role', 'switch'); s.setAttribute('aria-label', 'Game sounds'); s.setAttribute('aria-checked', String(on));
    row('Game sounds', s);
  }
  window.CompanionSounds = { available, enabled: () => on, set, play, settingsRow, heroLines };
})();
