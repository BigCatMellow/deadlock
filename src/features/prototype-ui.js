/* Owner-supplied Deadlock_Game_UI (4): profile + navigation adaptation.
   Keep original data, artwork keys, app actions and state. */
(() => {
  'use strict';
  const make=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;n.dataset.fx='prototype-ui';return n};
  const style=make('style');
  style.textContent=`
    #nav .proto-group{display:flex;align-items:center;gap:8px;margin:12px 6px 2px;color:#bca477;font:700 11px/1 var(--game-head);letter-spacing:.18em;text-transform:uppercase}
    #nav .proto-group::before,#nav .proto-group::after{content:"";height:3px;border-top:1px solid #7e6b47;border-bottom:1px solid #7e6b47}
    #nav .proto-group::before{width:10px}#nav .proto-group::after{flex:1}
    #nav a{min-height:44px;flex:none}#nav a[aria-current="page"]{transform:rotate(-1.6deg);box-shadow:0 6px 14px #0006;margin:3px 5px}
    body.light #nav .proto-group{color:#78551c}
    #profile .profile-head.proto-profile{display:grid;grid-template-columns:minmax(0,1fr) minmax(140px,236px);gap:clamp(14px,3vw,30px);align-items:center;min-height:clamp(250px,30vw,400px);padding:clamp(18px,3vw,34px);border-radius:6px;isolation:isolate;overflow:hidden;background:#23272a}
    #profile .profile-head.proto-profile>.proto-copy{grid-column:1;grid-row:1;max-width:none!important;min-width:0;z-index:1}
    #profile .profile-head.proto-profile>.hero-art.large{grid-column:2;grid-row:1;position:relative!important;inset:auto!important;z-index:1!important;width:100%!important;height:auto!important;aspect-ratio:280/360;max-width:236px;justify-self:end;border:3px solid #fff8e6!important;border-radius:4px!important;overflow:hidden;transform:rotate(3deg);box-shadow:0 18px 40px #0009;background:radial-gradient(ellipse at 50% 20%,color-mix(in srgb,var(--role-ink,#bba594) 40%,#1b2029),#141820 75%)!important;mask-image:none!important}
    #profile .profile-head.proto-profile>.hero-art.large img{width:100%;height:100%;object-fit:contain!important;object-position:center top!important;mask-image:none!important;filter:var(--art-grade,saturate(.74) sepia(.10))!important}
    #profile .profile-head.proto-profile h1{font:700 clamp(2.2rem,5.8vw,5.1rem)/.98 Georgia,"Times New Roman",serif!important;letter-spacing:.005em;text-transform:uppercase;color:#f1e4c8!important;text-shadow:0 4px 18px #000c;overflow-wrap:anywhere;margin:0 0 15px}
    #profile .proto-copy>p.proto-role{color:#f1e4c8;max-width:460px;margin:12px 0 16px}
    #profile .proto-stamps{display:flex;flex-wrap:wrap;gap:10px;margin:4px 0 14px}
    #profile .proto-stamp{--ink:#e4d9c3;display:inline-block;padding:7px 11px 6px;color:var(--ink);border:2px solid var(--ink);border-radius:3px;box-shadow:inset 0 0 0 1.5px #202327,inset 0 0 0 2.5px var(--ink);background:color-mix(in srgb,var(--ink) 9%,#202327);font:600 1rem/1 Impact,Haettenschweiler,"Arial Narrow",sans-serif;letter-spacing:.05em;text-transform:uppercase;transform:rotate(-2.5deg)}
    #profile .proto-stamp.range{transform:rotate(1.8deg)}#profile .proto-stamp.single{--ink:#91a9cb}#profile .proto-stamp.burst{--ink:#b6a1cc}#profile .proto-stamp.auto{--ink:#c77f71}#profile .proto-stamp.spread{--ink:#c9a16e}#profile .proto-stamp.beam{--ink:#86b5a4}#profile .proto-stamp.splash{--ink:#c28ea8}
    #profile .proto-deco{display:flex;align-items:center;gap:8px;flex-wrap:wrap;color:#d9c299;font:700 1rem/1.3 var(--game-head);text-transform:uppercase;letter-spacing:.06em}
    #profile .proto-deco::before,#profile .proto-deco::after{content:"";height:3px;border-top:1px solid #bca477;border-bottom:1px solid #bca477}#profile .proto-deco::before{width:12px}#profile .proto-deco::after{flex:1}
    #profile .proto-abilities{display:flex;gap:12px;flex-wrap:wrap;margin:12px 0 0}
    #profile .proto-ability{position:relative;display:grid;place-items:center;width:52px;height:52px;border-radius:50%!important;border:1px solid #bca477;background:#24272a;color:#f1e4c8;padding:8px;box-shadow:0 0 0 2px #121314,0 0 0 3px #7e6b47}
    #profile .proto-ability img{position:absolute;width:30px;height:30px;object-fit:contain;opacity:0}#profile .proto-ability img.ready{opacity:1}#profile .proto-ability:has(img.ready) .proto-ability-initial{visibility:hidden}
    #profile .proto-ability small{position:absolute;right:-5px;bottom:-4px;background:#aab4ad;color:#141618;border-radius:2px;font:700 11px/1 var(--game-head);padding:3px 5px}
    #profile .proto-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 14px}
    #profile .proto-actions button{min-height:44px;white-space:normal;font-family:var(--game-head);text-transform:uppercase;font-weight:700}
    #profile .proto-actions .star{position:static!important;width:auto!important;height:auto!important;padding:8px 13px!important;min-width:44px;line-height:1.3}
    #profile .proto-actions .star::after{content:" Favorite";font:700 .85rem/1 var(--game-head);color:var(--fg)}
    #profile .tabbar{gap:2px;margin-bottom:14px}#profile .tabbar button{min-height:44px;flex:1 1 100px;font-family:var(--game-head);font-weight:700;letter-spacing:.04em;text-transform:uppercase}
    #profile .proto-ability-panel .ability{border:1px solid var(--line);border-radius:4px;padding:15px;margin:0 0 10px;background:var(--surface2)}
    #profile .proto-ability-panel .ability .avatar{border-radius:50%;width:52px;height:52px}
    #profile .mb-summary,#profile .mb-item{border-radius:4px}#profile .mb-stage h3{color:var(--game-title);font-family:var(--game-head);letter-spacing:.06em;text-transform:uppercase}
    #profile .proto-counter-panel .itembtn{min-height:44px;border-radius:3px}
    #profile .proto-copy>p[hidden],#profile .proto-overview button[hidden]{display:none!important}
    html.art-disabled #profile .proto-ability img{display:none}
    html.art-disabled #profile .proto-ability .proto-ability-initial{visibility:visible}
    body.light #profile .profile-head.proto-profile{background:#292e2d}
    @media(max-width:700px){
      .ux-mobile-nav a[aria-current="page"],.ux-mobile-nav button[aria-pressed="true"]{background:var(--game-active);color:var(--game-active-text);border-radius:2px;transform:rotate(-2deg);box-shadow:0 3px 7px #0005}
      #profile .profile-head.proto-profile{grid-template-columns:minmax(0,1fr);padding:16px;gap:14px}
      #profile .profile-head.proto-profile>.hero-art.large{grid-column:1;grid-row:1;width:min(58%,190px)!important;justify-self:center;transform:rotate(2deg)}
      #profile .profile-head.proto-profile>.proto-copy{grid-column:1;grid-row:2}
      #profile .proto-ability{width:46px;height:46px}
      #profile .proto-actions button{flex:1 1 130px}
    }
    @media(prefers-reduced-motion:reduce){#nav a,.ux-mobile-nav a,.ux-mobile-nav button{transition:none}}
  `;
  document.head.append(style);
  const nav=document.getElementById('nav');
  if(nav){
    for(const [label,ids] of [['Browse',['home','heroes','items']],['Tools',['draft','compare','tracker']],['Guide',['learn']]]){
      const g=make('div','proto-group',label);g.setAttribute('aria-hidden','true');nav.append(g);
      for(const id of ids){const a=nav.querySelector('[data-nav="'+id+'"]');if(a)nav.append(a)}
    }
  }
  const ink={'single shots':'single','bursts':'burst','full auto':'auto','spread':'spread','beam':'beam','splash':'splash'};
  const profile=document.getElementById('profileContent');
  function enhance(){
    if(!profile||!currentHero)return;
    const header=profile.querySelector('.profile-head');
    if(!header||header.classList.contains('proto-profile'))return;
    const h=currentHero,copy=Array.from(header.children).find(n=>n.querySelector('h1'));
    const favorite=header.querySelector('button[data-star]');
    const tabs=profile.querySelector('.tabbar');
    if(!copy||!tabs)return;
    header.classList.add('proto-profile');copy.classList.add('proto-copy');
    const gun=WF.profile(h),fire=gun?.fires||h.weaponClass;
    const stamps=make('div','proto-stamps');
    stamps.append(make('span','proto-stamp '+(ink[String(fire).toLowerCase()]||''),fire));
    if(gun?.range)stamps.append(make('span','proto-stamp range',gun.range+' range'));
    const deco=make('div','proto-deco',h.tags.slice(0,2).join(' ◆ '));
    const role=make('p','proto-role',h.role);
    const existing=copy.querySelector('p.muted');if(existing)existing.hidden=true;
    const abilities=make('div','proto-abilities');abilities.setAttribute('role','group');abilities.setAttribute('aria-label','Hero abilities');
    h.abilities.forEach((a,i)=>{
      const btn=make('button','proto-ability');btn.type='button';btn.title=a.name;btn.setAttribute('aria-label','Ability '+(i+1)+': '+a.name);
      const initial=make('span','proto-ability-initial',a.name[0]);initial.setAttribute('aria-hidden','true');
      const image=make('img');image.alt='';image.dataset.art=abilityKey(h,a);image.decoding='async';image.referrerPolicy='no-referrer';
      const key=make('small','',String(i+1));key.setAttribute('aria-hidden','true');
      btn.append(initial,image,key);btn.onclick=()=>tabs.querySelector('[data-tab="abilities"]')?.click();abilities.append(btn);
    });
    copy.append(stamps,deco,role,abilities);
    const actions=make('div','proto-actions');
    for(const [key,label] of [['draft','Draft as '+h.name],['track','Log playtest'],['compare','Compare']]){
      const btn=make('button',key==='draft'?'primary':'',label);btn.type='button';btn.dataset[key]=h.id;actions.append(btn);
    }
    if(favorite){actions.append(favorite)}
    tabs.before(actions);
    const panel=tabs.nextElementSibling;
    if(panel?.classList.contains('panel')){
      if(profileTab==='abilities')panel.classList.add('proto-ability-panel');
      if(profileTab==='counters')panel.classList.add('proto-counter-panel');
      if(profileTab==='overview'){
        panel.classList.add('proto-overview');
        for(const key of ['draft','track','compare']){const duplicate=panel.querySelector('button[data-'+key+']');if(duplicate)duplicate.hidden=true}
      }
    }
    artRefresh();
  }
  if(profile){new MutationObserver(enhance).observe(profile,{childList:true});enhance()}
})();
