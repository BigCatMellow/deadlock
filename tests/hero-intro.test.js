const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {TIMING,STEPS,EXIT,HEROES,norm,targetOf,currentHeroId,decide}=require('../src/features/hero-intro.js');
const html=fs.readFileSync(path.join(__dirname,'../src/index.html'),'utf8');
const data=JSON.parse(html.match(/<script[^>]*id="data"[^>]*>([\s\S]*?)<\/script>/)[1]);

// Timing: figure alone first, backdrop and name inside stage B, hard cap after the sequence.
assert.equal(TIMING.total,TIMING.enter+TIMING.reveal+TIMING.exit);
// The owner tried about 6 s and found it far too long (2026-12-28): the third tag hits at 2.5 s, the whole is just over 4 s.
assert.ok(TIMING.total>=1500&&TIMING.total<=4300,'total '+TIMING.total);
// Exit: pieces leave the way they came, in reverse order; only the figure bounces out last.
const order=['name','scene','backdrop'].map(n=>EXIT[n][0]);
assert.deepEqual([...order].sort((a,b)=>a-b),order,'reverse of arrival order');
for(const n of ['name','scene','backdrop'])assert.ok(EXIT[n][1]>EXIT[n][0],n);
// Arrival order is the mirror image: backdrop, then scene, then name.
assert.ok(STEPS.backdrop[0]<STEPS.scene[0]&&STEPS.scene[0]<STEPS.name[0]);
const [fw,fp,fe]=EXIT.figure;
assert.ok(fw>=EXIT.backdrop[0]&&fw<fp&&fp<fe,'figure winds up, then leaves, after the backdrop starts closing');
assert.match(EXIT.pull,/^-\d/,'wind-up moves left');
assert.equal(TIMING.exit,EXIT.figure[2]);
assert.ok(TIMING.cap>TIMING.total+300&&TIMING.cap<=TIMING.total+2000);
const holdEnd=TIMING.enter+TIMING.reveal;
for(const [k,[a,b=a]] of Object.entries(STEPS)){assert.ok(a>0&&b<=holdEnd&&a<=b,k)}
assert.ok(STEPS.backdrop[0]<TIMING.enter&&STEPS.backdrop[0]>0,'backdrop starts after the figure is moving');
assert.ok(STEPS.name[0]>=STEPS.backdrop[0]&&STEPS.name[1]<holdEnd-400,'name settles with time to read');

// Prototype heroes exist in the roster and use the dedicated intro cutouts, never card or profile art.
// Every hero with a recorded cutout gets an intro, and only those.
const introManifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../docs/wiki/art/hero-renders/intro-manifest.json'),'utf8'));
const withCutout=introManifest.assets.filter(a=>a.key.startsWith('intro:')).map(a=>a.key.slice(6)).sort();
assert.equal(withCutout.length,44);
assert.deepEqual(withCutout,data.heroes.map(h=>norm(h.name)).sort(),'every guide hero has a character layer');
assert.deepEqual(Object.keys(HEROES).sort(),withCutout);
const names=new Set(data.heroes.map(h=>norm(h.name)));
const intro=JSON.parse(fs.readFileSync(path.join(__dirname,'../docs/wiki/art/hero-renders/intro-manifest.json'),'utf8'));
for(const [n,c] of Object.entries(HEROES)){
  assert.ok(names.has(n),n);assert.ok(c.h>0.5&&c.h<=1.1,n);assert.ok(c.w>=0.5&&c.w<=0.62,n);
  assert.match(c.mark,/\.svg$/,'name logos are SVG');
  const a=intro.assets.find(x=>x.key==='intro:'+n);assert.ok(a,n);
  assert.equal(path.posix.normalize('src/'+c.src),a.path);assert.ok(fs.existsSync(path.join(__dirname,'..',a.path)),a.path);
  assert.doesNotMatch(c.src,/heroes\/|card|profile/);
  for(const [layer,file] of [['intro-scene',c.scene],['intro-name',c.mark]]){
    const l=intro.assets.find(x=>x.key===layer+':'+n);assert.ok(l,layer+':'+n);
    assert.equal(path.posix.normalize('src/'+file),l.path);assert.ok(fs.existsSync(path.join(__dirname,'..',l.path)),l.path);
  }
}

// Navigation targets: hero pages and their subpages, nothing else.
assert.equal(targetOf('hero/wraith'),'wraith');
assert.equal(targetOf('hero/mo-krill/builds'),'mo-krill');
for(const x of ['heroes','items','learn/section-3','hero/','',null,'hero/<x>'])assert.equal(targetOf(x),null,String(x));
assert.equal(currentHeroId('#hero/haze/abilities'),'haze');
assert.equal(currentHeroId('#heroes'),null);
assert.equal(currentHeroId(''),null);

// Decision matrix.
const base={target:'haze',current:'wraith',known:true,enabled:true,reducedMotion:false,artOn:true,hidden:false,configured:true,artReady:true};
assert.equal(decide(base),'play');
assert.equal(decide({...base,current:null}),'play');
const skips={target:[null,'no-target'],current:['haze','same-hero'],known:[false,'unknown-hero'],enabled:[false,'setting-off'],
  reducedMotion:[true,'reduced-motion'],artOn:[false,'artwork-off'],hidden:[true,'page-hidden'],configured:[false,'no-intro-art'],artReady:[false,'art-not-ready']};
for(const [k,[v,reason]] of Object.entries(skips))assert.equal(decide({...base,[k]:v}),reason,k);

// Source hygiene: no network mechanism, no external URL, reuses the existing loader.
const js=fs.readFileSync(path.join(__dirname,'../src/features/hero-intro.js'),'utf8');
assert.doesNotMatch(js,/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(/);
assert.doesNotMatch(js,/https?:\/\//);
assert.match(js,/artCandidates/);
assert.match(js,/'intro:' \+ n/);
assert.doesNotMatch(js,/requestAnimationFrame|setInterval/);
console.log('Hero intro: timing, prototype roster, navigation parsing and 11 decision cases passed.');
