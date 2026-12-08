/* Item hover/focus tooltips. Clicks on selection and ownership controls keep their original actions. */
(() => {
  'use strict';
  const tip=document.createElement('div');
  tip.id='companion-item-tooltip';tip.dataset.fx='item-tooltip';tip.setAttribute('role','tooltip');tip.hidden=true;
  const supportsPopover=typeof tip.showPopover==='function';
  if(supportsPopover)tip.setAttribute('popover','manual');
  document.body.append(tip);
  const style=document.createElement('style');style.dataset.fx='item-tooltip-style';
  style.textContent=`
    #companion-item-tooltip{position:fixed;inset:auto;margin:0;z-index:2147483647;width:min(340px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;overscroll-behavior:contain;box-sizing:border-box;padding:13px 15px;border:1px solid var(--tip-ink,var(--game-frame));border-top:3px solid var(--tip-ink,var(--game-frame));border-radius:5px;background:var(--surface);color:var(--fg);box-shadow:0 8px 28px #0009,inset 0 0 0 1px var(--line);font:400 .88rem/1.45 system-ui,sans-serif;letter-spacing:normal;text-transform:none;text-align:left}
    #companion-item-tooltip[hidden]{display:none!important}
    #companion-item-tooltip .tip-head{display:flex;align-items:center;gap:10px;margin:0 0 8px}
    #companion-item-tooltip .tip-head .item-art{flex:none;width:42px;height:42px;margin:0}
    #companion-item-tooltip h3{margin:0;font:750 1.1rem/1.15 var(--game-head);text-transform:uppercase;color:var(--fg)}
    #companion-item-tooltip .tip-meta{font-size:.73rem;color:var(--tip-ink,var(--muted));font-weight:700}
    #companion-item-tooltip p{margin:7px 0 0;font-size:.85rem;overflow-wrap:anywhere}
    #companion-item-tooltip .tip-note{font-size:.73rem;color:var(--muted)}
    #companion-item-tooltip .tip-sub{display:block;margin-top:8px;font-size:.72rem;text-transform:uppercase;letter-spacing:.07em;color:var(--muted)}
    #companion-item-tooltip[data-color="Orange"]{--tip-ink:var(--orange)}
    #companion-item-tooltip[data-color="Green"]{--tip-ink:var(--green)}
    #companion-item-tooltip[data-color="Purple"]{--tip-ink:var(--purple)}
    button[data-item]{cursor:help}
    @media print{#companion-item-tooltip{display:none!important}}
  `;
  document.head.append(style);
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
    const modal=b.closest('dialog[open]');(modal||document.body).append(tip);
    const head=node('div','tip-head'),art=node('div');art.innerHTML=itemArt(item);const meta=node('div');
    const category=cats[colors.indexOf(item.color)],tier=item.tier===5?'Street Brawl legendary':'Tier '+item.tier+' · '+[800,1600,3200,6400][item.tier-1].toLocaleString()+' souls (standard)';
    meta.append(node('h3','',item.name),node('div','tip-meta',category+' · '+tier));
    head.append(art,meta);tip.dataset.color=item.color;tip.replaceChildren(head,node('p','',item.effect));
    if(item.tags){tip.append(node('strong','tip-sub','Tags'),node('p','',item.tags))}
    const users=heroes.filter(h=>preferred(h).has(item.name)).map(h=>h.name);
    if(users.length){tip.append(node('strong','tip-sub','Hero shortlists'),node('p','',users.join(' · ')))}
    tip.append(node('p','tip-note',(item.limited?'Exact effect or trigger not fully verified. ':'Qualitative effect summary. ')+'Verify current numbers in-game.'));
    const ids=new Set((b.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean));ids.add(tip.id);b.setAttribute('aria-describedby',[...ids].join(' '));
    tip.hidden=false;if(supportsPopover)tip.showPopover();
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
  window.addEventListener('scroll',e=>{if(!tip.contains(e.target))hide()},true);
  // DOM changes from filtering or tab switches must not leave a stale tooltip.
  new MutationObserver(()=>{if(anchor&&(!anchor.isConnected||anchor.closest('[hidden]')||itemFor(anchor)?.name!==shownName))hide()}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','data-item-tip']});
  window.CompanionItemTips={activate,hide};
})();
