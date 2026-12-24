// "Playing against" advice: your hero is never an enemy, and healers are recognised.
const assert = require('assert');
const V = require('../src/features/versus.js');
const T = require('../src/features/threat-answer.js');
const all = () => true;
assert.strictEqual(V.myHero(['lash', 'wraith'], ['lash'], all), 'wraith');
assert.strictEqual(V.myHero(['lash'], ['lash'], all), null);
assert.strictEqual(V.myHero(undefined, [], all), null);
assert.ok(T.heroThreats({ tags: [], ratio: [30, 55, 15], versus: { items: [['healbane', 'x']] } }).includes('heal'));
assert.ok(!T.heroThreats({ tags: [], ratio: [30, 55, 15] }).includes('heal'));
console.log('versus model ok');
