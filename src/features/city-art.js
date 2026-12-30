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
  // Wallpaper and feature art play different roles. Never repeat a scene on a route.
  const backdrops={home:'hideout',heroes:'blue',items:'street',draft:'hideout',compare:'street',tracker:'blue',weapons:'amber',learn:'hideout'};
  const profileBackdrop={street:'hideout',hideout:'street',amber:'street',blue:'street'};
  const identities={
    home:['immersive','City field guide','#dfb57c'],
    heroes:['atmospheric','Character roster','#dfb57c'],
    items:['atmospheric','Equipment catalog','#96c8a6'],
    draft:['functional','Match decision board','#e5a879'],
    compare:['atmospheric','Hero comparison','#8bc8d4'],
    tracker:['atmospheric','Field journal','#c5a68b'],
    weapons:['atmospheric','Weapons manual','#d7b48b'],
    learn:['atmospheric','Field manual','#c9b9de']
  };
  const heroInk={street:'#e6ba82',hideout:'#b99bdc',amber:'#eeaf72',blue:'#9ccce1'};
  function design(page,hero,tab){
    const feature=pick(page,hero);
    if(page==='profile'){
      return {feature,wallpaper:profileBackdrop[feature],mode:'immersive',label:'Character dossier',ink:heroInk[feature]};
    }
    const [mode,label,ink]=identities[page]||identities.home;
    return {feature:page==='home'?'banner':feature,wallpaper:backdrops[page]||backdrops.home,mode,label,ink};
  }
  if(typeof module==='object'&&module.exports){module.exports={assets,routes,heroScenes,assetUrl,pick,design};return}
  if(typeof artAdd!=='function'||typeof artRefresh!=='function')return;
  const make=(tag,kind)=>{const el=document.createElement(tag);el.dataset.fx='city-'+kind;return el};
  for(const key of Object.keys(assets))artAdd('city:'+key,assetUrl(key));
  // Styles are loaded once from fx/companion.css before rendering.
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
    const tab=id==='profile'?(page.querySelector('[data-tab][aria-pressed="true"]')?.dataset.tab||'overview'):null;
    const spec=design(id,hero,tab);
    const key=spec.feature;
    page.dataset.cityMode=spec.mode;page.style.setProperty('--city-ink',spec.ink);
    // A fixed viewport wallpaper must not sit inside the animated page. The route
    // entrance transform otherwise becomes its containing block and stacking context.
    let wall=document.body.querySelector(':scope > [data-fx="city-wall"]');
    if(wall?.dataset.cityKey!==spec.wallpaper){
      const next=make('div','wall');next.dataset.cityKey=spec.wallpaper;next.setAttribute('aria-hidden','true');next.append(image('wall-image',spec.wallpaper));
      if(wall)wall.replaceWith(next);else document.body.append(next);
      wall=next;
    }
    wall.dataset.cityMode=spec.mode;
    let host=page.querySelector(id==='profile'?'.profile-head':id==='home'?'.hero-banner':'.section-art');
    if(id==='weapons'){
      host=page.querySelector('.page-title');host?.classList.add('city-weapon-header');
    }
    if(host){
      // The old ensemble stays visible if the city panorama is unavailable.
      if(key==='banner'&&!host.querySelector('[data-fx="city-welcome"]')){
        const plaza=make('img','welcome');
        plaza.alt='';plaza.decoding='async';plaza.dataset.art='splash-bg:plaza';
        plaza.setAttribute('aria-hidden','true');
        host.append(plaza);
        // The New York skyline is the banner's own city, whichever city the startup used (owner, 2026-12-29).
        const skyline=make('img','skyline');
        skyline.alt='';skyline.decoding='async';skyline.dataset.art='splash-bg:skyline';
        skyline.setAttribute('aria-hidden','true');
        host.append(skyline);
        // Each Patron's in-game team frame on their own edge, and the seal the startup wheel dissolves into.
        for (const id of ['frame-archmother','frame-hidden-king','sigil']) {
          const piece=make('img','banner-piece');
          piece.dataset.piece=id;piece.dataset.art='banner:'+id;piece.alt='';piece.decoding='async';
          piece.setAttribute('aria-hidden','true');
          (id==='sigil'?host.querySelector('[data-fx="scene-ritual"]')||host:host).append(piece);
        }
        for (const id of ['archmother','hidden-king']) {
          const patron=make('img','patron');
          patron.dataset.portrait=id;
          patron.dataset.art='splash-patron:'+id;
          patron.alt='';patron.decoding='async';
          const frame=make('div','portrait-frame');
          frame.append(patron);
          host.append(frame);
        }
      }
      if(key==='banner')host.querySelector(':scope > [data-fx="city-scene"]')?.remove();
      else replaceScene(host,key);
      const caption=host.querySelector('.section-art-label');
      if(caption&&caption.textContent!==spec.label)caption.textContent=spec.label;
    }
    // Valve art credit lives in the global footer.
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
