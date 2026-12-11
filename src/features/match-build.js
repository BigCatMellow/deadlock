/* Match build tracker. Additive UI; existing build lists remain the source of truth. */
(() => {
  'use strict';
  const STORAGE='deadlock-match-build-v2', LEGACY_STORAGE='deadlock-match-build-v1';
  const COLORS=['Orange','Green','Purple'], LABELS=['Weapon','Vitality','Spirit'];
  const PAINT=['#efa64a','#82d5a0','#b495ed'];
  const unique=values=>[...new Set(values)];
  // Rank only within the same progression stage, preserving the source order on ties.
  function rankStage(names,lookup,score=()=>0){
    const rows=unique(names).map(name=>{
      const item=lookup(name),value=item?score(item):NaN;
      return {name,score:Number.isFinite(value)?value:-Infinity};
    }).sort((a,b)=>b.score-a.score);
    const best=rows[0]?.score;
    return rows.map(r=>({name:r.name,priority:Number.isFinite(r.score)&&r.score===best}));
  }
  function buildModel(stages,marked,lookup,score){
    const names=unique(stages.flatMap(s=>s.items));
    const owned=new Set(marked.filter(n=>lookup(n)));
    const complete=names.filter(n=>owned.has(n));
    const missing=names.filter(n=>!owned.has(n));
    const counts=COLORS.map(c=>[...owned].filter(n=>lookup(n)?.color===c).length);
    const first=stages.find(s=>s.items.some(n=>!owned.has(n)&&lookup(n)));
    return {names,complete,missing,counts,extra:[...owned].filter(n=>!names.includes(n)),next:first?rankStage(first.items.filter(n=>!owned.has(n)&&lookup(n)),lookup,score).slice(0,3).map(r=>r.name):[],nextLabel:first?.label||''};
  }
  function toggleOwned(marked,name){
    return marked.includes(name)?marked.filter(n=>n!==name):[...marked,name];
  }
  function convertMarks(raw,roster,resolve,key){
    if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};
    const entries=roster.filter(h=>Array.isArray(raw[h.id])).map(h=>[
      h.id,unique(raw[h.id].map(ref=>typeof ref==='string'?resolve(ref)?.[key]:undefined).filter(Boolean))
    ]);
    return Object.fromEntries(entries);
  }
  function ring(values,total){
    if(!total)return 'var(--line)';
    let offset=0;
    const parts=values.map((n,i)=>{let from=offset;offset+=n/total*100;return PAINT[i]+' '+from+'% '+offset+'%'});
    if(offset<99.999)parts.push('var(--line) '+offset+'% 100%');
    return 'conic-gradient('+parts.join(',')+')';
  }
  // Pure helpers are exposed only to the repository's test harness.
  if(typeof module==='object'&&module.exports){module.exports={buildModel,rankStage,toggleOwned,ring,convertMarks};return}
  let saved={};
  try{
    const raw=JSON.parse(localStorage.getItem(STORAGE)??localStorage.getItem(LEGACY_STORAGE)??'{}');
    saved=convertMarks(raw,heroes,findItem,'name');
  }catch{}
  let missingOnly=false, liveRoot=null, livePanel=null, liveKey='', settleTimer=null;
  const SETTLE_MS=1000;
  const savedIds=()=>convertMarks(saved,heroes,findItem,'id');
  function persistMatch(){try{localStorage.setItem(STORAGE,JSON.stringify(savedIds()))}catch{}}
  window.companionMatchData={
    get:()=>JSON.parse(JSON.stringify(saved)),
    backup:savedIds,
    set:value=>{saved=convertMarks(value,heroes,findItem,'name');persistMatch();if(liveRoot?.isConnected)render(liveRoot)}
  };
  function make(tag,cls,text){
    const node=document.createElement(tag);node.className=cls||'';node.dataset.fx='match-build';
    if(text!==undefined)node.textContent=text;return node;
  }
  // Styles are loaded once from fx/companion.css before rendering.
  function button(label,cls,handler){
    const b=make('button',cls,label);b.type='button';b.addEventListener('click',handler);return b;
  }
  const tierText=item=>item.tier===5?'Legend':'T'+item.tier;
  // Item cards borrow the ability cards' concepts: a framed mat with a big icon, the
  // name in a solid band, the tier on the frame line. kind 'card' is a build pick,
  // kind 'tile' is a compact "more options" entry.
  function itemCard(name,marked,group,{kind='card',priority=null,brief=false,note=''}={}){
    const item=I.get(name),label=item?LABELS[COLORS.indexOf(item.color)]:'';
    const card=make('div','mb-item mb-'+kind+(marked?' is-owned':'')+(priority?' is-best':''));
    card.style.setProperty('--mb-color',PAINT[COLORS.indexOf(item?.color)]||'var(--line)');
    // The card opens the item's details (which offer Mark as owned); the corner circle
    // marks it owned directly.
    const toggle=button('', 'mb-toggle',()=>{
      if(!item)return;
      saved[currentHero.id]=toggleOwned(saved[currentHero.id]||[],name);persistMatch();
      const nowOwned=(saved[currentHero.id]||[]).includes(name),stagesNow=buildStyle==='hybrid'?currentHero.stages:altBuild(currentHero,buildStyle);
      const m=buildModel(stagesNow,saved[currentHero.id]||[],n=>I.get(n));
      // Show the new state on every copy of this item right away, then hold the layout
      // for a moment so the player sees the tick before cards move or hide.
      for(const t of liveRoot.querySelectorAll('.mb-toggle[data-match-name]')){
        if(t.dataset.matchName!==name)continue;
        t.setAttribute('aria-pressed',String(nowOwned));t.setAttribute('aria-label',(nowOwned?'Remove from owned: ':'Mark as owned: ')+name);
        const c=t.closest('.mb-item');c.classList.toggle('is-owned',nowOwned);c.classList.add('mb-just');
        const mark=t.querySelector('.mb-check');if(mark)mark.textContent=nowOwned?'✓':'';
      }
      const card=toggle.closest('.mb-item'),hero=currentHero.id,root=liveRoot;
      clearTimeout(settleTimer);
      settleTimer=setTimeout(()=>{settleTimer=null;if(root.isConnected&&currentHero?.id===hero)render(root,{name,group})},SETTLE_MS);
      const styleName=document.getElementById('profileStyle')?.selectedOptions?.[0]?.textContent||'';
      document.dispatchEvent(new CustomEvent('companion:owned',{detail:{hero:currentHero.id,heroName:currentHero.name,style:styleName,name,owned:nowOwned,done:m.complete.length,total:m.names.length,img:card?.querySelector('img')?.currentSrc||''}}));
    });
    toggle.dataset.matchName=name;toggle.dataset.matchGroup=group;toggle.dataset.tipOwn='';toggle.setAttribute('aria-pressed',String(marked));
    toggle.setAttribute('aria-label',(marked?'Remove from owned: ':'Mark as owned: ')+name);
    const check=make('span','mb-check',marked?'✓':'');check.setAttribute('aria-hidden','true');toggle.append(check);
    const open=button('', 'mb-open',()=>{});
    if(item){open.dataset.item=name;open.dataset.tipHover='off';open.setAttribute('aria-label',name+', '+(item.tier===5?'Legendary':'Tier '+item.tier)+' '+label+(priority?', best fit':'')+(marked?', owned':'')+'. Show details')}
    const art=make('span','mb-art');art.setAttribute('aria-hidden','true');if(item){art.innerHTML=itemArt(item);art.append(make('span','mb-num',item.tier===5?'L':'T'+item.tier))}else art.textContent='—';
    const title=make('span','mb-name');title.append(make('span','mb-label',name));
    if(kind==='tile'&&item)title.append(make('small','mb-meta',tierText(item)+' · '+label));
    if(note&&item)title.append(make('small','mb-effect',note));
    else if(brief&&item)title.append(make('small','mb-effect',item.effect));
    if(kind==='card'){
      const tier=make('span','mb-tier');tier.setAttribute('aria-hidden','true');open.append(tier);
      if(priority){const best=make('span','mb-priority','Best fit');best.setAttribute('aria-hidden','true');open.append(best)}
    }
    open.append(art,title);if(!item){open.disabled=true;toggle.disabled=true}
    card.dataset.tipOwner='';card.append(open,toggle);
    return card;
  }
  function itemGrid(names,owned,group,opts={},cls='mb-grid'){
    const grid=make('div',cls);
    names.forEach(n=>grid.append(itemCard(n,owned.has(n),group,{...opts,priority:opts.priorities?opts.priorities.has(n):null})));
    return grid;
  }
  // More options for new players: the shop holds far more items per tier than a
  // shortlist, so rank the rest of the stage's tiers for this hero and build.
  function moreOptions(stageNames,exclude,score,count=6){
    const tiers=new Set(stageNames.map(n=>I.get(n)?.tier).filter(Boolean));
    return [...I.values()].filter(i=>tiers.has(i.tier)&&!exclude.has(i.name))
      .map(i=>({name:i.name,score:score(i)})).filter(r=>Number.isFinite(r.score))
      .sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name)).slice(0,count).map(r=>r.name);
  }
  function render(root,focus){
    clearTimeout(settleTimer);settleTimer=null;
    if(!root||!currentHero||profileTab!=='builds')return;
    const h=currentHero,stages=buildStyle==='hybrid'?h.stages:altBuild(h,buildStyle);
    const marked=saved[h.id]||[],owned=new Set(marked),lookup=n=>I.get(n);
    const score=item=>scoreItem(h,item,buildStyle,'',[]).score;
    const model=buildModel(stages,marked,lookup,score),target=buildRatio(h,buildStyle);
    root.replaceChildren();
    // Against the enemy team (threat-answer.js): the biggest threat and the item for it.
    // When it has an answer, it takes Buy next's place and the build shrinks to one line.
    const threats=window.CompanionThreats?.section?.({owned,card:(name,note)=>itemCard(name,owned.has(name),'threat',{note}),rerender:()=>render(root)});
    if(threats)root.append(threats.node);
    if(threats?.answered){
      const line=make('p','mb-build-line');
      line.append(make('span','mb-build-count','Your build · '+model.complete.length+' / '+model.names.length));
      if(model.next[0]&&I.get(model.next[0])){
        const n=model.next[0],b=button('', 'mb-build-next',()=>{});b.dataset.item=n;b.dataset.tipHover='off';b.setAttribute('aria-label','Next in your build: '+n+'. Show details');
        const art=make('span','mb-build-art');art.setAttribute('aria-hidden','true');art.innerHTML=itemArt(I.get(n));
        b.append(make('span','mb-build-then','Next'),art,make('span','',n));line.append(b);
      }
      root.append(line);
    }else if(model.next.length){
      const next=make('section','mb-next'),head=make('div','mb-stage-head');
      head.append(make('h3','','Buy next'),make('small','',model.nextLabel));
      // One clear pick, with two fallbacks in case the shop doesn't offer it.
      const body=make('div','mb-next-body');
      body.append(itemCard(model.next[0],owned.has(model.next[0]),'next',{brief:true,priority:true}));
      if(model.next.length>1){
        const alt=make('div','mb-next-alt');alt.append(make('p','mb-more-head','Not in the shop? Try'),itemGrid(model.next.slice(1),owned,'next',{kind:'tile',brief:true},'mb-grid mb-tiles'));body.append(alt);
      }
      next.append(head,body);root.append(next);
    }else if(!model.missing.length){root.append(make('p','mb-empty','All items in this shortlist are marked as owned.'))}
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
    });stats.append(legend);summary.append(outer,stats);
    const toolbar=make('div','mb-toolbar'),filter=make('label'),input=make('input');input.type='checkbox';input.checked=missingOnly;input.addEventListener('change',()=>{missingOnly=input.checked;render(root,{filter:true})});filter.append(input,document.createTextNode('Hide owned items'));
    const enemies=window.CompanionThreats?.team?.length||0;
    const reset=button('Reset match','',async()=>{if(!marked.length&&!enemies)return;
      const ask='Clear all marked items'+(enemies?' and the enemy team':'')+' for '+h.name+'?';
      const ok=window.dcConfirm?await window.dcConfirm({title:'Reset match?',body:ask+' This cannot be undone.',ok:'Reset match',danger:true}):confirm(ask);
      if(!ok||!root.isConnected||currentHero.id!==h.id)return;delete saved[h.id];persistMatch();window.CompanionThreats?.clear();render(root,{reset:true});window.dcToast?.({title:'Match reset',sub:h.name+' · all marks cleared'})});reset.dataset.matchReset='';reset.disabled=!marked.length&&!enemies;toolbar.append(filter,reset);root.append(toolbar);
    const seen=new Set(),shown=new Set(stages.flatMap(s=>s.items)),shownMore=new Set();
    stages.forEach((stage,index)=>{
      const names=unique(stage.items).filter(n=>{if(seen.has(n))return false;seen.add(n);return true});
      const ranked=rankStage(names,lookup,score),priority=new Set(ranked.filter(r=>r.priority).map(r=>r.name));
      const visible=ranked.map(r=>r.name).filter(n=>!missingOnly||!owned.has(n));
      if(!visible.length)return;
      const section=make('section','mb-stage'),head=make('div','mb-stage-head');
      head.append(make('h3','',stage.label),make('small','',names.filter(n=>owned.has(n)).length+'/'+names.length+' owned'));section.append(head,itemGrid(visible,owned,'stage-'+index,{priorities:priority},'mb-grid mb-picks'));
      const more=moreOptions(names,new Set([...shown,...shownMore]),score).filter(n=>!missingOnly||!owned.has(n));
      if(more.length){
        more.forEach(n=>shownMore.add(n));
        const box=make('div','mb-more');box.append(make('p','mb-more-head','More good picks'),itemGrid(more,owned,'more-'+index,{kind:'tile'},'mb-grid mb-tiles'));section.append(box);
      }
      root.append(section);
    });
    const extraOwned=model.extra.filter(n=>!shownMore.has(n));
    if(extraOwned.length){
      const extra=make('details','mb-stage');extra.append(make('summary','',extraOwned.length+' owned outside this build'),itemGrid(extraOwned,owned,'extra',{kind:'tile'},'mb-grid mb-tiles'));root.append(extra);
    }
    root.append(summary);
    root.append(make('p','mb-note','Tap an item for its details; tap the circle to mark it owned. Marks stay on this device until reset. Best fit and More good picks are ranked from this hero\'s traits and item tags, not a fixed purchase order or playtested. Check the shop offer and live tooltips.'));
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
