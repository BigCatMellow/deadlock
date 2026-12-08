/* Item hover/focus tooltips. Clicks on selection and ownership controls keep their original actions. */
(() => {
  'use strict';
  const tip=document.createElement('div');
  tip.id='companion-item-tooltip';tip.dataset.fx='item-tooltip';tip.setAttribute('role','tooltip');tip.hidden=true;
  const supportsPopover=typeof tip.showPopover==='function';
  if(supportsPopover)tip.setAttribute('popover','manual');
  document.body.append(tip);
  // Styles are loaded once from fx/companion.css before rendering.
  // Default item stat snapshot, checked 2026-12-08 against each item's existing Deadlock Wiki URL.
  // Unverified items use the existing qualitative effect; never infer numbers from category or tier.
  const itemStats={"Close Quarters":[["+20%","Melee resistance"],["+20%","Weapon damage within 15 m"]],"Extended Magazine":[["+30%","Max ammo"],["+8%","Weapon damage"]],"Extra Health":[["+210","Bonus health"]],"Extra Spirit":[["+10","Spirit power"]],"High-Velocity Rounds":[["+45%","Bullet velocity"],["+8%","Weapon damage"]],"Rapid Rounds":[["+9%","Fire rate"]]};
  let anchor=null,shownName='',timer=null,pointerKind='mouse';
  const target=e=>e instanceof Element?e.closest('button[data-item],button[data-item-tip]'):null;
  const itemFor=b=>b&&I.get(b.dataset.itemTip||b.dataset.item);
  const node=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
  function clearTimer(){if(timer!==null){clearTimeout(timer);timer=null}}
  function detachDescription(b){if(!b)return;const ids=(b.getAttribute('aria-describedby')||'').split(/\s+/).filter(id=>id&&id!==tip.id);if(ids.length)b.setAttribute('aria-describedby',ids.join(' '));else b.removeAttribute('aria-describedby')}
  function hide(){
    clearTimer();detachDescription(anchor);anchor=null;shownName='';
    if(supportsPopover&&tip.matches(':popover-open'))tip.hidePopover();
    tip.hidden=true;
  }
  function later(){clearTimer();timer=setTimeout(hide,160)}
  function position(b){
    const r=b.getBoundingClientRect(),pad=10,gap=8,w=tip.offsetWidth,h=tip.offsetHeight;
    let x=r.right+gap,y=r.top+(r.height-h)/2;
    if(x+w>innerWidth-pad)x=r.left-gap-w;
    if(x<pad){x=Math.max(pad,Math.min(r.left,innerWidth-w-pad));y=r.bottom+gap;if(y+h>innerHeight-pad)y=r.top-gap-h}
    tip.style.left=Math.max(pad,Math.min(x,innerWidth-w-pad))+'px';
    tip.style.top=Math.max(pad,Math.min(y,innerHeight-h-pad))+'px';
  }
  function show(b){
    const item=itemFor(b);if(!item||!b.isConnected||b.closest('[hidden]')||b.disabled)return;
    clearTimer();
    if(anchor===b&&shownName===item.name&&!tip.hidden){position(b);return}
    hide();anchor=b;shownName=item.name;
    const modal=b.closest('dialog[open]'),host=modal||document.body;if(tip.parentElement!==host)host.append(tip);
    const head=node('div','tip-head'),art=node('div');art.innerHTML=itemArt(item);const meta=node('div');
    const category=cats[colors.indexOf(item.color)],tier=item.tier===5?'Street Brawl legendary':'Tier '+item.tier+' · '+[800,1600,3200,6400][item.tier-1].toLocaleString()+' souls (standard)';
    meta.append(node('h3','',item.name),node('div','tip-meta',category+' · '+tier));
    head.append(art,meta);tip.dataset.color=item.color;tip.replaceChildren(head,node('p','',item.effect));
    const stats=itemStats[item.name];
    if(stats){
      const list=node('dl','tip-stats');
      for(const [value,label] of stats){list.append(node('dt','',label),node('dd','',value))}
      tip.append(list);
      tip.append(node('p','tip-note','Default stats · Dec 8, 2026 snapshot'));
    }else tip.append(node('p','tip-note',item.limited?'Exact effect or trigger not verified.':'Exact numerical stats not yet verified.'));
    const ids=new Set((b.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean));ids.add(tip.id);b.setAttribute('aria-describedby',[...ids].join(' '));
    tip.hidden=false;position(b);if(supportsPopover)tip.showPopover();
    position(b);artRefresh();
  }
  function activate(b){
    if(!itemFor(b))return;
    if(pointerKind==='touch'&&anchor===b&&!tip.hidden){hide();return}
    show(b);
  }
  document.addEventListener('pointerdown',e=>{
    pointerKind=e.pointerType||'mouse';
    if(anchor&&!anchor.contains(e.target)&&!tip.contains(e.target))hide();
  },true);
  document.addEventListener('pointerover',e=>{
    if(e.pointerType==='touch')return;
    if(tip.contains(e.target)){clearTimer();return}
    const b=target(e.target);if(b&&!b.contains(e.relatedTarget))show(b);
  });
  document.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const b=target(e.target);if(b&&b!==anchor)show(b)});
  document.addEventListener('pointerout',e=>{
    if(e.pointerType==='touch')return;
    const b=target(e.target);
    if(b&&b===anchor&&!b.contains(e.relatedTarget)&&!tip.contains(e.relatedTarget))later();
    else if(tip.contains(e.target)&&!tip.contains(e.relatedTarget)&&!anchor?.contains(e.relatedTarget))later();
  });
  document.addEventListener('focusin',e=>{
    const b=target(e.target);
    if(b&&pointerKind!=='touch')show(b);
    else if(anchor&&!tip.contains(e.target))hide();
  });
  document.addEventListener('focusout',e=>{if(target(e.target)===anchor&&!tip.contains(e.relatedTarget))hide()});
  document.addEventListener('keydown',e=>{
    pointerKind='keyboard';
    if(e.key==='Escape'&&anchor){hide();e.preventDefault();e.stopImmediatePropagation()}
  },true);
  document.addEventListener('click',e=>{const b=target(e.target);if(b?.dataset.itemTip&&!b.dataset.item)hide()},true);
  document.addEventListener('close',e=>{if(anchor&&e.target.contains?.(anchor))hide()},true);
  window.addEventListener('hashchange',hide);
  window.addEventListener('resize',hide);
  window.addEventListener('scroll',e=>{if(!anchor||tip.contains(e.target))return;const r=anchor.getBoundingClientRect();if(r.bottom<=0||r.top>=innerHeight||r.right<=0||r.left>=innerWidth)hide();else position(anchor)},true);
  // DOM changes from filtering or tab switches must not leave a stale tooltip.
  new MutationObserver(()=>{if(anchor&&(!anchor.isConnected||anchor.closest('[hidden]')||itemFor(anchor)?.name!==shownName))hide()}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','data-item-tip']});
  window.CompanionItemTips={activate,hide};
})();
