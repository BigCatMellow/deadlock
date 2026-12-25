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
  const fades = new WeakMap(), caps = new Map();
  const data = () => window.CompanionSoundData || {};
  const available = () => Object.keys(data()).length > 0 || Object.keys(voices()).length > 0;
  const read = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };
  let on = read();
  const set = v => { on = !!v;
    if (!on) { for (const a of cache.values()) a.pause(); stopVoices(); stopTitle(); }
    ambient();
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* storage off: session only */ } };
  const cache = new Map();
  let voice = null;
  const prefs = { music: true, ambience: false, ui: .4, hero: .5 };
  const save = () => {
    try { localStorage.setItem('companion-mix', JSON.stringify(prefs)); } catch {}
  };
  try {
    const stored = JSON.parse(localStorage.getItem('companion-mix') || '{}');
    for (const key of Object.keys(prefs)) {
      const value = stored[key];
      if (typeof value === typeof prefs[key] &&
          (typeof value === 'boolean' || (value >= 0 && value <= 1))) prefs[key] = value;
    }
  } catch {}
  let title, room, intro = false, timer;
  // An audible first play can require a trusted gesture, particularly in Firefox.
  let homeMusic, blocked = false;
  function syncHome() {
    if (!homeMusic) return;
    homeMusic.hidden = intro || !on || !data().ambience;
    const playing = prefs.ambience && !blocked;
    homeMusic.textContent = playing ? 'Pause music' : 'Play music';
    homeMusic.title = 'Home ambience';
  }
  function setAmbience(value) {
    prefs.ambience = value;
    blocked = false;
    save();
    ambient();
    syncHome();
  }
  function mountMusic() {
    const banner = document.querySelector('#home .hero-banner');
    // No Play music button on Home (owner decision 2026-12-14); ambience stays in Settings.
    if (true || !banner || homeMusic || !data().ambience) return;
    homeMusic = document.createElement('button');
    homeMusic.type = 'button';
    homeMusic.className = 'dc-home-music';
    homeMusic.dataset.fx = 'home-music';
    homeMusic.onclick = () => setAmbience(blocked || !prefs.ambience);
    banner.append(homeMusic);
    syncHome();
  }
  document.addEventListener('DOMContentLoaded', mountMusic, { once:true });
  function stopTitle() {
    clearTimeout(timer);
    if (title) { clearInterval(fades.get(title)); title.pause(); title = null; }
  }
  // Two reusable players. Crossfade the final four seconds into the next pass.
  const HOME_VOLUME = .085, OVERLAP = 4;
  let standby, mixTimer, mixing = false;
  function pauseRoom() {
    clearInterval(mixTimer);
    mixTimer = undefined;
    room?.pause();
    standby?.pause();
  }
  function playRoom(player) {
    player.play()?.then(() => {
      if (player === room && !player.paused) { blocked = false; syncHome(); }
    }).catch(error => {
      if (error.name === 'AbortError' || player !== room || mixTimer === undefined) return;
      pauseRoom();
      blocked = true;
      syncHome();
    });
  }
  function mixRoom() {
    const remaining = room.duration - room.currentTime;
    if (!Number.isFinite(remaining) || remaining > OVERLAP) return;
    if (!mixing) {
      standby ||= new Audio(data().ambience);
      standby.volume = 0;
      standby.currentTime = 0;
      mixing = true;
      playRoom(standby);
    }
    const phase = Math.min(1, Math.max(0, 1 - remaining / OVERLAP)) * Math.PI / 2;
    room.volume = HOME_VOLUME * Math.cos(phase);
    standby.volume = HOME_VOLUME * Math.sin(phase);
    if (room.ended || remaining <= .025) {
      room.pause();
      [room, standby] = [standby, room];
      room.volume = HOME_VOLUME;
      mixing = false;
      if (room.paused) playRoom(room);
    }
  }
  function ambient() {
    syncHome();
    if (!on || !prefs.ambience || intro || document.hidden || !data().ambience ||
        !['', '#', '#home'].includes(location.hash)) { pauseRoom(); return; }
    room ||= new Audio(data().ambience);
    if (!mixing) room.volume = HOME_VOLUME;
    if (room.paused) playRoom(room);
    if (mixing && standby.paused) playRoom(standby);
    mixTimer ??= setInterval(mixRoom, 50);
  }
  window.addEventListener('companion-splash', ({detail}) => {
    if (detail.phase === 'begin') {
      intro = true;
      stopTitle();
      ambient();
      stopVoices();
      if (on && prefs.music && data().title && !document.hidden) {
        const track = title = new Audio(data().title);
        track.volume = .24;
        track.play()?.catch(() => {});
        timer = setTimeout(() => { if (track === title) fadeOut(track); }, detail.still ? 1900 : 4550);
      }
    } else if (detail.phase === 'end' || detail.phase === 'skip') {
      intro = false;
      stopTitle();
      if (detail.reason !== 'superseded') ambient();
    } else if (detail.phase === 'leaving') stopTitle();
  });
  window.addEventListener('hashchange', ambient);
  window.addEventListener('pagehide', () => { stopTitle(); pauseRoom(); stopVoices(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { stopTitle(); stopVoices(); for (const a of cache.values()) a.pause(); }
    ambient();
  });
  document.addEventListener('click', ambient);

  function play(key, kind = 'ui') {
    const src = data()[key];
    if (!on || !src || document.hidden) return;
    let a = cache.get(key);
    if (!a) { a = new Audio(src); a.preload = 'auto'; cache.set(key, a); }
    if (kind === 'hero') { if (voice && voice !== a) { voice.pause(); } voice = a; }
    clearInterval(fades.get(a)); fades.delete(a); clearTimeout(caps.get(a));
    a.volume = prefs[kind] ?? VOLUME[kind]; a.currentTime = 0;
    a.play()?.catch(() => {});
    caps.set(a, setTimeout(() => fadeOut(a), MAX_MS[kind]));
  }
  function fadeOut(a) {
    if (a.paused) return;
    let remaining = FADE_MS / 40;
    const step = a.volume / remaining;
    fades.set(a, setInterval(() => {
      a.volume = Math.max(0, a.volume - step);
      if (--remaining <= 0 || a.volume <= 0.001) { clearInterval(fades.get(a)); fades.delete(a); a.pause(); }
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
    const tile = t.closest('#itemGrid .ux-shop-tile, .bp-shop .ux-shop-tile');
    if (tile) { const was = tile.getAttribute('aria-pressed') === 'true'; setTimeout(() => { if (!was && tile.getAttribute('aria-pressed') === 'true') play('pick.' + itemColor(tile.dataset.itemTip)); }); }
  }, true); // capture: see the card's state before the click changes it
  // Voice banks are loaded on demand. Keep only the latest request and a few decoded banks.
  const voices = () => window.CompanionHeroVoiceData || {};
  const buffers = new Map(), sources = new Set(), lastCue = new Map();
  let voiceContext, voiceGain, voicePage, voiceRequest = 0;
  const canSpeak = () => on && prefs.hero > 0 && !intro && !document.hidden;
  function stopVoices() {
    voiceRequest++;
    voice?.pause();
    for (const source of sources) source.stop();
    sources.clear();
  }
  function decodeVoice(url) {
    if (buffers.has(url)) {
      const pending = buffers.get(url);
      buffers.delete(url);
      buffers.set(url, pending);
      return pending;
    }
    const pending = fetch(url).then(response => {
      if (!response.ok) throw new Error('Voice recording unavailable');
      return response.arrayBuffer();
    }).then(bytes => voiceContext.decodeAudioData(bytes));
    buffers.set(url, pending);
    if (buffers.size > 3) buffers.delete(buffers.keys().next().value);
    pending.catch(() => { if (buffers.get(url) === pending) buffers.delete(url); });
    return pending;
  }
  function speak(clips, fallback) {
    stopVoices();
    if (!canSpeak()) return;
    const request = voiceRequest;
    voicePage = location.hash.split('/')[0];
    const useFallback = () => {
      if (fallback && request === voiceRequest && canSpeak()) play(fallback, 'hero');
    };
    if (!clips.length || !window.AudioContext) return useFallback();
    try {
      if (!voiceContext) {
        voiceContext = new AudioContext({sampleRate:22050});
        voiceGain = voiceContext.createGain();
        voiceGain.connect(voiceContext.destination);
      }
      voiceGain.gain.value = prefs.hero;
      Promise.all([
        voiceContext.resume(),
        ...clips.map(([url]) => decodeVoice(url))
      ]).then(([, ...decoded]) => {
        if (request !== voiceRequest || !canSpeak()) return;
        let time = voiceContext.currentTime + .015;
        for (const [i, [, [offset, duration]]] of clips.entries()) {
          const source = voiceContext.createBufferSource();
          source.buffer = decoded[i];
          source.connect(voiceGain);
          sources.add(source);
          source.onended = () => { sources.delete(source); source.disconnect(); };
          source.start(time, offset, duration);
          time += duration + .15;
        }
      }).catch(useFallback);
    } catch { useFallback(); }
  }
  function pickCue(key, lines) {
    const candidates = lines.length > 1 ? lines.filter((_, i) => i !== lastCue.get(key)) : lines;
    const cue = candidates[Math.floor(Math.random() * candidates.length)];
    if (cue !== undefined) lastCue.set(key, lines.indexOf(cue));
    return cue;
  }
  function heroPick(id, mode = 'select') {
    if (!id || !canSpeak()) return;
    const bank = voices()[id];
    const cue = pickCue(mode + '.' + id, bank?.[mode] || []);
    const fallback = mode === 'select' ? pickCue('legacy.' + id, heroLines(id)) : undefined;
    speak(cue ? [[bank.audio, cue]] : [], fallback);
  }
  function compareVoice(first, second, selection) {
    const a = voices()[first], b = voices()[second];
    const left = first !== second && a?.openers[second];
    const right = first !== second && b?.openers[first];
    const clips = [];
    if (left) clips.push([a.audio, left]);
    if (right) clips.push([b.audio, right]);
    if (clips.length) speak(clips);
    else if (selection) heroPick(selection);
  }

  // Opening a hero plays their select line. Moving between that hero's tabs stays quiet.
  const heroOf = h => { const [page, id] = h.replace(/^#/, '').split('/'); return page === 'hero' ? id : null; };
  let lastHero = heroOf(location.hash);
  window.addEventListener('hashchange', () => {
    const id = heroOf(location.hash);
    if (id && id !== lastHero) heroPick(id);
    if (!id && voicePage !== location.hash.split('/')[0]) stopVoices();
    lastHero = id;
  });

  // Settings row hook (called by the settings dialog). Hidden when no clips are present.
  function settingsRow(row, button) {
    if (!available()) return;
    const s = button('', () => { set(!on); s.setAttribute('aria-checked', String(on)); if (on) play('star'); }, 'ux-switch');
    s.setAttribute('role', 'switch'); s.setAttribute('aria-label', 'Game sounds'); s.setAttribute('aria-checked', String(on));
    row('Game sounds', s);
    for (const [key,label] of [['music','Startup music'],['ambience','Home ambience']]) {
      const toggle = button('', () => {
        if (key === 'ambience') {
          setAmbience(!prefs.ambience);
          toggle.setAttribute('aria-checked', String(prefs.ambience));
          return;
        }
        prefs[key] = !prefs[key];
        toggle.setAttribute('aria-checked', String(prefs[key]));
        save();
        if (!prefs.music) stopTitle();
        ambient();
      }, 'ux-switch');
      toggle.setAttribute('role','switch');
      toggle.setAttribute('aria-label',label);
      toggle.setAttribute('aria-checked', String(prefs[key]));
      row(label, toggle);
    }
    for (const [key,label] of [['ui','Interface volume'],['hero','Voice volume']]) {
      const control = document.createElement('input');
      control.type = 'range'; control.min = 0; control.max = 100;
      control.value = Math.round(prefs[key]*100);
      control.setAttribute('aria-label',label);
      control.oninput = () => {
        prefs[key] = Number(control.value)/100;
        if (key === 'hero' && voiceGain) voiceGain.gain.value = prefs.hero;
        if (key === 'hero' && prefs.hero === 0) stopVoices();
        for (const [id,a] of cache) {
          if (!a.paused && !fades.has(a) && id.startsWith('hero.') === (key === 'hero')) a.volume = prefs[key];
        }
        save();
      };
      row(label,control);
    }
  }
  window.CompanionSounds = { available, enabled: () => on, set, play, settingsRow, heroLines, heroPick, compareVoice };
})();
