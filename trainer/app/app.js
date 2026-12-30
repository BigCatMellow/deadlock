'use strict';
const $ = id => document.getElementById(id), art = file => `art://a/${file}`, view = new URLSearchParams(location.search).get('view');
const harder = ['wave', 'escape', 'urn', 'stay', 'team', 'chase', 'hold', 'missing', 'boss']; // these ask how good the others are
if (new URLSearchParams(location.search).get('still')) document.documentElement.classList.add('still');
let data, mode, hero, lane, orbs, rival, doors, fakes, enemy, page = 'pick', quiz;

/** make('button.pick.on', {title: 'x'}, child, 'text') */
function make(kind, more = {}, ...inside) {
  const [tag, ...classes] = kind.split('.'), e = document.createElement(tag); e.className = classes.join(' ');
  for (const [k, v] of Object.entries(more)) if (k === 'style') Object.entries(v).forEach(([a, b]) => e.style.setProperty(a, b)); else if (k in e) e[k] = v; else e.setAttribute(k, v);
  e.append(...inside.filter(i => i != null && i !== false)); return e;
}
const glyph = name => make('i.glyph', { style: { '--pic': `url(${art(`ui/nav-${name}.png`)})` } });
const tint = (name, colour) => { const g = glyph(name); g.style.color = colour; return g; };
/** What is picked lies a little crooked, another way for every new pick (user, 2026-12-28). It stays put when the page is drawn again. */
const tilts = {};
function tilt(place, value, most = 1.8) {
  const old = tilts[place]; if (old?.value === value) return old.style;
  let angle; do angle = (Math.random() * 2 - 1) * most; while (Math.abs(angle) < most * .3 || Math.abs(angle - (old?.angle ?? 0)) < most * .4);
  return (tilts[place] = { value, angle, style: { '--tilt': `${angle.toFixed(2)}deg`, '--seed': Math.floor(Math.random() * 1e9) } }).style;
}
/** Lays a strip of worn paper (paper.js) under everything picked: real SVG shapes in the button's own size, so the edge stays crisp. The seed keeps a strip the same until something else is picked. */
function papers() {
  for (const b of document.querySelectorAll('.item.on,.pick.on')) {
    const w = b.offsetWidth, h = b.offsetHeight; if (!w || !h) continue;
    let n = +b.style.getPropertyValue('--seed') || 1; const random = () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const { edge, face, marks } = paperStrip(w, h, random), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    for (const [k, v] of Object.entries({ class: 'paper', width: w, height: h, viewBox: `0 0 ${w} ${h}` })) svg.setAttribute(k, v);
    for (const [name, d] of [['far', edge], ['near', edge], ['edge', edge], ['face', face], ['marks', marks]]) if (d) { const p = document.createElementNS(svg.namespaceURI, 'path'); p.setAttribute('class', name); p.setAttribute('d', d); svg.append(p); }
    b.querySelector('.paper')?.remove(); b.prepend(svg);
  }
}
const practice = id => data.practices.find(p => p.id === id), nameOf = id => data.heroes.find(h => h.id === id)?.name || id;

let layer = 0, shown = '';
function scene(file) {
  if (file === shown) return; shown = file;
  const pic = new Image(); pic.onload = () => { if (shown !== file) return; const all = $('scene').children; all[layer].classList.remove('on'); layer = 1 - layer; all[layer].style.backgroundImage = `url(${file})`; all[layer].classList.add('on'); }; pic.src = file;
}

