/* Match build tracker. Additive UI; existing build lists remain the source of truth. */
(() => {
  'use strict';
  const STORAGE='deadlock-match-build-v1';
  const COLORS=['Orange','Green','Purple'], LABELS=['Weapon','Vitality','Spirit'];
  const PAINT=['#efa64a','#82d5a0','#b495ed'];
  const unique=values=>[...new Set(values)];
  function buildModel(stages,marked,lookup){
    const names=unique(stages.flatMap(s=>s.items));
    const owned=new Set(marked.filter(n=>lookup(n)));
    const complete=names.filter(n=>owned.has(n));
    const missing=names.filter(n=>!owned.has(n));
    const counts=COLORS.map(c=>[...owned].filter(n=>lookup(n)?.color===c).length);
    const first=stages.find(s=>s.items.some(n=>!owned.has(n)&&lookup(n)));
    return {names,complete,missing,counts,extra:[...owned].filter(n=>!names.includes(n)),next:first?unique(first.items).filter(n=>!owned.has(n)&&lookup(n)).slice(0,3):[],nextLabel:first?.label||''};
  }
  function toggleOwned(marked,name){
    return marked.includes(name)?marked.filter(n=>n!==name):[...marked,name];
  }
  function ring(values,total){
    if(!total)return 'var(--line)';
    let offset=0;
    const parts=values.map((n,i)=>{let from=offset;offset+=n/total*100;return PAINT[i]+' '+from+'% '+offset+'%'});
    if(offset<99.999)parts.push('var(--line) '+offset+'% 100%');
    return 'conic-gradient('+parts.join(',')+')';
  }
  // Pure helpers are exposed only to the repository's test harness.
  if(typeof module==='object'&&module.exports){module.exports={buildModel,toggleOwned,ring};return}
  let saved={};
  try{
    const raw=JSON.parse(localStorage.getItem(STORAGE)||'{}');
    if(raw&&typeof raw==='object'&&!Array.isArray(raw))for(const h of heroes){
      if(Array.isArray(raw[h.id]))saved[h.id]=unique(raw[h.id].filter(n=>typeof n==='string'&&I.has(n)));
    }
  }catch{}
  let missingOnly=false, liveRoot=null, livePanel=null, liveKey='';
  function persistMatch(){try{localStorage.setItem(STORAGE,JSON.stringify(saved))}catch{}}
  window.companionMatchData={
    get:()=>JSON.parse(JSON.stringify(saved)),
    set:value=>{const next={};for(const h of heroes)if(Array.isArray(value?.[h.id]))next[h.id]=unique(value[h.id].filter(n=>typeof n==='string'&&I.has(n)));saved=next;persistMatch();if(liveRoot?.isConnected)render(liveRoot)}
  };
  function make(tag,cls,text){
    const node=document.createElement(tag);node.className=cls||'';node.dataset.fx='match-build';
    if(text!==undefined)node.textContent=text;return node;
  }
  const css=make('style');
  css.textContent=[
    '[data-match-original]{display:none!important}',
    '.mb-root{display:grid;gap:12px;margin:12px 0 16px}',
    '.mb-summary{display:grid;grid-template-columns:142px minmax(0,1fr);gap:16px;align-items:center;background:var(--surface2);border:1px solid var(--line);border-radius:12px;padding:12px}',
    '.mb-rings{width:136px;height:136px;border-radius:50%;display:grid;place-items:center;position:relative;margin:auto}',
    '.mb-rings:before{content:"";position:absolute;inset:21px;background:var(--surface2);border-radius:50%}',
    '.mb-inner{position:absolute;inset:24px;border-radius:50%;display:grid;place-items:center}',
    '.mb-inner:before{content:"";position:absolute;inset:7px;border-radius:50%;background:var(--surface2)}',
    '.mb-center{position:relative;display:grid;text-align:center;line-height:1.15;gap:4px}',
    '.mb-center strong{font-size:1.5rem;font-variant-numeric:tabular-nums}',
    '.mb-center small{font-size:.68rem;color:var(--muted);white-space:nowrap}',
    '.mb-summary h2,.mb-next h3,.mb-stage h3{margin:0!important}',
    '.mb-summary p{margin:4px 0;font-size:.8rem;color:var(--muted)}',
    '.mb-legend{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:3px 12px;align-items:center;font-size:.8rem;font-variant-numeric:tabular-nums}',
    '.mb-legend-head{font-size:.7rem;color:var(--muted);text-align:right}',
    '.mb-legend-name{display:flex;align-items:center;gap:6px;font-weight:650}',
    '.mb-dot{height:9px;width:9px;border-radius:50%;flex:none}',
    '.mb-number{text-align:right}',
    '.mb-toolbar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between}',
    '.mb-toolbar label{display:inline-flex;align-items:center;gap:8px;font-size:.85rem;cursor:pointer;flex:0 0 auto;width:auto;min-height:36px;white-space:nowrap;padding:3px 0}',
    '.mb-toolbar label input[type="checkbox"]{display:inline-block;flex:0 0 18px;width:18px;height:18px;min-width:18px;min-height:18px;max-width:18px;margin:0;padding:0;accent-color:var(--accent);cursor:pointer}',
    '.mb-toolbar button{min-height:36px;padding:5px 12px}',
    '.mb-next{border:1px solid var(--accent);border-radius:10px;padding:10px 12px;background:var(--surface)}',
    '.mb-next .mb-grid{margin-top:8px}',
    '.mb-stage{display:grid;gap:7px}',
    '.mb-stage-head{display:flex;gap:10px;align-items:baseline;justify-content:space-between}',
    '.mb-stage-head small{color:var(--muted);white-space:nowrap}',
    '.mb-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,196px),1fr));gap:7px}',
    '.mb-item{display:flex;align-items:stretch;min-width:0;border:1px solid var(--line);border-left:4px solid var(--mb-color,var(--line));border-radius:8px;background:var(--surface2);overflow:hidden}',
    '.mb-toggle{display:flex;flex:1;align-items:center;gap:8px;text-align:left;border:0!important;border-radius:0!important;min-width:0!important;min-height:52px!important;padding:7px!important;background:transparent!important;line-height:1.2}',
    '.mb-toggle:hover{background:color-mix(in srgb,var(--mb-color) 12%,var(--surface2))!important}',
    '.mb-toggle:focus-visible,.mb-info:focus-visible{outline:2px solid var(--accent);outline-offset:-3px}',
    '.mb-toggle .item-art{width:38px;height:38px;flex:none;margin:0}',
    '.mb-name{font-size:.9rem;overflow-wrap:anywhere;flex:1;min-width:0}',
    '.mb-name small{display:block;color:var(--muted);font-weight:400;margin-top:3px;font-size:.72rem}',
    '.mb-check{font-size:1rem;flex:none;color:var(--muted);font-weight:800;line-height:1}',
    '.mb-info{border:0!important;border-left:1px solid var(--line)!important;border-radius:0!important;min-width:32px!important;width:32px;min-height:0!important;padding:0!important;font-size:.82rem;background:transparent!important;color:var(--muted)}',
    '.mb-item.is-owned{border-left-color:var(--muted);background:var(--surface)}',
    '.mb-item.is-owned .mb-toggle .item-art{filter:grayscale(1);opacity:.45}',
    '.mb-item.is-owned .mb-name{color:var(--muted);text-decoration:line-through}',
    '.mb-item.is-owned .mb-check{color:var(--green)}',
    '.mb-note{font-size:.78rem;color:var(--muted);margin:0}',
    '.mb-empty{color:var(--muted);font-size:.86rem;margin:0;padding:5px 0}',
    '.mb-root details>summary{cursor:pointer;color:var(--muted);font-size:.82rem}',
    '@media(max-width:480px){.mb-summary{grid-template-columns:118px minmax(0,1fr);gap:9px;padding:9px}.mb-rings{width:116px;height:116px}.mb-rings:before{inset:18px}.mb-inner{inset:21px}.mb-inner:before{inset:6px}.mb-center strong{font-size:1.15rem}.mb-legend{gap:3px 6px}.mb-center small{font-size:.58rem}}',
    '@media(max-width:360px){.mb-summary{grid-template-columns:1fr}.mb-toolbar{gap:6px}}',
    '@media print{[data-match-original]{display:block!important}.mb-root{display:none!important}}'
  ].join('\n');
  document.head.append(css);
  function button(label,cls,handler){
    const b=make('button',cls,label);b.type='button';b.addEventListener('click',handler);return b;
  }
  function itemCard(name,marked,group){
    const item=I.get(name);
    const card=make('div','mb-item'+(marked?' is-owned':''));
    card.style.setProperty('--mb-color',PAINT[COLORS.indexOf(item?.color)]||'var(--line)');
    const toggle=button('', 'mb-toggle',()=>{
      if(!item)return;
      saved[currentHero.id]=toggleOwned(saved[currentHero.id]||[],name);persistMatch();
      render(liveRoot,{name,group});
    });
    toggle.dataset.matchName=name;toggle.dataset.matchGroup=group;if(item)toggle.dataset.itemTip=name;toggle.setAttribute('aria-pressed',String(marked));
    toggle.setAttribute('aria-label',(marked?'Remove from owned: ':'Mark as owned: ')+name);
    const art=make('span');if(item)art.innerHTML=itemArt(item);else art.textContent='—';
    const title=make('span','mb-name',name);
    title.append(make('small','',item?(item.tier===5?'Legendary':'Tier '+item.tier)+' · '+LABELS[COLORS.indexOf(item.color)]:'Not listed in item database'));
    const check=make('span','mb-check',marked?'✓':'○');check.setAttribute('aria-hidden','true');
    toggle.append(art,title,check);if(!item)toggle.disabled=true;
    card.append(toggle);
    if(item){
      const details=button('ⓘ','mb-info',()=>{});details.dataset.item=name;
      details.setAttribute('aria-label','Item details: '+name);
      card.append(details);
    }
    return card;
  }
  function itemGrid(names,owned,group){
    const grid=make('div','mb-grid');
    names.forEach(n=>grid.append(itemCard(n,owned.has(n),group)));
    return grid;
  }
  function render(root,focus){
    if(!root||!currentHero||profileTab!=='builds')return;
    const h=currentHero,stages=buildStyle==='hybrid'?h.stages:altBuild(h,buildStyle);
    const marked=saved[h.id]||[],owned=new Set(marked), model=buildModel(stages,marked,n=>I.get(n)),target=buildRatio(h,buildStyle);
    root.replaceChildren();
    const summary=make('section','mb-summary');
    const outer=make('div','mb-rings');outer.style.background=ring(target,100);
    outer.title='Outer ring: recommended balance. Inner ring: marked items. Orange = gun upgrades; green = survival; purple = special abilities.';outer.setAttribute('role','img');outer.setAttribute('aria-label','Suggested mix: '+target.map((n,i)=>LABELS[i]+' '+n+'%').join(', ')+'; marked items: '+model.counts.map((n,i)=>LABELS[i]+' '+n).join(', '));
    const inner=make('div','mb-inner');inner.style.background=ring(model.counts,model.counts.reduce((a,b)=>a+b,0));
    const center=make('div','mb-center');center.append(make('strong','',model.complete.length+'/'+model.names.length),make('small','','owned in list'));inner.append(center);outer.append(inner);
    const stats=make('div');stats.append(make('h2','',model.missing.length+' still to buy'),make('p','','Outer ring: suggested mix. Inner ring: items you marked.'));
    const legend=make('div','mb-legend');legend.append(make('span','',''),make('span','mb-legend-head','Target'),make('span','mb-legend-head','Owned'));
    LABELS.forEach((label,i)=>{
      const key=make('span','mb-legend-name'),dot=make('span','mb-dot');dot.style.background=PAINT[i];key.append(dot,document.createTextNode(label));
      legend.append(key,make('span','mb-number',target[i]+'%'),make('span','mb-number',String(model.counts[i])));
    });stats.append(legend);summary.append(outer,stats);root.append(summary);
    const toolbar=make('div','mb-toolbar'),filter=make('label'),input=make('input');input.type='checkbox';input.checked=missingOnly;input.addEventListener('change',()=>{missingOnly=input.checked;render(root,{filter:true})});filter.append(input,document.createTextNode('Hide owned items'));
    const reset=button('Reset match','',()=>{if(!marked.length)return;if(!confirm('Clear all marked items for '+h.name+'?'))return;delete saved[h.id];persistMatch();render(root,{reset:true})});reset.dataset.matchReset='';reset.disabled=!marked.length;toolbar.append(filter,reset);root.append(toolbar);
    if(model.next.length){
      const next=make('section','mb-next');next.append(make('h3','','Suggested next'),make('p','mb-note',model.nextLabel+' · options, not a fixed order'),itemGrid(model.next,owned,'next'));root.append(next);
    }else if(!model.missing.length){root.append(make('p','mb-empty','All items in this shortlist are marked as owned.'))}
    const seen=new Set();
    stages.forEach((stage,index)=>{
      const names=unique(stage.items).filter(n=>{if(seen.has(n))return false;seen.add(n);return true});
      const visible=names.filter(n=>!missingOnly||!owned.has(n));
      if(!visible.length)return;
      const section=make('section','mb-stage'),head=make('div','mb-stage-head');
      head.append(make('h3','',stage.label),make('small','',names.filter(n=>owned.has(n)).length+'/'+names.length+' owned'));section.append(head,itemGrid(visible,owned,'stage-'+index));root.append(section);
    });
    if(model.extra.length){
      const extra=make('details','mb-stage');extra.append(make('summary','',model.extra.length+' owned outside this shortlist'),itemGrid(model.extra,owned,'extra'));root.append(extra);
    }
    root.append(make('p','mb-note','Click an item to mark or unmark it. Select ⓘ for details. Marks stay on this device until reset.'));
    root.append(make('p','mb-note','These are suggested items, not a required purchase order. Generated alternatives are not individually playtested. Check available offers and current game tooltips.'));
    // Keep keyboard focus on the equivalent item after rerender; do not jump the page.
    if(focus){
      let targetNode=focus.filter?input:focus.reset?reset:[...root.querySelectorAll('[data-match-name]')].find(el=>el.dataset.matchName===focus.name&&el.dataset.matchGroup===focus.group);
      if(!targetNode||targetNode.disabled)targetNode=[...root.querySelectorAll('[data-match-name]')].find(el=>!el.disabled)||input;
      targetNode.focus({preventScroll:true});
    }
  }
  function mount(){
    const select=document.getElementById('profileStyle');
    const panel=select?.closest('.panel');
    if(!panel||!currentHero||profileTab!=='builds'||document.getElementById('profile').hidden)return;
    const key=currentHero.id+'|'+buildStyle;
    if(liveRoot?.isConnected&&livePanel===panel&&liveKey===key)return;
    // Existing content remains in the document as a fallback if this feature is absent.
    for(const el of [...panel.children]){
      if(el.matches('.notice,.bar,.bar-label,h3')||(el.tagName==='DIV'&&el.querySelector(':scope > .itembtn'))){
        el.dataset.matchOriginal=''; 
      }
    }
    // Unlisted-only groups also need hiding; these follow a stage heading.
    for(const h of panel.querySelectorAll(':scope > h3'))if(h.nextElementSibling?.tagName==='DIV')h.nextElementSibling.dataset.matchOriginal='';
    liveRoot=make('div','mb-root');liveRoot.setAttribute('aria-label','Match build tracker');livePanel=panel;liveKey=key;
    select.closest('label').after(liveRoot);render(liveRoot);
  }
  const target=document.getElementById('profileContent');
  if(target){
    const observer=new MutationObserver(()=>mount());
    observer.observe(target,{childList:true,subtree:true});
    window.addEventListener('hashchange',mount);
    mount();
  }
})();
