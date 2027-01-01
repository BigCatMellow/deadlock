// Deadlock Aim Coach app: hero + gun, analytics, the coach program (one habit at a time, Five-A stages, retention checks, sens lock), storage/sync, sens tools, AI coach.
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
  const NOFORM = ['contrast', 'support'];               // deliberately altered runs: kept out of scores, profile and habit detection
  const formal = s => s.mode !== 'sens' && !NOFORM.includes(s.ctx);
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
    hudLite: false, selfChk: false, calib: [], prog: null };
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
      this.sessions = []; this.sens = []; this.coach = null; cfg.diff = {}; cfg.prog = {}; cfg.calib = []; cfg.tune = null;
      this.saveLocal(); this.lset('dac.coach', null); this.saveCfg();
    }
  };
  function sync(t, on) { const c = $('sync'); c.textContent = t; c.classList.toggle('on', !!on); }

  /* =================== analytics =================== */
  // compact rec: [mt, d, w, os, lat, subs, miss, rt, eff, ang, fail, dwellMs, pass, dirErr, clickSpeed]
  function analyze(out) {
    const d = SC[out.id], p = out.p;
    const all = out.recs, ok = all.filter(r => !r.fail);
    const s = { id: uid(), ts: Date.now(), scn: out.id, mode: p.mode || 'train', ctx: p.ctx || null, aw: p.aw == null ? null : p.aw, grp: p.grp || null, adaptive: !!p.adaptive,
      size: +(+p.size).toFixed(3), speed: +(+p.speed).toFixed(3), distMul: p.distMul || 1, vary: !!p.vary, sensMult: p.sensMult || 1, sens: +(cfg.sens * (p.sensMult || 1)).toFixed(4),
      game: cfg.game, dpi: cfg.dpi, hero: cfg.hero, dur: +out.c.toFixed(2), hits: out.kills.length, shots: out.shots, miss: out.shots - out.shotHit, to: out.to, fs: out.fs };
    s.acc = out.shots ? out.shotHit / out.shots : 0;
    s.hs = out.pelHit >= 3 ? out.pelHead / out.pelHit * 100 : null;
    const ttk = out.kills.filter(k => k.kind === 'hero').map(k => k.ttk); s.ttk = ttk.length ? avg(ttk) : null;
    s.dps = out.c > 0 ? out.dmg / out.c : 0; s.dpsEff = out.gunDps ? s.dps / out.gunDps : null;
    if (out.lane) { s.secured = out.lane.secured; s.lost = out.lane.lost; s.lastHits = out.lane.last; }
    if (out.timing) { const T = out.timing; s.timing = { n: T.hit + T.slow + T.missed + Math.max(0, T.early - (T.hit - T.clean)), hit: T.hit, clean: T.clean, early: T.early, slow: T.slow, missed: T.missed, avg: T.hit ? +(T.sum / T.hit).toFixed(3) : null }; }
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
    if (d.id === 'orbtime') { const T = s.timing; return T && T.n ? Math.round(100 * (T.clean + (T.hit - T.clean) / 2) / T.n) : 0; } // out of 100; half for a hit that started too early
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
  function mean2(...v) { const a = v.filter(x => x != null && isFinite(x)); return a.length ? avg(a) : null; }
  function profile(pool) {
    pool = pool || Store.sessions.filter(formal);
    const dims = DIMS.map(D => {
      const vals = pool.filter(s => D.from.includes(s.scn)).slice(-5).map(D.f).filter(v => v != null && isFinite(v));
      return { k: D.k, n: D.n, why: D.why, v: vals.length ? avg(vals) : null, nRuns: vals.length };
    });
    const have = dims.filter(d => d.v != null);
    return { dims, overall: have.length >= 3 ? avg(have.map(d => d.v)) : null };
  }

  /* ---------- diagnosis (Rung error classes) ---------- */
  // Each insight: {k key, cls class, bad, mag severity, t text, rep repeated}
  // The timing drill's one piece of advice: the most common thing that went wrong.
  function timingTip(T) {
    const most = Math.max(T.early, T.slow, T.missed);
    if (T.clean >= T.n * 0.85) return { k: 'good-time', cls: 'Strength', mag: 0, bad: 0, t: `${T.clean} of ${T.n} orbs hit inside the window, ${num(T.avg, 2)} s after they lit up. Great timing.` };
    const t = most === T.early ? `You shot too early at ${T.early} of ${T.n} orbs. Get on the orb while it is dim, hold your fire, and shoot when it lights up.`
      : most === T.slow ? `${T.slow} of ${T.n} orbs were gone before you shot. Move to the orb while it is still dim, so you are already on it when it lights up.`
        : `Your timing was fine, but ${T.missed} of ${T.n} orbs were missed. Follow the orb upward while it is dim, then shoot.`;
    return { k: 'time', cls: 'Timing', mag: 3, bad: 1, t };
  }
  function rawInsights(s) {
    if (s.scn === 'orbtime') return s.timing && s.timing.n ? [timingTip(s.timing)] : [];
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
    if (s.offFire != null && s.offFire > 0.45) add('spray', 'Judgment', (s.offFire - 0.45) * 8, `You held fire while off target ${num(s.offFire * 100)}% of the time. Shoot when you're on them.`);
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
    const prev = Store.sessions.filter(x => x.scn === s.scn && x.id !== s.id && x.ts <= s.ts && formal(x)).slice(-3);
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
    return Store.sessions.filter(s => formal(s) && SC[s.scn] && SC[s.scn].type === 'click' && s.scn !== 'reaction' && !SC[s.scn].free && Array.isArray(s.recs))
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

  /* =================== the coach program =================== */
  // The coach decides every session. One habit at a time goes through the Five-A stages (Carson & Collins 2011):
  // spot it, feel it (do it wrong on purpose), fix it (slow, supported, explicit), make it automatic (normal, mixed, one cue,
  // less feedback), prove it (pressure, cold start, tired finish). Then it is held and re-checked after a week and a month.
  // Sens is settled first and then left alone: changes that look temporary are kept worse (Huang & Shadmehr 2009).
  // Thresholds below are guesses (ASSUMED), tuned to the metrics this app measures.
  const DAY = 864e5;
  const sg = v => (v > 0 ? '+' : '');
  const FLAWS = [
    { k: 'pass', n: 'Sliding through targets', w: 1.3, scn: ['orbs', 'peek', 'headline'], m: s => s.pass, band: [0, 0.2], sc: 0.15, fmt: v => `${num(v, 2)} slide-throughs per target`, goal: 'at most 0.2 per target',
      habit: 'Your crosshair crosses targets without you firing, then has to come back.', why: 'Missing the moment you are on the target was the most common miss type in a study of aim trainer players.',
      aware: [{ t: 'Slide through on purpose', sub: 'Swipe across every target without shooting, then come back and shoot.', chk: v => v > 0.5 }, { t: 'Stop dead first', sub: 'Come to a full stop on every target before you fire.', chk: v => v < 0.25 }],
      fix: 'Make the stop part of the movement: slow down into the target, then fire.', auto: 'Arrive, stop, shoot.' },
    { k: 'subs', n: 'Too many corrections', w: 1.2, scn: ['peek', 'orbs', 'headline'], m: s => s.subs, band: [0, 1.6], sc: 0.4, fmt: v => `${num(v, 1)} corrections per target`, goal: 'about one flick and one small correction',
      habit: 'You reach targets in several small nudges instead of one flick.', why: 'Fewer corrections were where most practice gains came from in aim research.',
      aware: [{ t: 'Many small moves', sub: 'Reach every target in lots of little nudges. Notice how slow it feels.', chk: v => v > 2.2 }, { t: 'One move only', sub: 'One flick per target and no corrections, even if you miss.', chk: v => v < 1.4 }],
      fix: 'One flick that gets close, then one small correction. Never three.', auto: 'Flick, adjust, shoot.' },
    { k: 'over', n: 'Overshooting', w: 1.1, scn: ['peek', 'headline', 'orbs'], m: s => s.os, band: [-10, 8], sc: 6, fmt: v => `${sg(v)}${num(v)}% overshoot`, goal: 'between −10% and +8%',
      habit: 'Your flicks fly past the target and have to come back.', why: 'Overshoot adds a correction to every flick, and corrections cost time.',
      aware: [{ t: 'Overshoot on purpose', sub: 'Fly past every target, then come back. Learn what too far feels like.', chk: v => v > 14 }, { t: 'Stop short on purpose', sub: 'Stop before every target, then creep on. Learn what too short feels like.', chk: v => v < -6 }],
      fix: 'Brake at the end of the flick. Start fast, finish slow.', auto: 'Smooth flick, quiet stop.' },
    { k: 'short', n: 'Stopping short', w: 1.1, scn: ['peek', 'headline', 'orbs'], m: s => s.os, band: [-8, 10], sc: 6, fmt: v => `${sg(v)}${num(v)}% overshoot`, goal: 'between −8% and +10%',
      habit: 'Your first movement stops before the target and you creep the rest of the way.', why: 'Stopping short turns one movement into two.',
      aware: [{ t: 'Stop short on purpose', sub: 'Stop well before every target, then creep on.', chk: v => v < -15 }, { t: 'Overshoot on purpose', sub: 'Fly past every target, then come back.', chk: v => v > 6 }],
      fix: 'Commit to the full distance. Let the first movement reach the target.', auto: 'One full flick.' },
    { k: 'dir', n: 'Starting in the wrong direction', w: 1.1, scn: ['peek', 'orbs', 'teamfight'], m: s => s.dirErr, band: [0, 9], sc: 4, fmt: v => `${num(v)}° start-direction error`, goal: 'under 9°',
      habit: 'Your first movement heads off-line and curves toward the target.', why: 'How consistently you start in the right direction predicted speed best in aim research.',
      aware: [{ t: 'Curve on purpose', sub: 'Swing a wide arc to every target instead of a straight line.', chk: v => v > 16 }, { t: 'Eyes first, straight line', sub: 'Look at the target, then move in a dead straight line.', chk: v => v < 10 }],
      fix: 'Eyes on the target before your hand moves, then a straight line.', auto: 'Look, then go.' },
    { k: 'dwell', n: 'Waiting on the target', w: 1.0, scn: ['orbs', 'peek'], m: s => s.dwell, band: [0, 150], sc: 40, fmt: v => `${num(v)} ms on target before firing`, goal: 'under 150 ms',
      habit: 'You get on the target and then wait before you fire.', why: 'Time spent waiting on the target shrank a lot with practice in aim research.',
      aware: [{ t: 'Wait on purpose', sub: 'Sit on every target for a full beat before you fire.', chk: v => v > 240 }, { t: 'Fire on arrival', sub: 'Fire the moment the crosshair touches the target, even if some miss.', chk: v => v < 130 }],
      fix: 'Fire as soon as you are on the target. Trust it.', auto: 'On it, fire.' },
    { k: 'acc', n: 'Firing before you are on target', w: 1.0, scn: ['orbs', 'peek'], m: s => s.acc, band: [0.55, 1], sc: 0.1, fmt: v => `${num(v * 100)}% of shots hit`, goal: 'at least 55% of shots',
      habit: 'You start firing while the crosshair is still moving onto the target.', why: 'Shots fired on the way in mostly miss.',
      aware: [{ t: 'Fire early on purpose', sub: 'Start shooting while you are still moving onto every target.', chk: v => v < 0.45 }, { t: 'Only fire when still', sub: 'Hold fire until the crosshair is still on the target.', chk: v => v > 0.6 }],
      fix: 'Fire when you are on them, not on the way.', auto: 'Settle, then fire.' },
    { k: 'spray', n: 'Firing while off target', w: 1.0, scn: ['strafe', 'jumper'], m: s => s.offFire, band: [0, 0.3], sc: 0.1, fmt: v => `${num(v * 100)}% of firing time off target`, goal: 'under 30%',
      habit: 'You keep the trigger held while your crosshair is off the hero.', why: 'In a real fight, missed bullets empty your gun sooner.',
      aware: [{ t: 'Hold fire the whole time', sub: 'Keep the trigger down even when you are off them.', chk: v => v > 0.45 }, { t: 'Fire only when on', sub: 'Let go whenever your crosshair leaves the hero.', chk: v => v < 0.3 }],
      fix: 'The trigger follows the crosshair: on them, fire; off them, stop.', auto: 'On them, fire.' },
    { k: 'hs', n: 'Body shots', w: 1.0, scn: ['peek', 'strafe', 'jumper'], m: s => s.hs, band: [25, 100], sc: 8, fmt: v => `${num(v)}% headshots`, goal: 'at least 25% headshots',
      habit: 'Your crosshair sits at body height, so heads only get hit by luck.', why: 'Heads take extra damage with every gun in Deadlock.',
      aware: [{ t: 'Body only', sub: 'Aim at the chest on purpose. Notice where your crosshair sits.', chk: v => v < 12 }, { t: 'Head only', sub: 'Every shot at the head, even if it costs some hits.', chk: v => v > 28 }],
      fix: 'Crosshair at head height before they appear; only small vertical moves.', auto: 'Head height.' },
    { k: 'lag', n: 'Trailing behind', w: 1.0, scn: ['strafe', 'jumper', 'longrange'], m: s => s.lag, band: [-0.35, 0.5], sc: 0.3, fmt: v => `${num(v, 1)}° behind (negative) or ahead`, goal: 'within about a third of a degree',
      habit: 'While tracking, your crosshair stays behind the hero.', why: 'Tracking is speed matching: behind means bullets land where they were.',
      aware: [{ t: 'Trail on purpose', sub: 'Stay a little behind them the whole time.', chk: v => v < -0.7 }, { t: 'Lead on purpose', sub: 'Stay a little ahead of them the whole time.', chk: v => v > 0.3 }],
      fix: 'Match their speed first, then sit on them.', auto: 'Move with them.' },
    { k: 'rev', n: 'Late on direction changes', w: 0.9, scn: ['strafe', 'jumper'], m: s => s.rev, band: [0, 230], sc: 40, fmt: v => `${num(v)} ms to follow a turn`, goal: 'under 230 ms',
      habit: 'When a hero reverses, you keep going for too long before following.', why: 'ADAD strafes reverse fast; every late reaction is time off target.',
      aware: [{ t: 'Guess the turns', sub: 'Try to predict each direction change before it happens.' }, { t: 'React only', sub: 'Never guess: wait to see the turn, then follow.' }],
      fix: 'Watch their body, not where they are heading.', auto: 'See it, follow it.' },
    { k: 'osSd', n: 'Uneven flicks', w: 0.9, scn: ['peek', 'headline', 'orbs'], m: s => s.osSd, band: [0, 28], sc: 8, fmt: v => `±${num(v)}% flick distance spread`, goal: 'under ±28%',
      habit: 'The same flick lands in a different place each time.', why: 'Consistent movements are what make aim predictable under pressure.',
      aware: [{ t: 'Wild on purpose', sub: 'Make every flick a different speed. Exaggerate it.', chk: v => v > 38 }, { t: 'Same motion every time', sub: 'Same speed and same stop on every flick.', chk: v => v < 30 }],
      fix: 'Same distance, same motion. Pick a rhythm and keep it.', auto: 'Same flick.' },
    { k: 'vert', n: 'Drifting off head height', w: 0.9, scn: ['headline'], m: s => s.lat, band: [0, 14], sc: 4, fmt: v => `${num(v)}% vertical drift`, goal: 'under 14%',
      habit: 'Your flicks wander up and down instead of staying at head height.', why: 'Vertical drift adds a second correction to every flick.',
      aware: [{ t: 'Drift on purpose', sub: 'Let your flicks wander up and down.', chk: v => v > 20 }, { t: 'Flat line', sub: 'Keep the crosshair glued to head height and move only sideways.', chk: v => v < 15 }],
      fix: 'Lock head height; your flicks are sideways moves.', auto: 'Head line.' },
    { k: 'slow', n: 'Playing too safe', w: 0.8, scn: ['orbs', 'peek'], m: s => s.mt, ok2: s => s.acc >= 0.75, band: [0, 0.85], sc: 0.15, fmt: v => `${num(v * 1000)} ms per target`, goal: 'under 850 ms while still hitting 75%',
      habit: 'You hit nearly everything but take your time on every target.', why: 'Never missing in practice means you are not pushing your speed.',
      aware: [{ t: 'Slow on purpose', sub: 'Take your time on every target. Note the pace.', chk: v => v > 0.9 }, { t: 'Too fast on purpose', sub: 'Go so fast that you miss some.', chk: v => v < 0.75 }],
      fix: 'Push your pace until about one in ten misses.', auto: 'Quick and clean.' }
  ];
  const flawOf = k => FLAWS.find(f => f.k === k);
  const STAGES = [
    ['spot', 'Spot', 'Found in your recent runs.'],
    ['aware', 'Feel it', 'Do the habit on purpose, then its opposite, so you can feel the difference.'],
    ['adjust', 'Fix it', 'Practise the new version on easier targets while thinking about it.'],
    ['auto', 'Automatic', 'Normal targets, mixed drills, one short cue and less feedback, so it runs without thinking.'],
    ['assure', 'Prove it', 'Pressure runs, a cold start and a tired finish. It has to hold in all three.'],
    ['hold', 'Holding', 'Checked again after a week and a month.']
  ];
  const stageIx = k => STAGES.findIndex(s => s[0] === k);
  const stageN = k => (STAGES[stageIx(k)] || [, k])[1];
  const fval = (F, s) => { if (!F || !s || !F.scn.includes(s.scn) || s.mode === 'sens') return null; const v = F.m(s); return v == null || !isFinite(v) ? null : v; };
  const fok = (F, v, s) => v != null && v >= F.band[0] && v <= F.band[1] && (!F.ok2 || !s || F.ok2(s));
  const fgap = (F, v) => (v == null ? null : (v < F.band[0] ? F.band[0] - v : v > F.band[1] ? v - F.band[1] : 0) / F.sc);
  function prog() {
    if (!cfg.prog || typeof cfg.prog !== 'object') cfg.prog = {};
    const P = cfg.prog;
    P.n = P.n || 0; P.hold = P.hold || {}; P.parked = P.parked || {}; P.queue = P.queue || []; P.log = P.log || [];
    return P;
  }
  const formalPool = n => Store.sessions.filter(s => formal(s) && !(SC[s.scn] && SC[s.scn].free)).slice(-(n || 12));
  // Spot: the habit that repeats most, weighted by how big it is and by how much it matters.
  function rankFlaws() {
    const P = prog(), pool = formalPool(12), now = Date.now();
    const out = [];
    for (const F of FLAWS) {
      const rel = pool.filter(s => F.scn.includes(s.scn)); if (rel.length < 2) continue;
      const hits = rel.map(s => rawInsights(s).find(i => i.k === F.k && i.bad)).filter(Boolean);
      const vals = rel.map(s => fval(F, s)).filter(v => v != null);
      out.push({ F, n: hits.length, of: rel.length, score: hits.reduce((a, i) => a + i.mag, 0) * F.w, base: vals.length ? avg(vals.slice(-5)) : null,
        parked: P.parked[F.k] && now - P.parked[F.k] < 3 * DAY, held: !!P.hold[F.k] });
    }
    return out.sort((a, b) => b.score - a.score);
  }
  function pickFlaw() {
    const P = prog();
    const q = P.queue.find(k => flawOf(k));
    if (q) { const r = rankFlaws().find(x => x.F.k === q) || {}; return P.hold[q] ? { F: flawOf(q), reopen: true } : { F: flawOf(q), n: r.n || 0, of: r.of || 0, base: r.base == null ? null : r.base }; }
    const best = rankFlaws().find(r => r.n >= 2 && !r.parked && !r.held && r.base != null);
    return best ? { F: best.F, n: best.n, of: best.of, base: best.base } : null;
  }
  const CNT = { orbs: 15, peek: 12, headline: 12, reaction: 8 };
  function runP(id, ctx, extra) {
    const d = SC[id], click = d.type === 'click';
    const base = { mode: 'prog', ctx, adaptive: false, size: 1, speed: 1 };
    if (click) base.count = CNT[id] || 12; else base.dur = id === 'lane' ? 30 : 20;
    return Object.assign(base, extra || {});
  }
  const short = (id, p, n, d) => { if (SC[id].type === 'click') p.count = n; else p.dur = d; return p; };
  const MIXES = ['teamfight', 'jumper', 'lane', 'strafe', 'longrange', 'headline', 'peek'];
  // Feedback between runs. Full feedback while fixing; only when off target once it should be automatic (bandwidth feedback).
  const fbFull = F => s => { const v = fval(F, s); return v == null ? null : { note: `Last run: ${F.fmt(v)}. ${fok(F, v, s) ? 'On target.' : 'Goal: ' + F.goal + '.'}`, good: fok(F, v, s) }; };
  const fbBand = F => s => { const v = fval(F, s); return v == null || fok(F, v, s) ? null : { note: `Last run: ${F.fmt(v)}. Remember: ${F.auto}`, good: false }; };
  const fbAware = (F, i) => s => { const v = fval(F, s), c = F.aware[i].chk; if (v == null || !c) return null; return c(v) ? { note: `Last run: ${F.fmt(v)}. You did it on purpose, so you can feel it.`, good: true } : { note: `Last run: ${F.fmt(v)}. Exaggerate it more next time.`, good: false }; };

  // Build today's session. Pure: nothing is saved until the session starts.
  function buildSession() {
    const P = prog(), now = Date.now(), items = [], blocks = [], had = Store.sessions.filter(formal).length;
    const add = (id, p, title, sub, tag, fb) => items.push({ id, p, title, sub, tag, fb });
    // 0. First look: fixed-difficulty baseline across every skill.
    if (P.n === 0 && had < 5) {
      blocks.push({ t: 'First look', why: 'Seven short drills at fixed difficulty, no tips. I need to see how you aim before changing anything.' });
      [['peek', 12], ['orbs', 12], ['headline', 10], ['reaction', 8], ['strafe'], ['jumper'], ['teamfight']].forEach(([id, c], i) =>
        add(id, runP(id, 'base', c ? { count: c } : { dur: 20 }), sname(id), SC[id].desc, 'First look'));
      return { items, blocks, first: true };
    }
    // 1. Retention check: cold, before anything else.
    const due = Object.entries(P.hold).find(([k, h]) => h.next && h.next <= now && flawOf(k));
    if (due) {
      const F = flawOf(due[0]), h = due[1];
      blocks.push({ t: `Check: ${F.n}`, why: `You fixed this ${Math.round((now - h.since) / DAY)} days ago. A cold run with no cue shows whether it stuck.` });
      add(F.scn[0], runP(F.scn[0], 'check'), 'Retention check', 'Cold run, no cue. Just play.', `${F.n} · ${h.step === 'month' ? 'month' : 'week'} check`);
    }
    // 2. Sens: settle it first, then leave it alone; re-check after a month.
    const sensDue = (!P.sens && P.n >= 1) || (P.sens && now - P.sens.ts > 30 * DAY);
    // 3. The habit.
    let F = P.flaw && flawOf(P.flaw.k), pick = null, st = F ? P.flaw.st : null;
    if (!F && !sensDue) { pick = pickFlaw(); if (pick) { F = pick.F; st = pick.reopen ? 'auto' : 'aware'; } }
    const tag = F ? `${F.n} · ${stageN(st)}` : '';
    const warm = () => { add('orbs', runP('orbs', 'warm', { vary: true, count: 10 }), 'Warm-up', 'Loosen up. Smooth, not fast.', 'Warm-up'); };
    if (F && (st === 'auto' || st === 'assure')) add(F.scn[0], short(F.scn[0], runP(F.scn[0], 'start'), 10, 15), 'Cold start', "Play normally. Don't think about the fix yet.", tag, fbBand(F));
    else if (!due) warm();
    if (sensDue) {
      const re = !!P.sens;
      blocks.push({ t: re ? 'Sens check' : 'Settle your sens', why: re ? 'A month has passed. A short tune checks your sens still fits; it only changes if the difference is real.' : 'Your sens drifts a little between targets until it settles: down when you overshoot, up when you are slow or stop short. Then it stays fixed, because switching often teaches your hand that nothing sticks.' });
      [['peek', 16], ['orbs', 16], ['headline', 12], ['peek', 16]].forEach(([id, c], i) => add(id, { mode: 'sens', ctx: 'sens', tune: true, adaptive: false, size: 1, speed: 1, count: c }, i ? 'Sens tune' : (re ? 'Sens check' : 'Settle your sens'), i ? 'Still adjusting quietly between targets.' : 'Your sens shifts a little between targets. Play normally.', 'Sensitivity'));
    }
    if (F) {
      const S2 = F.scn[1] || F.scn[0], fl = P.flaw || {}, help = fl.help || 0;
      if (pick && !pick.reopen) blocks.push({ t: `Spotted: ${F.n}`, why: `${F.habit} ${pick.n ? `It showed up in ${pick.n} of your last ${pick.of} runs${pick.base != null ? ` (${F.fmt(pick.base)})` : ''}.` : 'Picked by the AI coach.'} ${F.why}` });
      if (pick && pick.reopen) blocks.push({ t: `Back on: ${F.n}`, why: 'It slipped since you fixed it. That is normal: old habits stay stored and come back. You skip straight to making it automatic again.' });
      if (st === 'aware') {
        blocks.push({ t: 'Feel it', why: 'Old habits run on autopilot. Doing it wrong on purpose, then the opposite, brings it back under your control so you can change it.' });
        F.aware.forEach((a, i) => add(F.scn[0], short(F.scn[0], runP(F.scn[0], 'contrast', { aw: i }), 8, 12), a.t, a.sub, tag, fbAware(F, i)));
        add(F.scn[0], runP(F.scn[0], 'feel'), 'Now in between', `Somewhere between the two. ${F.fix}`, tag, fbFull(F));
        add(S2, runP(S2, 'feel'), 'Again, different drill', F.fix, tag, fbFull(F));
      } else if (st === 'adjust') {
        const sup = help >= 1 ? { size: 1.35, speed: 0.75 } : { size: 1.2, speed: 0.85 };
        blocks.push({ t: 'Fix it', why: `Easier targets so you can think about one thing: ${F.fix} Your score may dip while you change. That is expected; judge by tomorrow.` });
        [F.scn[0], S2, F.scn[0], S2].forEach((id, i) => add(id, runP(id, 'support', sup), 'Fix it', `${F.fix}\nEasier targets: think about it.`, tag, fbFull(F)));
      } else if (st === 'auto') {
        const mix = MIXES.filter(m => !F.scn.includes(m))[P.n % (MIXES.length - 2)] || 'teamfight';
        blocks.push({ t: 'Make it automatic', why: `Normal targets, drills mixed up and less feedback. One cue only: "${F.auto}" You only hear about it when it slips.` });
        [F.scn[0], mix, S2, F.scn[0]].forEach((id, i) => add(id, runP(id, 'auto', { vary: true, lite: true }), 'Automatic', `Cue: ${F.auto}\nDon't think about the details. Just play.`, tag, fbBand(F)));
      } else if (st === 'assure') {
        blocks.push({ t: 'Prove it', why: 'Pressure is where old habits come back. Smaller, faster targets with one try each. It has to hold here, at the cold start and at the tired finish.' });
        add(F.scn[0], runP(F.scn[0], 'press', { size: 0.85, speed: 1.15 }), 'Pressure run', 'Smaller and faster. One try. This one counts.', tag);
        add(S2, runP(S2, 'auto', { vary: true, lite: true }), 'Automatic', `Cue: ${F.auto}`, tag, fbBand(F));
        add(S2, runP(S2, 'press', { size: 0.85, speed: 1.15 }), 'Pressure run', 'Different drill, same pressure. One try.', tag);
      }
    } else if (!sensDue) {
      const pr = profile(), weak = pr.dims.filter(d => d.v != null).sort((a, b) => a.v - b.v).slice(0, 2);
      const MAP = { flick: ['peek', 'headline'], prec: ['orbs', 'longrange'], track: ['strafe', 'jumper'], react: ['reaction', 'jumper'], switch: ['teamfight', 'peek'], ctrl: ['headline', 'orbs'] };
      const ids = weak.length ? weak.flatMap(d => MAP[d.k]) : ['peek', 'strafe', 'orbs', 'teamfight'];
      blocks.push({ t: 'Mixed practice', why: `No habit has repeated enough to work on yet. Mixed, varied runs${weak.length ? ` on your weakest skills (${weak.map(d => d.n.toLowerCase()).join(', ')})` : ''} keep you sharp while I watch for one.` });
      [ids[0], ids[2] || ids[1], ids[1], ids[3] || ids[0]].forEach((id, i) => add(id, runP(id, 'mix', { vary: true }), 'Mixed practice', SC[id].desc, 'Mixed practice'));
    }
    // Orb timing, every session: in the game an orb can only be hit for 0.7 s.
    blocks.push({ t: 'Orb timing', why: 'In the game you can only hit an orb for 0.7 seconds after it lights up. A short round every session trains that moment.' });
    add('orbtime', runP('orbtime', 'mix', { count: 12 }), 'Orb timing', 'Get on the orb while it is dim. Shoot the moment it lights up.\nThe ring shows you when, for the first half.', 'Orb timing', s => (s.timing && s.timing.n ? { note: `${s.timing.hit} of ${s.timing.n} orbs hit. ${timingTip(s.timing).t}`, good: !timingTip(s.timing).bad } : null));
    // 4. A game-like run for transfer, then a tired finish where old habits show up.
    if (F || sensDue) { const g = MIXES.filter(m => !F || !F.scn.includes(m))[(P.n + 3) % 4]; add(g, runP(g, 'mix', { vary: true }), 'Game-like run', SC[g].desc, F ? tag : 'Mixed'); }
    if (F && (st === 'auto' || st === 'assure')) add(F.scn[0], short(F.scn[0], runP(F.scn[0], 'late'), 10, 15), 'Tired finish', 'Last run. Tired hands are where old habits come back.', tag, null);
    return { items, blocks, pick, F, st, sensDue };
  }
  const estMin = items => Math.max(1, Math.round(items.reduce((a, it) => a + (it.p.count ? it.p.count * 1.6 : it.p.dur || 20) + 6, 0) / 60));

  function startSession() { const plan = commitPlan(buildSession()); runSession(plan); }
  function commitPlan(plan) {
    const P = prog();
    if (plan.pick) {
      const F = plan.pick.F, now = Date.now();
      if (plan.pick.reopen) { P.queue = P.queue.filter(k => k !== F.k); const h = P.hold[F.k]; P.flaw = { k: F.k, st: 'auto', base: h ? h.base : null, since: now, stTs: now, tries: 0, help: 0, days: [], hist: [] }; delete P.hold[F.k]; }
      else P.queue = P.queue.filter(k => k !== F.k), P.flaw = { k: F.k, st: 'aware', base: plan.pick.base, since: now, stTs: now, tries: 0, help: 0, days: [], hist: [] };
      P.log.push({ ts: now, k: F.k, ev: plan.pick.reopen ? 'reopen' : 'spot', v: plan.pick.base });
      Store.saveCfg();
    }
    return plan;
  }
  function runSession(plan) {
    const P2 = prog(), tuner = plan.sensDue ? newTuner(P2.sensTry && !P2.sens ? P2.sensTry / cfg.sens : 1) : null;
    if (tuner && P2.sens) tuner.step = 0.04;
    runQueue({ kind: 'prog', items: plan.items, plan, tuner, base: cfg.sens });
  }

  // After a session: move the habit through its stages, run checks, watch for relapse, settle sens, then explain.
  function progFinish(q) {
    const P = prog(), now = Date.now(), R = q.results, msgs = [], ev = [];
    P.n++; P.last = now;
    const say = (t, good, cls) => msgs.push({ t, good, cls });
    let head = 'Session done', sub = '', moved = null;
    if (q.plan.first) { head = 'First look done'; sub = 'You now have a profile. Next session starts on whatever repeats most.'; }
    // Retention checks.
    for (const s of R.filter(s => s.ctx === 'check')) {
      const k = Object.keys(P.hold).find(k => flawOf(k) && flawOf(k).scn.includes(s.scn) && P.hold[k].next && P.hold[k].next <= now); if (!k) continue;
      const F = flawOf(k), h = P.hold[k], v = fval(F, s), ok = fok(F, v, s);
      h.checks.push({ ts: now, v, ok }); ev.push({ l: `${F.n}: retention check`, v, ok, F });
      if (v == null) continue;
      if (ok) { if (h.step === 'week') { h.step = 'month'; h.next = h.since + 30 * DAY; say(`${F.n} held after a week (${F.fmt(v)}). Next check in about three weeks.`, true, 'Retention'); } else { h.step = 'kept'; h.next = null; say(`${F.n} held after a month (${F.fmt(v)}). That one is yours now.`, true, 'Retention'); } }
      else { h.relapse = now; h.next = null; if (!P.queue.includes(k)) P.queue.push(k); say(`${F.n} slipped on a cold run (${F.fmt(v)}). Old habits stay stored, so this is normal. It comes back as the next habit, straight into making it automatic.`, false, 'Relapse'); }
      P.log.push({ ts: now, k, ev: ok ? 'check-ok' : 'check-fail', v });
    }
    // The habit being worked on.
    const fl = P.flaw, F = fl && flawOf(fl.k), stStart = fl ? fl.st : null;
    if (F && !q.plan.first) {
      const by = c => R.filter(s => s.ctx === c).map(s => ({ s, v: fval(F, s) })).filter(x => x.v != null);
      for (const s of R) { const v = fval(F, s); if (v != null && s.ctx !== 'check') fl.hist.push([now, s.ctx, +(+v).toFixed(3)]); }
      fl.hist = fl.hist.slice(-120);
      const ctxs = [['start', 'Cold start'], ['contrast', 'On purpose'], ['feel', 'In between'], ['support', 'Easier targets'], ['auto', 'Normal targets'], ['mix', 'Game-like'], ['press', 'Under pressure'], ['late', 'Tired finish']];
      for (const [c, l] of ctxs) {
        const xs = by(c); if (!xs.length) continue;
        if (c === 'contrast') { for (const i of [0, 1]) { const g = xs.filter(x => x.s.aw === i); if (g.length) { const v = avg(g.map(x => x.v)), ck = F.aware[i].chk; ev.push({ l: F.aware[i].t, v, ok: ck ? ck(v) : null, F }); } } continue; }
        ev.push({ l, v: avg(xs.map(x => x.v)), ok: xs.every(x => fok(F, x.v, x.s)), F });
      }
      const st0 = fl.st; fl.tries = (fl.tries || 0) + 1;
      const next = st => { fl.st = st; fl.stTs = now; fl.tries = 0; moved = st; P.log.push({ ts: now, k: F.k, ev: st }); };
      if (fl.st === 'aware') {
        const c = by('contrast'), okA = c.filter(x => x.s.aw === 0).every(x => !F.aware[0].chk || F.aware[0].chk(x.v)), okB = c.filter(x => x.s.aw === 1).every(x => !F.aware[1].chk || F.aware[1].chk(x.v));
        if (okA && okB) { next('adjust'); say(`You can do it wrong in both directions on purpose, so you can feel where right is. Next: practise the fix on easier targets.`, true, 'Feel it'); }
        else if (fl.tries >= 2) { next('adjust'); say(`The on-purpose runs were hard to exaggerate, which is common. Moving on to the fix anyway; it still builds the feel.`, true, 'Feel it'); }
        else say(`${!okA ? `"${F.aware[0].t}" wasn't exaggerated enough` : `"${F.aware[1].t}" wasn't exaggerated enough`}. One more round: make it obvious.`, false, 'Feel it');
      } else if (fl.st === 'adjust') {
        const sv = by('support'), inB = sv.filter(x => fok(F, x.v, x.s)).length, last = sv[sv.length - 1];
        const gNow = avg(sv.map(x => fgap(F, x.v))), gBase = fgap(F, fl.base);
        if (sv.length && inB >= Math.ceil(sv.length / 2) && last && fok(F, last.v, last.s)) { next('auto'); say(`On easier targets you hit the goal in ${inB} of ${sv.length} runs. Next: normal targets, mixed drills and less feedback, until it runs without thinking.`, true, 'Fix it'); }
        else if (fl.tries >= 2 && gBase != null && gNow != null && gNow >= gBase * 0.85 && (fl.help || 0) < 1) { fl.help = 1; say(`Not moving yet, so the targets get easier still and you'll see your path on the worst one. Struggle stopped being useful.`, false, 'Fix it'); }
        else say(`${inB} of ${sv.length} runs hit the goal (${F.goal}). Keep thinking about it: ${F.fix}`, false, 'Fix it');
      } else if (fl.st === 'auto') {
        const av = ['start', 'auto', 'mix', 'late'].flatMap(by), rate = av.length ? av.filter(x => fok(F, x.v, x.s)).length / av.length : 0, d = new Date(now).toDateString();
        fl.days = fl.days || [];
        if (rate >= 0.75 && !fl.days.includes(d)) fl.days.push(d);
        if (fl.days.length >= 2) { next('assure'); say(`It held in ${Math.round(rate * 100)}% of normal runs on ${fl.days.length} different days. Next: prove it under pressure.`, true, 'Automatic'); }
        else if (rate >= 0.75) say(`It held in ${Math.round(rate * 100)}% of normal runs today. It needs a second day: sleep and time are part of how it sticks.`, true, 'Automatic');
        else say(`It held in ${Math.round(rate * 100)}% of normal runs (needs 75% on two days). Keep the one cue: "${F.auto}"`, false, 'Automatic');
      } else if (fl.st === 'assure') {
        const pv = by('press'), sv = by('start'), lv = by('late'), okP = pv.length && pv.every(x => fok(F, x.v, x.s)), okS = sv.every(x => fok(F, x.v, x.s)), okL = lv.every(x => fok(F, x.v, x.s));
        if (okP && okS && okL) {
          const all = [...pv, ...sv, ...lv].map(x => x.v);
          P.hold[F.k] = { since: now, base: fl.base, fixed: avg(all), checks: [], next: now + 7 * DAY, step: 'week' };
          P.flaw = null; moved = 'hold'; P.log.push({ ts: now, k: F.k, ev: 'hold' });
          say(`Fixed: it held under pressure, cold and tired. From ${F.fmt(fl.base)} to ${F.fmt(avg(all))}. I'll check it cold in a week and again in a month.`, true, 'Proved');
        } else if (!okP) { next('auto'); fl.days = []; say(`Under pressure the old habit came back. That's how habits work: the old one competes when you're stressed. Back to making it automatic, then another try.`, false, 'Prove it'); }
        else if (fl.tries >= 2) { next('auto'); fl.days = []; say(`It held under pressure but slipped ${!okS ? 'at the cold start' : 'when tired'} twice. More automatic practice first.`, false, 'Prove it'); }
        else say(`It held under pressure but slipped ${!okS ? 'at the cold start' : 'when tired'}. One more go.`, false, 'Prove it');
      }
      if (moved && moved !== st0) head = moved === 'hold' ? `${F.n}: fixed` : `${F.n}: ${stageN(moved)}`;
      else head = `${F.n}: ${stageN(fl.st)}`;
    }
    // Relapse watch on held habits, from any run (free play too).
    for (const [k, h] of Object.entries(P.hold)) {
      const H = flawOf(k); if (!H || h.relapse || P.queue.includes(k)) continue;
      const xs = Store.sessions.filter(s => formal(s) && s.ts > h.since && s.ctx !== 'check').map(s => ({ s, v: fval(H, s) })).filter(x => x.v != null).slice(-3);
      if (xs.length >= 3 && xs.filter(x => !fok(H, x.v, x.s)).length >= 2) { h.relapse = now; P.queue.push(k); say(`${H.n} has slipped in ${xs.filter(x => !fok(H, x.v, x.s)).length} of your last 3 runs. It's queued to come back next.`, false, 'Relapse'); }
    }
    // Expected dip while changing.
    let dip = '';
    if (F && ['adjust', 'auto'].includes((P.flaw || fl || {}).st || '')) {
      const ratios = R.filter(s => s.ctx === 'auto' || s.ctx === 'start').map(s => { const prev = Store.sessions.filter(x => x.scn === s.scn && formal(x) && x.ts < (P.flaw || fl).since).slice(-5).map(x => +x.score || 0); return prev.length ? s.score / Math.max(1, avg(prev)) : null; }).filter(v => v != null);
      if (ratios.length && avg(ratios) < 0.92) dip = `Scores are ${Math.round((1 - avg(ratios)) * 100)}% below before you started changing. That dip is expected while a habit is being rebuilt; performance during practice is a poor sign of what you're learning.`;
    }
    Store.saveCfg();
    // Sens.
    let sensBox = '';
    if (q.tuner) {
      const T = q.tuner, est = tuneEst(T), rec = q.base * est, settled = (tuneDone(T) && T.revs.length >= 2) || T.holds >= 5, y = yawOf(cfg.game), re = !!P.sens;
      Store.addSens({ id: uid(), ts: now, kind: 'tune', game: cfg.game, dpi: cfg.dpi, base: q.base, yaw: y, rec, cm: cm360(rec, y, cfg.dpi), settled, revs: T.revs.map(v => +v.toFixed(4)), path: T.path, why: T.why, n: T.n });
      if (re && Math.abs(rec / P.sens.sens - 1) < 0.05) { P.sens.ts = now; Store.saveCfg(); say(`Sens check: ${fmtS(rec)} is within 5% of your ${fmtS(P.sens.sens)}. Kept. Next check in a month.`, true, 'Sens'); }
      else if (!settled && !re) { P.sensTry = rec; Store.saveCfg(); say(`Sens hasn't settled yet (now around ${fmtS(rec)}). It carries on from there next session.`, null, 'Sens'); }
      else sensBox = `<div class="panel sensLock"><h3>${re ? 'Sens check' : 'Your sens settled'}</h3><div class="stat"><div><b style="color:var(--orange)">${fmtS(rec)}</b><span>sens</span></div><div><b>${Math.round(rec * cfg.dpi)}</b><span>eDPI</span></div><div><b>${num(cm360(rec, y, cfg.dpi), 1)}</b><span>cm/360</span></div><div><b>${sg(rec / q.base - 1)}${num((rec / q.base - 1) * 100, 1)}%</b><span>vs ${fmtS(q.base)}</span></div></div>
        <p class="muted">Set this in Deadlock too, then leave it alone. I won't touch it again for a month.</p><div class="row"><button id="lockYes">Lock in ${fmtS(rec)}</button><button class="ghost" id="lockNo">Keep ${fmtS(q.base)}</button></div></div>`;
      q.sensRec = rec;
      if (sensBox && head === 'Session done') head = re ? 'Sens checked' : 'Sens settled';
    }
    // Report.
    const P3 = prog(), plan = buildSession(), cur = P3.flaw && flawOf(P3.flaw.k);
    const evHTML = ev.length ? `<div class="stat ev">${ev.map(e => `<div class="${e.ok === true ? 'ok' : e.ok === false ? 'no' : ''}"><b>${e.v == null ? '–' : esc(e.F.fmt(e.v).split(' ')[0])}</b><span>${esc(e.l)}</span></div>`).join('')}</div>` : '';
    const baseLine = F && fl.base != null ? `<p class="small">${esc(F.n)}: started at ${esc(F.fmt(fl.base))}. Goal: ${esc(F.goal)}.</p>` : '';
    const tr = cur && (P3.flaw.help || 0) >= 1 ? (R.filter(s => s.ctx === 'support' && s.trace).sort((a, b) => (fgap(cur, fval(cur, b)) || 0) - (fgap(cur, fval(cur, a)) || 0))[0] || {}).trace : null;
    const today = Store.sessions.filter(s => s.mode === 'prog' && sameDay(s.ts, now)).length;
    const render2 = note => {
      $('resCard').innerHTML = `<span class="tag">Session ${P.n} · ${day(now)}</span><h2>${esc(head)}</h2>${sub ? `<p class="muted">${esc(sub)}</p>` : ''}
        ${F || moved === 'hold' ? pipeHTML(moved === 'hold' ? 'hold' : (P3.flaw && P3.flaw.st) || 'spot') : ''}
        ${evHTML}${baseLine}${note || ''}
        <div class="ins">${msgs.map(m => `<div class="${m.good === false ? 'bad' : ''}"><span class="cls">${esc(m.cls || '')}</span>${esc(m.t)}</div>`).join('')}${dip ? `<div><span class="cls">Expected dip</span>${esc(dip)}</div>` : ''}</div>
        ${q.plan.first ? `<div class="radarBox"><svg id="radar2" viewBox="0 0 300 300"></svg><div class="overall"><span class="muted">Overall</span><b>${num(profile().overall)}</b></div></div>` : ''}
        ${tr ? traceSVG(tr) : ''}${sensBox}
        <div class="panel"><h3>Next session</h3><div id="pNextB">${blocksHTML(plan.blocks)}</div>${today >= 2 ? '<p class="small">A break before the next session helps it stick. Tomorrow beats right now.</p>' : ''}</div>
        <details><summary class="muted">Every run</summary>${R.map(s => `<p class="muted" style="margin:10px 0 4px"><b>${esc(sname(s.scn))}</b> · ${esc(CTXN[s.ctx] || s.ctx || '')}${NOFORM.includes(s.ctx) ? '' : ` · score ${s.score}`}</p>${statsHTML(s)}`).join('')}</details>
        <div class="row"><button id="pNext">Next session</button><button class="ghost" id="pClose">Close</button></div>`;
      if (q.plan.first) radar($('radar2'), profile().dims);
      const lockYes = $('lockYes'), lockNo = $('lockNo');
      const lock = s => { P.sens = { sens: +s.toFixed(4), ts: now, cm: cm360(s, yawOf(cfg.game), cfg.dpi) }; delete P.sensTry; cfg.sens = P.sens.sens; cfg.tuneTrain = false; cfg.tune = null; Store.saveCfg(); applyEngine(); $('resCard').querySelector('.sensLock').innerHTML = `<h3>Sens locked</h3><p class="muted">${fmtS(cfg.sens)} (${Math.round(cfg.sens * cfg.dpi)} eDPI). Set the same in Deadlock. Next check in a month.</p>`; $('pNextB').innerHTML = blocksHTML(buildSession().blocks); };
      if (lockYes) lockYes.onclick = () => lock(q.sensRec);
      if (lockNo) lockNo.onclick = () => lock(q.base);
      $('pNext').onclick = () => { show(null); startSession(); };
      $('pClose').onclick = () => { show(null); render(); };
      show('result');
    };
    const scS = F && ['aware', 'adjust'].includes(stStart) ? R.find(s => (s.ctx === 'feel' || s.ctx === 'support') && selfCheckFor(s)) : null;
    if (scS) askSelfCheck(scS, render2); else render2('');
  }
  const CTXN = { base: 'first look', warm: 'warm-up', check: 'retention check', sens: 'sens tune', contrast: 'on purpose', feel: 'in between', support: 'easier targets', auto: 'automatic', press: 'pressure', start: 'cold start', late: 'tired finish', mix: 'mixed' };
  function pipeHTML(st) {
    const i = stageIx(st);
    return `<ol class="pipe">${STAGES.map((s, j) => `<li class="${j < i ? 'done' : j === i ? 'on' : ''}" title="${esc(s[2])}"><b>${j < i ? '✓' : j + 1}</b><span>${esc(s[1])}</span></li>`).join('')}</ol>`;
  }
  const blocksHTML = bl => `<div class="blocks">${bl.map(b => `<div class="blk"><b>${esc(b.t)}</b><span>${esc(b.why)}</span></div>`).join('')}</div>`;

  /* =================== engine glue =================== */
  // Deadlock's FOV setting is Source-style (horizontal at 4:3), so widen it for the screen's shape. ASSUMED.
  function hfov() {
    const g = gameOf(cfg.game); if (!g.src) return cfg.fov;
    const c = $('cv'), asp = (c.clientWidth || 16) / (c.clientHeight || 9);
    return clamp(2 * Math.atan(Math.tan(cfg.fov / 2 * D2R) * asp / (4 / 3)) * R2D, 60, 150);
  }
  const backdrop = new Image(); backdrop.src = 'assets/ui/scene-plaza.jpg';
  function applyEngine() { const h = heroOf(cfg.hero); E.set({ fov: hfov(), dpc: cfg.sens * yawOf(cfg.game), xhair: cfg.xhair, xc: cfg.xc, tc: cfg.tc, snd: cfg.snd, hero: h ? h.id : '', gun: h ? h.gun : null, roster: HEROES, backdrop }); Range.load(HEROES.map(x => x.id)); }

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
      const T = (p.tune && Q.tuner) || (cfg.tuneTrain && cfg.tune && p.mode === 'train' ? cfg.tune : null);
      if (T && tuneStep(T, rec)) E.setSensMult(T.mult);
    },
    resize() { if (!E.running) applyEngine(); },
    done(out) {
      if (!Q) return;
      const s = analyze(out);
      if (out.p.mode === 'train' && cfg.tuneTrain && cfg.tune) { s.tuned = +cfg.tune.mult.toFixed(4); Store.saveCfg(); }
      if (Q.kind !== 'sens') {
        Store.addSession(s);
        if (out.p.adaptive) { cfg.diff[out.id] = { size: +out.p.size.toFixed(3), speed: +out.p.speed.toFixed(3) }; Store.saveCfg(); }
      }
      Q.results.push(s);
      const prevIt = Q.items[Q.i]; Q.i++;
      if (Q.tuner && tuneDone(Q.tuner)) Q.items = Q.items.filter((x, j) => j < Q.i || !x.p.tune);
      if (Q.i < Q.items.length) {
        const it = Q.items[Q.i];
        if (Q.tuner && it.p.tune) it.p.sensMult = Q.tuner.mult;
        const fb = prevIt && prevIt.fb ? prevIt.fb(s) : null;
        E.waitScreen(it.title || 'Next: ' + sname(it.id), it.sub || `${Q.i + 1} of ${Q.items.length}`, () => E.start(it.id, it.p), { tag: it.tag ? `${it.tag} · ${Q.i + 1} of ${Q.items.length}` : '', note: fb && fb.note, good: fb && fb.good });
      } else {
        const q = Q; Q = null; E.unlock(); document.body.classList.remove('playing'); $('hud').hidden = true; finishQueue(q);
      }
    },
    pause() { if (Q) show('pause'); },
    hud(h) {
      if (!h) { $('hud').hidden = true; hudTxt = ''; return; }
      $('hud').hidden = false;
      const lite = cfg.hudLite || (Q && Q.items[Q.i] && Q.items[Q.i].p.lite);
      const t = lite ? `${h.name} · ${h.left}` : `${h.name} · ${h.left} · ${h.acc}% hit · ${h.hs}% head${h.track != null ? ' · on ' + h.track + '%' : ''}`;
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
    if (it.title) E.waitScreen(it.title, it.sub || '', () => E.start(it.id, it.p), { tag: it.tag ? `${it.tag} · 1 of ${Q.items.length}` : '' }); else E.start(it.id, it.p);
  }
  function quitRun() { E.abort(); Q = null; document.body.classList.remove('playing'); $('hud').hidden = true; show(null); render(); }
  $('resume').onclick = async () => { const ok = await E.lock(); if (ok) { show(null); E.resume(); } };
  $('quit').onclick = quitRun;

  function finishQueue(q) {
    if (q.kind === 'tune') return tuneFinish(q);
    if (q.kind === 'sens') return sensFinish(q);
    if (q.kind === 'prog') return progFinish(q);
    if (q.kind === 'single') return singleResult(q.results[0]);
    return render();
  }

  /* =================== modals =================== */
  function show(id) { for (const m of ['pause', 'result', 'settings', 'heroes', 'ask']) $(m).hidden = m !== id; }
  function showMsg(t, p) { $('resCard').innerHTML = `<h2>${esc(t)}</h2><p class="muted">${esc(p)}</p><div class="row"><button id="rClose">OK</button></div>`; show('result'); $('rClose').onclick = () => show(null); }
  function pbOf(scn, excludeId) { const xs = Store.sessions.filter(s => s.scn === scn && formal(s) && s.id !== excludeId).map(s => Number(s.score) || 0); return xs.length ? Math.max(...xs) : null; }
  function statsHTML(s) {
    const it = [], add = (v, l) => { if (v != null && !String(v).includes('–')) it.push(`<div><b>${v}</b><span>${l}</span></div>`); };
    const d = SC[s.scn];
    if (!d) return '';
    if (s.timing) {
      const T = s.timing; add(`${T.hit} / ${T.n}`, 'orbs hit'); add(T.clean, 'with clean timing'); if (T.avg != null) add(num(T.avg, 2) + 's', 'after it lit up');
      add(T.early, 'too early'); add(T.slow, 'too slow'); add(T.missed, 'missed'); return `<div class="stat">${it.join('')}</div>`;
    }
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
  const TABS = [['home', 'Session', 'site'], ['habits', 'Habits', 'items'], ['train', 'Free play', 'aim'], ['sens', 'Sens', 'move'], ['progress', 'Progress', 'more'], ['coach', 'Coach', 'team']];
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
    const f = { home: renderHome, habits: renderHabits, train: renderTrain, sens: renderSens, progress: renderProgress, coach: renderCoachView }[cur];
    if (f) f();
  }

  function heroCard() {
    const h = heroOf(cfg.hero), el = $('heroCard');
    el.style.backgroundImage = 'url(assets/ui/full-skyline.jpg)';
    if (!h) { el.innerHTML = '<div class="copy"><p class="muted">Loading heroes…</p></div>'; return; }
    const g = h.gun, sps = g.burst > 1 ? g.burst / (g.cycle + (g.burst - 1) * g.ibt) : 1 / g.cycle;
    el.innerHTML = `<div class="rings"></div><img class="who" src="assets/art/${esc(h.id)}.webp" alt=""><div class="copy"><span class="tag">Your hero</span><img class="logo" src="assets/names/${esc(h.id)}.svg" alt="${esc(h.name)}"><span class="gun">${esc(g.name || 'Primary weapon')}</span>
      <div class="gunStats"><span><b>${num(sps * 60)}</b> shots/min</span><span><b>${num(g.dmg, 1)}${g.pellets > 1 && !g.once ? ' ×' + g.pellets : ''}</b> damage</span><span><b>${num(g.speed)}</b> m/s bullets</span><span><b>×${num(g.crit, 2)}</b> headshot</span></div>
      <div class="row"><button class="ghost sm" id="heroPick">Change hero</button></div></div>`;
    $('heroPick').onclick = openHeroes;
  }
  function openHeroes() {
    $('plates').innerHTML = HEROES.map(h => `<button class="plate${h.id === cfg.hero ? ' on' : ''}" data-h="${esc(h.id)}" style="background-image:url(assets/plates/${esc(h.id)}.jpg)" aria-label="${esc(h.name)}" aria-pressed="${h.id === cfg.hero}"></button>`).join('');
    show('heroes');
  }
  $('plates').addEventListener('click', e => {
    const b = e.target.closest('[data-h]'); if (!b) return;
    cfg.hero = b.dataset.h; Store.saveCfg(); applyEngine();
    const h = heroOf(cfg.hero); if (cfg.snd && h && h.voice) { try { const a = new Audio(`assets/voice/${h.id}.mp3`); a.volume = 0.6; a.play().catch(() => {}); } catch (x) {} }
    show(null); render();
  });
  $('heroX').onclick = () => show(null);
  const latestOf = (F, fl) => { const xs = (fl.hist || []).filter(h => !NOFORM.includes(h[1])).slice(-6).map(h => h[2]); return xs.length ? avg(xs) : null; };
  function habitHTML(P, plan) {
    const fl = P.flaw, F = fl && flawOf(fl.k);
    if (F) {
      const lt = latestOf(F, fl);
      return `<span class="tag">Working on · since ${day(fl.since)}</span><h3>${esc(F.n)}</h3>${pipeHTML(fl.st)}<p class="muted">${esc(F.habit)}</p>
        <div class="nums"><div><b>${fl.base == null ? '–' : esc(F.fmt(fl.base).split(' ')[0])}</b>when spotted</div><div><b>${lt == null ? '–' : esc(F.fmt(lt).split(' ')[0])}</b>lately</div><div><b>${esc(F.goal.replace(/^(at most|at least|under|between) /, ''))}</b>goal</div></div>
        <p class="small"><b>${esc(stageN(fl.st))}:</b> ${esc(STAGES[stageIx(fl.st)][2])}</p>
        <div class="row"><button class="ghost sm" id="hSkip">Skip this habit for 3 days</button><button class="ghost sm" data-go="habits">How this works</button></div>`;
    }
    if (plan.pick) return `<span class="tag">Up next</span><h3>${esc(plan.pick.F.n)}</h3>${pipeHTML('spot')}<p class="muted">${esc(plan.pick.F.habit)} ${plan.pick.reopen ? 'It slipped after you fixed it.' : `Seen in ${plan.pick.n} of your last ${plan.pick.of} runs.`}</p><div class="row"><button class="ghost sm" data-go="habits">How this works</button></div>`;
    const P2 = prog();
    return `<span class="tag">Working on</span><h3>${P2.n === 0 ? 'Nothing yet' : plan.sensDue ? 'Sens first' : 'Watching'}</h3><p class="muted">${P2.n === 0 ? 'Your first session is a quick look at every skill. After that the coach picks the habit that repeats most and works on it with you, one at a time.' : plan.sensDue ? 'Habits come after your sens is settled, so the fix isn\u2019t learned on a sens that changes later.' : 'No habit has repeated enough to work on. Mixed practice until one does.'}</p><div class="row"><button class="ghost sm" data-go="habits">How this works</button></div>`;
  }
  function holdHTML(P) {
    const now = Date.now(), rows = Object.entries(P.hold).filter(([k]) => flawOf(k)).map(([k, h]) => {
      const F = flawOf(k), st = h.relapse ? 'Slipped · coming back' : h.step === 'kept' ? 'Kept' : h.next <= now ? 'Check due today' : `Check ${day(h.next)}`;
      return `<div class="li"><span>${esc(F.n)}<br><span class="small">${esc(F.fmt(h.base == null ? h.fixed : h.base).split(' ')[0])} → ${esc(F.fmt(h.fixed).split(' ')[0])}</span></span><span class="muted">${st}</span></div>`;
    });
    return rows.length ? rows.join('') : '<p class="muted">Habits you fix land here and get re-checked cold after a week and a month.</p>';
  }
  function sensHTMLStatus(P) {
    if (P.sens) return `<div class="li"><span>Sens locked at <b>${fmtS(P.sens.sens)}</b><br><span class="small">${Math.round(P.sens.sens * cfg.dpi)} eDPI · ${num(cm360(P.sens.sens, yawOf(cfg.game), cfg.dpi), 1)} cm/360${Math.abs(cfg.sens / P.sens.sens - 1) > 0.005 ? ' · your settings differ from the lock' : ''}</span></span><span class="muted">check ${day(P.sens.ts + 30 * DAY)}</span></div>`;
    return `<div class="li"><span>Sens not settled yet<br><span class="small">${P.n ? 'Your sessions tune it, then lock it.' : 'Starts after your first look.'}</span></span>${P.n ? '<button class="ghost sm" id="sensKeep">Keep my current sens</button>' : ''}</div>`;
  }
  function renderHome() {
    heroCard();
    const P = prog(), plan = buildSession();
    $('sessPanel').innerHTML = `<span class="tag">Today's session · about ${estMin(plan.items)} min · ${plan.items.length} runs</span><h3>${esc(plan.first ? 'First look' : plan.F ? plan.F.n : plan.sensDue ? 'Settle your sens' : 'Mixed practice')}</h3>
      ${blocksHTML(plan.blocks)}<div class="row"><button id="sessGo">Start session</button><span class="small">You don't pick drills. The coach does, and tells you why.</span></div>`;
    $('sessGo').onclick = startSession;
    $('habitPanel').innerHTML = habitHTML(P, plan);
    const sk = $('hSkip'); if (sk) sk.onclick = () => { const k = P.flaw.k; P.parked[k] = Date.now(); P.log.push({ ts: Date.now(), k, ev: 'skip' }); P.flaw = null; Store.saveCfg(); render(); };
    $('holdList').innerHTML = sensHTMLStatus(P) + holdHTML(P);
    const kp = $('sensKeep'); if (kp) kp.onclick = () => { P.sens = { sens: cfg.sens, ts: Date.now(), cm: curCm() }; delete P.sensTry; Store.saveCfg(); render(); };
    document.querySelectorAll('#v-home [data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
    const pr = profile();
    radar($('radar'), pr.dims);
    $('overall').textContent = num(pr.overall);
    $('dimList').innerHTML = pr.dims.map(d => `<div><span>${d.n}</span><b>${num(d.v)}</b></div>`).join('');
    const counts = pr.dims.filter(d => d.v != null).map(d => d.nRuns), nMin = counts.length ? Math.min(...counts) : 0;
    $('profNote').textContent = pr.overall == null ? 'Fills in after your first session.' : `From your last ${nMin < 5 ? nMin + '–5' : '5'} runs per skill. Rough scale, not compared with other players. Small changes are noise.`;
    const ss = Store.sessions, days = [...new Set(ss.map(s => new Date(s.ts).toDateString()))];
    let streak = 0; { const d = new Date(); if (!days.includes(d.toDateString())) d.setDate(d.getDate() - 1); while (days.includes(d.toDateString())) { streak++; d.setDate(d.getDate() - 1); } }
    $('glance').innerHTML = `<span>Activity, not skill:</span><span><b>${P.n}</b> sessions</span><span><b>${ss.length}</b> runs</span><span><b>${Math.round(ss.reduce((a, s) => a + (s.dur || 0), 0) / 60)}</b> min</span><span><b>${streak}</b> day streak</span>`;
    $('recent').innerHTML = ss.length ? ss.slice(-6).reverse().map(s => `<div class="li"><span>${esc(sname(s.scn))} <span class="small">${esc(CTXN[s.ctx] || (s.mode === 'train' ? 'free play' : s.mode))}</span></span><span class="muted">${NOFORM.includes(s.ctx) || s.mode === 'sens' ? '' : (Number(s.score) || 0) + ' · '}${day(s.ts)}</span></div>`).join('') : '<p class="muted">No runs yet.</p>';
  }

  function renderHabits() {
    const P = prog(), fl = P.flaw, F = fl && flawOf(fl.k);
    $('method').innerHTML = STAGES.map((s, i) => `<div><b>${i + 1} · ${esc(s[1])}</b>${esc(s[2])}</div>`).join('');
    if (F) {
      $('habitNow').hidden = false;
      $('hnT').textContent = F.n;
      $('hnBody').innerHTML = `${pipeHTML(fl.st)}<p class="muted">${esc(F.habit)} ${esc(F.why)}</p>
        <div class="ins"><div><span class="cls">Fix</span>${esc(F.fix)}</div><div><span class="cls">Cue once automatic</span>${esc(F.auto)}</div></div>`;
      const H = fl.hist || [], pts = H.map((x, i) => [i, x[2]]), ys = pts.map(p => p[1]);
      const lo = ys.length ? Math.max(F.band[0], Math.min(Math.min(...ys), F.band[1]) - 2 * F.sc) : F.band[0], hi = ys.length ? Math.min(F.band[1], Math.max(Math.max(...ys), F.band[0]) + 2 * F.sc) : F.band[1];
      chart($('hnChart'), [{ pts: pts.filter((p, i) => NOFORM.includes(H[i][1])), c: '#7e6b47', dots: 1, r: 3 }, { pts: pts.filter((p, i) => !NOFORM.includes(H[i][1])), c: '#f0a35c', dots: 1, r: 3.5 }],
        { empty: 'Fills in as you practise', band: [lo, hi], yf: v => (Math.max(hi, ...ys) - Math.min(lo, ...ys) > 6 ? String(Math.round(v)) : v.toFixed(2)) });
      $('hnNote').textContent = `Each dot is one run. Orange = normal, pressure and game-like runs; brown = on-purpose and easier-target runs. Green band = goal (${F.goal}).`;
      $('hnLog').innerHTML = P.log.filter(l => l.k === F.k && l.ts >= fl.since - 1000).map(l => `<div class="li"><span>${esc({ spot: 'Spotted', reopen: 'Reopened', aware: 'Feel it', adjust: 'Fix it', auto: 'Automatic', assure: 'Prove it', hold: 'Fixed' }[l.ev] || l.ev)}</span><span class="muted">${day(l.ts)}</span></div>`).join('');
    } else $('habitNow').hidden = true;
    $('holdList2').innerHTML = holdHTML(P);
    const rk = rankFlaws();
    $('seen').innerHTML = rk.length ? rk.map(r => {
      const st = fl && fl.k === r.F.k ? 'Working on' : P.hold[r.F.k] ? 'Holding' : r.parked ? 'Skipped for now' : r.n >= 2 ? 'Candidate' : 'Fine';
      return `<div class="li"><span>${esc(r.F.n)}<br><span class="small">${r.base == null ? '' : esc(r.F.fmt(r.base))} · goal ${esc(r.F.goal)}</span></span><span class="muted">${r.n} of ${r.of} runs · ${st}</span></div>`;
    }).join('') : '<p class="muted">Play a session so there is something to look at.</p>';
  }
  // The Match Coach page links here with ?drill=orbtime: that drill comes first, with a bright edge.
  const asked4 = new URLSearchParams(location.search).get('drill'), wanted = Object.hasOwn(SC, asked4 || '') ? asked4 : null;
  function renderTrain() {
    $('adaptive').checked = !!cfg.adaptive;
    $('cards').innerHTML = Object.values(SC).sort((a, b) => (b.id === wanted) - (a.id === wanted)).map(d => {
      const pb = pbOf(d.id), runs = Store.sessions.filter(s => s.scn === d.id).length, df = cfg.diff[d.id];
      const lvl = cfg.adaptive && df ? (d.type === 'track' ? `speed ${num(df.speed, 2)}×` : `size ${num(df.size, 2)}×`) : '';
      return `<div class="card"${d.id === wanted ? ' style="outline:3px solid var(--green)"' : ''}><i class="ico" style="--pic:url(assets/nav/${d.icon}.png)"></i><h3>${d.name}</h3><span class="tag">${d.cat}</span><p>${d.desc}</p>
        <div class="foot"><div class="pb"><b>${pb == null ? '–' : pb}</b>best · ${runs} runs${lvl ? ' · ' + lvl : ''}</div><button class="sm" data-play="${d.id}">Play</button></div></div>`;
    }).join('');
  }
  $('cards').addEventListener('click', e => { const b = e.target.closest('[data-play]'); if (b) runQueue({ kind: 'single', items: [{ id: b.dataset.play, p: trainP(b.dataset.play) }] }); });
  $('adaptive').addEventListener('change', () => { cfg.adaptive = $('adaptive').checked; Store.saveCfg(); renderTrain(); });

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
  const lockSens = v => { const P = prog(); P.sens = { sens: +v.toFixed(4), ts: Date.now(), cm: cm360(v, yawOf(cfg.game), cfg.dpi) }; delete P.sensTry; cfg.tuneTrain = false; cfg.tune = null; };
  function bindSensBtns(r) {
    $('sRefine').onclick = () => { cfg.sens = +r.rec.toFixed(4); Store.saveCfg(); applyEngine(); $('sRange').value = 'narrow'; show(null); startSens(); };
    $('sUse').onclick = () => { cfg.sens = +r.rec.toFixed(4); lockSens(cfg.sens); Store.saveCfg(); applyEngine(); show(null); go('sens'); };
    $('sClose').onclick = () => { show(null); go('sens'); };
  }
  function startTune() {
    const n = 16, p = { mode: 'sens', tune: true, adaptive: false, size: 1, speed: 1, sensMult: 1 };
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
    $('tUse').onclick = () => { cfg.sens = +r.rec.toFixed(4); lockSens(cfg.sens); Store.saveCfg(); applyEngine(); show(null); go('sens'); };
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
      $('tLock').onclick = () => { cfg.sens = +ns.toFixed(4); lockSens(cfg.sens); Store.saveCfg(); applyEngine(); renderSens(); };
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
      setTimeout(() => { const b = $('sUseAgg'); if (b) b.onclick = () => { cfg.sens = +s.toFixed(4); lockSens(cfg.sens); Store.saveCfg(); applyEngine(); renderSens(); }; });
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
    const recent = Store.sessions.filter(s => s.mode !== 'sens').slice(-24).map(s => ({ scn: s.scn, mode: s.mode, date: day(s.ts), score: s.score, acc: r(s.acc), mt: r(s.mt), tp: r(s.tp), os: r(s.os), osSd: r(s.osSd), dirErr: r(s.dirErr), subs: r(s.subs), eff: r(s.eff), dwell: r(s.dwell), pass: r(s.pass), cspd: r(s.cspd), rt: r(s.rt), orb_timing: s.timing || undefined, near: r(s.near), cv: r(s.cv), on: r(s.on), lag: r(s.lag), rev: r(s.rev), fs: s.fs, size: s.size, speed: s.speed, adaptive: s.adaptive, varied: s.vary }));
    const trend = Object.values(SC).map(d => { const xs = Store.sessions.filter(s => s.scn === d.id && s.mode !== 'sens').map(s => s.score); return xs.length >= 4 ? { scn: d.id, runs: xs.length, first3: Math.round(avg(xs.slice(0, 3))), last3: Math.round(avg(xs.slice(-3))), spread: Math.round(sd(xs.slice(-10)) || 0) } : null; }).filter(Boolean);
    const sens = Store.sens.slice(-3).map(x => ({ kind: x.kind || 'blind test', date: day(x.ts), game: x.game, dpi: x.dpi, tested_around: r(x.base), recommended: r(x.rec), cm360: r(x.cm), score_peak: r(x.peak), overshoot_neutral: r(x.neutral), at_edge: x.edge, blocks: x.blocks }));
    const P = prog(), fl = P.flaw, F = fl && flawOf(fl.k);
    const program = { sessions: P.n, current_habit: F ? { key: F.k, name: F.n, stage: stageN(fl.st), since: day(fl.since), when_spotted: r(fl.base), lately: r(latestOf(F, fl)), goal: F.goal } : null,
      holding: Object.entries(P.hold).map(([k, h]) => ({ key: k, name: flawOf(k) ? flawOf(k).n : k, from: r(h.base), to: r(h.fixed), next_check: h.next ? day(h.next) : 'kept', slipped: !!h.relapse })),
      candidates: rankFlaws().slice(0, 6).map(x => ({ key: x.F.k, name: x.F.n, seen: `${x.n} of ${x.of} runs`, value: r(x.base), goal: x.F.goal })), sens_locked: P.sens ? r(P.sens.sens) : null };
    const hh = heroOf(cfg.hero);
    return { settings: { game: gameOf(cfg.game).n, dpi: cfg.dpi, sens: cfg.sens, eDPI: Math.round(cfg.sens * cfg.dpi), cm360: r(curCm()), fov: cfg.fov, raw_input: E.raw, live_tune_in_training: !!cfg.tuneTrain },
      hero: hh ? { name: hh.name, gun: hh.gun } : null,
      profile: Object.fromEntries(pr.dims.map(d => [d.n, d.v == null ? null : Math.round(d.v)])), overall: pr.overall == null ? null : Math.round(pr.overall),
      fitts: { throughput: r(D.tp), intercept_s: r(D.a), slope_s_per_bit: r(D.b), targets: D.n, dwell_ms: r(D.dwell), slide_throughs_per_target: r(D.pass), start_dir_err_deg: r(D.dirErr) },
      by_direction: D.dir.map(d => ({ dir: d.k, n: d.n, mt: r(d.mt), os: r(d.os) })), by_distance: D.bins.map(d => ({ bin: d.k, n: d.n, mt: r(d.mt), os: r(d.os) })),
      program, self_check_accuracy: calibRate(), trends: trend, recent_runs: recent, sens_tests: sens, total_runs: Store.sessions.length };
  }
  const GLOSSARY = `Context: Deadlock (Valve's third-person hero shooter). Drills shoot the player's chosen hero gun with real fire rate (unlimited ammo, no reloading), projectile speed, falloff and headshot multiplier against strafing/jumping/dashing hero dummies, soul orbs and trooper lanes. acc = share of shots that hit. hs = headshot share of hits. ttk = time to kill a hero. dpsEff = share of the gun's paper DPS actually landed. offFire = share of firing time spent off target. travel = ms for bullets to reach the target. Metric glossary: tp = Fitts throughput bits/s (rough: 3 casual, 4-5 solid, 6+ excellent). os = overshoot % at end of first flick movement (+ past, - short). osSd = spread of os (distance consistency). dirErr = degrees the first movement starts off the target direction (planning). subs = corrective movements per target. eff = path straightness 0-1. mt = s per target. dwell = ms on target before clicking. pass = times the crosshair slid through a target without clicking, per target (most common miss type in aim research). cspd = view speed at click (high = firing while moving). rt = reaction onset s. near = share of misses that were near-misses. cv = time variation. on = % on target tracking. lag = deg, negative = behind. rev = ms to react to a reversal. fs = false starts. size/speed = adaptive difficulty multipliers. varied = randomised target size/distance. Profile 0-100 is uncalibrated. self_check_accuracy = how often the player correctly predicted their own main error (monitoring). program = the app's own coach: it works one habit at a time through the Five-A stages (Feel it: do it wrong on purpose and the opposite; Fix it: easier targets, explicit fix, full feedback; Automatic: normal varied targets, one cue, feedback only when off; Prove it: pressure runs, cold start, tired finish; Holding: cold re-checks after 7 and 30 days, slips come back as the next habit). Sens is tuned once, locked, and re-checked monthly. Runs with ctx contrast/support are deliberately altered and excluded from scores.`;
  const RUNG = `The app runs the training itself, so do not write drill plans. Your job is to explain what the data says, whether the current habit is the right one, and what the player should notice. Coaching method (Rung): diagnose before correcting; classify each problem as Setup (sens/raw input), Timing (click window, dwell), Planning (start direction, path, tracking lag), Judgment (speed vs accuracy balance), Consistency (spread), Monitoring (player misreads own errors), Transfer (good at drill, fails variant) or Repeated. Give the least help that restores progress. Prefer one focused fix over many. Research priorities: click timing and corrections are where practice gains come from; direction consistency predicts speed; interleaved varied practice helps retention; feedback after every shot can create dependency. Only claim a trend if it exceeds the run spread.`;
  function coachPrompt(data) {
    return `You are an expert Deadlock aim coach. Diagnose this player's aim from the telemetry and build a focused plan. Cite their numbers; avoid generic advice; say when data is thin and what to play to get more.

${RUNG}

${GLOSSARY}

Available scenarios (use only these ids in the plan):
${SCN_LIST}

PLAYER DATA (JSON):
${JSON.stringify(data)}

Reply with only JSON in exactly this shape:
{"headline":"one sentence, biggest takeaway","summary":"2-3 sentences","strengths":["short point"],"diagnosis":[{"class":"Setup|Timing|Planning|Judgment|Consistency|Monitoring|Transfer|Repeated","area":"Flicking|Precision|Tracking|Reactivity|Switching|Control|Sensitivity","finding":"your read of the problem","evidence":"the measured numbers","fix":"one specific thing to do"}],"self_check":"one question the player should answer for themselves during the next session","habit":"key of the habit you would work on next, from program.candidates or program.current_habit, or null","habit_why":"one sentence","sens":{"verdict":"keep|lower|raise|test","note":"one or two sentences"},"recheck":"what to watch over the next week"}
Give 2-4 diagnosis items. If you agree with program.current_habit, return its key.`;
  }
  function validate(c) {
    if (!c || typeof c !== 'object') throw { code: 'invalid_json' };
    const str = v => (v == null ? '' : String(v)).slice(0, 600);
    return { headline: str(c.headline), summary: str(c.summary), strengths: (Array.isArray(c.strengths) ? c.strengths : []).slice(0, 5).map(str),
      diagnosis: (Array.isArray(c.diagnosis) ? c.diagnosis : []).slice(0, 5).map(d => ({ cls: str(d && d.class).slice(0, 20), area: str(d && d.area), finding: str(d && d.finding), evidence: str(d && d.evidence), fix: str(d && d.fix) })),
      self_check: str(c.self_check), habit: flawOf(c.habit) ? c.habit : null, habit_why: str(c.habit_why),
      sens: { verdict: ['keep', 'lower', 'raise', 'test'].includes(c.sens && c.sens.verdict) ? c.sens.verdict : 'test', note: str(c.sens && c.sens.note) },
      recheck: str(c.recheck) };
  }
  function localCoach() {
    const pr = profile(), D = deep(), have = pr.dims.filter(d => d.v != null).sort((a, b) => a.v - b.v);
    const weak = have.slice(0, 2), strong = have.slice(2).slice(-2).reverse();
    const diagnosis = [];
    const recentIns = Store.sessions.filter(s => s.mode !== 'sens').slice(-8).flatMap(s => rawInsights(s)).filter(i => i.bad);
    const counts = {}; for (const i of recentIns) { counts[i.k] = counts[i.k] || { i, n: 0 }; counts[i.k].n++; }
    Object.values(counts).sort((a, b) => b.n - a.n).slice(0, 2).forEach(({ i, n }) => diagnosis.push({ cls: n >= 3 ? 'Repeated' : i.cls, area: '', finding: i.t, evidence: `Showed up in ${n} of your last 8 runs.`, fix: '' }));
    for (const s of setupInsights()) diagnosis.push({ cls: 'Setup', area: 'Sensitivity', finding: s.t, evidence: '', fix: '' });
    if (weak[0]) diagnosis.push({ cls: 'Planning', area: weak[0].n, finding: `${weak[0].n} is your lowest skill (${Math.round(weak[0].v)}/100).`, evidence: `Based on ${weak[0].why}.`, fix: 'Your sessions mix this in while no single habit repeats.' });
    const ls = Store.sens[Store.sens.length - 1];
    let verdict = 'test', note = 'Run the sensitivity finder to check your sens.';
    if (ls) { const r = ls.rec / cfg.sens; verdict = r > 1.08 ? 'raise' : r < 0.92 ? 'lower' : 'keep'; note = `Your last sens test pointed to ${fmtS(ls.rec)} (you use ${fmtS(cfg.sens)}).`; }
    const P = prog(), cand = P.flaw ? flawOf(P.flaw.k) : (pickFlaw() || {}).F;
    const sc = calibRate();
    return { headline: weak.length ? `Biggest gain available: ${weak[0].n.toLowerCase()}.` : 'Play a session so there is something to analyse.',
      summary: have.length ? `Strongest: ${strong.map(d => d.n).join(', ') || '–'}. Weakest: ${weak.map(d => d.n).join(', ')}. ${D.tp ? `Flick throughput ${D.tp.toFixed(2)} bits/s.` : ''}${sc != null ? ` You read your own errors correctly ${Math.round(sc * 100)}% of the time.` : ''}` : 'Not enough runs yet.',
      strengths: strong.map(d => `${d.n} ${Math.round(d.v)}/100`), diagnosis: diagnosis.slice(0, 4), self_check: 'After each run: did your misses come from the movement or from the click?', habit: cand ? cand.k : null, habit_why: cand ? cand.habit : '',
      sens: { verdict, note }, recheck: 'Watch whether held habits stay held on cold runs.', ai: false, ts: Date.now(), runs: Store.sessions.length };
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
    const H = c.habit && flawOf(c.habit), P = prog(), cur = P.flaw && P.flaw.k;
    $('coachOut').innerHTML = `<div class="panel" style="grid-column:1/-1"><span class="small">${c.ai ? 'AI coach' : 'Built-in analysis'} · ${day(c.ts || Date.now())}${c.runs ? ` · based on ${Number(c.runs)} runs` : ''}</span><h3 id="coachHead">${esc(c.headline)}</h3><p class="lead">${esc(c.summary)}</p>
        ${c.strengths && c.strengths.length ? `<div class="row">${c.strengths.map(s => `<span class="chip on">${esc(s)}</span>`).join('')}</div>` : ''}
        ${c.self_check ? `<div class="question"><span class="tag">Ask yourself during the next session</span><b>${esc(c.self_check)}</b></div>` : ''}</div>
      <div class="panel"><h3>Diagnosis</h3><div class="diag">${(c.diagnosis || []).map(d => `<div class="dg"><span class="small">${esc(d.cls || '')}${d.area ? ' · ' + esc(d.area) : ''}</span><b>${esc(d.finding)}</b>${d.evidence ? `<span class="ev">Measured: ${esc(d.evidence)}</span>` : ''}${d.fix ? `<span class="fx">${esc(d.fix)}</span>` : ''}</div>`).join('')}</div>
        <p class="small">"Measured" lines come from your telemetry. The bold read and the fix are ${c.ai ? "the AI coach's interpretation" : 'rule-based'}.</p></div>
      <div class="panel"><h3>Habit to work on</h3>${H ? `<div class="dg" style="border-color:var(--gold)"><span class="small">${H.k === cur ? 'Agrees with your sessions' : 'Different from your sessions'}</span><b>${esc(H.n)}</b><span class="ev">${esc(c.habit_why || H.habit)}</span></div>
        ${H.k !== cur ? `<div class="row"><button class="ghost" id="coachHabit">Work on ${esc(H.n.toLowerCase())} next</button></div>` : ''}` : '<p class="muted">No habit suggestion.</p>'}
        <div class="dg" style="border-color:var(--ok)"><span class="small">Sensitivity</span><b>${V[c.sens && c.sens.verdict] || 'Test your sens'}</b><span class="ev">${esc(c.sens && c.sens.note)}</span></div>
        ${c.recheck ? `<p class="small">${esc(c.recheck)}</p>` : ''}</div>`;
    const ch = $('coachHabit'); if (ch) ch.onclick = () => { P.queue = [H.k].concat(P.queue.filter(k => k !== H.k)); if (P.flaw && P.flaw.k !== H.k) { P.parked[P.flaw.k] = Date.now(); P.flaw = null; } Store.saveCfg(); go('home'); };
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
  // Asked once, and only while both are still the starting guess: a web page can't read the mouse's DPI.
  function askMouse() {
    if (cfg.asked || cfg.dpi !== 800 || cfg.sens !== 0.8 || cfg.game !== 'dl' || Q || E.running) return;
    if (['pause', 'result', 'settings', 'heroes'].some(m => !$(m).hidden)) return; // busy: next visit
    show('ask'); $('askDpi').focus();
  }
  function asked() { cfg.asked = true; Store.saveCfg(); applyEngine(); show(null); render(); }
  $('askForm').onsubmit = e => { e.preventDefault(); cfg.dpi = clamp(+$('askDpi').value, 100, 32000); cfg.sens = +$('askSens').value; asked(); };
  $('askSkip').onclick = asked;
  $('copyData').onclick = async () => { try { await navigator.clipboard.writeText(JSON.stringify({ cfg, sessions: Store.sessions, sens: Store.sens, coach: Store.coach })); $('dataNote').textContent = 'Copied to clipboard.'; } catch (e) { $('dataNote').textContent = 'Copy was blocked by the browser.'; } };
  $('resetData').onclick = async () => {
    const b = $('resetData');
    if (b.textContent !== 'Click again to erase everything') { b.textContent = 'Click again to erase everything'; $('dataNote').textContent = 'This deletes every run, sens test and coach plan, here and in sync. It cannot be undone.'; return; }
    b.disabled = true; await Store.wipe(); b.disabled = false; b.textContent = 'Reset all data'; $('dataNote').textContent = 'All data erased.'; render();
  };

  /* =================== boot =================== */
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ view: cur }));
  function boot(d) {
    Store.loadLocal();
    delete cfg.arcs; delete cfg.focus; prog(); if (!Array.isArray(cfg.calib)) cfg.calib = [];
    $('scene').style.backgroundImage = 'url(assets/ui/full-plaza.jpg)';
    applyEngine();
    go(d && TABS.some(t => t[0] === d.view) ? d.view : wanted ? 'train' : 'home');
    fetch('heroes.json').then(r => r.json()).then(h => { if (Array.isArray(h)) { HEROES = h; if (!HEROES.some(x => x.id === cfg.hero)) cfg.hero = 'inferno'; applyEngine(); if (!Q) render(); } }).catch(() => {});
    Store.initCloud().then(askMouse, askMouse); // after the sync, or the answer would be newer than the synced settings and replace them
    if (window.claude && window.claude.use) window.claude.use('sample').then(s => { sample = s; if (cur === 'coach') renderCoachView(); });
  }
  if (/[?&]debug\b/.test(location.search)) window.__aim = { buildSession, commitPlan, progFinish, Store, prog, cfg: () => cfg, rawInsights, newTuner, flawOf, render, go };
  if (hot && hot.ready) hot.ready(boot); else boot((hot && hot.data) || {});
}