// ─── the hero comes in: first they run in alone, then the backdrop grows out from behind them, then their name. They stay until you pick another. ───
const boxed = ['Atlas', 'Baba', 'Bebop', 'Unicorn', 'Deadpack', 'Necro', 'Astro', 'Inferno', 'Ghost', 'Forge', 'Nurse', 'Bookworm', 'RatKing', 'Shiv', 'Werewolf', 'Priest', 'Fencer', 'Frank', 'Familiar', 'Wraith', 'Yamato']; // pictures with a straight cut at the top
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('still'), at = Number(new URLSearchParams(location.search).get('at'));
const OUT = 'cubic-bezier(.16,.84,.3,1)', GROW = 'cubic-bezier(.45,.05,.35,1)', BACK = 'cubic-bezier(.5,0,.75,.2)', SPOT = 'at 80% 45%';
const move = (e, frames, duration, delay = 0, easing = OUT) => { const a = e.animate(frames, { duration, delay, easing, fill: 'both' }); if (at) { a.pause(); a.currentTime = at; } return a; };
const pictures = id => ['hero-scene/ID.webp', 'hero-art/ID.webp', 'hero-names/ID.svg'].map(f => art(f.replace('ID', id)));
const ready = file => { const p = new Image(); p.src = file; return Promise.race([p.decode().then(() => p, () => null), new Promise(r => setTimeout(r, 1500, p))]); }; // never wait long for a picture
let wanted = '', act = null;
function leave() {
  const old = act; act = null; if (!old) return; if (calm) { old.remove(); return; }
  const [ground, who, name] = old.children;
  move(name, [{ clipPath: 'inset(-10% 100% -10% 0)' }], 180, 0, BACK); move(ground, [{ clipPath: `circle(0% ${SPOT})`, opacity: 0 }], 380, 40, GROW);
  move(who, [{ transform: 'none', easing: 'ease-out' }, { transform: 'translateX(-4%)', offset: .3, easing: 'cubic-bezier(.42,0,.68,.32)' }, { transform: 'translateX(130%)' }], 420, 0, 'linear'); setTimeout(() => old.remove(), 450);
}
async function portrait(id) {
  if (id === wanted) return; wanted = id; if (!id) { leave(); return; }
  const own = !calm && view !== 'busy' && NAMES[id], [[back, who, name], letters] = await Promise.all([Promise.all(pictures(id).map(ready)), own && lettering(pictures(id)[2]).catch(() => null)]); if (wanted !== id) return;
  leave(); const part = (kind, pic) => { const e = pic || make('b'); e.className = kind; e.alt = ''; return e; };
  if (letters) { letters.setAttribute('class', 'name'); letters.setAttribute('preserveAspectRatio', document.body.classList.contains('upright') ? 'xMinYMax' : 'xMidYMax'); }
  const ground = make('div.ground', {}, make('div.rings'), part('back', back));
  act = make('div.act', {}, ground, part(`who${boxed.includes(id) ? ' boxed' : ''}`, who), letters || part('name', name)); $('stage').append(act); if (calm || view === 'busy') return;
  const [, w, n] = act.children;
  move(w, [{ transform: `translateX(-${$('stage').clientWidth}px)` }, { transform: 'none' }], 600);
  move(ground, [{ clipPath: `circle(0% ${SPOT})` }, { clipPath: `circle(120% ${SPOT})` }], 600, 400, GROW);
  move(ground.lastChild, [{ transform: 'translateX(4%) scale(1.06)', opacity: 0 }, { transform: 'none', opacity: 1 }], 550, 550);
  if (letters) { // once it has landed, Valve's own picture takes its place: what has been moved stays a little soft (seen by soma)
    const moves = []; own(n, (...m) => { const a = move(...m); moves.push(a); return a; });
    if (!at) Promise.all(moves.map(a => a.finished)).then(() => { if (!n.isConnected || act?.children[2] !== n) return; n.after(part('name', name)); requestAnimationFrame(() => requestAnimationFrame(() => n.remove())); }, () => { });
  } else move(n, [{ clipPath: 'inset(-10% 100% -10% 0)', transform: 'translateX(-28px)' }, { clipPath: 'inset(-10% -5% -10% 0)', transform: 'none' }], 400, 850);
}
let voice = null, lastLine = 0, mute = localStorage.getItem('mute') === '1';
function speak(id) { // one of their three "you picked me" lines, never the same one twice in a row
  voice?.pause(); voice = null; blend(); if (mute) return;
  lastLine = (lastLine + 1 + Math.floor(Math.random() * 2)) % 3; voice = new Audio(art(`hero-voice/${id}-${lastLine + 1}.mp3`)); voice.volume = .5; voice.onplaying = voice.onended = voice.onpause = blend; voice.play().catch(() => { });
}
function sound() { $('sound').classList.toggle('mute', mute); $('sound').title = mute ? 'Hero voices are off' : 'Hero voices are on'; }
$('sound').onclick = () => { mute = !mute; localStorage.setItem('mute', mute ? '1' : ''); if (mute) voice?.pause(); sound(); }; sound();

// ─── the hideout's music. Like in the game, a second layer comes in when you get to PLAY. It makes room for a hero who speaks, and stops while you play. ───
let quiet = localStorage.getItem('quiet') === '1', tune = null, near = false;
async function music() {
  if (view || tune) return; // not for pictures of the window
  const ear = new AudioContext(), all = ear.createGain(); all.gain.value = 0; all.connect(ear.destination); tune = { ear, all };
  try {
    const parts = await Promise.all(['hideout', 'hideout-play'].map(async f => ear.decodeAudioData(await (await fetch(art(`music/${f}.mp3`))).arrayBuffer()))), start = ear.currentTime + .1;
    [tune.base, tune.play] = parts.map((buffer, i) => { const g = ear.createGain(), s = new AudioBufferSourceNode(ear, { buffer, loop: true }); g.gain.value = i ? 0 : 1; s.connect(g).connect(all); s.start(start); return g; });
    blend();
  } catch (e) { console.error('music', e); }
}
function blend() {
  if (!tune?.play) return;
  const { ear, all, play } = tune, on = !quiet && !document.hidden && !steps.at(-1)?.inGame, talks = inSite || voice && !voice.paused && !voice.ended, to = (g, v, s) => g.gain.setTargetAtTime(v, ear.currentTime, s);
  clearTimeout(tune.rest); if (on) ear.resume(); else tune.rest = setTimeout(() => ear.suspend(), 2500);
  to(all, !on ? 0 : talks ? .12 : .32, on && !talks ? .5 : .15); to(play, near || steps.length && !ended ? 1 : 0, .35);
}
function note() { $('music').classList.toggle('mute', quiet); $('music').title = quiet ? 'Music is off' : 'Music is on'; }
$('music').onclick = () => { quiet = !quiet; localStorage.setItem('quiet', quiet ? '1' : ''); note(); blend(); }; note();
addEventListener('pointerover', e => { const n = !!e.target.closest?.('#go'); if (n !== near) { near = n; blend(); } }); document.addEventListener('visibilitychange', blend);

// ─── most drills have a picture of what you will do, with your own hero (user, 2026-12-30) ───
const svg = (name, set, ...kids) => { const e = document.createElementNS('http://www.w3.org/2000/svg', name); for (const [k, v] of Object.entries(set)) e.setAttribute(k, v); e.append(...kids); return e; };
const picture = (file, x, y, width, height, set = {}) => svg('image', { href: art(file), x, y, width, height, ...set });
const frame = (say, ...kids) => svg('svg', { class: 'drill', viewBox: '0 0 824 416', role: 'img', 'aria-label': say }, ...kids);
/** A hero standing on the ground line of a box; look: you (green glow), foe (orange glow) or nothing. */
const figure = (id, [x, y, width, height], look = 'you', set = {}) => picture(`hero-full/${id}.webp`, x, y, width, height, { class: look, preserveAspectRatio: 'xMidYMax meet', ...set });

