/* Run with node tests/presentation.test.js. Browser policies still need device testing. */
const fs = require('fs');
const code = name => fs.readFileSync(__dirname+'/../src/features/'+name+'.js','utf8');
const check = (value, label) => { if (!value) throw Error(label); };
const events = {};
const listen = (type, fn) => (events[type] ||= []).push(fn);
const emit = (phase, still=false) => events['companion-splash'].forEach(fn=>fn({detail:{phase,still}}));
const clips = [], timers = new Map();
let uid = 0;
class Track {
  constructor(src) { this.src = src; this.paused = true; clips.push(this); }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
}
const win = {addEventListener:listen, CompanionSoundData:{title:'title.mp3',ambience:'home.mp3',navigation:'nav.mp3'}};
const doc = {addEventListener:listen, hidden:false, createElement:()=>({setAttribute(){}})};
const store = {getItem:()=>null,setItem:()=>{}};
const later = (fn,ms) => { timers.set(++uid,{fn,ms}); return uid; };
const clear = id=>timers.delete(id);
Function('window','document','localStorage','location','Audio','setTimeout','clearTimeout','setInterval','clearInterval',
  code('game-sounds'))(win,doc,store,{hash:'#home'},Track,later,clear,later,clear);
const settings = {};
win.CompanionSounds.settingsRow((key,node)=>settings[key]=node,(_,click)=>({click,setAttribute(){}}));
emit('begin');
check(clips.length===1 && !clips[0].paused && clips[0].src==='title.mp3','title starts');
check([...timers.values()].some(t=>t.ms===4550),'normal fade timing');
emit('leaving');
check(clips[0].paused && !timers.size,'skip cancels title and timer');
emit('end');
settings['Startup music'].click();
emit('begin');
check(clips.length===1,'music off');
emit('end');
settings['Startup music'].click();
settings['Home ambience'].click();
check(!clips[1].loop && !clips[1].paused,'opt-in ambience');
const mix = [...timers.values()].find(t=>t.ms===50).fn;
clips[1].duration = 120;
clips[1].currentTime = 118;
mix();
check(!clips[2].paused && Math.abs(clips[1].volume-clips[2].volume)<.0001,'midpoint blends evenly');
clips[1].currentTime = 120;
mix();
check(clips[1].paused && !clips[2].paused && clips[2].volume===.085,'handover without a gap');
emit('begin',true);
check(clips[1].paused && clips[2].paused && [...timers.values()].some(t=>t.ms===1900),'reduced motion fade and no overlap');
win.CompanionSounds.set(false);
emit('end');
emit('begin');
check(clips.every(c=>c.paused) && clips.length===4,'master mute');
const splash = {exports:{}};
Function('module',code('startup-splash'))(splash);
check(splash.exports.TIMING.total===5000 && !splash.exports.SHOW_HERO,'five-second centered title by default');
check(splash.exports.pickHero(['ivy'],['ivy','seven'])==='ivy','favorite priority');
const css = fs.readFileSync(__dirname+'/../src/features/presentation.css','utf8').trim();
const props = {};
doc.documentElement = {style:{setProperty:(key,value)=>{props[key]=value;}}};
doc.getElementById=()=>null;
win.CompanionPresentation={'face-ivy':'portrait','happy-ivy':'expression','bg-ivy':'background'};
Function('window','document',code('presentation'))(win,doc);
check(props["--dc-media-face-ivy"] === 'url("portrait")' && css.includes('data-selected="ivy"') && css.includes('data-compare-side="ivy"') &&
  css.split('\n').filter(line=>line.includes('--dc-media-')).every(line=>line.startsWith('html:not(.art-disabled)')), 'draft, compare and art controls');
console.log('Presentation model checks passed');

