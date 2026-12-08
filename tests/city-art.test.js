const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {assets,routes,heroScenes,assetUrl,pick}=require('../src/features/city-art.js');
const html=fs.readFileSync(path.join(__dirname,'../src/index.html'),'utf8');
const data=JSON.parse(html.match(/<script[^>]*id="data"[^>]*>([\s\S]*?)<\/script>/)[1]);
assert.deepEqual(Object.keys(heroScenes).sort(),data.heroes.map(h=>h.id).sort());
for(const id of Object.keys(assets)){
  const url=new URL(assetUrl(id));
  assert.equal(url.protocol,'https:');
  assert.equal(url.hostname,'shared.akamai.steamstatic.com');
  assert.match(url.pathname,/^\/store_item_assets\/steam\/apps\/1422450\/[a-f0-9]{40}\/ss_[a-f0-9]{40}\.1920x1080\.jpg$/);
}
for(const route of ['home','heroes','items','draft','compare','tracker','weapons','learn'])assert.ok(assets[pick(route)]);
for(const h of data.heroes)assert.ok(assets[pick('profile',h.id)]);
assert.equal(pick('profile','unknown'),'street');
console.log('All '+data.heroes.length+' heroes and eight other routes have an approved-host environment assignment.');
