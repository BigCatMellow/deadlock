// Node model tests against the actual companion data.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {buildModel,rankStage,toggleOwned,ring} = require('../src/features/match-build.js');
const html = fs.readFileSync(path.join(__dirname,'../src/index.html'),'utf8');
const data = JSON.parse(html.match(/<script[^>]*id="data"[^>]*>([\s\S]*?)<\/script>/)[1]);
const items = new Map(data.items.map(i=>[i.name,i]));
const lookup = n=>items.get(n);
for(const h of data.heroes){
  const empty=buildModel(h.stages,[],lookup);
  assert.ok(empty.names.every(n=>items.has(n)),h.id+' has an unlisted item');
  assert.equal(empty.complete.length,0);
  assert.equal(empty.missing.length,empty.names.length);
  const full=buildModel(h.stages,empty.names,lookup);
  assert.equal(full.complete.length,empty.names.length);
  assert.equal(full.missing.length,0);
  assert.equal(full.next.length,0);
  assert.equal(full.counts.reduce((a,b)=>a+b,0),full.complete.length);
  if(empty.next.length){
    const picked=empty.next[0],marked=toggleOwned([],picked),partial=buildModel(h.stages,marked,lookup);
    assert.equal(partial.complete.length,1);
    assert.ok(!partial.next.includes(picked));
    assert.deepEqual(toggleOwned(marked,picked),[]);
  }
}
const names=data.items.slice(0,4).map(i=>i.name);
const [a,b,c,d]=names;
const scores=new Map([[a,1],[b,5],[c,5],[d,10]]);
const score=item=>scores.get(item.name)||0;
assert.deepEqual(rankStage([a,b,c,b,'unknown'],lookup,score),[
  {name:b,priority:true},{name:c,priority:true},{name:a,priority:false},{name:'unknown',priority:false}
]);
const ranked=buildModel([{label:'first',items:[a,b]},{label:'later',items:[d]}],[],lookup,score);
assert.deepEqual(ranked.next,[b,a]); // later-stage score cannot override progression
assert.deepEqual(buildModel([{label:'first',items:[a,b]},{label:'later',items:[d]}],[b],lookup,score).next,[a]);
const model=buildModel([{label:'first',items:[a,b,a]},{label:'later',items:[c,b]}],[a,d,'unknown'],lookup);
assert.deepEqual(model.names,[a,b,c]);
assert.deepEqual(model.complete,[a]);
assert.deepEqual(model.missing,[b,c]);
assert.deepEqual(model.extra,[d]);
assert.deepEqual(model.next,[b]);
assert.equal(ring([0,0,0],0),'var(--line)');
assert.ok(ring([2,1,1],4).includes('50%'));
console.log('Match build tracker: all '+data.heroes.length+' hero shortlists and duplicate/extra/reset cases pass.');
