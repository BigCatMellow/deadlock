// Deadlock Aim Coach engine: 3D view in metres, raw mouse input, hero guns with projectiles,
// Deadlock-style targets (heroes with head hitboxes, soul orbs, troopers) and per-target telemetry.
'use strict';
window.E = (() => {
  const D2R = Math.PI / 180, R2D = 180 / Math.PI, EYE = 1.6, G = 20.32; // eye height (m), Source gravity 800 in/s² in m/s²
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const sgn = v => (v < 0 ? -1 : 1);
  const now = () => performance.now() / 1000;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const addv = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const len = a => Math.hypot(a[0], a[1], a[2]);
  const HEAD = 'Bahnschrift, "Roboto Condensed", "Arial Narrow", system-ui, sans-serif';

  const cam = { yaw: 0, pitch: 0 };
  const B = { f: [0, 0, 1], r: [1, 0, 0], u: [0, 1, 0] };
  const S = { fov: 106, dpc: 0.022, xhair: 'cross', xc: '#8fd694', tc: '#f0a35c', snd: true, hero: '', gun: null, roster: [], backdrop: null };
  let cv, ctx, W2 = 0, H2 = 0, F = 1, dpr = 1;
  let R = null, hooks = {}, raw = null, skip = 0, ax = 0, ay = 0, spd = 0, vyaw = 0, lastYaw = 0, last = now();
  let fx = [], wait = null, ac = null, lockWaiters = [], down = false;

  /* ---------- math ---------- */
  function dirOf(yaw, pitch) { const y = yaw * D2R, p = pitch * D2R, cp = Math.cos(p); return [cp * Math.sin(y), Math.sin(p), cp * Math.cos(y)]; }
  function basis() {
    const y = cam.yaw * D2R, p = cam.pitch * D2R, cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p);
    B.f = [cp * sy, sp, cp * cy]; B.r = [cy, 0, -sy]; B.u = [-sp * sy, cp, -sp * cy];
  }
  const cam3 = P => [dot(P, B.r), dot(P, B.u), dot(P, B.f)];
  function proj(P) { const c = cam3(P); if (c[2] < 0.2) return null; return [W2 + c[0] / c[2] * F, H2 - c[1] / c[2] * F, c[2]]; }
  const yawOfP = P => Math.atan2(P[0], P[2]) * R2D;
  const pitchOfP = P => Math.atan2(P[1], Math.hypot(P[0], P[2])) * R2D;
  const angBetween = (y1, p1, y2, p2) => Math.acos(clamp(dot(dirOf(y1, p1), dirOf(y2, p2)), -1, 1)) * R2D;
  // closest distance² between segments p1-q1 and p2-q2 (Ericson); returns [d2, s along first]
  function segSeg(p1, q1, p2, q2) {
    const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r);
    let s, t;
    if (a <= 1e-9 && e <= 1e-9) return [dot(r, r), 0];
    if (a <= 1e-9) { s = 0; t = clamp(f / e, 0, 1); }
    else {
      const c = dot(d1, r);
      if (e <= 1e-9) { t = 0; s = clamp(-c / a, 0, 1); }
      else { const b = dot(d1, d2), den = a * e - b * b; s = den !== 0 ? clamp((b * f - c * e) / den, 0, 1) : 0; t = (b * s + f) / e; if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); } }
    }
    const c1 = addv(p1, d1, s), c2 = addv(p2, d2, t), d = sub(c1, c2);
    return [dot(d, d), s];
  }
  // Hit areas. Paper heroes: the head ring, and every part of the drawn figure. Troopers and heroes without a picture: capsule body + head
  // sphere. Orbs: sphere.
  // Where the line a to b goes through the sheet, which always faces you: [share of the way, metres right, metres up], or null.
  function onSheet(t, a, go) {
    const D = Math.hypot(t.p[0], t.p[2]), n = [t.p[0] / D, 0, t.p[2] / D], k = (D - dot(a, n)) / dot(go, n);
    if (!(k >= 0)) return null;
    const q = sub(addv(a, go, k), t.p); return [k, dot(q, tangent(t.p)), q[1]];
  }
  const headC = t => [t.p[0], t.p[1] + t.hy, t.p[2]];
  const aimPt = t => (t.kind === 'orb' ? t.p : [t.p[0], t.p[1] + t.hy * 0.78, t.p[2]]);
  function hitSeg(t, a, b) {
    if (t.kind === 'orb') { const [d2, s] = segSeg(a, b, t.p, t.p); return d2 <= (t.r + 0.05) ** 2 ? ['body', s] : null; }
    const hc = headC(t), [dh, sh] = segSeg(a, b, hc, hc);
    if (dh <= (t.hr + 0.04) ** 2) return ['head', sh];
    if (t.pic && window.Range) {
      const s = onSheet(t, a, sub(b, a)), on = Range.body(t, s ? s[1] : 0, s ? s[2] : 0);
      if (on !== null) return s && s[0] <= 1 && on ? ['body', s[0]] : null;
    }
    const lo = [t.p[0], t.p[1] + t.r, t.p[2]], hi = [t.p[0], t.p[1] + t.bh - t.r, t.p[2]], [db, sb] = segSeg(a, b, lo, hi);
    return db <= (t.r + 0.04) ** 2 ? ['body', sb] : null;
  }
  // The game's soul orbs: shots do nothing for the first 0.65 s, then it lights up and can be hit for 0.70 s. Measured in the real
  // game (trainer/AGENTS.md, "An orb on demand"). Orbs without `open` can be hit straight away.
  const ORB = { open: 0.65, life: 1.35 };
  const waiting = t => !!t.open && R.c - t.born < t.open;
  const rayHit = t => !waiting(t) && hitSeg(t, [0, 0, 0], addv([0, 0, 0], B.f, 200));
  function angTo(t) { const P = aimPt(t), l = len(P); return Math.acos(clamp(dot(P, B.f) / l, -1, 1)) * R2D; }
  const angR = t => Math.atan((t.kind === 'orb' ? t.r : t.r * 1.1) / Math.max(0.5, len(aimPt(t)))) * R2D;
  function local(t) { const c = cam3(aimPt(t)); return [Math.atan2(c[0], c[2]) * R2D, Math.atan2(c[1], c[2]) * R2D]; }
  const curDpc = () => S.dpc * (R ? (R.p.sensMult || 1) : 1);
  const maxFlick = () => Math.max(20, Math.min(60, S.fov / 2 - 6));

  /* ---------- audio ---------- */
  let noise = null;
  function tone(f, d, v, type) {
    if (!S.snd || !ac) return;
    try { const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + d); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d); } catch (e) {}
  }
  function plainShot() {
    try {
      if (!noise) { noise = ac.createBuffer(1, ac.sampleRate * 0.08, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); }
      const s = ac.createBufferSource(), g = ac.createGain(), fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 1800;
      s.buffer = noise; g.gain.value = 0.05; s.connect(fl).connect(g).connect(ac.destination); s.start();
    } catch (e) {}
  }

  // The game's own sounds (assets/sound, made by tests/aim_sounds): the picked hero's gun, and hit, headshot, kill and orb.
  // Until they are loaded, or when they can't be (page opened as a file), the plain sounds above play.
  const game = { list: null, buf: new Map(), last: {}, live: [], beam: null, hitShot: -1 };
  async function loadSounds() {
    if (!ac || !S.snd) return;
    try {
      if (!game.list) game.list = fetch('assets/sound/sounds.json').then(r => r.json()).catch(() => null);
      const list = await game.list; if (!list) { game.list = null; return; }
      game.ready = list; const g = list.guns[S.hero] || {};
      for (const f of [list.hit, list.crit, list.kill, list.orb, Object.values(g)].flat(3)) if (!game.buf.has(f)) {
        game.buf.set(f, null);
        fetch('assets/sound/' + f).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => game.buf.set(f, { b, v: level(b) })).catch(() => game.buf.delete(f));
      }
    } catch (e) {}
  }
  // The files are not equally loud: the loudest 50 ms of each is brought to the same level.
  function level(b) {
    const d = b.getChannelData(0), n = Math.floor(b.sampleRate * 0.05); let top = 1e-4;
    for (let i = 0; i < d.length; i += n) { let q = 0; const e = Math.min(d.length, i + n); for (let k = i; k < e; k++) q += d[k] * d[k]; top = Math.max(top, Math.sqrt(q / n)); }
    return Math.min(4, 0.2 / top);
  }
  function play(files, vol, loop) {
    const all = [files || []].flat().filter(f => game.buf.get(f)); if (!all.length) return null;
    const fresh = all.filter(f => f !== game.last[all[0]]), f = (fresh.length ? fresh : all)[Math.floor(Math.random() * (fresh.length || all.length))]; game.last[all[0]] = f;
    const { b, v } = game.buf.get(f), s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = b; s.loop = !!loop; g.gain.value = v * vol; s.connect(g).connect(ac.destination); s.start();
    return { stop(t) { try { g.gain.setTargetAtTime(0, ac.currentTime, t / 3); s.stop(ac.currentTime + t); } catch (e) {} } };
  }
  function endBeam() { const b = game.beam; if (!b) return; game.beam = null; clearTimeout(b.timer); b.voice.stop(0.08); play(b.gun.end, 0.4); }
  function shotSound() {
    if (!S.snd || !ac) return;
    const gun = game.ready && game.ready.guns[S.hero];
    if (gun && gun.loop) { // a beam: it sounds for as long as the shots keep coming
      if (!game.beam) { const voice = play(gun.loop, 0.4, true); if (!voice) return plainShot(); play(gun.start, 0.4); game.beam = { gun, voice }; }
      clearTimeout(game.beam.timer); game.beam.timer = setTimeout(endBeam, (R ? R.g.cycle : 0.1) * 1000 + 90); return;
    }
    const shot = gun && play(gun.fire, 0.5); if (!shot) return plainShot();
    game.live.push(shot); const echo = play(gun.tail, 0.22); if (echo) game.live.push(echo);
    while (game.live.length > 8) game.live.shift().stop(0.1); // fast guns: old echoes make room
  }
  // One sound per shot, not one per pellet; a headshot in the same shot still gets through.
  function hitSound(head, shot) {
    if (!S.snd || !ac) return;
    const key = shot * 2 + (head ? 1 : 0); if (key <= game.hitShot && shot === game.hitShot >> 1) return; game.hitShot = key;
    if (!play(game.ready && game.ready[head ? 'crit' : 'hit'], head ? 0.6 : 0.45)) tone(head ? 1320 : 880, 0.05, head ? 0.07 : 0.04);
  }
  function killSound(orb) { if (S.snd && ac && !play(game.ready && game.ready[orb ? 'orb' : 'kill'], 0.5)) tone(orb ? 1046 : 660, 0.12, 0.08, 'triangle'); }

  /* ---------- world: Deadlock backdrop strip + floor ---------- */
  const RINGS = [];
  {
    const ring = (Rr, y) => { const a = []; for (let d = 0; d <= 360; d += 3) { const r = d * D2R; a.push([Rr * Math.sin(r), y, Rr * Math.cos(r)]); } return a; };
    for (const Rr of [8, 16, 28, 44]) RINGS.push({ p: ring(Rr, -EYE), c: '#2a2822', w: 1 });
    for (let d = 0; d < 360; d += 30) { const r = d * D2R; RINGS.push({ p: [[6 * Math.sin(r), -EYE, 6 * Math.cos(r)], [60 * Math.sin(r), -EYE, 60 * Math.cos(r)]], c: '#24221d', w: 1 }); }
  }

  /* ---------- enemies ---------- */
  // Paper targets: only heroes with a picture, and not one that is already up.
  function pickEnemy() {
    const papers = window.Range ? S.roster.filter(h => Range.sheet(h.id)) : [], up = R ? R.targets.map(t => t.pic) : [], free = papers.filter(h => !up.includes(h.id));
    const r = free.length ? free : papers.length ? papers : S.roster; return r.length ? r[Math.floor(Math.random() * r.length)] : { name: 'Enemy', color: '#bca477', move: 6.7, dash: 10, dashT: 0.68 }; }
  // place an entity at yaw (deg, relative to world) and distance (m) on the ground
  function at(yaw, dist, y) { const r = yaw * D2R; return [dist * Math.sin(r), y == null ? -EYE : y, dist * Math.cos(r)]; }
  function mkHero(yaw, dist, extra) {
    const e = pickEnemy();
    return Object.assign({ kind: 'hero', pic: e.id, holes: [], p: at(yaw, dist), v: [0, 0, 0], k: R.p.size, r: 0.36 * R.p.size, bh: 1.55 * Math.max(1, R.p.size), hy: 1.72 * Math.max(1, R.p.size), hr: 0.16 * R.p.size, /* smaller: the head stays at head height; larger: the feet stay on the ground */ hp: 1, max: 1, born: R.c, id: ++R.tid, color: e.color, name: e.name, mv: e.move || 6.7, dashV: (e.dash || 10) / (e.dashT || 0.68) }, extra || {});
  }
  function mkOrb(yaw, dist, extra) {
    return Object.assign({ kind: 'orb', p: at(yaw, dist, -EYE + 0.9), v: [0, rand(2.6, 3.4), 0], r: 0.26 * R.p.size * (R.p.vary ? rand(0.8, 1.25) : 1), hp: 1, max: 1, born: R.c, id: ++R.tid, life: 1.9, color: Math.random() < 0.5 ? '#8fd694' : '#f0a35c' }, extra || {});
  }
  const dscale = (d, cap) => Math.min(d * (R.p.distMul || 1) * (R.p.vary ? rand(0.85, 1.15) : 1), Math.max(cap || 0, S.fov / 2 - 4));
  function relYaw(dmin, dmax) {
    let dx = sgn(Math.random() - 0.5) * dscale(rand(dmin, dmax), dmax);
    if (cam.yaw > 35 && dx > 0) dx = -dx; if (cam.yaw < -35 && dx < 0) dx = -dx;
    return cam.yaw + dx;
  }
  const gunShotDmg = () => { const g = S.gun; return g ? g.dmg * (g.once ? 1 : g.pellets) : 20; };
  // tangent (perpendicular to view line) unit vector on the ground for an entity
  const tangent = p => { const l = Math.hypot(p[0], p[2]) || 1; return [p[2] / l, 0, -p[0] / l]; };
  function strafe(t, dt, o) {
    // ADAD strafing along the tangent with snappy acceleration, optional jumps and dashes
    t.ai = t.ai || { dir: sgn(Math.random() - 0.5), sw: R.c + rand(0.25, 1.1), vy: 0, dash: 0 };
    const ai = t.ai, sp = (o.speed || t.mv) * R.p.speed;
    if (R.c > ai.sw) { ai.dir = -ai.dir; ai.sw = R.c + rand(o.minT || 0.25, o.maxT || 1.1); R.pend = { c: R.c, s: ai.dir }; }
    const off = Math.atan2(t.p[0], t.p[2]) * R2D - (t.home || 0);
    if (Math.abs(off) > (o.range || 18) && sgn(off) === sgn(ai.dir)) { ai.dir = -ai.dir; R.pend = { c: R.c, s: ai.dir }; }
    if (o.dash && ai.dash <= 0 && Math.random() < dt * 0.35) { ai.dash = 0.6; ai.dir = sgn(Math.random() - 0.5); R.pend = { c: R.c, s: ai.dir }; }
    ai.dash -= dt;
    const target = ai.dash > 0 ? t.dashV * Math.min(1.2, R.p.speed) : sp, tg = tangent(t.p);
    const cur = dot(t.v, tg), want = ai.dir * target, acc = 32;
    const nv = cur + clamp(want - cur, -acc * dt, acc * dt);
    t.v = [tg[0] * nv, t.v[1], tg[2] * nv];
    if (o.jump && t.p[1] <= -EYE + 1e-3 && Math.random() < dt * 0.55) t.v[1] = 5.4;
    t.v[1] -= (t.p[1] > -EYE + 1e-3 || t.v[1] > 0) ? 15 * dt : 0;
    t.p = addv(t.p, t.v, dt); if (t.p[1] < -EYE) { t.p[1] = -EYE; t.v[1] = 0; }
    // keep distance fixed so strafing doesn't drift in or out
    const d = Math.hypot(t.p[0], t.p[2]), want2 = t.dist || d; t.p[0] *= want2 / d; t.p[2] *= want2 / d;
  }

  /* ---------- scenarios ---------- */
  const SC = {};
  const def = (id, o) => { SC[id] = Object.assign({ id }, o); };
  const add = t => { R.targets.push(t); return t; };

  def('orbs', { name: 'Soul orbs', cat: 'Precision', type: 'click', count: 25, icon: 'orbs', desc: 'Flick practice: these orbs can be hit straight away. For the real window, play Orb timing.',
    spawn() { add(mkOrb(relYaw(6, Math.min(40, maxFlick())), rand(9, 18))); },
    init() { this.spawn(); }, kill() { this.spawn(); },
    tick(R, dt) { for (const t of R.targets) { t.v[1] -= 1.6 * dt; t.p = addv(t.p, t.v, dt); } } });

  // Teaches when to shoot, not only where: one orb at a time with the game's own window. A ring closes on the first half of them
  // and is full when the orb lights up; the rest have none, as in the game. free: its numbers mean something else than a flick drill's.
  def('orbtime', { name: 'Orb timing', cat: 'Timing', type: 'click', count: 20, icon: 'orbs', free: 1, fixed: 1, desc: 'The real orb window. Get on the orb while it is dim, and shoot the moment it lights up. You have 0.7 seconds. A ring shows the timing for the first half.',
    init(R) { R.next = 0.6; R.timing = { n: 0, hit: 0, clean: 0, early: 0, slow: 0, missed: 0, sum: 0 }; },
    tick(R, dt) {
      if (!R.targets.length && R.c >= R.next) { const t = add(mkOrb(relYaw(4, 26), rand(9, 18), Object.assign({ ring: R.timing.n < R.count / 2 }, ORB))); newSeg(); t.born = R.c; R.timing.n++; }
      for (const t of R.targets) { t.v[1] -= 1.6 * dt; t.p = addv(t.p, t.v, dt); }
    },
    kill(R) { R.next = R.c + rand(0.4, 1.5); } });
  function say(t, str, good) { fx.push({ k: 'say', d: t.p.slice(), c: now(), str, good }); }
  // How an orb of the timing drill ended. shotAt: when the winning shot was fired, or null if it got away.
  function timed(t, shotAt) {
    const T = R.timing; if (!T || !t.open) return;
    if (shotAt != null) {
      const late = Math.max(0, shotAt - t.born - t.open); T.hit++; T.sum += late;
      if (t.early) { T.early++; say(t, 'Hit, but you started too early', false); } else { T.clean++; say(t, `${late.toFixed(2)} s`, true); }
    } else if (t.tries) { T.missed++; say(t, 'Missed', false); }
    else if (t.early) { T.early++; say(t, 'Too early', false); }
    else { T.slow++; say(t, 'Too slow', false); }
  }

  def('peek', { name: 'Peek flicks', cat: 'Flicking', type: 'click', count: 20, icon: 'duel', desc: 'Enemy heroes step out 15° to 60° away. Drop them before they step back. Heads count more.',
    spawn() { const d = rand(12, 22); add(mkHero(relYaw(15, maxFlick()), d, { dist: d, hp: gunShotDmg() * 3, max: gunShotDmg() * 3, life: 2.6 })); },
    init() { this.spawn(); }, kill() { this.spawn(); } });

  def('headline', { name: 'Head line', cat: 'Control', type: 'click', count: 20, icon: 'aim', desc: 'Heroes stand left and right at the same height. One headshot drops them; keep your crosshair at head level.',
    spawn() { const d = rand(14, 22), g = S.gun, hs = g ? gunShotDmg() * g.crit : 30; add(mkHero(relYaw(10, maxFlick()), d, { dist: d, hp: hs * 0.95, max: hs * 0.95, life: 3, bodyMul: 0.25 })); },
    init() { this.spawn(); }, kill() { this.spawn(); } });

  def('reaction', { name: 'Reaction cross', cat: 'Reactivity', type: 'click', count: 10, icon: 'trick', desc: 'Wait. An enemy sprints across the gap at a random moment. Tag them before they are gone.',
    init(R) { R.next = rand(0.9, 2.4); },
    tick(R, dt) {
      if (!R.targets.length && R.c >= R.next) {
        const d = rand(12, 18), side = sgn(Math.random() - 0.5), y0 = cam.yaw - side * rand(14, 20);
        const t = add(mkHero(y0, d, { dist: d, hp: 1, max: 1, life: 1.8, run: side })); newSeg(); t.born = R.c;
      }
      for (const t of R.targets) if (t.run) { const tg = tangent(t.p), s = t.run * t.mv * 1.6 * R.p.speed; t.p = addv(t.p, tg, s * dt); }
    },
    kill(R) { R.next = R.c + rand(0.9, 2.4); } });

  def('strafe', { name: 'Duel strafe', cat: 'Tracking', type: 'track', dur: 30, icon: 'dodge', desc: 'One enemy hero strafes left and right at Deadlock speed. Track and kill, again and again.',
    spawn() { const d = rand(12, 18), t = add(mkHero(cam.yaw + rand(-6, 6), d, { dist: d })); t.home = yawOfP(t.p); t.hp = t.max = Math.max(300, gunShotDmg() * 14); },
    init() { this.spawn(); }, kill() { this.spawn(); },
    tick(R, dt) { for (const t of R.targets) strafe(t, dt, { range: 16 }); } });

  def('jumper', { name: 'Jump and dash', cat: 'Reactivity', type: 'track', dur: 30, icon: 'escape', desc: 'Strafing plus jumps and dashes. Stay on them through the sudden changes.',
    spawn() { const d = rand(11, 16), t = add(mkHero(cam.yaw + rand(-6, 6), d, { dist: d })); t.home = yawOfP(t.p); t.hp = t.max = Math.max(300, gunShotDmg() * 14); },
    init() { this.spawn(); }, kill() { this.spawn(); },
    tick(R, dt) { for (const t of R.targets) strafe(t, dt, { range: 20, jump: 1, dash: 1, minT: 0.2, maxT: 0.8 }); } });

  def('longrange', { name: 'Long range', cat: 'Precision', type: 'track', dur: 30, icon: 'match', desc: 'A strafing enemy 35 to 45 metres away. Your bullets take time to land: lead them.',
    spawn() { const d = rand(35, 45), t = add(mkHero(cam.yaw + rand(-4, 4), d, { dist: d })); t.home = yawOfP(t.p); t.hp = t.max = Math.max(300, gunShotDmg() * 12); },
    init() { this.spawn(); }, kill() { this.spawn(); },
    tick(R, dt) { for (const t of R.targets) strafe(t, dt, { range: 8, speed: t.mv * 0.8 }); } });

  def('teamfight', { name: 'Team fight', cat: 'Switching', type: 'track', dur: 30, icon: 'team', desc: 'Three enemies strafe at different ranges. Kill one, switch to the next.',
    spawn() { const d = rand(10, 22), t = add(mkHero(relYaw(10, Math.min(40, maxFlick())), d, { dist: d })); t.home = yawOfP(t.p); t.hp = t.max = Math.max(120, gunShotDmg() * 5); },
    init() { for (let i = 0; i < 3; i++) this.spawn(); }, kill() { this.spawn(); },
    tick(R, dt) { for (const t of R.targets) strafe(t, dt, { range: 10, speed: t.mv * 0.6 }); } });

  def('lane', { name: 'Orb lane', cat: 'Precision', type: 'click', dur: 40, icon: 'lane', desc: 'Troopers fight in front of you. When one dies, its soul orb pops: shoot it as soon as it lights up. Landing the last hit yourself is a bonus.',
    init(R) { R.lane = { next: 0.5, secured: 0, lost: 0, last: 0 }; },
    tick(R, dt) {
      const L = R.lane;
      if (R.c >= L.next && R.targets.filter(t => t.kind === 'troop').length < 4) {
        const yaw = cam.yaw + rand(-25, 25), d = rand(12, 17);
        add({ kind: 'troop', p: at(yaw, d), v: [0, 0, 0], r: 0.3, bh: 1.3, hy: 1.42, hr: 0.14, hp: 230, max: 230, drain: rand(25, 70), born: R.c, id: ++R.tid, noAcq: 1, color: Math.random() < 0.5 ? '#d0ab7c' : '#7fa6c9' });
        L.next = R.c + rand(0.8, 1.8);
      }
      for (const t of R.targets.slice()) {
        if (t.kind === 'troop') { t.hp -= t.drain * dt * rand(0.6, 1.4); if (t.hp <= 0) { R.targets.splice(R.targets.indexOf(t), 1); popOrb(t, false); } }
        else if (t.kind === 'orb') { t.v[1] -= 1.6 * dt; t.p = addv(t.p, t.v, dt); }
      }
    },
    killed(R, t) { if (t.kind === 'troop') { R.lane.last++; popOrb(t, true); } } });
  function popOrb(t, mine) { const o = add(mkOrb(yawOfP(t.p), Math.hypot(t.p[0], t.p[2]), { color: mine ? '#8fd694' : '#f0a35c', ...ORB })); o.p = [t.p[0], t.p[1] + 1.2, t.p[2]]; o.lane = 1; newSegFor(o); }

  // Paper heroes on three rails with soul orbs drifting between them. Mixed targets, so it does not feed the sens tuner or the habits.
  def('range', { name: 'Shooting range', cat: 'Warm-up', type: 'click', dur: 45, icon: 'aim', free: 1, desc: 'Paper heroes slide, hop and dash on rails while soul orbs float past. Shoot anything you like.',
    paper(rail) {
      const d = [6, 8.5, 12][rail] + rand(-0.6, 0.6), home = [-24, 20, -2][rail] + rand(-6, 6), t = add(mkHero(home, d, { dist: d, rail, home, hp: gunShotDmg() * 2, max: gunShotDmg() * 2 }));
      t.move = [{ range: 14, speed: t.mv * 0.45, minT: 0.8, maxT: 2.2 }, { range: 18, speed: t.mv * 0.8 }, { range: 14, speed: t.mv * 0.55, jump: 1 }, { range: 20, speed: t.mv * 0.6, dash: 1 }][Math.floor(Math.random() * 4)];
    },
    orb() { const s = sgn(Math.random() - 0.5), t = add(mkOrb(-s * rand(8, 34), rand(6, 11), { life: 7 })); t.p[1] = -EYE + rand(1.2, 3); t.v = [0, 0, 0]; t.drift = s * rand(0.7, 1.8); t.bob = rand(0, 6); },
    init() { for (let i = 0; i < 3; i++) this.paper(i); this.orb(); this.orb(); },
    kill(R, t) { if (t.kind === 'orb') this.orb(); else this.paper(t.rail); },
    tick(R, dt) {
      for (const t of R.targets) {
        if (t.kind === 'hero') strafe(t, dt, t.move);
        else { t.p = addv(t.p, tangent(t.p), t.drift * dt); t.p[1] += Math.cos(R.c * 1.9 + t.bob) * 0.45 * dt; }
      }
    } });

  /* ---------- run lifecycle ---------- */
  function newSeg() { R.seg = { c: R.c, yaw: cam.yaw, pitch: cam.pitch, path: 0, onset: null, hi: false, subs: 0, prim: null, miss: 0, nd: [], enter: null, inside: false, pass: 0, early: null, tr: [] }; }
  function newSegFor(t) { if (!R.targets.some(x => !x.noAcq && x !== t && !x.acq)) { newSeg(); R.seg.c = R.c; } }

  function start(id, p) {
    const d = SC[id];
    if (d.fixed) p = Object.assign({}, p, { adaptive: false });
    p = Object.assign({ size: 1, speed: 1, adaptive: false, sensMult: 1, distMul: 1, vary: false }, p || {});
    cam.yaw = 0; cam.pitch = 0; lastYaw = 0; down = false;
    const g = S.gun || { dmg: 20, pellets: 1, cycle: 0.2, burst: 1, ibt: 0, speed: 600, grav: 0.5, spread: 0.3, crit: 1.6, critEnd: 1.6, fs: 20, fe: 50, fscale: 0.3, pen: 0.2, pdecay: 2 };
    R = { d, p, g, c: 0, pre: 1.2, tid: 0, targets: [], recs: [], kills: [], hits: 0, miss: 0, shots: 0, shotHit: 0, pelHit: 0, pelHead: 0, dmg: 0, to: 0, fs: 0, paused: false, bul: [], shotId: 0, hitIds: new Set(),
      fire: { next: 0, burst: 0, pen: 0 },
      dur: p.dur || d.dur || 0, count: p.count || d.count || 0, tk: { t: 0, on: 0, err: 0, lag: 0, lagT: 0, rev: [], fireT: 0, onFire: 0 }, win: { t: 0, on: 0 }, pend: null };
    newSeg(); d.init(R);
  }

  // first bullet hit on a target ends the acquisition segment
  function acquire(t, b) {
    const s = R.seg, ar = angR(t), P = b.tp, ty = yawOfP(P), tp = pitchOfP(P);
    const cs = Math.cos((tp + s.pitch) / 2 * D2R);
    const v0 = [(ty - s.yaw) * cs, tp - s.pitch], L2 = Math.max(0.0001, v0[0] ** 2 + v0[1] ** 2), L = Math.sqrt(L2);
    const pr = s.prim || { yaw: b.cy, pitch: b.cp }, e = [(pr.yaw - s.yaw) * cs, pr.pitch - s.pitch];
    const pj = (e[0] * v0[0] + e[1] * v0[1]) / L2, lat = Math.abs(e[0] * v0[1] - e[1] * v0[0]) / L2 * 100;
    const dist = angBetween(s.yaw, s.pitch, ty, tp);
    let dirErr = null;
    if (s.early && dist > 6) { const ve = [(s.early.yaw - s.yaw) * cs, s.early.pitch - s.pitch], le = Math.hypot(ve[0], ve[1]); if (le > 0) dirErr = Math.acos(clamp((ve[0] * v0[0] + ve[1] * v0[1]) / (le * L), -1, 1)) * R2D; }
    const start = Math.max(s.c, t.born + (t.open || 0)), fc = Math.max(b.fc, start);
    R.recs.push({ c: R.c, mt: fc - start, rt: s.onset != null ? Math.max(0, s.onset - start) : null, d: dist, w: 2 * ar, path: s.path, os: clamp((pj - 1) * 100, -100, 150), lat: clamp(lat, 0, 150),
      subs: Math.max(0, s.subs - 1), miss: s.miss, ang: Math.atan2(v0[1], v0[0]) * R2D, nd: s.nd, big: L > 8, dwell: b.enter != null ? Math.max(0, b.fc - b.enter) : 0, pass: s.pass, dirErr, cspd: b.spd,
      tr: { p: s.tr, t: [+(ty - s.yaw).toFixed(2), +(tp - s.pitch).toFixed(2)], r: +ar.toFixed(2), e: s.prim ? [+(s.prim.yaw - s.yaw).toFixed(2), +(s.prim.pitch - s.pitch).toFixed(2)] : null }, travel: R.c - b.fc });
    t.acq = 1;
    if (hooks.acq && !R.d.free) hooks.acq(R.recs[R.recs.length - 1], R.p);
    newSeg();
  }

  function killT(t) {
    R.targets.splice(R.targets.indexOf(t), 1);
    if (!t.noAcq) { R.kills.push({ ttk: R.c - t.born, kind: t.kind }); }
    fx.push({ k: 'pop', d: aimPt(t), c: now(), r: t.kind === 'orb' ? t.r : 0.5, col: t.kind === 'orb' ? t.color : '#f0dca8' });
    if (t.pic) fx.push({ k: 'fall', t, c: now() });
    killSound(t.kind === 'orb');
    if (t.lane) R.lane.secured++;
    if (R.p.adaptive && R.d.type === 'click' && !t.noAcq) R.p.size = R.seg.miss === 0 ? Math.max(0.5, R.p.size * 0.97) : Math.min(1.8, R.p.size * 1.05);
    if (R.d.killed) R.d.killed(R, t);
    if (!t.noAcq && !t.lane && R.d.kill) R.d.kill(R, t);
    checkEnd();
  }
  function damage(t, part, b) {
    if (R.g.once) { if (t.shot === b.id) return; t.shot = b.id; } // all pellets of a shot together do the damage once (Drifter)
    const g = R.g, dist = b.dist, fall = dist <= g.fs ? 1 : dist >= g.fe ? g.fscale : 1 - (1 - g.fscale) * (dist - g.fs) / Math.max(1, g.fe - g.fs);
    const crit = part === 'head' ? g.crit + (g.critEnd - g.crit) * clamp((dist - 12.7) / 25.4, 0, 1) : (t.bodyMul || 1);
    const dmg = g.dmg * fall * crit;
    R.dmg += dmg; R.pelHit++; if (part === 'head') R.pelHead++;
    if (!R.hitIds.has(b.id)) { R.hitIds.add(b.id); R.shotHit++; }
    if (!t.acq && !t.noAcq) acquire(t, b);
    t.hp -= dmg;
    if (t.hp <= 0) timed(t, b.fc);
    fx.push({ k: part === 'head' ? 'hs' : 'hit', c: now(), n: Math.round(dmg), d: b.p.slice() });
    hitSound(part === 'head', b.id);
    if (t.hp <= 0 && R.targets.includes(t)) killT(t);
  }

  // Holding fire widens the spread, as in the game: each shot adds a share (pen), it fades (pdecay per second), and a full
  // share is the gun's own maximum in degrees (penMax; Wraith 0.2). abilities.vdata: m_AimingShootSpreadPenalty.
  const spreadGrowth = (g, share) => { const a = g.penMin || 0, b = g.penMax ?? 0.5; return a + (b - a) * clamp(share, 0, 1); };
  // Where a pellet goes, in degrees right and up of the crosshair. A shotgun has a fixed place for each pellet (pat) and a
  // little spread around it (patSpread: the share of the gun's spread); its first pellet goes dead centre. abilities.vdata:
  // m_vecScatterOffsets x m_flPelletScatterFactor, m_flPelletScatterSpreadFactor. Other guns: anywhere within the spread.
  function pelletAt(g, k, spread) {
    const p = g.pat ? g.pat[k % g.pat.length] : [0, 0], most = !g.pat ? spread : k || g.patFirst ? spread * g.patSpread : 0;
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * most; return [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r];
  }
  function fireShot() {
    const g = R.g, f = R.fire;
    basis();
    const id = ++R.shotId; R.shots++;
    let enter = null, inside = false;
    for (const t of R.targets) if (!t.noAcq && rayHit(t)) { inside = true; break; }
    if (inside && R.seg.inside) enter = R.seg.enter;
    const spread = g.spread + spreadGrowth(g, f.pen);
    for (let k = 0; k < g.pellets; k++) {
      const [x, y] = pelletAt(g, k, spread), dir = addv(addv(B.f, B.r, Math.tan(x * D2R)), B.u, Math.tan(y * D2R)), l = len(dir);
      const v = dir.map(x => x / l * g.speed);
      R.bul.push({ id, p: [0, 0, 0], v, dist: 0, life: 2, fc: R.c, cy: cam.yaw, cp: cam.pitch, spd, enter, tp: null });
    }
    f.pen = Math.min(1, f.pen + (g.pen || 0));
    shotSound();
    // Shots near an orb count as too early when the bullet gets there before it lights up.
    let held = false;
    for (const t of R.targets) if (t.open) {
      const near = angTo(t) < Math.max(3, 3 * angR(t)), early = R.c + len(t.p) / g.speed < t.born + t.open;
      if (near && early) { t.early = (t.early || 0) + 1; held = true; } else if (!early) t.tries = (t.tries || 0) + 1;
    }
    if (!inside && !held) { // a shot fired with nothing under the crosshair: record how close it was
      let near = 1e9; for (const t of R.targets) if (!t.noAcq && !waiting(t)) near = Math.min(near, angTo(t) / angR(t));
      if (near < 1e9) { R.seg.nd.push(near); R.seg.miss++; }
    }
    if (g.burst > 1) { f.burst = f.burst > 0 ? f.burst - 1 : g.burst - 1; f.next = R.c + (f.burst > 0 ? Math.max(0.03, g.ibt) : g.cycle); }
    else f.next = R.c + g.cycle;
  }
  // Leave a hole where a bullet goes through a paper target. Looks only: hitSeg decides what counts.
  function punch(t, a, dir, reach) {
    if (!t.pic || !window.Range) return;
    const s = onSheet(t, a, dir); if (!s || s[0] > reach) return;
    if (Range.onPaper(t, s[1], s[2])) { t.holes.push([s[1], s[2], Math.random() * 6]); if (t.holes.length > 40) t.holes.shift(); }
  }
  function stepBullets(dt) {
    const grav = G * (R.g.grav || 0);
    for (const b of R.bul.slice()) {
      const a = b.p, nb = addv(a, b.v, dt); b.v = [b.v[0], b.v[1] - grav * dt, b.v[2]];
      let best = null;
      for (const t of R.targets) { const h = !waiting(t) && hitSeg(t, a, nb); if (h && (!best || h[1] < best[2])) best = [t, h[0], h[1]]; }
      const step = len(sub(nb, a)), go = sub(nb, a);
      for (const t of R.targets) if (!best) punch(t, a, go, 1); else if (t === best[0]) punch(t, a, go, 1e3); else punch(t, a, go, best[2]);
      if (best) {
        b.dist += step * best[2]; b.p = addv(a, sub(nb, a), best[2]); b.tp = aimPt(best[0]);
        R.bul.splice(R.bul.indexOf(b), 1); damage(best[0], best[1], b); if (!R) return; continue;
      }
      b.p = nb; b.dist += step; b.life -= dt;
      if (b.life <= 0 || b.dist > 150 || b.p[1] < -EYE - 0.2) { R.bul.splice(R.bul.indexOf(b), 1); if (!R.hitIds.has(b.id) && !R.bul.some(x => x.id === b.id)) R.miss++; }
    }
  }

  function trackTel(dt) {
    basis();
    let tg = null, ba = 1e9; for (const t of R.targets) { if (t.noAcq) continue; const a = angTo(t); if (a < ba) { ba = a; tg = t; } }
    if (!tg) return;
    const on = !!rayHit(tg);
    R.tk.t += dt; R.tk.err += ba * dt; if (on) R.tk.on += dt; if (down) { R.tk.fireT += dt; if (on) R.tk.onFire += dt; }
    const sp = Math.hypot(tg.v[0], tg.v[2]);
    if (sp > 1.5 && R.d.id !== 'teamfight') {
      const tgv = tangent(tg.p), dirS = sgn(dot(tg.v, tgv)), ty = yawOfP(aimPt(tg));
      R.tk.lag += (cam.yaw - ty) * dirS * dt; R.tk.lagT += dt;
    }
    if (R.pend) {
      const el = R.c - R.pend.c;
      const tgv = tangent(tg.p), mv = sgn(dot(tg.v, tgv));
      if (sgn(vyaw) === mv && Math.abs(vyaw) > 8 && el > 0.02) { R.tk.rev.push(el); R.pend = null; }
      else if (el > 0.7) { R.tk.rev.push(0.7); R.pend = null; }
    }
    if (R.p.adaptive) {
      R.win.t += dt; if (on) R.win.on += dt;
      if (R.win.t >= 1) { const fr = R.win.on / R.win.t; if (fr > 0.65) R.p.speed = Math.min(1.8, R.p.speed * 1.05); else if (fr < 0.4) R.p.speed = Math.max(0.5, R.p.speed * 0.95); R.win = { t: 0, on: 0 }; }
    }
  }

  function checkEnd() { if (R && R.count && R.kills.length + R.to >= R.count) end(); }
  function end() {
    if (!R) return;
    const out = { id: R.d.id, p: R.p, c: R.c, recs: R.recs, kills: R.kills, hits: R.kills.length, miss: R.miss, shots: R.shots, shotHit: R.shotHit, pelHit: R.pelHit, pelHead: R.pelHead, dmg: R.dmg, to: R.to, fs: R.fs, tk: R.tk, gunDps: R.g.dps || 0, lane: R.lane || null, timing: R.timing || null };
    R = null; fx = []; down = false;
    hooks.done && hooks.done(out);
  }

  function step(dt, mv) {
    if (wait || !R) return;
    const f = R.fire;
    if (R.pre > 0) { R.pre -= dt; if (R.pre <= 0) { R.c = 0; newSeg(); for (const t of R.targets) t.born = 0; } return; }
    R.c += dt;
    const s = R.seg;
    s.path += mv;
    if (s.onset == null && spd > 25) s.onset = R.c;
    if (!s.hi && spd > 18) { s.hi = true; s.subs++; }
    else if (s.hi && spd < 8) { s.hi = false; if (!s.prim) s.prim = { yaw: cam.yaw, pitch: cam.pitch }; }
    if (s.tr.length < 150) s.tr.push([+(cam.yaw - s.yaw).toFixed(2), +(cam.pitch - s.pitch).toFixed(2)]);
    if (!s.early && angBetween(s.yaw, s.pitch, cam.yaw, cam.pitch) > 2) s.early = { yaw: cam.yaw, pitch: cam.pitch };
    basis();
    let ins = false; for (const t of R.targets) if (!t.noAcq && !t.acq && rayHit(t)) { ins = true; break; }
    if (ins && !s.inside) { s.inside = true; s.enter = R.c; } else if (!ins && s.inside) { s.inside = false; s.pass++; }
    // gun
    f.pen = Math.max(0, f.pen - (R.g.pdecay || 2) * dt);
    if (R.c >= f.next && (down || f.burst > 0)) fireShot();
    stepBullets(dt); if (!R) return;
    if (R.d.tick) R.d.tick(R, dt);
    if (!R) return;
    if (R.d.type === 'track') trackTel(dt);
    for (const t of R.targets.slice()) {
      if (t.life && R.c - t.born > t.life) {
        R.targets.splice(R.targets.indexOf(t), 1);
        timed(t, null);
        if (!t.noAcq) {
          if (!t.acq && !t.lane) R.recs.push({ c: R.c, mt: t.life, rt: null, d: angBetween(s.yaw, s.pitch, yawOfP(aimPt(t)), pitchOfP(aimPt(t))), w: 2 * angR(t), path: s.path, os: 0, lat: 0, subs: 0, miss: s.miss, ang: 0, nd: s.nd, fail: 1, dwell: null, pass: s.pass, dirErr: null, cspd: null });
          if (t.lane) R.lane.lost++; else R.to++;
          if (R.p.adaptive && R.d.type === 'click') R.p.size = Math.min(1.8, R.p.size * 1.08);
          if (!t.acq) newSeg();
          if (!t.lane && R.d.kill) R.d.kill(R, t);
          checkEnd(); if (!R) return;
        }
      }
    }
    if (R.dur && R.c >= R.dur) end();
  }

  /* ---------- render ---------- */
  function poly(pts) { ctx.beginPath(); let pen = false; for (const p of pts) { const s = proj(p); if (!s) { pen = false; continue; } if (pen) ctx.lineTo(s[0], s[1]); else { ctx.moveTo(s[0], s[1]); pen = true; } } ctx.stroke(); }
  function wrap(str, maxW, size) {
    ctx.font = `500 ${size * dpr}px "Segoe UI", system-ui, sans-serif`;
    const out = [];
    for (const para of String(str).split('\n')) {
      let line = '';
      for (const w of para.split(' ')) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
      out.push(line);
    }
    return out;
  }
  function text(str, x, y, size, col, caps, align) {
    ctx.fillStyle = col; ctx.font = `${caps ? 700 : 500} ${size * dpr}px ${caps ? HEAD : '"Segoe UI", system-ui, sans-serif'}`; ctx.textAlign = align || 'center';
    if ('letterSpacing' in ctx) ctx.letterSpacing = caps ? `${0.06 * size * dpr}px` : '0px';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 12 * dpr; ctx.fillText(caps ? String(str).toUpperCase() : str, x, y); ctx.shadowBlur = 0;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  }
  function backdrop() {
    const img = S.backdrop; if (!img || !img.complete || !img.naturalWidth) return;
    // the strip wraps the horizon: 90° of yaw per image width, from 2° below to ~20° above eye level
    const span = 90, iw = img.naturalWidth, ih = img.naturalHeight, top = 21, bot = -3, stepD = 1.5;
    // flat top and bottom edges (a billboard band), perspective only across: avoids a stepped skyline
    const cT = proj(dirOf(cam.yaw, top).map(v => v * 100)), cB = proj(dirOf(cam.yaw, bot).map(v => v * 100));
    if (!cT || !cB) return;
    const yT = [0, cT[1]], yB = [0, cB[1]];
    for (let a = Math.floor((cam.yaw - S.fov / 2 - 6) / stepD) * stepD; a < cam.yaw + S.fov / 2 + 6; a += stepD) {
      const p1 = proj(dirOf(a, 0).map(v => v * 100)), p2 = proj(dirOf(a + stepD, 0).map(v => v * 100));
      if (!p1 || !p2) continue;
      const u = (((a % span) + span) % span) / span * iw, uw = stepD / span * iw;
      ctx.drawImage(img, u, 0, Math.min(uw, iw - u), ih, p1[0], yT[1], p2[0] - p1[0] + 1, yB[1] - yT[1]);
    }
    { const gt = ctx.createLinearGradient(0, cT[1], 0, cT[1] + 50 * dpr); gt.addColorStop(0, 'rgba(17,20,19,1)'); gt.addColorStop(1, 'rgba(17,20,19,0)'); ctx.fillStyle = gt; ctx.fillRect(0, cT[1] - 1, cv.width, 50 * dpr); }
    const hz = proj(dirOf(cam.yaw, 0).map(v => v * 100));
    if (hz) { const gr = ctx.createLinearGradient(0, hz[1] - 60 * dpr, 0, hz[1] + 30 * dpr); gr.addColorStop(0, 'rgba(17,20,19,0)'); gr.addColorStop(1, 'rgba(17,20,19,.92)'); ctx.fillStyle = gr; ctx.fillRect(0, hz[1] - 60 * dpr, cv.width, 90 * dpr); }
  }
  function drawHero(t) {
    const feet = proj(t.p), top = proj([t.p[0], t.p[1] + t.bh, t.p[2]]), hc = proj(headC(t));
    if (!feet || !top || !hc) return;
    const z = feet[2], w = t.r * F / z, hr = t.hr * F / z;
    const x = feet[0], yT = top[1], yB = feet[1];
    const gr = proj([t.p[0], -EYE, t.p[2]]), paper = window.Range && t.pic && Range.draw(ctx, t, x, yB, gr ? gr[1] : yB, (yB - hc[1]) / t.hy);
    if (!paper) {
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x, yB, w * 1.2, w * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = t.color; ctx.strokeStyle = '#111413'; ctx.lineWidth = Math.max(1, 2 * dpr);
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x - w, yT, w * 2, yB - yT, w); else ctx.rect(x - w, yT, w * 2, yB - yT); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x - w * 0.55, yT + (yB - yT) * 0.12, w * 0.35, (yB - yT) * 0.5);
    ctx.fillStyle = '#e9dfcb'; ctx.beginPath(); ctx.arc(hc[0], hc[1], hr, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = t.color; ctx.lineWidth = Math.max(1, hr * 0.25); ctx.stroke();
    }
    if (t.max > 1) {
      const bw = Math.max(28 * dpr, w * 3), by = hc[1] - hr - (paper ? 0.24 * F / z : 0) - 12 * dpr, fr = clamp(t.hp / t.max, 0, 1);
      ctx.fillStyle = 'rgba(15,18,17,.85)'; ctx.fillRect(x - bw / 2 - 1, by - 1, bw + 2, 6 * dpr + 2);
      ctx.fillStyle = t.kind === 'troop' ? t.color : '#c94f3d'; ctx.fillRect(x - bw / 2, by, bw * fr, 6 * dpr);
    }
  }
  // The rail a paper target runs on.
  function drawRail(t) {
    if (!t.pic || !t.dist || !window.Range || !Range.sheet(t.pic)) return;
    const mid = t.home != null ? t.home : yawOfP(t.p), half = t.move || t.home != null ? 24 : 6, pts = [];
    for (let a = -half; a <= half; a += 2) pts.push(at(mid + a, t.dist));
    ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 5 * dpr; poly(pts); ctx.strokeStyle = '#7e6b47'; ctx.lineWidth = 1.5 * dpr; poly(pts);
  }
  // A dropped target tips back onto the floor.
  function drawFall(f, k) {
    const g = proj([f.t.p[0], -EYE, f.t.p[2]]); if (!g) return;
    ctx.save(); ctx.globalAlpha = 1 - k * k; ctx.translate(0, g[1]); ctx.scale(1, Math.max(0.04, Math.cos(k * Math.PI / 2))); ctx.translate(0, -g[1]); drawHero(Object.assign({}, f.t, { max: 1 })); ctx.restore();
  }
  function drawOrb(t) {
    const s = proj(t.p); if (!s) return;
    const r = t.r * F / s[2];
    if (waiting(t)) { // dim: shots do nothing yet
      const left = 1 - (R.c - t.born) / t.open;
      ctx.globalAlpha = R.pre > 0 ? 0.3 : 0.75; ctx.fillStyle = t.color + '66'; ctx.beginPath(); ctx.arc(s[0], s[1], r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = t.color; ctx.lineWidth = Math.max(1, r * 0.2); ctx.stroke();
      if (t.ring) { ctx.globalAlpha = 0.9; ctx.strokeStyle = '#f1e4c8'; ctx.lineWidth = 2 * dpr; ctx.beginPath(); ctx.arc(s[0], s[1], r * (1 + 2.6 * left), 0, Math.PI * 2); ctx.stroke(); }
      ctx.globalAlpha = 1; return;
    }
    const fade = t.open ? 1 : t.life ? clamp(1 - (R.c - t.born) / t.life, 0.25, 1) : 1;
    const g = ctx.createRadialGradient(s[0], s[1], r * 0.2, s[0], s[1], r * 2.4);
    g.addColorStop(0, t.color); g.addColorStop(0.42, t.color + 'aa'); g.addColorStop(1, t.color + '00');
    ctx.globalAlpha = fade * (R.pre > 0 ? 0.4 : 1);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s[0], s[1], r * 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff8e8'; ctx.beginPath(); ctx.arc(s[0], s[1], r * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = t.color; ctx.lineWidth = Math.max(1, r * 0.18); ctx.beginPath(); ctx.arc(s[0], s[1], r, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  function draw(t) {
    const W = cv.width, H = cv.height; if (!W || !H) return;
    W2 = W / 2; H2 = H / 2; F = W2 / Math.tan(S.fov / 2 * D2R); basis();
    ctx.fillStyle = '#111413'; ctx.fillRect(0, 0, W, H);
    backdrop();
    const hz = proj(dirOf(cam.yaw, 0).map(v => v * 100));
    if (hz) { ctx.fillStyle = '#151816'; ctx.fillRect(0, hz[1], W, H - hz[1]); ctx.strokeStyle = '#7e6b47'; ctx.lineWidth = dpr; ctx.beginPath(); ctx.moveTo(0, hz[1]); ctx.lineTo(W, hz[1]); ctx.stroke(); }
    for (const s of RINGS) { ctx.strokeStyle = s.c; ctx.lineWidth = s.w * dpr; poly(s.p); }
    if (R && !wait) {
      const list = R.targets.slice().sort((a, b) => len(b.p) - len(a.p));
      for (const tg of list) drawRail(tg);
      for (const f of fx) if (f.k === 'fall') drawFall(f, clamp((t - f.c) / 0.35, 0, 1));
      for (const tg of list) {
        ctx.globalAlpha = R.pre > 0 ? 0.4 : 1;
        if (tg.kind === 'orb') drawOrb(tg); else drawHero(tg);
        ctx.globalAlpha = 1;
        const P = proj(aimPt(tg));
        if (!P || P[0] < -30 || P[0] > W + 30 || P[1] < -30 || P[1] > H + 30) if (!tg.noAcq && R.targets.length <= 4) {
          const e = local(tg), a = Math.atan2(-e[1], e[0]), Rr = Math.min(W, H) / 2 - 28 * dpr, x = W2 + Math.cos(a) * Rr, y = H2 + Math.sin(a) * Rr;
          ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = tg.kind === 'orb' ? tg.color : '#f0dca8'; ctx.beginPath(); ctx.moveTo(12 * dpr, 0); ctx.lineTo(-8 * dpr, -9 * dpr); ctx.lineTo(-8 * dpr, 9 * dpr); ctx.fill(); ctx.restore();
        }
      }
      ctx.strokeStyle = 'rgba(240,220,168,.55)'; ctx.lineWidth = dpr;
      for (const b of R.bul) { const a = proj(b.p), c = proj(addv(b.p, b.v, -0.012)); if (a && c) { ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(a[0], a[1]); ctx.stroke(); } }
      if (R.pre > 0) text('Ready', W2, H2 - 70 * dpr, 40, '#f1e4c8', 1);
      if (R.lane) text(`Souls ${R.lane.secured}  ·  lost ${R.lane.lost}`, 30 * dpr, H - 40 * dpr, 18, '#bca477', 1, 'left');
    }
    fx = fx.filter(f => t - f.c < (f.k === 'pop' ? 0.25 : f.k === 'fall' ? 0.35 : f.k === 'say' ? 0.9 : 0.6));
    for (const f of fx) {
      if (f.k === 'fall') continue;
      if (f.k === 'say') { const s = proj(f.d); if (s) { ctx.globalAlpha = clamp((0.9 - t + f.c) * 4, 0, 1); text(f.str, s[0], s[1] + 46 * dpr, 24, f.good ? '#8fd694' : '#f0a35c', 1); ctx.globalAlpha = 1; } continue; }
      const k = (t - f.c) / (f.k === 'pop' ? 0.25 : 0.6);
      if (f.k === 'pop') { const s = proj(f.d); if (!s) continue; ctx.strokeStyle = f.col; ctx.globalAlpha = 1 - k; ctx.lineWidth = 2 * dpr; ctx.beginPath(); ctx.arc(s[0], s[1], f.r * F / s[2] * (1 + k * 1.6), 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
      else {
        const s = proj(f.d); if (s) text(String(f.n), s[0] + 10 * dpr, s[1] - 14 * dpr - k * 22 * dpr, f.k === 'hs' ? 20 : 15, f.k === 'hs' ? '#ffd76a' : '#f1e4c8', 1);
        if (k < 0.25) { const c = f.k === 'hs' ? '#ffd76a' : '#ffffff', m = 5 * dpr, n = 10 * dpr; ctx.strokeStyle = c; ctx.lineWidth = 2 * dpr; ctx.beginPath(); ctx.moveTo(W2 - n, H2 - n); ctx.lineTo(W2 - m, H2 - m); ctx.moveTo(W2 + n, H2 - n); ctx.lineTo(W2 + m, H2 - m); ctx.moveTo(W2 - n, H2 + n); ctx.lineTo(W2 - m, H2 + m); ctx.moveTo(W2 + n, H2 + n); ctx.lineTo(W2 + m, H2 + m); ctx.stroke(); }
      }
    }
    if (wait) {
      ctx.fillStyle = 'rgba(15,18,17,.66)'; ctx.fillRect(0, 0, W, H);
      const o = wait.o || {};
      if (o.tag) text(o.tag, W2, H2 - 124 * dpr, 14, '#bca477', 1);
      text(wait.title, W2, H2 - 76 * dpr, 40, '#f1e4c8', 1);
      ctx.strokeStyle = '#bca477'; ctx.lineWidth = dpr; ctx.beginPath(); ctx.moveTo(W2 - 115 * dpr, H2 - 58 * dpr); ctx.lineTo(W2 + 115 * dpr, H2 - 58 * dpr); ctx.moveTo(W2 - 115 * dpr, H2 - 54 * dpr); ctx.lineTo(W2 + 115 * dpr, H2 - 54 * dpr); ctx.stroke();
      let ly = H2 - 26 * dpr;
      if (wait.sub) for (const ln of wrap(wait.sub, Math.min(W * 0.8, 760 * dpr), 17)) { text(ln, W2, ly, 17, '#b8b2a5'); ly += 24 * dpr; }
      if (o.note) { ly += 6 * dpr; for (const ln of wrap(o.note, Math.min(W * 0.8, 760 * dpr), 17)) { text(ln, W2, ly, 17, o.good ? '#8fd694' : '#f0a35c'); ly += 24 * dpr; } }
      text('Click to start', W2, Math.max(H2 + 70 * dpr, ly + 30 * dpr), 18, '#8fd694', 1);
    }
    drawXhair();
  }
  function drawXhair() {
    const c = 6 * dpr, g = 4 * dpr;
    ctx.strokeStyle = S.xc; ctx.fillStyle = S.xc; ctx.lineWidth = 2 * dpr; ctx.beginPath();
    if (S.xhair === 'cross') { ctx.moveTo(W2 - g - c, H2); ctx.lineTo(W2 - g, H2); ctx.moveTo(W2 + g, H2); ctx.lineTo(W2 + g + c, H2); ctx.moveTo(W2, H2 - g - c); ctx.lineTo(W2, H2 - g); ctx.moveTo(W2, H2 + g); ctx.lineTo(W2, H2 + g + c); ctx.stroke(); }
    else if (S.xhair === 'circle') { ctx.arc(W2, H2, 7 * dpr, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillRect(W2 - dpr, H2 - dpr, 2 * dpr, 2 * dpr);
  }

  function frame() {
    const t = now(), dt = Math.min(0.05, t - last) || 0.016; last = t;
    const mv = Math.hypot(ax, ay) * curDpc(); ax = ay = 0;
    spd = spd * 0.5 + (mv / dt) * 0.5;
    vyaw = vyaw * 0.6 + ((cam.yaw - lastYaw) / dt) * 0.4; lastYaw = cam.yaw;
    if (R && !R.paused && locked()) step(dt, mv);
    else if (!R && !wait && !locked()) { cam.yaw += 3 * dt; cam.pitch = 3 + Math.sin(t / 4) * 3; lastYaw = cam.yaw; }
    draw(t);
    if (hooks.hud) hooks.hud(R && !wait ? hudInfo() : null);
    requestAnimationFrame(frame);
  }
  function hudInfo() {
    const acc = R.shots ? Math.round(R.shotHit / R.shots * 100) : 100, hs = R.pelHit ? Math.round(R.pelHead / R.pelHit * 100) : 0;
    const base = { name: R.d.name, acc, hs, kills: R.kills.length, track: R.d.type === 'track' ? Math.round(R.tk.t ? R.tk.on / R.tk.t * 100 : 0) : null };
    if (R.dur) return Object.assign(base, { prog: R.c / R.dur, left: Math.max(0, Math.ceil(R.dur - R.c)) + 's' });
    return Object.assign(base, { prog: (R.kills.length + R.to) / R.count, left: `${R.kills.length + R.to}/${R.count}` });
  }

  /* ---------- input ---------- */
  const locked = () => !!cv && document.pointerLockElement === cv;
  async function lock() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
    loadSounds();
    if (locked()) return true;
    const p = new Promise(res => { lockWaiters.push(res); setTimeout(() => res(locked()), 3000); });
    try { const q = cv.requestPointerLock({ unadjustedMovement: true }); if (q && q.then) await q; raw = true; }
    catch (e) { try { const q = cv.requestPointerLock(); if (q && q.then) await q; raw = false; } catch (e2) { raw = false; } }
    return p;
  }
  function unlock() { try { if (locked()) document.exitPointerLock(); } catch (e) {} }

  function init(canvas, h) {
    cv = canvas; ctx = cv.getContext('2d'); hooks = h || {};
    const ro = new ResizeObserver(() => { dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr); if (hooks.resize) hooks.resize(cv.clientWidth, cv.clientHeight); });
    ro.observe(cv);
    document.addEventListener('pointerlockchange', () => {
      if (locked()) { skip = 2; const w = lockWaiters; lockWaiters = []; w.forEach(f => f(true)); }
      else { down = false; if ((R && !R.paused) || wait) { if (R) R.paused = true; hooks.pause && hooks.pause(); } }
    });
    document.addEventListener('mousedown', e => {
      if (!locked() || e.button !== 0) return;
      if (wait) { const w = wait; wait = null; w.go(); return; }
      if (!R || R.paused || R.pre > 0) return;
      down = true;
      if (R.d.id === 'reaction' && !R.targets.length) { R.fs++; tone(140, 0.08, 0.05); }
    });
    document.addEventListener('mouseup', e => { if (e.button === 0) down = false; });
    document.addEventListener('mousemove', e => {
      if (!locked()) return;
      if (skip > 0) { skip--; return; }
      const dx = e.movementX, dy = e.movementY;
      if (Math.abs(dx) > 1500 || Math.abs(dy) > 1500) return;
      const k = curDpc(); ax += dx; ay += dy;
      cam.yaw += dx * k; cam.pitch = clamp(cam.pitch - dy * k, -89, 89);
    });
    requestAnimationFrame(frame);
  }

  return {
    SC, init, lock, unlock, locked, start,
    set(o) { Object.assign(S, o); },
    get raw() { return raw; },
    get running() { return !!R; },
    setSensMult(m) { if (R) R.p.sensMult = m; },
    waitScreen(title, sub, go, o) { wait = { title, sub, go, o: o || null }; },
    resume() { if (R) { R.paused = false; R.pre = 0.8; newSeg(); } },
    abort() { R = null; wait = null; fx = []; down = false; unlock(); }
  };
})();
