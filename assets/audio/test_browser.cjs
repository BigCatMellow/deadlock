/* DOM-level regression checks. Real browser media/layout checks remain separate. */
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const html = fs.readFileSync(__dirname + '/sound-browser.html', 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const storage = new Map();
function boot() {
  const elements = new Map();
  const element = () => ({value:'',children:[],options:[],textContent:'',disabled:false,
    append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x;this.options=x},
    add(x){this.options.push(x)},setAttribute(){},addEventListener(){},pause(){},
    play(){throw Error('Unexpected automatic audio playback')},click(){}});
  const context = vm.createContext({console,URL,Blob,setTimeout,
    Option:function(text,value){return {text,value}},
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    document:{getElementById(id){if(!elements.has(id))elements.set(id,element());return elements.get(id)},createElement:element}});
  vm.runInContext(script,context);
  return {run:s=>vm.runInContext(s,context),elements};
}
let b = boot();
assert.match(b.elements.get('count').textContent,/757 matches/);
assert.equal(b.elements.get('results').children.length,40);
assert.equal(b.run('rows.filter(r=>r.category==="selection").length'),437);
b.run("$('q').value='UI.MainMenu.Hover';render()");
assert.match(b.elements.get('count').textContent,/8 matches/);
b.run("catalog({clips:[{path:'custom',url:'https://example.test/custom.mp3',events:{invalid:true}}]})");
assert.equal(b.run("rows.find(r=>r.path==='custom').events.length"),0);
b.run("selected.add('https://example.test/custom.mp3');persist()");
b = boot();
assert.equal(b.run("rows.find(r=>r.path==='custom').url"),'https://example.test/custom.mp3');
assert.equal(b.run("rows.filter(r=>selected.has(r.url)).length"),1);
b.run("$('only').value='yes';render()");
assert.match(b.elements.get('count').textContent,/1 matches/);
const fixture = JSON.parse(fs.readFileSync(__dirname+'/fixtures/api-sample.json','utf8'));
b.run(`catalog(${JSON.stringify(fixture)})`);
assert.equal(b.run(`flatten(${JSON.stringify(fixture)}).length`),3);
assert.equal(b.run(`flatten([${JSON.stringify(fixture)}]).length`),3);
assert.equal(b.run(`merge([{path:'a',url:'javascript:alert(1)'},{path:'b',url:'https://example.test/x.mp3'},{path:'c',url:'https://example.test/x.mp3'}]).length`),1);
const catalog = JSON.parse(fs.readFileSync(__dirname+'/playable-catalog.json','utf8'));
assert.equal(b.run('seed.length'),catalog.clips.length);
console.log('Browser logic PASS: real tree, array import, event search, malformed metadata, persistence, deduplication, no autoplay');
