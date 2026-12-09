const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {TIMING,HEROES,norm,targetOf,currentHeroId,decide}=require('../src/features/hero-intro.js');
const html=fs.readFileSync(path.join(__dirname,'../src/index.html'),'utf8');
const data=JSON.parse(html.match(/<script[^>]*id="data"[^>]*>([\s\S]*?)<\/script>/)[1]);

// Timing: about 1.05 s, always below 1.5 s, hard cap included.
assert.equal(TIMING.total,1050);
assert.ok(TIMING.cap<1500&&TIMING.cap>=TIMING.total);

// Prototype heroes exist in the roster and use the dedicated intro cutouts, never card or profile art.
assert.deepEqual(Object.keys(HEROES).sort(),['haze','mokrill','warden']);
const names=new Set(data.heroes.map(h=>norm(h.name)));
const intro=JSON.parse(fs.readFileSync(path.join(__dirname,'../docs/wiki/art/hero-renders/intro-manifest.json'),'utf8'));
for(const [n,c] of Object.entries(HEROES)){
  assert.ok(names.has(n),n);assert.ok(c.h>0.5&&c.h<=1,n);
  const a=intro.assets.find(x=>x.key==='intro:'+n);assert.ok(a,n);
  assert.equal(path.posix.normalize('src/'+c.src),a.path);assert.ok(fs.existsSync(path.join(__dirname,'..',a.path)),a.path);
  assert.doesNotMatch(c.src,/heroes\/|card|profile/);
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
