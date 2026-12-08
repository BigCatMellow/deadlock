/* Owner-supplied Deadlock_Game_UI (4): profile + navigation adaptation.
   Keep original data, artwork keys, app actions and state. */
(() => {
  'use strict';
  const make=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;n.dataset.fx='prototype-ui';return n};
  // Styles are loaded once from fx/companion.css before rendering.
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
