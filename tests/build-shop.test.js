const assert = require('assert'), fs = require('fs'), path = require('path');
const { matches, popular, leaves, rung, BONUS } = require('../src/features/build-shop.js');
const root = path.join(__dirname, '..');

const table = { a: ['x'], b: ['y'], c: ['x', 'y'], d: [] };
assert.deepEqual(Object.keys(table).filter(id => matches(id, [], table)), ['a', 'b', 'c', 'd'], 'no ticks: everything');
assert.deepEqual(Object.keys(table).filter(id => matches(id, ['x'], table)), ['a', 'c']);
assert.deepEqual(Object.keys(table).filter(id => matches(id, ['x', 'y'], table)), ['a', 'b', 'c'], 'two ticks: any of them');
assert(!matches('not-there', ['x'], table));

assert.deepEqual([...popular([{ items: ['A', 'B', 'A'] }, { items: ['B', 'C'] }])], ['B'], 'in two builds; twice in one build counts once');
assert.deepEqual([...popular([{ items: ['A'] }])], ['A'], 'one build is all there is to go by');
assert.deepEqual([...popular([])], []);

// The filter data fits the items of the Companion, and every filter in the menus finds something.
global.window = {}; require('../src/features/shop-filters-data.js');
const { menus, items } = window.ShopFilters;
const page = fs.readFileSync(path.join(root, 'src/index.html'), 'utf8');
const shop = JSON.parse(page.match(/<script[^>]*id="data"[^>]*>([\s\S]*?)<\/script>/)[1]).items.filter(i => i.tier >= 1 && i.tier <= 4);
assert.deepEqual(Object.keys(items).sort(), shop.map(i => i.id).sort(), 'filters for exactly the shop items');
const filters = menus.flatMap(m => m.groups.flatMap(leaves));
assert.equal(new Set(filters).size, filters.length, 'every filter is in one menu');
for (const f of filters) assert(Object.values(items).some(list => list.includes(f)), f + ' finds no item');
for (const [id, list] of Object.entries(items)) for (const f of list) assert(filters.includes(f), id + ' has an unknown filter ' + f);
// What the game's shop showed on 2026-12-31: these cards say IMBUE.
for (const id of ['mystic-expansion', 'compress-cooldown', 'duration-extender', 'quicksilver-reload', 'ballistic-enchantment']) assert(items[id].includes('EShopFilterImbue'), id);
// The bonus ladder. Weapon numbers as in James's screenshot 171502; two of the other two as in heroes.vdata.
assert.deepEqual(BONUS.weapon.map((b, i) => [BONUS.souls[i], b]).slice(3, 6), [[3200, 18], [4800, 46], [6400, 54]]);
for (const tree of ['weapon', 'spirit', 'vitality']) { assert.equal(BONUS[tree].length, BONUS.souls.length); assert(BONUS[tree].every((b, i, all) => !i || b > all[i - 1]), tree + ' only goes up'); }
assert.deepEqual(rung('weapon', 0), { step: -1, now: 0, next: { step: 0, bonus: 9, need: 800, part: 0 } });
assert.deepEqual(rung('weapon', 4000), { step: 3, now: 18, next: { step: 4, bonus: 46, need: 800, part: .5 } });
assert.equal(rung('vitality', 4800).now, 38, 'exactly on a step counts');
assert.deepEqual(rung('spirit', 40000), { step: 10, now: 100, next: null });
console.log('Build shop filters, popular items and filter data pass.');
