// Deadlock Aim Coach app: hero + gun, views, analytics, skill arcs (Rung method), live sens tune, storage/sync, sens finder, AI coach.
'use strict';
{
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const avg = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
  const sd = a => { const m = avg(a); return a.length > 1 ? Math.sqrt(avg(a.map(x => (x - m) ** 2))) : null; };
  const med = a => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  const num = (v, d = 0) => (v == null || !isFinite(v) ? '–' : (+v).toFixed(d));
  const lg = (v, mid, sc) => 100 / (1 + Math.exp(-(v - mid) / sc));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const day = ts => new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
  const SC = E.SC, sname = id => (SC[id] ? SC[id].name : 'Unknown');
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  let HEROES = [];
  const heroOf = id => HEROES.find(h => h.id === id) || HEROES.find(h => h.id === 'inferno') || HEROES[0] || null;

  const GAMES = [
    { id: 'dl', n: 'Deadlock', yaw: 0.044, fov: 90, src: 1 },
    { id: 'val', n: 'Valorant', yaw: 0.07, fov: 103 }, { id: 'cs2', n: 'CS2', yaw: 0.022, fov: 106 },
    { id: 'apex', n: 'Apex Legends', yaw: 0.022, fov: 104 }, { id: 'ow2', n: 'Overwatch 2', yaw: 0.0066, fov: 103 },
    { id: 'cod', n: 'CoD (MW / Warzone)', yaw: 0.0066, fov: 100 }, { id: 'tf2', n: 'Titanfall 2', yaw: 0.022, fov: 100 },
    { id: 'ql', n: 'Quake Live', yaw: 0.022, fov: 110 }, { id: 'custom', n: 'Custom yaw', yaw: null, fov: 100 }
  ];
  let cfg = { dpi: 800, game: 'dl', sens: 0.8, fov: 90, hero: 'inferno', tuneTrain: false, tune: null, custom: 0.022, xhair: 'cross', xc: '#8fd694', tc: '#f0a35c', snd: true, adaptive: true, diff: {}, ts: 0,
    hudLite: false, selfChk: false, arcs: {}, focus: null, calib: [] };
  const gameOf = id => GAMES.find(g => g.id === id) || GAMES[0];
  const yawOf = id => { const g = gameOf(id); return g.yaw == null ? (+cfg.custom || 0.022) : g.yaw; };
  const fmtS = s => (s < 1 ? s.toFixed(3) : s < 10 ? s.toFixed(2) : s.toFixed(1));
  const cm360 = (s, yaw, dpi) => 360 / (s * yaw) / dpi * 2.54;
  const curCm = () => cm360(cfg.sens, yawOf(cfg.game), cfg.dpi);

  /* =================== storage & sync =================== */
  const Store = {
    sessions: [], sens: [], coach: null, db: null, base: null, ready: false, t: null,
    lget(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    lset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    loadLocal() {
      const c = this.lget('dac.cfg'); if (c && typeof c === 'object') Object.assign(cfg, c);
      const s = this.lget('dac.sessions'), n = this.lget('dac.sens');
      this.sessions = Array.isArray(s) ? s : []; this.sens = Array.isArray(n) ? n : []; this.coach = this.lget('dac.coach');
    },
    saveLocal() { this.lset('dac.sessions', this.sessions.slice(-400)); this.lset('dac.sens', this.sens.slice(-60)); },
    saveCfg() { cfg.ts = Date.now(); this.lset('dac.cfg', cfg); this.pushProfile(); },
    addSession(s) { this.sessions.push(s); this.saveLocal(); this.put('dlsessions', s); },
    addSens(r) { this.sens.push(r); this.saveLocal(); this.put('dlsens', r); },
    setCoach(c) { this.coach = c; this.lset('dac.coach', c); this.pushProfile(); },
    toDoc(o) { const c = Object.assign({}, o); for (const k of ['recs', 'blocks', 'trace', 'path', 'revs']) if (c[k] != null) c[k] = JSON.stringify(c[k]); return JSON.parse(JSON.stringify(c)); },
    fromDoc(o) { const c = Object.assign({}, o); for (const k of ['recs', 'blocks', 'trace', 'path', 'revs']) { try { if (typeof c[k] === 'string') c[k] = JSON.parse(c[k]); } catch (e) { c[k] = k === 'trace' ? null : []; } } return c; },
    put(list, o) { if (!this.db || !this.ready) return; this.db.doc(`${this.base}/lists/${list}/${o.id}`).set(this.toDoc(o)).catch(() => sync('Sync error', false)); },
    pushProfile() {
      if (!this.db || !this.ready) return;
      clearTimeout(this.t);
      this.t = setTimeout(() => { this.db.doc(this.base + '/dlprofile').set({ cfgJ: JSON.stringify(cfg), coachJ: JSON.stringify(this.coach || null), ts: Date.now() }).catch(() => {}); }, 800);
    },
    async initCloud() {
      const c = window.claude; if (!c || !c.use) { sync('Local only', false); return; }
      const [db, user] = await Promise.all([c.use('db'), c.use('user')]);
      if (!db || !user) { sync('Local only', false); return; }
      let id = null; try { id = await user.id(); } catch (e) {}
      if (!id) { sync('Local only', false); return; }
      this.db = db; this.base = 'data/users/' + id;
      sync('Syncing…', false);
      const timer = setTimeout(() => sync('Local only (sync slow)', false), 10000);
      try {
        const [ss, sn, pr] = await Promise.all([db.collection(this.base + '/lists/dlsessions').get(), db.collection(this.base + '/lists/dlsens').get(), db.doc(this.base + '/dlprofile').get()]);
        clearTimeout(timer);
        const merge = (local, snap, list) => {
          const have = new Set(local.map(x => x.id)), remote = new Set();
          for (const d of snap.docs) { const o = this.fromDoc(d.data()); remote.add(o.id); if (o.id && !have.has(o.id)) local.push(o); }
          local.sort((a, b) => a.ts - b.ts);
          const cached = snap.metadata && snap.metadata.fromCache;
          return cached ? [] : local.filter(x => !remote.has(x.id)).slice(-200).map(x => [list, x]);
        };
        const up = merge(this.sessions, ss, 'dlsessions').concat(merge(this.sens, sn, 'dlsens'));
        if (pr.exists) {
          const p = pr.data();
          try { const rc = JSON.parse(p.cfgJ || 'null'); if (rc && (rc.ts || 0) > (cfg.ts || 0)) { Object.assign(cfg, rc); this.lset('dac.cfg', cfg); } } catch (e) {}
          try { const co = JSON.parse(p.coachJ || 'null'); if (co && (!this.coach || (co.ts || 0) > (this.coach.ts || 0))) { this.coach = co; this.lset('dac.coach', co); } } catch (e) {}
        }
        this.saveLocal(); this.ready = true;
        for (const [list, o] of up) await this.db.doc(`${this.base}/lists/${list}/${o.id}`).set(this.toDoc(o)).catch(() => {});
        sync('Synced', true); applyEngine(); if (!Q) render();
      } catch (e) { clearTimeout(timer); sync('Local only', false); }
    },
    async wipe() {
      if (this.db && this.ready) {
        for (const s of this.sessions) await this.db.doc(`${this.base}/lists/dlsessions/${s.id}`).delete().catch(() => {});
        for (const s of this.sens) await this.db.doc(`${this.base}/lists/dlsens/${s.id}`).delete().catch(() => {});
      }
      this.sessions = []; this.sens = []; this.coach = null; cfg.diff = {}; cfg.arcs = {}; cfg.focus = null; cfg.calib = []; cfg.tune = null;
      this.saveLocal(); this.lset('dac.coach', null); this.saveCfg();
    }
  };
  function sync(t, on) { const c = $('sync'); c.textContent = t; c.classList.toggle('on', !!on); }

  /* =================== analytics =================== */
  // compact rec: [mt, d, w, os, lat, subs, miss, rt, eff, ang, fail, dwellMs, pass, dirErr, clickSpeed]
  function analyze(out) {
    const d = SC[out.id], p = out.p;
    const all = out.recs, ok = all.filter(r => !r.fail);
    const s = { id: uid(), ts: Date.now(), scn: out.id, mode: p.mode || 'train', grp: p.grp || null, arc: p.arc || null, step: p.step || null, adaptive: !!p.adaptive,
      size: +(+p.size).toFixed(3), speed: +(+p.speed).toFixed(3), distMul: p.distMul || 1, vary: !!p.vary, sensMult: p.sensMult || 1, sens: +(cfg.sens * (p.sensMult || 1)).toFixed(4),
      game: cfg.game, dpi: cfg.dpi, hero: cfg.hero, dur: +out.c.toFixed(2), hits: out.kills.length, shots: out.shots, miss: out.shots - out.shotHit, to: out.to, fs: out.fs };
    s.acc = out.shots ? out.shotHit / out.shots : 0;
    s.hs = out.pelHit >= 3 ? out.pelHead / out.pelHit * 100 : null;
    const ttk = out.kills.filter(k => k.kind === 'hero').map(k => k.ttk); s.ttk = ttk.length ? avg(ttk) : null;
    s.dps = out.c > 0 ? out.dmg / out.c : 0; s.dpsEff = out.gunDps ? s.dps / out.gunDps : null;
    if (out.lane) { s.secured = out.lane.secured; s.lost = out.lane.lost; s.lastHits = out.lane.last; }
    if (ok.length) {
      const mts = ok.map(r => r.mt);
      s.mt = avg(mts); s.mtMed = med(mts);
      const rts = ok.map(r => r.rt).filter(v => v != null); s.rt = avg(rts);
      const fit = ok.filter(r => r.mt > 0.08 && r.mt < 3 && r.d > 1).map(r => [Math.log2(r.d / r.w + 1), r.mt]);
      s.tp = fit.length ? avg(fit.map(([id, mt]) => id / mt)) : null;
      const mv = ok.filter(r => r.d >= 2), big = mv.filter(r => r.big), osSet = big.length >= 3 ? big : mv;
      s.os = avg(osSet.map(r => r.os)); s.osAbs = avg(osSet.map(r => Math.abs(r.os))); s.osSd = osSet.length >= 4 ? sd(osSet.map(r => r.os)) : null;
      s.lat = avg(mv.map(r => r.lat)); s.subs = avg(mv.map(r => r.subs));
      s.eff = avg(mv.map(r => Math.min(1, r.d / Math.max(r.path, r.d, 0.001))));
      s.cv = s.mt ? sd(mts) / s.mt : null;
      const tv = ok.map(r => r.travel).filter(v => v != null); s.travel = tv.length ? avg(tv) * 1000 : null;
      const dw = ok.map(r => r.dwell).filter(v => v != null); s.dwell = dw.length ? avg(dw) * 1000 : null;
      const de = ok.map(r => r.dirErr).filter(v => v != null); s.dirErr = de.length >= 3 ? avg(de) : null;
      const cs = ok.map(r => r.cspd).filter(v => v != null); s.cspd = cs.length ? avg(cs) : null;
      const w = mv.filter(r => r.tr && r.tr.p && r.tr.p.length > 2).sort((a, b) => b.mt - a.mt)[0];
      if (w) { const pts = w.tr.p, step = Math.max(1, Math.ceil(pts.length / 60)); s.trace = { p: pts.filter((x, i) => i % step === 0 || i === pts.length - 1), t: w.tr.t, r: w.tr.r, e: w.tr.e, mt: +w.mt.toFixed(3) }; }
    }
    if (d.type === 'click') s.pass = all.length ? avg(all.map(r => r.pass || 0)) : null;
    const nds = all.flatMap(r => r.nd || []);
    s.near = nds.length ? nds.filter(q => q < 1.8).length / nds.length : null;
    const tk = out.tk;
    if (tk && tk.t > 0.5) {
      s.on = tk.on / tk.t * 100; s.err = tk.err / tk.t;
      s.lag = tk.lagT > 0.5 ? tk.lag / tk.lagT : null;
      s.rev = tk.rev.length ? avg(tk.rev) * 1000 : null;
      s.offFire = tk.fireT > 0.5 ? 1 - tk.onFire / tk.fireT : null;
    }
    s.recs = all.map(r => [+r.mt.toFixed(3), +r.d.toFixed(1), +r.w.toFixed(2), Math.round(r.os), Math.round(r.lat), r.subs, r.miss,
      r.rt == null ? null : +r.rt.toFixed(3), +Math.min(1, r.d / Math.max(r.path, r.d, 0.001)).toFixed(2), Math.round(r.ang), r.fail ? 1 : 0,
      r.dwell == null ? null : Math.round(r.dwell * 1000), r.pass || 0, r.dirErr == null ? null : Math.round(r.dirErr), r.cspd == null ? null : Math.round(r.cspd)]);
    s.score = scoreOf(s, d);
    return s;
  }
  function scoreOf(s, d) {
    const sz = Math.sqrt(1 / (s.size || 1)), sp = Math.sqrt(s.speed || 1);
    if (d.id === 'lane') return Math.max(0, (s.secured || 0) * 20 + (s.lastHits || 0) * 10 - (s.lost || 0) * 5);
    if (d.id === 'reaction') return s.mt ? Math.max(0, Math.round(100000 / (s.mt * 1000) * (s.hits / Math.max(1, s.hits + s.to)) - s.fs * 10)) : 0;
    if (d.id === 'teamfight') return Math.round(s.hits / Math.max(1, s.dur) * 60 * 10 * sp);
    if (d.type === 'track') return Math.round((s.dpsEff || 0) * 1000 * sp);
    return Math.round(s.hits / Math.max(1, s.dur) * 60 * (0.5 + 0.5 * s.acc) * 10 * sz);
  }

  // Skill scales are guesses (ASSUMED), not calibrated against players.
  const DIMS = [
    { k: 'flick', n: 'Flicking', from: ['peek', 'headline'], f: s => (s.tp != null ? lg(s.tp, 3.4, 0.7) : null), why: 'Fitts throughput on flicks to heroes' },
    { k: 'prec', n: 'Precision', from: ['orbs', 'longrange', 'lane'], f: s => mean2(lg(s.acc, 0.45, 0.1), s.hs != null && s.scn === 'longrange' ? lg(s.hs, 20, 10) : null, s.scn === 'orbs' && s.mt != null ? lg(-s.mt, -0.8, 0.15) : null), why: 'shot accuracy, orb speed and long-range hits' },
    { k: 'track', n: 'Tracking', from: ['strafe'], f: s => mean2(s.on != null ? lg(s.on, 40, 10) : null, lg(s.acc, 0.4, 0.1)), why: 'time on a strafing hero and bullets that land' },
    { k: 'react', n: 'Reactivity', from: ['reaction', 'jumper'], f: s => (s.scn === 'reaction' ? (s.rt != null ? lg(-s.rt * 1000, -300, 35) : null) : (s.rev != null ? lg(-s.rev, -240, 35) : null)), why: 'reaction to sprints, jumps and dashes' },
    { k: 'switch', n: 'Switching', from: ['teamfight'], f: s => (s.mt != null ? lg(-s.mt, -0.9, 0.18) : null), why: 'time from one kill to the next target' },
    { k: 'ctrl', n: 'Control', from: ['peek', 'headline', 'orbs'], f: s => mean2(s.osAbs != null ? lg(-s.osAbs, -14, 5) : null, s.subs != null ? lg(-s.subs, -1.8, 0.4) : null, s.eff != null ? lg(s.eff, 0.8, 0.06) : null), why: 'overshoot, corrections and path straightness' }
  ];
  const dimOf = k => DIMS.find(d => d.k === k);
  function mean2(...v) { const a = v.filter(x => x != null && isFinite(x)); return a.length ? avg(a) : null; }
  function profile(pool) {
    pool = pool || Store.sessions.filter(s => s.mode !== 'sens');
    const dims = DIMS.map(D => {
      const vals = pool.filter(s => D.from.includes(s.scn)).slice(-5).map(D.f).filter(v => v != null && isFinite(v));
      return { k: D.k, n: D.n, why: D.why, v: vals.length ? avg(vals) : null, nRuns: vals.length };
    });
    const have = dims.filter(d => d.v != null);
    return { dims, overall: have.length >= 3 ? avg(have.map(d => d.v)) : null };
  }

  /* ---------- diagnosis (Rung error classes) ---------- */
  // Each insight: {k key, cls class, bad, mag severity, t text, rep repeated}
  function rawInsights(s) {
    const o = [], d = SC[s.scn], click = d.type === 'click', add = (k, cls, mag, t, bad = 1) => o.push({ k, cls, mag, t, bad });
    if (click && s.pass != null && s.pass > 0.35 && s.scn !== 'reaction') add('pass', 'Timing', s.pass * 3, `You slid through targets without clicking ${num(s.pass, 1)} times per target. Missing the click window is the most common miss type in aim research; let the crosshair stop on the target.`);
    if (click && s.dwell != null && s.dwell > 170) add('dwell', 'Timing', (s.dwell - 170) / 60, `You sat on targets ${num(s.dwell)} ms before clicking. Trust the shot sooner once you're on it.`);
    if (s.near != null && s.miss >= 3 && s.near > 0.6) add('near', 'Timing', s.near * 2, `Most misses were near-misses: you click a hair early. Settle for a moment, then click.`);
    if (s.dirErr != null && s.dirErr > 12) add('dir', 'Planning', (s.dirErr - 12) / 5, `Your first movement starts ${num(s.dirErr)}° off the target's direction. Look at the target first, then move.`);
    if (s.os != null && s.os > 12) add('over', 'Consistency', (s.os - 12) / 6, `You overshoot by ${num(s.os)}% on average. Ease off at the end of the flick${curCm() < 25 ? '; your sens is also on the high side' : ''}.`);
    if (s.os != null && s.os < -12) add('short', 'Consistency', (-s.os - 12) / 6, `Your first movement stops ${num(-s.os)}% short. Commit to the full distance.`);
    if (s.osSd != null && s.osSd > 35) add('osSd', 'Consistency', (s.osSd - 35) / 10, `Flick distance varies a lot (±${num(s.osSd)}%). Same distance, same motion.`);
    if (s.subs != null && s.subs > 2) add('subs', 'Consistency', (s.subs - 2) * 1.5, `${num(s.subs, 1)} corrections per target. Aim for one flick plus one small adjustment${curCm() < 25 ? ' (high sens raises corrections)' : ''}.`);
    if (s.eff != null && s.eff < 0.75) add('eff', 'Planning', (0.75 - s.eff) * 10, `Path efficiency ${num(s.eff * 100)}%: your crosshair curves on the way. Move in straight lines.`);
    if (click && s.acc < 0.45 && s.shots >= 8) add('acc', 'Judgment', (0.45 - s.acc) * 10, `${num(s.acc * 100)}% of your shots landed${s.cspd != null && s.cspd > 60 ? ' and you fire while still moving fast' : ''}. Slow down a touch and fire once the crosshair is on them.`);
    if (click && s.acc >= 0.9 && s.mt != null && s.mt > 1.0 && s.hits >= 8) add('slow', 'Judgment', 1, `Perfect accuracy but slow (${num(s.mt * 1000)} ms per target). You're playing too safe; push speed until you miss sometimes.`);
    if (s.lag != null && s.lag < -0.6) add('lag', 'Planning', -s.lag, `You trail the target by about ${num(-s.lag, 1)}°. Match its speed first, then lead slightly.`);
    if (s.lag != null && s.lag > 0.6) add('lead', 'Planning', s.lag, `You run ahead of the target by ${num(s.lag, 1)}°. Ease off a little.`);
    if (s.rev != null && s.rev > 260) add('rev', 'Timing', (s.rev - 260) / 60, `${num(s.rev)} ms to react to direction changes. Watch the target's body, not where it's heading.`);
    if (s.fs > 1) add('fs', 'Judgment', s.fs, `${s.fs} false starts. Wait to see the target before you move.`);
    if (s.scn === 'headline' && s.lat != null && s.lat > 18) add('vert', 'Planning', (s.lat - 18) / 6, `Your flicks drift vertically by ${num(s.lat)}% of the distance. Keep the crosshair at head height.`);
    if (s.cv != null && s.cv > 0.45 && click) add('cv', 'Consistency', (s.cv - 0.45) * 5, `Time per target varies a lot (±${num(s.cv * 100)}%). Aim for a steady rhythm.`);
    if (click && s.acc >= 0.8 && s.hits >= 8 && !(s.mt > 1.0)) add('good-acc', 'Strength', 0, `${num(s.acc * 100)}% of your shots landed. You can push speed.`, 0);
    const hero = heroOf(s.hero), g = hero && hero.gun;
    if (s.hs != null && s.hs < 15 && ['peek', 'strafe', 'jumper', 'longrange', 'teamfight'].includes(s.scn)) add('hs', 'Planning', (15 - s.hs) / 4, `Only ${num(s.hs)}% of your hits were headshots. Heads deal ×${g ? g.crit : 1.65} with ${g && g.name ? g.name : 'your gun'}: keep the crosshair at head height.`);
    if (s.hs != null && s.hs >= 35) add('good-hs', 'Strength', 0, `${num(s.hs)}% headshots. That's where the damage is.`, 0);
    if (s.offFire != null && s.offFire > 0.45) add('spray', 'Judgment', (s.offFire - 0.45) * 8, `You held fire while off target ${num(s.offFire * 100)}% of the time. Shoot when you're on them: missed bullets mean earlier reloads.`);
    if (s.scn === 'longrange' && s.acc < 0.35) add('lead', 'Planning', (0.35 - s.acc) * 8, `At 35 to 45 m your bullets need time to arrive${g ? ` (${num(40 / g.speed * 1000)} ms at ${num(g.speed)} m/s)` : ''}. Aim slightly ahead of where they're moving.`);
    if (s.scn === 'lane' && s.lost > s.secured) add('lane', 'Timing', (s.lost - s.secured) / 2, `You lost ${s.lost} orbs and secured ${s.secured}. Watch the trooper health bars and be on the spot when one drops.`);
    if (s.os != null && Math.abs(s.os) <= 6 && (s.subs || 0) < 1.5) add('good-ctrl', 'Strength', 0, `Flicks are well controlled: little overshoot, few corrections.`, 0);
    if (s.on != null && s.on > 60) add('good-track', 'Strength', 0, `Strong tracking at ${num(s.on)}% on target.`, 0);
    return o;
  }
  function setupInsights() {
    const o = [], c = curCm();
    if (c < 20) o.push({ k: 'cmLow', cls: 'Setup', mag: 2, bad: 1, t: `Your sens is ${num(c, 1)} cm/360, faster than the 20–80 cm range one study found best. High sens tends to add corrections. Try the sens finder.` });
    if (c > 80) o.push({ k: 'cmHigh', cls: 'Setup', mag: 2, bad: 1, t: `Your sens is ${num(c, 1)} cm/360, slower than the 20–80 cm range one study found best. Very low sens slows the first turn. Try the sens finder.` });
    if (cfg.game === 'dl' && cfg.fov !== 90) o.push({ k: 'fovDl', cls: 'Setup', mag: 0.5, bad: 1, t: `FOV is set to ${cfg.fov}. Match it to your Deadlock camera FOV (90 is the in-game maximum) so targets look the same size.` });
    if (E.raw === false) o.push({ k: 'raw', cls: 'Setup', mag: 1.5, bad: 1, t: 'Raw input is off in this browser, so OS acceleration may distort your aim. Set pointer speed to 6/11 and turn off Enhance pointer precision.' });
    return o;
  }
  function insights(s, withSetup) {
    const list = rawInsights(s);
    const prev = Store.sessions.filter(x => x.scn === s.scn && x.id !== s.id && x.ts <= s.ts && x.mode !== 'sens').slice(-3);
    for (const i of list) if (i.bad && prev.length >= 2 && prev.filter(x => rawInsights(x).some(j => j.k === i.k)).length >= 2) { i.rep = 1; i.mag += 2; }
    if (withSetup) list.push(...setupInsights());
    return list.sort((a, b) => b.mag - a.mag);
  }
  const insLine = i => `<div class="${i.bad ? 'bad' : ''}"><span class="cls">${i.rep ? 'Repeated · ' : ''}${esc(i.cls)}</span>${esc(i.t)}</div>`;
  function insHTML(list) { return list.length ? `<div class="ins">${list.slice(0, 6).map(insLine).join('')}</div>` : ''; }
  const primaryHTML = i => (i ? `<div class="primary"><span class="cls">${i.rep ? 'Repeated · ' : ''}${esc(i.cls)}</span>${esc(i.t)}</div>` : '');

  /* ---------- self-check (monitoring) ---------- */
  function selfCheckFor(s) {
    if (s.os != null && ['peek', 'headline', 'orbs'].includes(s.scn)) {
      const truth = s.os > 8 ? 'past' : s.os < -8 ? 'short' : 'right';
      return { q: 'Before the numbers: where did your flicks mostly stop?', opts: [['past', 'Past the target'], ['short', 'Short of it'], ['right', 'About right']], truth, meas: `${s.os > 0 ? '+' : ''}${num(s.os)}% (${truth === 'past' ? 'past the target' : truth === 'short' ? 'short' : 'about right'})` };
    }
    if (s.lag != null && ['strafe', 'jumper', 'longrange'].includes(s.scn)) {
      const truth = s.lag < -0.4 ? 'behind' : s.lag > 0.4 ? 'ahead' : 'on';
      return { q: 'Before the numbers: while tracking, where was your crosshair?', opts: [['behind', 'Behind the target'], ['ahead', 'Ahead of it'], ['on', 'On top of it']], truth, meas: `${num(s.lag, 1)}° (${truth === 'behind' ? 'behind' : truth === 'ahead' ? 'ahead' : 'on it'})` };
    }
    if (s.miss >= 3 && s.near != null && ['orbs', 'peek'].includes(s.scn)) {
      const truth = s.near > 0.5 ? 'near' : 'wide';
      return { q: 'Before the numbers: were your misses close calls or wide?', opts: [['near', 'Close calls'], ['wide', 'Wide misses']], truth, meas: `${num(s.near * 100)}% were near-misses` };
    }
    return null;
  }
  function calibRate() { const c = (cfg.calib || []).slice(-6); return c.length >= 4 ? c.filter(x => x).length / c.length : null; }
  function askSelfCheck(s, done) {
    const sc = selfCheckFor(s); if (!sc) return done('');
    $('resCard').innerHTML = `<span class="tag">Self-check · ${esc(sname(s.scn))}</span><div class="question"><b>${(q => q.charAt(0).toUpperCase() + q.slice(1))(sc.q.replace('Before the numbers: ', ''))}</b><p>Reading your own errors is a skill. Predict first, then compare.</p>
      <div class="things">${sc.opts.map(([k, l]) => `<button class="thing" data-sc="${k}">${l}</button>`).join('')}</div></div>`;
    show('result');
    const btns = [...$('resCard').querySelectorAll('[data-sc]')];
    btns.forEach(b => b.onclick = () => {
      const ok = b.dataset.sc === sc.truth;
      btns.forEach(x => { x.disabled = true; if (x.dataset.sc === sc.truth) x.classList.add('right'); });
      if (!ok) { b.classList.add('wrong'); b.disabled = false; b.style.pointerEvents = 'none'; }
      cfg.calib = (cfg.calib || []).concat([ok]).slice(-30); Store.saveCfg();
      const rate = calibRate();
      setTimeout(() => done(`<div class="ins"><div class="${ok ? '' : 'bad'}"><span class="cls">Self-check</span>${ok ? 'Your read matched' : "Your read didn't match"}: measured ${esc(sc.meas)}.${rate != null && rate < 0.5 ? ' You often misread your own misses: watch where the crosshair stops on the next run.' : ''}</div></div>`), window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900);
    });
  }

  /* ---------- path replay ---------- */
  function traceSVG(tr) {
    if (!tr || !Array.isArray(tr.p) || tr.p.length < 2 || !Array.isArray(tr.t)) return '';
    const pts = tr.p.concat([tr.t]), xs = pts.map(p => +p[0]), ys = pts.map(p => +p[1]), r = +tr.r || 1;
    const x0 = Math.min(...xs) - r - 1, x1 = Math.max(...xs) + r + 1, y0 = Math.min(...ys) - r - 1, y1 = Math.max(...ys) + r + 1;
    const W = 400, H = 220, k = Math.min(W / (x1 - x0), H / (y1 - y0)), ox = (W - (x1 - x0) * k) / 2, oy = (H - (y1 - y0) * k) / 2;
    const X = x => (ox + (x - x0) * k).toFixed(1), Y = y => (H - (oy + (y - y0) * k)).toFixed(1);
    let h = `<circle cx="${X(+tr.t[0])}" cy="${Y(+tr.t[1])}" r="${Math.max(3, r * k).toFixed(1)}" fill="rgba(240,163,92,.35)" stroke="#f0a35c"/>`;
    h += `<polyline fill="none" stroke="#e9dfcb" stroke-width="2" points="${tr.p.map(p => X(+p[0]) + ',' + Y(+p[1])).join(' ')}"/>`;
    h += `<circle cx="${X(0)}" cy="${Y(0)}" r="4" fill="#8fd694"/>`;
    if (Array.isArray(tr.e)) h += `<path d="M${X(+tr.e[0]) - 5},${Y(+tr.e[1]) - 5}l10,10m0,-10l-10,10" stroke="#f0dca8" stroke-width="2"/>`;
    return `<figure style="margin:8px 0;display:grid;gap:6px"><svg class="trace" viewBox="0 0 ${W} ${H}" role="img" aria-label="Crosshair path to your slowest target">${h}</svg><figcaption class="small">Your slowest target (${num(+tr.mt * 1000)} ms). Green = start, white = your path, yellow × = where your first movement stopped, red = target.</figcaption></figure>`;
  }

  /* ---------- deep stats ---------- */
  function clickRecs(n) {
    return Store.sessions.filter(s => s.mode !== 'sens' && SC[s.scn] && SC[s.scn].type === 'click' && s.scn !== 'reaction' && Array.isArray(s.recs))
      .slice(-(n || 20)).flatMap(s => s.recs.filter(r => Array.isArray(r) && !r[10]));
  }
  function deep() {
    const rs = clickRecs(20).filter(r => r[1] >= 2);
    const pts = rs.filter(r => r[0] > 0.08 && r[0] < 3 && r[1] > 1).map(r => [Math.log2(r[1] / r[2] + 1), r[0]]);
    let a = null, b = null, tp = null;
    if (pts.length >= 8) {
      const mx = avg(pts.map(p => p[0])), my = avg(pts.map(p => p[1]));
      let sxy = 0, sxx = 0; for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; }
      b = sxx ? sxy / sxx : 0; a = my - b * mx; tp = avg(pts.map(([x, y]) => x / y));
    }
    const big = rs.filter(r => r[1] > 8), dirOf = r => { const t = r[9] * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return c < -0.7 ? 'Left' : c > 0.7 ? 'Right' : s > 0.7 ? 'Up' : s < -0.7 ? 'Down' : null; };
    const dir = ['Left', 'Right', 'Up', 'Down'].map(k => { const g = big.filter(r => dirOf(r) === k); return { k, n: g.length, mt: avg(g.map(r => r[0])), os: avg(g.map(r => r[3])) }; });
    const bins = [['Short <10°', 0, 10], ['Mid 10–30°', 10, 30], ['Long >30°', 30, 999]].map(([k, lo, hi]) => { const g = rs.filter(r => r[1] >= lo && r[1] < hi); return { k, n: g.length, mt: avg(g.map(r => r[0])), os: avg(g.map(r => r[3])) }; });
    const dw = rs.map(r => r[11]).filter(v => v != null), ps = rs.filter(r => r.length > 12).map(r => r[12] || 0), de = rs.map(r => r[13]).filter(v => v != null);
    return { pts, a, b, tp, dir, bins, n: rs.length, dwell: avg(dw), pass: avg(ps), dirErr: avg(de) };
  }

  /* =================== skill arcs (Rung) =================== */
  const ARCS = [
    { k: 'flick', goal: 'Land on heroes 15–60° away with one movement and at most one small correction.', base: ['peek', { count: 12 }], prac: ['peek', 'headline'], xfer: ['peek', { count: 12, size: 0.8, distMul: 1.15 }], xn: 'Peek flicks, smaller and wider',
      cue: 'Eyes on the hero first, then one committed flick to the head.', lesson: ['Your eyes lead, your hand follows. Find the enemy with your eyes before the mouse moves.', 'One fast movement covers most of the distance; one small correction finishes it. Direction consistency predicts speed more than raw hand speed.', 'If you overshoot often, slow the end of the motion, not the start.'] },
    { k: 'prec', goal: 'Secure soul orbs fast and land shots at long range.', base: ['orbs', { count: 15 }], prac: ['orbs', 'longrange'], xfer: ['orbs', { count: 15, size: 0.75, distMul: 1.3 }], xn: 'Soul orbs, smaller and wider',
      cue: 'Stop on the orb, then shoot. Stillness first.', lesson: ['The most common miss in aim research is sliding through the target without firing.', 'Make the stop part of the movement: decelerate into the orb.', 'Orbs rise and slow down: aim where they will be, not where they popped.'] },
    { k: 'track', goal: 'Stay on a strafing hero and keep bullets landing.', base: ['strafe', { dur: 20 }], prac: ['strafe', 'longrange'], xfer: ['strafe', { dur: 20, speed: 1.2 }], xn: 'Duel strafe, 20% faster',
      cue: 'Match their strafe speed, then fine-tune onto the head.', lesson: ['Tracking is speed matching. Move at their speed before worrying about being exactly on them.', 'ADAD strafes reverse quickly: react to the change instead of guessing it.', 'Your bullets take time to land. On slow guns, stay a hair ahead.'] },
    { k: 'react', goal: 'React to sprints, jumps and dashes without false starts.', base: ['reaction', { count: 10 }], prac: ['reaction', 'jumper'], xfer: ['reaction', { count: 10, size: 0.8, distMul: 1.3 }], xn: 'Reaction cross, smaller and wider',
      cue: 'Watch the body. React to the change, never guess it.', lesson: ['Reaction training improves how fast you start moving, not only how fast you move.', 'Don\u2019t predict. Wait for the change, then go. False starts cost more than a slightly late start.', 'Dashes cover about 10 m in under a second: keep your eyes centred so peripheral motion grabs you.'] },
    { k: 'switch', goal: 'Move from one kill to the next target with little dead time.', base: ['teamfight', { dur: 20 }], prac: ['teamfight', 'peek'], xfer: ['teamfight', { dur: 20, speed: 1.25 }], xn: 'Team fight, 25% faster',
      cue: 'Eyes on the next enemy before the current one drops.', lesson: ['Switching speed comes from planning: pick the next target while finishing the current one.', 'Take the nearest or weakest enemy, not a random one.', 'Smooth transitions are faster than abrupt snaps.'] },
    { k: 'ctrl', goal: 'Flick without overshooting and keep your crosshair at head height.', base: ['peek', { count: 12 }], prac: ['headline', 'orbs'], xfer: ['headline', { count: 15, size: 0.85, distMul: 1.2 }], xn: 'Head line, smaller and wider',
      cue: 'Plan the stop before you start. Keep it at head height.', lesson: ['Control is about the end of the movement. Decide where you\u2019ll stop before you move.', 'Most distance errors are along the line of the flick, not sideways: practise stopping, not steering.', 'Keep the crosshair at head height so vertical corrections disappear.'] }
  ];
  const HELP = ['None', 'Self-check', 'Focus cue', 'Support', 'Concept', 'Path replay'];
  const HELPD = ['Play and see your score.', 'Predict your main error before seeing numbers.', 'One focus cue before each run.', 'Targets 15% bigger, enemies 10% slower.', 'A short concept card at the start.', 'See your crosshair path on your slowest target.'];
  const arcOf = k => ARCS.find(a => a.k === k);
  const arcSt = k => (cfg.arcs && cfg.arcs[k]) || null;
  const arcScore = (k, s) => { const v = dimOf(k).f(s); return v == null || !isFinite(v) ? null : v; };
  const arcPass = st => Math.max((st.base || 0) + 8, 60);
  const arcReady = st => st.st === 'practice' && st.sessions > 0 && ((st.prevAvg != null && st.prevAvg >= (st.base || 0) + 8) || st.sessions >= 3);
  const arcLocked = st => !!st.lastPrac && sameDay(st.lastPrac, Date.now());
  const pipsHTML = st => `<div class="pips">Help ${[1, 2, 3, 4, 5].map(i => `<i class="${i <= st.help ? 'f' : ''}"></i>`).join('')} ${HELP[st.help]}</div>`;

  function startArc(k) {
    cfg.arcs = cfg.arcs || {}; cfg.arcs[k] = { st: 'baseline', help: 2, sessions: 0, flat: 0, prevAvg: null, base: null, lastPrac: 0, log: [], xferFails: 0 };
    cfg.focus = k; Store.saveCfg();
    const A = arcOf(k), [id, x] = A.base;
    runQueue({ kind: 'arc', arc: k, step: 'baseline', items: [{ id, p: Object.assign({ mode: 'arc', arc: k, step: 'baseline', adaptive: false, size: 1, speed: 1 }, x), title: `${dimOf(k).n} baseline`, sub: 'Cold attempt. No tips. Just play your normal game.' }] });
  }
  function practiceArc(k, skipLesson) {
    const A = arcOf(k), st = arcSt(k); if (!st) return;
    if (st.help >= 4 && !skipLesson) return showLesson(k);
    const sup = st.help >= 3, cue = st.help >= 2 ? A.cue : '';
    const order = [A.prac[0], A.prac[1], A.prac[0], A.prac[1]];
    const items = order.map((id, i) => {
      const p = trainP(id, { mode: 'arc', arc: k, step: 'practice', vary: true, count: SC[id].type === 'click' ? 20 : undefined, dur: SC[id].type === 'track' ? 20 : undefined });
      if (sup) { p.size = (p.size || 1) * 1.15; p.speed = (p.speed || 1) * 0.9; }
      return { id, p, title: i ? `Next: ${sname(id)}` : `${dimOf(k).n} practice`, sub: (cue ? 'Focus: ' + cue + ' · ' : '') + `${i + 1} of ${order.length}` };
    });
    runQueue({ kind: 'arc', arc: k, step: 'practice', items });
  }
  function transferArc(k) {
    const A = arcOf(k), [id, x] = A.xfer;
    runQueue({ kind: 'arc', arc: k, step: 'transfer', items: [{ id, p: Object.assign({ mode: 'arc', arc: k, step: 'transfer', adaptive: false, size: 1, speed: 1 }, x), title: `Transfer test: ${A.xn}`, sub: 'A variant you have not practised. No help. This is the real proof.' }] });
  }
  function showLesson(k) {
    const A = arcOf(k);
    $('lessonCard').innerHTML = `<span class="small">Concept · ${dimOf(k).n}</span><h2>${esc(A.cue)}</h2><div class="ins">${A.lesson.map(t => `<div>${esc(t)}</div>`).join('')}</div>
      <div class="row"><button id="lGo">Start practice</button><button class="ghost" id="lX">Not now</button></div>`;
    show('lesson');
    $('lGo').onclick = () => { show(null); practiceArc(k, true); };
    $('lX').onclick = () => show(null);
  }
  function arcFinish(q) {
    const k = q.arc, st = arcSt(k), now = Date.now();
    if (!st) return planResult(q);
    const scores = q.results.map(s => arcScore(k, s)).filter(v => v != null);
    const best = scores.length ? Math.max(...scores) : null, mean = avg(scores);
    let head = '', body = '', next = '', helpMsg = '';
    const ins = q.results.flatMap(s => insights(s)).filter(i => i.bad).sort((a, b) => b.mag - a.mag);
    if (q.step === 'baseline') {
      st.base = mean == null ? 0 : mean; st.st = 'practice'; st.log.push({ ts: now, type: 'baseline', score: st.base });
      head = `Baseline: ${num(st.base)}`; body = `<p class="muted">That's your starting point for ${dimOf(k).n.toLowerCase()}. Practice next. Transfer target: ${num(arcPass(st))}.</p>`;
      next = `<button id="aNext">Start practice</button>`;
    } else if (q.step === 'practice') {
      const ref = st.prevAvg == null ? st.base : st.prevAvg, improved = best != null && best > ref + 3, repeated = ins.some(i => i.rep), old = st.help;
      if (improved) { st.help = Math.max(0, st.help - 1); st.flat = 0; }
      else { st.flat += repeated ? 2 : 1; if (st.flat >= 2) { st.help = Math.min(5, st.help + 1); st.flat = 0; } }
      st.prevAvg = mean; st.sessions++; st.lastPrac = now; st.log.push({ ts: now, type: 'practice', score: mean });
      if (st.help < old) helpMsg = `Help dropped to level ${st.help} (${HELP[st.help]}). You're carrying more of it yourself.`;
      else if (st.help > old) helpMsg = `Help raised to level ${st.help} (${HELP[st.help]}). Struggle had stopped being useful, so you get more support.`;
      head = `Practice: ${num(mean)} avg`; body = `<p class="muted">Baseline ${num(st.base)} · best this session ${num(best)} · transfer target ${num(arcPass(st))}</p>`;
      next = arcReady(st) ? `<p class="muted">You're ready for the transfer test. It unlocks tomorrow so it measures what you kept, not what's fresh.</p><button class="ghost" id="aNext">Practice again</button>` : `<button id="aNext">Practice again</button>`;
    } else {
      const sc = mean == null ? 0 : mean, pass = sc >= arcPass(st);
      st.log.push({ ts: now, type: 'transfer', score: sc, pass });
      if (pass) { st.st = 'done'; head = `Passed: ${num(sc)}`; body = `<p class="muted">You hit ${num(sc)} on a variant you never practised, on a different day. ${dimOf(k).n} is independent.</p>`; }
      else { st.st = 'practice'; st.help = Math.min(5, st.help + 1); st.xferFails++; head = `Not yet: ${num(sc)}`; body = `<p class="muted">Target was ${num(arcPass(st))}. Practice gains didn't carry over to the variant yet.</p>`; ins.unshift({ k: 'xfer', cls: 'Transfer', bad: 1, mag: 9, t: 'Your practice scores did not transfer to the new variant. More varied practice helps here; help level raised.' }); }
      next = pass ? `<button id="aNext">Pick next skill</button>` : `<button id="aNext">Back to practice</button>`;
    }
    Store.saveCfg();
    const tr = (q.results.find(s => s.trace) || {}).trace, replay = q.step === 'practice' && st.help >= 5;
    const render2 = note => {
      $('resCard').innerHTML = `<span class="small">${dimOf(k).n} · ${q.step}</span><h2>${head}</h2>${body}
        ${helpMsg ? `<div class="ins"><div><span class="cls">Help</span>${esc(helpMsg)}</div></div>` : ''}${note || ''}
        ${q.step !== 'baseline' ? primaryHTML(ins[0]) : ''}${replay ? traceSVG(tr) : ''}
        <details><summary class="muted">All details</summary>${q.results.map(s => `<p class="muted" style="margin:10px 0 4px"><b>${esc(sname(s.scn))}</b> · score ${s.score}</p>${statsHTML(s)}`).join('')}${insHTML(q.step === 'baseline' ? ins : ins.slice(1))}${replay ? '' : traceSVG(tr)}</details>
        <div class="row">${next}<button class="ghost" id="aClose">Close</button></div>`;
      $('aClose').onclick = () => { show(null); go('skills'); };
      const nb = $('aNext'); if (nb) nb.onclick = () => { show(null); if (q.step === 'transfer' && st.st === 'done') go('skills'); else practiceArc(k); };
      show('result');
    };
    const scS = q.step === 'practice' && st.help >= 1 ? q.results.find(s => selfCheckFor(s)) : null;
    if (scS) askSelfCheck(scS, render2); else render2('');
  }

  /* =================== engine glue =================== */
  // Deadlock's FOV setting is Source-style (horizontal at 4:3), so widen it for the screen's shape. ASSUMED.
  function hfov() {
    const g = gameOf(cfg.game); if (!g.src) return cfg.fov;
    const c = $('cv'), asp = (c.clientWidth || 16) / (c.clientHeight || 9);
    return clamp(2 * Math.atan(Math.tan(cfg.fov / 2 * D2R) * asp / (4 / 3)) * R2D, 60, 150);
  }
  const backdrop = new Image(); backdrop.src = 'assets/ui/scene-plaza.jpg';
  function applyEngine() { const h = heroOf(cfg.hero); E.set({ fov: hfov(), dpc: cfg.sens * yawOf(cfg.game), xhair: cfg.xhair, xc: cfg.xc, tc: cfg.tc, snd: cfg.snd, gun: h ? h.gun : null, roster: HEROES, backdrop }); }

  /* ---------- live sens tune: a staircase that nudges sens between targets ---------- */
  // Up when you stop short or are slow to arrive, down when you overshoot or need many corrections.
  // Step halves whenever the direction flips; the answer is the average of the last flip points.
  function newTuner(mult) { return { mult: mult || 1, step: 0.1, last: 0, revs: [], buf: [], path: [[0, +(mult || 1).toFixed(4), '']], n: 0, holds: 0, why: { over: 0, subs: 0, short: 0, slow: 0 } }; }
  function tuneStep(T, rec) {
    if (rec.fail || rec.d < 8) return false;
    T.buf.push(rec); T.n++;
    if (T.buf.length < 4) return false;
    const os = avg(T.buf.map(r => r.os)), subs = avg(T.buf.map(r => r.subs)), spb = avg(T.buf.map(r => r.mt / Math.max(0.5, Math.log2(r.d / r.w + 1))));
    T.buf = [];
    let dir = 0, why = '';
    if (os > 10) { dir = -1; why = 'over'; } else if (subs > 1.8) { dir = -1; why = 'subs'; }
    else if (os < -12) { dir = 1; why = 'short'; } else if (spb > 0.3 && subs < 1.3) { dir = 1; why = 'slow'; }
    if (!dir) { T.holds++; T.path.push([T.n, +T.mult.toFixed(4), 'hold']); return false; }
    T.holds = 0; T.why[why]++;
    if (T.last && dir !== T.last) { T.revs.push(T.mult); T.step = Math.max(0.01, T.step / 2); }
    T.last = dir; T.mult = clamp(T.mult * (1 + dir * T.step), 0.4, 2.5);
    T.path.push([T.n, +T.mult.toFixed(4), why]);
    return true;
  }
  const tuneDone = T => (T.revs.length >= 5 && T.step <= 0.0151) || T.holds >= 5;
  const tuneEst = T => (T.revs.length >= 2 ? Math.exp(avg(T.revs.slice(-4).map(Math.log))) : T.mult);
  let Q = null, hudTxt = '';
  E.init($('cv'), {
    acq(rec, p) {
      if (!Q) return;
      const T = Q.tuner || (cfg.tuneTrain && cfg.tune && p.mode === 'train' ? cfg.tune : null);
      if (T && tuneStep(T, rec)) E.setSensMult(T.mult);
    },
    resize() { if (!E.running) applyEngine(); },
    done(out) {
      if (!Q) return;
      const s = analyze(out);
      if (out.p.mode === 'train' && cfg.tuneTrain && cfg.tune) { s.tuned = +cfg.tune.mult.toFixed(4); Store.saveCfg(); }
      if (Q.tuner && tuneDone(Q.tuner)) Q.i = Q.items.length - 1;
      if (Q.kind !== 'sens') {
        Store.addSession(s);
        if (out.p.adaptive) { cfg.diff[out.id] = { size: +out.p.size.toFixed(3), speed: +out.p.speed.toFixed(3) }; Store.saveCfg(); }
      }
      Q.results.push(s); Q.i++;
      if (Q.i < Q.items.length) {
        const it = Q.items[Q.i];
        if (Q.tuner) it.p.sensMult = Q.tuner.mult;
        E.waitScreen(it.title || 'Next: ' + sname(it.id), it.sub || `${Q.i + 1} of ${Q.items.length}`, () => E.start(it.id, it.p));
      } else {
        const q = Q; Q = null; E.unlock(); document.body.classList.remove('playing'); $('hud').hidden = true; finishQueue(q);
      }
    },
    pause() { if (Q) show('pause'); },
    hud(h) {
      if (!h) { $('hud').hidden = true; hudTxt = ''; return; }
      $('hud').hidden = false;
      const t = cfg.hudLite ? `${h.name} · ${h.left}` : `${h.name} · ${h.left} · ${h.acc}% hit · ${h.hs}% head${h.track != null ? ' · on ' + h.track + '%' : ''}`;
      if (t !== hudTxt) { $('hudT').textContent = t; hudTxt = t; }
      $('barF').style.width = clamp(h.prog * 100, 0, 100) + '%';
    }
  });

  function trainP(id, extra) {
    const ad = !!cfg.adaptive, d = (cfg.diff && cfg.diff[id]) || {};
    const p = Object.assign({ mode: 'train', adaptive: ad, size: ad ? (d.size || 1) : 1, speed: ad ? (d.speed || 1) : 1 }, extra || {});
    if (p.mode === 'train' && cfg.tuneTrain) { if (!cfg.tune) cfg.tune = newTuner(1); p.sensMult = cfg.tune.mult; }
    for (const k of Object.keys(p)) if (p[k] === undefined) delete p[k];
    return p;
  }
  async function runQueue(q) {
    if (E.running || Q) return;
    applyEngine();
    Q = Object.assign({ i: 0, results: [] }, q);
    const ok = await E.lock();
    $('rawS').textContent = E.raw ? 'on' : 'off (OS acceleration applies)';
    if (!ok) { Q = null; showMsg('Mouse capture was blocked', 'Click Start again. If it keeps failing, open the page in its own tab or turn off extensions that block pointer lock.'); return; }
    show(null); document.body.classList.add('playing');
    const it = Q.items[0];
    if (it.title) E.waitScreen(it.title, it.sub || '', () => E.start(it.id, it.p)); else E.start(it.id, it.p);
  }
  function quitRun() { E.abort(); Q = null; document.body.classList.remove('playing'); $('hud').hidden = true; show(null); render(); }
  $('resume').onclick = async () => { const ok = await E.lock(); if (ok) { show(null); E.resume(); } };
  $('quit').onclick = quitRun;

  function finishQueue(q) {
    if (q.kind === 'tune') return tuneFinish(q);
    if (q.kind === 'sens') return sensFinish(q);
    if (q.kind === 'arc') return arcFinish(q);
    if (q.kind === 'assess') return assessResult(q);
    if (q.kind === 'single') return singleResult(q.results[0]);
    return planResult(q);
  }

  /* =================== modals =================== */
  function show(id) { for (const m of ['pause', 'result', 'settings', 'lesson', 'heroes']) $(m).hidden = m !== id; }
  function showMsg(t, p) { $('resCard').innerHTML = `<h2>${esc(t)}</h2><p class="muted">${esc(p)}</p><div class="row"><button id="rClose">OK</button></div>`; show('result'); $('rClose').onclick = () => show(null); }
  function pbOf(scn, excludeId) { const xs = Store.sessions.filter(s => s.scn === scn && s.mode !== 'sens' && s.id !== excludeId).map(s => Number(s.score) || 0); return xs.length ? Math.max(...xs) : null; }
  function statsHTML(s) {
    const it = [], add = (v, l) => { if (v != null && !String(v).includes('–')) it.push(`<div><b>${v}</b><span>${l}</span></div>`); };
    const d = SC[s.scn];
    if (!d) return '';
    add(num(s.acc * 100) + '%', 'shots that hit');
    if (s.hs != null) add(num(s.hs) + '%', 'headshots');
    if (s.ttk != null) add(num(s.ttk, 2) + 's', 'time to kill');
    if (s.dpsEff != null && d.type === 'track') add(num(s.dpsEff * 100) + '%', "of your gun's DPS landed");
    if (s.secured != null) add(`${s.secured} / ${s.secured + s.lost}`, 'orbs secured');
    if (d.type === 'click' && s.mtMed != null) add(num(s.mtMed * 1000), 'ms to first hit (median)');
    if (s.tp != null && s.scn !== 'reaction') add(num(s.tp, 2), 'throughput (bits/s)');
    if (s.os != null && d.type === 'click' && s.scn !== 'reaction') add((s.os > 0 ? '+' : '') + num(s.os) + '%', 'overshoot');
    if (s.osSd != null) add('±' + num(s.osSd) + '%', 'flick distance spread');
    if (s.dirErr != null) add(num(s.dirErr) + '°', 'start direction error');
    if (s.subs != null && d.type === 'click') add(num(s.subs, 1), 'corrections / target');
    if (s.dwell != null && d.type === 'click') add(num(s.dwell), 'ms on target before click');
    if (s.pass != null && d.type === 'click' && s.scn !== 'reaction') add(num(s.pass, 2), 'slide-throughs / target');
    if (s.rt != null && s.scn === 'reaction') add(num(s.rt * 1000), 'ms reaction');
    if (s.on != null) add(num(s.on) + '%', 'time on target');
    if (s.lag != null) add(num(s.lag, 1) + '°', 'lag (behind if negative)');
    if (s.rev != null) add(num(s.rev), 'ms to react to a turn');
    if (s.scn === 'teamfight' || s.scn === 'strafe' || s.scn === 'jumper' || s.scn === 'longrange') add(s.hits, 'kills');
    return `<div class="stat">${it.join('')}</div>`;
  }

  function singleResult(s) {
    const pb = pbOf(s.scn, s.id), isPB = pb == null || s.score > pb;
    const ins = insights(s, true), primary = ins.find(i => i.bad);
    const tuneNote = s.tuned ? `<div class="ins"><div><span class="cls">Live tune</span>Your sens is now ${fmtS(cfg.sens * s.tuned)} (${s.tuned >= 1 ? '+' : ''}${num((s.tuned - 1) * 100, 1)}% from ${fmtS(cfg.sens)}). Lock it in from the Sens page.</div></div>` : '';
    const diff = s.adaptive ? `<p class="small">Difficulty now: targets ${num((cfg.diff[s.scn] || {}).size || 1, 2)}× size, speed ${num((cfg.diff[s.scn] || {}).speed || 1, 2)}× (it moves to keep you near 80% success). Score is adjusted for difficulty.</p>` : '';
    const render2 = note => {
      $('resCard').innerHTML = `<div class="row" style="justify-content:space-between"><h2>${esc(sname(s.scn))}</h2>${isPB ? '<span class="pbBadge">Personal best</span>' : `<span class="muted">Best ${pb}</span>`}</div>
        <div class="row" style="align-items:end;gap:14px"><span class="big">${s.score}</span><span class="muted">score</span></div>
        ${note}${primary ? primaryHTML(primary) : ins[0] ? insHTML([ins[0]]) : ''}${tuneNote}
        <details><summary class="muted">All details</summary>${statsHTML(s)}${insHTML(ins.filter(i => i !== primary && i !== (primary ? null : ins[0])))}${traceSVG(s.trace)}${diff}</details>
        <div class="row"><button id="rAgain">Again</button><button class="ghost" id="rCoach">Ask the coach</button><button class="ghost" id="rClose">Close</button></div>`;
      show('result');
      $('rAgain').onclick = () => { show(null); runQueue({ kind: 'single', items: [{ id: s.scn, p: trainP(s.scn) }] }); };
      $('rCoach').onclick = () => { show(null); go('coach'); };
      $('rClose').onclick = () => { show(null); render(); };
    };
    if (cfg.selfChk) askSelfCheck(s, render2); else render2('');
  }
  function planResult(q) {
    const rows = q.results.map(s => { const pb = pbOf(s.scn, s.id); return `<div class="li"><span>${esc(sname(s.scn))} ${pb == null || s.score > pb ? '<span class="pbBadge">PB</span>' : ''}</span><span class="muted">${s.score}</span></div>`; }).join('');
    const ins = q.results.flatMap(s => insights(s)).filter(i => i.bad).sort((a, b) => b.mag - a.mag);
    const uniq = []; for (const i of ins) if (!uniq.some(u => u.k === i.k)) uniq.push(i);
    $('resCard').innerHTML = `<h2>Session done</h2><div class="list">${rows}</div>${primaryHTML(uniq[0])}
      <details><summary class="muted">All details</summary>${insHTML(uniq.slice(1))}</details>
      <p class="small">Drills were interleaved and target sizes varied on purpose: it feels harder now but helps you keep the skill.</p>
      <div class="row"><button id="rCoach">Get coaching</button><button class="ghost" id="rClose">Close</button></div>`;
    show('result');
    $('rCoach').onclick = () => { show(null); go('coach'); };
    $('rClose').onclick = () => { show(null); render(); };
  }
  function assessResult(q) {
    const pr = profile(q.results), weak = pr.dims.filter(d => d.v != null).sort((a, b) => a.v - b.v)[0];
    $('resCard').innerHTML = `<h2>Assessment complete</h2>
      <div class="radarBox"><svg id="radar2" viewBox="0 0 300 300"></svg><div class="overall"><span class="muted">Overall</span><b>${num(pr.overall)}</b><div class="dimList">${pr.dims.map(d => `<div><span>${d.n}</span><b>${num(d.v)}</b></div>`).join('')}</div></div></div>
      ${weak ? `<div class="primary">Lowest skill: <b>${weak.n}</b>. Start a skill arc on it to train it properly.</div>` : ''}
      <div class="row">${weak ? `<button id="rArc">Start ${weak.n} arc</button>` : ''}<button class="ghost" id="rCoach">Get coaching</button><button class="ghost" id="rClose">Close</button></div>`;
    radar($('radar2'), pr.dims);
    show('result');
    if (weak) $('rArc').onclick = () => { show(null); const st = arcSt(weak.k); if (st && st.st !== 'done') { cfg.focus = weak.k; Store.saveCfg(); go('skills'); } else startArc(weak.k); };
    $('rCoach').onclick = () => { show(null); go('coach'); runCoach(false); };
    $('rClose').onclick = () => { show(null); render(); };
  }

  /* =================== charts =================== */
  function radar(svg, dims) {
    const cx = 150, cy = 150, R = 100, n = dims.length, pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
    let h = '';
    for (const f of [0.25, 0.5, 0.75, 1]) h += `<polygon points="${dims.map((d, i) => pt(i, R * f).join(',')).join(' ')}" fill="none" stroke="#49463e"/>`;
    dims.forEach((d, i) => { const [x, y] = pt(i, R); h += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#49463e"/>`; });
    h += `<polygon points="${dims.map((d, i) => pt(i, R * (d.v == null ? 0 : d.v / 100)).join(',')).join(' ')}" fill="rgba(240,163,92,.26)" stroke="#f0a35c" stroke-width="2"/>`;
    dims.forEach((d, i) => { const [x, y] = pt(i, R + 22), anc = x < cx - 10 ? 'end' : x > cx + 10 ? 'start' : 'middle'; h += `<text x="${x}" y="${y + 4}" text-anchor="${anc}" fill="${d.v == null ? '#6f6a5e' : '#e9dfcb'}" font-size="13" font-weight="600" letter-spacing="1" font-family="Bahnschrift, Roboto Condensed, Arial Narrow, sans-serif">${d.n.toUpperCase()}</text>`; });
    svg.setAttribute('viewBox', '-48 -6 396 312'); svg.innerHTML = h;
  }
  function chart(svg, series, o) {
    const W = svg.clientWidth || 300, H = svg.clientHeight || 220, P = { l: 40, r: 10, t: 10, b: 24 };
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const pts = series.flatMap(s => s.pts);
    if (pts.length < 2) { svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="#b8b2a5" font-size="14" font-family="Bahnschrift, Roboto Condensed, Arial Narrow, sans-serif">${esc(o.empty || 'Not enough data yet')}</text>`; return; }
    let x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = o.y0 != null ? o.y0 : Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
    if (o.band) { y0 = Math.min(y0, o.band[0]); y1 = Math.max(y1, o.band[1]); }
    if (x1 === x0) x1 = x0 + 1; if (y1 === y0) y1 = y0 + 1; const yp = (y1 - y0) * 0.08; y1 += yp; if (o.y0 == null) y0 -= yp;
    const X = x => P.l + (x - x0) / (x1 - x0) * (W - P.l - P.r), Y = y => H - P.b - (y - y0) / (y1 - y0) * (H - P.t - P.b);
    let h = '';
    if (o.band) h += `<rect x="${P.l}" y="${Y(o.band[1])}" width="${W - P.l - P.r}" height="${Math.max(0, Y(o.band[0]) - Y(o.band[1]))}" fill="rgba(143,214,148,.12)"/>`;
    for (let i = 0; i <= 3; i++) { const v = y0 + (y1 - y0) * i / 3, y = Y(v); h += `<line x1="${P.l}" x2="${W - P.r}" y1="${y}" y2="${y}" stroke="#49463e"/><text x="${P.l - 6}" y="${y + 4}" text-anchor="end" fill="#b8b2a5" font-size="12" font-family="Bahnschrift, Roboto Condensed, Arial Narrow, sans-serif">${o.yf ? o.yf(v) : Math.round(v)}</text>`; }
    if (o.xl) h += `<text x="${P.l}" y="${H - 6}" fill="#b8b2a5" font-size="12" font-family="Bahnschrift, Roboto Condensed, Arial Narrow, sans-serif">${esc(o.xl[0])}</text><text x="${W - P.r}" y="${H - 6}" text-anchor="end" fill="#b8b2a5" font-size="12" font-family="Bahnschrift, Roboto Condensed, Arial Narrow, sans-serif">${esc(o.xl[1])}</text>`;
    for (const s of series) {
      if (s.line) h += `<polyline fill="none" stroke="${s.c}" stroke-width="2" points="${s.pts.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}"/>`;
      if (s.dots) h += s.pts.map(p => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="${s.r || 3}" fill="${s.c}" opacity="${s.op || 1}"/>`).join('');
    }
    svg.innerHTML = h;
  }

  /* =================== views =================== */
  const TABS = [['home', 'Home', 'site'], ['skills', 'Skills', 'items'], ['train', 'Train', 'aim'], ['assess', 'Assess', 'match'], ['sens', 'Sens', 'move'], ['progress', 'Progress', 'more'], ['coach', 'Coach', 'team']];
  let cur = 'home';
  $('tabs').innerHTML = TABS.map(([k, n, ic], i) => `<button class="item" data-v="${k}" style="--seed:${i * 7 + 3};--tilt:${[-1.2, .9, -.7, 1.1, -1, .8, -1.3][i]}deg"><i style="--pic:url(assets/nav/${ic}.png)"></i><span>${n}</span></button>`).join('');
  $('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.v); });
  function go(v) {
    if (Q) return;
    cur = v;
    for (const [k] of TABS) $('v-' + k).hidden = k !== v;
    for (const b of $('tabs').children) { b.setAttribute('aria-current', b.dataset.v === v ? 'page' : 'false'); b.classList.toggle('on', b.dataset.v === v); }
    papers($('tabs'));
    $('views').scrollTop = 0; render();
  }
  function render() {
    const f = { home: renderHome, skills: renderSkills, train: renderTrain, assess: renderAssess, sens: renderSens, progress: renderProgress, coach: renderCoachView }[cur];
    if (f) f();
  }

  const WARMUP = [{ scenario: 'orbs', runs: 1, cue: 'Loosen up. Stop on the orb, then shoot.' }, { scenario: 'peek', runs: 1, cue: 'One committed flick to the head.' },
    { scenario: 'strafe', runs: 1, cue: 'Match their strafe before adding precision.' }, { scenario: 'headline', runs: 1, cue: 'Crosshair at head height.' }, { scenario: 'jumper', runs: 1, cue: 'React to the jump, not the guess.' }];
  function curPlan() { const c = Store.coach; return c && c.plan && c.plan.items && c.plan.items.length ? c.plan : { title: "Today's warm-up", items: WARMUP }; }
  // Interleave runs (round-robin) and vary target size/distance: contextual interference helps retention.
  function planItems(plan) {
    const lanes = plan.items.map(it => Array.from({ length: it.runs }, () => ({ id: it.scenario, p: trainP(it.scenario, { vary: true }), sub: it.cue })));
    const out = []; let more = true;
    while (more) { more = false; for (const l of lanes) if (l.length) { out.push(l.shift()); more = true; } }
    return out;
  }

  function focusHTML() {
    const k = cfg.focus, st = k && arcSt(k);
    if (!st) {
      const pr = profile(), weak = pr.dims.filter(d => d.v != null).sort((a, b) => a.v - b.v)[0];
      return `<span class="tag">Your focus</span><h3>${weak ? 'Train ' + weak.n.toLowerCase() : 'Find your starting point'}</h3>
        <p class="muted">${weak ? `${weak.n} is your lowest skill (${num(weak.v)}). A skill arc trains it with a baseline, guided practice and a next-day transfer test.` : 'Take the 4-minute assessment to see your six skills, then pick one to train.'}</p>
        <div class="row">${weak ? `<button data-arc="${weak.k}" data-act="start">Start ${weak.n} arc</button>` : '<button id="fAssess">Take assessment</button>'}</div>`;
    }
    const A = arcOf(k), D = dimOf(k), ready = arcReady(st), lock = ready && arcLocked(st);
    const label = { baseline: 'Needs baseline', practice: ready ? (lock ? 'Ready · test unlocks tomorrow' : 'Ready for transfer test') : 'Practising', done: 'Independent' }[st.st] || st.st;
    const btn = st.st === 'baseline' ? `<button data-arc="${k}" data-act="start">Run baseline</button>`
      : st.st === 'done' ? `<button data-v2="skills">Pick next skill</button>`
      : ready && !lock ? `<button data-arc="${k}" data-act="xfer">Take transfer test</button><button class="ghost" data-arc="${k}" data-act="prac">Practice</button>`
      : `<button data-arc="${k}" data-act="prac">Continue practice</button>`;
    return `<span class="tag">Your focus · ${label}</span><h3>${D.n}</h3><p class="muted">${esc(A.goal)}</p>
      <div class="nums"><div><b>${num(st.base)}</b>baseline</div><div><b>${num(st.prevAvg)}</b>last practice</div><div><b>${st.base == null ? '–' : num(arcPass(st))}</b>transfer target</div></div>
      ${pipsHTML(st)}${lock ? '<span class="small">The transfer test waits a day so it measures what you kept overnight.</span>' : ''}
      <div class="row">${btn}</div>`;
  }
  function bindArcButtons(root) {
    root.querySelectorAll('[data-arc]').forEach(b => b.onclick = () => {
      const k = b.dataset.arc, act = b.dataset.act, st = arcSt(k);
      if (act === 'start') { if (st && st.st === 'practice') { cfg.focus = k; Store.saveCfg(); render(); return; } startArc(k); }
      else if (act === 'prac') { cfg.focus = k; Store.saveCfg(); practiceArc(k); }
      else if (act === 'xfer') transferArc(k);
      else if (act === 'focus') { cfg.focus = k; Store.saveCfg(); render(); }
      else if (act === 'reopen' && st) { st.st = 'practice'; cfg.focus = k; Store.saveCfg(); render(); }
    });
    root.querySelectorAll('[data-v2]').forEach(b => b.onclick = () => go(b.dataset.v2));
  }

  function heroCard() {
    const h = heroOf(cfg.hero), el = $('heroCard');
    el.style.backgroundImage = 'url(assets/ui/full-skyline.jpg)';
    if (!h) { el.innerHTML = '<div class="copy"><p class="muted">Loading heroes…</p></div>'; return; }
    const g = h.gun, sps = g.burst > 1 ? g.burst / (g.cycle + (g.burst - 1) * g.ibt) : 1 / g.cycle;
    el.innerHTML = `<div class="rings"></div><img class="who" src="assets/art/${esc(h.id)}.webp" alt=""><div class="copy"><span class="tag">Your hero</span><img class="logo" src="assets/names/${esc(h.id)}.svg" alt="${esc(h.name)}"><span class="gun">${esc(g.name || 'Primary weapon')}</span>
      <div class="gunStats"><span><b>${num(sps * 60)}</b> shots/min</span><span><b>${g.clip}</b> magazine</span><span><b>${num(g.dmg, 1)}${g.pellets > 1 ? ' ×' + g.pellets : ''}</b> damage</span><span><b>${num(g.reload, 2)}s</b> reload</span><span><b>${num(g.speed)}</b> m/s bullets</span><span><b>×${num(g.crit, 2)}</b> headshot</span></div>
      <div class="row"><button class="ghost sm" id="heroPick">Change hero</button></div></div>`;
    $('heroPick').onclick = openHeroes;
  }
  function openHeroes() {
    $('plates').innerHTML = HEROES.map(h => `<button class="plate${h.id === cfg.hero ? ' on' : ''}" data-h="${esc(h.id)}" style="background-image:url(assets/plates/${esc(h.id)}.jpg)" aria-label="${esc(h.name)}"><span>${esc(h.name)}</span></button>`).join('');
    show('heroes');
  }
  $('plates').addEventListener('click', e => {
    const b = e.target.closest('[data-h]'); if (!b) return;
    cfg.hero = b.dataset.h; Store.saveCfg(); applyEngine();
    const h = heroOf(cfg.hero); if (cfg.snd && h && h.voice) { try { const a = new Audio(`assets/voice/${h.id}.mp3`); a.volume = 0.6; a.play().catch(() => {}); } catch (x) {} }
    show(null); render();
  });
  $('heroX').onclick = () => show(null);
  function renderHome() {
    heroCard();
    $('focusPanel').innerHTML = focusHTML(); bindArcButtons($('focusPanel'));
    const fa = $('fAssess'); if (fa) fa.onclick = startAssess;
    const pr = profile();
    radar($('radar'), pr.dims);
    $('overall').textContent = num(pr.overall);
    $('dimList').innerHTML = pr.dims.map(d => `<div><span>${d.n}</span><b>${num(d.v)}</b></div>`).join('');
    const counts = pr.dims.filter(d => d.v != null).map(d => d.nRuns), nMin = counts.length ? Math.min(...counts) : 0;
    $('profNote').textContent = pr.overall == null ? 'Take the assessment to build your profile.' : `Skill estimate from your last ${nMin < 5 ? nMin + '–5' : '5'} runs per skill. Rough scale, not compared with other players. Small changes are noise.`;
    const plan = curPlan(), isCoach = plan.items !== WARMUP;
    $('planT').textContent = isCoach ? (plan.title || 'Coach plan') : "Today's warm-up";
    $('planSub').textContent = isCoach ? `From your ${Store.coach.ai ? 'AI coach' : 'built-in analysis'} · ${day(Store.coach.ts || Date.now())}. Runs are interleaved.` : 'Five drills, about 3 minutes, interleaved.';
    $('plan').innerHTML = plan.items.map((it, i) => `<div class="pi"><span class="n">${i + 1}</span><div><b>${esc(sname(it.scenario))}</b><div class="cue">${esc(it.cue || '')}</div></div><span class="muted">×${Number(it.runs) || 1}</span></div>`).join('');
    const ss = Store.sessions, days = [...new Set(ss.map(s => new Date(s.ts).toDateString()))];
    let streak = 0; { const d = new Date(); if (!days.includes(d.toDateString())) d.setDate(d.getDate() - 1); while (days.includes(d.toDateString())) { streak++; d.setDate(d.getDate() - 1); } }
    $('glance').innerHTML = `<span>Activity, not skill:</span><span><b>${ss.length}</b> runs</span><span><b>${Math.round(ss.reduce((a, s) => a + (s.dur || 0), 0) / 60)}</b> min</span><span><b>${streak}</b> day streak</span>
      <span>Setup: <b>${Math.round(cfg.sens * cfg.dpi)}</b> eDPI · <b>${num(curCm(), 1)}</b> cm/360</span>`;
    $('recent').innerHTML = ss.length ? ss.slice(-6).reverse().map(s => `<div class="li"><span>${esc(sname(s.scn))}${s.mode !== 'train' ? ` <span class="small">${esc(s.mode)}</span>` : ''}</span><span class="muted">${Number(s.score) || 0} · ${day(s.ts)}</span></div>`).join('') : '<p class="muted">No runs yet.</p>';
  }
  $('planGo').onclick = () => runQueue({ kind: 'plan', items: planItems(curPlan()) });

  function renderSkills() {
    const pr = profile();
    $('arcs').innerHTML = ARCS.map(A => {
      const st = arcSt(A.k), D = dimOf(A.k), now = (pr.dims.find(d => d.k === A.k) || {}).v, isF = cfg.focus === A.k;
      let chip = '<span class="st">Not started</span>', btn = `<button class="sm" data-arc="${A.k}" data-act="start">Start arc</button>`, why = '';
      if (st) {
        if (st.st === 'baseline') { chip = '<span class="st">Needs baseline</span>'; btn = `<button class="sm" data-arc="${A.k}" data-act="start">Run baseline</button>`; }
        else if (st.st === 'practice') {
          const ready = arcReady(st), lock = arcLocked(st);
          chip = `<span class="st ${ready ? 'transfer' : 'practice'}">${ready ? 'Ready for transfer test' : 'Practising'}</span>`;
          btn = ready && !lock ? `<button class="sm" data-arc="${A.k}" data-act="xfer">Transfer test</button><button class="sm ghost" data-arc="${A.k}" data-act="prac">Practice</button>` : `<button class="sm" data-arc="${A.k}" data-act="prac">Practice</button>`;
          if (ready && lock) why = '<span class="small">Transfer test unlocks tomorrow: it checks what you kept overnight.</span>';
        } else if (st.st === 'done') { chip = '<span class="st done">Independent</span>'; btn = `<button class="sm ghost" data-arc="${A.k}" data-act="reopen">Reopen</button>`; }
        if (!isF && st.st !== 'done') btn += `<button class="sm ghost" data-arc="${A.k}" data-act="focus">Make focus</button>`;
      }
      return `<div class="arc ${isF ? 'on' : ''}"><h3>${D.n}</h3>${chip}<p>${esc(A.goal)}</p>
        <div class="nums"><div><b>${num(st ? st.base : null)}</b>baseline</div><div><b>${num(now)}</b>current</div><div><b>${st && st.base != null ? num(arcPass(st)) : '–'}</b>target</div></div>
        <div>${st ? pipsHTML(st) : `<span class="small">Transfer test: ${esc(A.xn)}</span>`}${why}</div>
        <div class="row">${btn}</div></div>`;
    }).join('');
    bindArcButtons($('arcs'));
    $('ladder').innerHTML = HELP.map((h, i) => `<div><b>${i} · ${h}</b>${HELPD[i]}</div>`).join('');
  }

  function renderTrain() {
    $('adaptive').checked = !!cfg.adaptive;
    $('cards').innerHTML = Object.values(SC).map(d => {
      const pb = pbOf(d.id), runs = Store.sessions.filter(s => s.scn === d.id).length, df = cfg.diff[d.id];
      const lvl = cfg.adaptive && df ? (d.type === 'track' ? `speed ${num(df.speed, 2)}×` : `size ${num(df.size, 2)}×`) : '';
      return `<div class="card"><i class="ico" style="--pic:url(assets/nav/${d.icon}.png)"></i><h3>${d.name}</h3><span class="tag">${d.cat}</span><p>${d.desc}</p>
        <div class="foot"><div class="pb"><b>${pb == null ? '–' : pb}</b>best · ${runs} runs${lvl ? ' · ' + lvl : ''}</div><button class="sm" data-play="${d.id}">Play</button></div></div>`;
    }).join('');
  }
  $('cards').addEventListener('click', e => { const b = e.target.closest('[data-play]'); if (b) runQueue({ kind: 'single', items: [{ id: b.dataset.play, p: trainP(b.dataset.play) }] }); });
  $('adaptive').addEventListener('change', () => { cfg.adaptive = $('adaptive').checked; Store.saveCfg(); renderTrain(); });

  const ASSESS = [['peek', { count: 15 }], ['orbs', { count: 15 }], ['headline', { count: 10 }], ['reaction', { count: 8 }], ['strafe', { dur: 20 }], ['jumper', { dur: 20 }], ['teamfight', { dur: 20 }]];
  function startAssess() {
    const grp = uid();
    runQueue({ kind: 'assess', items: ASSESS.map(([id, x], i) => ({ id, p: Object.assign({ mode: 'assess', grp, adaptive: false, size: 1, speed: 1 }, x), title: i ? 'Next: ' + sname(id) : '', sub: `${i + 1} of ${ASSESS.length} · ${SC[id].desc}` })) });
  }
  $('assessGo').onclick = startAssess; $('assessGo2').onclick = startAssess;
  function renderAssess() {
    const grps = [...new Set(Store.sessions.filter(s => s.mode === 'assess' && s.grp).map(s => s.grp))];
    if (!grps.length) { $('assessOut').innerHTML = ''; return; }
    const hist = grps.map(g => { const ss = Store.sessions.filter(s => s.grp === g); return { ts: ss[0].ts, pr: profile(ss) }; });
    const last = hist[hist.length - 1];
    $('assessOut').innerHTML = `<div class="panel"><h3>Latest · ${day(last.ts)}</h3><div class="radarBox"><svg id="radar3" viewBox="0 0 300 300"></svg><div class="overall"><span class="muted">Overall</span><b>${num(last.pr.overall)}</b></div></div></div>
      <div class="panel"><h3>Skill detail</h3><div class="list">${last.pr.dims.map(d => `<div class="li"><span>${d.n}<br><span class="small">${d.why}</span></span><b>${num(d.v)}</b></div>`).join('')}</div></div>
      <div class="panel"><h3>History</h3><div class="list">${hist.slice().reverse().map(h => `<div class="li"><span>${day(h.ts)}</span><span class="muted">overall ${num(h.pr.overall)} · ${h.pr.dims.map(d => d.n.slice(0, 4) + ' ' + num(d.v)).join(' · ')}</span></div>`).join('')}</div></div>`;
    radar($('radar3'), last.pr.dims);
  }

  /* ---------- sens finder ---------- */
  const RANGE = { wide: [0.6, 0.775, 1, 1.29, 1.667], narrow: [0.8, 0.894, 1, 1.118, 1.25] };
  const SLEN = { quick: { f: 8, m: 6, t: 8 }, standard: { f: 12, m: 8, t: 12 }, thorough: { f: 18, m: 12, t: 16 } };
  function startSens() {
    const fac = RANGE[$('sRange').value].slice(), L = SLEN[$('sLen').value];
    for (let i = fac.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [fac[i], fac[j]] = [fac[j], fac[i]]; }
    const items = [];
    fac.forEach((f, k) => {
      const p = { mode: 'sens', sensMult: f, adaptive: false, size: 1, speed: 1 };
      items.push({ id: 'peek', p: Object.assign({ count: L.f }, p), title: `Sens test ${k + 1} of ${fac.length}`, sub: 'Sensitivity hidden · peeks, orbs, jump and dash' });
      items.push({ id: 'orbs', p: Object.assign({ count: L.m }, p) });
      items.push({ id: 'jumper', p: Object.assign({ dur: L.t }, p) });
    });
    runQueue({ kind: 'sens', items, base: cfg.sens });
  }
  $('sensGo').onclick = startSens;
  function fitQ(xs, ys) {
    const s = k => xs.reduce((a, x) => a + x ** k, 0), sy = k => xs.reduce((a, x, i) => a + x ** k * ys[i], 0);
    const A = [[s(4), s(3), s(2), sy(2)], [s(3), s(2), s(1), sy(1)], [s(2), s(1), xs.length, sy(0)]];
    for (let i = 0; i < 3; i++) {
      let p = i; for (let k = i + 1; k < 3; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
      [A[i], A[p]] = [A[p], A[i]]; if (Math.abs(A[i][i]) < 1e-12) return null;
      for (let k = 0; k < 3; k++) if (k !== i) { const m = A[k][i] / A[i][i]; for (let j = i; j < 4; j++) A[k][j] -= m * A[i][j]; }
    }
    return A.map((r, i) => r[3] / r[i]);
  }
  function fitL(xs, ys) { const mx = avg(xs), my = avg(ys); let sxy = 0, sxx = 0; xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; }); if (!sxx) return null; const d = sxy / sxx; return [my - d * mx, d]; }
  function sensFinish(q) {
    const facs = [...new Set(q.results.map(s => s.sensMult))].sort((a, b) => a - b);
    const bl = facs.map(f => {
      const g = q.results.filter(s => s.sensMult === f), fl = g.find(s => s.scn === 'peek') || {}, mi = g.find(s => s.scn === 'orbs') || {}, re = g.find(s => s.scn === 'jumper') || {};
      return { f, sens: q.base * f, tp: fl.tp || 0, O: fl.os || 0, subs: avg([fl.subs, mi.subs].filter(v => v != null)) || 0, mt: mi.mt || 0, on: re.on || 0 };
    });
    const mF = avg(bl.map(b => b.tp)), mM = avg(bl.map(b => (b.mt ? 1 / b.mt : 0))), mT = avg(bl.map(b => b.on)), rel = (v, m) => (m ? v / m : 0);
    for (const b of bl) b.S = 100 * (0.4 * rel(b.tp, mF) + 0.25 * rel(b.mt ? 1 / b.mt : 0, mM) + 0.35 * rel(b.on, mT));
    const xs = bl.map(b => Math.log(b.f)), lo = xs[0], hi = xs[xs.length - 1];
    let bi = 0; bl.forEach((b, i) => { if (b.S > bl[bi].S) bi = i; });
    const qf = fitQ(xs, bl.map(b => b.S));
    let xp = qf && qf[0] < 0 ? -qf[1] / (2 * qf[0]) : xs[bi];
    const edge = xp <= lo + 0.02 || xp >= hi - 0.02; xp = clamp(xp, lo - 0.12, hi + 0.12);
    const L = fitL(xs, bl.map(b => b.O)), xn = L && L[1] > 0 ? clamp(-L[0] / L[1], lo - 0.12, hi + 0.12) : null;
    const xr = xn == null ? xp : 0.7 * xp + 0.3 * xn, rec = q.base * Math.exp(xr), y = yawOf(cfg.game);
    const r = { id: uid(), ts: Date.now(), game: cfg.game, dpi: cfg.dpi, base: q.base, yaw: y, rec, cm: cm360(rec, y, cfg.dpi), peak: q.base * Math.exp(xp), neutral: xn == null ? null : q.base * Math.exp(xn), edge,
      blocks: bl.map(b => ({ f: b.f, sens: b.sens, S: +b.S.toFixed(1), O: +b.O.toFixed(1), tp: +b.tp.toFixed(2), subs: +b.subs.toFixed(2), mt: +b.mt.toFixed(3), on: +b.on.toFixed(1) })) };
    Store.addSens(r);
    $('resCard').innerHTML = sensHTML(r, true);
    show('result'); bindSensBtns(r);
  }
  function sensHTML(r, modal) {
    if (r.kind === 'tune') return tuneHTML(r, false);
    const bl = (Array.isArray(r.blocks) ? r.blocks : []), maxS = Math.max(1, ...bl.map(b => b.S)), best = bl.reduce((a, b) => (b.S > (a ? a.S : -1) ? b : a), null);
    const note = r.edge ? `Your best score sat at the ${r.peak > r.base ? 'high' : 'low'} edge of the range. Refine around the result to check further out.`
      : r.neutral != null ? `Score peak ≈ ${fmtS(r.peak)}. Overshoot balances out ≈ ${fmtS(r.neutral)}. The pick blends both, leaning on score.` : `Score peak ≈ ${fmtS(r.peak)}. Overshoot didn't trend with sensitivity this run, so the pick is score only.`;
    const lowB = bl[0], highB = bl[bl.length - 1];
    const why = lowB && highB && highB.subs != null && highB.subs > (lowB.subs || 0) + 0.3 ? `At your highest test sens you made ${num(highB.subs, 1)} corrections per target vs ${num(lowB.subs, 1)} at the lowest: the speed/precision trade-off research predicts.` : '';
    const band = r.cm < 20 || r.cm > 80 ? `Note: ${num(r.cm, 1)} cm/360 is outside the 20–80 cm range one study (13 players) found best. Use it as a warning, not a rule.` : '';
    const conv = GAMES.filter(g => g.yaw && g.id !== r.game).map(g => `<span>${g.n} <b>${fmtS(r.rec * r.yaw / g.yaw)}</b></span>`).join(' · ');
    return `<h2>${modal ? 'Your sensitivity: ' : ''}${fmtS(r.rec)} <span class="muted" style="font-size:16px">${esc(gameOf(r.game).n)} · ${Number(r.dpi)} DPI · ${day(r.ts)}</span></h2>
      <div class="stat"><div><b style="color:var(--acc)">${Math.round(r.rec * r.dpi)}</b><span>eDPI</span></div><div><b>${num(r.cm, 1)}</b><span>cm/360</span></div><div><b>${num(r.cm / 2.54, 1)}</b><span>in/360</span></div></div>
      <div class="ins"><div>${esc(note)}</div>${why ? `<div>${esc(why)}</div>` : ''}${band ? `<div class="bad">${esc(band)}</div>` : ''}</div>
      <div class="bars">${bl.map(b => `<div class="br"><span><b>${fmtS(b.sens)}</b></span><div class="bt"><div class="bf ${b === best ? 'hot' : ''}" style="width:${clamp(b.S / maxS * 100, 6, 100)}%"></div></div><span class="small">${b.O > 0 ? '+' : ''}${num(b.O)}% · ${num(b.tp, 1)} b/s</span></div>`).join('')}</div>
      <p class="small">Bars: combined score (peek throughput 40%, orb speed 25%, jump-and-dash tracking 35%). Right: overshoot and throughput. One test is noisy; repeat on another day. Same cm/360 elsewhere: ${conv}</p>
      ${modal ? `<div class="row"><button id="sRefine">Refine around ${fmtS(r.rec)}</button><button class="ghost" id="sUse">Use as my sens</button><button class="ghost" id="sClose">Close</button></div>` : ''}`;
  }
  function bindSensBtns(r) {
    $('sRefine').onclick = () => { cfg.sens = +r.rec.toFixed(4); Store.saveCfg(); applyEngine(); $('sRange').value = 'narrow'; show(null); startSens(); };
    $('sUse').onclick = () => { cfg.sens = +r.rec.toFixed(4); Store.saveCfg(); applyEngine(); show(null); go('sens'); };
    $('sClose').onclick = () => { show(null); go('sens'); };
  }
  function startTune() {
    const n = 16, p = { mode: 'sens', adaptive: false, size: 1, speed: 1, sensMult: 1 };
    const items = [['peek', n], ['orbs', n], ['headline', 12], ['peek', n], ['orbs', n], ['headline', 12]].map(([id, c], i) => ({ id, p: Object.assign({ count: c }, p), title: i ? 'Next: ' + sname(id) : 'Live tune', sub: i ? 'Your sens keeps adjusting quietly between targets' : 'Your sens will shift a little between targets. Play normally.' }));
    runQueue({ kind: 'tune', items, base: cfg.sens, tuner: newTuner(1) });
  }
  $('tuneGo').onclick = startTune;
  $('tuneTrain').addEventListener('change', () => { cfg.tuneTrain = $('tuneTrain').checked; if (cfg.tuneTrain && !cfg.tune) cfg.tune = newTuner(1); Store.saveCfg(); renderSens(); });
  function tuneFinish(q) {
    const T = q.tuner, est = tuneEst(T), rec = q.base * est, y = yawOf(cfg.game);
    const r = { id: uid(), ts: Date.now(), kind: 'tune', game: cfg.game, dpi: cfg.dpi, base: q.base, yaw: y, rec, cm: cm360(rec, y, cfg.dpi), settled: tuneDone(T) && T.revs.length >= 2,
      revs: T.revs.map(v => +v.toFixed(4)), path: T.path, why: T.why, n: T.n };
    Store.addSens(r);
    $('resCard').innerHTML = tuneHTML(r, true); show('result'); drawTune(r, $('tuneChart'));
    $('tUse').onclick = () => { cfg.sens = +r.rec.toFixed(4); Store.saveCfg(); applyEngine(); show(null); go('sens'); };
    $('tAgain').onclick = () => { cfg.sens = +r.rec.toFixed(4); Store.saveCfg(); applyEngine(); show(null); startTune(); };
    $('tClose').onclick = () => { show(null); go('sens'); };
  }
  function drawTune(r, svg) {
    if (!svg || !Array.isArray(r.path)) return;
    chart(svg, [{ pts: r.path.map(p => [+p[0], r.base * +p[1]]), c: '#f0a35c', line: 1, dots: 1 }], { yf: v => fmtS(v), empty: 'Not enough flicks to tune', xl: ['start', `${Number(r.n) || 0} flicks`], band: [r.rec * 0.995, r.rec * 1.005] });
  }
  function tuneHTML(r, modal) {
    const ch = (r.rec / r.base - 1) * 100, w = r.why || {};
    const band = r.cm < 20 || r.cm > 80 ? `<div class="bad">${num(r.cm, 1)} cm/360 is outside the 20–80 cm range one study (13 players) found best. A warning, not a rule.</div>` : '';
    return `<h2>${modal ? 'Tuned sens: ' : 'Live tune: '}${fmtS(r.rec)} <span class="muted" style="font-size:16px">${esc(gameOf(r.game).n)} · ${Number(r.dpi)} DPI · ${day(r.ts)}</span></h2>
      <div class="stat"><div><b style="color:var(--orange)">${Math.round(r.rec * r.dpi)}</b><span>eDPI</span></div><div><b>${num(r.cm, 1)}</b><span>cm/360</span></div><div><b>${ch >= 0 ? '+' : ''}${num(ch, 1)}%</b><span>vs ${fmtS(r.base)}</span></div></div>
      <div class="ins"><div>${r.settled ? `Settled after ${Number(r.n) || 0} flicks and ${(r.revs || []).length} direction flips; the result averages the last flip points.` : `Didn't fully settle in ${Number(r.n) || 0} flicks. Run it again from this value to narrow it down.`}</div>
        <div>Moved down ${Number(w.over) || 0}× for overshooting and ${Number(w.subs) || 0}× for too many corrections. Moved up ${Number(w.short) || 0}× for stopping short and ${Number(w.slow) || 0}× for slow arrival.</div>${band}</div>
      <svg class="chart" id="${modal ? 'tuneChart' : 'tuneChart2'}" role="img" aria-label="Sensitivity over the session"></svg>
      <p class="small">Line = your sens after each group of 4 flicks. Green band = the result.</p>
      ${modal ? `<div class="row"><button id="tUse">Use ${fmtS(r.rec)}</button><button class="ghost" id="tAgain">Tune again from here</button><button class="ghost" id="tClose">Close</button></div>` : ''}`;
  }
  function renderSens() {
    $('tuneTrain').checked = !!cfg.tuneTrain;
    if (cfg.tuneTrain && cfg.tune) {
      const m = cfg.tune.mult, ns = cfg.sens * m;
      $('tuneOut').innerHTML = `<div class="ins"><div>Training is fine-tuning your sens: now <b>${fmtS(ns)}</b> (${Math.round(ns * cfg.dpi)} eDPI, ${m >= 1 ? '+' : ''}${num((m - 1) * 100, 1)}% from ${fmtS(cfg.sens)}) after ${Number(cfg.tune.n) || 0} flicks.</div></div>
        <div class="row"><button class="sm" id="tLock">Lock in ${fmtS(ns)}</button><button class="ghost sm" id="tReset">Reset drift</button></div>`;
      $('tLock').onclick = () => { cfg.sens = +ns.toFixed(4); cfg.tune = newTuner(1); Store.saveCfg(); applyEngine(); renderSens(); };
      $('tReset').onclick = () => { cfg.tune = newTuner(1); Store.saveCfg(); renderSens(); };
    } else $('tuneOut').innerHTML = '';
    const y = yawOf(cfg.game);
    $('sensNow').textContent = `Testing around ${fmtS(cfg.sens)} (${Math.round(cfg.sens * cfg.dpi)} eDPI, ${num(curCm(), 1)} cm/360). Change in ⚙.`;
    const mine = Store.sens.filter(r => r.dpi === cfg.dpi && r.game === cfg.game);
    if (!Store.sens.length) { $('sensOut').innerHTML = ''; return; }
    let agg = '';
    if (mine.length >= 2) {
      const last3 = mine.slice(-3), cm = avg(last3.map(r => r.cm)), s = 360 / (cm / 2.54 * cfg.dpi) / y, spread = sd(last3.map(r => r.cm));
      agg = `<div class="panel"><h3>Your settled sens</h3><div class="stat"><div><b style="color:var(--acc)">${fmtS(s)}</b><span>average of last ${last3.length} tests</span></div><div><b>${Math.round(s * cfg.dpi)}</b><span>eDPI</span></div><div><b>${num(cm, 1)}</b><span>cm/360 (±${num(spread, 1)})</span></div></div><button class="ghost sm" id="sUseAgg">Use ${fmtS(s)}</button></div>`;
      setTimeout(() => { const b = $('sUseAgg'); if (b) b.onclick = () => { cfg.sens = +s.toFixed(4); Store.saveCfg(); applyEngine(); renderSens(); }; });
    }
    const last = Store.sens[Store.sens.length - 1];
    setTimeout(() => drawTune(last, $('tuneChart2')));
    $('sensOut').innerHTML = agg + `<div class="panel">${sensHTML(last, false)}</div>` +
      `<div class="panel"><h3>All tests</h3><div class="list">${Store.sens.slice().reverse().map(r => `<div class="li"><span>${day(r.ts)} · ${esc(gameOf(r.game).n)} · ${r.kind === 'tune' ? 'live tune' : 'blind test'}</span><span class="muted">${fmtS(Number(r.rec))} @ ${Number(r.dpi)} · ${Math.round(r.rec * r.dpi)} eDPI · ${num(r.cm, 1)} cm</span></div>`).join('')}</div></div>`;
  }

  /* ---------- progress ---------- */
  function renderProgress() {
    const used = Object.values(SC).filter(d => Store.sessions.some(s => s.scn === d.id && s.mode !== 'sens'));
    const sel = $('pScn'), keep = sel.value;
    sel.innerHTML = used.length ? used.map(d => `<option value="${d.id}">${d.name}</option>`).join('') : '<option value="">No runs yet</option>';
    if (used.some(d => d.id === keep)) sel.value = keep;
    const ss = Store.sessions.filter(s => s.scn === sel.value && s.mode !== 'sens').slice(-60), sc = ss.map(s => Number(s.score) || 0);
    const recent = sc.slice(-10), spread = sd(recent), mid = avg(recent);
    chart($('pLine'), [{ pts: sc.map((v, i) => [i, v]), c: '#f0a35c', line: 1, dots: 1 }], { empty: 'Play a scenario twice to see a trend', xl: ss.length ? [day(ss[0].ts), day(ss[ss.length - 1].ts)] : null, band: spread != null && recent.length >= 4 ? [mid - spread, mid + spread] : null });
    if (sc.length >= 6) {
      const prevSet = sc.slice(-10, -5).length ? sc.slice(-10, -5) : sc.slice(0, -5), a = avg(prevSet), b = avg(sc.slice(-5)), dlt = b - a;
      const real = spread != null && Math.abs(dlt) > spread;
      $('pLineNote').textContent = `Last 5 avg ${Math.round(b)} vs previous ${Math.round(a)} (${dlt >= 0 ? '+' : ''}${Math.round(dlt)}). Run-to-run spread ±${Math.round(spread || 0)} (green band). ${real ? (dlt > 0 ? 'That gain is bigger than the noise.' : 'That drop is bigger than the noise; check fatigue or setup.') : 'Within noise: not a real change yet.'}`;
    } else $('pLineNote').textContent = sc.length ? 'Need 6+ runs before a trend means anything. Early runs include getting used to the drill.' : '';
    const D = deep();
    const fitLine = D.a != null ? (() => { const xs = D.pts.map(p => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs); return [{ pts: [[x0, D.a + D.b * x0], [x1, D.a + D.b * x1]], c: '#8fd694', line: 1 }]; })() : [];
    chart($('pFitts'), [{ pts: D.pts.slice(-400), c: '#f0a35c', dots: 1, r: 2.5, op: 0.5 }].concat(fitLine), { empty: 'Play click scenarios to fill this in', yf: v => v.toFixed(1) + 's', y0: 0, xl: ['easy (low ID)', 'hard (high ID)'] });
    $('pFittsNote').textContent = D.a != null ? `Each dot is one target. Throughput ${D.tp.toFixed(2)} bits/s; slope ${Math.round(D.b * 1000)} ms per bit (lower = hard targets cost you less). Across ${D.n} targets: ${num(D.dwell)} ms on target before clicking, ${num(D.pass, 2)} slide-throughs per target, ${num(D.dirErr)}° start direction error.` : 'Each dot will be one target: time to hit against difficulty.';
    const maxMt = Math.max(0.001, ...D.dir.map(d => d.mt || 0), ...D.bins.map(d => d.mt || 0));
    const bars = rows => rows.map(d => `<div class="br"><span>${d.k}<br><span class="small">${d.n} hits</span></span><div class="bt"><div class="bf ${d.mt && d.mt === Math.max(...rows.map(x => x.mt || 0)) ? 'hot' : ''}" style="width:${d.mt ? clamp(d.mt / maxMt * 100, 4, 100) : 0}%"></div></div><span class="small">${d.mt ? Math.round(d.mt * 1000) + ' ms' : '–'}<br>${d.os != null ? (d.os > 0 ? '+' : '') + Math.round(d.os) + '%' : ''}</span></div>`).join('');
    $('pDir').innerHTML = bars(D.dir); $('pDist').innerHTML = bars(D.bins);
    $('pPB').innerHTML = '<thead><tr><th>Scenario</th><th class="num">Best</th><th class="num">Last 5 avg</th><th class="num">Spread</th><th class="num">Runs</th></tr></thead><tbody>' +
      Object.values(SC).map(d => { const xs = Store.sessions.filter(s => s.scn === d.id && s.mode !== 'sens').map(s => Number(s.score) || 0); return `<tr><td>${d.name}</td><td class="num">${xs.length ? Math.max(...xs) : '–'}</td><td class="num">${xs.length ? Math.round(avg(xs.slice(-5))) : '–'}</td><td class="num">${xs.length >= 4 ? '±' + Math.round(sd(xs.slice(-10))) : '–'}</td><td class="num">${xs.length}</td></tr>`; }).join('') + '</tbody>';
  }
  $('pScn').addEventListener('change', renderProgress);
  const navRO = new ResizeObserver(() => { $('stage').style.setProperty('--navh', $('nav').offsetHeight + 'px'); papers($('tabs')); });
  navRO.observe($('nav'));
  const chartRO = new ResizeObserver(() => { if (cur === 'progress' && !Q) renderProgress(); });
  chartRO.observe($('pLine'));

  /* =================== coach =================== */
  let sample = null, sampleOff = false, chatTurns = [], chatCtl = null;
  const SCN_LIST = Object.values(SC).map(d => `${d.id}: ${d.name} [${d.cat}] ${d.desc}`).join('\n');
  function coachData() {
    const pr = profile(), D = deep();
    const r = v => (v == null || !isFinite(v) ? null : +(+v).toFixed(3));
    const recent = Store.sessions.filter(s => s.mode !== 'sens').slice(-24).map(s => ({ scn: s.scn, mode: s.mode, date: day(s.ts), score: s.score, acc: r(s.acc), mt: r(s.mt), tp: r(s.tp), os: r(s.os), osSd: r(s.osSd), dirErr: r(s.dirErr), subs: r(s.subs), eff: r(s.eff), dwell: r(s.dwell), pass: r(s.pass), cspd: r(s.cspd), rt: r(s.rt), near: r(s.near), cv: r(s.cv), on: r(s.on), lag: r(s.lag), rev: r(s.rev), fs: s.fs, size: s.size, speed: s.speed, adaptive: s.adaptive, varied: s.vary }));
    const trend = Object.values(SC).map(d => { const xs = Store.sessions.filter(s => s.scn === d.id && s.mode !== 'sens').map(s => s.score); return xs.length >= 4 ? { scn: d.id, runs: xs.length, first3: Math.round(avg(xs.slice(0, 3))), last3: Math.round(avg(xs.slice(-3))), spread: Math.round(sd(xs.slice(-10)) || 0) } : null; }).filter(Boolean);
    const sens = Store.sens.slice(-3).map(x => ({ kind: x.kind || 'blind test', date: day(x.ts), game: x.game, dpi: x.dpi, tested_around: r(x.base), recommended: r(x.rec), cm360: r(x.cm), score_peak: r(x.peak), overshoot_neutral: r(x.neutral), at_edge: x.edge, blocks: x.blocks }));
    const arcs = Object.fromEntries(ARCS.map(A => { const st = arcSt(A.k); return [A.k, st ? { status: st.st, baseline: r(st.base), last_practice: r(st.prevAvg), help_level: st.help, sessions: st.sessions, transfer_fails: st.xferFails } : null]; }));
    const hh = heroOf(cfg.hero);
    return { settings: { game: gameOf(cfg.game).n, dpi: cfg.dpi, sens: cfg.sens, eDPI: Math.round(cfg.sens * cfg.dpi), cm360: r(curCm()), fov: cfg.fov, raw_input: E.raw, live_tune_in_training: !!cfg.tuneTrain },
      hero: hh ? { name: hh.name, gun: hh.gun } : null,
      profile: Object.fromEntries(pr.dims.map(d => [d.n, d.v == null ? null : Math.round(d.v)])), overall: pr.overall == null ? null : Math.round(pr.overall),
      fitts: { throughput: r(D.tp), intercept_s: r(D.a), slope_s_per_bit: r(D.b), targets: D.n, dwell_ms: r(D.dwell), slide_throughs_per_target: r(D.pass), start_dir_err_deg: r(D.dirErr) },
      by_direction: D.dir.map(d => ({ dir: d.k, n: d.n, mt: r(d.mt), os: r(d.os) })), by_distance: D.bins.map(d => ({ bin: d.k, n: d.n, mt: r(d.mt), os: r(d.os) })),
      skill_arcs: arcs, focus_arc: cfg.focus, self_check_accuracy: calibRate(), trends: trend, recent_runs: recent, sens_tests: sens, total_runs: Store.sessions.length };
  }
  const GLOSSARY = `Context: Deadlock (Valve's third-person hero shooter). Drills shoot the player's chosen hero gun with real fire rate, magazine, reload, projectile speed, falloff and headshot multiplier against strafing/jumping/dashing hero dummies, soul orbs and trooper lanes. acc = share of shots that hit. hs = headshot share of hits. ttk = time to kill a hero. dpsEff = share of the gun's paper DPS actually landed. offFire = share of firing time spent off target. travel = ms for bullets to reach the target. Metric glossary: tp = Fitts throughput bits/s (rough: 3 casual, 4-5 solid, 6+ excellent). os = overshoot % at end of first flick movement (+ past, - short). osSd = spread of os (distance consistency). dirErr = degrees the first movement starts off the target direction (planning). subs = corrective movements per target. eff = path straightness 0-1. mt = s per target. dwell = ms on target before clicking. pass = times the crosshair slid through a target without clicking, per target (most common miss type in aim research). cspd = view speed at click (high = firing while moving). rt = reaction onset s. near = share of misses that were near-misses. cv = time variation. on = % on target tracking. lag = deg, negative = behind. rev = ms to react to a reversal. fs = false starts. size/speed = adaptive difficulty multipliers. varied = randomised target size/distance. Profile 0-100 is uncalibrated. self_check_accuracy = how often the player correctly predicted their own main error (monitoring). skill_arcs: status baseline/practice/done, help_level 0-5 (0 none, 1 self-check, 2 focus cue, 3 easier targets, 4 concept card, 5 path replay).`;
  const RUNG = `Coaching method (Rung): diagnose before correcting; classify each problem as Setup (sens/raw input), Timing (click window, dwell), Planning (start direction, path, tracking lag), Judgment (speed vs accuracy balance), Consistency (spread), Monitoring (player misreads own errors), Transfer (good at drill, fails variant) or Repeated. Give the least help that restores progress. Prefer one focused fix over many. Research priorities: click timing and corrections are where practice gains come from; direction consistency predicts speed; interleaved varied practice helps retention; feedback after every shot can create dependency. Only claim a trend if it exceeds the run spread.`;
  function coachPrompt(data) {
    return `You are an expert Deadlock aim coach. Diagnose this player's aim from the telemetry and build a focused plan. Cite their numbers; avoid generic advice; say when data is thin and what to play to get more.

${RUNG}

${GLOSSARY}

Available scenarios (use only these ids in the plan):
${SCN_LIST}

PLAYER DATA (JSON):
${JSON.stringify(data)}

Reply with only JSON in exactly this shape:
{"headline":"one sentence, biggest takeaway","summary":"2-3 sentences","strengths":["short point"],"diagnosis":[{"class":"Setup|Timing|Planning|Judgment|Consistency|Monitoring|Transfer|Repeated","area":"Flicking|Precision|Tracking|Reactivity|Switching|Control|Sensitivity","finding":"your read of the problem","evidence":"the measured numbers","fix":"one specific thing to do"}],"self_check":"one question the player should answer for themselves during the next session","focus_arc":"flick|prec|track|react|switch|ctrl","sens":{"verdict":"keep|lower|raise|test","note":"one or two sentences"},"plan":{"title":"short name","items":[{"scenario":"id","runs":2,"cue":"focus, under 12 words"}]},"recheck":"when and what to re-test"}
Give 2-4 diagnosis items, 4-7 plan items totalling 10-20 minutes (each run is 20-40 s), runs 1-4. Order the plan so different scenarios alternate.`;
  }
  function validate(c) {
    if (!c || typeof c !== 'object') throw { code: 'invalid_json' };
    const str = v => (v == null ? '' : String(v)).slice(0, 600);
    const items = (c.plan && Array.isArray(c.plan.items) ? c.plan.items : []).filter(i => i && SC[i.scenario]).slice(0, 8).map(i => ({ scenario: i.scenario, runs: clamp(Math.round(+i.runs || 1), 1, 4), cue: str(i.cue).slice(0, 120) }));
    return { headline: str(c.headline), summary: str(c.summary), strengths: (Array.isArray(c.strengths) ? c.strengths : []).slice(0, 5).map(str),
      diagnosis: (Array.isArray(c.diagnosis) ? c.diagnosis : []).slice(0, 5).map(d => ({ cls: str(d && d.class).slice(0, 20), area: str(d && d.area), finding: str(d && d.finding), evidence: str(d && d.evidence), fix: str(d && d.fix) })),
      self_check: str(c.self_check), focus_arc: ARCS.some(a => a.k === c.focus_arc) ? c.focus_arc : null,
      sens: { verdict: ['keep', 'lower', 'raise', 'test'].includes(c.sens && c.sens.verdict) ? c.sens.verdict : 'test', note: str(c.sens && c.sens.note) },
      plan: { title: str(c.plan && c.plan.title).slice(0, 60) || 'Coach plan', items: items.length ? items : WARMUP }, recheck: str(c.recheck) };
  }
  function localCoach() {
    const pr = profile(), D = deep(), have = pr.dims.filter(d => d.v != null).sort((a, b) => a.v - b.v);
    const MAP = { flick: ['peek', 'headline'], prec: ['orbs', 'longrange'], track: ['strafe'], react: ['reaction', 'jumper'], switch: ['teamfight', 'peek'], ctrl: ['headline', 'orbs'] };
    const weak = have.slice(0, 2), strong = have.slice(2).slice(-2).reverse();
    const diagnosis = [];
    const recentIns = Store.sessions.filter(s => s.mode !== 'sens').slice(-8).flatMap(s => rawInsights(s)).filter(i => i.bad);
    const counts = {}; for (const i of recentIns) { counts[i.k] = counts[i.k] || { i, n: 0 }; counts[i.k].n++; }
    Object.values(counts).sort((a, b) => b.n - a.n).slice(0, 2).forEach(({ i, n }) => diagnosis.push({ cls: n >= 3 ? 'Repeated' : i.cls, area: '', finding: i.t, evidence: `Showed up in ${n} of your last 8 runs.`, fix: '' }));
    for (const s of setupInsights()) diagnosis.push({ cls: 'Setup', area: 'Sensitivity', finding: s.t, evidence: '', fix: '' });
    if (weak[0]) diagnosis.push({ cls: 'Planning', area: weak[0].n, finding: `${weak[0].n} is your lowest skill (${Math.round(weak[0].v)}/100).`, evidence: `Based on ${weak[0].why}.`, fix: `Start the ${weak[0].n} skill arc.` });
    const ls = Store.sens[Store.sens.length - 1];
    let verdict = 'test', note = 'Run the sensitivity finder to check your sens.';
    if (ls) { const r = ls.rec / cfg.sens; verdict = r > 1.08 ? 'raise' : r < 0.92 ? 'lower' : 'keep'; note = `Your last sens test pointed to ${fmtS(ls.rec)} (you use ${fmtS(cfg.sens)}).`; }
    const items = [{ scenario: 'orbs', runs: 1, cue: 'Warm up, smooth not fast.' }];
    for (const d of weak) for (const s of MAP[d.k]) items.push({ scenario: s, runs: 2, cue: arcOf(d.k).cue });
    if (strong[0]) items.push({ scenario: MAP[strong[0].k][0], runs: 1, cue: 'Maintain your strength.' });
    const sc = calibRate();
    return { headline: weak.length ? `Biggest gain available: ${weak[0].n.toLowerCase()}.` : 'Take the assessment so there is something to analyse.',
      summary: have.length ? `Strongest: ${strong.map(d => d.n).join(', ') || '–'}. Weakest: ${weak.map(d => d.n).join(', ')}. ${D.tp ? `Flick throughput ${D.tp.toFixed(2)} bits/s.` : ''}${sc != null ? ` You read your own errors correctly ${Math.round(sc * 100)}% of the time.` : ''}` : 'Not enough runs yet.',
      strengths: strong.map(d => `${d.n} ${Math.round(d.v)}/100`), diagnosis: diagnosis.slice(0, 4), self_check: 'After each run: did your misses come from the movement or from the click?', focus_arc: weak[0] ? weak[0].k : null,
      sens: { verdict, note }, plan: { title: 'Weak-spot session', items: have.length ? items : WARMUP }, recheck: 'Re-take the assessment in about a week.', ai: false, ts: Date.now(), runs: Store.sessions.length };
  }
  async function runCoach(fresh) {
    if (!Store.sessions.filter(s => s.mode !== 'sens').length) { $('coachStatus').textContent = 'Play the assessment or a few scenarios first.'; return; }
    if (!sample || sampleOff) { const c = localCoach(); Store.setCoach(c); renderCoach(c); $('coachStatus').textContent = sampleOff ? 'AI coach unavailable here, showing built-in analysis.' : 'Built-in analysis (AI coach not available in this view).'; return; }
    $('coachGo').disabled = true; $('coachAgain').disabled = true; $('coachStatus').textContent = 'Thinking… this can take up to a minute.';
    try {
      const opts = { modelTier: 'default' }; if (fresh) opts.cache = false;
      const c = validate(await sample.json(coachPrompt(coachData()), opts));
      c.ai = true; c.ts = Date.now(); c.runs = Store.sessions.length; Store.setCoach(c); renderCoach(c); $('coachStatus').textContent = ''; chatTurns = []; $('chat').innerHTML = '';
    } catch (e) {
      const code = e && e.code;
      if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(code)) { sampleOff = true; const c = localCoach(); Store.setCoach(c); renderCoach(c); $('coachStatus').textContent = 'AI coach not allowed here, showing built-in analysis.'; }
      else if (code === 'rate_limited') $('coachStatus').textContent = 'Claude usage limit reached for now. Try again later.';
      else if (code === 'cancelled') $('coachStatus').textContent = '';
      else $('coachStatus').textContent = "The coach reply didn't come through. Try Regenerate.";
    } finally { $('coachGo').disabled = false; $('coachAgain').disabled = false; renderCoachView(); }
  }
  $('coachGo').onclick = () => runCoach(false);
  $('coachAgain').onclick = () => runCoach(true);
  function renderCoach(c) {
    if (!c) { $('coachOut').innerHTML = ''; return; }
    const V = { keep: 'Keep your sens', lower: 'Try a lower sens', raise: 'Try a higher sens', test: 'Test your sens' };
    const fa = c.focus_arc && arcOf(c.focus_arc), plan = c.plan || { title: 'Plan', items: WARMUP };
    $('coachOut').innerHTML = `<div class="panel" style="grid-column:1/-1"><span class="small">${c.ai ? 'AI coach' : 'Built-in analysis'} · ${day(c.ts || Date.now())}${c.runs ? ` · based on ${Number(c.runs)} runs` : ''}</span><h3 id="coachHead">${esc(c.headline)}</h3><p class="lead">${esc(c.summary)}</p>
        ${c.strengths && c.strengths.length ? `<div class="row">${c.strengths.map(s => `<span class="chip on">${esc(s)}</span>`).join('')}</div>` : ''}
        ${c.self_check ? `<div class="question"><span class="tag">Ask yourself during the next session</span><b>${esc(c.self_check)}</b></div>` : ''}</div>
      <div class="panel"><h3>Diagnosis</h3><div class="diag">${(c.diagnosis || []).map(d => `<div class="dg"><span class="small">${esc(d.cls || '')}${d.area ? ' · ' + esc(d.area) : ''}</span><b>${esc(d.finding)}</b>${d.evidence ? `<span class="ev">Measured: ${esc(d.evidence)}</span>` : ''}${d.fix ? `<span class="fx">${esc(d.fix)}</span>` : ''}</div>`).join('')}</div>
        <p class="small">"Measured" lines come from your telemetry. The bold read and the fix are ${c.ai ? "the AI coach's interpretation" : 'rule-based'}.</p></div>
      <div class="panel"><h3>${esc(plan.title)}</h3><div class="plan">${plan.items.map((it, i) => `<div class="pi"><span class="n">${i + 1}</span><div><b>${esc(sname(it.scenario))}</b><div class="cue">${esc(it.cue)}</div></div><span class="muted">×${Number(it.runs) || 1}</span></div>`).join('')}</div>
        <div class="row"><button id="coachRun">Run this plan</button>${fa ? `<button class="ghost" id="coachArc">Make ${dimOf(fa.k).n} my focus</button>` : ''}</div>
        <div class="dg" style="border-color:var(--ok)"><span class="small">Sensitivity</span><b>${V[c.sens && c.sens.verdict] || 'Test your sens'}</b><span class="ev">${esc(c.sens && c.sens.note)}</span></div>
        ${c.recheck ? `<p class="small">${esc(c.recheck)}</p>` : ''}</div>`;
    $('coachRun').onclick = () => runQueue({ kind: 'plan', items: planItems(plan) });
    if (fa) $('coachArc').onclick = () => { cfg.focus = fa.k; Store.saveCfg(); if (!arcSt(fa.k)) startArc(fa.k); else go('skills'); };
  }
  function renderCoachView() {
    $('coachAgain').hidden = !(Store.coach && Store.coach.ai && sample && !sampleOff);
    $('coachGo').textContent = sample && !sampleOff ? 'Analyze my aim' : 'Analyze my aim (built-in)';
    renderCoach(Store.coach);
    $('chatBox').hidden = !(sample && !sampleOff && Store.coach && Store.coach.ai);
  }
  function bubble(text, me) { const d = document.createElement('div'); d.className = 'msg' + (me ? ' me' : ''); d.textContent = text; $('chat').append(d); return d; }
  $('chatF').addEventListener('submit', async e => {
    e.preventDefault();
    const q = $('chatIn').value.trim(); if (!q || !sample || chatCtl) return;
    $('chatIn').value = ''; bubble(q, true); chatTurns.push({ role: 'user', content: q });
    const out = bubble('Thinking…');
    const rules = `You are this player's Deadlock aim coach. Answer using their data. Be concise (under 150 words), specific, plain text without markdown headings.
${RUNG}
Teaching style: when the player asks how to fix something, first ask one short diagnostic question that makes them look at their own data or feel (for example "on your misses, did the crosshair pass the target or stop short?"), unless they ask for the direct answer or have already answered. Then give the smallest useful fix. Never pile on several fixes at once.
You may recommend scenarios from this list by name:\n${SCN_LIST}\n\n${GLOSSARY}\n\nYour last analysis: ${JSON.stringify(Store.coach)}\n\nPLAYER DATA: ${JSON.stringify(coachData())}`;
    chatCtl = new AbortController();
    try {
      const { text } = await sample([{ role: 'user', content: rules }, ...chatTurns.slice(-10)], { cache: false, signal: chatCtl.signal, onText: ({ text }) => { out.textContent = text; } });
      chatTurns.push({ role: 'assistant', content: text });
    } catch (err) {
      out.textContent = (err && err.text) || (err && err.code === 'rate_limited' ? 'Usage limit reached for now.' : 'No reply came through. Try again.');
      chatTurns.pop();
    } finally { chatCtl = null; }
  });

  /* =================== settings =================== */
  $('game').innerHTML = GAMES.map(g => `<option value="${g.id}">${g.n}</option>`).join('');
  const SETF = ['dpi', 'game', 'sens', 'fov', 'custom', 'xhair', 'xc', 'tc'], SETB = ['snd', 'hudLite', 'selfChk'];
  function fillSettings() {
    for (const k of SETF) $(k).value = cfg[k];
    for (const k of SETB) $(k).checked = !!cfg[k];
    $('customL').hidden = cfg.game !== 'custom'; setRead();
    $('rawS').textContent = E.raw == null ? 'tested on first run' : E.raw ? 'on' : 'off (OS acceleration applies)';
  }
  function setRead() { const fl = $('fovL'); if (fl && fl.firstChild) fl.firstChild.textContent = gameOf(cfg.game).src ? 'FOV (game setting)' : 'Horizontal FOV'; const c = curCm(); $('setRead').textContent = `eDPI ${Math.round(cfg.sens * cfg.dpi)} · ${c.toFixed(1)} cm/360 · ${(c / 2.54).toFixed(1)} in/360${c < 20 || c > 80 ? ' · outside the 20–80 cm/360 range one study found best' : ''}`; }
  function readSettings() {
    cfg.dpi = clamp(+$('dpi').value || 800, 100, 32000); cfg.sens = Math.max(0.0001, +$('sens').value || 0.4); cfg.fov = clamp(+$('fov').value || 100, 60, 130);
    cfg.custom = Math.max(0.0001, +$('custom').value || 0.022); cfg.xhair = $('xhair').value; cfg.xc = $('xc').value; cfg.tc = $('tc').value;
    for (const k of SETB) cfg[k] = $(k).checked;
  }
  for (const k of SETF.concat(SETB)) $(k).addEventListener('input', () => {
    if (k === 'game') { const oldY = yawOf(cfg.game); readSettings(); cfg.game = $('game').value; cfg.sens = +(cfg.sens * oldY / yawOf(cfg.game)).toFixed(4); cfg.fov = gameOf(cfg.game).fov; fillSettings(); }
    else readSettings();
    $('customL').hidden = cfg.game !== 'custom'; setRead(); Store.saveCfg(); applyEngine();
  });
  $('gear').onclick = () => { if (Q) return; fillSettings(); $('dataNote').textContent = ''; $('resetData').textContent = 'Reset all data'; show('settings'); };
  $('setDone').onclick = () => { show(null); render(); };
  $('copyData').onclick = async () => { try { await navigator.clipboard.writeText(JSON.stringify({ cfg, sessions: Store.sessions, sens: Store.sens, coach: Store.coach })); $('dataNote').textContent = 'Copied to clipboard.'; } catch (e) { $('dataNote').textContent = 'Copy was blocked by the browser.'; } };
  $('resetData').onclick = async () => {
    const b = $('resetData');
    if (b.textContent !== 'Click again to erase everything') { b.textContent = 'Click again to erase everything'; $('dataNote').textContent = 'This deletes every run, sens test, skill arc and coach plan, here and in sync. It cannot be undone.'; return; }
    b.disabled = true; await Store.wipe(); b.disabled = false; b.textContent = 'Reset all data'; $('dataNote').textContent = 'All data erased.'; render();
  };

  /* =================== boot =================== */
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ view: cur }));
  function boot(d) {
    Store.loadLocal();
    if (!cfg.arcs || typeof cfg.arcs !== 'object') cfg.arcs = {}; if (!Array.isArray(cfg.calib)) cfg.calib = [];
    $('scene').style.backgroundImage = 'url(assets/ui/full-plaza.jpg)';
    applyEngine();
    go(d && TABS.some(t => t[0] === d.view) ? d.view : 'home');
    fetch('heroes.json').then(r => r.json()).then(h => { if (Array.isArray(h)) { HEROES = h; if (!HEROES.some(x => x.id === cfg.hero)) cfg.hero = 'inferno'; applyEngine(); if (!Q) render(); } }).catch(() => {});
    Store.initCloud();
    if (window.claude && window.claude.use) window.claude.use('sample').then(s => { sample = s; if (cur === 'coach') renderCoachView(); });
  }
  if (hot && hot.ready) hot.ready(boot); else boot((hot && hot.data) || {});
}
