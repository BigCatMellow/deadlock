const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {activeQueue, convertMarks, itemBonuses} = require('../src/features/match-build.js');
const source = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const catalog = JSON.parse(source('src/index.html').match(/<script[^>]*id="data"[^>]*>([\s\S]*?)<\/script>/)[1]);
const items = new Map(catalog.items.map(item => [item.name,item]));
const lookup = name => items.get(name);
const context = {window:{}};
vm.runInNewContext(source('src/features/quick-buy-data.js'),context);
const snapshot = context.window.CompanionQuickBuyData;
for (const hero of catalog.heroes) {
  const expected = [...new Set(hero.stages.flatMap(stage => stage.items))];
  assert.ok(expected.every(lookup));
  assert.deepEqual(activeQueue(hero.stages,undefined,[],lookup),expected);
  assert.deepEqual(activeQueue(hero.stages,undefined,expected,lookup),[]);
  assert.deepEqual(activeQueue(hero.stages,[],[],lookup),[]);
}
assert.deepEqual(activeQueue([],['Extra Spirit','Rapid Rounds','Extra Spirit','bad'],['Rapid Rounds'],lookup),['Extra Spirit']);
const resolve = ref => catalog.items.find(item => item.id===ref || item.name===ref);
assert.deepEqual(convertMarks({wraith:['Rapid Rounds','rapid-rounds','extra-spirit','invalid']},catalog.heroes,resolve,'id'),
  {wraith:['rapid-rounds','extra-spirit']});
const {rows,uncovered} = itemBonuses(['rapid-rounds','extended-magazine','high-velocity-rounds','rapid-rounds','invalid'],snapshot);
assert.equal(rows.get('FireRate').reduce((a,b)=>a+b),9);
assert.equal(rows.get('BaseWeaponDamageIncrease').reduce((a,b)=>a+b),16);
assert.equal(rows.get('ClipSizeIncrease').reduce((a,b)=>a+b),30);
assert.equal(rows.get('BulletSpeedIncrease').reduce((a,b)=>a+b),45);
assert.equal(uncovered,1);
const patched = itemBonuses(['rapid-rounds'],snapshot,() => ({stats:[['+10%','Fire rate']]}));
assert.equal(patched.rows.get('FireRate')[0],10);
assert.ok(Object.keys(snapshot.items).every(id => catalog.items.some(item=>item.id===id)));
assert.equal(snapshot.definitions.TechResist[3],false);
console.log('Quick Buy order, ownership migration, and passive stat totals pass.');
