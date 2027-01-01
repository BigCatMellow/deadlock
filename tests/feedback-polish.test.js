// Exercise real feedback handlers with a minimal DOM stub; browser tests cover actual UI.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/features/feedback-polish.js'),'utf8');
const a={id:'a',hero:'wraith',ratings:[5,5,5,5,5]},b={id:'b',hero:'wraith',ratings:[7,7,7,7,7]},c={id:'c',hero:'wraith',ratings:[8,8,8,8,8]};
const state={trials:[a,b,c],favorites:[],readChapters:[]},messages=[],events=new Map();
const window={dcToast:o=>messages.push(o),addEventListener(){},removeEventListener(){}};
const document={body:{append(){}},getElementById(){return null},querySelector(){return null},querySelectorAll(){return []},addEventListener(n,fn){events.set(n,fn)},removeEventListener(){},createElement(){return {dataset:{},setAttribute(){},append(){},remove(){}}}};
let writes=0,redraws=0;
const replaceState=new Function('window','document','MutationObserver','state','storage','H','heroes','average','persist','trialHistory',source+'\nreturn next=>{state=next};')(window,document,class{observe(){}},state,true,new Map([['wraith',{name:'Wraith'}]]),[],t=>t.ratings.reduce((x,y)=>x+y,0)/5,()=>writes++,()=>redraws++);
const feedback=window.CompanionFeedback;
assert(feedback.canUndo());
state.trials=[a,c];feedback.trialDeleted(b,1);
assert.equal(messages.at(-1).title,'Playtest deleted');messages.at(-1).action.run();assert.deepEqual(state.trials,[a,b,c]);
feedback.trialSaved(c);messages.at(-1).action.run();assert.deepEqual(state.trials,[a,b]);
feedback.trialDeleted(c,2);const stale=messages.at(-1).action.run;const imported={trials:[a],favorites:[],readChapters:[]};replaceState(imported);stale();assert.deepEqual(imported.trials,[a]);assert.equal(messages.at(-1).title,'Undo unavailable');
feedback.backupExported();assert.equal(messages.at(-1).variant,'telegram');
feedback.backupFailed('Bad file');assert.equal(messages.at(-1).kind,'err');
assert.equal(writes,2);assert.equal(redraws,2);
console.log('Feedback undo order, backup guard and notification kinds passed.');
