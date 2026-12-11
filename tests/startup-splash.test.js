// Model tests for the startup splash: hero choice, scene choice and the play decision.
const assert = require('assert');
const path = require('path');
const fs = require('fs');
const S = require('../src/features/startup-splash.js');

const avail = ['wraith', 'seven', 'paradox', 'haze'];
// A favorite is chosen whenever one has art; the random draw only picks among them.
for (const r of [0, 0.49, 0.5, 0.999]) assert.ok(['seven', 'paradox'].includes(S.pickHero(['seven', 'paradox'], avail, () => r)));
assert.strictEqual(S.pickHero(['seven'], avail, () => 0.99), 'seven');
// Favorites without art are ignored; no favorites falls back to any hero.
assert.strictEqual(S.pickHero(['nobody', 'haze'], avail, () => 0.9), 'haze');
assert.ok(avail.includes(S.pickHero([], avail, () => 0.7)));
assert.ok(avail.includes(S.pickHero(['nobody'], avail, () => 0.2)));
assert.strictEqual(S.pickHero(['wraith'], [], () => 0), null);
assert.strictEqual(S.pickHero(['seven', 'seven'], avail, () => 0.99), 'seven');

for (const r of [0, 0.5, 0.9999]) assert.ok(S.SCENES.includes(S.pickScene(() => r)));
assert.strictEqual(new Set(S.SCENES.map(s => S.pickScene(() => S.SCENES.indexOf(s) / S.SCENES.length))).size, S.SCENES.length);

const base = { enabled: true, artOn: true, hidden: false, reducedMotion: false };
assert.strictEqual(S.decide(base), 'play');
assert.strictEqual(S.decide({ ...base, reducedMotion: true }), 'still');
assert.strictEqual(S.decide({ ...base, enabled: false }), 'setting-off');
assert.strictEqual(S.decide({ ...base, artOn: false }), 'artwork-off');
assert.strictEqual(S.decide({ ...base, hidden: true }), 'page-hidden');

// Every splash scene has a web copy, and the intro's boxed list matches the Wiki renders.
const root = path.join(__dirname, '..');
const web = JSON.parse(fs.readFileSync(path.join(root, 'docs/wiki/art/startup-splash/web/manifest.json'), 'utf8')).assets;
assert.deepStrictEqual(S.SCENES.slice().sort(), web.filter(a => a.key.startsWith('splash-bg:')).map(a => a.key.slice(10)).sort());
const intro = JSON.parse(fs.readFileSync(path.join(root, 'docs/wiki/art/hero-renders/intro-manifest.json'), 'utf8')).assets;
const wiki = intro.filter(a => a.key.startsWith('intro:') && /deadlock\.wiki/.test(a.source)).map(a => S.norm(a.hero)).sort();
const HI = require('../src/features/hero-intro.js');
assert.deepStrictEqual([...HI.BOXED].sort(), wiki);
assert.ok(wiki.every(n => HI.HEROES[n].boxed) && Object.keys(HI.HEROES).filter(n => HI.HEROES[n].boxed).length === wiki.length);
// The wordmark takes its time (about a second) and the line under it follows it.
assert.ok(S.STEPS.word[1] - S.STEPS.word[0] >= 900 && S.STEPS.tag[0] >= S.STEPS.word[1] - 200 && S.STEPS.tag[1] < S.TIMING.hold);
// The complete card holds about a second before anything leaves.
const settled = Math.max(...Object.entries(S.STEPS).filter(([k]) => k !== 'figure').map(([, v]) => v[1]));
assert.ok(S.TIMING.hold - settled >= 900, 'hold after everything is in');
// It leaves in reverse order: tag, then wordmark, then emblem, then the card.
assert.ok(S.EXIT.tag[0] <= S.EXIT.word[0] && S.EXIT.word[0] < S.EXIT.emblem[0] && S.EXIT.emblem[0] < S.EXIT.card[0]);
assert.ok(Object.values(S.EXIT).every(([a, b]) => a < b && b <= S.TIMING.exit));
// The whole card is gone within about four and three-quarter seconds.
// The site only starts to show once the logo is gone.
assert.ok(S.EXIT.card[0] >= S.EXIT.emblem[1] && S.EXIT.scene[1] <= S.EXIT.card[0]);
assert.ok(S.TIMING.total <= 4800 && S.TIMING.still <= 2600);
console.log('startup splash model ok');
