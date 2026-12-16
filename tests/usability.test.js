const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {cleanExtras,backupEnvelope,backupCore,shopGroups,shopMatches,shopPurposeOptions,shopAvailable}=require('../src/features/usability.js');
const html=fs.readFileSync(path.join(__dirname,'../src/index.html'),'utf8'),data=JSON.parse(html.match(/<script[^>]*id="data"[^>]*>([\s\S]*?)<\/script>/)[1]);
const heroes=new Set(data.heroes.map(h=>h.id)),items=new Set(data.items.map(i=>i.name)),hasHero=h=>heroes.has(h),hasItem=i=>items.has(i);
const valid=v=>{assert.equal(v.version,2);return v},core={version:2,favorites:['wraith'],recent:[],trials:[],theme:'dark'};
const first=data.items[0].name,extra={matchBuild:{wraith:[first,first,'removed item'],unknown:[first]},artwork:false,learning:'compact'};
const clean=cleanExtras(extra,hasHero,hasItem);assert.deepEqual(clean,{matchBuild:{wraith:[first]},artwork:false,learning:'compact'});
assert.deepEqual(backupCore(core,valid,hasHero,hasItem),core);
assert.deepEqual(backupCore(backupEnvelope(core,clean),valid,hasHero,hasItem),core);
assert.throws(()=>backupCore({version:99},valid,hasHero,hasItem));
assert.throws(()=>cleanExtras({...extra,learning:'invalid'},hasHero,hasItem));
assert.throws(()=>cleanExtras({...extra,matchBuild:{wraith:'bad'}},hasHero,hasItem));
assert.throws(()=>cleanExtras({...extra,artwork:'false'},hasHero,hasItem));
// Build Planner extras: optional; unknown heroes and items dropped; bad shapes rejected.
const planner={wraith:{draft:[first,first,'removed item'],builds:[{name:'  Gun  ',items:[first,'removed item']},{name:'',items:[]}]},unknown:{draft:[first]}};
assert.deepEqual(cleanExtras({...extra,buildPlanner:planner},hasHero,hasItem).buildPlanner,
  {wraith:{draft:[first],builds:[{name:'Gun',items:[first]},{name:'Saved build',items:[]}]}});
assert.equal(cleanExtras(extra,hasHero,hasItem).buildPlanner,undefined);
assert.throws(()=>cleanExtras({...extra,buildPlanner:[]},hasHero,hasItem));
assert.throws(()=>cleanExtras({...extra,buildPlanner:{wraith:{draft:'bad'}}},hasHero,hasItem));
assert.throws(()=>cleanExtras({...extra,buildPlanner:{wraith:{builds:[{items:[]}]}}},hasHero,hasItem));
const grouped=shopGroups(data.items).flatMap(g=>g.columns.flatMap(c=>c.items));
assert.equal(grouped.length,data.items.length);assert.equal(new Set(grouped.map(i=>i.name)).size,data.items.length);
assert.match(html,/location\.replace\('#heroes'\);page='heroes';\}\$\$\('\.page'\)\.forEach/);
console.log('Backup format, legacy compatibility, malformed input, route hook and all '+grouped.length+' shop items pass.');

