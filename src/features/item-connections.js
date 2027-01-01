/* Items tab connections: select an item to light up its upgrade path, similar items and
   items it works well with; everything else fades. Additive: it reads the shop grid that
   usability.js renders and never changes app state, storage or routing. */
(() => {
  'use strict';
  // Tag words too broad to call two items alike on their own.
  const BROAD=new Set(['weapon','spirit','damage','ability','legendary','synergy','survival','sustain','support','on','hit','close','range','area','power','resistance','anti']);
  // Suggested pairings: an item with the first word works with items carrying any listed word.
  const WORKS={
    fire:['ammo','magazine','reload','lifesteal'],rate:['ammo','magazine','reload'],
    ammo:['fire','reload'],magazine:['fire','reload'],reload:['fire','ammo','magazine'],
    lifesteal:['fire','rate'],headshot:['precision','shred'],precision:['headshot'],
    cooldown:['charges','duration'],charges:['cooldown','duration'],duration:['cooldown','charges'],
    healing:['regeneration','support'],regeneration:['healing'],melee:['parry','mobility'],
    slow:['crowd','control'],shred:['burst','headshot'],stamina:['mobility'],mobility:['stamina']
  };
  const words=i=>String(i.tags||'').toLowerCase().split(/\s+/).filter(Boolean);
  function createRelations(catalog){
    // Upgrade components use stable item IDs in the shared snapshot.
    const names=new Map(catalog.map(item=>[item.id,item.name]));
    const COMPONENTS=Object.fromEntries(catalog.filter(item=>item.components?.length).map(
      item=>[item.name,item.components.map(id=>names.get(id))]
    ));
    const UPGRADES={};
    for(const [up,parts] of Object.entries(COMPONENTS))for(const part of parts)(UPGRADES[part]=UPGRADES[part]||[]).push(up);
    function relations(name,all){
      const item=all.get(name);if(!item)return null;
      const from=(COMPONENTS[name]||[]).filter(n=>all.has(n)),into=(UPGRADES[name]||[]).filter(n=>all.has(n));
      const taken=new Set([name,...from,...into]);
      const own=words(item),key=own.filter(w=>!BROAD.has(w));
      const similar=[...all.values()].filter(o=>!taken.has(o.name)).map(o=>{
        const ow=new Set(words(o));const shared=key.filter(w=>ow.has(w)).length;
        return {name:o.name,shared,score:shared*10+(o.color===item.color?3:0)-Math.abs((o.tier||0)-(item.tier||0))};
      }).filter(r=>r.shared>0).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name)).slice(0,4).map(r=>r.name);
      similar.forEach(n=>taken.add(n));
      const wants=new Set(own.flatMap(w=>WORKS[w]||[]));
      // Debuffs that reduce an enemy stat (e.g. fire rate reduction) are not pairings.
      const works=wants.size?[...all.values()].filter(o=>!taken.has(o.name)&&!words(o).includes('reduction')).map(o=>{
        const hits=words(o).filter(w=>wants.has(w)).length;
        return {name:o.name,hits,score:hits*10-Math.abs((o.tier||0)-(item.tier||0))};
      }).filter(r=>r.hits>0).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name)).slice(0,4).map(r=>r.name):[];
      return {from,into,similar,works};
    }
    return {COMPONENTS,UPGRADES,relations};
  }
  if(typeof module==='object'&&module.exports){module.exports={createRelations};return}
  const {relations}=createRelations(items);

  const LABEL={from:'Builds from',into:'Upgrades into',similar:'Similar',works:'Works with'};
  // collapsed: the panel is tucked into a small bar; the highlights stay. Kept while browsing.
  // host: the grid being lit. The Items tab grid by default; the Build Planner passes its own.
  let host=null,opts={},hostWatch=null;
  let selected='',panel=null,lines=null,collapsed=true; // starts tucked: the grid highlights do the talking
  // The selected card flips its picture over to show what the item does. Tapping it again
  // turns it back; the connections stay until cleared (✕, Esc or leaving the page).
  let flipped=false;
  const grid=()=>host||document.getElementById('itemGrid');
  const tiles=()=>[...(grid()?.querySelectorAll('.ux-shop-tile')||[])];
  const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('companion-reduce-motion');
  const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
  function clear(){
    selected='';const g=grid();if(g){g.classList.remove('ux-focus');}
    for(const t of tiles()){t.querySelector('.ux-tile-x')?.remove();delete t.dataset.rel;t.style.removeProperty('--rel-i');t.setAttribute('aria-pressed','false');t.querySelector('.ux-rel')?.remove();unback(t)}
    lines?.remove();lines=null;panel?.remove();panel=null;document.body.classList.remove('ux-rel-open');
    host=null;opts={};hostWatch?.disconnect();hostWatch=null;
  }
  // ---- the flip: the card's picture square turns over to the item's effect; the name stays
  function back(t,item){
    if(t.querySelector('.ux-shop-back'))return;
    const b=make('span','ux-shop-back');b.id='ux-back-'+String(item.name).toLowerCase().replace(/[^a-z0-9]+/g,'-');
    const fx=make('span','ux-shop-effect',item.effect||'');if(fx.textContent.length>56)fx.classList.add('is-long');b.append(fx);
    if(item.tier<5)b.append(make('span','ux-shop-cost',[800,1600,3200,6400][item.tier-1].toLocaleString()+' souls'));
    t.querySelector('.ux-shop-mat')?.append(b);t.setAttribute('aria-describedby',b.id);
  }
  function unback(t){t.classList.remove('is-flipped');t.querySelector('.ux-shop-back')?.remove();t.removeAttribute('aria-describedby')}
  function turn(t,show,animate=true){
    const mat=t.querySelector('.ux-shop-mat');flipped=show;
    if(!mat||!animate||reduce()||!mat.animate){t.classList.toggle('is-flipped',show);return}
    mat.getAnimations().forEach(a=>a.cancel());
    const half=mat.animate([{transform:'perspective(700px) rotateY(0deg)'},{transform:'perspective(700px) rotateY(90deg)'}],{duration:110,easing:'cubic-bezier(.5,0,.9,.6)'});
    half.onfinish=()=>{t.classList.toggle('is-flipped',show);
      mat.animate([{transform:'perspective(700px) rotateY(-90deg)'},{transform:'perspective(700px) rotateY(0deg)'}],{duration:170,easing:'cubic-bezier(.2,.7,.3,1)'})};
  }
  function drawLines(rel){
    lines?.remove();lines=null;const g=grid();if(!g||!rel.from.length&&!rel.into.length)return;
    const box=g.getBoundingClientRect(),tile=n=>tiles().find(t=>t.dataset.itemTip===n&&t.offsetParent);
    const pairs=[...rel.from.map(n=>[n,selected]),...rel.into.map(n=>[selected,n])].map(([a,b])=>[tile(a),tile(b)]).filter(([a,b])=>a&&b);
    if(!pairs.length)return;
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','ux-links');svg.setAttribute('aria-hidden','true');
    svg.setAttribute('width',box.width);svg.setAttribute('height',g.scrollHeight);
    for(const [a,b] of pairs){
      const ra=a.getBoundingClientRect(),rb=b.getBoundingClientRect();
      const x1=ra.left+ra.width/2-box.left,y1=ra.bottom-box.top,x2=rb.left+rb.width/2-box.left,y2=rb.top-box.top;
      const p=document.createElementNS('http://www.w3.org/2000/svg','path');
      const my=(y1+y2)/2;p.setAttribute('d',`M${x1} ${y1} C${x1} ${my} ${x2} ${my} ${x2} ${y2}`);
      p.style.setProperty('--ux-link',getComputedStyle(b.closest('.ux-shop-col')).getPropertyValue('--ux-paint')||'#e9dfcb');
      svg.append(p);
    }
    g.append(svg);lines=svg;
  }
  function chip(name,kind){
    const b=make('button','ux-rel-chip',name);b.type='button';b.dataset.kind=kind;
    b.addEventListener('click',()=>{select(name,true,true,true,opts)});return b;
  }
  function setCollapsed(v){
    collapsed=v;if(!panel)return;panel.classList.toggle('is-collapsed',v);
    const hide=panel.querySelector('.ux-rel-hide');
    hide.textContent=v?'Show':'Hide';hide.setAttribute('aria-expanded',String(!v));
    hide.setAttribute('aria-label',(v?'Show':'Hide')+' connection list (highlights stay on)');
  }
  function select(name,scroll,flip=true,animate=true,options={}){
    const all=typeof I!=='undefined'?I:null;const rel=all&&relations(name,all);if(!rel)return;
    clear();selected=name;host=options.grid||null;opts=options;const g=grid();if(!g)return;g.classList.add('ux-focus');
    // A planner grid can be removed with the page section; drop the panel with it.
    if(host){hostWatch=new MutationObserver(()=>{if(!host?.isConnected)clear()});hostWatch.observe(document.body,{childList:true,subtree:true})}
    const kinds=new Map([[name,'self'],...rel.from.map(n=>[n,'from']),...rel.into.map(n=>[n,'into']),...rel.similar.map(n=>[n,'similar']),...rel.works.map(n=>[n,'works'])]);
    let lit=0;
    for(const t of tiles()){
      const k=kinds.get(t.dataset.itemTip);t.setAttribute('aria-pressed',String(k==='self'));
      if(!k)continue;t.dataset.rel=k;t.style.setProperty('--rel-i',String(lit++));
      if(k==='self'){back(t,all.get(name));if(flip)turn(t,true,animate);else flipped=false;
        // Items page (owner decision 2026-12-14): no floating bar; the picked card carries Details and a ✕.
        // Build planner too (owner request 2026-12-15): no bar there either; no + on the back.
        {const x=make('span','ux-tile-x','✕');x.setAttribute('aria-hidden','true');t.append(x);
          const back_=t.querySelector('.ux-shop-back');
          back_?.append(make('span','ux-tile-details','Details ›'))}}
      if(k!=='self'){const tag=make('span','ux-rel',LABEL[k]);tag.setAttribute('aria-hidden','true');t.querySelector('.ux-shop-mat')?.append(tag)}
    }
    panel=make('section','ux-rel-panel is-inline');panel.setAttribute('aria-label','Connections for '+name);
    const head=make('div','ux-rel-head');
    const title=make('h3','',name);
    const details=make('button','ux-rel-details','Details');details.type='button';details.addEventListener('click',()=>{if(typeof openItem==='function')openItem(name)});
    const close=make('button','ux-rel-close','✕');close.type='button';close.setAttribute('aria-label','Clear selection');close.addEventListener('click',()=>{const t=tiles().find(x=>x.dataset.itemTip===name);clear();t?.focus()});
    const hide=make('button','ux-rel-hide','');hide.type='button';
    hide.addEventListener('click',()=>setCollapsed(!collapsed));
    head.append(title,...(opts.actions?[opts.actions(name)]:[]),details,hide,close);panel.append(head);
    const body=make('div','ux-rel-groups');let count=0;
    for(const kind of ['from','into','similar','works']){
      if(!rel[kind].length)continue;count+=rel[kind].length;
      const row=make('div','ux-rel-row');row.dataset.kind=kind;row.append(make('span','ux-rel-label',LABEL[kind]));
      const list=make('div','ux-rel-list');rel[kind].forEach(n=>list.append(chip(n,kind)));row.append(list);body.append(row);
    }
    if(!count)body.append(make('p','ux-rel-none','No upgrade path or close matches for this item.'));
    const note=make('p','ux-rel-note',(rel.from.length||rel.into.length?'Upgrade paths from the Deadlock Wiki. ':'')+'Similar and Works with are suggestions from item tags.');
    panel.append(body,note);
    const live=make('p','ux-rel-live',name+' selected: '+(all.get(name)?.effect||'')+' '+['from','into','similar','works'].filter(k=>rel[k].length).map(k=>LABEL[k]+': '+rel[k].join(', ')).join('. ')+'.');live.setAttribute('role','status');panel.append(live);
    const count_=make('span','ux-rel-count',count?count+' connected':'No connections');count_.setAttribute('aria-hidden','true');title.after(count_);
    (host?.closest('dialog')||document.body).append(panel);document.body.classList.add('ux-rel-open');setCollapsed(collapsed);
    requestAnimationFrame(()=>drawLines(rel));
    if(scroll){const t=tiles().find(x=>x.dataset.itemTip===name);t?.scrollIntoView({block:'center',behavior:reduce()?'auto':'smooth'});t?.focus({preventScroll:true})}
    opts.onSelect?.(name);
  }
  // The picked card's own ✕ and Details (capture, so nothing else treats it as a card tap).
  document.addEventListener('click',e=>{
    const t=e.target instanceof Element&&e.target.closest('#itemGrid .ux-shop-tile, .bp-shop .ux-shop-tile');if(!t||t.dataset.itemTip!==selected)return;
    const x=e.target.closest('.ux-tile-x'),d=e.target.closest('.ux-tile-details'),a=e.target.closest('.ux-tile-act');if(!x&&!d&&!a)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(x){clear();t.focus()}else if(a)opts.toggle?.(selected);else if(typeof openItem==='function')openItem(selected);
  },true);
  document.addEventListener('click',e=>{
    const t=e.target instanceof Element&&e.target.closest('#itemGrid .ux-shop-tile');if(!t)return;
    const name=t.dataset.itemTip;if(!name)return;
    // Tapping the selected card turns it over again; the connections stay.
    if(selected===name){turn(t,!flipped);return}
    select(name,false);
  });
  // Clicking off the cards (empty space, text, the page background) unselects (owner request).
  // Controls keep the selection so filters, the panel and the build list still work with it.
  document.addEventListener('click',e=>{
    if(!selected||e.button!==0||!(e.target instanceof Element))return;
    if(e.target.closest('.ux-shop-tile,.ux-rel-panel,button,a,input,select,textarea,label,summary,[role="button"],[tabindex]:not([tabindex="-1"]),.fx-toasts,.bp-order-item'))return;
    const box=e.target.closest('dialog');if(box&&!(host&&box.contains(host)))return; // the Build shop is a dialog with cards in it
    clear();
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&selected&&!document.querySelector('dialog[open]')){const t=tiles().find(x=>x.dataset.itemTip===selected);clear();t?.focus()}});
  const leave=()=>{if(selected)clear()};
  window.addEventListener('hashchange',leave);
  let resizeTimer=null;window.addEventListener('resize',()=>{if(!selected)return;clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{const all=typeof I!=='undefined'?I:null;const rel=all&&relations(selected,all);if(rel)drawLines(rel)},120)});
  // Search and filters re-render the grid: keep the selection if the item is still there.
  const watch=()=>{const g=grid();if(!g)return setTimeout(watch,200);new MutationObserver(m=>{
    if(!selected||!m.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&n.matches?.('section.ux-shop-tier,.notice'))))return;
    if(host)return;const name=selected;if(tiles().some(t=>t.dataset.itemTip===name))select(name,false,flipped,false);else clear();
  }).observe(g,{childList:true})};
  watch();
  const flip=()=>{const t=tiles().find(x=>x.dataset.itemTip===selected);if(t)turn(t,!flipped)};
  window.CompanionItemConnections={select,clear,flip,relations:n=>relations(n,I),get flipped(){return selected&&flipped?selected:''},get selected(){return selected},get host(){return host}};
})();
