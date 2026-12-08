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
    return out;
  };
  function backupEnvelope(core,extras){return {version:3,core,extras}}
  function backupCore(raw,validate,heroExists,itemExists){
    if(raw?.version===2)return validate(raw);
    if(raw?.version!==3)throw Error('Unsupported backup version');
    cleanExtras(raw.extras,heroExists,itemExists);
    return validate(raw.core);
  }
  function shopGroups(list){
    return [1,2,3,4,5].map(tier=>({tier,columns:['Orange','Green','Purple'].map(color=>({color,items:list.filter(i=>i.tier===tier&&i.color===color)}))}));
  }
  if(typeof module==='object'&&module.exports){module.exports={cleanExtras,backupEnvelope,backupCore,shopGroups};return}
  const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;n.dataset.fx='ux';return n};
  const button=(txt,fn,cls='')=>{const b=el('button',cls,txt);b.type='button';b.onclick=fn;return b};
  const byId=id=>document.getElementById(id);
  const rootStyle=el('style');
  rootStyle.textContent=[
    'body{overflow-wrap:break-word}',
    '.top{gap:8px}.top .wordmark{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.top-controls{flex-shrink:0;gap:6px}',
    '.top-controls button{min-height:44px;min-width:44px;padding:7px 10px}',
    '#theme,.ux-hidden,#nav [data-nav="weapons"],#homeTools,#homeToolsHeading{display:none!important}',
    '.ux-compare-table td .ability{display:block;min-width:0}.ux-compare-table td .ability .avatar{margin:0 0 5px}.ux-compare-table td .ability h3{overflow-wrap:anywhere;font-size:.9rem}.ux-compare-table td .ability p{font-size:.82rem}.ux-compare-table td .bar-label{overflow-wrap:anywhere}',
    '.ux-dialog{width:min(720px,calc(100% - 24px));max-height:88dvh;padding:0;overflow:auto;border:1px solid var(--line);border-radius:14px;background:var(--surface);color:var(--fg)}',
    '.ux-dialog::backdrop{background:#0009}.ux-dialog-head{position:sticky;top:0;z-index:2;background:var(--surface);display:flex;align-items:center;justify-content:space-between;gap:8px;border-bottom:1px solid var(--line);padding:10px 16px}',
    '.ux-dialog-head h2{margin:0;font-size:1.25rem}.ux-dialog-head button{width:44px;padding:0}.ux-dialog-body{padding:14px 16px}.ux-dialog-body h3{margin:14px 0 8px}',
    '.ux-dialog-body input[type="search"]{width:100%;margin-bottom:10px}.ux-dialog-footer{position:sticky;bottom:0;background:var(--surface);border-top:1px solid var(--line);padding:10px 16px;display:flex;gap:8px;justify-content:flex-end}',
    '.ux-settings-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:10px 0}.ux-setting-actions,.ux-segments,.ux-chip-row,.ux-modebar{display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
    '.ux-segments button,.ux-chip-row button,.ux-modebar button{min-height:44px;padding:7px 11px;font-size:.85rem}',
    '.ux-segments button[aria-pressed="true"],.ux-chip-row button[aria-pressed="true"],.ux-modebar button[aria-pressed="true"]{background:var(--accent);color:var(--bg);border-color:var(--accent);font-weight:700}',
    '.ux-picker-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,190px),1fr));gap:7px}.ux-pick{display:flex;align-items:center;gap:8px;min-height:60px;text-align:left;min-width:0;padding:7px}.ux-pick .hero-art.small{width:44px;height:50px}.ux-pick .item-art{width:38px;height:38px;flex:none}.ux-pick strong{overflow-wrap:anywhere}.ux-pick small{display:block;color:var(--muted);font-size:.72rem}',
    '.ux-pick[aria-pressed="true"]{border-color:var(--accent)}.ux-selection{display:flex;align-items:center;gap:8px;min-height:54px;text-align:left;width:100%;margin-top:4px;min-width:0}.ux-selection .hero-art.small{width:40px;height:44px}.ux-selection .item-art{width:36px;height:36px;flex:none}.ux-selection span:last-child{min-width:0;overflow-wrap:anywhere}',
    '#heroFilters .filters{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}#heroFilters .filters #heroSearch{grid-column:auto;min-width:0;width:100%}#heroFilters #filterToggle{display:block!important;white-space:nowrap}#heroFilters .filters>select,#heroFilters #clearHeroes{display:none!important}',
    '.ux-modebar{margin:0 0 10px}.ux-filter-block{margin:12px 0}.ux-filter-block h3{font-size:.86rem;margin:0 0 6px;color:var(--muted)}.ux-filter-block button small{margin-left:4px;opacity:.8}',
    '.ux-active{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.ux-active button{min-height:40px;padding:5px 10px;font-size:.8rem}',
    '#heroGrid,#homeHeroes{grid-template-columns:repeat(auto-fill,minmax(min(100%,196px),1fr));gap:14px 12px;align-items:start}',
    /* Collectible roster cards: the portrait is the focal point, not a thumbnail. */
    '.tile.ux-hero{padding:4px 7px 6px!important;gap:7px!important;border:0!important;background:transparent!important;box-shadow:none;min-width:0;overflow:visible;isolation:isolate}.tile.ux-hero::before,.tile.ux-hero::after{display:none!important}',
    '.ux-hero .ux-hero-open{position:relative;display:block;width:100%;min-width:0;text-align:left;border:0;background:transparent;padding:0!important;overflow:visible;line-height:1.2;box-shadow:none}.ux-hero .ux-hero-open:hover{background:transparent}.ux-hero .ux-hero-open:focus-visible{outline:2px solid var(--accent);outline-offset:4px;border-radius:10px}',
    '.ux-card-stage{position:relative;display:block;height:clamp(160px,16vw,208px);isolation:isolate}.ux-card-stage::before{content:"";position:absolute;inset:15px 4px 0;border:2px solid color-mix(in srgb,var(--card-ink) 60%,#3c4855);border-radius:13px 13px 8px 8px;background:radial-gradient(ellipse at 50% 18%,color-mix(in srgb,var(--card-ink) 35%,#17202b),#141b24 72%);box-shadow:0 5px 13px #0004;z-index:-2}',
    '.ux-card-stage::after{content:"";position:absolute;inset:15px 4px 0;border:2px solid color-mix(in srgb,var(--card-ink) 60%,#3c4855);border-radius:13px 13px 8px 8px;border-top-color:transparent;pointer-events:none;z-index:2}',
    '.ux-card-stage .hero-art.ux-card-portrait{position:absolute;inset:0 7px 3px;width:auto;height:auto;display:grid;place-items:center;border:0;border-radius:10px 10px 5px 5px;background:transparent;overflow:hidden;font-size:3rem;z-index:-1}',
    '.ux-card-portrait img{object-fit:cover;object-position:center 24%;mask-image:linear-gradient(to bottom,#000 0%,#000 76%,transparent 100%)}',
    '.ux-card-portrait:has(img.ready) .art-fallback{visibility:hidden}.ux-card-portrait .art-fallback{color:var(--card-ink);font-family:Georgia,serif;font-size:3rem}',
    '.ux-card-stage:has(.hero-art img.ready) .ux-card-name{background:linear-gradient(0deg,#0d121beF 0%,#0d121bcc 60%,transparent 100%)}',
    '.ux-card-name{position:absolute;inset:auto 7px 3px;padding:24px 8px 10px;display:block;text-align:center;background:linear-gradient(0deg,#111821,#11182100);color:#fff5e3;font-family:Georgia,serif;font-weight:750;font-size:clamp(1.06rem,1.6vw,1.4rem);line-height:1.05;text-shadow:0 2px 7px #000;overflow-wrap:anywhere;z-index:1}',
    '.ux-card-strips{position:relative;display:grid;gap:3px;margin:-3px 0 0;z-index:3}.ux-card-strip{display:flex;align-items:center;flex-wrap:wrap;gap:5px;min-height:25px;border:1px solid color-mix(in srgb,var(--card-ink) 25%,var(--line));border-radius:5px;padding:4px 8px;background:color-mix(in srgb,var(--surface) 94%,var(--card-ink));box-shadow:none;color:var(--fg)}',
    '.ux-card-strip.weapon-strip{margin-left:16px;margin-right:0;justify-content:flex-end}.ux-card-strip.style-strip{margin-left:0;margin-right:16px;justify-content:flex-start;color:var(--muted)}',
    '.ux-card-tag{display:inline-block;max-width:100%;font-size:.73rem;line-height:1.2;font-weight:550;letter-spacing:.005em;padding:0;background:transparent;color:inherit;overflow-wrap:anywhere}.ux-card-tag+.ux-card-tag::before{content:"·";margin-right:5px;color:var(--muted)}',
    '.ux-hero>.star{position:absolute;z-index:5;top:17px;right:12px;width:44px;height:44px;min-width:44px;min-height:44px;padding:0;font-size:1.2rem;background:#161d28df;color:#f3ead9;border-color:#e3d9c76b;box-shadow:0 2px 7px #0005}.ux-hero>.star[aria-pressed="true"]{color:#ffc56b;border-color:#ffc56b}',
    '.ux-hero .ux-hero-actions{display:flex;gap:5px;padding:0 1px}.ux-hero .ux-hero-actions button{flex:1;min-width:0;min-height:44px;padding:5px 4px;font-size:.76rem}.ux-hero [data-fx="scene-roles"]{display:none}',
    '.ux-hero .ux-mix{margin:1px 5px 0;height:4px;opacity:.8}',
    'html.art-disabled .ux-card-stage .hero-art.ux-card-portrait{width:auto;height:auto}.ux-card-stage .hero-art.ux-card-portrait:has(img.ready) [data-fx="scene-sigil"]{display:none}',
    '@media(max-width:700px){.ux-card-stage{height:clamp(146px,37vw,190px)}.ux-card-strip{min-height:25px;padding:4px 5px;gap:4px}.ux-card-tag{font-size:.69rem}.ux-card-name{font-size:1.12rem}.ux-hero .ux-hero-actions button{font-size:.72rem}}',
    '@media(max-width:359px){.ux-card-stage{height:170px}}',
    '.ux-mix{height:7px;display:flex;border-radius:4px;overflow:hidden;background:var(--line)}.ux-mix span{height:100%}.ux-mix .orange{background:#efa64a}.ux-mix .green{background:#82d5a0}.ux-mix .purple{background:#b495ed}',
    '.ux-quick-head{display:flex;align-items:center;gap:12px}.ux-quick-head h3{margin:0}.ux-quick-head .hero-art.large{width:90px;height:105px}.ux-quick-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}.ux-quick-actions button{flex:1}',
    '#itemGrid.ux-shop{display:block}.ux-shop-tier{margin:14px 0}.ux-shop-tier h2{margin:0 0 7px;font-size:1rem}.ux-shop-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.ux-shop-col{border:1px solid var(--line);border-top:3px solid var(--ux-color);border-radius:8px;padding:8px;background:var(--surface);min-width:0}.ux-shop-col h3{font-size:.8rem;margin:0 0 7px;color:var(--ux-color)}.ux-shop-items{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,90px),1fr));gap:6px}.ux-shop-tile{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:4px;min-height:78px;padding:6px 3px;line-height:1.18;font-size:.75rem;overflow-wrap:anywhere;white-space:normal}.ux-shop-tile .item-art{width:35px;height:35px;margin:0}.ux-shop-tile.ux-dim{opacity:.32}.ux-shop-tile.ux-dim:focus-visible,.ux-shop-tile.ux-dim:hover{opacity:1}.ux-shop-tile.ux-hit{border-color:var(--accent)}',
    '.ux-shop[data-color="Orange"] .ux-shop-col:not([data-color="Orange"]),.ux-shop[data-color="Green"] .ux-shop-col:not([data-color="Green"]),.ux-shop[data-color="Purple"] .ux-shop-col:not([data-color="Purple"]){display:none}.ux-shop:not([data-color=""]) .ux-shop-row{grid-template-columns:1fr}',
    '.ux-shop-filter{margin:8px 0}.ux-shop-filter .ux-segments{margin:5px 0}',
    '.ux-compare-table{width:100%;table-layout:fixed;border-collapse:collapse}.ux-compare-table th,.ux-compare-table td{padding:10px 8px;overflow-wrap:anywhere;vertical-align:top}.ux-compare-table th{width:22%;text-align:center;color:var(--muted)}.ux-compare-table td{width:39%;background:var(--surface)}.ux-compare-table .hero-art{margin:0 auto 6px}.ux-compare-table td>h3{text-align:center;margin:0}.ux-compare-table .bar-label{font-size:.7rem}.ux-compare-table .itembtn{max-width:100%;overflow-wrap:anywhere}.ux-compare-table .tags{gap:3px}',
    '#home>.art-controls,#tracker .ux-backup-panel,#tracker .ux-playtest-original{display:none!important}',
    '.ux-log{margin:12px 0}.ux-rating-row{margin:13px 0}.ux-rating-row .ux-segments{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:4px}.ux-rating-row button{padding:0;min-width:0}.ux-dialog textarea{width:100%;min-height:90px}',
    '.page:not(#home):not(#profile)>.section-art:has(>[data-fx="city-scene"].ready),.page:not(#home):not(#profile)>.section-art{height:64px;min-height:0;margin-bottom:12px}.page:not(#home):not(#profile)>.section-art .mast-cards{display:none}.page:not(#home):not(#profile)>.section-art .section-art-label{bottom:10px;left:12px;font-size:.7rem;max-width:90%}',
    '.page:not(#home):not(#profile)>.eyebrow,.page:not(#home):not(#profile)>.page-title .eyebrow{display:none}.page:not(#home):not(#profile) h1{font-family:system-ui,sans-serif!important;font-size:clamp(1.65rem,4vw,2.4rem);text-decoration:none!important;letter-spacing:-.02em;margin:4px 0 8px}',
    '.page:not(#home):not(#profile)>.page-title p{margin:0 0 9px}.page h1{text-decoration:none!important}',
    '.ux-profile-style{margin-top:5px}.ux-profile-style button{flex:1 1 125px}',
    '@media(max-width:700px){.top .wordmark span,.top-controls kbd{display:none!important}.top .wordmark{font-size:.9rem;letter-spacing:.05em}.top-controls button{padding:6px;min-width:44px}.ux-dialog{margin:auto auto 0;width:100%;max-width:100%;max-height:90dvh;border-radius:15px 15px 0 0}.ux-dialog-body{padding:12px}.ux-shop[data-color=""] .ux-shop-row{grid-template-columns:1fr}.ux-shop-filter button[data-value=""]{flex:1 1 auto}.ux-compare-table th,.ux-compare-table td{padding:6px 4px}.ux-compare-table .itembtn{display:flex;width:100%;white-space:normal}.ux-rating-row .ux-segments{grid-template-columns:repeat(5,minmax(0,1fr))}}',
    '.ux-search-group{margin:14px 0}.ux-search-group h3{font-size:.85rem;margin:0 0 6px;color:var(--muted)}.ux-search-result{display:flex;align-items:center;gap:8px;width:100%;text-align:left;min-height:48px;margin:5px 0}.ux-search-result>span:last-child{min-width:0;overflow-wrap:anywhere}.ux-search-result small{display:block;color:var(--muted);font-weight:400}.ux-search-result .hero-art.small{width:42px;height:48px;flex:none}.ux-search-result .item-art{width:36px;height:36px;flex:none}.ux-mobile-nav{display:none}.ux-continue{margin:10px 0}',
    '@media(max-width:700px){#nav{display:none!important}.ux-mobile-nav{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:2px;position:fixed;z-index:25;bottom:0;left:0;right:0;padding:5px 5px max(5px,env(safe-area-inset-bottom));background:var(--surface);border-top:1px solid var(--line)}.ux-mobile-nav a,.ux-mobile-nav button{display:flex;flex-direction:column;justify-content:center;align-items:center;min-height:48px;min-width:0;text-align:center;padding:2px;font-size:.71rem;color:var(--muted);gap:2px;border:0;background:none;text-decoration:none;line-height:1.15}.ux-mobile-nav a[aria-current="page"],.ux-mobile-nav button[aria-pressed="true"]{color:var(--accent);background:var(--surface2);border-radius:6px}.ux-mobile-nav span{font-size:1rem}main{padding-bottom:90px!important}}',
    '@media(max-width:520px){#homeHeroes,#heroGrid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 8px}.top .brand-art{max-width:24px}.ux-shop-items{grid-template-columns:repeat(auto-fill,minmax(min(100%,100px),1fr))}.ux-modebar button{flex:1 1 auto}.ux-picker-grid{grid-template-columns:1fr}.ux-compare-table{font-size:.82rem}.ux-compare-table .bar span{font-size:0}.ux-compare-table .hero-art.small{width:44px;height:54px}}',
    '@media(max-width:359px){#homeHeroes,#heroGrid{grid-template-columns:1fr}}',
    '@media(prefers-reduced-motion:reduce){.ux-dialog{animation:none!important}}',
    '@media print{.ux-modebar,.ux-active,.ux-log,.ux-selection,.ux-settings-open{display:none!important}}'
  ].join('\n');
  document.head.append(rootStyle);
  // Shared native dialog: reusable, focus restoration, explicit close, no unsaved-form backdrop dismissal.
  function modal(id,title,build,opener=document.activeElement){
    let d=byId('ux-'+id);
    if(!d){d=el('dialog','ux-dialog');d.id='ux-'+id;d.setAttribute('aria-labelledby',d.id+'-title');document.body.append(d)}
    if(d.open)d.close();
    d.replaceChildren();
    const head=el('div','ux-dialog-head'),h=el('h2','',title);h.id=d.id+'-title';
    const close=button('Close',()=>d.close());close.textContent='×';close.setAttribute('aria-label','Close '+title);head.append(h,close);
    const body=el('div','ux-dialog-body'),footer=el('div','ux-dialog-footer');
    d.append(head,body,footer);
    d.onclose=()=>{if(opener?.isConnected&&!opener.closest('[hidden]'))opener.focus({preventScroll:true})};
    build(body,footer,d);
    d.showModal();(body.querySelector('input[type="search"]')||close).focus({preventScroll:true});artRefresh();
    return d;
  }
  const ux={};
  ux.exportData=()=>backupEnvelope(state,{matchBuild:window.companionMatchData?.get()||{},artwork:artOn,learning:window.companionLearning?.get()||'standard'});
  ux.validateBackup=raw=>backupCore(raw,validated,h=>H.has(h),n=>I.has(n));
  ux.restoreExtras=raw=>{
    if(raw.version===2)return;
    const x=cleanExtras(raw.extras,h=>H.has(h),n=>I.has(n));
    window.companionMatchData?.set(x.matchBuild);artSet(x.artwork);window.companionLearning?.set(x.learning);
  };
  function settings(opener){
    modal('settings','Settings',(body,footer,d)=>{
      const row=(label,controls)=>{const r=el('div','ux-settings-row');r.append(el('strong','',label),controls);body.append(r)};
      const seg=(entries,value,change)=>{
        const g=el('div','ux-segments');for(const [v,label] of entries){const b=button(label,()=>{change(v);[...g.children].forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.value===v))) });b.dataset.value=v;b.setAttribute('aria-pressed',String(v===value));g.append(b)}return g
      };
      row('Theme',seg([['dark','Dark'],['light','Light']],state.theme,v=>{state.theme=v;applyTheme();persist()}));
      row('Explanations',seg(MODES.map(v=>[v,v[0].toUpperCase()+v.slice(1)]),window.companionLearning.get(),v=>window.companionLearning.set(v)));
      row('Artwork',seg([['on','On'],['off','Off']],artOn?'on':'off',v=>artSet(v==='on')));
      body.append(el('h3','','Artwork and offline use'));
      const art=el('div','ux-setting-actions');art.append(button('Reload artwork',()=>byId('artRetry').click()),button('Save offline copy',()=>byId('artPack').click()));body.append(art);
      const artStatus=el('p','muted small',byId('artStatus').textContent);body.append(artStatus);
      body.append(el('h3','','Your saved data'),el('p','muted small','Backup includes favorites, playtests, theme, match ownership, artwork and explanations. Older version 2 backups remain supported.'));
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
    select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));
    if(select.id==='draftHero'||select.classList.contains('offer'))refreshArtPreviews();
  }
  function picker(kind,selected,callback,opener,title){
    modal('picker',title||('Choose '+kind),(body,footer,d)=>{
      const search=el('input');search.type='search';search.placeholder=kind==='hero'?'Search heroes':'Search items or effects';search.setAttribute('aria-label',search.placeholder);
      const grid=el('div','ux-picker-grid');body.append(search,grid);
      function draw(){
        const q=search.value.trim(),list=(kind==='hero'?heroes:items).filter(x=>matches(q,kind==='hero'?heroText(x):itemText(x)));
        grid.replaceChildren();
        for(const x of list){const value=kind==='hero'?x.id:x.name,b=button('',()=>{d.close();callback(value)},'ux-pick');b.setAttribute('aria-pressed',String(value===selected));
          b.innerHTML=(kind==='hero'?heroArt(x):itemArt(x))+'<span><strong>'+esc(x.name)+'</strong><small>'+esc(kind==='hero'?x.weaponClass:cats[colors.indexOf(x.color)]+' · '+(x.tier===5?'Brawl':'Tier '+x.tier))+'</small></span>';grid.append(b)}
        if(!list.length)grid.append(el('p','muted','No matches.'));artRefresh()
      }
      search.oninput=draw;draw();
      if(kind==='item')footer.append(button('Clear selection',()=>{d.close();callback('')}));
      footer.append(button('Cancel',()=>d.close()));
    },opener)
  }
  function bindPicker(select,kind,after){
    if(!select||select.nextElementSibling?.classList.contains('ux-selection'))return;
    select.classList.add('ux-hidden');
    const b=button('',()=>picker(kind,select.value,v=>{setSelect(select,v);sync();after?.(v)},b,select.getAttribute('aria-label')||('Choose '+kind)),'ux-selection');
    b.dataset.uxFor=select.id;
    const sync=()=>{if(b.dataset.selected===select.value)return;b.dataset.selected=select.value;const x=kind==='hero'?H.get(select.value):I.get(select.value);b.innerHTML=x?(kind==='hero'?heroArt(x):itemArt(x))+'<span>'+esc(x.name)+'</span>':'<span>Choose '+kind+'…</span>';b.setAttribute('aria-label',(x?x.name+', change ':'Choose ')+kind);artRefresh()};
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
  const cardPalette=['#b1a1df','#d2a86c','#81bfc7','#a4c29a','#cd9aaf','#8faad5','#d1a68a','#a0b8b5'];
  function cardInk(id){let hash=0;for(const c of id)hash=(hash*31+c.charCodeAt(0))>>>0;return cardPalette[hash%cardPalette.length]}
  ux.heroTile=h=>{
    const gun=WF.profile(h);
    const handling=[gun?.fires||h.weaponClass,gun?.range?gun.range+' range':''].filter(Boolean);
    const playstyle=h.tags.slice(0,2);
    const strip=(kind,values)=>'<span class="ux-card-strip '+kind+'">'+values.map(v=>'<span class="ux-card-tag">'+esc(v)+'</span>').join('')+'</span>';
    // Use the original image key and fallback; existing art loader handles all candidates.
    const portrait='<span class="hero-art ux-card-portrait"><span class="art-fallback" aria-hidden="true">'+esc(h.name[0])+'</span><img data-art="'+artKey('hero',h.name)+'" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"></span>';
    return '<article class="tile ux-hero" data-hero="'+esc(h.id)+'" style="--card-ink:'+cardInk(h.id)+'"><button class="ux-hero-open" data-go="hero/'+esc(h.id)+'" aria-label="Open '+esc(h.name)+' profile"><span class="ux-card-stage">'+portrait+'<span class="ux-card-name">'+esc(h.name)+'</span></span><span class="ux-card-strips">'+strip('weapon-strip',handling)+strip('style-strip',playstyle)+'</span></button>'+star(h)+'<div class="ux-mix" role="img" aria-label="'+esc(h.ratio.map((n,i)=>cats[i]+' '+n+'%').join(', '))+'">'+h.ratio.map((v,i)=>'<span class="'+colors[i].toLowerCase()+'" style="width:'+v+'%"></span>').join('')+'</div><div class="ux-hero-actions"><button data-ux-quick="'+esc(h.id)+'" aria-label="Quick view '+esc(h.name)+'">Quick view</button><button data-go="hero/'+esc(h.id)+'/builds" aria-label="Open '+esc(h.name)+' builds">Builds</button></div></article>';
  };
  function quick(h,opener){
    modal('quick',h.name,(body,footer)=>{
      const info=el('div','ux-quick-head');info.innerHTML=heroArt(h,true)+'<div><h3>'+esc(h.role)+'</h3><p class="muted">'+esc(h.weapon)+' · '+h.mag+' rounds</p></div>';body.append(info);
      const rest=el('div');rest.innerHTML=feelCard(h)+bar(h.ratio)+'<h3>Combat loop</h3><p>'+esc(h.loop)+'</p><h3>Abilities</h3>'+abilities(h);body.append(rest);
      footer.innerHTML='<button data-go="hero/'+esc(h.id)+'">Full profile</button><button data-go="hero/'+esc(h.id)+'/builds" class="primary">Builds</button>';
      const actions=el('div','ux-quick-actions');actions.innerHTML='<button data-draft="'+esc(h.id)+'">Draft</button><button data-compare="'+esc(h.id)+'">Compare</button><button data-track="'+esc(h.id)+'">Log playtest</button>';body.append(actions);
    },opener)
  }
  const FILTER_IDS=['weaponFilter','tagFilter','colorFilter','viewFilter',...GUN_IDS];
  function filtered(h,overrideId,overrideValue){
    const v=id=>id===overrideId?overrideValue:byId(id).value;
    const q=byId('heroSearch').value,g=WF.profile(h),c=v('colorFilter'),view=v('viewFilter');
    return matches(q,heroText(h))&&(!v('weaponFilter')||h.weaponClass===v('weaponFilter'))&&(!v('tagFilter')||h.tags.includes(v('tagFilter')))&&(!c||h.ratio[cats.indexOf(c)]===Math.max(...h.ratio))&&(!view||view==='favorites'&&state.favorites.includes(h.id)||view==='shortlist'&&h.shortlist)&&WF.fields.every(f=>!v('gun_'+f.key)||g?.[f.key]===v('gun_'+f.key));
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
      const redraw=()=>{filterGroups(body,FILTER_IDS,redraw);done.textContent='Show '+heroes.filter(h=>filtered(h)).length+' heroes';ux.syncRosterMode()};
      footer.append(button('Reset',()=>{clearFilters();redraw()}),done);redraw()
    },opener)
  }
  const heroFilters=byId('heroFilters'),modebar=el('div','ux-modebar'),weaponPanel=el('div','ux-weapon-panel'),active=el('div','ux-active');
  const allMode=button('All heroes',()=>{clearFilters();go('heroes');ux.syncRosterMode()}),weaponMode=button('Weapon Feel',()=>{go('weapons');ux.syncRosterMode()}),favMode=button('Favorites',()=>{byId('viewFilter').value='favorites';go('heroes');renderHeroes();ux.syncRosterMode()});
  modebar.append(allMode,weaponMode,favMode);heroFilters.before(modebar);heroFilters.after(weaponPanel,active);
  ux.syncRosterMode=()=>{
    const weapon=location.hash.split('/')[0]==='#weapons',fav=byId('viewFilter').value==='favorites';
    allMode.setAttribute('aria-pressed',String(!weapon&&!fav));weaponMode.setAttribute('aria-pressed',String(weapon));favMode.setAttribute('aria-pressed',String(!weapon&&fav));
    weaponPanel.hidden=!weapon;if(weapon)filterGroups(weaponPanel,GUN_IDS,()=>ux.syncRosterMode());
    active.replaceChildren();
    const ids=FILTER_IDS.filter(id=>byId(id).value);
    for(const id of ids){const s=byId(id);active.append(button(s.selectedOptions[0]?.textContent+' ×',()=>{setSelect(s,'');ux.syncRosterMode()}))}
    byId('filterToggle').textContent='Filters'+(ids.length?' ('+ids.length+')':'');byId('filterToggle').setAttribute('aria-haspopup','dialog');byId('filterToggle').removeAttribute('aria-expanded');
    byId('heroActive').classList.add('ux-hidden');
  };
  ux.renderWeaponMode=()=>{renderHeroes();ux.syncRosterMode()};
  byId('filterToggle').onclick=()=>openFilters(byId('filterToggle'));
  byId('heroGrid')&&new MutationObserver(()=>ux.syncRosterMode()).observe(byId('heroGrid'),{childList:true});
  // Shop board uses the existing search/filter controls and detail modal.
  const shopFilter=el('div','ux-shop-filter');byId('itemGrid').before(shopFilter);
  const mobile=window.matchMedia('(max-width:700px)');
  const colorTabs=el('div','ux-segments'),tierTabs=el('div','ux-segments');shopFilter.append(colorTabs,tierTabs);
  for(const [v,label] of [['','All colors'],['Orange','Weapon'],['Green','Vitality'],['Purple','Spirit']]){
    const b=button(label,()=>{setSelect(byId('itemColor'),v)});b.dataset.value=v;colorTabs.append(b)
  }
  for(const [v,label] of [['','All tiers'],['1','Tier 1'],['2','Tier 2'],['3','Tier 3'],['4','Tier 4'],['5','Brawl']]){
    const b=button(label,()=>setSelect(byId('itemTier'),v));b.dataset.value=v;tierTabs.append(b)
  }
  byId('itemColor').classList.add('ux-hidden');byId('itemTier').classList.add('ux-hidden');
  ux.renderItems=()=>{
    const q=byId('itemSearch').value.trim(),c=byId('itemColor').value,t=byId('itemTier').value;
    const grid=byId('itemGrid');grid.classList.add('ux-shop');grid.dataset.color=c||'';
    const colorsShown=c?[c]:colors;
    const visible=items.filter(i=>(!t||i.tier===Number(t))&&colorsShown.includes(i.color)&&matches(q,itemText(i)));
    byId('itemCount').textContent=visible.length+' of '+items.length;
    [...colorTabs.children].forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===c)));
    [...tierTabs.children].forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===t)));
    grid.replaceChildren();
    for(const group of shopGroups(items).filter(g=>!t||g.tier===Number(t))){
      const section=el('section','ux-shop-tier');section.append(el('h2','',group.tier===5?'Street Brawl legendary':'Tier '+group.tier));const row=el('div','ux-shop-row');section.append(row);
      for(const column of group.columns){const i=colors.indexOf(column.color),col=el('div','ux-shop-col');col.dataset.color=column.color;col.style.setProperty('--ux-color','var(--'+column.color.toLowerCase()+')');col.append(el('h3','',cats[i]));const tiles=el('div','ux-shop-items');
        for(const item of column.items){const hit=!q||matches(q,itemText(item)),b=el('button','ux-shop-tile'+(q?(hit?' ux-hit':' ux-dim'):''));b.type='button';b.dataset.item=item.name;b.innerHTML=itemArt(item)+'<span>'+esc(item.name)+'</span>';b.setAttribute('aria-label',item.name+' · '+cats[i]+' · '+(group.tier===5?'Brawl legendary':'Tier '+group.tier));tiles.append(b)}
        if(!column.items.length)tiles.append(el('span','muted small','No items'));col.append(tiles);row.append(col)
      }
      grid.append(section)
    }
    if(!visible.length)grid.prepend(el('p','notice','No items match these filters. Try another search or category.'));
    artRefresh()
  };
  // Compare aligned rows, no inferred winners.
  ux.compare=()=>{
    const a=H.get(byId('compareA').value),b=H.get(byId('compareB').value);if(!a||!b)return;
    const row=(name,left,right)=>'<tr><td>'+left+'</td><th scope="row">'+name+'</th><td>'+right+'</td></tr>';
    const title=h=>heroArt(h)+'<h3>'+esc(h.name)+'</h3>';
    const val=(h,k)=>esc(h[k]??'—');
    const body=row('Hero',title(a),title(b))+[['Weapon','weapon'],['Class','weaponClass'],['Magazine','mag'],['Burst','burst'],['RPM','rpm'],['Playstyle','role']].map(([label,k])=>row(label,val(a,k),val(b,k))).join('')+
      row('Build mix',bar(a.ratio),bar(b.ratio))+row('Abilities',abilities(a),abilities(b))+row('Build starters',a.stages[0].items.map(itemButton).join(''),b.stages[0].items.map(itemButton).join(''))+row('Profile','<button data-go="hero/'+esc(a.id)+'">Full profile</button>','<button data-go="hero/'+esc(b.id)+'">Full profile</button>');
    byId('compareResult').innerHTML='<div class="panel"><table class="ux-compare-table"><tbody>'+body+'</tbody></table><p class="notice">Historical weapon values are retained. A larger value is not automatically better; missing values are shown as —.</p></div>';artRefresh()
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
    const guideResults=chapters.filter(c=>matches(q,c.textContent)).map(c=>({name:c.querySelector('summary').textContent.trim(),reason:'Matching guide chapter',go:'learn/'+c.id}));
    const termResults=(window.companionLearning?.search(q)||[]).map(t=>({name:t.name,reason:t.description,term:t.name}));
    const groups=[['Heroes',heroResults],['Items',itemResults],['Abilities',abilityResults],['Guide',guideResults],['Glossary',termResults]];
    for(const [name,results] of groups){
      if(!results.length)continue;
      const section=el('section','ux-search-group');section.append(el('h3','',name+' · '+results.length));
      const list=expanded.has(name)?results:results.slice(0,5);
      for(const r of list){
        const b=button('',()=>{rememberSearch(q);if(r.term){searchDialog.close();window.companionLearning.openTerm(r.term,byId('globalButton'))}else if(r.item){searchDialog.close();openItem(r.item)}else go(r.go)},'ux-search-result');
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
  // A compact mobile navigation bar retains every desktop route via More.
  const mobileNav=el('nav','ux-mobile-nav');mobileNav.setAttribute('aria-label','Mobile navigation');
  for(const [id,label,icon] of [['home','Home','⌂'],['heroes','Heroes','◈'],['items','Items','▦'],['draft','Draft','▤']]){
    const a=el('a');a.href='#'+id;a.dataset.nav=id;const i=el('span','',icon);i.setAttribute('aria-hidden','true');a.append(i,document.createTextNode(label));mobileNav.append(a)
  }
  const more=button('More',()=>modal('more','More tools',(body,footer,d)=>{
    for(const [id,label] of [['compare','Compare heroes'],['tracker','Playtests'],['learn','Learn Deadlock']])body.append(button(label,()=>{d.close();go(id)},'ux-selection'));
    body.append(button('Glossary',()=>{d.close();window.companionLearning.open(more)},'ux-selection'),button('Settings',()=>{d.close();settings(more)},'ux-selection'));footer.append(button('Done',()=>d.close()))
  },more));
  more.prepend(el('span','','⋯'));mobileNav.append(more);document.body.append(mobileNav);
  function syncMobile(){const page=document.querySelector('.page:not([hidden])')?.id;more.setAttribute('aria-pressed',String(['compare','tracker','learn'].includes(page)));for(const a of mobileNav.querySelectorAll('[data-nav]')){if(a.dataset.nav===(page==='profile'?'heroes':page))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}}
  // Guide progress shares the existing version-2 core state, so backups include it.
  const continueReading=button('',()=>go('learn/'+state.lastChapter),'ux-continue');continueReading.hidden=true;
  byId('recent').after(continueReading);
  function syncReading(){const c=byId(state.lastChapter||'');continueReading.hidden=!c;if(c)continueReading.textContent='Continue reading: '+c.querySelector('summary').textContent.trim()}
  byId('chapters').addEventListener('toggle',e=>{if(e.target.matches('.chapter')&&e.target.open&&!byId('learn').hidden){state.lastChapter=e.target.id;persist();syncReading()}},true);
  window.CompanionUX=ux;
  const settingsButton=button('⚙',()=>settings(settingsButton),'ux-settings-open');settingsButton.setAttribute('aria-label','Settings');settingsButton.title='Settings';
  const top=document.querySelector('.top-controls');top.append(settingsButton);
  const searchButton=byId('globalButton');searchButton.textContent='Search';searchButton.setAttribute('aria-label','Search');searchButton.title='Search (Ctrl+K)';
  const glossaryButton=top.querySelector('.dl-glossary-open');if(glossaryButton){glossaryButton.textContent='?';glossaryButton.setAttribute('aria-label','Glossary');glossaryButton.title='Glossary'}
  byId('exportData').closest('.panel').classList.add('ux-backup-panel');
  const homeTools=byId('homeTools');homeTools.previousElementSibling.classList.add('ux-hidden');homeTools.classList.add('ux-hidden');
  function updateHome(){
    const recent=state.recent[0],primary=byId('home').querySelector('.hero-banner .primary');
    if(primary&&recent&&H.has(recent)){primary.dataset.go='hero/'+recent+'/builds';primary.textContent='Continue: '+H.get(recent).name+' build'}else if(primary){primary.dataset.go='hero/wraith/builds';primary.textContent="Open Wraith's build"}
    const r=byId('recent');r.hidden=!state.recent.length;r.previousElementSibling.hidden=r.hidden;
  }
  for(const id of ['draftHero','compareA','compareB'])bindPicker(byId(id),'hero');
  for(const id of ['offer1','offer2','offer3'])bindPicker(byId(id),'item',()=>{if($$('.offer').every(x=>x.value))rankDraft();else byId('draftResults').replaceChildren()});
  bindPicker(byId('ownedSelect'),'item',v=>{if(v)byId('addOwned').click()});
  byId('addOwned').classList.add('ux-hidden');
  for(const [id,labels] of [['draftStyle',{hybrid:'Suggested',weapon:'Weapon',spirit:'Spirit',vitality:'Vitality'}],['draftRound',null],['draftNeed',{'':'None'}]])segments(byId(id),labels);
  if(mobile.matches&&!byId('itemColor').value)byId('itemColor').value='Orange';
  const swap=button('Swap heroes',()=>{const a=byId('compareA'),b=byId('compareB'),v=a.value;a.value=b.value;b.value=v;compare();syncPickers()});byId('compareResult').before(swap);
  const draftReset=byId('resetOffers'),oldReset=draftReset.onclick;draftReset.onclick=e=>{oldReset(e);syncPickers()};
  const draftHero=byId('draftHero'),oldHero=draftHero.onchange;draftHero.onchange=e=>{oldHero(e);syncPickers()};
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
