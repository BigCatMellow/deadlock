const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {ledger, mix, withComponents, encode, decode} = require('../src/features/build-planner.js');
const html = fs.readFileSync(path.join(__dirname, '..', 'src', 'index.html'), 'utf8');
const catalog = JSON.parse(html.match(/<script[^>]*id="data"[^>]*>([\s\S]*?)<\/script>/)[1]);
const byKey = new Map();
for (const item of catalog.items) { byKey.set(item.name, item); byKey.set(item.id, item); }
const resolve = ref => byKey.get(ref);

// Upgrade after its component: the component's price is credited and it stops taking a slot.
let book = ledger(['Extra Charge', 'Rapid Rounds', 'Rapid Recharge'], resolve);
assert.deepEqual(book.rows.map(row => row.paid), [800, 800, 2400]);
assert.equal(book.total, 4000);
assert.deepEqual(book.held, ['Rapid Rounds', 'Rapid Recharge']);
assert.equal(book.rows[0].into, 'Rapid Recharge');
assert.deepEqual(book.rows[2].uses, ['Extra Charge']);
assert.deepEqual(book.rows.map(row => row.total), [800, 1600, 4000]);

// Upgrade first: full price, and the later component is flagged as already covered.
book = ledger(['Rapid Recharge', 'Extra Charge'], resolve);
assert.deepEqual(book.rows.map(row => row.paid), [3200, 800]);
assert.equal(book.rows[1].covered, 'Rapid Recharge');

// Two-step chains credit only the directly held component.
book = ledger(['Extra Spirit', 'Improved Spirit', 'Boundless Spirit'], resolve);
assert.deepEqual(book.rows.map(row => row.paid), [800, 800, 4800]);
assert.equal(book.total, 6400);
assert.deepEqual(book.held, ['Boundless Spirit']);

// Duplicates and unknown names are ignored.
assert.equal(ledger(['Extra Spirit', 'Extra Spirit', 'nope'], resolve).rows.length, 1);

// Every hero's guide build produces a finite ledger.
for (const hero of catalog.heroes) {
  const value = ledger(hero.stages.flatMap(stage => stage.items), resolve);
  assert.ok(Number.isFinite(value.total) && value.total > 0, hero.id);
}

const share = mix(['Rapid Rounds', 'Extra Spirit', 'Extra Health', 'Improved Spirit'], resolve);
assert.deepEqual(share.souls, [800, 800, 2400]);
assert.deepEqual(share.share, [20, 20, 60]);
assert.deepEqual(mix([], resolve).share, [0, 0, 0]);

assert.deepEqual(withComponents('Boundless Spirit', [], resolve), ['Extra Spirit', 'Improved Spirit', 'Boundless Spirit']);
assert.deepEqual(withComponents('Boundless Spirit', ['Extra Spirit'], resolve), ['Improved Spirit', 'Boundless Spirit']);

const code = encode('wraith', ['Rapid Rounds', 'Extra Charge', 'bad'], resolve);
assert.equal(code, 'dlb1:wraith:rapid-rounds,extra-charge');
assert.deepEqual(decode(code, resolve), {hero: 'wraith', items: ['Rapid Rounds', 'Extra Charge'], unknown: []});
assert.deepEqual(decode('Rapid Rounds\nextra-spirit, Mystery', resolve),
  {hero: '', items: ['Rapid Rounds', 'Extra Spirit'], unknown: ['Mystery']});
console.log('Build planner ledger, mix, component paths and build codes pass.');
