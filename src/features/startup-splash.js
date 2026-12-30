/* Startup splash: a short title card shown once when the companion loads, in the spirit
   of the game's own title screen: a random city scene with the Deadlock emblem and wordmark.
   An optional hero layer (a random favorite, or any hero) can be enabled in Settings.
   Temporary and additive: it never changes routing, state or the page underneath, and it
   reuses the hero introduction's character layers (no duplicate art).
   Injected nodes carry data-fx so the offline-copy export strips them. */
(function (root) {
  'use strict';

  // Entrance, ms from the start. Each entry is [start, end]. Tune feel here.
  const STEPS = { scene: [0, 700], emblem: [150, 850], word: [500, 1500], tag: [1350, 1750], figure: [350, 1000] };
  // The wordmark clears first. The city and wheel then settle into Home.
  const EXIT = { tag: [0, 220], word: [100, 750], emblem: [550, 1450], figure: [600, 1100], scene: [850, 1400], card: [1450, 1900] };
  const TIMING = { hold: 3100, exit: 1900, wait: 900, skip: 240, still: 2400 };
  TIMING.total = TIMING.hold + TIMING.exit;
  TIMING.cap = TIMING.wait + TIMING.total + 1500; // absolute backstop
  const STORE = 'deadlock-startup-splash-enabled';
  // The hero layer is switched off for now: about half the character layers carry their
  // backdrop shards, which read as pasted-on boxes over a city scene. With it off the card
  // is the centred title lockup over the scene. Set true to bring the hero back.
  const SHOW_HERO = false;
  const CHARACTER_KEY = 'deadlock-splash-character';
  let character = SHOW_HERO;
  try { character = root.localStorage.getItem(CHARACTER_KEY) === 'true'; } catch {}
  const ART = '../docs/wiki/art/startup-splash/web/';
  // Splash backgrounds (keys embedded in the standalone; repository copies when run from src/).
  const SCENES = ['gothic', 'slums', 'skyline', 'times-square', 'plaza', 'monochrome'];
  // Give the two full Patron entrances more room without lengthening hero or still mode.
  const CARD_STEP = 1800;
  const PAIR_AT = CARD_STEP * 2;
  TIMING.patronExtra = PAIR_AT + 840 - TIMING.hold;
  const PATRONS = ['archmother', 'hidden-king'];
  const scenePath = s => ART + 'bg-' + s + '.webp';

  const norm = x => String(x ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
  // Pure: a random favorite that has character art, else any hero that has it.
  function pickHero(favorites, available, rand = Math.random) {
    const has = new Set(available);
    const favs = [...new Set(favorites || [])].filter(id => has.has(id));
    const pool = favs.length ? favs : [...has];
    return pool.length ? pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))] : null;
  }
  const pickScene = (rand = Math.random) => SCENES[Math.min(SCENES.length - 1, Math.floor(rand() * SCENES.length))];
  // Pure decision. Returns 'play', 'still' (fades only) or the reason the splash is skipped.
  function decide(c) {
    if (!c.enabled) return 'setting-off';
    if (!c.artOn) return 'artwork-off';
    if (c.hidden) return 'page-hidden';
    if (c.reducedMotion) return 'still';
    return 'play';
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { STEPS, EXIT, TIMING, SCENES, STORE, SHOW_HERO, norm, pickHero, pickScene, decide };
    return;
  }

  const doc = root.document, html = doc.documentElement;
  if (root.CompanionSplash) return;
  const reduce = root.matchMedia('(prefers-reduced-motion: reduce)');
  // The app's top-level bindings (classic-script globals), read live, never written.
  const app = {
    heroes: () => typeof heroes !== 'undefined' ? heroes : [],
    favorites: () => typeof state !== 'undefined' && Array.isArray(state.favorites) ? state.favorites : [],
    artOn: () => typeof artOn !== 'undefined' ? artOn : true,
    artCandidates: () => typeof artCandidates === 'function' ? artCandidates : () => [],
    artEmbedded: () => typeof artEmbedded !== 'undefined' ? artEmbedded : {}
  };

  function enabled() { try { return root.localStorage.getItem(STORE) !== 'false'; } catch { return true; } }
  function set(on) { try { root.localStorage.setItem(STORE, String(!!on)); } catch {} }
  const artIsOn = () => app.artOn() !== false && !html.classList.contains('art-disabled');
  const reducedMotion = () => reduce.matches || html.classList.contains('companion-reduce-motion') ||
    (typeof state !== 'undefined' && state.reduceMotion === true);

  // ---- artwork: the existing registry first, then the repository copy
  function sources(key, fallback) {
    return [...new Set([...app.artCandidates()(key), fallback].filter(u => typeof u === 'string' && u))];
  }
  function svgData(key) {
    const v = app.artEmbedded()?.[key];
    return typeof v === 'string' && /^(?:data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+|art\/[0-9a-f]{16}\.svg)$/.test(v) ? v : null;
  }
  async function decoded(urls) {
    for (const url of urls.filter(Boolean)) {
      const img = new Image();
      img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
      try { img.src = url; await img.decode(); if (img.naturalWidth > 0) return { url, w: img.naturalWidth, h: img.naturalHeight }; } catch {}
    }
    return null;
  }
  const first = async urls => (await decoded(urls))?.url || null;

  function el(tag, cls, text) { const n = doc.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  function img(cls, url) { const i = el('img', cls); i.alt = ''; i.decoding = 'sync'; i.referrerPolicy = 'no-referrer'; i.src = url; return i; }

  let active = null, last = null;
  const ev = (phase, detail) => root.dispatchEvent(new CustomEvent('companion-splash', { detail: { phase, ...detail } }));
  function finish(reason) {
    const a = active;
    if (!a) return;
    active = null;
    for (const t of a.timers) clearTimeout(t);
    for (const an of a.anims) { try { an.cancel(); } catch {} }
    if (a.panorama) delete a.panorama.dataset.landing;
    a.root.remove();
    doc.removeEventListener('keydown', a.onKey, true);
    root.removeEventListener('resize', a.onResize);
    if (last) last.end = reason;
    ev('end', { reason, hero: a.hero, scene: a.scene, elapsed: Math.round(performance.now() - a.start) });
  }
  function skip(reason) {
    const a = active;
    if (!a || a.leaving) return;
    a.leaving = true;
    ev('leaving', {});
    a.root.style.pointerEvents = 'none';
    const from = getComputedStyle(a.root).opacity;
    for (const an of a.anims) { try { an.pause(); } catch {} }
    a.anims.push(a.root.animate([{ opacity: from }, { opacity: 0 }], { duration: TIMING.skip, easing: 'ease-in', fill: 'forwards' }));
    a.timers.push(setTimeout(() => finish(reason), TIMING.skip + 20));
  }

  function build(a) {
    const r = el('div', 'dc-splash');
    r.dataset.fx = 'startup-splash';
    r.setAttribute('aria-hidden', 'true');
    const scene = el('div', 'dc-splash-scene'), shade = el('div', 'dc-splash-shade');
    const fig = el('div', 'dc-splash-art'), lock = el('div', 'dc-splash-lockup');
    const emblem = el('div', 'dc-splash-emblem'), word = el('div', 'dc-splash-word'), tag = el('div', 'dc-splash-tag', 'Unofficial companion');
    const grain = el('div', 'dc-splash-grain');
    lock.append(emblem, word, tag);
    r.append(scene, shade, fig, lock, grain);
    return { r, scene, shade, fig, lock, emblem, word, tag, grain };
  }
  // Fill the layers once their images are decoded; anything missing keeps a plain fallback.
  function dress(p, got, cfg) {
    if (got.scene) p.scene.append(img('', got.scene));
    if (got.emblem) p.emblem.append(img('', got.emblem)); else p.emblem.remove();
    if (got.word) p.word.append(img('', got.word)); else { p.word.textContent = 'Deadlock'; p.word.classList.add('is-text'); }
    p.patrons = [];
    if (got.patrons?.every(Boolean)) {
      p.r.classList.add('has-patrons');
      p.patrons = got.patrons.map((url, i) => {
        const figure = el('div', 'dc-patron');
        figure.dataset.side = PATRONS[i];
        const label = el('span','dc-patron-label', i ? 'Hidden King' : 'Archmother');
        if (got.names?.[i]) {
          const art = img('dc-patron-script', got.names[i]);
          art.alt = label.textContent;
          label.replaceChildren(art);
        }
        figure.append(img('', url), label);
        p.lock.before(figure);
        return figure;
      });
    }
    if (got.figure && cfg) {
      p.r.style.setProperty('--splash-h', String(cfg.h || 1));
      if (cfg.w) p.r.style.setProperty('--splash-w', String(cfg.w));
      const i = img('', got.figure.url);
      p.fig.classList.toggle('is-boxed', !!cfg.boxed);
      p.fig.append(i);
      p.fit = () => fit(p.fig, i, got.figure, cfg);
      p.fit();
    } else { p.fig.remove(); p.r.classList.add('is-solo'); }
  }
  // Size the character to its own picture (contain, anchored like the hero introduction),
  // so its edge fades follow the artwork rather than the box.
  function fit(box, i, size, cfg) {
    const b = box.getBoundingClientRect(), s = Math.min(b.width / size.w, b.height / size.h);
    const w = size.w * s, h = size.h * s, phone = root.matchMedia('(max-width:760px)').matches;
    const fx = phone ? .5 : parseFloat(cfg.x || '62') / 100, fy = phone ? 1 : parseFloat(cfg.y || '100') / 100;
    Object.assign(i.style, { width: w + 'px', height: h + 'px', left: (b.width - w) * fx + 'px', top: (b.height - h) * fy + 'px' });
  }

  // Two short character cards share the startup clock, including skip and replay.
  function patronCard(p, figure, index, play, k) {
    // Hold the first and last poses outside this card's turn on the shared clock.
    function run(node, frames) {
      if (frames[0].offset > 0) frames.unshift({...frames[0], offset:0});
      frames.push({...frames[frames.length-1], offset:1});
      play(node, frames);
    }
    const king = index === 1, side = figure.dataset.side;
    const at = ms => k(index * CARD_STEP + ms);
    const out = 'cubic-bezier(.12,.76,.21,1)';
    const card = el('div', 'dc-patron-card');
    card.dataset.side = side;
    const scene = el('div', 'dc-patron-city');
    if (p.scene.firstChild) scene.append(p.scene.firstChild.cloneNode());
    const burst = el('div', 'dc-patron-burst');
    const halo = el('div', 'dc-patron-halo');
    const cutout = el('div','dc-patron-close');
    cutout.append(figure.firstChild.cloneNode());
    const flare = el('i','dc-patron-flare');
    if (king) {
      const eyes = el('i','dc-patron-eyes');
      cutout.append(eyes);
    }
    cutout.append(flare);
    const copy = el('div','dc-patron-copy');
    const plate = el('div','dc-patron-plate');
    const crest = el('div','dc-patron-crest');
    const seal = doc.querySelector('#home [data-patron="'+side+'"] svg');
    if (seal) crest.append(seal.cloneNode(true));
    const name = el('div','dc-patron-name');
    const lettering = figure.lastChild.firstChild.cloneNode(true);
    name.append(lettering);
    copy.append(plate,crest,name,el('div','dc-patron-rule'));
    card.append(scene,burst,halo);
    p.grain.before(card);
    const open = 'circle(150% at 72% 32%)';
    run(card,[
      {offset:at(0),opacity:king?1:0,clipPath:king?'circle(0% at 72% 32%)':open,easing:out},
      {offset:at(king?690:200),opacity:1,clipPath:open},
      {offset:at(king?1760:2050),opacity:1,clipPath:open,easing:'ease-in-out'},
      {offset:at(king?2200:2190),opacity:0,clipPath:open}
    ]);
    run(scene,[
      {offset:at(0),transform:king?'scale(1.35)':'translateY(-9%) scale(1.22)',opacity:.12},
      {offset:at(890),opacity:.60},
      {offset:at(2200),transform:'scale(1)',opacity:.28}
    ]);
    run(burst,[
      {offset:at(king?410:100),transform:'scale(.05) rotate(-32deg)',opacity:0,easing:out},
      {offset:at(870),transform:'scale(1) rotate(0deg)',opacity:1},
      {offset:at(2160),transform:'scale(1.32) rotate(14deg)',opacity:.42}
    ]);
    run(halo,[
      {offset:at(150),transform:king?'scale(2.4)':'scale(.12) rotate(-75deg)',opacity:0,easing:out},
      {offset:at(810),transform:'scale(.92)',opacity:1},
      {offset:at(2170),transform:'scale(1.12) rotate(20deg)',opacity:.48}
    ]);

    // Ice splinters descend in the light. Cinders rise out of the King's shadow.
    for (let i=0;i<22;i++) {
      const mote = el('i','dc-patron-mote');
      mote.style.left = ((i*37+5)%100)+'%';
      mote.style.top = ((i*61+14)%100)+'%';
      const start = (i*117)%740;
      const scale = (.35+(i%6)*.15).toFixed(2);
      const drift = king ? -1 : 1;
      card.append(mote);
      run(mote,[
          {offset:at(start),opacity:0,transform:'translateY('+(-drift*26)+'vh) scale('+scale+')'},
          {offset:at(start+390),opacity:.85},
          {offset:at(start+1420),opacity:0,transform:'translate(5vw,'+(drift*22)+'vh) rotate(100deg) scale('+scale+')'}
      ]);
    }
    card.append(cutout,copy);
    // The Archmother descends through a shaft of light. The King advances
    // out of an eclipse, eyes first, before the rim light catches his hands.
    run(cutout.firstChild,king ? [
      {offset:at(140),filter:'brightness(0)'},{offset:at(550),filter:'brightness(.05)'},
      {offset:at(940),filter:'brightness(1.24)'},{offset:at(1400),filter:'brightness(1)'}
    ] : [{offset:at(140),filter:'brightness(2.7)'},{offset:at(850),filter:'brightness(1)'}]);
    // Fit the opening figure in the frame, then move the camera towards its
    // shoulders. Anchor at the crown so the face stays framed on narrow phones.
    const height = cutout.offsetHeight;
    const view = p.r.clientHeight;
    const wide = Math.min(1,view*.93/height);
    const close = Math.min(view*(king ? 2.22 : 2.65),
      p.r.clientWidth*(king ? 3.32 : 5.15))/height;
    const zoom = n => 'scale(' + n + ')';
    const push = 'cubic-bezier(.52,0,.14,1)';
    run(cutout,king ? [
      {offset:at(80),opacity:0,transform:zoom(wide*.46)+' translateY(24%)',easing:out},
      {offset:at(490),opacity:1,transform:zoom(wide)+' translateY(3%)',easing:push},
      {offset:at(1280),opacity:1,transform:zoom(close*.96)},
      {offset:at(1770),opacity:1,transform:zoom(close),easing:'ease-in'},
      {offset:at(2190),opacity:0,transform:zoom(close*1.12)}
    ] : [
      {offset:at(0),opacity:0,transform:'translateY(-66%) scale(.65)',easing:out},
      {offset:at(540),opacity:1,transform:zoom(wide),easing:push},
      {offset:at(1320),opacity:1,transform:zoom(close*.96)},
      {offset:at(2100),opacity:1,transform:zoom(close)}
    ]);
    if (king) run(cutout.querySelector('.dc-patron-eyes'),[
      {offset:at(310),opacity:0},{offset:at(550),opacity:1},{offset:at(1140),opacity:0}
    ]);
    run(flare,[
      {offset:at(360),opacity:0,transform:'scaleX(0)'},
      {offset:at(king?640:570),opacity:1,transform:'scaleX(1)',easing:out},
      {offset:at(1250),opacity:0,transform:'scaleX(1.6)'}
    ]);
    // Keep every layer on the card clock so skipping or replaying cancels the whole effect.
    const cue = (node, frames) => run(node,frames.map(([ms,props]) => ({offset:at(ms),...props})));
    const pose = (opacity,transform,easing='linear') => ({opacity,transform,easing});
    const rule = copy.lastChild;
    cue(rule,[[430,pose(0,'scaleX(0)',out)],[930,pose(1,'none')],[1570,pose(1,'none')],[1830,pose(0,'scaleX(0)')]]);
    if (king) {
      cue(plate,[[280,pose(0,'rotate(-14deg) scale(.35)',out)],[560,pose(1,'rotate(3deg) scale(1.07)')],
        [680,pose(1,'none')]]);
      cue(crest,[[440,pose(0,'translateY(85%) scale(.2)',out)],[760,pose(1,'translateY(-10%) scale(1.18)')],
        [870,pose(1,'none')]]);
      // Three hooked claw marks cut through the plate before the lettering catches fire.
      for (let i=0;i<3;i++) {
        const cut = el('i','dc-patron-cut');
        plate.after(cut);
        cut.style.left = (18+i*20)+'%';
        cut.style.rotate = (i*6-9)+'deg';
        const t = 320+i*60;
        cue(cut,[[t,pose(0,'translate(18%,-28%) scaleY(0)',out)],
          [t+145,pose(1,'none')],[t+235,pose(.85,'none')],
          [t+560,pose(0,'translate(-6%,6%) scaleX(.75)')]]);
      }
      const burn = y => 'polygon('+Array.from({length:17},(_,i)=>
        (i*6.25)+'% '+(y+(i*37)%31)+'%').join(',')+',100% 100%,0 100%)';
      // A hot leading edge follows the same torn contour, just ahead of the white ink.
      if (lettering.nodeType === 1) {
        const ember=lettering.cloneNode();
        ember.alt='';
        ember.classList.add('dc-patron-ember');
        name.before(ember);
        cue(ember,[[395,{clipPath:burn(105),opacity:1}],[645,{clipPath:burn(28)}],
          [820,{clipPath:burn(-35),opacity:1}],[990,{opacity:0,clipPath:burn(-35)}],
          [1560,{opacity:0,clipPath:burn(-35)}],[1630,{opacity:1,clipPath:burn(-35)}],
          [1920,{opacity:0,clipPath:burn(105)}]]);
      }
      cue(name,[[440,{clipPath:burn(105),filter:'drop-shadow(0 0 12px #ff5e00)'}],
        [690,{clipPath:burn(28),filter:'drop-shadow(0 0 8px #ff8f16)'}],
        [865,{clipPath:burn(-35),filter:'drop-shadow(0 0 4px #ff7100)'}],
        [1060,{clipPath:burn(-35),filter:'drop-shadow(0 3px 3px #050a12)'}],
        [1560,{clipPath:burn(-35),filter:'drop-shadow(0 3px 3px #050a12)'}],
        [1870,{clipPath:burn(105),filter:'drop-shadow(0 0 10px #ff7100)'}]]);
      cue(copy,[[1570,pose(1,'none')],[1750,pose(.92,'translateY(-3%) rotate(-2deg)')],
        [1940,pose(0,'translateY(-26%) rotate(5deg) scale(.92)')]]);
    } else {
      cue(plate,[[240,pose(0,'scale(.015,1.5)',out)],[770,pose(1,'none')]]);
      cue(crest,[[190,pose(0,'translateY(-95%) rotate(-60deg)',out)],[740,pose(1,'none')]]);
      // Reassemble the crystalline effigy. The intact PNG takes over during the hold
      // so the diagonal joins cannot leave seams across the letters.
      if (lettering.nodeType === 1) {
        const edge = i => i===0 || i===8 ? 0 : i%2 ? 4 : -4;
        for (let i=0;i<8;i++) {
          const facet = lettering.cloneNode();
          facet.alt = '';
          facet.classList.add('dc-patron-facet');
          name.append(facet);
          const a=i*12.5,b=a+12.5,l=edge(i),r=edge(i+1);
          facet.style.clipPath = 'polygon('+(a+l)+'% 0,'+(b+r)+'% 0,'+(b-r)+'% 100%,'+(a-l)+'% 100%)';
          facet.style.transformOrigin = (a+6.25)+'% 50%';
          const t=250+Math.abs(i-3.5)*60, sign=i%2?1:-1;
          cue(facet,[[t,pose(0,'translate('+((i-3.5)*6)+'%,'+(sign*89)+'%) rotate('+(sign*32)+'deg)',out)],
            [t+160,pose(.95,'translate(0,'+(sign*23)+'%) rotate('+(sign*9)+'deg)')],
            [t+385,pose(1,'none')],[865,pose(1,'none')],[925,pose(0,'none')],
            [1540,pose(0,'none')],[1610,pose(1,'none')],
            [1940,pose(0,'translate('+((i-3.5)*8)+'%,'+(-55-i%3*30)+'%) rotate('+(sign*24)+'deg)')]]);
        }
        cue(lettering,[[800,{opacity:0}],[865,{opacity:1}],[1560,{opacity:1}],[1610,{opacity:0}]]);
      }
      cue(copy,[[1610,pose(1,'none')],[1930,pose(0,'translateY(-12%) scale(.83,1.09)')]]);
    }
    // Light travels out from the crystal seal. Sparks lift from the burning wicker.
    for (let i=0;i<16;i++) {
      const spark=el('i','dc-patron-spark');
      copy.append(spark);
      spark.style.left=(5+(i*41)%90)+'%';
      spark.style.top=(king?80:50)+'%';
      const flight=(i%2?1:-1)*(5+i%5*2);
      const t=king?480+i%7*34:620+i%5*35;
      const trail = (start,sign) => [
        [start,pose(0,'scale(.3)')],[start+75,pose(1,'scale(1)')],
        [start+440,pose(0,'translate('+flight*.5+'vw,'+sign*Math.abs(flight)+'vh) rotate('+flight*5+'deg) scale(.25)')]
      ];
      cue(spark,[...trail(t,king?-1:Math.sign(flight)),...trail(1550+i%6*22,-1)]);
    }
  }

  function animate(a, p, still) {
    const extra = p.patrons.length && !still ? TIMING.patronExtra : 0;
    const T = TIMING.total + extra, k = ms => Math.min(1, ms / T), S = STEPS;
    const out = 'cubic-bezier(.16,.84,.3,1)', soft = 'cubic-bezier(.3,.6,.3,1)', inn = 'cubic-bezier(.5,0,.75,.2)';
    const run = (node, frames, opts = {}) => { if (!node.isConnected) return null; const an = node.animate(frames, { duration: T, fill: 'both', ...opts }); a.anims.push(an); return an; };
    let lead;
    if (still) {
      // Reduced motion: no movement. The art fades up on the dark card, holds, and the card fades out.
      const D = TIMING.still, f = ms => ms / D;
      lead = run(p.r, [{ offset: 0, opacity: 1 }, { offset: f(D - 350), opacity: 1 }, { offset: 1, opacity: 0 }], { duration: D });
      for (const n of [p.scene, p.fig, p.lock, ...p.patrons]) run(n, [{ offset: 0, opacity: 0 }, { offset: f(250), opacity: 1 }, { offset: 1, opacity: 1 }], { duration: D });
    } else {
      const x = ms => k(TIMING.hold + extra + ms), X = EXIT;
      const panorama = doc.querySelector('#home:not([hidden]) [data-fx="city-welcome"]');
      const eye = doc.querySelector('#home [data-fx="scene-ritual"]');
      const picture = p.scene.querySelector('img');
      const er = p.emblem.getBoundingClientRect();
      // The page entrance runs behind the splash. Measure its resting position.
      for (const animation of panorama?.closest('#home')?.getAnimations() || []) {
        if (animation.animationName === 'fx-page') animation.finish();
      }
      const land = panorama?.getBoundingClientRect();
      const fly = picture && eye && er.width && land?.width && land.top >= 0 && land.top < root.innerHeight;
      const embOff = {opacity:0, transform:'scale(1.35) rotate(-75deg)'};
      const embOn = {opacity:1, transform:'scale(1) rotate(0deg)'};
      const wheel = [{offset:0,...embOff},{offset:k(S.emblem[0]),...embOff,easing:out},
        {offset:k(S.emblem[1]),...embOn},{offset:x(X.emblem[0]),...embOn,easing:soft}];
      const city = [{offset:0,opacity:0,transform:'scale(1.1)',easing:out},
        {offset:k(S.scene[1]),opacity:1,transform:'scale(1.06)'}];
      if (fly && typeof artAttach === 'function' && artCandidates('splash-bg:' + a.scene).length) {
        // Continue the same photograph through the cut. Move the viewport and
        // its photograph separately so portrait screens never stretch the city.
        panorama.dataset.art = 'splash-bg:' + a.scene;
        artAttach(panorama);
        a.panorama = panorama;
        panorama.dataset.landing = 'true';
        panorama.dataset.continued = 'true';
        const target = eye.getBoundingClientRect();
        const dx = target.left + target.width/2 - er.left - er.width/2;
        const dy = target.top - er.top - er.height/2;
        const turn = 'translate(' + dx + 'px,' + dy + 'px) scale(' +
          Math.min(1, Math.max(34, Math.min(74,land.width*.08))/er.width) + ') rotate(90deg)';
        const crop = 'inset(' + [land.top,root.innerWidth-land.right,root.innerHeight-land.bottom,land.left].join('px ') + 'px round 5px)';
        const glide = 'cubic-bezier(.6,0,.18,1)';
        lead = run(p.r,[{offset:0,clipPath:'inset(0px)',opacity:1},
          {offset:x(560),clipPath:'inset(0px)',opacity:1,easing:glide},
          {offset:x(1480),clipPath:crop,opacity:1},{offset:1,clipPath:crop,opacity:0}]);
        const box = p.scene.getBoundingClientRect();
        const ratio = picture.naturalWidth / picture.naturalHeight;
        const w = Math.max(land.width,land.height*ratio), h = w/ratio;
        // Keep the full image available outside the viewport during the zoom.
        // An object-fit crop here would leave bare strips in the wider banner.
        const fullWidth = Math.max(box.width,box.height*ratio);
        Object.assign(picture.style,{position:'absolute',left:'50%',top:'50%',
          translate:'-50% -50%',width:fullWidth+'px',height:fullWidth/ratio+'px',maxWidth:'none'});
        const scale = w / fullWidth;
        const tx = land.left + (land.width-w)*.46 + w/2 - root.innerWidth/2;
        const ty = land.top + (land.height-h)*.37 + h/2 - root.innerHeight/2;
        city.push({offset:x(560),opacity:1,transform:'scale(1.02)',easing:glide},
          {offset:x(1480),opacity:1,transform:'translate('+tx+'px,'+ty+'px) scale('+scale+')'});
        wheel[wheel.length-1].easing = glide;
        wheel.push({offset:x(1480),opacity:1,transform:turn},{offset:1,opacity:0,transform:turn});
        // The streams reach the emblem as it dissolves into the gold eye.
        a.timers.push(setTimeout(() => {
          if (active===a && !a.leaving) p.r.classList.add('is-landing');
        },TIMING.hold+extra+1000));
      } else {
        lead = run(p.r,[{opacity:1,offset:x(X.card[0])},{opacity:0,offset:1}]);
        city.push({offset:x(X.scene[0]),opacity:1,transform:'scale(1.01)'},{offset:x(X.scene[1]),opacity:0,transform:'scale(1)'});
        wheel.push({offset:x(X.emblem[1]),opacity:0,transform:'scale(4) rotate(-90deg)'});
      }
      if (p.patrons.length) {
        p.patrons.forEach((figure,i) => patronCard(p,figure,i,run,k));
        run(p.lock,[{offset:0,opacity:0},{offset:k(PAIR_AT+50),opacity:0,easing:out},{offset:k(PAIR_AT+520),opacity:1}]);
      }
      // The opposing figures settle into their Home portraits as the viewport contracts.
      for (const figure of p.patrons) {
        const side = figure.dataset.side;
        const portrait = doc.querySelector('#home [data-portrait="'+side+'"]');
        const seal = eye?.querySelector('[data-patron="' + side + '"]');
        const box = figure.getBoundingClientRect();
        const dest = (portrait?.parentElement || seal)?.getBoundingClientRect();
        // The banner and the full-screen pair have different aspect ratios.
        // Interpolate the frame itself so the arms always fit its visible width.
        if (side === 'archmother' && a.panorama && portrait && dest?.width) {
          figure.lastChild.hidden = true;
          const bounds = r => ({left:r.left+'px',top:(r.top+r.height/2)+'px',
            width:r.width+'px',height:r.height+'px'});
          const settled = bounds(box), landed = bounds(dest);
          run(figure, [
            {offset:0,opacity:0,...settled,transform:'scale(.84)'},
            {offset:k(PAIR_AT),opacity:0,...settled,transform:'scale(.84)',easing:out},
            {offset:k(PAIR_AT+570),opacity:1,...settled,transform:'none'},
            {offset:x(560),opacity:1,...settled,transform:'none',easing:'cubic-bezier(.6,0,.18,1)'},
            {offset:x(1480),opacity:.85,...landed,transform:'none'},
            {offset:x(1780),opacity:0,...landed},{offset:1,opacity:0,...landed}
          ]);
          continue;
        }
        const sign = side === 'archmother' ? -1 : 1;
        const start = 'translate(' + sign * 55 + '%, 10%) scale(1.22)';
        figure.lastChild.hidden = true;
        let end = 'translateY(-5%) scale(.85)';
        if (a.panorama && dest?.width && box.height) {
          const dx = dest.left + dest.width/2 - box.left - box.width/2;
          const dy = dest.top + dest.height/2 - box.top - box.height/2;
          end = 'translate(' + dx + 'px,' + dy + 'px) scale(' + (portrait ? dest.height : dest.width)/box.height + ')';
        }
        run(figure, [
          {offset:0,opacity:0,transform:start},
          {offset:k(PAIR_AT),opacity:0,transform:start,easing:out},
          {offset:k(PAIR_AT+570),opacity:1,transform:'translateY(1%) scale(.98)',easing:soft},
          {offset:x(560),opacity:1,transform:'translateY(0) scale(1)',easing:'cubic-bezier(.6,0,.18,1)'},
          {offset:x(1480),opacity:.85,transform:end},
          {offset:x(1780),opacity:0,transform:end},{offset:1,opacity:0,transform:end}
        ]);
      }
      run(p.scene,city);
      run(p.emblem,wheel);
      // The wordmark wipes in left to right at an even pace (about a second), and later
      // erases left to right: its left edge is cut away first.
      const wordOff = { clipPath: 'inset(-10% 100% -10% 0)', transform: 'translate3d(-18px,0,0)' }, wordOn = { clipPath: 'inset(-10% -2% -10% 0)', transform: 'translate3d(0,0,0)' };
      const wordGone = { clipPath: 'inset(-10% -2% -10% 100%)', transform: 'translate3d(18px,0,0)' };
      const even = 'cubic-bezier(.4,.1,.3,1)';
      const wordTimes = p.patrons.length ? [PAIR_AT-10,PAIR_AT+430] : S.word;
      const wordExit = p.patrons.length ? [280,850] : X.word;
      run(p.word, [
        { offset: 0, ...wordOff }, { offset: k(wordTimes[0]), ...wordOff, easing: even }, { offset: k(wordTimes[1]), ...wordOn },
        { offset: x(wordExit[0]), ...wordOn, easing: even }, { offset: x(wordExit[1]), ...wordGone }, { offset: 1, ...wordGone }]);
      run(p.tag, [{ offset: 0, opacity: 0 }, { offset: k(S.tag[0]), opacity: 0, easing: soft }, { offset: k(S.tag[1]), opacity: 1 },
        { offset: x(X.tag[0]), opacity: 1, easing: soft }, { offset: x(X.tag[1]), opacity: 0 }, { offset: 1, opacity: 0 }]);
      // The character (when shown) steps in from the right and steps back out to the right.
      run(p.fig, [
        { offset: 0, opacity: 0, transform: 'translate3d(12vw,0,0)' },
        { offset: k(S.figure[0]), opacity: 0, transform: 'translate3d(12vw,0,0)', easing: out },
        { offset: k(S.figure[1]), opacity: 1, transform: 'translate3d(0,0,0)' },
        { offset: x(X.figure[0]), opacity: 1, transform: 'translate3d(0,0,0)', easing: inn },
        { offset: x(X.figure[1]), opacity: 0, transform: 'translate3d(12vw,0,0)' }, { offset: 1, opacity: 0, transform: 'translate3d(12vw,0,0)' }]);
    }
    lead.finished.then(() => { if (active === a) finish('complete'); }, () => {});
    lead.ready.then(() => { if (active === a) a.timers.push(setTimeout(() => { if (active === a) finish('watchdog'); }, (still ? TIMING.still : T) + 300)); }, () => {});
    ev('start', { hero: a.hero, scene: a.scene, still });
  }

  function start() {
    const c = { enabled: enabled(), artOn: artIsOn(), hidden: doc.hidden, reducedMotion: reducedMotion() };
    const path=root.location.hash.replace(/^#/,'');
    const verdict=path&&path!=='home'?'direct-route':decide(c);
    last = { verdict };
    if (verdict !== 'play' && verdict !== 'still') { ev('skip', { reason: verdict }); return verdict; }
    const heroes = root.CompanionHeroIntro?.HEROES || {};
    const byNorm = new Map(app.heroes().map(h => [norm(h.name), h.id]));
    const available = Object.keys(heroes).map(n => byNorm.get(n)).filter(Boolean);
    const heroId = character ? pickHero(app.favorites(), available) : null, scene = pickScene();
    const h = app.heroes().find(x => x.id === heroId), n = h ? norm(h.name) : null, cfg = n ? heroes[n] : null;
    const a = { root: null, anims: [], timers: [], start: performance.now(), leaving: false, hero: heroId, scene };
    last.hero = heroId; last.scene = scene;
    const p = build(a);
    a.root = p.r;
    p.r.classList.toggle('is-solo', !cfg);
    active = a;
    ev('begin', { still: verdict === 'still' });
    doc.body.append(p.r);
    a.onResize = () => p.fit?.();
    root.addEventListener('resize', a.onResize);
    p.r.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); skip('click'); });
    a.onKey = e => { if (active === a && !['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) skip('key'); };
    doc.addEventListener('keydown', a.onKey, true);
    a.timers.push(setTimeout(() => { if (active === a) finish('watchdog'); }, TIMING.cap + TIMING.patronExtra));
    // Decode the layers, but never hold the page for long: whatever is ready plays.
    const want = {
      scene: first(sources('splash-bg:' + scene, scenePath(scene))),
      emblem: first(sources('splash-emblem', ART + 'emblem.webp')),
      word: first([svgData('splash-wordmark'), ART + 'wordmark.svg']),
      names: cfg ? Promise.resolve(null) : Promise.all(PATRONS.map(id =>
        first(sources('splash-name:' + id, '../docs/wiki/art/patrons/' + id + '-wordmark.png')))),
      patrons: cfg ? Promise.resolve(null) : Promise.all(PATRONS.map(id =>
        first(sources('splash-patron:' + id, '../docs/wiki/art/patrons/' + id + '-fullbody-v3.webp')))),
      figure: cfg ? decoded(sources('intro:' + n, cfg.src)).then(f => f && { ...f, n }) : Promise.resolve(null)
    };
    const got = {};
    const all = Promise.all(Object.entries(want).map(([key, pr]) => pr.then(url => { got[key] = url; })));
    const wait = new Promise(r => setTimeout(r, TIMING.wait));
    Promise.race([all, wait]).then(() => {
      if (active !== a || a.leaving) return;
      try { dress(p, { ...got }, cfg); animate(a, p, verdict === 'still'); } catch { finish('error'); }
    });
    return verdict;
  }

  doc.addEventListener('visibilitychange', () => { if (doc.hidden) finish('hidden'); });
  root.addEventListener('pagehide', () => finish('pagehide'));
  root.addEventListener('beforeprint', () => finish('print'));
  new MutationObserver(() => { if (!artIsOn()) finish('artwork-off'); }).observe(html, { attributes: true, attributeFilter: ['class'] });

  // Settings row hook, called by the existing settings dialog.
  function settingsRow(row, button) {
    const s = button('', () => { set(!enabled()); s.setAttribute('aria-checked', String(enabled())); }, 'ux-switch');
    s.setAttribute('role', 'switch');
    s.setAttribute('aria-label', 'Startup splash');
    s.setAttribute('aria-checked', String(enabled()));
    row('Startup splash', s);
    const figure = button('', () => {
      character = !character;
      try { root.localStorage.setItem(CHARACTER_KEY, String(character)); } catch {}
      figure.setAttribute('aria-checked', String(character));
    }, 'ux-switch');
    figure.setAttribute('role', 'switch');
    figure.setAttribute('aria-label', 'Show character on intro');
    figure.setAttribute('aria-checked', String(character));
    row('Show character on intro', figure);
    const replay = button('Replay', () => {
      if (!enabled() || !artIsOn()) return;
      replay.closest('dialog')?.close();
      root.CompanionSplash.replay();
    }, 'secondary');
    replay.disabled = !enabled() || !artIsOn();
    s.addEventListener('click', () => { replay.disabled = !enabled() || !artIsOn(); });
    row('Replay introduction', replay);
  }

  root.CompanionSplash = {
    TIMING, SCENES, SHOW_HERO, enabled, set, settingsRow, pickHero, skip: () => skip('api'),
    replay: () => { if (active) finish('superseded'); return start(); },
    get active() { return !!active; },
    get last() { return last; }
  };
  // Once per page load, right away: the page is still hidden behind the boot guard,
  // so the card is in place before anything else shows.
  start();
})(typeof window !== 'undefined' ? window : globalThis);
