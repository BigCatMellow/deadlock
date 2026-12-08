/* City art direction. Official Steam-hosted screenshots, no copied image files.
   Uses the existing art registry/loader. Decorative nodes are removed from offline exports. */
(() => {
  'use strict';
  const assets={
    street:{hash:'caaf254176430d69244b99e565d3d56559f1743b',label:'City street',position:'63% 53%'},
    hideout:{hash:'fa25560cf85debe669f5d4acd76cf81b0943019b',label:'Occult hideout',position:'72% 46%'},
    amber:{hash:'52159118573367c304c43fc9ed85588c0c518a19',label:'Amber shrine',position:'53% 44%'},
    blue:{hash:'ac02851ede518092df55746dbc98a199c91d7411',label:'Blue shrine',position:'56% 42%'}
  };
  const routes={home:'street',heroes:'street',items:'hideout',draft:'amber',compare:'blue',tracker:'hideout',weapons:'street',learn:'blue'};
  // Editorial mood choices, not assertions about a hero's lore or home district.
  const heroScenes={
    abrams:'street',apollo:'amber',baba:'hideout',bebop:'street',billy:'street',calico:'street',
    celeste:'blue','deadman-danny':'street',drifter:'amber',dynamo:'blue',graves:'amber','grey-talon':'street',
    haze:'street',holliday:'street',infernus:'amber',ivy:'street',kelvin:'blue','lady-geist':'hideout',
    lash:'street',mcginnis:'street',mina:'hideout',mirage:'amber','mo-krill':'street','nurse-harrow':'blue',
    paige:'hideout',paradox:'street',pocket:'hideout','rat-king':'street',rem:'hideout',seven:'blue',
    shiv:'street',silver:'street',sinclair:'hideout',solomon:'amber','the-doorman':'hideout',
    venator:'amber',victor:'amber',vindicta:'blue',viscous:'blue',violet:'blue',vyper:'street',warden:'street',wraith:'street',yamato:'amber'
  };
  const assetUrl=id=>{
    const h=assets[id].hash;
    return 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1422450/'+h+'/ss_'+h+'.1920x1080.jpg';
  };
  const pick=(page,hero)=>page==='profile'?(heroScenes[hero]||'street'):(routes[page]||'street');
  if(typeof module==='object'&&module.exports){module.exports={assets,routes,heroScenes,assetUrl,pick};return}
  if(typeof artAdd!=='function'||typeof artRefresh!=='function')return;
  const make=(tag,kind)=>{const el=document.createElement(tag);el.dataset.fx='city-'+kind;return el};
  for(const key of Object.keys(assets))artAdd('city:'+key,assetUrl(key));
  const style=make('style','styles');
  style.textContent=[
    'body:has(>[data-fx="city-wall"]){isolation:isolate}',
    '[data-fx^="city-"]:not([data-fx="city-credit"]){pointer-events:none}',
    'body>[data-fx="city-wall"]{position:fixed;inset:0;z-index:-1;overflow:hidden;display:block;width:100%;height:100%;height:100dvh}',
    '[data-fx="city-wall"] img,[data-fx="city-scene"]{width:100%;height:100%;object-fit:cover;opacity:0}',
    '[data-fx="city-wall"] img.ready{opacity:1}',
    '[data-fx="city-wall"]:has(img.ready)::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#10151bd9 0%,#10151b9c 22%,#10151b66 72%,#10151b70 100%),linear-gradient(0deg,#10151b9c,transparent 72%)}',
    'body.light [data-fx="city-wall"]:has(img.ready)::after{background:linear-gradient(90deg,#eef1f5ed 0%,#eef1f5b8 24%,#eef1f58c 75%,#eef1f599 100%)}',
    'body:has(>[data-fx="city-wall"] img.ready) [data-fx="scene-wallpaper"]{display:none}',
    'body:has(>[data-fx="city-wall"] img.ready) .nav{background:color-mix(in srgb,var(--bg) 85%,transparent)}',
    'body:has(>[data-fx="city-wall"] img.ready) .page :is(.panel,.tile){background-color:color-mix(in srgb,var(--surface) 94%,transparent)}',
    'body:has(>[data-fx="city-wall"] img.ready) :is(#profile:has(#profileStyle),#draft) :is(.panel,.rank){background:var(--surface)}',
    'body:not(.light):has(>[data-fx="city-wall"] img.ready) .page>h2,body:not(.light):has(>[data-fx="city-wall"] img.ready) .page-title h1{ text-shadow:0 2px 9px #000c}',
    '@media(max-width:600px){[data-fx="city-wall"]:has(img.ready)::after{background:#10151b91}body.light [data-fx="city-wall"]:has(img.ready)::after{background:#eef1f5b8}}',
    '.hero-banner>[data-fx="city-scene"],.section-art>[data-fx="city-scene"],.profile-head>[data-fx="city-scene"],.city-weapon-header>[data-fx="city-scene"]{position:absolute;inset:0;z-index:-3;border-radius:inherit}',
    '.hero-banner>[data-fx="city-scene"],.section-art>[data-fx="city-scene"]{z-index:-2}',
    ':is(.hero-banner,.section-art,.profile-head,.city-weapon-header)>[data-fx="city-scene"].ready{opacity:1}',
    '.hero-banner:has(>[data-fx="city-scene"].ready)>.banner-art,.hero-banner:has(>[data-fx="city-scene"].ready)>[data-fx="scene-banner"],.section-art:has(>[data-fx="city-scene"].ready)>.section-scene{visibility:hidden}',
    '.hero-banner:has(>[data-fx="city-scene"].ready){min-height:clamp(240px,28vw,390px);display:flex;flex-direction:column;justify-content:center;border-color:#a18554;box-shadow:0 12px 34px #0005}',
    '.hero-banner:has(>[data-fx="city-scene"].ready)::after{background:linear-gradient(90deg,#101719f5 0%,#101719de 35%,#10171975 68%,#10171915 100%),linear-gradient(0deg,#111819b5,transparent 55%)}',
    '.section-art:has(>[data-fx="city-scene"].ready){height:clamp(118px,16vw,190px);border-color:#827356}',
    '.section-art:has(>[data-fx="city-scene"].ready)::after{background:linear-gradient(90deg,#111819b5,#11181928 52%,#111819bb)}',
    '#profile:has(.profile-head>[data-fx="city-scene"].ready) .profile-head{position:relative;isolation:isolate;overflow:hidden;min-height:clamp(210px,27vw,340px);background:#1b2027;border-color:color-mix(in srgb,var(--role-ink,#e0b984) 50%,#555);box-shadow:0 10px 32px #0005}',
    '#profile .profile-head:has(>[data-fx="city-scene"].ready)::before{background:linear-gradient(90deg,#11161deF 0%,#11161dcC 30%,#11161d55 58%,#11161d0d 100%),linear-gradient(0deg,#11161da8,transparent 52%);z-index:-1}',
    '#profile .profile-head:has(>[data-fx="city-scene"].ready) .hero-art.large{background:transparent;mask-image:linear-gradient(90deg,transparent 0%,#000 27%,#000 92%,transparent 100%);width:min(66%,690px);z-index:-2}',
    '#profile .profile-head:has(>[data-fx="city-scene"].ready) .hero-art.large img{object-fit:contain;object-position:right bottom;filter:drop-shadow(0 8px 10px #0008);mask-image:linear-gradient(0deg,transparent 0%,#000 10%,#000 100%)}',
    '#profile .profile-head:has(>[data-fx="city-scene"].ready) h1{font-size:clamp(2.5rem,6vw,4rem);line-height:1.03;text-shadow:0 2px 18px #000}',
    '#profile .profile-head:has(>[data-fx="city-scene"].ready) p.muted{color:#f1e7d5;text-shadow:0 1px 6px #000}',
    '#profile .profile-head:has(>[data-fx="city-scene"].ready)>div:not(.hero-art){max-width:58%}',
    '#profile:has(#profileStyle) .panel,#draft .panel,#draft .rank{background:var(--surface)}',
    '#profile:has(#profileStyle) .mb-summary,#profile:has(#profileStyle) .mb-item{background:var(--surface2)}',
    '#profile:has(#profileStyle) .mb-item.is-owned{background:var(--surface)}',
    '.city-weapon-header{position:relative;isolation:isolate;overflow:hidden;min-height:135px;border:1px solid #827356;border-radius:12px;padding:16px 20px;color:#fff0db;background:#1b2027}',
    '.city-weapon-header:has(>[data-fx="city-scene"].ready)::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,#101719f2,#101719bb 40%,#10171933);pointer-events:none}',
    '.city-weapon-header p,.city-weapon-header .eyebrow,.city-weapon-header .count{color:#f1e7d5}',
    '[data-fx="city-credit"]{font-size:.72rem;color:var(--muted);text-align:right;margin:12px 0 0;opacity:.85}',
    'html.art-disabled :is([data-fx="city-wall"],[data-fx="city-scene"],[data-fx="city-credit"]){display:none!important}',
    'html.art-disabled .city-weapon-header{min-height:0;padding:0;border:0;color:var(--fg);background:none}',
    'html.art-disabled .city-weapon-header :is(p,.eyebrow,.count){color:var(--muted)}',
    '@media(max-width:600px){.hero-banner:has(>[data-fx="city-scene"].ready){min-height:240px}.section-art:has(>[data-fx="city-scene"].ready){height:108px}#profile:has(.profile-head>[data-fx="city-scene"].ready) .profile-head{min-height:200px;padding:18px}#profile .profile-head:has(>[data-fx="city-scene"].ready) .hero-art.large{width:76%;mask-image:linear-gradient(90deg,transparent,#000 48%)}#profile .profile-head:has(>[data-fx="city-scene"].ready)>div:not(.hero-art){max-width:65%}}',
    '@media(prefers-reduced-motion:reduce){[data-fx^="city-"]{animation:none!important;transition:none!important}}',
    '@media print{[data-fx^="city-"]{display:none!important}}'
  ].join('\n');
  document.head.append(style);
  function image(kind,key){
    const img=make('img',kind);img.alt='';img.setAttribute('aria-hidden','true');
    img.dataset.art='city:'+key;img.decoding='async';img.referrerPolicy='no-referrer';
    img.style.objectPosition=assets[key].position;return img;
  }
  function replaceScene(host,key){
    const old=host.querySelector(':scope > [data-fx="city-scene"]');
    if(old?.dataset.art==='city:'+key)return;
    const img=image('scene',key);
    if(old)old.replaceWith(img);else host.prepend(img);
  }
  function mount(){
    const page=document.querySelector('.page:not([hidden])');if(!page)return;
    const id=page.id;
    const hero=id==='profile'?page.querySelector('.profile-head [data-star]')?.dataset.star:null;
    const key=pick(id,hero);
    // A fixed viewport wallpaper must not sit inside the animated page. The route
    // entrance transform otherwise becomes its containing block and stacking context.
    let wall=document.body.querySelector(':scope > [data-fx="city-wall"]');
    if(wall?.dataset.cityKey!==key){
      const next=make('div','wall');next.dataset.cityKey=key;next.setAttribute('aria-hidden','true');next.append(image('wall-image',key));
      if(wall)wall.replaceWith(next);else document.body.append(next);
    }
    let host=page.querySelector(id==='profile'?'.profile-head':id==='home'?'.hero-banner':'.section-art');
    if(id==='weapons'){
      host=page.querySelector('.page-title');host?.classList.add('city-weapon-header');
    }
    if(host)replaceScene(host,key);
    let credit=page.querySelector(':scope > [data-fx="city-credit"]');
    if(!credit){
      credit=make('p','credit');const link=document.createElement('a');
      link.href='https://store.steampowered.com/app/1422450/Deadlock/';link.target='_blank';link.rel='noopener noreferrer';
      link.textContent='Environment screenshots © Valve · official game page';credit.append(link);page.append(credit);
    }
    artRefresh();
  }
  let queued=false;
  function schedule(){if(queued)return;queued=true;queueMicrotask(()=>{queued=false;mount()})}
  const main=document.querySelector('main');
  if(main)new MutationObserver(records=>{
    if(records.some(r=>r.type==='attributes'||[...r.addedNodes].some(n=>n.nodeType===1&&!n.hasAttribute('data-fx'))))schedule();
  }).observe(main,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
  window.addEventListener('hashchange',schedule);
  mount();
})();
