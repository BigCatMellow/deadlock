// Model tests for the Team builder (team-builder.js): roles, gaps, head table.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const T = require('../src/features/team-builder.js');

const html = fs.readFileSync(path.join(__dirname, '../src/index.html'), 'utf8');
const data = JSON.parse(html.match(/<script[^>]*id="data"[^>]*>([\s\S]*?)<\/script>/)[1]);
const heroes = data.heroes, H = new Map(heroes.map(h => [h.id, h]));

// Every hero has a head position, inside the picture.
for (const h of heroes) {
  const at = T.HEADS[T.norm(h.name)];
  assert.ok(at, 'no head position for ' + h.name);
  assert.ok(at[0] > 0 && at[0] < 1 && at[1] > 0 && at[1] < .5, 'head off the picture for ' + h.name);
}
// Every hero gets a role and a short line.
for (const h of heroes) { const [r, w] = T.role(h); assert.ok(r && w && w.length <= 24, h.name); }
assert.strictEqual(T.role(H.get('abrams'))[0], 'Tank');

// Fewer than two heroes: no gaps yet.
assert.deepStrictEqual(T.gaps([H.get('haze')], heroes, new Set(['haze'])), []);
// An all-gun team with no healer, control or tank gets those gaps; suggestions are not taken.
const gunTeam = heroes.filter(h => (h.ratio?.[0] || 0) >= 35 && (h.ratio?.[2] || 0) < 45 && !h.tags.some(t => ['Healing', 'Control', 'Tank / brawler'].includes(t))).slice(0, 3);
assert.strictEqual(gunTeam.length, 3, 'need three plain gun heroes for the test');
const taken = new Set(gunTeam.map(h => h.id));
const g = T.gaps(gunTeam, heroes, taken);
const ids = g.map(x => x.id);
for (const want of ['heal', 'spirit', 'stun', 'tank']) assert.ok(ids.includes(want), 'missing gap ' + want + ' in ' + ids);
for (const x of g) {
  assert.ok(x.heroes.length >= 1 && x.heroes.length <= 3);
  for (const id of x.heroes) assert.ok(!taken.has(id), 'suggested a picked hero');
}
assert.ok(g.find(x => x.id === 'heal').heroes.every(id => H.get(id).tags.includes('Healing')));
// A team with a healer has no healing gap.
const healer = heroes.find(h => h.tags.includes('Healing'));
assert.ok(!T.gaps([healer, gunTeam[0]], heroes, new Set([healer.id, gunTeam[0].id])).some(x => x.id === 'heal'));
// clean(): unique, valid, at most six.
assert.deepStrictEqual(T.clean(['haze', 'haze', 'nobody', 7], id => H.has(id)), ['haze']);
assert.strictEqual(T.clean(heroes.map(h => h.id), () => true).length, 6);

// Suggestions: gap fillers and answers to the enemy's biggest threats; never taken heroes; at most six.
const TA = require('../src/features/threat-answer.js');
const enemy = ['infernus', 'lady-geist', 'shiv'].map(id => H.get(id));
const takenAll = new Set([...gunTeam.map(h => h.id), ...enemy.map(h => h.id)]);
const sug = T.suggestions(gunTeam, enemy, heroes, takenAll, TA.heroThreats);
assert.ok(sug.size >= 1 && sug.size <= 6, 'suggestion count ' + sug.size);
for (const [id, why] of sug) { assert.ok(!takenAll.has(id), 'suggested a taken hero'); assert.ok(why.length >= 1); }
const counts = [...sug.values()].map(r => r.length);
assert.deepStrictEqual(counts, counts.slice().sort((a, b) => b - a), 'heroes who do more come first');
// Enemy only (your team empty): answers to their threats still come through.
const onlyEnemy = T.suggestions([], enemy, heroes, new Set(enemy.map(h => h.id)), TA.heroThreats);
assert.ok(onlyEnemy.size >= 1, 'enemy-only suggestions');
assert.ok([...onlyEnemy.values()].every(r => r.every(w => Object.values(T.ANSWERS).some(a => a.why === w))));
// Nothing entered: no suggestions.
assert.strictEqual(T.suggestions([], [], heroes, new Set(), TA.heroThreats).size, 0);
// Feel: average of your last three playtests of that hero.
const trials = [7, 3, 9, 6].map((r, i) => ({ hero: 'haze', ratings: [r, r, r, r, r] })).concat([{ hero: 'wraith', ratings: [2, 2, 2, 2, 2] }]);
assert.deepStrictEqual(T.feel(trials, 'haze'), { score: 6, count: 3 });
assert.strictEqual(T.feel(trials, 'abrams'), null);
assert.strictEqual(T.feel(null, 'haze'), null);

// A balanced team with open slots still gets suggestions: heroes who bring a role it lacks.
const balanced = ['abrams', 'dynamo', 'haze', 'seven'].map(id => H.get(id));
const bTaken = new Set(balanced.map(h => h.id));
assert.deepStrictEqual(T.gaps(balanced, heroes, bTaken), [], 'test team should have no gaps');
const fill = T.suggestions(balanced, [], heroes, bTaken, TA.heroThreats);
assert.strictEqual(fill.size, 6, 'fills up to six');
const haveRoles = new Set(balanced.map(h => T.role(h)[0]));
for (const [id, why] of fill) { assert.ok(!haveRoles.has(T.role(H.get(id))[0]), 'filler repeats a role'); assert.ok(Object.values(T.BRINGS).includes(why[0])); }
// prefer() breaks ties: a preferred hero comes first among equals.
const last = [...fill.keys()].pop();
assert.strictEqual([...T.suggestions(balanced, [], heroes, bTaken, TA.heroThreats, 6, id => id === last ? 1 : 0).keys()][0], last);
// A full team gets no fillers; banned (taken) heroes are never suggested.
const full6 = heroes.slice(0, 6);
assert.ok([...T.suggestions(full6, [], heroes, new Set(full6.map(h => h.id)), TA.heroThreats).values()].every(r => !r.some(w => Object.values(T.BRINGS).includes(w))));
const banned = new Set([...bTaken, ...fill.keys()]);
for (const id of T.suggestions(balanced, [], heroes, banned, TA.heroThreats).keys()) assert.ok(!banned.has(id), 'suggested a banned hero');
console.log('team builder model tests passed');