/** Orb Doors: three roll-up doors and the orbs, as the choices below say: doors that open or a shut wall, and which colour you shoot. */
function doorsPicture() {
  const rect = (x, y, width, height, fill) => svg('rect', { x, y, width, height, fill });
  const open = doors !== 'Nonstop', colours = { green: '#5cf2b0', orange: '#ff9a3c' };
  const door = (x, drop) => { const top = 130 + drop, parts = [rect(x - 10, 120, 220, 216, '#2b231d'), rect(x, 130, 200, 206, '#070a09'), rect(x, top, 200, 336 - top, '#6d756f')]; for (let y = top + 16; y < 336; y += 18) parts.push(rect(x, y, 200, 4, '#1c211f')); parts.push(rect(x, top, 200, 10, '#b9bdb4')); return parts; };
  const spots = { green: [368, open ? 190 : 100, 36], orange: [462, open ? 138 : 82, 31] };
  const orb = colour => { const [x, y, r] = spots[colour], wanted = orbs === 'All' || orbs.toLowerCase() === colour; return svg('g', { opacity: wanted ? 1 : .4 }, svg('circle', { cx: x, cy: y, r, fill: `url(#orb-${colour})`, style: `filter:drop-shadow(0 0 12px ${colours[colour]})` }), picture('ui/nav-orbs.png', x - r * .7, y - r * .7, r * 1.4, r * 1.4, { opacity: .85 })); };
  const [tx, ty] = spots[orbs === 'Orange' ? 'orange' : 'green'];
  return frame('Orbs come up behind the doors. Shoot them.',
    svg('defs', {}, ...Object.entries(colours).map(([name, c]) => svg('radialGradient', { id: `orb-${name}`, cx: '35%', cy: '30%', r: '70%' }, svg('stop', { offset: '0', 'stop-color': '#fff' }), svg('stop', { offset: '.45', 'stop-color': c }), svg('stop', { offset: '1', 'stop-color': '#06231a' })))),
    picture('ui/scene-street.jpg', 0, 0, 824, 416, { preserveAspectRatio: 'xMidYMid slice' }), rect(0, 0, 824, 416, '#0008'),
    ...door(60, 0), ...door(312, open ? 135 : 0), ...door(564, 0), orb('green'), orb('orange'),
    svg('path', { d: `M225 250 L${tx - 30} ${ty + 12}`, stroke: '#ffd35c', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-dasharray': '30 14' }),
    figure(hero, [0, 160, 290, 256]));
}
// The other drills: a drawn background (assets/drill) with your hero on top, at [left, top, width, height] in 824 x 416.
const BACKDROP = { move: 'movement' }, STANDS = {
  warm: [262, 68, 300, 338], duel: [0, 50, 290, 345], wave: [0, 45, 290, 371], aim: [0, 50, 300, 345], combo: [-70, 8, 440, 540], parry: [40, 50, 290, 345],
  move: [400, 30, 370, 350], dodge: [0, 60, 240, 330], trick: [20, 50, 290, 345], fight: [262, 60, 300, 335], escape: [0, 55, 230, 335], tour: [0, 25, 270, 391],
  farm: [0, 30, 270, 380], push: [0, 30, 280, 386], urn: [430, 20, 300, 390], shop: null };
// A copy of src/OrbTrainer/Combos.cs: 1 to 4 are abilities, g is "shoot them", m is "melee them". Change both together.
const COMBOS = { Inferno: '241g', Gigawatt: '213g', Hornet: '13g4', Ghost: '312', Atlas: '21mg', Wraith: '43g1', Forge: '134', Chrono: '31g', Dynamo: '1gm', Kelvin: '13g', Haze: '214', Astro: '41g', Bebop: '321g', Nano: '12g4', Orion: '312g', Krill: '2134', Shiv: '12g4', Tengu: '13g', Warden: '13g4', Yamato: '231', Lash: '213g', Viscous: '31mg', Synth: '143', Mirage: '21g', Viper: '41g2', Magician: '31g', VampireBat: '1g4', Drifter: '21g', Priest: '312g', Frank: '231g', Bookworm: '31g', Doorman: '31g', PunkGoat: '21mg', Necro: '21g', Fencer: '3g4', Deadpack: '31g', Familiar: '1g4', Werewolf: '321g', Unicorn: '13g4', RatKing: '21g', Chessmaster: '314g', Artist: '23g', Nurse: '13g', Baba: '41g' };
/** A dimmed place in the city, for the pictures that draw everything else themselves. */
const place = (file, shade) => [picture(`ui/full-${file}.jpg`, 0, 0, 824, 416, { preserveAspectRatio: 'xMidYMid slice' }), svg('rect', { x: 0, y: 0, width: 824, height: 416, fill: shade })];
const lettersAt = (text, x, y, size, fill) => Object.assign(svg('text', { x, y, 'text-anchor': 'middle', fill, style: `font: 700 ${size}px var(--head)` }), { textContent: text });
// Which ability each attacker of Dodge School uses: the slots in src/OrbTrainer/DodgeDrill.cs, counted from 1. Change both together.
const ATTACKS = { Bebop: 3, Atlas: 2, Yamato: 1, Viscous: 4, Synth: 2, Orion: 4, Astro: 4, Chrono: 1 }; // Pocket also uses 1, the picture shows the cloak
/** Your own hero's combo, as round buttons with the key to press under each. */
function comboSteps() {
  const steps = [...(COMBOS[hero] || 'gm')], gap = steps.length > 3 ? 132 : 165, size = steps.length > 3 ? 102 : 128, first = 558 - gap * (steps.length - 1) / 2;
  return steps.flatMap((k, i) => {
    const x = first + gap * i, word = { g: 'SHOOT', m: 'MELEE' }[k], r = size / 2;
    return [svg('circle', { cx: x, cy: 190, r, fill: '#14372c', stroke: '#edd5a4', 'stroke-width': 4 }),
      picture(word ? `abilities/${k}.svg` : `abilities/${hero}/${k}.png`, x - r * .7, 190 - r * .7, r * 1.4, r * 1.4),
      svg('rect', { x: x - (word ? 56 : 24), y: 190 + r - 18, width: word ? 112 : 48, height: 40, rx: 20, fill: '#fae7b9' }),
      lettersAt(word || k, x, 190 + r + (word ? 11 : 13), word ? 27 : 34, '#151f1b'),
      ...(i ? [svg('path', { d: `M${x - gap / 2 - 7} 176 l14 14 l-14 14`, fill: 'none', stroke: '#f5e3b8', 'stroke-width': 7 })] : [])];
  });
}
function scenePicture(id) {
  if (id === 'duel') { // the game picks somebody else every time, never your own hero: so a shape, not a face
    const who = hero === 'Warden' ? 'Kelvin' : 'Warden';
    return frame(practice(id).text, ...place('gothic', '#0009'), figure(hero, STANDS.duel), lettersAt('VS', 412, 235, 84, '#f1e4c8'), figure(who, [540, 50, 250, 345], 'foe unknown'), lettersAt('?', 665, 270, 130, '#ff9a3c'));
  }
  if (id === 'parry') { // every full picture of Abrams has his gun, and this is about his fists
    const line = (d, stroke, width) => svg('path', { d, fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round' });
    return frame(practice(id).text, ...place('plaza', '#0009'), figure(hero, STANDS.parry), line('M335 90 Q405 205 335 320', '#f1e4c8', 13),
      ...[[150, 60], [205, 78], [260, 60]].map(([y, long]) => line(`M${572 - (y === 205 ? 0 : 12)} ${y} h${long}`, '#ff9a3c', 9)),
      picture('heroes/Atlas.png', 0, 0, 230, 230, { class: 'foe', transform: 'translate(806 92) scale(-1 1)' }),
      picture('abilities/m.svg', 392, 122, 166, 166, { class: 'foe' }));
  }
  if (id === 'combo') return frame(practice(id).text, ...place('slums', '#0a1a12a6'), figure(hero, STANDS.combo), ...comboSteps());
  const back = picture(`drill/${BACKDROP[id] || id}.jpg`, 0, 0, 824, 416), box = STANDS[id], say = practice(id).text;
  if (!box) return frame(say, back);
  if (id === 'move') return frame(say, back, ...[[-380, 46, .2], [-250, 26, .35], [-130, 10, .55]].map(([dx, dy, o]) => figure(hero, [box[0] + dx, box[1] + dy, box[2], box[3]], 'echo', { opacity: o })), figure(hero, box));
  if (id !== 'dodge') return frame(say, back, figure(hero, box));
  const who = enemy === 'mixed' ? 'Bebop' : enemy; // the attacker you chose, with the ability to look out for
  return frame(say, back, figure(who, [560, 40, 250, 355], 'foe'), svg('path', { d: 'M610 205 L390 205', stroke: '#ff9a3c', 'stroke-width': 9, 'stroke-dasharray': '18 7' }),
    svg('circle', { cx: 358, cy: 205, r: 40, fill: '#1b120c', stroke: '#ff9a3c', 'stroke-width': 5 }), ...(ATTACKS[who] ? [picture(`abilities/${who}/${ATTACKS[who]}.png`, 328, 175, 60, 60)] : []), figure(hero, box));
}
const drawn = id => id === 'pop' || id in STANDS;
/** Puts it where the big hero picture is on the other pages, and takes it away again. */
function drillShow(on) { $('stage').querySelector('.drill')?.remove(); if (on) $('stage').append(mode === 'pop' ? doorsPicture() : scenePicture(mode)); }
/** Keeps the picture clear of the words, measured: beside them, or in an upright window under them. */
function drillPlace() {
  const d = $('stage').querySelector('.drill'), words = $('main').querySelector('.title p'); if (!d) return;
  d.style.top = d.style.height = d.style.width = ''; if (!words) return;
  if (!document.body.classList.contains('upright')) { // beside the words: no wider than what the heading leaves free (nearly square windows)
    const text = document.createRange(), end = Math.max(...[...words.parentElement.children].filter(e => e.matches('h1, p')).map(e => { text.selectNodeContents(e); return text.getBoundingClientRect().right; }));
    const stage = $('stage').getBoundingClientRect(), free = Math.min(stage.right - 26 - end - 16, stage.width * .44), shape = 824 / 416;
    const wide = Math.max(0, Math.min(free, ($('main').offsetTop + $('heroes').offsetTop - 8 - parseFloat(getComputedStyle(d).top)) * shape)); // down to the hero list, and always in its own shape
    d.style.width = `${wide}px`; d.style.height = `${wide / shape}px`;
    return;
  }
  const under = $('main').offsetTop + words.offsetTop + words.offsetHeight + 10, floor = $('stage').offsetHeight - 74;
  const high = Math.max(0, Math.min(floor - under, ($('stage').clientWidth - 44) * 416 / 824));
  d.style.top = `${floor - high}px`; d.style.height = `${high}px`;
}
function menu() {
  const list = $('list'), top = list.scrollTop; list.replaceChildren();
  for (const g of data.groups) {
    list.append(make('h2', {}, g.name));
    for (const id of g.ids) { const p = practice(id); if (!p) continue;
      list.append(make(`button.item${id === mode && page !== 'progress' ? '.on' : ''}`, { title: p.text, style: id === mode ? tilt('menu', id) : {}, onclick: () => { mode = id; page = 'pick'; draw(); } },
        make('i', { style: p.icon ? { '--pic': `url(${art(`ui/nav-${p.icon}.png`)})` } : { visibility: 'hidden' } }), make('span', {}, p.title))); }
  }
  list.scrollTop = top; list.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
  $('progress').textContent = page === 'pick' ? 'MY PROGRESS' : 'BACK';
}
function title(tag, big, text, icon) { return make(`section.title${page === 'pick' && !practice(mode)?.own && mode !== 'shop' ? '' : '.wide'}`, {}, make('div.tag', {}, icon && glyph(icon), tag), make('h1', {}, big), make('hr'), make('p', {}, text)); }
/** A row of choices: [value, words, picture] */
function choices(ask, now, all, set, tall) {
  return make('div', {}, make('div.head', {}, ask), make('div.row', {}, ...all.map(([value, words, pic]) => make(`button.pick${tall ? '.tall' : ''}${value === now ? '.on' : ''}`, { style: value === now ? tilt(ask, value, tall ? 3.5 : 1.8) : {}, onclick: () => { set(value); draw(); } }, pic, words))));
}

let room = {};
function fit() { // as many next to each other as makes the name plates largest without scrolling
  const upright = innerHeight > innerWidth * 1.2, box = $('heroes'); document.body.classList.toggle('upright', upright);
  if (!box) { document.documentElement.style.removeProperty('--title'); return; }
  const under = document.querySelector('.options'), size = `${under.clientWidth} ${innerHeight}`;
  if (size !== room.size) { // the plates stay the same size in every practice, so there is always room for the most choices (user, 2026-12-28)
    const tries = data.practices.map(p => make('div.options', { style: { position: 'absolute', visibility: 'hidden', width: `${under.clientWidth}px` } }, ...options(p.id)));
    $('main').append(...tries); room = { size, high: Math.max(...tries.map(t => t.offsetHeight)) }; tries.forEach(t => t.remove());
  }
  under.style.minHeight = `${room.high}px`;
  const w = box.clientWidth - 4, n = box.children.length, root = document.documentElement.style, all = box.clientHeight + document.querySelector('.title').offsetHeight;
  root.removeProperty('--title');
  if (upright) for (let c = 3; c < 7; c++) { // turned sideways: plates over the full width, and the hero gets the rest
    const wide = Math.floor((w - 6 * (c - 1)) / c), high = Math.floor(wide * 162 / 480), left = all - Math.ceil(n / c) * (high + 6) - 6;
    if (left < innerHeight * .3) continue;
    root.setProperty('--title', `${left}px`); box.style.gridTemplateColumns = `repeat(${c},${wide}px)`; box.style.gridAutoRows = `${high}px`; return;
  }
  const h = box.clientHeight - 4; let best = 0, across = 6;
  for (let c = 3; c <= 13; c++) { const rows = Math.ceil(n / c), wide = Math.min((w - 6 * (c - 1)) / c, ((h - 6 * (rows - 1)) / rows) * 480 / 162); if (wide > best) { best = wide; across = c; } }
  if (best < 118) { across = Math.floor(w / 150); best = (w - 14 - 6 * (across - 1)) / across; }
  box.style.gridTemplateColumns = `repeat(${across},${Math.floor(best)}px)`; box.style.gridAutoRows = `${Math.floor(best * 162 / 480)}px`;
}
addEventListener('resize', () => { fit(); drillPlace(); papers(); });

function options(id) {
  const all = [];
  if (id === 'pop') all.push(choices('WHERE DO THEY COME UP?', doors, [['Doors', 'Doors that open', glyph('doors')], ['Nonstop', 'Over the wall, nonstop', glyph('orbs')]], v => doors = v));
  if (id === 'pop') all.push(choices('WHICH ORBS?', orbs, [['All', 'All', glyph('orbs')], ['Green', 'Only green', tint('green', '#8fd694')], ['Orange', 'Only orange', tint('orange', '#f0a35c')]], v => orbs = v));
  if (id === 'pop' || harder.includes(id)) {
    const ask = id === 'pop' ? 'WHO AGAINST?' : id === 'wave' ? 'HOW GOOD IS THE RIVAL?' : id === 'escape' || id === 'urn' ? 'HOW GOOD IS THE ONE WHO CHASES YOU?' : 'HOW GOOD ARE THEY?';
    all.push(choices(ask, rival, [...(id === 'pop' ? [['Off', 'No rival']] : []), ...['Easy', 'Medium', 'Hard'].map(v => [v, v, glyph(v.toLowerCase())])], v => rival = v));
  }
  if (id === 'parry') all.push(choices('WHAT KIND OF PUNCHES?', fakes, [['off', 'Only real punches', glyph('parry')], ['on', 'Sometimes a fake', glyph('trick')]], v => fakes = v));
  if (id === 'dodge') all.push(choices('WHO ATTACKS YOU?', enemy, ['mixed', 'Bebop', 'Atlas', 'Yamato', 'Orion', 'Astro', 'Synth', 'Viscous', 'Chrono'].map(v => [v, v === 'mixed' ? 'All of them' : nameOf(v), v === 'mixed' ? make('b', {}, '?') : make('img', { src: art(`heroes/${v}.png`) })]), v => enemy = v, true));
  if (id === 'lane' || id === 'duel') all.push(choices('YOUR LANE', lane, ['Left', 'Middle', 'Right'].map(v => [v, v, make('img', { src: art(`portal/${v}.png`) })]), v => lane = v));
  return all;
}
function pickPage() {
  const p = practice(mode), group = data.groups.find(g => g.ids.includes(mode))?.name || '';
  scene(p.own ? art(p.picture || 'ui/full-plaza.jpg') : art(`ui/full-${p.scene}.jpg`));
  const own = p.own, shop = mode === 'shop', main = [title(group, p.title, p.text, p.icon)];
  portrait(own || shop || drawn(mode) ? '' : hero); drillShow(!own && !shop && drawn(mode));
  if (!own && !shop) {
    main.push(make('div.head', {}, 'YOUR HERO'), make('div', { id: 'heroes' }, ...data.heroes.map(h => {
      const b = make(`button.hero${h.id === hero ? '.on' : ''}`, { title: h.name, style: { 'background-image': `url(${art(`hero-plates/${h.id}.jpg`)})` }, onpointerenter: () => pictures(h.id).forEach(ready), onclick: e => { if (e.detail > 1) return; hero = h.id; $('heroes').querySelector('.on')?.classList.remove('on'); b.classList.add('on'); if (drawn(mode)) { drillShow(true); drillPlace(); } else portrait(hero); speak(hero); label(); }, ondblclick: play });
      const probe = new Image(); probe.onerror = () => b.append(make('span', {}, h.name)); probe.src = art(`hero-plates/${h.id}.jpg`); return b; })));
    if (mode !== 'pop' && harder.includes(mode) && rival === 'Off') rival = 'Easy';
    main.push(make('div.options', {}, ...options(mode)));
  } else main.push(make('div.show', {}, ...(shop ? [scenePicture('shop')] : []))); // the quiz has no hero list, so its picture takes that room
  main.push(make('button.go', { id: 'go', onclick: play })); return main;
}
function label() { const p = practice(mode); $('go').textContent = mode === 'shop' ? 'START THE SHOPPING QUIZ' : `PLAY ${p.title}${p.own ? '' : ` AS ${nameOf(hero)}`}`.toUpperCase(); }

function progressPage() {
  scene(art('ui/full-skyline.jpg')); portrait(''); drillShow(false);
  const go = id => { if (practice({ run: 'move', fakes: 'parry' }[id] || id)) { mode = { run: 'move', fakes: 'parry' }[id] || id; if (id === 'fakes') fakes = 'on'; page = 'pick'; draw(); } };
  return [title('YOU', 'My progress', 'Your last round of everything, next to your usual. Click one to practice it.'),
    data.next && make('button.next', { onclick: () => go(data.next.Id) }, `Practice this next: ${data.next.Name}. ${data.next.Reason}`),
    make('div', { id: 'rows' }, ...data.progress.map(r => make(`button.result.${r.Trend}`, { onclick: () => go(r.Id) }, make('b', {}, r.Name), make('span', {}, r.Words), make('em', {}, r.Verdict))))].filter(Boolean);
}

// ─── the shopping quiz: ten questions, no clock ───
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const thing = id => data.shop.items.find(i => i.id === id);
function startQuiz() { // a wrong answer is never one that helps too
  quiz = { at: 0, right: 0, picked: null, all: mix(data.shop.questions).slice(0, 10).map(q => ({ ...q, choices: mix([q.item, ...mix(data.shop.items.map(i => i.id).filter(i => i !== q.item && !(q.also || []).includes(i))).slice(0, 3)]) })) };
  page = 'shop'; draw();
}
function shopPage() {
  scene(art('ui/full-square.jpg')); portrait(''); drillShow(false);
  const n = quiz.all.length, q = quiz.all[quiz.at];
  if (!q) return [title('SHOPPING', `${quiz.right} of ${n} right`, 'See what is killing you. Bullets, spirit damage, healing, stuns or flying: there is an item against each of them. Remember the idea, not the list.'), make('div', { style: { flex: '1' } }), make('button.go', { id: 'go', onclick: startQuiz }, 'AGAIN')];
  const done = quiz.picked, ok = done === q.item, also = (q.also || []).filter(i => i !== q.item).slice(0, 3).map(i => thing(i)?.name).filter(Boolean);
  const next = () => { quiz.at++; quiz.picked = null; if (quiz.at === n) app.shop(quiz.right, n).then(refresh); draw(); };
  return [make('div', { style: { height: '10px' } }), make('div.question', {}, make('img', { src: art(`heroes/${q.hero}.png`) }), make('div', {}, make('small', {}, `Question ${quiz.at + 1} of ${n}. ${quiz.right} right so far.`), make('h2', {}, q.problem), make('p', {}, 'Which item helps you most?'))),
    make('div.things', {}, ...q.choices.map(id => make(`button.thing${done && id === q.item ? '.right' : id === done ? '.wrong' : ''}`, { disabled: !!done, onclick: () => { quiz.picked = id; if (id === q.item) quiz.right++; draw(); } }, make('img', { src: art(`items/${id}.png`) }), thing(id).name))),
    make('div.answer', {}, ...(done ? [make(`b${ok ? '' : '.no'}`, {}, ok ? `Yes! ${thing(q.item).name}.` : `Not this time. ${thing(q.item).name} helps more.`), make('p', {}, (thing(q.item).why || '') + (also.length ? ` Also good against this hero: ${also.join(', ')}.` : ''))] : [])),
    done && make('button.go', { id: 'go', onclick: next }, quiz.at + 1 < n ? 'NEXT' : 'HOW DID I DO?')].filter(Boolean);
}

function draw() {
  menu(); $('main').replaceChildren(...(page === 'progress' ? progressPage() : page === 'shop' ? shopPage() : pickPage()));
  if (page === 'pick') { label(); fit(); drillPlace(); }
  papers();
}

// ─── PLAY: the page makes room and the hero of the banner steps forward and stays while everything loads (user, 2026-12-28; mockups/play-screen). ───
let load = null; // { el, who, anims, last } while it is there
/** Where the picture itself lies inside its box: left, top and width, on the screen. */
function placed(img) {
  const b = img.getBoundingClientRect(), look = getComputedStyle(img), ratio = img.naturalWidth / img.naturalHeight, [px, py] = look.objectPosition.split(' ').map(v => parseFloat(v) / 100);
  const w = look.objectFit === 'cover' ? Math.max(b.width, b.height * ratio) : Math.min(b.width, b.height * ratio); return [b.left + (b.width - w) * px, b.top + (b.height - w / ratio) * py, w];
}
/** The parts of the page and where they go. */
const pieces = () => { const [head, ...rest] = $('main').children; return { head, rest: rest.filter(e => e.offsetHeight) }; };
async function openLoad(id) {
  const mine = load = { el: make('div.load'), anims: [], last: '' }, go = (...m) => { const a = move(...m); mine.anims.push(a); return a; };
  const own = !calm && NAMES[id], [[back, who, name], letters] = await Promise.all([Promise.all(pictures(id).map(ready)), own && lettering(pictures(id)[2]).catch(() => null)]); if (load !== mine) return;
  const part = (kind, pic) => { const e = pic || make('b'); e.className = kind; e.alt = ''; return e; }, picture = part('name', name), say = letters || picture;
  if (letters) { letters.setAttribute('class', 'name'); letters.setAttribute('preserveAspectRatio', 'xMinYMid'); }
  const city = make('i.city', { style: { 'background-image': `url(${shown})` } }), ground = make('div.ground', {}, city, make('div.rings'), part('back', back), make('div.dark'));
  const icon = practice(mode).icon && glyph(practice(mode).icon), tag = make('div.tag', {}, icon, starts), line = make('div.line'), wheel = make('img.wheel', { src: art('ui/emblem.png'), alt: '' }), words = make('div.words'), stop = make('button.plain', { onclick: () => app.stop() }, 'STOP');
  mine.who = part(`who${boxed.includes(id) ? ' boxed' : ''}`, who); mine.words = words; mine.fade = [tag, line, wheel, words, stop];
  mine.el.append(ground, mine.who, make('div.copy', {}, tag, make('div.plate', {}, say), line, make('div.now', {}, wheel, words)), stop); document.body.append(mine.el); edge();
  $('menu').inert = $('main').inert = true; if (calm) { sayStep(); return; }
  const { head, rest } = pieces(), was = act?.children[1], r = mine.el.getBoundingClientRect(); document.body.classList.add('leaving');
  go(head, [{ opacity: 1 }, { opacity: 0 }], 160); go($('menu'), [{ transform: 'none' }, { transform: 'translateX(-110%)' }], 340, 90, 'cubic-bezier(.5,0,.8,.4)');
  for (const e of rest) go(e, [{ transform: 'none' }, { transform: 'translateY(5px)', offset: .18, easing: 'cubic-bezier(.5,0,.8,.4)' }, { transform: 'translateY(100vh)' }], 480, 0, 'linear');
  let from = 'translateX(60%)', spot = 'at 80% 25%';
  if (was?.naturalWidth && mine.who.naturalWidth) { // the very same hero, so nobody disappears
    const [ax, ay, aw] = placed(was), [bx, by, bw] = placed(mine.who), b = mine.who.getBoundingClientRect(), k = aw / bw;
    from = `translate(${ax - b.left - (bx - b.left) * k}px,${ay - b.top - (by - b.top) * k}px) scale(${k})`; spot = `at ${(100 * (ax + aw / 2 - r.left) / r.width).toFixed(1)}% ${(100 * (ay + aw * .4 - r.top) / r.height).toFixed(1)}%`;
  }
  go(ground, [{ clipPath: `circle(0% ${spot})` }, { clipPath: `circle(150% ${spot})` }], 640, 60, GROW);
  go(mine.who, [{ transform: from }, { transform: 'none' }], 640, 60, 'cubic-bezier(.3,.1,.2,1)');
  go(ground.children[2], [{ transform: 'translateX(4%) scale(1.08)', opacity: 0 }, { transform: 'none', opacity: 1 }], 600, 300);
  go(tag, [{ opacity: 0, transform: 'translateX(-24px)' }, { opacity: 1, transform: 'none' }], 320, 620);
  if (letters) {
    const moves = []; own(letters, (...m) => { const a = go(...m); moves.push(a); return a; });
    if (!at) Promise.all(moves.map(a => a.finished)).then(() => { if (load !== mine) return; letters.after(picture); requestAnimationFrame(() => requestAnimationFrame(() => letters.remove())); }, () => { });
  } else go(picture, [{ clipPath: 'inset(-10% 100% -10% 0)' }, { clipPath: 'inset(-10% -5% -10% 0)' }], 400, 850);
  const hit = letters && HITS[id]; if (hit) go(mine.el, [{ transform: 'none' }, { transform: `translateY(${hit[1]}px)`, offset: .22 }, { transform: `translateY(${-hit[1] * .4}px)`, offset: .55 }, { transform: 'none' }], 300, hit[0], 'ease-out');
  go(line, [{ transform: 'scaleX(0)' }, { transform: 'none' }], 450, 1450); for (const e of [wheel, words, stop]) go(e, [{ opacity: 0 }, { opacity: 1 }], 250, 1550);
  setTimeout(() => { if (load === mine) speak(id); }, 700); sayStep();
}
/** Some pictures are cut off straight at the top: they fade out from where the picture really starts. */
function edge() { const w = load?.who; if (w?.naturalWidth) w.style.setProperty('--cut', `${Math.max(0, w.clientHeight - Math.min(w.clientHeight, w.clientWidth * w.naturalHeight / w.naturalWidth))}px`); }
addEventListener('resize', edge);
/** The newest step: its first sentence big, the rest small under it. */
function sayStep() {
  if (!load?.words) return; const s = steps.at(-1); let text = s.text;
  if (s.inGame) { text = `Have fun! ${/^You are in/.test(text) ? '' : text}`.trim(); load.el.classList.add('resting'); } // nothing moves here while the game needs the PC
  if (text === load.last) return; load.last = text;
  const [, big, small] = /^(.+?[.!?]+)(?:\s+(.+))?$/.exec(text) || [, text], e = make('div', {}, make('b', {}, big), small && make('small', {}, small)), old = load.words.lastElementChild; load.words.append(e);
  if (calm || !old) { old?.remove(); return; }
  move(old, [{}, { opacity: 0, transform: 'translateY(-14px)' }], 180, 0, BACK).finished.then(() => old.remove(), () => { }); move(e, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], 240, 160);
}
/** Back to the page, the way it left. */
function closeLoad() {
  const old = load; load = null; if (!old) return;
  $('menu').inert = $('main').inert = false; document.body.classList.remove('leaving'); old.anims.forEach(a => { if (!old.el.contains(a.effect?.target)) a.cancel(); }); voice?.pause();
  if (calm || !old.who) { old.el.remove(); return; }
  old.el.style.pointerEvents = 'none'; move(old.who, [{ transform: 'none', easing: 'ease-out' }, { transform: 'translateX(-4%)', offset: .3, easing: 'cubic-bezier(.42,0,.68,.32)' }, { transform: 'translateX(130%)' }], 420, 0, 'linear');
  move(old.el, [{ opacity: 1 }, { opacity: 0 }], 260, 200, 'linear'); setTimeout(() => old.el.remove(), 480);
  if (document.hidden) return; const { rest } = pieces(); move($('menu'), [{ transform: 'translateX(-60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 300, 200).finished.then(a => a.cancel(), () => { });
  for (const e of rest) move(e, [{ transform: 'translateY(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 300, 200).finished.then(a => a.cancel(), () => { });
}

// ─── starting a practice ───
let steps = [], ended = null, starts = '';
function normal() { if (steps.length || !data) return; steps = [{ text: 'Getting ready...' }]; starts = 'Deadlock'; ended = null; busy(); app.play('normal|'); }
function play() {
  if (steps.length || !data) return;
  if (mode === 'shop') { startQuiz(); return; }
  const base = `${mode}|${practice(mode).own ? '' : `${hero},${lane}`}`;
  steps = [{ text: 'Getting ready...' }]; starts = practice(mode).title; ended = null; busy();
  app.play(mode === 'pop' || harder.includes(mode) ? `${base}|${orbs},${rival},${doors}` : mode === 'parry' ? `${base}|${fakes}` : mode === 'dodge' ? `${base}|${enemy}` : base);
}
function busy() {
  blend();
  document.body.classList.toggle('working', !ended && steps.length > 0); 
  const big = steps.length > 0 && !ended && starts !== 'Deadlock' && !practice(mode).own && !steps.some(s => s.trouble); // anything that needs reading gets the card
  $('busy').hidden = !steps.length || big; if (big) { if (load) sayStep(); else openLoad(hero); return; }
  closeLoad(); if (!steps.length) return;
  const back = () => { steps = []; busy(); };
  $('busy').replaceChildren(make('div.card', {}, make('img.wheel', { src: art('ui/emblem.png') }), make('h1', {}, ended ? 'That didn\'t work' : steps.at(-1).inGame ? 'Have fun!' : starts),
    make('ul', {}, ...steps.slice(-4).map(s => make(`li${s.trouble ? '.trouble' : ''}`, {}, s.text))),
    make('div.two', {}, ended ? make('button.plain.main', { onclick: back }, 'BACK TO THE LIST') : make('button.plain', { onclick: () => app.stop() }, 'STOP'))));
}
app.on('step', s => { if (/^DEADLOCK PRACTICE$/.test(s.text)) return; if (/Leave this window open/.test(s.text)) if (!s.inGame) return; else s.text = 'This comes back when you close Deadlock.'; steps.push(s); busy(); });
app.on('done', d => { if (d.error) steps.push({ text: d.error, trouble: true }); if (d.trouble) { ended = d; busy(); } else { steps = []; busy(); } if (view === 'run') app.drawn(); else refresh(); });
app.on('leaving', () => {
  const away = () => $('ask').hidden = true;
  $('ask').hidden = false; $('ask').replaceChildren(make('div.card', {}, make('h1', {}, 'Stop practicing?'), make('ul', { style: { 'min-height': '0' } }, make('li', {}, 'If you close this, the practice in Deadlock stops too.')),
    make('div.two', {}, make('button.plain.main', { onclick: away }, 'KEEP PLAYING'), make('button.plain', { onclick: () => app.leave() }, 'STOP AND CLOSE'))));
});
app.on('big', on => { document.body.classList.toggle('big', on); $('big').title = on ? 'Restore' : 'Maximize'; });
for (const b of ['small', 'big', 'close']) $(b).onclick = () => app.window(b);
for (const b of document.querySelectorAll('[data-link]')) b.onclick = () => app.link(b.dataset.link);
let inSite = false; app.on('reading', on => { inSite = on; blend(); }); // the music is softer while the companion or the aim trainer is in front, they have sounds too
$('normal').onclick = normal;
$('progress').onclick = () => { page = page === 'pick' ? 'progress' : 'pick'; if (data) draw(); };
addEventListener('keydown', e => { if (e.key === 'Enter' && !(document.activeElement instanceof HTMLButtonElement) && $('busy').hidden) $('go')?.click(); });

async function refresh() { const d = await app.data(); if (d.error) return; data = d; if (page === 'progress') draw(); }
(async () => {
  document.body.classList.add('working'); scene(art('ui/full-plaza.jpg'));
  $('main').append(make('section.title', {}, make('h1', {}, 'Loading...')));
  data = await app.data(); document.body.classList.remove('working');
  if (data.error) { $('main').replaceChildren(title('SORRY', 'Something is missing', data.error)); data = null; await app.drawn(); return; }
  [hero, lane] = data.last.pick.split(','); [orbs, rival, doors] = data.last.orbs.split(','); if (doors !== 'Nonstop') doors = 'Doors'; fakes = data.last.fakes; enemy = data.last.enemy; mode = data.last.mode;
  if (!data.heroes.some(h => h.id === hero)) hero = 'Haze'; if (!['Left', 'Middle', 'Right'].includes(lane)) lane = 'Middle'; if (!practice(mode)) mode = 'lane';
  if (!['All', 'Green', 'Orange'].includes(orbs)) orbs = 'All'; if (!['Off', 'Easy', 'Medium', 'Hard'].includes(rival)) rival = 'Off';
  const asked = new URLSearchParams(location.search).get('hero'); if (asked) hero = asked;
  if (view === 'progress') page = view; else if (view === 'shop') { mode = 'shop'; startQuiz(); quiz.picked = quiz.all[0].item; } else if (view === 'run') { setTimeout(play, 300); } else if (view && practice(view)) mode = view;
  music(); draw(); if (view === 'busy') { starts = practice(mode).title; await new Promise(r => setTimeout(r, 900)); steps = [{ text: 'Opening Deadlock. It goes to the hideout first, then on by itself. No need to touch anything.' }]; busy(); }
  if (view !== 'run') await app.drawn();
})();