const uxSource=fs.readFileSync(path.join(__dirname,'../src/features/usability.js'),'utf8');
const standalone=fs.readFileSync(path.join(__dirname,'../dist/Deadlock_Companion.html'),'utf8');
assert.ok(standalone.includes(uxSource.replace(/<\/script/g,'<\\/script')),'standalone has the current roster UI');
const roster=uxSource.slice(uxSource.indexOf('  const FILTER_IDS='),uxSource.indexOf('  // Shop board'));
assert.match(roster,/modal\('filters','Filter heroes'/);
assert.match(roster,/filterGroups\(body,rosterFilterIds\(\),redraw\)/);
assert.match(roster,/byId\('filterToggle'\)\.onclick=\(\)=>openFilters/);
assert.doesNotMatch(roster,/ux-weapon-panel|ux-modebar|ux-active|heroFilters\.(before|after)/,'no inline roster filter controls');
assert.match(roster,/byId\('heroActive'\)\.classList\.add\('ux-hidden'\)/);
console.log('Roster filters are modal-only in source and standalone.');
assert.doesNotMatch(roster,/const styleFilter=|const allowed=/,'No playstyle allowlist may discard database tags');
assert.ok(data.heroes.some(h=>h.tags.includes('Healing')&&!h.tags.includes('Support')),'Healing includes non-support heroes');

for(const [purpose] of shopPurposeOptions){
  const results=data.items.filter(i=>shopMatches(i,{purpose}));
  assert.ok(results.length,'purpose has real matches: '+purpose);
  assert.ok(purpose===''||results.length<data.items.length);
}
for(const color of ['','Orange','Green','Purple'])for(const tier of ['','1','2','3','4','5'])for(const [purpose] of shopPurposeOptions){
  assert.equal(shopAvailable(data.items,{color,tier,purpose}),data.items.filter(i=>shopMatches(i,{color,tier,purpose})).length>0);
}
assert.equal(shopAvailable(data.items,{color:'Purple',purpose:'weapon'}),false);
assert.equal(shopAvailable(data.items,{color:'Purple',purpose:'fire'}),false);
assert.equal(shopAvailable(data.items,{color:'Purple',purpose:'ammo'}),true,'cross-category reload item stays available');
assert.equal(shopAvailable(data.items,{color:'Purple',purpose:'spirit'}),true);
const named=name=>data.items.find(i=>i.name===name);
assert.ok(shopMatches(named('Rapid Rounds'),{purpose:'fire',color:'Orange',tier:'1'}));
assert.ok(!shopMatches(named('Rapid Rounds'),{purpose:'fire',color:'Green'}));
assert.ok(shopMatches(named('Armor Piercer'),{purpose:'shred'}));
assert.ok(!shopMatches(named('Armor Piercer'),{purpose:'defense'}));
assert.ok(shopMatches(named('Extra Health'),{purpose:'survival'}));
assert.ok(!shopMatches({tags:'fire rate reduction'},{purpose:'fire'}));
assert.ok(!shopMatches({tags:'spirit power reduction'},{purpose:'spirit'}));
assert.ok(!shopMatches({tags:'health cost'},{purpose:'survival'}));
assert.match(uxSource,/shopGroups\(visible\)/,'only matching item tiles are rendered');
const {createHoverDelay,HOVER_DELAY}=require('../src/features/item-tooltips.js');
const tipSource=fs.readFileSync(path.join(__dirname,'../src/features/item-tooltips.js'),'utf8');
assert.ok(standalone.includes(tipSource.replace(/<\/script/g,'<\\/script')));
let now=0,seq=0;const jobs=new Map(),shown=[];
const schedule=(fn,delay)=>{const id=++seq;jobs.set(id,{fn,due:now+delay});return id};
const cancel=id=>jobs.delete(id);
const tick=ms=>{now+=ms;for(const [id,job] of [...jobs])if(job.due<=now){jobs.delete(id);job.fn()}};
const hover=createHoverDelay(b=>shown.push(b),HOVER_DELAY,schedule,cancel);
assert.equal(HOVER_DELAY,500);
hover.start('a');tick(300);hover.start('a');tick(199);assert.deepEqual(shown,[]);tick(1);assert.deepEqual(shown,['a']);
hover.start('b');tick(300);hover.start('c');tick(200);assert.deepEqual(shown,['a']);tick(300);assert.deepEqual(shown,['a','c']);
hover.start('d');hover.cancel();tick(1000);assert.deepEqual(shown,['a','c']);assert.equal(hover.target,null);
assert.match(tipSource,/if\(b&&b===hover.target&&!b.contains\(e.relatedTarget\)\)hover.cancel\(\)/);
assert.match(tipSource,/addEventListener\('pointermove',armHover\)/);
assert.match(tipSource,/hover\.start\(b\)/);
console.log('Item build-purpose combinations and 500 ms cancellable tooltip delay pass.');

const {abilityItems,abilityPairings}=require('../src/features/prototype-ui.js');
const itemLookup=new Map(data.items.map(i=>[i.name,i]));
let abilityCount=0,pairCount=0;
assert.deepEqual(Object.keys(abilityPairings).sort(),data.heroes.map(h=>h.id).sort());
for(const h of data.heroes){
  assert.deepEqual(Object.keys(abilityPairings[h.id]).sort(),h.abilities.map(a=>a.name).sort());
  for(const a of h.abilities){
    const picks=abilityItems(h.id,a.name,n=>itemLookup.get(n));
    assert.ok(picks.length>=1&&picks.length<=2,h.id+' '+a.name);
    assert.equal(picks.length,abilityPairings[h.id][a.name].length);
    assert.equal(new Set(picks.map(p=>p.item.name)).size,picks.length);
    for(const p of picks){assert.ok(p.reason.trim().length>=20&&!p.item.limited);pairCount++}
    abilityCount++;
  }
}
assert.deepEqual(abilityItems('unknown','unknown',()=>null),[]);
assert.deepEqual(abilityItems('wraith','Full Auto',()=>null),[]);
assert.deepEqual(abilityItems('wraith','Full Auto',n=>itemLookup.get(n)).map(p=>p.item.name),['Titanic Magazine','Intensifying Magazine']);
assert.ok(standalone.includes(fs.readFileSync(path.join(__dirname,'../src/features/prototype-ui.js'),'utf8').replace(/<\/script/g,'<\\/script')));
console.log(abilityCount+' abilities and '+pairCount+' curated item pairings pass coverage, item validity and standalone checks.');

// Global search: best match and one-edit suggestions.
const {searchBestMatch,searchSuggestions,oneEdit}=require('../src/features/usability.js');
const searchNamed=[...data.heroes.map(h=>({name:h.name,kind:'hero'})),...data.items.map(i=>({name:i.name,kind:'item'})),...data.heroes.flatMap(h=>h.abilities.map(a=>({name:a.name,kind:'ability'})))];
assert.equal(searchBestMatch('Healbane',searchNamed).kind,'item','an exact item name is the best match even though heroes list it in builds');
assert.equal(searchBestMatch('  extra stamina ',searchNamed).name,'Extra Stamina');
assert.equal(searchBestMatch('Time Wall',searchNamed).kind,'ability');
assert.equal(searchBestMatch('',searchNamed),null);
assert.equal(searchBestMatch('x',searchNamed),null,'a single character never forces a best match');
assert.equal(searchBestMatch('Spirit',searchNamed,[{name:'Spirit'}]),null,'an exact glossary term or guide title is not overridden by a name prefix');
assert.equal(searchBestMatch('Spirit',searchNamed,[{name:'Spirit power'}])?.name.startsWith('Spirit'),true);
assert.ok(searchSuggestions('healbaine',searchNamed).some(r=>r.name==='Healbane'));
assert.ok(searchSuggestions('warpstone',searchNamed).some(r=>r.name==='Warp Stone'),'a missing space is one edit');
assert.deepEqual(searchSuggestions('wrai',searchNamed),[],'short queries get no suggestions');
assert.deepEqual(searchSuggestions('qwzxv',searchNamed),[]);
assert.ok(oneEdit('paradx','paradox')&&oneEdit('wriath','wraith')&&!oneEdit('abc','xyz'));
console.log('Global search best match and suggestions pass.');
