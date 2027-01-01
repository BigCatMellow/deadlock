// Shooting-range look for Aim Coach: heroes as torn paper targets on a wooden stake, with bullet holes.
// The drawn figure is the hit area (James, 2027-01-01): body() tells engine.js whether a point is on it. The printed ring is the head.
// Movement and scoring stay in engine.js.
'use strict';
window.Range = (() => {
  // Head centre in each picture (share of its width and height). The feet are at the bottom edge.
  const HEADS = {
    atlas: [0.46, 0.06], bebop: [0.48, 0.07], nano: [0.47, 0.15], unicorn: [0.62, 0.13], dynamo: [0.61, 0.19],
    necro: [0.555, 0.165], orion: [0.41, 0.16], haze: [0.52, 0.13], astro: [0.52, 0.155], kelvin: [0.35, 0.16], ghost: [0.53, 0.1],
    vampirebat: [0.45, 0.19], mirage: [0.52, 0.12], nurse: [0.57, 0.085], bookworm: [0.35, 0.13], chrono: [0.58, 0.107],
    synth: [0.61, 0.1], gigawatt: [0.53, 0.14], magician: [0.6, 0.135], chessmaster: [0.53, 0.135], priest: [0.54, 0.105], frank: [0.45, 0.07],
    viscous: [0.61, 0.11], warden: [0.51, 0.1], wraith: [0.52, 0.125], yamato: [0.47, 0.07]
  };
  const MASK = 50, NEAR = 2; // the figure's shape: cells per metre, and cells of slack (0.04 m, the width of a bullet)
  const HY = 1.72, LIFT = 0.12, PX = 300; // head height (m), gap under the feet (m), sheet pixels per metre
  const sheets = {};

  function seeded(str) {
    let n = 7; for (const c of str) n = Math.imul(n, 31) + c.charCodeAt(0) | 0;
    return () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  // A torn outline: small wear all round and a few deeper bites. `inset` gives the paler torn rim.
  function outline(w, h, m, rnd) {
    const out = [], rim = [];
    const side = (len, at) => {
      let s = m, bite = 0, depth = 0;
      while (s < len - m) {
        if (bite <= 0 && rnd() < 0.055) { bite = 2 + Math.floor(rnd() * 4); depth = m * (0.35 + rnd() * 0.5); }
        const d = m * 0.12 + rnd() * m * 0.22 + (bite > 0 ? depth * (0.6 + rnd() * 0.4) : 0); bite--;
        out.push(at(s, d)); rim.push(at(s, d + m * (0.1 + rnd() * 0.22)));
        s += 5 + rnd() * 13;
      }
    };
    side(w, (s, d) => [s, d]); side(h, (s, d) => [w - d, s]); side(w, (s, d) => [w - s, h - d]); side(h, (s, d) => [d, h - s]);
    return [out, rim];
  }
  function trace(c, pts) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); }

  // The figure as a grid of yes and no, a bullet's width larger all round. Null when the browser won't let us read the
  // picture (page opened as a file): engine.js then uses its plain shape, and the paper prints that one.
  function shapeOf(img, W, H, pad, figW, figH) {
    try {
      const w = Math.ceil(W / PX * MASK), h = Math.ceil(H / PX * MASK), iw = img.naturalWidth, ih = img.naturalHeight, cv = document.createElement('canvas'); cv.width = iw; cv.height = ih;
      const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(img, 0, 0);
      const d = c.getImageData(0, 0, iw, ih).data, ink = new Uint8Array(w * h), on = new Uint8Array(w * h);
      // Every pixel counts, so thin parts (a bow, a strap) are not lost.
      for (let y = 0; y < ih; y++) for (let x = 0; x < iw; x++) if (d[(y * iw + x) * 4 + 3] > 127) ink[Math.floor((pad + (y + 0.5) / ih * figH) * MASK) * w + Math.floor((pad + (x + 0.5) / iw * figW) * MASK)] = 1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (ink[y * w + x])
        for (let b = -NEAR; b <= NEAR; b++) for (let a = -NEAR; a <= NEAR; a++) if (a * a + b * b <= NEAR * NEAR && x + a >= 0 && x + a < w && y + b >= 0 && y + b < h) on[(y + b) * w + x + a] = 1;
      return { on, w, h };
    } catch (e) { return null; }
  }
  // The figure's edge in red, like the zones on a range target.
  function rimOf(img, W, H, pad, figW, figH) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    for (let i = 0; i < 16; i++) c.drawImage(img, pad * PX + Math.cos(i * Math.PI / 8) * 5, pad * PX + Math.sin(i * Math.PI / 8) * 5, figW * PX, figH * PX);
    c.globalCompositeOperation = 'source-in'; c.fillStyle = '#9e261a'; c.fillRect(0, 0, W, H); return cv;
  }

  function make(id, img) {
    const [hx, hy] = HEADS[id], rnd = seeded(id);
    // Scale the figure so its head lands on the head hit area and its feet near the ground.
    const figH = (HY - LIFT) / (1 - hy), figW = figH * img.naturalWidth / img.naturalHeight;
    const pad = 0.13, left = hx * figW + pad, right = (1 - hx) * figW + pad, top = LIFT + figH + pad, bottom = LIFT - 0.06;
    const W = Math.round((left + right) * PX), H = Math.round((top - bottom) * PX), m = 20;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d'), [edge, rim] = outline(W, H, m, rnd);
    trace(c, edge); c.fillStyle = '#fbf8f0'; c.fill();                    // torn fibres
    c.save(); trace(c, rim); c.clip();
    c.fillStyle = '#eeeae0'; c.fillRect(0, 0, W, H);                       // dirty white
    for (let i = 0; i < 26; i++) {                                         // grime, heavier at the edges
      const e = rnd() < 0.6, x = e ? (rnd() < 0.5 ? rnd() * W * 0.18 : W - rnd() * W * 0.18) : rnd() * W, y = rnd() * H, r = 25 + rnd() * 110, g = c.createRadialGradient(x, y, 0, x, y, r);
      const a = 0.05 + rnd() * 0.13; g.addColorStop(0, `rgba(92,82,66,${a})`); g.addColorStop(1, 'rgba(92,82,66,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    if (rnd() < 0.6) { const x = W * (0.2 + rnd() * 0.6), y = H * (0.6 + rnd() * 0.3), r = 26 + rnd() * 20; c.strokeStyle = 'rgba(110,78,40,.2)'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, rnd() * 6, 5 + rnd() * 6); c.stroke(); }
    for (let i = 0; i < 420; i++) { c.fillStyle = rnd() < 0.6 ? 'rgba(74,58,38,.16)' : 'rgba(255,252,240,.32)'; c.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2.4, 1 + rnd() * 1.6); }
    const shape = shapeOf(img, W, H, pad, figW, figH);
    if (shape) { c.globalAlpha = 0.75; c.drawImage(rimOf(img, W, H, pad, figW, figH), 0, 0); c.globalAlpha = 1; }
    c.drawImage(img, pad * PX, pad * PX, figW * PX, figH * PX);
    c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(240,234,220,.6)'; c.fillRect(0, 0, W, H); // the figure is ink on that paper
    c.globalCompositeOperation = 'source-over';
    for (const y of [H * (0.32 + rnd() * 0.04), H * (0.65 + rnd() * 0.04)]) { // folds
      c.fillStyle = 'rgba(60,46,28,.16)'; c.fillRect(0, y, W, 2); c.fillStyle = 'rgba(255,250,236,.3)'; c.fillRect(0, y + 2, W, 2);
    }
    c.restore();
    // Half-size copies: far targets stay clean instead of shimmering.
    const levels = [cv];
    while (levels[levels.length - 1].height > 60) { const p = levels[levels.length - 1], n = document.createElement('canvas'); n.width = Math.max(1, p.width >> 1); n.height = Math.max(1, p.height >> 1); const k = n.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(p, 0, 0, n.width, n.height); levels.push(n); }
    return { levels, left, right, top, bottom, shape };
  }

  function load(ids) {
    for (const id of ids) {
      if (!HEADS[id] || sheets[id]) continue;
      const img = new Image(); sheets[id] = {}; img.onload = () => { sheets[id] = make(id, img); }; img.src = `assets/range/${id}.webp`;
    }
  }
  const sheet = id => (sheets[id] && sheets[id].levels ? sheets[id] : null);

  // s: pixels per metre at the target, x and y: where its feet are on screen.
  function draw(c, t, x, y, ground, s) {
    const p = sheet(t.pic); if (!p) return false;
    const k1 = t.k || 1, S = s * k1, h = (p.top - p.bottom) * S, w = (p.left + p.right) * S, L = x - p.left * S, T = y - t.hy * s - (p.top - HY) * S, line = Math.max(1, 0.012 * s);
    c.fillStyle = 'rgba(0,0,0,.42)'; c.beginPath(); c.ellipse(x, ground, w * 0.42, Math.max(1, 0.07 * s), 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#5d4326'; c.fillRect(x - 0.035 * s, T + h * 0.5, 0.07 * s, ground - T - h * 0.5); // stake
    c.fillStyle = 'rgba(255,226,170,.16)'; c.fillRect(x - 0.035 * s, T + h * 0.5, 0.02 * s, ground - T - h * 0.5);
    let k = 0; while (k < p.levels.length - 1 && p.levels[k + 1].height >= h) k++;
    c.drawImage(p.levels[k], L, T, w, h);
    // The printed head ring. The red edge of the figure is part of the sheet; without a shape the plain zone is drawn.
    if (s > 26) {
      c.lineWidth = line; c.strokeStyle = 'rgba(158,38,26,.8)'; c.beginPath(); c.arc(x, y - t.hy * s, t.hr * s, 0, Math.PI * 2); c.stroke();
      if (!p.shape) {
        c.strokeStyle = 'rgba(158,38,26,.55)'; c.setLineDash([0.07 * s, 0.05 * s]);
        c.beginPath(); if (c.roundRect) c.roundRect(x - t.r * s, y - t.bh * s, t.r * 2 * s, t.bh * s, t.r * s); else c.rect(x - t.r * s, y - t.bh * s, t.r * 2 * s, t.bh * s); c.stroke(); c.setLineDash([]);
      }
    }
    for (const o of t.holes || []) {
      const hx = x + o[0] * s, hy = y - o[1] * s, r = Math.max(1.1, 0.026 * s);
      c.fillStyle = '#f7f0df'; c.beginPath(); for (let i = 0; i < 7; i++) { const a = i * 0.9 + o[2], q = r * (1.45 + ((i * 7 + o[2] * 9) % 3) * 0.25); c.lineTo(hx + Math.cos(a) * q, hy + Math.sin(a) * q); } c.closePath(); c.fill();
      c.fillStyle = '#15110c'; c.beginPath(); c.arc(hx, hy, r, 0, Math.PI * 2); c.fill();
    }
    return true;
  }
  // u, v: metres right of the stake and up from the feet. t.k is how large the target is; its head stays at t.hy.
  const own = (t, u, v) => [u / (t.k || 1), (v - t.hy) / (t.k || 1) + HY];
  /** Is this point on the figure itself? Null: there is no shape to go by. */
  function body(t, u, v) {
    const p = sheet(t.pic); if (!p || !p.shape) return null;
    const q = own(t, u, v), x = Math.floor((q[0] + p.left) * MASK), y = Math.floor((p.top - q[1]) * MASK), m = p.shape;
    return x >= 0 && y >= 0 && x < m.w && y < m.h && m.on[y * m.w + x] === 1;
  }
  // Is it on the paper?
  function onPaper(t, a, b) { const p = sheet(t.pic), [u, v] = own(t, a, b); return !!p && u > -p.left + 0.06 && u < p.right - 0.06 && v > p.bottom + 0.06 && v < p.top - 0.06; }

  return { HEADS, load, sheet, draw, onPaper, body };
})();
