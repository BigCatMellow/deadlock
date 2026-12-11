// Unit checks for item connections: upgrade data integrity and relation shapes.
const assert = require('assert');
const {createRelations} = require('../src/features/item-connections.js');
const {COMPONENTS, UPGRADES, relations} = createRelations(require('../src/data/items.json'));
const item = (name, color, tier, tags) => [name, { name, color, tier, tags }];
const all = new Map([
  item('Extended Magazine', 'Orange', 1, 'ammo magazine'),
  item('Titanic Magazine', 'Orange', 2, 'ammo magazine'),
  item('Escalating Resilience', 'Orange', 3, 'bullet resistance survival'),
  item('Rapid Rounds', 'Orange', 1, 'fire rate'),
  item('Rusted Barrel', 'Purple', 1, 'fire rate reduction spirit'),
  item('Active Reload', 'Orange', 2, 'reload fire rate'),
]);
// Data: 61 upgraded items, every component listed as an upgrade of it in reverse.
assert.strictEqual(Object.keys(COMPONENTS).length, 61);
for (const [up, parts] of Object.entries(COMPONENTS)) for (const part of parts) assert(UPGRADES[part].includes(up), part + ' -> ' + up);
assert.deepStrictEqual(COMPONENTS['Leech'], ['Bullet Lifesteal', 'Spirit Lifesteal']);
const em = relations('Extended Magazine', all);
assert.deepStrictEqual(em.into.sort(), ['Escalating Resilience', 'Titanic Magazine']);
assert.deepStrictEqual(em.from, []);
assert(em.works.includes('Rapid Rounds') && em.works.includes('Active Reload'));
assert(!em.works.includes('Rusted Barrel'), 'enemy fire rate reduction is not a pairing');
const tm = relations('Titanic Magazine', all);
assert.deepStrictEqual(tm.from, ['Extended Magazine']);
// No item appears in two groups, and never itself.
for (const name of all.keys()) {
  const r = relations(name, all), seen = [...r.from, ...r.into, ...r.similar, ...r.works];
  assert.strictEqual(new Set(seen).size, seen.length, name);
  assert(!seen.includes(name));
}
assert.strictEqual(relations('Missing', all), null);
console.log('item-connections: ok');
