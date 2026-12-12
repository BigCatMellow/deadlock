/* Garnish: small finishing touches so the app doesn't feel flat. Additive and quiet:
   no state, storage or routing changes, no loops; nothing runs with reduced motion. */
(() => {
  'use strict';
  const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('companion-reduce-motion');
  // Rules draw in from the left the first time they scroll into view.
  const RULES='#items .ux-shop-col>h3,.bp-shopview .ux-shop-col>h3,#profile .proto-deco';
  const io='IntersectionObserver' in window?new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting){e.target.classList.add('g-draw');io.unobserve(e.target)}
  },{rootMargin:'0px 0px -8% 0px'}):null;
  const watch=root=>{if(!io||still())return;for(const el of (root.querySelectorAll?root:document).querySelectorAll(RULES))if(!el.dataset.gSeen){el.dataset.gSeen='1';io.observe(el)}};
  new MutationObserver(m=>{if(m.some(r=>r.addedNodes.length))watch(document)}).observe(document.body,{childList:true,subtree:true});
  watch(document);
  // Tabs: the cream fill wipes in from the side of the tab you came from.
  const GROUPS=['#profile .tabbar','.ux-segments'];
  document.addEventListener('click',e=>{
    if(still())return;
    const b=e.target instanceof Element&&e.target.closest(GROUPS.map(g=>g+' > button').join(','));if(!b||b.getAttribute('aria-pressed')==='true')return;
    const group=GROUPS.find(g=>b.parentElement.matches(g));const old=b.parentElement.querySelector('button[aria-pressed="true"]');if(!old)return;
    const fromRight=old.getBoundingClientRect().left>b.getBoundingClientRect().left;
    const key=b.dataset.tab||b.dataset.value||b.textContent;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const now=[...document.querySelectorAll(group+' > button[aria-pressed="true"]')].find(x=>(x.dataset.tab||x.dataset.value||x.textContent)===key);if(!now)return;
      const dark=getComputedStyle([...now.parentElement.children].find(x=>x!==now)||now).backgroundColor;
      now.style.setProperty('--g-from',dark);now.style.setProperty('--g-w',now.offsetWidth+'px');
      now.classList.remove('g-wipe-l','g-wipe-r');void now.offsetWidth;now.classList.add(fromRight?'g-wipe-r':'g-wipe-l');
      setTimeout(()=>now.classList.remove('g-wipe-l','g-wipe-r'),320);
    }));
  },true);
})();
