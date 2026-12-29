/* Usability layer. Reuses the original state, filters, scoring, artwork and dialogs.
   No external resources, no new storage keys, no changed gameplay data. */
(() => {
  'use strict';
  // Phone: the page scrolls inside <body>, not the window, so the browser's address bar stays put
  // and the bottom bar never jumps (owner request 2026-12-14). window.scrollY / scrollTo / scroll
  // events keep working for every other script through this small bridge.
  if(typeof document!=='undefined'&&typeof matchMedia==='function'){const root=document.documentElement,body=()=>document.body,mq=matchMedia('(max-width:760px)');
    const on=()=>root.classList.contains('lab-inner-scroll')&&!!document.body;
    const nat=k=>{const d=Object.getOwnPropertyDescriptor(window,k)||Object.getOwnPropertyDescriptor(Window.prototype,k);return d&&d.get?()=>d.get.call(window):()=>0};
    const sy=nat('scrollY'),sx=nat('scrollX');
    try{Object.defineProperty(window,'scrollY',{configurable:true,get:()=>on()?body().scrollTop:sy()});
      Object.defineProperty(window,'pageYOffset',{configurable:true,get:()=>on()?body().scrollTop:sy()});
      Object.defineProperty(window,'scrollX',{configurable:true,get:()=>on()?body().scrollLeft:sx()})}catch{}
    const to=window.scrollTo.bind(window),by=window.scrollBy.bind(window);
    window.scrollTo=(...a)=>on()?body().scrollTo(...a):to(...a);window.scroll=window.scrollTo;
    window.scrollBy=(...a)=>on()?body().scrollBy(...a):by(...a);
    const apply=()=>{const y=window.scrollY;root.classList.toggle('lab-inner-scroll',mq.matches);if(document.body)window.scrollTo(0,y)};
    mq.addEventListener?.('change',apply);root.classList.toggle('lab-inner-scroll',mq.matches);
    const hook=()=>document.body.addEventListener('scroll',()=>{if(on())document.dispatchEvent(new Event('scroll',{bubbles:true}))},{passive:true});
    if(document.body)hook();else document.addEventListener('DOMContentLoaded',hook,{once:true})}
  const MODES=['beginner','standard','compact'];
  const cleanExtras=(raw,heroExists,itemExists)=>{
    if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid backup extras');
    const marks=raw.matchBuild;
    if(!marks||typeof marks!=='object'||Array.isArray(marks))throw Error('Invalid match ownership');
    if(typeof raw.artwork!=='boolean'||!MODES.includes(raw.learning))throw Error('Invalid artwork or explanation preference');
    const out={matchBuild:{},artwork:raw.artwork,learning:raw.learning};
    for(const [h,names] of Object.entries(marks)){
      if(!heroExists(h))continue;
      if(!Array.isArray(names)||names.some(n=>typeof n!=='string'))throw Error('Invalid owned item list');
      out.matchBuild[h]=[...new Set(names.filter(itemExists))];
    }
    if(raw.quickBuy!==undefined){
      if(!raw.quickBuy||typeof raw.quickBuy!=='object'||Array.isArray(raw.quickBuy))throw Error('Invalid Quick Buy queue');
      out.quickBuy={};
      for(const [h,names] of Object.entries(raw.quickBuy)){
        if(!heroExists(h))continue;
        if(!Array.isArray(names)||names.some(n=>typeof n!=='string'))throw Error('Invalid queued item list');
        out.quickBuy[h]=[...new Set(names.filter(itemExists))];
      }
    }
    // Build Planner: per hero, an optional draft and up to 12 named builds of item references.
    if(raw.buildPlanner!==undefined){
      if(!raw.buildPlanner||typeof raw.buildPlanner!=='object'||Array.isArray(raw.buildPlanner))throw Error('Invalid Build Planner data');
      const list=(names,what)=>{if(!Array.isArray(names)||names.some(n=>typeof n!=='string'))throw Error('Invalid '+what);return [...new Set(names.filter(itemExists))]};
      out.buildPlanner={};
      for(const [h,entry] of Object.entries(raw.buildPlanner)){
        if(!heroExists(h))continue;
        if(!entry||typeof entry!=='object'||Array.isArray(entry))throw Error('Invalid Build Planner hero entry');
        const clean={};
        if(entry.draft!==undefined)clean.draft=list(entry.draft,'Build Planner draft');
        if(entry.builds!==undefined){
          if(!Array.isArray(entry.builds))throw Error('Invalid saved builds');
          clean.builds=entry.builds.slice(0,12).map(build=>{
            if(!build||typeof build.name!=='string')throw Error('Invalid saved build');
            return {name:build.name.trim().slice(0,40)||'Saved build',items:list(build.items,'saved build items')};
          });
        }
        out.buildPlanner[h]=clean;
      }
    }
    return out;
  };
  function backupEnvelope(core,extras){return {version:4,core,extras}}
  function backupCore(raw,validate,heroExists,itemExists){
    if(raw?.version===2)return validate(raw);
    if(raw?.version!==3&&raw?.version!==4)throw Error('Unsupported backup version');
    cleanExtras(raw.extras,heroExists,itemExists);
    return validate(raw.core);
  }
  function shopGroups(list){
    return [1,2,3,4,5].map(tier=>({tier,columns:['Orange','Green','Purple'].map(color=>({color,items:list.filter(i=>i.tier===tier&&i.color===color)}))}));
  }
  // Match curated item tags, not inferred numerical stats or hero recommendations.
  const shopPurposeOptions=[
    ['','Any purpose',/.*/],
    ['weapon','Weapon damage',/\b(?:weapon damage|bullet damage|headshot|projectile speed)\b/i],
    ['fire','Fire rate',/\bfire rate\b(?! reduction)/i],
    ['ammo','Ammo / reload',/\b(?:ammo|magazine|reload)\b/i],
    ['spirit','Spirit damage / power',/\bspirit (?:damage|power)\b(?! reduction)|\barea damage\b.*\bspirit\b|\bspirit on hit\b/i],
    ['cooldown','Cooldown / charges',/\b(?:cooldown|charges)\b/i],
    ['range','Range / duration',/\b(?:range|duration)\b/i],
    ['healing','Healing / regeneration',/\b(?:healing|regeneration)\b/i],
    ['lifesteal','Lifesteal',/\blifesteal\b/i],
    ['survival','Health / barriers',/\b(?:health(?! cost)|barrier|survival|invulnerability)\b/i],
    ['defense','Resistances / defense',/\b(?:resistance(?! shred)|defense|parry)\b/i],
    ['mobility','Mobility / stamina',/\b(?:mobility|stamina|escape|stealth)\b/i],
    ['control','Crowd control',/\b(?:crowd control|slow|silence|disarm|stun|fire rate reduction|spirit power reduction)\b/i],
    ['antiheal','Stop healing',/\banti heal\b/i],
    ['shred','Resistance shred',/\b(?:resistance shred|armor piercer)\b/i],
    ['cleanse','Cleanse / debuff defense',/\b(?:cleanse|dispel|debuff resistance|crowd control immunity)\b/i],
    ['melee','Melee',/\bmelee\b/i],
    ['economy','Farming / scaling',/\b(?:farm|economy|scaling)\b/i]
  ];
  // Need-only purposes (Filter by need, not the Filters dialog): "More damage" covers gun and spirit damage.
  const needPurposes=[['damage','More damage',/\b(?:weapon damage|bullet damage|headshot|burst|area damage|spirit on hit)\b|\bfire rate\b(?! reduction)|\bspirit (?:damage|power)\b(?! reduction)/i]];
  function shopMatches(item,{color='',tier='',purpose=''}={}){
    const option=shopPurposeOptions.find(([id])=>id===purpose)||needPurposes.find(([id])=>id===purpose);
    return (!color||item.color===color)&&(!tier||item.tier===Number(tier))&&Boolean(option?.[2].test(item.tags||''));
  }
  // A lower-level choice is available only if the current item data contains a match.
  const shopAvailable=(list,filters)=>list.some(i=>shopMatches(i,filters));
  if(typeof module==='object'&&module.exports){module.exports={cleanExtras,backupEnvelope,backupCore,shopGroups,shopMatches,shopPurposeOptions,shopAvailable};return}
  const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;n.dataset.fx='ux';return n};
  const button=(txt,fn,cls='')=>{const b=el('button',cls,txt);b.type='button';b.onclick=fn;return b};
  const byId=id=>document.getElementById(id);
  // Local line glyphs inherit the theme; no icon fonts or image requests.
  function controlGlyph(control,path,label){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
    const line=document.createElementNS(svg.namespaceURI,'path');line.setAttribute('d',path);svg.append(line);
    control.replaceChildren(svg);if(label)control.append(el('span','',label));
  }
  const profileReturn=byId('profile').querySelector(':scope > [data-go="heroes"]');
  profileReturn.classList.add('ux-nav-return');
  controlGlyph(profileReturn,'M19 12H5m6-6-6 6 6 6','Hero browser');profileReturn.setAttribute('aria-label','Hero browser');
  // Styles are loaded once from fx/companion.css before rendering.
  // Shared native dialog: reusable, focus restoration, explicit close, no unsaved-form backdrop dismissal.
  function modal(id,title,build,opener=document.activeElement){
    let d=byId('ux-'+id);
    if(!d){d=el('dialog','ux-dialog');d.id='ux-'+id;d.setAttribute('aria-labelledby',d.id+'-title');document.body.append(d)}
    if(d.open)d.close();
    d.replaceChildren();
    const head=el('div','ux-dialog-head'),h=el('h2','',title);h.id=d.id+'-title';
    const close=button('',()=>d.close(),'ux-icon-control');close.setAttribute('aria-label','Close '+title);close.title='Close';controlGlyph(close,'m6 6 12 12M18 6 6 18');head.append(h,close);
    const body=el('div','ux-dialog-body'),footer=el('div','ux-dialog-footer');
    d.append(head,body,footer);
    d.onclose=()=>{if(opener?.isConnected&&!opener.closest('[hidden]'))opener.focus({preventScroll:true})};
    build(body,footer,d);
    
    d.showModal();d.scrollTop=0; // a reused dialog keeps its old scroll position
    (body.querySelector('input[type="search"]')||close).focus({preventScroll:true});artRefresh();
    return d;
  }
  const ux={};
  // Shared "Filter by need" buttons: the Items page and Quick Buy use the same list and control.
  ux.needs=[['defense','Resist damage','learn-bullet-resist'],['antiheal','Stop healing','antiheal'],['mobility','Move / escape','learn-stamina'],['cleanse','Remove debuffs','learn-cleanse'],['control','Control enemies','learn-stun'],['survival','Stay alive','learn-health'],['damage','More damage','fire'],['shred','Kill tanks','shred']];
  ux.shopMatches=shopMatches;
  ux.modal=modal; // shared dialog (same head, ✕ and footer as every other sheet)
  ux.needButton=(id,label,glyph,action)=>{
    const b=button(label,action,'lab-need');
    b.dataset.purpose=id;
    const icon=window.CompanionNativeUI?.icon(glyph,'native-filter-glyph');if(icon)b.prepend(icon);
    return b;
  };
  ux.exportData=()=>backupEnvelope(state,{matchBuild:window.companionMatchData?.backup()||{},quickBuy:window.companionMatchData?.backupQueue?.()||{},buildPlanner:window.CompanionBuildPlanner?.backup?.()||{},artwork:artOn,learning:window.companionLearning?.get()||'standard'});
  const knownItem=ref=>Boolean(findItem(ref));
  ux.validateBackup=raw=>backupCore(raw,validated,h=>H.has(h),knownItem);
  ux.restoreExtras=raw=>{
    if(raw.version===2)return;
    const x=cleanExtras(raw.extras,h=>H.has(h),knownItem);
    // Restore planner data first so a mounted planner re-renders with it.
    if(x.buildPlanner!==undefined)window.CompanionBuildPlanner?.restore?.(x.buildPlanner);
    window.companionMatchData?.set(x.matchBuild,x.quickBuy);artSet(x.artwork);window.companionLearning?.set(x.learning);
  };
  function settings(opener){
    modal('settings','Settings',(body,footer,d)=>{
      const row=(label,controls)=>{const r=el('div','ux-settings-row');r.append(el('strong','',label),controls);body.append(r)};
      const seg=(entries,value,change)=>{
        const g=el('div','ux-segments');for(const [v,label] of entries){const b=button(label,()=>{change(v);[...g.children].forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.value===v))) });b.dataset.value=v;b.setAttribute('aria-pressed',String(v===value));g.append(b)}return g
      };
      row('Theme',seg([['dark','Dark'],['light','Light']],state.theme,v=>{state.theme=v;applyTheme();persist()}));
      row('Explanations',seg(MODES.map(v=>[v,v[0].toUpperCase()+v.slice(1)]),window.companionLearning.get(),v=>window.companionLearning.set(v)));
      const artworkSwitch=button('',()=>{artSet(!artOn);artworkSwitch.setAttribute('aria-checked',String(artOn))},'ux-switch');artworkSwitch.setAttribute('role','switch');artworkSwitch.setAttribute('aria-label','Game artwork');artworkSwitch.setAttribute('aria-checked',String(artOn));row('Artwork',artworkSwitch);
      const motionSwitch=button('',()=>{state.reduceMotion=!state.reduceMotion;applyTheme();persist();motionSwitch.setAttribute('aria-checked',String(!!state.reduceMotion));window.dispatchEvent(new Event('companion-motion-change'))},'ux-switch');motionSwitch.setAttribute('role','switch');motionSwitch.setAttribute('aria-label','Reduce motion');motionSwitch.setAttribute('aria-checked',String(!!state.reduceMotion));row('Reduce motion',motionSwitch);
      window.CompanionHeroIntro?.settingsRow(row,button);
      window.CompanionSplash?.settingsRow(row,button);
      window.CompanionSounds?.settingsRow(row,button);
      body.append(el('h3','','Artwork and offline use'));
      const art=el('div','ux-setting-actions');art.append(button('Reload artwork',()=>byId('artRetry').click()),button('Save offline copy',()=>byId('artPack').click()));body.append(art);
      const artStatus=el('p','muted small',byId('artStatus').textContent);body.append(artStatus);
      body.append(el('h3','','Your saved data'));
      const data=el('div','ux-setting-actions');data.append(button('Export backup',()=>byId('exportData').click()),button('Import backup',()=>byId('importData').click()));body.append(data);
      const status=el('p','muted small',byId('storageStatus').textContent);status.setAttribute('role','status');const okStatus=()=>{status.hidden=/^Saved locally/.test(status.textContent)};okStatus();body.append(status);
      const obs=new MutationObserver(()=>{artStatus.textContent=byId('artStatus').textContent;status.textContent=byId('storageStatus').textContent;okStatus()});
      [byId('artStatus'),byId('storageStatus')].forEach(n=>obs.observe(n,{childList:true,subtree:true,characterData:true}));d.addEventListener('close',()=>obs.disconnect(),{once:true});
      body.append(el('p','muted small','Unofficial personal-use fan companion. Reference snapshot: December 7, 2026.'));
      const sources=el('div','ux-setting-actions');for(const [name,url] of [['Valve / Steam','https://store.steampowered.com/app/1422450/Deadlock/'],['Deadlock API','https://deadlock-api.com/'],['Deadlock Open Assets','https://0xthiagoamaral.github.io/deadlock-open-assets/']]){const a=el('a','',name);a.href=url;a.target='_blank';a.rel='noopener noreferrer';sources.append(a)}body.append(sources);
      footer.append(button('Done',()=>d.close(),'primary'));
    },opener)
  }
  function setSelect(select,value){
    const changed=select.value!==value;
    select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));
    if(changed&&(select.id==='compareA'||select.id==='compareB'))
      window.CompanionSounds?.compareVoice(byId('compareA').value,byId('compareB').value,value);
    if(select.id==='draftHero'||select.classList.contains('offer'))refreshArtPreviews();
  }
  function picker(kind,selected,callback,opener,title,clearLabel){
    const announceHero=kind==='hero'&&!opener?.closest('#compare');
    const choose=value=>{
      callback(value);
      if(announceHero&&value!==selected)
        window.CompanionSounds?.heroPick(value||selected,value?'select':'unselect');
    };
    modal('picker',title||('Choose '+kind),(body,footer,d)=>{
      const search=el('input');search.type='search';search.placeholder=kind==='hero'?'Search heroes':'Search items or effects';search.setAttribute('aria-label',search.placeholder);
      const grid=el('div','ux-picker-grid');let category='',tier='';if(kind!=='hero')body.append(search);if(kind==='item'){grid.classList.add('zip-item-picker');const group=(name,entries,change)=>{const row=el('div','ux-segments');row.setAttribute('role','group');row.setAttribute('aria-label',name);for(const [value,label] of entries){const b=button(label,()=>{change(value);for(const x of row.children)x.setAttribute('aria-pressed',String(x===b));draw()});b.setAttribute('aria-pressed',String(value===''));row.append(b)}body.append(row)};group('Item color',[['','All'],['Orange','Weapon'],['Green','Vitality'],['Purple','Spirit']],v=>category=v);group('Item tier',[['','All'],['1','T1'],['2','T2'],['3','T3'],['4','T4'],['5','Brawl']],v=>tier=v)}body.append(grid);
      // Heroes use the same tiles as the team picker: round portrait, name, a star on favorites,
      // favorites first.
      const favs=new Set(typeof state!=='undefined'&&Array.isArray(state.favorites)?state.favorites:[]);
      if(kind==='hero'){grid.className='ux-team-grid ux-hero-picker'}
      function draw(){
        let q=search.value.trim(),list=(kind==='hero'?heroes:items).filter(x=>matches(q,kind==='hero'?heroText(x):itemText(x)));
        if(kind==='hero')list=list.map((h,i)=>[h,i]).sort((a,b)=>(favs.has(b[0].id)-favs.has(a[0].id))||a[1]-b[1]).map(x=>x[0]);
        grid.replaceChildren();
        for(const x of list.filter(x=>kind!=='item'||((!category||x.color===category)&&(!tier||x.tier===Number(tier))))){const value=kind==='hero'?x.id:x.name,b=button('',()=>{d.close();choose(value)},'ux-pick');b.setAttribute('aria-pressed',String(value===selected));
          b.dataset.kind=kind;if(kind==='item'){b.dataset.color=x.color;b.dataset.itemTip=x.name;}
          if(kind==='hero'){b.classList.add('ux-team-pick');b.dataset.hero=x.id;b.innerHTML=heroArt(x)+'<span>'+esc(x.name)+'</span>'+(favs.has(x.id)?'<span class="ux-team-star" aria-hidden="true">★</span>':'');b.setAttribute('aria-label',x.name+', '+x.weaponClass+(favs.has(x.id)?', favorite':''));ux.heroPlate(b,x.id)}
          else b.innerHTML=itemArt(x)+'<span><strong>'+esc(x.name)+'</strong><small>'+esc(cats[colors.indexOf(x.color)]+' · '+(x.tier===5?'Brawl':'Tier '+x.tier))+'</small></span>';grid.append(b)}
        if(!grid.children.length)grid.append(el('p','muted','No matches.'));artRefresh()
      }
      search.oninput=draw;draw();
      // Enter picks the first match, so typing "wra" + Enter chooses Wraith.
      search.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing)return;const first=grid.querySelector('.ux-pick');if(first){e.preventDefault();first.click()}});
      if(kind==='item'||clearLabel)footer.append(button(clearLabel||'Clear selection',()=>{d.close();choose('')}));
      footer.append(button('Cancel',()=>d.close()));
    },opener)
  }
  function bindPicker(select,kind,after){
    if(!select||select.nextElementSibling?.classList.contains('ux-selection'))return;
    select.classList.add('ux-hidden');
    const b=button('',()=>picker(kind,select.value,v=>{setSelect(select,v);sync();after?.(v)},b,select.getAttribute('aria-label')||('Choose '+kind)),'ux-selection');
    b.dataset.uxFor=select.id;
    const sync=()=>{if(b.dataset.selected===select.value)return;b.dataset.selected=select.value;const x=kind==='hero'?H.get(select.value):I.get(select.value);if(kind==='item'){if(x)b.dataset.itemTip=x.name;else delete b.dataset.itemTip;}b.innerHTML=x?(kind==='hero'?heroArt(x):itemArt(x))+'<span>'+esc(x.name)+'</span>':'<span>Choose '+kind+'…</span>';b.setAttribute('aria-label',(x?x.name+', change ':'Choose ')+kind);artRefresh()};
    select.after(b);select.addEventListener('change',sync);sync();
    b.uxSync=sync;
  }
  function syncPickers(){document.querySelectorAll('.ux-selection').forEach(b=>b.uxSync?.())}
  function segments(select,labels){
    if(!select||select.nextElementSibling?.classList.contains('ux-segments'))return;
    const g=el('div','ux-segments');select.classList.add('ux-hidden');select.after(g);
    const sync=()=>[...g.children].forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===select.value)));
    for(const o of select.options){const b=button(labels?.[o.value]||o.textContent,()=>{setSelect(select,o.value);sync();if(select.id==='profileStyle')queueMicrotask(()=>document.querySelector('#profileStyle + .ux-segments button[aria-pressed="true"]')?.focus({preventScroll:true}))});b.dataset.value=o.value;g.append(b)}
    select.addEventListener('change',sync);sync();
  }
  // Compact card with direct Profile and Builds; quick view is optional.
  // Neutral editorial framing; the actual hero artwork supplies character color.
  function cardInk(){return '#bca477'}
  // Roster-specific artwork uses verified local card files, then the existing artwork fallbacks.
  const rosterPortraits=new Map(Object.entries({"Abrams":"../docs/wiki/art/game/heroes/abrams/card.png","Apollo":"../docs/wiki/art/game/heroes/apollo/card.png","Baba":"../docs/wiki/art/game/heroes/baba/card.png","Bebop":"../docs/wiki/art/game/heroes/bebop/card.png","Billy":"../docs/wiki/art/game/heroes/billy/card.png","Calico":"../docs/wiki/art/game/heroes/calico/card.png","Celeste":"../docs/wiki/art/game/heroes/celeste/card.png","Deadman Danny":"../docs/wiki/art/game/heroes/deadman-danny/card.png","Drifter":"../docs/wiki/art/game/heroes/drifter/card.png","Dynamo":"../docs/wiki/art/game/heroes/dynamo/card.png","Graves":"../docs/wiki/art/game/heroes/graves/card.png","Grey Talon":"../docs/wiki/art/game/heroes/grey-talon/card.png","Haze":"../docs/wiki/art/game/heroes/haze/card.png","Holliday":"../docs/wiki/art/game/heroes/holliday/card.png","Infernus":"../docs/wiki/art/game/heroes/infernus/card.png","Ivy":"../docs/wiki/art/game/heroes/ivy/card.png","Kelvin":"../docs/wiki/art/game/heroes/kelvin/card.png","Lady Geist":"../docs/wiki/art/game/heroes/lady-geist/card.png","Lash":"../docs/wiki/art/game/heroes/lash/card.png","McGinnis":"../docs/wiki/art/game/heroes/mcginnis/card.png","Mina":"../docs/wiki/art/game/heroes/mina/card.png","Mirage":"../docs/wiki/art/game/heroes/mirage/card.png","Mo & Krill":"../docs/wiki/art/game/heroes/mo-krill/card.png","Nurse Harrow":"../docs/wiki/art/game/heroes/nurse-harrow/card.png","Paige":"../docs/wiki/art/game/heroes/paige/card.png","Paradox":"../docs/wiki/art/game/heroes/paradox/card.png","Pocket":"../docs/wiki/art/game/heroes/pocket/card.png","Rat King":"../docs/wiki/art/game/heroes/rat-king/card.png","Rem":"../docs/wiki/art/game/heroes/rem/card.png","Seven":"../docs/wiki/art/game/heroes/seven/card.png","Shiv":"../docs/wiki/art/game/heroes/shiv/card.png","Silver":"../docs/wiki/art/game/heroes/silver/card.png","Sinclair":"../docs/wiki/art/game/heroes/sinclair/card.png","Solomon":"../docs/wiki/art/game/heroes/solomon/card.png","The Doorman":"../docs/wiki/art/game/heroes/the-doorman/card.png","Venator":"../docs/wiki/art/game/heroes/venator/card.png","Victor":"../docs/wiki/art/game/heroes/victor/card.png","Vindicta":"../docs/wiki/art/game/heroes/vindicta/card.png","Violet":"../docs/wiki/art/game/heroes/violet/card.png","Viscous":"../docs/wiki/art/game/heroes/viscous/card.png","Vyper":"../docs/wiki/art/game/heroes/vyper/card.png","Warden":"../docs/wiki/art/game/heroes/warden/card.png","Wraith":"../docs/wiki/art/game/heroes/wraith/card.png","Yamato":"../docs/wiki/art/game/heroes/yamato/card.png"}).map(([name,path])=>[artKey('hero',name),path]));
  const originalArtCandidates=artCandidates;
  artCandidates=function(k){
    if(!k.startsWith('roster:'))return originalArtCandidates(k);
    const key=k.slice(7), fallback=originalArtCandidates(key), local=rosterPortraits.get(key);
    // Embedded copies first (data: in the offline file, art/<hash> files in the web build), then the repository copy.
    return [...new Set([...fallback.filter(v=>v.startsWith('data:')||/^art\/[0-9a-f]{16}\./.test(v)), ...(artOn&&local?[local]:[]), ...fallback])];
  };
  const rosterInk={'single shots':'single','bursts':'burst','full auto':'auto','spread':'spread','beam':'beam','splash':'splash'};
  ux.heroTile=h=>{
    const gun=WF.profile(h);
    const handling=[gun?.fires||h.weaponClass,gun?.range?gun.range+' range':''].filter(Boolean);
    const playstyle=h.tags.slice(0,2);
    const fire=handling[0]||'',range=handling[1]||'';
    const roster=true;
    const strip=(kind,values)=>'<span class="ux-card-strip '+kind+'">'+values.map(v=>'<span class="ux-card-tag">'+esc(v)+'</span>').join('')+'</span>';
    const metadata=roster?'<span class="ux-stamps"><span class="ux-stamp '+(rosterInk[fire.toLowerCase()]||'')+'">'+esc(fire)+'</span>'+(range?'<span class="ux-stamp range">'+esc(range)+'</span>':'')+'</span><span class="ux-decoline">'+playstyle.map(v=>'<span>'+esc(v)+'</span>').join('<i aria-hidden="true">◆</i>')+'</span>':'<span class="ux-card-strips">'+strip('weapon-strip',handling)+strip('style-strip',playstyle)+'</span>';
    // Use the original image key and fallback; existing art loader handles all candidates.
    const portrait='<span class="hero-art ux-card-portrait"><span class="art-fallback" aria-hidden="true">'+esc(h.name[0])+'</span><img data-art="'+(roster?'roster:':'')+artKey('hero',h.name)+'" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"></span>';
    // Hero colour ring + edge like the hero pages; no Quick view / Quick Buy buttons, the card opens the hero (owner, 2026-12-21).
    const accent=/^#[0-9a-f]{6}$/i.test(h.accent||'')?';--hero-accent:'+h.accent:'';
    return '<article class="tile ux-hero'+(accent?' has-accent':'')+'" data-hero="'+esc(h.id)+'" style="--card-ink:'+cardInk(h.id)+accent+'"><button class="ux-hero-open" data-go="hero/'+esc(h.id)+'" aria-label="Open '+esc(h.name)+' profile"><span class="ux-card-stage">'+portrait+'<span class="ux-card-name">'+heroName(h)+'</span></span>'+metadata+'</button>'+star(h)+'<div class="ux-mix" role="img" title="'+esc('Suggested build mix: '+h.ratio.map((n,i)=>cats[i]+' '+n+'%').join(', '))+'" aria-label="'+esc(h.ratio.map((n,i)=>cats[i]+' '+n+'%').join(', '))+'">'+h.ratio.map((v,i)=>'<span class="'+colors[i].toLowerCase()+'" style="width:'+v+'%"></span>').join('')+'</div></article>';
  };
  function quick(h,opener){
    modal('quick',h.name,(body,footer)=>{
      const info=el('div','ux-quick-head');info.innerHTML=heroArt(h,true)+'<div><h3>'+esc(h.role)+'</h3><p class="muted">'+esc(h.weapon)+' · '+h.mag+' rounds</p></div>';body.append(info);
      const rest=el('div');rest.innerHTML=feelCard(h)+bar(h.ratio)+'<h3>Combat loop</h3><p>'+esc(h.loop)+'</p><h3>Abilities</h3>'+abilities(h);body.append(rest);
      footer.innerHTML='<button data-go="hero/'+esc(h.id)+'">Full profile</button><button data-go="hero/'+esc(h.id)+'/builds" class="primary">Quick Buy</button>';
      const actions=el('div','ux-quick-actions');actions.innerHTML='<button data-compare="'+esc(h.id)+'">Compare</button><button data-track="'+esc(h.id)+'">Log playtest</button>';body.append(actions);
    },opener)
  }
  const FILTER_IDS=['gun_fires','gun_range','tagFilter','viewFilter'];
  // Profile links can activate additional legacy filters; expose those while active so they can be cleared.
  const rosterFilterIds=()=>[...FILTER_IDS,...['weaponFilter','colorFilter',...GUN_IDS].filter(id=>!FILTER_IDS.includes(id)&&byId(id).value)];
  const fireFilter=byId('gun_fires');if(fireFilter){for(const o of [...fireFilter.options])if(['beam','splash'].includes(o.value.toLowerCase()))o.remove();fireFilter.add(new Option('Other','Other'))}
  // Keep all database-derived playstyle options; no allowlist can hide a hero's tag.
  for(const o of [...byId('viewFilter').options])if(o.value==='shortlist')o.remove();
  function filtered(h,overrideId,overrideValue){
    const v=id=>id===overrideId?overrideValue:byId(id).value;
    const q=byId('heroSearch').value,g=WF.profile(h),c=v('colorFilter'),view=v('viewFilter');
    return matches(q,heroText(h))&&(!v('weaponFilter')||h.weaponClass===v('weaponFilter'))&&(!v('tagFilter')||h.tags.includes(v('tagFilter')))&&(!c||h.ratio[cats.indexOf(c)]===Math.max(...h.ratio))&&(!view||view==='favorites'&&state.favorites.includes(h.id)||view==='shortlist'&&h.shortlist)&&WF.fields.every(f=>!v('gun_'+f.key)||(f.key==='fires'&&v('gun_fires')==='Other'?['beam','splash'].includes(String(g?.fires).toLowerCase()):g?.[f.key]===v('gun_'+f.key)));
  }
  function filterGroups(parent,ids,redraw){
    parent.replaceChildren();
    for(const id of ids){const sel=byId(id),group=el('div','ux-filter-block');group.append(el('h3','',sel.getAttribute('aria-label')));const row=el('div','ux-chip-row');
      for(const o of sel.options){const v=o.value,n=heroes.filter(h=>filtered(h,id,v)).length;const b=button('',()=>{setSelect(sel,v===sel.value?'':v);redraw()});
        b.textContent=(v?o.textContent:'Any')+' · '+n;b.setAttribute('aria-pressed',String(sel.value===v));row.append(b)}
      group.append(row);parent.append(group)
    }
  }
  // Gallery / Index lives in the Filters dialog (owner request 2026-12-16: nothing between Filters and the cards).
  function rosterLayoutGroup(parent,redraw){
    if(!ux.setRosterView)return;
    const mode=byId('heroes').dataset.labRoster||'gallery',group=el('div','ux-filter-block lab-roster-layout'),row=el('div','ux-chip-row');
    group.append(el('h3','','Layout'));
    for(const [v,label] of [['gallery','Gallery'],['index','Index']]){const b=button(label,()=>{ux.setRosterView(v);redraw()});b.dataset.view=v;b.setAttribute('aria-pressed',String(mode===v));row.append(b)}
    group.append(row);parent.prepend(group);
  }
  function openFilters(opener){
    modal('filters','Filter heroes',(body,footer,d)=>{
      const done=button('',()=>d.close(),'primary');
      const redraw=()=>{filterGroups(body,rosterFilterIds(),redraw);rosterLayoutGroup(body,redraw);done.textContent='Show '+heroes.filter(h=>filtered(h)).length+' heroes';ux.syncRosterMode()};
      footer.append(button('Reset',()=>{clearFilters();redraw()}),done);redraw()
    },opener)
  }
  // The roster exposes its filters only through the existing native dialog.
  // Preserve the entire playstyle line. Decorative rules yield first; only
  // shrink the type when the labels alone exceed the actual available width.
  // The same hero cards appear on Heroes and on Home ("Your heroes"); fit both.
  const rosterGrid=byId('heroGrid'),cardGrids=[rosterGrid,byId('homeHeroes')].filter(Boolean);
  function fitRosterDeco(){for(const g of cardGrids)fitDeco(g)}
  function fitDeco(grid){
    if(!grid?.clientWidth)return;
    const rows=[...grid.querySelectorAll('.ux-decoline')];
    for(const row of rows){row.style.removeProperty('font-size');row.removeAttribute('data-deco-compact')}
    const measurements=rows.map(row=>{
      const width=row.clientWidth,style=getComputedStyle(row);
      const textWidth=[...row.querySelectorAll(':scope > span')].reduce((sum,n)=>sum+n.getBoundingClientRect().width,0);
      const separator=row.querySelector(':scope > i'),sepStyle=separator&&getComputedStyle(separator);
      const separatorWidth=separator?separator.getBoundingClientRect().width+parseFloat(sepStyle.marginLeft)+parseFloat(sepStyle.marginRight):0;
      return {row,width,textWidth,separatorWidth,fontSize:parseFloat(style.fontSize)};
    });
    for(const {row,width,textWidth,separatorWidth,fontSize} of measurements){
      const available=width-separatorWidth;
      if(available-textWidth<16)row.setAttribute('data-deco-compact','');
      if(textWidth>available&&available>2){
        row.style.fontSize=(fontSize*(available-2)/textWidth)+'px';
        // Small-caps glyph metrics are not perfectly proportional to font size.
        // Re-measure after scaling and correct rounding/hinting overflow.
        for(let pass=0;pass<8;pass++){
          const actual=[...row.querySelectorAll(':scope > span')].reduce((sum,n)=>sum+n.getBoundingClientRect().width,0);
          if(actual<=available-1)break;
          const size=parseFloat(getComputedStyle(row).fontSize);
          row.style.fontSize=Math.max(1,Math.min(size-.5,size*(available-2)/actual))+'px';
        }
      }
    }
  }
  if(typeof ResizeObserver==='function'){
    const widths=new Map();
    const decoObserver=new ResizeObserver(entries=>{
      for(const e of entries){const g=e.target,width=g.clientWidth;if(width!==widths.get(g)){widths.set(g,width);fitDeco(g)}}
    });
    cardGrids.forEach(g=>decoObserver.observe(g));
  }
  byId('homeHeroes')&&new MutationObserver(()=>fitDeco(byId('homeHeroes'))).observe(byId('homeHeroes'),{childList:true});
  window.addEventListener('resize',fitRosterDeco,{passive:true});
  ux.syncRosterMode=()=>{
    const ids=rosterFilterIds().filter(id=>byId(id).value);
    byId('filterToggle').textContent='Filters'+(ids.length?' ('+ids.length+')':'');byId('filterToggle').setAttribute('aria-haspopup','dialog');byId('filterToggle').removeAttribute('aria-expanded');
    const active=byId('heroActive');
    active.classList.remove('ux-hidden');
    active.classList.add('ux-active','lab-active-filters');
    active.replaceChildren();
    active.hidden=!ids.length;
    for(const id of ids){
      const select=byId(id),label=select.selectedOptions[0]?.textContent||select.value;
      const chip=button(label+' ×',()=>{setSelect(select,'');ux.syncRosterMode();byId('filterToggle').focus({preventScroll:true})},'lab-filter-chip');
      chip.setAttribute('aria-label','Remove '+select.getAttribute('aria-label')+': '+label);
      active.append(chip);
    }
    if(ids.length>1)active.append(button('Reset filters',()=>{clearFilters();ux.syncRosterMode();byId('filterToggle').focus({preventScroll:true})},'lab-filter-reset'));
    fitRosterDeco();
  };
  ux.renderWeaponMode=()=>{renderHeroes();ux.syncRosterMode()};
  byId('filterToggle').onclick=()=>openFilters(byId('filterToggle'));
  byId('heroGrid')&&new MutationObserver(()=>ux.syncRosterMode()).observe(byId('heroGrid'),{childList:true});
  // Shop board: search and build-purpose filters share the same result set.
  const itemColor=byId('itemColor'),itemTier=byId('itemTier');
  let itemPurpose='';
  const itemFilter=button('Filters',()=>openItemFilters(),'ux-item-filter');
  itemFilter.id='itemFilterToggle';itemFilter.setAttribute('aria-haspopup','dialog');
  itemColor.classList.add('ux-hidden');itemTier.classList.add('ux-hidden');byId('clearItems').classList.add('ux-hidden');
  byId('itemSearch').after(itemFilter);
  const itemActive=el('div','ux-active lab-active-filters');itemActive.id='labItemActive';
  itemActive.hidden=true;itemFilter.closest('.filters').after(itemActive);
  const needsBar=el('div','lab-needs');needsBar.setAttribute('role','group');needsBar.setAttribute('aria-label','Find items by need');
  needsBar.append(el('span','lab-kicker','Filter by need'));
  const needButtons=[];
  for(const [id,label,glyph] of ux.needs){
    const b=ux.needButton(id,label,glyph,()=>{
      itemPurpose=itemPurpose===id?'':id;
      renderItems();
    });
    needButtons.push(b);needsBar.append(b);
  }
  itemFilter.closest('.stickyfilters').after(needsBar);
  const problemContext=el('div','lab-item-context');
  problemContext.setAttribute('role','status');problemContext.hidden=true;
  needsBar.after(problemContext);
  const clearItems=byId('clearItems'),originalClearItems=clearItems.onclick;
  clearItems.onclick=()=>{itemPurpose='';originalClearItems()};
  const itemResults=(filters,q=byId('itemSearch').value.trim())=>items.filter(i=>shopMatches(i,filters)&&matches(q,itemText(i)));
  const FILTER_ICONS={weapon:'learn-bullet',spirit:'learn-spirit',cooldown:'learn-cooldown',range:'learn-duration',healing:'learn-heal',lifesteal:'learn-lifesteal',survival:'learn-health',defense:'learn-bullet-resist',mobility:'learn-stamina',control:'learn-stun',shred:'shred',cleanse:'learn-cleanse',melee:'learn-melee'};
  const CATEGORY_ICONS={Orange:'learn-bullet',Green:'learn-health',Purple:'learn-spirit'};
  const itemColorOptions=[['','All categories'],['Orange','Weapon'],['Green','Vitality'],['Purple','Spirit']];
  const itemTierOptions=[['','All tiers'],['1','Tier 1'],['2','Tier 2'],['3','Tier 3'],['4','Tier 4'],['5','Brawl legendary']];
  function openItemFilters(){
    window.CompanionItemTips?.hide();
    modal('item-filters','Item filters',(body,footer,d)=>{
      let color=itemColor.value,tier=itemTier.value,purpose=itemPurpose;
      // Like the hero filters: each choice applies at once; the button just closes.
      const apply=button('',()=>d.close(),'primary');
      const updateCount=()=>{apply.textContent='Show '+itemResults({color,tier,purpose}).length+' items'};
      const tierAvailable=v=>!v||shopAvailable(items,{color,tier:v});
      const purposeAvailable=v=>!v||shopAvailable(items,{color,tier,purpose:v});
      function group(label,entries,get,set,available=()=>true){
        body.append(el('h3','',label));
        const g=el('div','ux-segments ux-item-filter-options');g.setAttribute('role','group');g.setAttribute('aria-label',label);
        for(const [v,title] of entries){
          const b=button(title,()=>{set(v);syncFilters()});
          b.dataset.value=v;
          // Every choice with a matching game icon gets one, so no row is half iconed.
          const key=label==='Build purpose'?(FILTER_ICONS[v]||v):label==='Category'?CATEGORY_ICONS[v]:'';
          const glyph=key&&window.CompanionNativeUI?.icon(key,'native-filter-glyph');
          if(glyph)b.prepend(glyph);
          g.append(b);
        }
        const refresh=()=>[...g.children].forEach(b=>{
          b.disabled=!available(b.dataset.value);
          b.setAttribute('aria-pressed',String(b.dataset.value===get()));
          b.title=b.disabled?'No matching items for the selected filters':'';
        });
        body.append(g);return refresh;
      }
      const syncColor=group('Category',itemColorOptions,()=>color,v=>color=v);
      const syncTier=group('Tier',itemTierOptions,()=>tier,v=>tier=v,tierAvailable);
      
      const syncPurpose=group('Build purpose',shopPurposeOptions.map(([id,label])=>[id,label]),()=>purpose,v=>purpose=v,purposeAvailable);
      function syncFilters(){
        if(!tierAvailable(tier))tier='';
        if(!purposeAvailable(purpose))purpose='';
        syncColor();syncTier();syncPurpose();updateCount();
        if(itemColor.value!==color||itemTier.value!==tier||itemPurpose!==purpose){itemColor.value=color;itemTier.value=tier;itemPurpose=purpose;renderItems()}
      }
      footer.append(button('Reset',()=>{color='';tier='';purpose='';syncFilters()}),apply);
      syncFilters();
    },itemFilter)
  }
  ux.shopTile=item=>{
    const tier=item.tier===5?'Brawl legendary':'Tier '+item.tier;
    const tile=el('button','ux-shop-tile');
    tile.type='button';tile.dataset.itemTip=item.name;tile.dataset.tipHover='off';tile.dataset.color=item.color;
    tile.setAttribute('aria-pressed','false');
    tile.setAttribute('aria-label',item.name+' · '+cats[colors.indexOf(item.color)]+' · '+tier);
    tile.innerHTML='<span class="ux-shop-mat">'+itemArt(item)+'<span class="ux-shop-num" aria-hidden="true">'+
      (item.tier===5?'L':'T'+item.tier)+'</span></span><span class="ux-shop-name">'+esc(item.name)+'</span>';
    return tile;
  };
  // The Items tab shop: one section per tier, Weapon / Vitality / Spirit columns of shop tiles.
  // Shared with the Build Planner; tile(item) can decorate each tile.
  ux.shopGrid=(grid,visible,tile=ux.shopTile)=>{
    grid.replaceChildren();
    for(const group of shopGroups(visible).filter(g=>g.columns.some(column=>column.items.length))){
      const section=el('section','ux-shop-tier');const tierHead=el('div','lab-tier-head');
      tierHead.append(el('h2','',group.tier===5?'Street Brawl legendary':'Tier '+group.tier));
      if(group.tier>=1&&group.tier<=4)tierHead.append(el('span','lab-tier-cost',[800,1600,3200,6400][group.tier-1].toLocaleString()+' souls'));
      section.append(tierHead);const row=el('div','ux-shop-row');section.append(row);
      for(const column of group.columns){const i=colors.indexOf(column.color),col=el('div','ux-shop-col');col.dataset.color=column.color;col.style.setProperty('--ux-color','var(--'+column.color.toLowerCase()+')');col.append(el('h3','',cats[i]));const tiles=el('div','ux-shop-items');
        for(const item of column.items)tiles.append(tile(item));
        if(!column.items.length)tiles.append(el('span','muted small','No items'));col.append(tiles);row.append(col)
      }
      grid.append(section)
    }
    return grid;
  };
  ux.renderItems=()=>{
    const q=byId('itemSearch').value.trim(),c=byId('itemColor').value,t=byId('itemTier').value;
    const grid=byId('itemGrid');grid.classList.add('ux-shop');grid.dataset.color=c||'';
    const visible=itemResults({color:c,tier:t,purpose:itemPurpose},q);
    byId('itemCount').textContent=visible.length+' of '+items.length;
    const activeCount=Number(Boolean(c))+Number(Boolean(t))+Number(Boolean(itemPurpose));
    itemFilter.textContent='Filters'+(activeCount?' ('+activeCount+')':'');
    itemActive.replaceChildren();itemActive.hidden=!activeCount;
    const selections=[
      [c,itemColorOptions.find(([v])=>v===c)?.[1],()=>{itemColor.value=''}],
      [t,itemTierOptions.find(([v])=>v===t)?.[1],()=>{itemTier.value=''}],
      [itemPurpose,shopPurposeOptions.find(([v])=>v===itemPurpose)?.[1],()=>{itemPurpose=''}]
    ];
    for(const [value,label,remove] of selections)if(value){
      const chip=button(label+' ×',()=>{remove();renderItems();itemFilter.focus({preventScroll:true})},'lab-filter-chip');
      chip.setAttribute('aria-label','Remove filter: '+label);itemActive.append(chip);
    }
    if(activeCount>1)itemActive.append(button('Reset filters',()=>{itemColor.value='';itemTier.value='';itemPurpose='';renderItems();itemFilter.focus({preventScroll:true})},'lab-filter-reset'));
    for(const b of needButtons){
      const id=b.dataset.purpose;
      b.setAttribute('aria-pressed',String(itemPurpose===id));
      b.disabled=!shopAvailable(items,{color:c,tier:t,purpose:id});
      b.title=b.disabled?'No matching items in the selected category and tier':'';
    }
    // A need filter keeps the same icon cards (owner rule 2026-12-15): no wide rows with descriptions,
    // no extra heading; the filter chip and the "n of 173" count already say what is shown.
    grid.classList.remove('lab-problem-view');grid.classList.toggle('is-need',Boolean(itemPurpose));
    problemContext.hidden=true;problemContext.replaceChildren();
    ux.shopGrid(grid,visible);
    if(!visible.length){
      const empty=el('div','lab-empty');
      empty.append(el('strong','','No matching items'),el('p','muted','Try another search or remove the selected filters.'));
      empty.append(button('Clear search and filters',()=>{byId('itemSearch').value='';itemColor.value='';itemTier.value='';itemPurpose='';renderItems();byId('itemSearch').focus()},'primary'));
      grid.prepend(empty);
    }
    artRefresh()
  };
  // Compare aligned rows, no inferred winners.
  // Tapping a row icon opens its tooltip (phones have no hover).
  byId('compare')?.addEventListener('click',e=>{const b=e.target.closest?.('button.ux-cmp-label');if(b)window.CompanionItemTips?.activate(b)});
  ux.compare=()=>{
    const a=H.get(byId('compareA').value),b=H.get(byId('compareB').value);if(!a||!b)return;
    // Row labels are in-game icons (owner request 2026-12-15); the word stays for screen readers and as a tooltip.
    const CMP_ICONS={Role:'nav-learn',Style:'cmp-style',Fires:'cmp-fires',Range:'cmp-range',Gun:'cmp-gun',Class:'cmp-class',Magazine:'ammo',Burst:'cmp-burst',RPM:'fire',Rhythm:'cmp-rhythm','Build mix':'nav-graph',Abilities:'cmp-spirit','Build starters':'nav-build'};
    // Each icon opens the app's shared hover/tap tooltip (item-tooltips.js) naming the row, nothing more (owner request 2026-12-15).
    const CMP_WHAT={Fires:'Fire mode',Burst:'Burst size',RPM:'Fire rate (RPM)',Class:'Weapon class',Magazine:'Magazine size'};
    const label=name=>{if(name==='Hero'||name==='Profile')return '<span class="ux-cmp-word">'+esc(name)+'</span>';const g=CMP_ICONS[name]&&window.CompanionNativeUI?.icon(CMP_ICONS[name],'ux-cmp-icon');return g?'<button type="button" class="ux-cmp-label" data-ability-tip="'+esc(CMP_WHAT[name]||name)+'" data-ability-slot="">'+g.outerHTML+'<span class="ux-cmp-word">'+esc(name)+'</span></button>':esc(name)};
    const row=(name,left,right)=>'<tr><td>'+left+'</td><th scope="row">'+label(name)+'</th><td>'+right+'</td></tr>';
    const title=h=>heroArt(h,true)+'<h3>'+esc(h.name)+'</h3>';
    // Plain text like every other row (the face-off above carries the art).
    const stamp=(h,k)=>{const v=WF.profile(h)?.[k];return v?esc(v)+(k==='range'?' range':''):'—'};
    const val=(h,k)=>esc(h[k]??'—');
    // Numbers both heroes have get a bar growing out from the middle, scaled to the larger value.
    const num=(h,k)=>{const v=Number(h[k]);return Number.isFinite(v)&&v>0?v:null};
    const barred=(h,k,other)=>{const v=num(h,k),o=num(other,k);if(v===null||o===null)return val(h,k);return val(h,k)+'<span class="ux-cmp-bar" aria-hidden="true"><i style="width:'+(v/Math.max(v,o)*100).toFixed(1)+'%"></i></span>'};
    // One row per ability pair so both heroes' abilities line up side by side (owner request 2026-12-15).
    const abilityRows=(a,b)=>{const split=h=>abilities(h).split('<div class="ability">').slice(1).map(x=>'<div class="ability">'+x),A=split(a),B=split(b);
      return Array.from({length:Math.max(A.length,B.length)},(_,i)=>'<tr class="ux-cmp-ability'+(i?'':' is-first')+'"><td>'+(A[i]||'')+'</td><th scope="row"'+(i?' aria-label="Ability '+(i+1)+'"':'')+'>'+(i?'':label('Abilities'))+'</th><td>'+(B[i]||'')+'</td></tr>').join('')};
    const body=row('Hero',title(a),title(b))+row('Role',esc(a.role),esc(b.role))+row('Style',esc(a.tags.join(' ◆ ')),esc(b.tags.join(' ◆ ')))+row('Fires',stamp(a,'fires'),stamp(b,'fires'))+row('Range',stamp(a,'range'),stamp(b,'range'))+[['Gun','weapon'],['Class','weaponClass']].map(([label,k])=>row(label,val(a,k),val(b,k))).join('')+[['Magazine','mag'],['Burst','burst'],['RPM','rpm']].map(([label,k])=>row(label,barred(a,k,b),barred(b,k,a))).join('')+row('Rhythm',esc(WF.profile(a)?.rhythm||'—'),esc(WF.profile(b)?.rhythm||'—'))+
      row('Build mix',bar(a.ratio),bar(b.ratio))+abilityRows(a,b)+row('Build starters',a.stages[0].items.map(itemButton).join(''),b.stages[0].items.map(itemButton).join(''))+row('Profile','<button data-go="hero/'+esc(a.id)+'">Full profile</button><button data-go="hero/'+esc(a.id)+'/builds">Quick Buy</button>','<button data-go="hero/'+esc(b.id)+'">Full profile</button><button data-go="hero/'+esc(b.id)+'/builds">Quick Buy</button>');
    byId('compareResult').innerHTML='<div class="panel lab-compare-panel"><table class="ux-compare-table"><tbody>'+body+'</tbody></table></div>';artRefresh()
  };
  // Playtest input stays in its original form for compatibility and offline export.
  const originalTrial=byId('saveTrial').closest('.panel');originalTrial.classList.add('ux-playtest-original');
  const log=button('+ Log playtest',()=>ux.openPlaytest(log),'primary ux-log');originalTrial.before(log);
  ux.openPlaytest=(opener=document.activeElement)=>{
    modal('playtest','Log playtest',(body,footer,d)=>{
      let selected=byId('trackHero').value,ratings=Array(5).fill(null);
      const selectedButton=button('',()=>picker('hero',selected,v=>{selected=v;drawHero()},selectedButton),'ux-selection');
      const drawHero=()=>{const h=H.get(selected);delete selectedButton.dataset.plate;selectedButton.classList.remove('lab-plate','has-mark');selectedButton.innerHTML=heroArt(h)+'<span>'+esc(h.name)+'</span>';ux.heroPlate(selectedButton,h.id);artRefresh()};body.append(selectedButton);drawHero();
      const save=button('Save playtest',()=>{
        if(ratings.some(v=>v===null))return;
        byId('trackHero').value=selected;ratings.forEach((v,i)=>{byId('r'+i).value=v;byId('o'+i).textContent=v});byId('notes').value=notes.value;byId('saveTrial').click();d.close()
      },'primary');save.disabled=true;
      const rated=el('p','lab-rating-progress','0 of '+dimensions.length+' ratings complete');
      rated.setAttribute('role','status');body.append(rated);
      dimensions.forEach((name,i)=>{const r=el('div','ux-rating-row');r.append(el('strong','',name));const g=el('div','ux-segments');for(let v=1;v<=10;v++){const b=button(String(v),()=>{ratings[i]=v;[...g.children].forEach((x,j)=>x.setAttribute('aria-pressed',String(j+1===v)));save.disabled=ratings.some(x=>x===null);rated.textContent=ratings.filter(x=>x!==null).length+' of '+dimensions.length+' ratings complete'});b.setAttribute('aria-pressed','false');g.append(b)}r.append(g);body.append(r)});
      const notes=el('textarea');notes.placeholder='Optional match notes';notes.setAttribute('aria-label','Match notes');body.append(notes);footer.append(button('Cancel',()=>d.close()),save)
    },opener)
  };
  // Grouped global search with meaningful match reasons and keyboard navigation.
  let lastQuery='',expanded=new Set();
  const searchInput=byId('globalSearch'),searchRoot=byId('globalResults'),searchDialog=byId('globalDialog');
  function rememberSearch(q){if(!q)return;state.recentSearches=[q.slice(0,120),...(state.recentSearches||[]).filter(x=>x!==q)].slice(0,6);persist()}
  // Players type the same idea many ways; fold them into the words the item data uses.
  ux.searchQuery=q=>String(q).replace(/\banti[\s-]?heal(?:ing)?\b/gi,'anti heal').replace(/\bstop(?:s|ping)? heal(?:ing)?\b/gi,'anti heal').replace(/\bheal(?:ing)? reduction\b/gi,'anti heal').replace(/\blife[\s-]steal\b/gi,'lifesteal');
  ux.search=()=>{
    const raw=searchInput.value.trim(),q=ux.searchQuery(raw);
    if(lastQuery!==q){lastQuery=q;expanded=new Set()}
    searchRoot.replaceChildren();
    if(!raw){
      if(state.recentSearches?.length){
        const recent=el('div','ux-chip-row');recent.append(el('strong','','Recent searches'));
        for(const term of state.recentSearches)recent.append(button(term,()=>{searchInput.value=term;ux.search();searchInput.focus()}));
        searchRoot.append(recent)
      }
      return
    }
    const heroResults=heroes.filter(h=>matches(q,heroText(h))).map(h=>{const ability=h.abilities.find(a=>matches(q,a.name+' '+a.effect));const reason=matches(q,h.name)?h.weaponClass:ability?'Ability: '+ability.name+' — '+ability.effect:matches(q,h.weapon+' '+h.weaponClass)?h.weaponClass:matches(q,h.role+' '+h.tags.join(' '))?h.role:'Matches hero notes or suggested items';return {name:h.name,reason,art:heroArt(h),go:'hero/'+h.id}});
    const itemResults=items.filter(i=>matches(q,itemText(i))).map(i=>({name:i.name,reason:i.effect,art:itemArt(i),item:i.name}));
    const abilityResults=heroes.flatMap(h=>h.abilities.filter(a=>matches(q,a.name+' '+a.effect)).map(a=>({name:a.name,reason:h.name+' — '+a.effect,art:heroArt(h),go:'hero/'+h.id+'/abilities'})));
    const guideResults=chapters.filter(c=>matches(q,c.textContent)).map(c=>({name:c.querySelector('summary>span:last-child')?.textContent.trim()||c.querySelector('summary').textContent.trim(),reason:'Matching guide chapter',go:'learn/'+c.id}));
    const termResults=(window.companionLearning?.search(q)||[]).map(t=>({name:t.name,reason:t.description,term:t.name}));
    // Name matches first: exact, then starts-with, then a word starting with it, then name contains it.
    const nameScore=n=>{const a=String(n).toLowerCase(),t=q.toLowerCase();return a===t?4:a.startsWith(t)?3:a.split(/[^a-z0-9']+/).some(w=>w.startsWith(t))?2:a.includes(t)?1:0};
    const rank=list=>list.map((r,i)=>[r,i,nameScore(r.name)]).sort((x,y)=>y[2]-x[2]||x[1]-y[1]).map(x=>x[0]);
    const heroRank=list=>rank(list).sort((a,b)=>Number(a.reason==='Matches hero notes or suggested items')-Number(b.reason==='Matches hero notes or suggested items'));
    // With no name match, Items lead: mid-match, a typed need ("anti heal") is looking for something to buy.
    const groups=[['Items',rank(itemResults)],['Heroes',heroRank(heroResults)],['Abilities',rank(abilityResults)],['Guide',guideResults],['Glossary',termResults]]
      // The group holding the best name match leads (typing "healb" puts Items above Heroes); ties keep the usual order.
      .map((g,i)=>[g,i,g[1].length?nameScore(g[1][0].name):0]).sort((x,y)=>y[2]-x[2]||x[1]-y[1]).map(x=>x[0]);
    for(const [name,results] of groups){
      if(!results.length)continue;
      const section=el('section','ux-search-group');section.append(el('h3','',name+' · '+results.length));
      const list=expanded.has(name)?results:results.slice(0,5);
      for(const r of list){
        const b=button('',()=>{rememberSearch(q);if(r.term){searchDialog.close();window.companionLearning.openTerm(r.term,matchMedia('(max-width:760px)').matches?more:byId('globalButton'))}else if(r.item){if(!window.CompanionItemTips){searchDialog.close();openItem(r.item)}}else go(r.go)},'ux-search-result');
        if(r.item)b.dataset.item=r.item;
        b.innerHTML=(r.art||'')+'<span><strong>'+esc(r.name)+'</strong><small>'+esc(r.reason)+'</small></span>';
        const mine=state.recent?.[0]&&H.has(state.recent[0])?H.get(state.recent[0]):null;
        if(r.item&&mine&&window.CompanionQuickBuy?.buyNext){
          // One tap from search into your build: make it the next buy and go back to Quick Buy.
          const row=el('div','lab-search-row'),act=button('Buy next',()=>{rememberSearch(q);if(!window.CompanionQuickBuy.buyNext(mine,r.item))return;searchDialog.close();go('hero/'+mine.id+'/builds');window.dcToast?.({key:'buynext',title:r.item,sub:'Next buy for '+mine.name,icon:'›'})},'lab-search-buy');
          act.setAttribute('aria-label','Make '+r.item+' '+mine.name+'’s next buy');row.append(b,act);section.append(row)
        }else section.append(b)
      }
      if(results.length>5){const more=button(expanded.has(name)?'Show fewer':'Show all '+results.length,()=>{if(expanded.has(name))expanded.delete(name);else expanded.add(name);ux.search();[...searchRoot.querySelectorAll('.ux-search-group')].find(g=>g.querySelector('h3').textContent.startsWith(name+' ·'))?.querySelector('.ux-search-result')?.focus()});section.append(more)}
      searchRoot.append(section)
    }
    if(!searchRoot.children.length)searchRoot.append(el('p','muted','No matching results.'));
    artRefresh()
  };
  searchDialog.addEventListener('keydown',e=>{
    if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
    const rows=[...searchRoot.querySelectorAll('.ux-search-result')];if(!rows.length)return;
    const i=rows.indexOf(document.activeElement);e.preventDefault();rows[i<0?(e.key==='ArrowDown'?0:rows.length-1):(i+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length].focus()
  });
  searchDialog.addEventListener('cancel',e=>{if(searchInput.value){e.preventDefault();searchInput.value='';ux.search();searchInput.focus()}});
  // A compact mobile navigation bar retains every desktop route via More (Compare, Playtests, Learn).
  const mobileNav=el('nav','ux-mobile-nav');mobileNav.setAttribute('aria-label','Mobile navigation');
  for(const [id,label,icon] of [['home','Home','⌂'],['heroes','Heroes','◈'],['items','Items','▦'],['team','Team','⚔']]){
    const a=el('a');a.href='#'+id;a.dataset.nav=id;const i=el('span','',icon);i.setAttribute('aria-hidden','true');a.append(i,document.createTextNode(label));mobileNav.append(a)
  }
  let searchReturn=null;
  // Phone bar is exactly Home, Heroes, Items, Team, More (owner decision 2026-12-14); Search lives in More.
  const more=button('More',()=>modal('more','More tools',(body,footer,d)=>{
    for(const [id,label] of [['tracker','Playtests'],['learn','Learn']]){
      const entry=button(label,()=>{d.close();go(id)},'ux-selection');
      // Same picture as this page's sidebar entry: a game glyph, or the sidebar's game art.
      const glyph=window.CompanionNativeUI?.navigationIcon(id)||byId('nav').querySelector('a[data-nav="'+id+'"] .ux-nav-art')?.cloneNode(true);
      if(glyph)entry.prepend(glyph);
      body.append(entry);
    }
    {const tools=[['search',button('Search',()=>{d.close();searchReturn=more;byId('globalButton').click()},'ux-selection')],['glossary',button('Glossary',()=>{d.close();window.companionLearning.open(more)},'ux-selection')],['settings',button('Settings',()=>{d.close();settings(more)},'ux-selection')]];
      // Same icon treatment as the route entries above, so every row in this sheet looks alike.
      for(const [id,b] of tools){const g=window.CompanionNativeUI?.navigationIcon(id);if(g)b.prepend(g);body.append(b)}}footer.append(button('Done',()=>d.close()))
  },more));
  more.classList.add('lab-more');more.prepend(el('span','','⋯'));mobileNav.append(more);document.body.append(mobileNav);
  // Items and the Build planner share one place (owner decision 2026-12-14): an Explore | Build
  // switch (the app's .ux-segments control) at the top of both pages; the phone bar keeps Items.
  // Same pattern for Heroes and Compare: Explore | Compare.
  // Items, Build planner and Quick Buy are one place: Explore | Build | Quick Buy (owner decision 2026-12-14).
  // 2026-12-16 (owner decision): the Build planner moved to each hero's Build tab; Items is browsing
  // only and has no switch. Heroes and Compare keep Explore | Compare.
  const PAIRS={heroes:['Heroes',[['heroes','Explore'],['compare','Compare']]],compare:['Heroes',[['heroes','Explore'],['compare','Compare']]]};
  function itemsSwitch(on){
    const [name,opts]=PAIRS[on];const row=el('div','ux-segments lab-items-switch');row.setAttribute('role','group');row.setAttribute('aria-label',name);
    for(const [id,label] of opts){
      const b=button(label,()=>{
        go(id)});
      b.setAttribute('aria-pressed',String(id===on));row.append(b)}
    return row}
  function syncItemsSwitch(){
    for(const id of Object.keys(PAIRS)){const pg=byId(id);if(!pg||pg.querySelector('.lab-items-switch'))continue;
      const t=pg.querySelector('h1');if(!t)continue;(t.closest('.page-title,header')||t).after(itemsSwitch(id))}}
  ux.syncItemsSwitch=syncItemsSwitch;ux.itemsSwitch=itemsSwitch;
  function syncMobile(){syncItemsSwitch();const page=document.querySelector('.page:not([hidden])')?.id;more.setAttribute('aria-pressed',String(['tracker','learn'].includes(page)));for(const a of mobileNav.querySelectorAll('[data-nav]')){if(a.dataset.nav===(page==='profile'?'heroes':page==='compare'?'heroes':page))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}}
  // Guide progress shares the existing version-2 core state, so backups include it.
  const currentLesson=()=>window.CompanionHandbook?window.CompanionHandbook.current():state.lastChapter;
  const continueReading=button('',()=>go('learn/'+currentLesson()),'ux-continue');continueReading.hidden=true;
  byId('recent').after(continueReading);
  function syncReading(){const c=byId(currentLesson()||'');continueReading.hidden=!c;if(c)continueReading.textContent='Continue reading: '+(c.querySelector('summary>span:last-child')?.textContent.trim()||c.querySelector('summary').textContent.trim())}
  ux.syncReading=syncReading;
  // One tap back to the build you were using (same control as "Continue reading").
  // Your hero, not an enemy you just looked up.
  // These buttons ask for the content, so land on it rather than on the hero's poster (playtest 2026-12-24).
  // The slim hero bar covers the page's own tabs once the poster is gone, so line the two up.
  ux.goTo=path=>{go(path);setTimeout(()=>{const t=document.querySelector('#profile .tabbar');if(t&&(innerWidth>760||!/\/builds$/.test(path))&&t.getBoundingClientRect().top>innerHeight/2)window.scrollTo({top:scrollY+t.getBoundingClientRect().bottom-(ux.heroSticky?.measure?.()||0),behavior:'instant'})},350)};
  const resumeId=()=>window.CompanionVersus?.me()?.id;
  const resumeHome=button('',()=>ux.goTo('hero/'+resumeId()+'/builds'),'ux-continue lab-resume'),resumeHeroes=button('',()=>ux.goTo('hero/'+resumeId()+'/builds'),'ux-continue lab-resume');
  function syncResume(){
    // Home's banner is built by a later script, so place the buttons lazily.
    if(!resumeHome.isConnected)document.querySelector('#home .lab-dispatch')?.after(resumeHome);
    if(!resumeHeroes.isConnected)document.querySelector('#heroes .page-title')?.after(resumeHeroes);
    const id=resumeId(),h=id?H.get(id):null;for(const b of [resumeHome,resumeHeroes]){b.hidden=!h;if(h){b.textContent='Back to '+h.name+'’s Quick Buy';b.setAttribute('aria-label','Back to '+h.name+'’s Quick Buy')}}}
  ux.syncResume=syncResume;
  // Quick Buy in the main navigation (sidebar and phone dock): your current hero's build, one tap from anywhere.
  const qbLinks=[];
  function qbLink(){const a=el('a','has-art lab-nav-qb');a.dataset.nav='quickbuy';const art=el('span','ux-nav-art is-minimap lab-nav-qb-art');art.setAttribute('aria-hidden','true');a.append(art,document.createTextNode('Quick Buy'));qbLinks.push([a,art]);return a}
  // Quick Buy has no nav entry of its own (owner decision 2026-12-14): it lives under the Build planner
  // ("Open Quick Buy"), on the hero page tab, and Home's "Back to … Quick Buy".
  function syncQuickBuy(){
    const id=state.recent?.[0],h=id&&H.has(id)?H.get(id):null;
    const on=!byId('profile').hidden&&typeof profileTab!=='undefined'&&profileTab==='builds';
    // The sidebar is regrouped by another layer after start-up; keep Quick Buy first under Tools.
    {const side=qbLinks[0]?.[0],planner=byId('nav').querySelector('a[data-nav="builder"]');if(side&&planner&&side.nextElementSibling!==planner)planner.before(side)}
    for(const [a,art] of qbLinks){
      a.hidden=!h;if(!h)continue;
      a.href='#hero/'+h.id+'/builds';a.setAttribute('aria-label',h.name+'’s Quick Buy');
      if(!art.isConnected)a.prepend(art);
      if(art.dataset.hero!==h.id){
        // Same minimap art as the Heroes entry, so the two read as a pair.
        const src=(typeof artCandidates==='function'&&typeof artNorm==='function')?artCandidates('hero-minimap:'+artNorm(h.name)).find(Boolean):null;
        if(src){art.dataset.hero=h.id;const img=el('img');img.alt='';img.decoding='async';img.referrerPolicy='no-referrer';img.src=src;art.replaceChildren(img)}else{art.dataset.hero=h.id;art.innerHTML=heroArt(h)}
      }
      if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    }
    artRefresh();
  }
  ux.syncQuickBuy=syncQuickBuy;
  // Hero name plate (owner choice): wherever you choose a hero or see the one you picked, the button
  // becomes the hero's game background, name logo and a close-up of their head. Everything else in
  // the button (star, order, Suggested, rating) stays; the name stays for screen readers.
  ux.heroPlate=(b,id)=>{
    const L=window.CompanionHeroIntro?.layers;if(!b||!id||typeof L!=='function')return;
    L(id).then(a=>{
      if(!a||!b.isConnected||b.dataset.plate===id)return;
      b.dataset.plate=id;b.classList.add('lab-plate');{const hue=H.get(id)?.accent;if(/^#[0-9a-f]{6}$/i.test(hue||''))b.style.setProperty('--plate-hue',hue)}
      if(a.scene)b.style.setProperty('--plate-scene','url("'+a.scene+'")');
      b.querySelectorAll(':scope>.lab-plate-closeup,:scope>.lab-plate-mark').forEach(x=>x.remove());
      if(a.figure&&a.head){const f=el('span','lab-plate-closeup'),i=el('img');f.setAttribute('aria-hidden','true');i.alt='';i.src=a.figure;i.decoding='async';
        f.style.setProperty('--hx',a.head[0]);f.style.setProperty('--hy',a.head[1]);f.style.setProperty('--hs',a.head[2]);f.append(i);b.append(f)}
      const name=[...b.children].find(x=>x.tagName==='SPAN'&&x.textContent.trim()===H.get(id)?.name);
      name?.classList.add('lab-plate-name');
      if(a.mark){const i=el('img','lab-plate-mark');i.alt='';i.src=a.mark;i.setAttribute('aria-hidden','true');b.classList.add('has-mark');(name||b.firstChild)?.after?.(i)||b.prepend(i)}
      // Hero chooser: the game's role tags as small stickers under the name logo, in the hero's colour.
      const look=window.CompanionHeroSplash,h=H.get(id);
      b.querySelector(':scope>.dc-stickers')?.remove();
      if(look&&h&&b.closest('.ux-hero-picker')){const tags=look.stickers(h);if(tags){tags.removeAttribute('role');tags.removeAttribute('aria-label');tags.setAttribute('aria-hidden','true');look.paintAccent(b,h);b.classList.add('has-tags');(b.querySelector(':scope>.lab-plate-mark')||name)?.after(tags)}}
    }).catch(()=>{});
  };
  // One name for the in-match build everywhere: the hero tab reads "Quick Buy" like the nav and the card.
  {const pc=byId('profileContent');if(pc){const name=()=>{const t=pc.querySelector('[data-tab="builds"]');if(t&&t.textContent!=='Quick Buy')t.textContent='Quick Buy'};new MutationObserver(name).observe(pc,{childList:true});name()}}
  // Watch for the late sidebar regroup so Quick Buy never ends up above Browse.
  new MutationObserver(()=>{const side=qbLinks[0]?.[0],planner=byId('nav').querySelector('a[data-nav="builder"]');if(side&&planner&&side.nextElementSibling!==planner)planner.before(side)}).observe(byId('nav'),{childList:true});
  // Sticky hero bar (owner choice 2026-12-16): once the portrait card scrolls away, a slim name-plate
  // banner (the shared heroPlate) with the four hero tabs sticks to the top on every hero tab.
  // Its tab buttons are real [data-tab] buttons, so the app's own tab handler does the switching.
  // One IntersectionObserver, no scroll listeners. Lives after #profileContent so $('[data-tab]') finds the page's own tabs first.
  {const prof=byId('profile'),pc=byId('profileContent');
   if(prof&&pc&&'IntersectionObserver' in window){
    const bar=el('div','lab-hero-sticky');bar.setAttribute('aria-label','Hero');bar.inert=true;
    const tabs=el('div','tabbar lab-hero-sticky-tabs');tabs.setAttribute('aria-label','Hero sections');
    let hero='',watched=null,shown=false;
    const place=()=>{const r=prof.getBoundingClientRect(),cs=getComputedStyle(prof);const l=r.left+parseFloat(cs.paddingLeft),w=r.width-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);bar.style.left=l+'px';bar.style.width=w+'px';
      document.documentElement.style.setProperty('--hero-sticky-h',shown?bar.offsetHeight+'px':'0px')};
    const show=on=>{if(on===shown)return;shown=on;bar.classList.toggle('is-on',on);bar.inert=!on;place()};
    // Show as soon as the card starts scrolling off the top (5%), not only when it is fully gone:
    // on big monitors most tabs are too short to scroll the whole card away (owner report 2026-12-17).
    // The hero poster is taller than the screen and already holds the same options, so with it the bar
    // waits until the poster has almost left the screen (owner report 2026-12-21).
    const io=new IntersectionObserver(es=>{for(const e of es)if(e.target===watched)show((e.target.classList.contains('hp-poster')?e.boundingClientRect.bottom<120:e.boundingClientRect.top<0&&e.intersectionRatio<0.95)&&!prof.hidden)},{threshold:[0,.02,.05,.1,.15,.2,.4,.6,.8,.9,.95,1]});
    function sync(){
      if(!bar.isConnected)prof.append(bar);
      const h=typeof currentHero!=='undefined'?currentHero:null;if(!h||prof.hidden){show(false);return}
      if(hero!==h.id){hero=h.id;const b=button('',()=>ux.pickHero(h.id,b,id=>{if(id&&id!==h.id)go('hero/'+id+'/'+profileTab)},'Choose hero'),'ux-selection lab-bp-choice lab-hero-sticky-plate');
        b.innerHTML=heroArt(h)+'<span class="lab-bp-name">'+esc(h.name)+'</span>';b.setAttribute('aria-label',h.name+', change hero');
        bar.replaceChildren(b,tabs)}
      {const b=bar.firstElementChild;if(b&&!b.classList.contains('lab-plate'))ux.heroPlate(b,h.id)} // retried until the hero art layers have loaded
      const real=pc.querySelector(':scope>.tabbar');
      if(real)tabs.replaceChildren(...[...real.querySelectorAll('[data-tab]')].map(t=>{const c=el('button','',t.textContent);c.type='button';c.dataset.tab=t.dataset.tab;c.setAttribute('aria-pressed',t.getAttribute('aria-pressed'));return c}));
      // The hero poster (hero-poster.js), when shown, stands in for the card.
      const head=pc.querySelector(':scope>.hp-poster')||pc.querySelector(':scope>.profile-head');if(head!==watched){if(watched)io.unobserve(watched);watched=head;if(head)io.observe(head);else show(false)}
    }
    // Switching from the bar: land at the top of the new tab, just under the bar.
    tabs.addEventListener('click',()=>setTimeout(()=>{const t=pc.querySelector(':scope>.tabbar');(t?.nextElementSibling||t)?.scrollIntoView({block:'start'})}));
    new MutationObserver(()=>sync()).observe(pc,{childList:true});
    window.addEventListener('hashchange',()=>setTimeout(sync));window.addEventListener('resize',place);
    window.addEventListener('load',()=>sync(),{once:true});
    ux.heroSticky={sync,height:()=>shown?bar.offsetHeight:0,measure:()=>bar.offsetHeight};sync();
   }}
  // Hero tabs are real routes, so Back and the Quick Buy link land on the tab you were using.
  document.addEventListener('click',e=>{
    const t=e.target.closest?.('#profile [data-tab]');if(!t||!currentHero)return;
    const y=scrollY; // before the page is rebuilt: a shorter page would clamp it
    setTimeout(()=>{const want='#hero/'+currentHero.id+'/'+profileTab;if(location.hash!==want){
      // The page scrolls to the top when the address changes; put it back right after that, however late it comes.
      window.addEventListener('hashchange',()=>scrollTo({top:y,left:0,behavior:'instant'}),{once:true});location.replace(want)}syncQuickBuy()});
  },true);
  // A toast belongs to the page it came from.
  let toastPage=location.hash.split('/').slice(0,2).join('/');
  window.addEventListener('hashchange',()=>{const p=location.hash.split('/').slice(0,2).join('/');if(p!==toastPage)document.querySelectorAll('.fx-toasts > *').forEach(t=>t.remove());toastPage=p});
  {const tr=byId('tracker'),h1=tr?.querySelector(':scope > h1'),eb=tr?.querySelector(':scope > .eyebrow');if(h1&&h1.textContent.trim()==='Find your favorite'){const mark=h1.querySelector('[data-fx="scene-title"]');h1.textContent='Playtests';if(mark)h1.prepend(mark);if(eb)eb.textContent='Find your favorite hero'}}
  window.CompanionUX=ux;
  // Retire the manual draft form from the enhanced UI. Keep the source-owned
  // core markup dormant so the standalone fallback and shared scoring stay intact.
  document.documentElement.classList.add('ux-no-draft');
  byId('nav').querySelector('[data-nav="draft"]')?.remove();
  const draftIndex=nav.findIndex(entry=>entry[0]==='draft');if(draftIndex!==-1)nav.splice(draftIndex,1);
  const oldDraftRoute=()=>{if(location.hash==='#draft'||location.hash.startsWith('#draft/'))location.replace('#heroes')};
  window.addEventListener('hashchange',oldDraftRoute,true);
  oldDraftRoute();
  const settingsButton=button('⚙',()=>settings(settingsButton),'ux-settings-open');settingsButton.setAttribute('aria-label','Settings');settingsButton.title='Settings';
  const top=document.querySelector('.top-controls');top.append(settingsButton);
  const searchButton=byId('globalButton');searchButton.textContent='Search';searchButton.setAttribute('aria-label','Search');searchButton.title='Search (Ctrl+K)';
  const glossaryButton=top.querySelector('.dl-glossary-open');if(glossaryButton){glossaryButton.textContent='?';glossaryButton.setAttribute('aria-label','Glossary');glossaryButton.title='Glossary'}
  // Game icons on the three utility buttons; the text symbols stay as the artwork-off fallback.
  const toolIcon=(node,name,fallback)=>{
    const glyph=node&&window.CompanionNativeUI?.icon(name,'ux-tool-glyph');if(!glyph)return;
    const text=el('span','ux-tool-fallback',fallback);text.setAttribute('aria-hidden','true');node.replaceChildren(glyph,text);
  };
  toolIcon(searchButton,'tool-search','⌕');toolIcon(settingsButton,'tool-settings','⚙');toolIcon(glossaryButton,'tool-glossary','?');
  // Rehome the original live controls, preserving listeners and keyboard shortcuts.
  const oldHeader=document.querySelector('header.top'),sidebar=byId('nav');
  const originalBrand=oldHeader.querySelector('.wordmark');
  // Keep the existing offline-capable logo and fallback, but make it branding, not a second Home link.
  const brand=el('div','wordmark ux-sidebar-brand');
  brand.setAttribute('role','img');brand.setAttribute('aria-label','Deadlock Companion');
  brand.append(...originalBrand.childNodes);sidebar.prepend(brand);
  // The logo starts display:none until loaded; lazy loading would never make it ready.
  brand.querySelector('img[data-art="logo"]').loading='eager';
  top.classList.add('ux-sidebar-tools');top.setAttribute('role','group');top.setAttribute('aria-label','Companion utilities');sidebar.append(top);
  oldHeader.remove();
  document.documentElement.classList.add('ux-sidebar-layout');
  searchDialog.addEventListener('close',()=>{if(matchMedia('(max-width:760px)').matches&&!document.querySelector('dialog[open]'))(searchReturn||more).focus({preventScroll:true});searchReturn=null});
  byId('exportData').closest('.panel').classList.add('ux-backup-panel');
  const homeTools=byId('homeTools');homeTools.previousElementSibling.classList.add('ux-hidden');homeTools.classList.add('ux-hidden');
  // Keep the illustrated masthead followed directly by the personal hero collection.
  const homePage=byId('home'),mast=homePage.querySelector('.hero-banner');
  const spread=el('div','lab-dispatch');
  mast.before(spread);spread.append(mast);
  const favorites=byId('homeHeroes'),favoriteHeading=favorites.previousElementSibling;
  const shelf=el('section','lab-home-shelf');
  const shelfHead=el('div','lab-section-head');shelfHead.append(favoriteHeading);
  const browse=el('a','lab-text-link','All heroes →');browse.href='#heroes';shelfHead.append(browse);
  spread.after(shelf);shelf.append(shelfHead,favorites);
  // Heroes: no search box, Build mix legend or Gallery/Index row; Filters sits on the title row
  // beside the count, and the layout choice is inside the Filters dialog (owner request 2026-12-16).
  const setRosterView=mode=>{byId('heroes').dataset.labRoster=mode;fitRosterDeco()};
  ux.setRosterView=setRosterView;
  const heroTitle=byId('heroCount')?.parentElement;
  if(heroTitle){heroTitle.classList.add('lab-hero-title');byId('heroCount').before(byId('filterToggle'))}
  setRosterView('gallery');
  // No "Testing lab" label (owner, 2026-12-21): the lab should look exactly like the real site.
  // A returning browser keeps its scroll position without adding persisted storage.
  const browsePositions=new Map();
  let browseRoute=location.hash;
  const browseKey=route=>{
    if(route==='#heroes')return route+'|'+[byId('heroSearch').value,...rosterFilterIds().map(id=>id+':'+byId(id).value)].join('|');
    if(route==='#items')return route+'|'+[byId('itemSearch').value,itemColor.value,itemTier.value,itemPurpose].join('|');
    return '';
  };
  window.addEventListener('scroll',()=>{
    const key=browseRoute===location.hash&&browseKey(browseRoute);
    if(key)browsePositions.set(key,window.scrollY);
  },{passive:true});
  window.addEventListener('hashchange',()=>{
    browseRoute=location.hash;
    const key=browseKey(browseRoute);
    const y=key&&browsePositions.get(key);
    if(y)requestAnimationFrame(()=>{if(browseRoute===location.hash&&browseKey(browseRoute)===key)window.scrollTo({top:y,left:0,behavior:'instant'})});
  });
  function updateHome(){
    const recent=state.recent[0],primary=byId('home').querySelector('.hero-banner .primary');
    if(primary&&recent&&H.has(recent)){primary.dataset.go='hero/'+recent+'/builds';primary.textContent='Continue: '+H.get(recent).name+' build'}else if(primary){primary.dataset.go='heroes';primary.textContent='Find a hero'}
    const draftLink=byId('home').querySelector('.hero-banner [data-go="draft"]');
    if(draftLink){draftLink.dataset.go='heroes';draftLink.textContent='Browse heroes'}
    const r=byId('recent');r.hidden=!state.recent.length;r.previousElementSibling.hidden=r.hidden;
  }
  for(const id of ['compareA','compareB'])bindPicker(byId(id),'hero');
  // The Compare face-off stage offers each hero's name as the way to change that hero.
  // The Builds tab's enemy team picks heroes with the same picker; a picked slot can also be emptied.
  // The whole enemy team at once: tap heroes to add or remove them (up to max), then Done.
  ux.pickTeam=(selected,opener,callback,{max=6,title='Enemy team',taken=[],banned=[],suggest=null,feel=null,tone='ally'}={})=>modal('team',title,(body,footer,d)=>{
    // suggest(picked) -> Map(id -> reasons): heroes who would fit, framed and tagged "Suggested".
    // feel(id) -> {score,count}|null: how your recent playtests of that hero went, along the bottom.
    // Favorites carry a star.
    // taken: heroes already on the other team (a hero can only play on one side).
    const out=new Set(banned),busy=new Set([...taken,...banned]);
    let picked=[...selected].filter(id=>H.has(id)&&!busy.has(id)).slice(0,max);
    const search=el('input');search.type='search';search.placeholder='Search heroes';search.setAttribute('aria-label','Search heroes');
    const count=el('p','ux-team-count');count.setAttribute('aria-live','polite');
    const picks=el('div','lab-picker-selection');picks.setAttribute('aria-label','Selected heroes');
    // tone: 'enemy' (enemy team, bans) marks picks in red; your own picks use the usual cream.
    const grid=el('div','ux-team-grid'+(tone==='enemy'?' is-enemy':''));grid.setAttribute('role','group');grid.setAttribute('aria-label','Heroes');
    // Tapping a hero only updates the buttons in place (no rebuild), so the portraits never
    // reload or blink; the grid is rebuilt only when the search changes.
    const favs=new Set(typeof state!=='undefined'&&Array.isArray(state.favorites)?state.favorites:[]);
    let hints=new Map();
    function sync(){
      const listTop=grid.isConnected?grid.offsetTop:0;
      const full=picked.length>=max;
      hints=suggest?suggest(picked.slice()):new Map();
      count.textContent=picked.length+' / '+max;if(full)count.append(el('span','ux-team-full',' · team full'));
      picks.replaceChildren();
      if(picked.length)for(const id of picked){const h=H.get(id);const selected=button(h.name,()=>{picked=picked.filter(x=>x!==id);window.CompanionSounds?.heroPick(id,'unselect');sync()},'lab-picker-chosen');selected.setAttribute('aria-label','Remove '+h.name);selected.append(el('span','lab-picker-x','✕'));picks.append(selected)}
      // The row of names grows and shrinks above the list: keep the list still under the finger.
      if(listTop)d.scrollTop+=grid.offsetTop-listTop;

      for(const b of grid.querySelectorAll('.ux-team-pick')){
        const on=picked.includes(b.dataset.hero);
        b.setAttribute('aria-pressed',String(on));b.disabled=(!on&&full)||busy.has(b.dataset.hero);
        let badge=b.querySelector('.ux-team-order');
        if(on){if(!badge){badge=el('b','ux-team-order');badge.setAttribute('aria-hidden','true');b.append(badge)}badge.textContent=String(picked.indexOf(b.dataset.hero)+1)}
        else badge?.remove();
        const why=hints.get(b.dataset.hero),tag=b.querySelector('.ux-team-suggest');
        b.classList.toggle('is-suggested',!!why&&!on);
        if(why&&!on){if(!tag){const t=el('span','ux-team-suggest');t.textContent='Suggested';t.setAttribute('aria-hidden','true');b.prepend(t)}b.title=why.join(' · ')}
        else{tag?.remove();b.removeAttribute('title')}
        b.setAttribute('aria-label',b.dataset.name+(why&&!on?', suggested: '+why.join(', ').toLowerCase():'')+(favs.has(b.dataset.hero)?', favorite':'')+(b.dataset.feel?', '+b.dataset.feel:'')+(out.has(b.dataset.hero)?', banned':busy.has(b.dataset.hero)?', on the other team':''));
      }
    }
    function draw(){
      const q=search.value.trim();
      grid.replaceChildren();
      // Suggested heroes first, then favorites (ordered once per draw, so tiles never jump while picking).
      const first=suggest?suggest(picked.slice()):new Map(),rank=h=>tone==='enemy'?0:first.has(h.id)?0:favs.has(h.id)?1:2;
      for(const h of heroes.filter(x=>matches(q,heroText(x))).map((h,i)=>[h,i]).sort((a,b)=>rank(a[0])-rank(b[0])||(tone==='enemy'?a[0].name.localeCompare(b[0].name):a[1]-b[1])).map(x=>x[0])){
        const b=button('',()=>{
          const removing=picked.includes(h.id);
          if(removing)picked=picked.filter(x=>x!==h.id);
          else if(picked.length<max)picked.push(h.id);
          else return;
          window.CompanionSounds?.heroPick(h.id,removing?'unselect':'select');
          sync();
        },'ux-team-pick');
        b.dataset.hero=h.id;b.dataset.name=h.name;b.innerHTML=teamIcon(h)+'<span>'+esc(h.name)+'</span>'+(out.has(h.id)?'<small class="ux-team-busy">Banned</small>':busy.has(h.id)?'<small class="ux-team-busy">Other team</small>':'');
        if(favs.has(h.id)){const st=el('span','ux-team-star');st.textContent='★';st.setAttribute('aria-hidden','true');b.append(st)}
        ux.heroPlate(b,h.id);
        const f=feel?feel(h.id):null;
        if(f){const m=el('span','ux-team-feel'+(f.score>=7?' is-good':f.score<5?' is-bad':''));m.setAttribute('aria-hidden','true');m.style.setProperty('--v',String(f.score/10));m.textContent=f.score.toFixed(1);b.append(m);b.dataset.feel='you rated '+f.score.toFixed(1)+' out of 10 lately'}
        grid.append(b);
      }
      if(!grid.children.length)grid.append(el('p','muted','No matches.'));
      sync();artRefresh();
    }
    // No search box: 44 heroes fit on screen as name plates (owner decision 2026-12-14).
    body.append(picks,grid);draw();
    footer.append(count,button('Clear',()=>{picked=[];sync()}),button('Cancel',()=>d.close()),button('Done',()=>{d.close();callback(picked.slice())},'primary'));
  },opener);
  ux.pickHero=(selected,opener,callback,title,clearLabel)=>picker('hero',selected||'',callback,opener,title||'Choose hero',clearLabel);
  ux.chooseCompare=(id,opener,after)=>{const select=byId(id);if(!select)return;picker('hero',select.value,v=>{after?.(v);setSelect(select,v);syncPickers()},opener,id==='compareA'?'Choose first hero':'Choose second hero')};
  // No Swap heroes button on Compare (owner decision 2026-12-14): it only took up space.
  function profileStyle(){
    const sel=byId('profileStyle');if(sel)segments(sel,{hybrid:'Original',weapon:'Weapon',spirit:'Spirit',vitality:'Defensive'});
  }
  new MutationObserver(profileStyle).observe(byId('profileContent'),{childList:true});
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-ux-quick]');if(b){const h=H.get(b.dataset.uxQuick);if(h)quick(h,b)}
    queueMicrotask(()=>{syncPickers();if(!byId('home').hidden)updateHome()})
  });
  window.addEventListener('hashchange',()=>{queueMicrotask(()=>{syncPickers();if(!byId('home').hidden)updateHome();if(!byId('heroes').hidden)ux.syncRosterMode();syncMobile();syncReading();syncResume();syncQuickBuy()})});
  // Redraw only the active route once, after installing the hooks.
  if(location.hash==='#weapons'){route()}else if(!byId('heroes').hidden)renderHeroes();else if(!byId('items').hidden)renderItems();else if(!byId('compare').hidden)compare();else if(!byId('home').hidden){home();updateHome()}
  if(!byId('heroes').hidden)ux.syncRosterMode();profileStyle();syncMobile();syncReading();syncResume();syncQuickBuy();artRefresh()
})();
