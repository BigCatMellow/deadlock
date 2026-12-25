// Model tests for the Builds tab's enemy-team answer (threat-answer.js).
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const T = require('../src/features/threat-answer.js');

const html = fs.readFileSync(path.join(__dirname, '../src/index.html'), 'utf8');
const data = JSON.parse(html.match(/<script[^>]*id="data"[^>]*>([\s\S]*?)<\/script>/)[1]);
const H = new Map(data.heroes.map(h => [h.id, h]));
const items = new Set(data.items.map(i => i.name));

// Every answer item exists in the shop data; threat ids are unique.
for (const t of T.THREATS) for (const n of t.items) assert.ok(items.has(n), 'unknown item ' + n);
assert.strictEqual(new Set(T.THREATS.map(t => t.id)).size, T.THREATS.length);

// The rules read the hero's own tags and build mix.
assert.deepStrictEqual(T.heroThreats(H.get('haze')), ['gun', 'dive']);
assert.ok(T.heroThreats(H.get('dynamo')).includes('heal') && T.heroThreats(H.get('dynamo')).includes('stun') && T.heroThreats(H.get('dynamo')).includes('spirit'));
// Main damage type only: Seven (35 weapon / 50 spirit) is Spirit; an even split (Wraith 40/40) counts as both.
assert.ok(T.heroThreats(H.get('seven')).includes('spirit') && !T.heroThreats(H.get('seven')).includes('gun'));
assert.ok(T.heroThreats(H.get('wraith')).includes('gun') && T.heroThreats(H.get('wraith')).includes('spirit'));
// Every hero counts toward at least one damage type.
for (const h of H.values()) assert.ok(T.heroThreats(h).some(t => t === 'gun' || t === 'spirit'), h.id);
assert.deepStrictEqual(T.heroThreats(undefined), []);

// Ranking: most enemies first, then the fixed order; owned answers move on; covered threats drop.
const look = id => H.get(id);
let rows = T.analyse(['seven', 'paige', 'dynamo'], look, new Set(), '');
assert.strictEqual(rows[0].id, 'spirit'); // seven, paige and dynamo all bring spirit
assert.strictEqual(rows[0].answer, 'Spirit Resilience');
assert.deepStrictEqual(rows[0].from, ['seven', 'paige', 'dynamo']);
rows = T.analyse(['seven', 'paige', 'dynamo'], look, new Set(['Spirit Resilience']), '');
assert.strictEqual(rows[0].answer, 'Spellbreaker');
rows = T.analyse(['seven', 'paige', 'dynamo'], look, new Set(['Spirit Resilience', 'Spellbreaker']), '');
assert.ok(!rows.some(r => r.id === 'spirit'), 'covered threat drops out');
// Pinning puts a threat first without changing the rest.
rows = T.analyse(['seven', 'paige', 'dynamo'], look, new Set(), 'heal');
assert.strictEqual(rows[0].id, 'heal');
assert.strictEqual(rows.length, T.analyse(['seven', 'paige', 'dynamo'], look, new Set(), '').length);
// A pin for a threat nobody brings is ignored.
assert.strictEqual(T.analyse(['haze'], look, new Set(), 'heal')[0].id, 'gun');
// Ties keep the fixed order (healing before gunfire).
rows = T.analyse(['lady-geist', 'drifter'], look, new Set(), '');
assert.strictEqual(rows[0].id, 'heal');

// Saved teams are cleaned: known heroes only, no repeats, at most six.
assert.deepStrictEqual(T.cleanTeam(['haze', 'haze', 'nobody', 5, 'seven'], id => H.has(id)), ['haze', 'seven']);
assert.strictEqual(T.cleanTeam([...H.keys()], id => H.has(id)).length, T.TEAM_SIZE);
assert.deepStrictEqual(T.cleanTeam('x', () => true), []);
console.log('threat answer model ok');

// All five threat labels have actual game-native SVGs, not remote URLs or active markup.
assert.deepStrictEqual(Object.keys(T.NATIVE_GLYPHS).sort(), T.THREATS.map(t=>t.id).sort());
for(const svg of Object.values(T.NATIVE_GLYPHS)) {
  assert.match(svg, /^<svg class="mb-native-glyph"/);
  assert.match(svg, /fill="currentColor"/);
  assert.doesNotMatch(svg, /<script|<foreignObject|\son\w+\s*=|(?:href|src)\s*=/i);
}
