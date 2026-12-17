/* Item hover/focus tooltips. Clicks on selection and ownership controls keep their original actions. */
(() => {
  'use strict';
  const HOVER_DELAY=500;
  // One pending target; repeated events over its children never restart the delay.
  function createHoverDelay(show,delay=HOVER_DELAY,schedule=setTimeout,cancel=clearTimeout){
    let pending=null,timer=null;
    const stop=()=>{if(timer!==null)cancel(timer);pending=null;timer=null};
    return {
      get target(){return pending},
      start(target){if(target===pending)return;stop();pending=target;timer=schedule(()=>{const b=pending;pending=null;timer=null;if(b)show(b)},delay)},
      cancel:stop
    };
  }
  if(typeof module==='object'&&module.exports){module.exports={createHoverDelay,HOVER_DELAY};return}
  const hover=createHoverDelay(show);
  const tip=document.createElement('div');
  tip.id='companion-item-tooltip';tip.dataset.fx='item-tooltip';tip.setAttribute('role','tooltip');tip.hidden=true;
  const supportsPopover=typeof tip.showPopover==='function';
  if(supportsPopover)tip.setAttribute('popover','manual');
  document.body.append(tip);
  // Styles are loaded once from fx/companion.css before rendering.
  const statDate = new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
  let anchor=null,shownName='',timer=null,pointerKind='mouse';
  const target=e=>e instanceof Element?e.closest('button[data-item],button[data-item-tip],button[data-ability-tip]'):null;
  // data-tip-hover="off": details open on click/tap only (no hover or focus pop-ups), and stay
  // open until the player clicks elsewhere, presses Escape or clicks the same item again.
  const clickOnly=b=>b?.dataset.tipHover==='off';
  const itemFor=b=>b&&findItem(b.dataset.itemTip||b.dataset.item);
  const contentFor=b=>b?.dataset.abilityTip?{name:b.dataset.abilityTip,effect:b.dataset.abilityEffect,ability:true}:itemFor(b);
  const node=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
  function clearTimer(){if(timer!==null){clearTimeout(timer);timer=null}}
  function detachDescription(b){if(!b)return;const ids=(b.getAttribute('aria-describedby')||'').split(/\s+/).filter(id=>id&&id!==tip.id);if(ids.length)b.setAttribute('aria-describedby',ids.join(' '));else b.removeAttribute('aria-describedby')}
  function hide(){
    hover.cancel();clearTimer();detachDescription(anchor);anchor=null;shownName='';
    if(supportsPopover&&tip.matches(':popover-open'))tip.hidePopover();
    tip.hidden=true;
  }
  function later(){clearTimer();timer=setTimeout(hide,160)}
  function position(b){
    const r=b.getBoundingClientRect(),pad=10,gap=8,w=tip.offsetWidth,h=tip.offsetHeight;
    let x=r.right+gap,y=r.top+(r.height-h)/2;
    // A name-only label sits above its icon so it never covers the values beside it.
    if(tip.classList.contains('is-name-only')){x=r.left+(r.width-w)/2;y=r.top-gap-h;if(y<pad)y=r.bottom+gap}
    else {
    if(x+w>innerWidth-pad)x=r.left-gap-w;
    if(x<pad){x=Math.max(pad,Math.min(r.left,innerWidth-w-pad));y=r.bottom+gap;if(y+h>innerHeight-pad)y=r.top-gap-h}
    }
    tip.style.left=Math.max(pad,Math.min(x,innerWidth-w-pad))+'px';
    tip.style.top=Math.max(pad,Math.min(y,innerHeight-h-pad))+'px';
  }
  function show(b){
    const item=contentFor(b);if(!item||!b.isConnected||b.closest('[hidden]')||b.disabled)return;
    hover.cancel();clearTimer();
    if(anchor===b&&shownName===item.name&&!tip.hidden){position(b);return}
    hide();anchor=b;shownName=item.name;
    const modal=b.closest('dialog[open]'),host=modal||document.body;if(tip.parentElement!==host)host.append(tip);
    const head=node('div','tip-head'),meta=node('div');
    tip.classList.remove('is-name-only');
    if(item.ability){
      delete tip.dataset.color;
      const slot=b.dataset.abilitySlot??'Ability';
      meta.append(node('h3','',item.name));if(slot)meta.append(node('div','tip-meta',slot));
      head.append(meta);tip.replaceChildren(head);if(item.effect)tip.append(node('p','',item.effect));tip.classList.toggle('is-name-only',!slot&&!item.effect);
    }else{
      const art=node('div');art.innerHTML=itemArt(item);
      const category=cats[colors.indexOf(item.color)],tier=item.tier===5?'Street Brawl legendary':'Tier '+item.tier+' · '+[800,1600,3200,6400][item.tier-1].toLocaleString()+' souls (standard)';
      meta.append(node('h3','',item.name),node('div','tip-meta',category+' · '+tier));
      head.append(art,meta);tip.dataset.color=item.color;tip.replaceChildren(head,node('p','lab-tip-effect',item.effect));
      if(b.dataset.counterReason){
        const reason=node('div','tip-pairing lab-tip-reason');
        reason.append(node('strong','','Why this counter'),node('p','',b.dataset.counterReason));
        head.after(reason);
      }
      if(b.dataset.pairingReason){
        const pairing=node('div','tip-pairing');
        pairing.append(node('strong','','Pairs with '+b.dataset.pairingAbility),node('p','',b.dataset.pairingReason));
        tip.append(pairing);
      }
      // Hand-verified stats first; otherwise the item's base stats from the in-game data snapshot.
      const base=item.details?.sections?.find(s=>s.kind==='innate')?.stats;
      const stats=item.stats||base?.map(([v,l])=>[v,l]);
      if(stats){
        const list=node('dl','tip-stats');
        for(const [value,label] of stats){
          const term=node('dt','',label);
          const key=label==='Fire rate'?'fire':label==='Max ammo'?'ammo':'';
          const glyph=window.CompanionNativeUI?.icon(key,'native-stat-glyph');
          if(glyph)term.prepend(glyph);
          list.append(term,node('dd','',value));
        }
        const statsGroup=node('div','lab-tip-stats');statsGroup.append(node('div','lab-kicker','Item stats'),list);tip.append(statsGroup);
        const verified = new Date((item.stats?item.statsVerifiedOn:item.details.fetchedOn) + 'T00:00:00Z');
        tip.append(node('p','tip-note','Default stats · '+statDate.format(verified)+' snapshot'));
      }else if(!item.details)tip.append(node('p','tip-note',item.limited?'Exact effect or trigger not verified.':'Exact numerical stats not yet verified.'));
      // Same way to the full item details as the Items page's flipped card: a Details button.
      if(!modal&&typeof openItem==='function'){
        const more=node('button','tip-details','Details');more.type='button';
        more.addEventListener('click',()=>{hide();openItem(item.name)});
        tip.append(more);
      }
      // A build card pairs its details with an ownership toggle; offer it here too.
      const own=b.closest('[data-tip-owner]')?.querySelector('[data-tip-own]');
      if(own&&!own.disabled){
        const owned=own.getAttribute('aria-pressed')==='true';
        const action=node('button','tip-own',owned?'✓ Owned · remove':'Mark as owned');action.type='button';
        action.addEventListener('click',()=>{hide();own.click()});
        tip.append(action);
      }
    }
    const ids=new Set((b.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean));ids.add(tip.id);b.setAttribute('aria-describedby',[...ids].join(' '));
    tip.hidden=false;position(b);if(supportsPopover)tip.showPopover();
    position(b);artRefresh();
  }
  function activate(b){
    if(!contentFor(b))return;
    if((pointerKind==='touch'||clickOnly(b))&&anchor===b&&!tip.hidden){hide();return}
    show(b);
  }
  document.addEventListener('pointerdown',e=>{
    pointerKind=e.pointerType||'mouse';hover.cancel();
    if(anchor&&!anchor.contains(e.target)&&!tip.contains(e.target))hide();
  },true);
  function armHover(e){
    if(e.pointerType==='touch')return;
    pointerKind=e.pointerType||'mouse';
    if(tip.contains(e.target)){hover.cancel();clearTimer();return}
    const b=target(e.target);
    if(!b||!contentFor(b)||b.disabled||clickOnly(b))return;
    if(anchor===b&&!tip.hidden){clearTimer();return}
    if(anchor)hide();
    hover.start(b);
  }
  document.addEventListener('pointerover',armHover);
  // A route change or scroll can replace a tile under a stationary cursor.
  // Pointer movement can re-arm the delay, but never bypass or restart it.
  document.addEventListener('pointermove',armHover);
  document.addEventListener('pointerout',e=>{
    if(e.pointerType==='touch')return;
    const b=target(e.target);
    if(b&&b===hover.target&&!b.contains(e.relatedTarget))hover.cancel();
    if(clickOnly(anchor))return;
    if(b&&b===anchor&&!b.contains(e.relatedTarget)&&!tip.contains(e.relatedTarget))later();
    else if(tip.contains(e.target)&&!tip.contains(e.relatedTarget)&&!anchor?.contains(e.relatedTarget))later();
  });
  document.addEventListener('focusin',e=>{
    const b=target(e.target);
    if(b){if(pointerKind==='keyboard'&&!clickOnly(b))show(b)}
    else if((anchor||hover.target)&&!tip.contains(e.target))hide();
  });
  document.addEventListener('focusout',e=>{if(target(e.target)===anchor&&!tip.contains(e.relatedTarget)&&!(clickOnly(anchor)&&!e.relatedTarget))hide()});
  document.addEventListener('keydown',e=>{
    pointerKind='keyboard';
    if(e.key==='Escape'){hover.cancel();if(anchor){hide();e.preventDefault();e.stopImmediatePropagation()}}
  },true);
  document.addEventListener('click',e=>{const b=target(e.target);if(b?.dataset.itemTip&&!b.dataset.item)hide()},true);
  document.addEventListener('close',e=>{if((anchor&&e.target.contains?.(anchor))||(hover.target&&e.target.contains?.(hover.target)))hide()},true);
  window.addEventListener('hashchange',hide);
  window.addEventListener('resize',hide);
  window.addEventListener('blur',hide);
  window.addEventListener('scroll',e=>{if(tip.contains(e.target))return;const pending=hover.target;hover.cancel();if(pending?.matches(':hover')&&pending.isConnected&&!pending.closest('[hidden]'))hover.start(pending);if(!anchor)return;const r=anchor.getBoundingClientRect();if(r.bottom<=0||r.top>=innerHeight||r.right<=0||r.left>=innerWidth)hide();else position(anchor)},true);
  // DOM changes from filtering or tab switches must not leave a stale tooltip.
  new MutationObserver(()=>{const pending=hover.target;if(pending&&(!pending.isConnected||pending.closest('[hidden]')||!contentFor(pending)||pending.disabled))hover.cancel();if(anchor&&(!anchor.isConnected||anchor.closest('[hidden]')||contentFor(anchor)?.name!==shownName))hide()}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','data-item-tip','data-ability-tip']});
  window.CompanionItemTips={activate,hide};
})();
