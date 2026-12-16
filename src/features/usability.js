/* Usability layer. Reuses the original state, filters, scoring, artwork and dialogs.
   No external resources, no new storage keys, no changed gameplay data. */
(() => {
  'use strict';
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
    ['antiheal','Anti-heal',/\banti heal\b/i],
    ['shred','Resistance shred',/\b(?:resistance shred|armor piercer)\b/i],
    ['cleanse','Cleanse / debuff defense',/\b(?:cleanse|dispel|debuff resistance|crowd control immunity)\b/i],
    ['melee','Melee',/\bmelee\b/i],
    ['economy','Farming / scaling',/\b(?:farm|economy|scaling)\b/i]
  ];
  function shopMatches(item,{color='',tier='',purpose=''}={}){
    const option=shopPurposeOptions.find(([id])=>id===purpose);
    return (!color||item.color===color)&&(!tier||item.tier===Number(tier))&&Boolean(option?.[2].test(item.tags||''));
  }
  // A lower-level choice is available only if the current item data contains a match.
  const shopAvailable=(list,filters)=>list.some(i=>shopMatches(i,filters));
  // Global search helpers. One "Best match" row (exact name, else first name prefix) and, only when nothing
  // matches at all, "Did you mean" names one edit away (5+ characters). Evidence: deadlock_lab search-heldout.
  const searchNorm=v=>String(v??'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim();
  function oneEdit(a,b){
    if(a===b)return true;if(Math.abs(a.length-b.length)>1)return false;
    if(a.length===b.length){const d=[];for(let k=0;k<a.length;k++)if(a[k]!==b[k])d.push(k);return d.length===1||(d.length===2&&d[1]===d[0]+1&&a[d[0]]===b[d[1]]&&a[d[1]]===b[d[0]])}
    if(a.length>b.length)[a,b]=[b,a];let j=0;while(j<a.length&&a[j]===b[j])j++;return a.slice(j)===b.slice(j+1)
  }
  // `exact` lists other results (guide chapters, glossary terms); if one of them is exactly the query, no best match overrides it.
  function searchBestMatch(q,records,exact=[]){const n=searchNorm(q);if(!n||exact.some(r=>searchNorm(r.name)===n))return null;return records.find(r=>searchNorm(r.name)===n)||(n.length>=2&&records.find(r=>searchNorm(r.name).startsWith(n)))||null}
  function searchSuggestions(q,records,limit=5){const n=searchNorm(q);return n.length<5?[]:records.filter(r=>oneEdit(n,searchNorm(r.name))).slice(0,limit)}
  if(typeof module==='object'&&module.exports){module.exports={cleanExtras,backupEnvelope,backupCore,shopGroups,shopMatches,shopPurposeOptions,shopAvailable,searchBestMatch,searchSuggestions,oneEdit};return}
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
  controlGlyph(profileReturn,'M19 12H5m6-6-6 6 6 6','Hero browser');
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
    const hint=el('span','ux-escape-hint');hint.setAttribute('aria-hidden','true');hint.append(el('kbd','','ESC'),el('span','','Back'));footer.prepend(hint);
    d.showModal();(body.querySelector('input[type="search"]')||close).focus({preventScroll:true});artRefresh();
    return d;
  }
  const ux={};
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
      body.append(el('h3','','Your saved data'),el('p','muted small','Backup includes favorites, playtests, theme, match ownership, artwork and explanations. Older backups remain supported.'));
      const data=el('div','ux-setting-actions');data.append(button('Export backup',()=>byId('exportData').click()),button('Import backup',()=>byId('importData').click()));body.append(data);
      const status=el('p','muted small',byId('storageStatus').textContent);status.setAttribute('role','status');body.append(status);
      const obs=new MutationObserver(()=>{artStatus.textContent=byId('artStatus').textContent;status.textContent=byId('storageStatus').textContent});
      [byId('artStatus'),byId('storageStatus')].forEach(n=>obs.observe(n,{childList:true,subtree:true,characterData:true}));d.addEventListener('close',()=>obs.disconnect(),{once:true});
      body.append(el('p','muted small','Unofficial personal-use fan companion. Reference snapshot: December 7, 2026. Motion follows your system preference.'));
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
      const grid=el('div','ux-picker-grid');let category='',tier='';body.append(search);if(kind==='item'){grid.classList.add('zip-item-picker');const group=(name,entries,change)=>{const row=el('div','ux-segments');row.setAttribute('role','group');row.setAttribute('aria-label',name);for(const [value,label] of entries){const b=button(label,()=>{change(value);for(const x of row.children)x.setAttribute('aria-pressed',String(x===b));draw()});b.setAttribute('aria-pressed',String(value===''));row.append(b)}body.append(row)};group('Item color',[['','All'],['Orange','Weapon'],['Green','Vitality'],['Purple','Spirit']],v=>category=v);group('Item tier',[['','All'],['1','T1'],['2','T2'],['3','T3'],['4','T4'],['5','Brawl']],v=>tier=v)}body.append(grid);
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
          if(kind==='hero'){b.classList.add('ux-team-pick');b.dataset.hero=x.id;b.innerHTML=heroArt(x)+'<span>'+esc(x.name)+'</span>'+(favs.has(x.id)?'<span class="ux-team-star" aria-hidden="true">★</span>':'');b.setAttribute('aria-label',x.name+', '+x.weaponClass+(favs.has(x.id)?', favorite':''))}
          else b.innerHTML=itemArt(x)+'<span><strong>'+esc(x.name)+'</strong><small>'+esc(cats[colors.indexOf(x.color)]+' · '+(x.tier===5?'Brawl':'Tier '+x.tier))+'</small></span>';grid.append(b)}
        if(!grid.children.length)grid.append(el('p','muted','No matches.'));artRefresh()
      }
      search.oninput=draw;draw();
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
  const cardPalette=['#ada1c1','#bfaa86','#91acb0','#a1b298','#b69aa4','#96a5bd','#bba594','#a2afaa'];
  function cardInk(id){let hash=0;for(const c of id)hash=(hash*31+c.charCodeAt(0))>>>0;return cardPalette[hash%cardPalette.length]}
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
    return '<article class="tile ux-hero" data-hero="'+esc(h.id)+'" style="--card-ink:'+cardInk(h.id)+'"><button class="ux-hero-open" data-go="hero/'+esc(h.id)+'" aria-label="Open '+esc(h.name)+' profile"><span class="ux-card-stage">'+portrait+'<span class="ux-card-name">'+heroName(h)+'</span></span>'+metadata+'</button>'+star(h)+'<div class="ux-mix" role="img" aria-label="'+esc(h.ratio.map((n,i)=>cats[i]+' '+n+'%').join(', '))+'">'+h.ratio.map((v,i)=>'<span class="'+colors[i].toLowerCase()+'" style="width:'+v+'%"></span>').join('')+'</div><div class="ux-hero-actions"><button data-ux-quick="'+esc(h.id)+'" aria-label="Quick view '+esc(h.name)+'">Quick view</button><button data-go="hero/'+esc(h.id)+'/builds" aria-label="Open '+esc(h.name)+' builds">Builds</button></div></article>';
  };
  function quick(h,opener){
    modal('quick',h.name,(body,footer)=>{
      const info=el('div','ux-quick-head');info.innerHTML=heroArt(h,true)+'<div><h3>'+esc(h.role)+'</h3><p class="muted">'+esc(h.weapon)+' · '+h.mag+' rounds</p></div>';body.append(info);
      const rest=el('div');rest.innerHTML=feelCard(h)+bar(h.ratio)+'<h3>Combat loop</h3><p>'+esc(h.loop)+'</p><h3>Abilities</h3>'+abilities(h);body.append(rest);
      footer.innerHTML='<button data-go="hero/'+esc(h.id)+'">Full profile</button><button data-go="hero/'+esc(h.id)+'/builds" class="primary">Builds</button>';
      const actions=el('div','ux-quick-actions');actions.innerHTML='<button data-go="hero/'+esc(h.id)+'/builds">Builds</button><button data-compare="'+esc(h.id)+'">Compare</button><button data-track="'+esc(h.id)+'">Log playtest</button>';body.append(actions);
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
  function openFilters(opener){
    modal('filters','Filter heroes',(body,footer,d)=>{
      const done=button('',()=>d.close(),'primary');
      const redraw=()=>{filterGroups(body,rosterFilterIds(),redraw);done.textContent='Show '+heroes.filter(h=>filtered(h)).length+' heroes';ux.syncRosterMode()};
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
    byId('heroActive').classList.add('ux-hidden');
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
  const clearItems=byId('clearItems'),originalClearItems=clearItems.onclick;
  clearItems.onclick=()=>{itemPurpose='';originalClearItems()};
  const itemResults=(filters,q=byId('itemSearch').value.trim())=>items.filter(i=>shopMatches(i,filters)&&matches(q,itemText(i)));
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
          if(label==='Build purpose'){
            const glyph=window.CompanionNativeUI?.icon(v,'native-filter-glyph');
            if(glyph)b.prepend(glyph);
          }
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
      body.append(el('p','muted small','Dimmed options have no matching items in the selected category and tier. Changing an upper filter clears incompatible choices below it.'));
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
      const section=el('section','ux-shop-tier');section.append(el('h2','',group.tier===5?'Street Brawl legendary':'Tier '+group.tier));const row=el('div','ux-shop-row');section.append(row);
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
    ux.shopGrid(grid,visible);
    if(!visible.length)grid.prepend(el('p','notice','No items match these filters. Try another search, purpose, category or tier.'));
    artRefresh()
  };
  // Compare aligned rows, no inferred winners.
  ux.compare=()=>{
    const a=H.get(byId('compareA').value),b=H.get(byId('compareB').value);if(!a||!b)return;
    const row=(name,left,right)=>'<tr><td>'+left+'</td><th scope="row">'+name+'</th><td>'+right+'</td></tr>';
    const title=h=>heroArt(h,true)+'<h3>'+esc(h.name)+'</h3>';
    // Plain text like every other row (the face-off above carries the art).
    const stamp=(h,k)=>{const v=WF.profile(h)?.[k];return v?esc(v)+(k==='range'?' range':''):'—'};
    const val=(h,k)=>esc(h[k]??'—');
    // Numbers both heroes have get a bar growing out from the middle, scaled to the larger value.
    const num=(h,k)=>{const v=Number(h[k]);return Number.isFinite(v)&&v>0?v:null};
    const barred=(h,k,other)=>{const v=num(h,k),o=num(other,k);if(v===null||o===null)return val(h,k);return val(h,k)+'<span class="ux-cmp-bar" aria-hidden="true"><i style="width:'+(v/Math.max(v,o)*100).toFixed(1)+'%"></i></span>'};
    const body=row('Hero',title(a),title(b))+row('Fires',stamp(a,'fires'),stamp(b,'fires'))+row('Range',stamp(a,'range'),stamp(b,'range'))+[['Gun','weapon'],['Class','weaponClass']].map(([label,k])=>row(label,val(a,k),val(b,k))).join('')+[['Magazine','mag'],['Burst','burst'],['RPM','rpm']].map(([label,k])=>row(label,barred(a,k,b),barred(b,k,a))).join('')+row('Rhythm',esc(WF.profile(a)?.rhythm||'—'),esc(WF.profile(b)?.rhythm||'—'))+row('Style',esc(a.tags.join(' ◆ ')),esc(b.tags.join(' ◆ ')))+
      row('Build mix',bar(a.ratio),bar(b.ratio))+row('Abilities',abilities(a),abilities(b))+row('Build starters',a.stages[0].items.map(itemButton).join(''),b.stages[0].items.map(itemButton).join(''))+row('Profile','<button data-go="hero/'+esc(a.id)+'">Full profile</button><button data-go="hero/'+esc(a.id)+'/builds">Builds</button>','<button data-go="hero/'+esc(b.id)+'">Full profile</button><button data-go="hero/'+esc(b.id)+'/builds">Builds</button>');
    byId('compareResult').innerHTML='<div class="panel"><table class="ux-compare-table"><tbody>'+body+'</tbody></table></div>';artRefresh()
  };
  // Playtest input stays in its original form for compatibility and offline export.
  const originalTrial=byId('saveTrial').closest('.panel');originalTrial.classList.add('ux-playtest-original');
  const log=button('+ Log playtest',()=>ux.openPlaytest(log),'primary ux-log');originalTrial.before(log);
  ux.openPlaytest=(opener=document.activeElement)=>{
    modal('playtest','Log playtest',(body,footer,d)=>{
      let selected=byId('trackHero').value,ratings=Array(5).fill(null);
      const selectedButton=button('',()=>picker('hero',selected,v=>{selected=v;drawHero()},selectedButton),'ux-selection');
      const drawHero=()=>{const h=H.get(selected);selectedButton.innerHTML=heroArt(h)+'<span>'+esc(h.name)+'</span>';artRefresh()};body.append(selectedButton);drawHero();
      const save=button('Save playtest',()=>{
        if(ratings.some(v=>v===null))return;
        byId('trackHero').value=selected;ratings.forEach((v,i)=>{byId('r'+i).value=v;byId('o'+i).textContent=v});byId('notes').value=notes.value;byId('saveTrial').click();d.close()
      },'primary');save.disabled=true;
      dimensions.forEach((name,i)=>{const r=el('div','ux-rating-row');r.append(el('strong','',name));const g=el('div','ux-segments');for(let v=1;v<=10;v++){const b=button(String(v),()=>{ratings[i]=v;[...g.children].forEach((x,j)=>x.setAttribute('aria-pressed',String(j+1===v)));save.disabled=ratings.some(x=>x===null)});b.setAttribute('aria-pressed','false');g.append(b)}r.append(g);body.append(r)});
      const notes=el('textarea');notes.placeholder='Optional match notes';notes.setAttribute('aria-label','Match notes');body.append(notes);footer.append(button('Cancel',()=>d.close()),save)
    },opener)
  };
  // Grouped global search with meaningful match reasons and keyboard navigation.
  let lastQuery='',expanded=new Set();
  const searchInput=byId('globalSearch'),searchRoot=byId('globalResults'),searchDialog=byId('globalDialog');
  function rememberSearch(q){if(!q)return;state.recentSearches=[q.slice(0,120),...(state.recentSearches||[]).filter(x=>x!==q)].slice(0,6);persist()}
  ux.search=()=>{
    const q=searchInput.value.trim();
    if(lastQuery!==q){lastQuery=q;expanded=new Set()}
    searchRoot.replaceChildren();
    if(!q){
      searchRoot.append(el('p','muted','Search heroes, items, abilities, guide chapters or glossary terms.'));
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
    const groups=[['Heroes',heroResults],['Items',itemResults],['Abilities',abilityResults],['Guide',guideResults],['Glossary',termResults]];
    // Named records in group order; the best match and suggestions reuse the normal result rows.
    const named=[...heroes.map(h=>({name:h.name,reason:h.weaponClass,art:heroArt(h),go:'hero/'+h.id})),...items.map(i=>({name:i.name,reason:i.effect,art:itemArt(i),item:i.name})),...heroes.flatMap(h=>h.abilities.map(a=>({name:a.name,reason:h.name+' — '+a.effect,art:heroArt(h),go:'hero/'+h.id+'/abilities'})))];
    const best=searchBestMatch(q,named,[...guideResults,...termResults]);
    if(best)groups.unshift(['Best match',[best]]);
    else if(groups.every(([,r])=>!r.length)){const near=searchSuggestions(q,named);if(near.length)groups.push(['Did you mean',near])}
    for(const [name,results] of groups){
      if(!results.length)continue;
      const section=el('section','ux-search-group');section.append(el('h3','',name+' · '+results.length));
      const list=expanded.has(name)?results:results.slice(0,5);
      for(const r of list){
        const b=button('',()=>{rememberSearch(q);if(r.term){searchDialog.close();window.companionLearning.openTerm(r.term,matchMedia('(max-width:760px)').matches?more:byId('globalButton'))}else if(r.item){if(!window.CompanionItemTips){searchDialog.close();openItem(r.item)}}else go(r.go)},'ux-search-result');
        if(r.item)b.dataset.item=r.item;
        b.innerHTML=(r.art||'')+'<span><strong>'+esc(r.name)+'</strong><small>'+esc(r.reason)+'</small></span>';section.append(b)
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
  const more=button('More',()=>modal('more','More tools',(body,footer,d)=>{
    for(const [id,label] of [['compare','Compare heroes'],['tracker','Playtests'],['learn','Learn Deadlock']]){
      const entry=button(label,()=>{d.close();go(id)},'ux-selection');
      const glyph=window.CompanionNativeUI?.navigationIcon(id);
      if(glyph)entry.prepend(glyph);
      body.append(entry);
    }
    body.append(button('Search',()=>{d.close();byId('globalButton').click()},'ux-selection'),button('Glossary',()=>{d.close();window.companionLearning.open(more)},'ux-selection'),button('Settings',()=>{d.close();settings(more)},'ux-selection'));footer.append(button('Done',()=>d.close()))
  },more));
  more.prepend(el('span','','⋯'));mobileNav.append(more);document.body.append(mobileNav);
  function syncMobile(){const page=document.querySelector('.page:not([hidden])')?.id;more.setAttribute('aria-pressed',String(['compare','tracker','learn'].includes(page)));for(const a of mobileNav.querySelectorAll('[data-nav]')){if(a.dataset.nav===(page==='profile'?'heroes':page))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}}
  // Guide progress shares the existing version-2 core state, so backups include it.
  const currentLesson=()=>window.CompanionHandbook?window.CompanionHandbook.current():state.lastChapter;
  const continueReading=button('',()=>go('learn/'+currentLesson()),'ux-continue');continueReading.hidden=true;
  byId('recent').after(continueReading);
  function syncReading(){const c=byId(currentLesson()||'');continueReading.hidden=!c;if(c)continueReading.textContent='Continue reading: '+(c.querySelector('summary>span:last-child')?.textContent.trim()||c.querySelector('summary').textContent.trim())}
  ux.syncReading=syncReading;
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
  searchDialog.addEventListener('close',()=>{if(matchMedia('(max-width:760px)').matches&&!document.querySelector('dialog[open]'))more.focus({preventScroll:true})});
  byId('exportData').closest('.panel').classList.add('ux-backup-panel');
  const homeTools=byId('homeTools');homeTools.previousElementSibling.classList.add('ux-hidden');homeTools.classList.add('ux-hidden');
  function updateHome(){
    const recent=state.recent[0],primary=byId('home').querySelector('.hero-banner .primary');
    if(primary&&recent&&H.has(recent)){primary.dataset.go='hero/'+recent+'/builds';primary.textContent='Continue: '+H.get(recent).name+' build'}else if(primary){primary.dataset.go='hero/wraith/builds';primary.textContent="Open Wraith's build"}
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
    // tone: 'enemy' (enemy team, bans) marks picks in red; your own picks use the usual cream.
    const grid=el('div','ux-team-grid'+(tone==='enemy'?' is-enemy':''));grid.setAttribute('role','group');grid.setAttribute('aria-label','Heroes');
    // Tapping a hero only updates the buttons in place (no rebuild), so the portraits never
    // reload or blink; the grid is rebuilt only when the search changes.
    const favs=new Set(typeof state!=='undefined'&&Array.isArray(state.favorites)?state.favorites:[]);
    let hints=new Map();
    function sync(){
      const full=picked.length>=max;
      hints=suggest?suggest(picked.slice()):new Map();
      count.textContent=picked.length+' / '+max+(full?' · team full':'');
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
      const first=suggest?suggest(picked.slice()):new Map(),rank=h=>first.has(h.id)?0:favs.has(h.id)?1:2;
      for(const h of heroes.filter(x=>matches(q,heroText(x))).map((h,i)=>[h,i]).sort((a,b)=>rank(a[0])-rank(b[0])||a[1]-b[1]).map(x=>x[0])){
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
        const f=feel?feel(h.id):null;
        if(f){const m=el('span','ux-team-feel'+(f.score>=7?' is-good':f.score<5?' is-bad':''));m.setAttribute('aria-hidden','true');m.style.setProperty('--v',String(f.score/10));m.textContent=f.score.toFixed(1);b.append(m);b.dataset.feel='you rated '+f.score.toFixed(1)+' out of 10 lately'}
        grid.append(b);
      }
      if(!grid.children.length)grid.append(el('p','muted','No matches.'));
      sync();artRefresh();
    }
    search.oninput=()=>draw();body.append(search,grid);draw();
    footer.append(count,button('Clear',()=>{picked=[];sync()}),button('Cancel',()=>d.close()),button('Done',()=>{d.close();callback(picked.slice())},'primary'));
  },opener);
  ux.pickHero=(selected,opener,callback,title,clearLabel)=>picker('hero',selected||'',callback,opener,title||'Choose hero',clearLabel);
  ux.chooseCompare=(id,opener,after)=>{const select=byId(id);if(!select)return;picker('hero',select.value,v=>{after?.(v);setSelect(select,v);syncPickers()},opener,id==='compareA'?'Choose first hero':'Choose second hero')};
  const swap=button('Swap heroes',()=>{const a=byId('compareA'),b=byId('compareB'),v=a.value;a.value=b.value;b.value=v;compare();syncPickers()},'ux-utility-control');controlGlyph(swap,'M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4','Swap heroes');byId('compareResult').before(swap);
  function profileStyle(){
    const sel=byId('profileStyle');if(sel)segments(sel,{hybrid:'Original',weapon:'Weapon',spirit:'Spirit',vitality:'Defensive'});
  }
  new MutationObserver(profileStyle).observe(byId('profileContent'),{childList:true});
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-ux-quick]');if(b){const h=H.get(b.dataset.uxQuick);if(h)quick(h,b)}
    queueMicrotask(()=>{syncPickers();if(!byId('home').hidden)updateHome()})
  });
  window.addEventListener('hashchange',()=>{queueMicrotask(()=>{syncPickers();if(!byId('home').hidden)updateHome();if(!byId('heroes').hidden)ux.syncRosterMode();syncMobile();syncReading()})});
  // Redraw only the active route once, after installing the hooks.
  if(location.hash==='#weapons'){route()}else if(!byId('heroes').hidden)renderHeroes();else if(!byId('items').hidden)renderItems();else if(!byId('compare').hidden)compare();else if(!byId('home').hidden){home();updateHome()}
  if(!byId('heroes').hidden)ux.syncRosterMode();profileStyle();syncMobile();syncReading();artRefresh()
})();
