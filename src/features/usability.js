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
    "#heroGrid{grid-template-columns:repeat(auto-fill,minmax(min(100%,220px),1fr));gap:20px;align-items:start}\n#heroGrid .tile.ux-hero{padding:10px 10px 12px!important;gap:8px!important;border:1px solid var(--line)!important;border-radius:18px;background:var(--surface)!important;box-shadow:none;overflow:visible}\n#heroGrid .ux-card-stage{height:auto;aspect-ratio:280/330;border-radius:14px;overflow:hidden;background:radial-gradient(120% 90% at 50% 20%,color-mix(in srgb,var(--card-ink) 38%,#1b2029),#141820 70%)}\n#heroGrid .ux-card-stage::before{display:none}#heroGrid .ux-card-stage::after{inset:auto 0 0;height:38%;border:0;border-radius:0;background:linear-gradient(transparent,#0b0d11e6);z-index:0}\n#heroGrid .ux-card-stage .hero-art.ux-card-portrait{inset:0;width:auto;height:auto;border-radius:14px;z-index:-1}\n#heroGrid .ux-card-portrait img{object-fit:cover;object-position:center top;mask-image:none}\n#heroGrid .ux-card-stage .ux-card-name,#heroGrid .ux-card-stage:has(.hero-art img.ready) .ux-card-name{inset:auto 0 0;text-align:left;padding:16px 14px 12px;background:none;font:800 1.35rem/1.1 system-ui,sans-serif;z-index:3}\n#heroGrid .ux-hero>.star{top:16px;right:16px;border-radius:10px;background:#0e1116cc;border:1px solid #ffffff44;box-shadow:none}\n#heroGrid .ux-stamps{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin:12px 0 0}\n#heroGrid .ux-stamp{--ink:#e4d9c3;display:inline-block;padding:5px 8px 4px;color:var(--ink);border:2px solid var(--ink);border-radius:3px;box-shadow:inset 0 0 0 1.5px var(--surface),inset 0 0 0 2.5px var(--ink);background:color-mix(in srgb,var(--ink) 9%,transparent);font:600 .82rem/1.05 Impact,Haettenschweiler,Arial Narrow,sans-serif;text-transform:uppercase;letter-spacing:.05em;white-space:nowrap;transform:rotate(-2.5deg)}\n#heroGrid .ux-stamp.range{transform:rotate(1.8deg)}#heroGrid .ux-stamp.single{--ink:#91a9cb}#heroGrid .ux-stamp.burst{--ink:#b6a1cc}#heroGrid .ux-stamp.auto{--ink:#c77f71}#heroGrid .ux-stamp.spread{--ink:#c9a16e}#heroGrid .ux-stamp.beam{--ink:#86b5a4}#heroGrid .ux-stamp.splash{--ink:#c28ea8}\n#heroGrid .ux-decoline{display:flex;align-items:center;justify-content:center;gap:6px;margin:14px 0 2px;color:#bca477;font:small-caps .94rem Georgia,serif;letter-spacing:.04em;text-align:center;flex-wrap:wrap}\n#heroGrid .ux-decoline::before,#heroGrid .ux-decoline::after{content:\"\";flex:1;min-width:8px;height:3px;border-top:1px solid #7e6b47;border-bottom:1px solid #7e6b47}#heroGrid .ux-decoline i{font-style:normal;font-size:9px;color:inherit}\nhtml.light #heroGrid .ux-stamp{--ink:#67502c}html.light #heroGrid .ux-stamp.single{--ink:#3b6087}html.light #heroGrid .ux-stamp.burst{--ink:#735786}html.light #heroGrid .ux-stamp.auto{--ink:#913e34}html.light #heroGrid .ux-stamp.spread{--ink:#815b2c}html.light #heroGrid .ux-stamp.beam{--ink:#3c6b58}html.light #heroGrid .ux-stamp.splash{--ink:#865271}html.light #heroGrid .ux-decoline{color:#78551c}\n#heroGrid .ux-hero .ux-mix{height:6px;margin:4px 0 0}#heroGrid .ux-hero .ux-hero-actions button{border-radius:10px}",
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
  rootStyle.textContent += '\n' + "/* Game-inspired chrome. Keep the roster's ink stamps and brass playstyle line. */\n:root{--game-head:\"Bahnschrift SemiCondensed\",\"Bahnschrift\",\"Avenir Next Condensed\",\"DIN Condensed\",\"Roboto Condensed\",\"Arial Narrow\",system-ui,sans-serif;--bg:#191918;--surface:#22211f;--surface2:#2b2926;--line:#49463e;--fg:#e9dfcb;--muted:#b8b2a5;--accent:#b9beac;--orange:#d0ab7c;--green:#a4bd92;--purple:#bca7ce;--game-frame:#8b887b;--game-title:#b8b7a7;--game-active:#e5dbc4;--game-active-text:#24231f;--game-hover:#35342f;--game-switch:#3e4c3d;--art-grade:saturate(.74) sepia(.10)}\nbody.light{--bg:#eae5d9;--surface:#f6f0e5;--surface2:#e1dbcd;--line:#b5aea0;--fg:#333129;--muted:#605c50;--accent:#526452;--orange:#775020;--green:#46643a;--purple:#69547f;--game-frame:#787568;--game-title:#4f584b;--game-active:#4e604d;--game-active-text:#fff8e7;--game-hover:#d5d5c6;--game-switch:#d2dccc}\n.top,.nav,.panel,.tile,.chapter{border-color:var(--line)}.panel,.chapter{border-radius:6px}\n.page>.page-title h1,.page>h1,.page h2,.ux-dialog-head h2,.dialog-head h2,.ux-filter-block h3{font-family:var(--game-head);font-stretch:condensed;font-weight:750;letter-spacing:.025em;text-transform:uppercase;color:var(--game-title)}\n.page .hero-banner h1,.page .profile-head h1{color:#f1e4c8}.page .hero-banner h1{font-family:var(--game-head);font-weight:800;text-transform:uppercase;letter-spacing:.01em}\nbody.light .page .profile-head h1{color:var(--fg)}\n.top .wordmark,.nav a{font-family:var(--game-head);font-weight:750;text-transform:uppercase;letter-spacing:.04em}.nav a{border-radius:3px}.nav a[aria-current=page]{color:var(--game-active-text);background:var(--game-active);box-shadow:none}\nbutton:not(.star):not(.ux-hero-open):not(.ux-pick):not(.ux-selection):not(.ux-search-result):not(.ux-shop-tile):not(.itembtn):not(.mb-toggle):not([data-learning-key]):not(.ux-switch),.filelabel{border-radius:3px}\n.top-controls button,.actions button,.ux-dialog-footer button,.ux-setting-actions button,.ux-hero-actions button,.ux-segments button,.tabbar button,.ux-modebar button,#filterToggle{font-family:var(--game-head);font-stretch:condensed;font-weight:700;text-transform:uppercase;letter-spacing:.035em}\n.ux-hero-actions button,.ux-setting-actions button,.ux-dialog-footer button:not(.primary),.top-controls button{background:var(--surface2);color:var(--fg);border-color:var(--game-frame)}\n.ux-hero-actions button:hover,.ux-setting-actions button:hover,.ux-dialog-footer button:not(.primary):hover{background:var(--game-hover);border-color:var(--accent)}\nbutton.primary:not(.ux-hero-open){position:relative;isolation:isolate;border:1px solid var(--game-frame);border-radius:2px;background:var(--surface);color:var(--fg);font-family:var(--game-head);font-weight:800;text-transform:uppercase;letter-spacing:.035em;padding:9px 25px;min-height:46px}\nbutton.primary::before,button.primary::after{content:\"\";position:absolute;pointer-events:none;z-index:-1;clip-path:polygon(12px 0,calc(100% - 12px) 0,100% 50%,calc(100% - 12px) 100%,12px 100%,0 50%)}\nbutton.primary::before{inset:4px 5px;background:var(--game-frame)}button.primary::after{inset:5.5px 7px;background:var(--surface)}\nbutton.primary:not(:disabled):hover{border-color:var(--accent)}button.primary:not(:disabled):hover::before{background:var(--accent)}button.primary:not(:disabled):hover::after{background:var(--game-hover)}\n.hero-banner .actions button.primary{--surface:#181d1d;--fg:#f1e4c8;--game-frame:#a1aaa0;--game-hover:#2b3033;color:var(--fg);background:var(--surface)}\n.ux-segments:not(.ux-rating-row .ux-segments){gap:2px}.ux-segments button[aria-pressed=\"true\"],.tabbar button[aria-pressed=\"true\"]{background:var(--game-active);color:var(--game-active-text);border-color:var(--game-active)}\n.ux-chip-row button,.ux-modebar button,.ux-active button{border-radius:999px!important}.ux-chip-row button[aria-pressed=\"true\"],.ux-modebar button[aria-pressed=\"true\"]{background:var(--game-active);color:var(--game-active-text);border-color:var(--game-active)}\n#heroGrid .tile.ux-hero{border-radius:12px}#heroGrid .ux-card-stage,#heroGrid .ux-card-stage .hero-art.ux-card-portrait{border-radius:8px}\n#heroGrid .ux-card-stage .ux-card-name,#heroGrid .ux-card-stage:has(.hero-art img.ready) .ux-card-name{font-family:var(--game-head);font-weight:800;font-stretch:condensed;text-transform:uppercase;letter-spacing:.01em;color:#f1e4c8}\n#heroGrid .ux-hero .ux-hero-actions button{border-radius:3px;font-size:.82rem}\nbody.light #heroGrid .ux-stamp{--ink:#67502c}body.light #heroGrid .ux-stamp.single{--ink:#3b6087}body.light #heroGrid .ux-stamp.burst{--ink:#735786}body.light #heroGrid .ux-stamp.auto{--ink:#913e34}body.light #heroGrid .ux-stamp.spread{--ink:#815b2c}body.light #heroGrid .ux-stamp.beam{--ink:#3c6b58}body.light #heroGrid .ux-stamp.splash{--ink:#865271}body.light #heroGrid .ux-decoline{color:#78551c}\n.ux-dialog,dialog:not(.ux-dialog){border-radius:6px;box-shadow:0 24px 70px #0009;border-color:var(--game-frame)}\n.ux-dialog-head,.ux-dialog-footer{background:var(--surface);border-color:var(--line)}\n.ux-dialog-head{padding:18px 22px 10px}.ux-dialog-body{padding:12px 22px 16px}.ux-dialog-footer{align-items:center;padding:12px 22px}\n.ux-dialog-head h2{font-size:1.65rem}\n.ux-dialog-body{position:relative;isolation:isolate}.ux-dialog-body::before{content:\"\";position:absolute;right:0;top:0;width:min(210px,42%);aspect-ratio:1;pointer-events:none;z-index:-1;opacity:.12;background:radial-gradient(circle,transparent 24%,var(--game-title) 24.5%,transparent 25.5%,transparent 40%,var(--game-title) 40.5%,transparent 41.5%,transparent 47%,var(--game-title) 47.5%,transparent 48.5%),repeating-conic-gradient(from 22.5deg,transparent 0 43deg,var(--game-title) 43deg 44deg,transparent 44deg 45deg);mask-image:radial-gradient(circle,#000 48%,transparent 70%)}\nhtml.art-disabled .ux-dialog-body::before{display:none}\n.ux-settings-row{padding:12px 0;margin:0;border-bottom:1px solid var(--line)}.ux-settings-row strong{font-weight:650}\n.ux-switch{position:relative;min-width:88px;width:88px;height:44px;min-height:44px;padding:0;border-radius:3px;background:var(--bg);border:1px solid var(--game-frame);font-family:var(--game-head);font-weight:750;letter-spacing:.04em;color:var(--muted)}\n.ux-switch::before{content:\"\";position:absolute;top:5px;left:5px;width:30px;height:32px;border-radius:2px;background:var(--game-frame);transition:transform .15s}\n.ux-switch::after{content:\"OFF\";position:absolute;right:8px;top:50%;transform:translateY(-50%);font-size:.8rem}\n.ux-switch[aria-checked=\"true\"]{background:var(--game-switch);color:var(--fg)}.ux-switch[aria-checked=\"true\"]::before{transform:translateX(46px);background:var(--game-active)}.ux-switch[aria-checked=\"true\"]::after{content:\"ON\";left:10px;right:auto}\n.ux-escape-hint{display:inline-flex;gap:7px;align-items:center;margin-right:auto;color:var(--muted);font-family:var(--game-head);font-size:.8rem;text-transform:uppercase;font-weight:700;white-space:nowrap}.ux-escape-hint kbd{background:var(--game-frame);color:#fff;padding:3px 5px;border-radius:2px;font-weight:700}\n.ux-rating-row .ux-segments{gap:6px}.ux-rating-row button{font-size:1.12rem;font-weight:750;min-height:48px}.ux-rating-row button[aria-pressed=\"true\"]{transform:rotate(-4deg) scale(1.04);box-shadow:0 3px 8px #0005;border:2px solid var(--game-frame)}\n@media(prefers-reduced-motion:reduce){.ux-rating-row button[aria-pressed=\"true\"]{transform:none}.ux-switch::before{transition:none}}\n@media(max-width:700px){#heroGrid{grid-template-columns:repeat(auto-fill,minmax(min(100%,160px),1fr));gap:10px}#heroGrid .tile.ux-hero{padding:7px 7px 9px!important}#heroGrid .ux-card-stage{min-height:146px}#heroGrid .ux-stamp{font-size:.72rem;padding:4px 6px}#heroGrid .ux-stamps{gap:5px}#heroGrid .ux-decoline{font-size:.82rem;gap:4px}#heroGrid .ux-hero .ux-hero-actions button{font-size:.72rem}#heroGrid .ux-card-stage .ux-card-name,#heroGrid .ux-card-stage:has(.hero-art img.ready) .ux-card-name{font-size:1.12rem;padding:12px 8px 8px}.ux-dialog-head,.ux-dialog-body,.ux-dialog-footer{padding:12px}.ux-dialog-footer{flex-wrap:wrap}.ux-escape-hint{font-size:.72rem}.ux-dialog-head h2{font-size:1.4rem}}";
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
    const hint=el('span','ux-escape-hint');hint.setAttribute('aria-hidden','true');hint.append(el('kbd','','ESC'),el('span','','Back'));footer.prepend(hint);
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
      const artworkSwitch=button('',()=>{artSet(!artOn);artworkSwitch.setAttribute('aria-checked',String(artOn))},'ux-switch');artworkSwitch.setAttribute('role','switch');artworkSwitch.setAttribute('aria-label','Game artwork');artworkSwitch.setAttribute('aria-checked',String(artOn));row('Artwork',artworkSwitch);
      const motionSwitch=button('',()=>{state.reduceMotion=!state.reduceMotion;applyTheme();persist();motionSwitch.setAttribute('aria-checked',String(!!state.reduceMotion));window.dispatchEvent(new Event('companion-motion-change'))},'ux-switch');motionSwitch.setAttribute('role','switch');motionSwitch.setAttribute('aria-label','Reduce motion');motionSwitch.setAttribute('aria-checked',String(!!state.reduceMotion));row('Reduce motion',motionSwitch);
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
      const grid=el('div','ux-picker-grid');let category='',tier='';body.append(search);if(kind==='item'){grid.classList.add('zip-item-picker');const group=(name,entries,change)=>{const row=el('div','ux-segments');row.setAttribute('role','group');row.setAttribute('aria-label',name);for(const [value,label] of entries){const b=button(label,()=>{change(value);for(const x of row.children)x.setAttribute('aria-pressed',String(x===b));draw()});b.setAttribute('aria-pressed',String(value===''));row.append(b)}body.append(row)};group('Item color',[['','All'],['Orange','Weapon'],['Green','Vitality'],['Purple','Spirit']],v=>category=v);group('Item tier',[['','All'],['1','T1'],['2','T2'],['3','T3'],['4','T4'],['5','Brawl']],v=>tier=v)}body.append(grid);
      function draw(){
        const q=search.value.trim(),list=(kind==='hero'?heroes:items).filter(x=>matches(q,kind==='hero'?heroText(x):itemText(x)));
        grid.replaceChildren();
        for(const x of list.filter(x=>kind!=='item'||((!category||x.color===category)&&(!tier||x.tier===Number(tier))))){const value=kind==='hero'?x.id:x.name,b=button('',()=>{d.close();callback(value)},'ux-pick');b.setAttribute('aria-pressed',String(value===selected));
          b.dataset.kind=kind;if(kind==='item'){b.dataset.color=x.color;b.dataset.itemTip=x.name;}b.innerHTML=(kind==='hero'?heroArt(x):itemArt(x))+'<span><strong>'+esc(x.name)+'</strong><small>'+esc(kind==='hero'?x.weaponClass:cats[colors.indexOf(x.color)]+' · '+(x.tier===5?'Brawl':'Tier '+x.tier))+'</small></span>';grid.append(b)}
        if(!grid.children.length)grid.append(el('p','muted','No matches.'));artRefresh()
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
    return [...new Set([...fallback.filter(v=>v.startsWith('data:')), ...(artOn&&local?[local]:[]), ...fallback])];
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
    return '<article class="tile ux-hero" data-hero="'+esc(h.id)+'" style="--card-ink:'+cardInk(h.id)+'"><button class="ux-hero-open" data-go="hero/'+esc(h.id)+'" aria-label="Open '+esc(h.name)+' profile"><span class="ux-card-stage">'+portrait+'<span class="ux-card-name">'+esc(h.name)+'</span></span>'+metadata+'</button>'+star(h)+'<div class="ux-mix" role="img" aria-label="'+esc(h.ratio.map((n,i)=>cats[i]+' '+n+'%').join(', '))+'">'+h.ratio.map((v,i)=>'<span class="'+colors[i].toLowerCase()+'" style="width:'+v+'%"></span>').join('')+'</div><div class="ux-hero-actions"><button data-ux-quick="'+esc(h.id)+'" aria-label="Quick view '+esc(h.name)+'">Quick view</button><button data-go="hero/'+esc(h.id)+'/builds" aria-label="Open '+esc(h.name)+' builds">Builds</button></div></article>';
  };
  function quick(h,opener){
    modal('quick',h.name,(body,footer)=>{
      const info=el('div','ux-quick-head');info.innerHTML=heroArt(h,true)+'<div><h3>'+esc(h.role)+'</h3><p class="muted">'+esc(h.weapon)+' · '+h.mag+' rounds</p></div>';body.append(info);
      const rest=el('div');rest.innerHTML=feelCard(h)+bar(h.ratio)+'<h3>Combat loop</h3><p>'+esc(h.loop)+'</p><h3>Abilities</h3>'+abilities(h);body.append(rest);
      footer.innerHTML='<button data-go="hero/'+esc(h.id)+'">Full profile</button><button data-go="hero/'+esc(h.id)+'/builds" class="primary">Builds</button>';
      const actions=el('div','ux-quick-actions');actions.innerHTML='<button data-draft="'+esc(h.id)+'">Draft</button><button data-compare="'+esc(h.id)+'">Compare</button><button data-track="'+esc(h.id)+'">Log playtest</button>';body.append(actions);
    },opener)
  }
  const FILTER_IDS=['gun_fires','gun_range','tagFilter','viewFilter'];
  const fireFilter=byId('gun_fires');if(fireFilter){for(const o of [...fireFilter.options])if(['beam','splash'].includes(o.value.toLowerCase()))o.remove();fireFilter.add(new Option('Other','Other'))}
  const styleFilter=byId('tagFilter');if(styleFilter){const allowed=['Gunplay','Mobility','Control','Support','Assassin','Tank / brawler'];for(const o of [...styleFilter.options])if(o.value&&!allowed.includes(o.value))o.remove()}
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
      const redraw=()=>{filterGroups(body,FILTER_IDS,redraw);done.textContent='Show '+heroes.filter(h=>filtered(h)).length+' heroes';ux.syncRosterMode()};
      footer.append(button('Reset',()=>{clearFilters();redraw()}),done);redraw()
    },opener)
  }
  const heroFilters=byId('heroFilters'),modebar=el('div','ux-modebar'),weaponPanel=el('div','ux-weapon-panel'),active=el('div','ux-active');
  const allMode=button('All heroes',()=>{clearFilters();go('heroes');ux.syncRosterMode()}),weaponMode=button('Weapon Feel',()=>{go('weapons');ux.syncRosterMode()}),favMode=button('Favorites',()=>{byId('viewFilter').value='favorites';go('heroes');renderHeroes();ux.syncRosterMode()});
  modebar.append(allMode,favMode);heroFilters.before(modebar);heroFilters.after(weaponPanel,active);
  ux.syncRosterMode=()=>{
    const weapon=location.hash.split('/')[0]==='#weapons',fav=byId('viewFilter').value==='favorites';
    allMode.setAttribute('aria-pressed',String(!weapon&&!fav));weaponMode.setAttribute('aria-pressed',String(weapon));favMode.setAttribute('aria-pressed',String(!weapon&&fav));
    weaponPanel.hidden=false;filterGroups(weaponPanel,FILTER_IDS,()=>ux.syncRosterMode());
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
    const title=h=>heroArt(h,true)+'<h3>'+esc(h.name)+'</h3>';
    const stamp=(h,k)=>{const v=WF.profile(h)?.[k];return v?'<span class="zip-compare-stamp '+(k==='fires'?(rosterInk[v.toLowerCase()]||''):'range')+'">'+esc(v)+(k==='range'?' range':'')+'</span>':'—'};
    const val=(h,k)=>esc(h[k]??'—');
    const body=row('Hero',title(a),title(b))+row('Fires',stamp(a,'fires'),stamp(b,'fires'))+row('Range',stamp(a,'range'),stamp(b,'range'))+[['Gun','weapon'],['Class','weaponClass'],['Magazine','mag'],['Burst','burst'],['RPM','rpm']].map(([label,k])=>row(label,val(a,k),val(b,k))).join('')+row('Rhythm',esc(WF.profile(a)?.rhythm||'—'),esc(WF.profile(b)?.rhythm||'—'))+row('Style',esc(a.tags.join(' ◆ ')),esc(b.tags.join(' ◆ ')))+
      row('Build mix',bar(a.ratio),bar(b.ratio))+row('Abilities',abilities(a),abilities(b))+row('Build starters',a.stages[0].items.map(itemButton).join(''),b.stages[0].items.map(itemButton).join(''))+row('Profile','<button data-go="hero/'+esc(a.id)+'">Full profile</button><button data-draft="'+esc(a.id)+'">Draft as '+esc(a.name)+'</button>','<button data-go="hero/'+esc(b.id)+'">Full profile</button><button data-draft="'+esc(b.id)+'">Draft as '+esc(b.name)+'</button>');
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
        const b=button('',()=>{rememberSearch(q);if(r.term){searchDialog.close();window.companionLearning.openTerm(r.term,byId('globalButton'))}else if(r.item){if(!window.CompanionItemTips){searchDialog.close();openItem(r.item)}}else go(r.go)},'ux-search-result');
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
