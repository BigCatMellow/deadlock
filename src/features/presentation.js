/* Deadlock Companion presentation. Leave the underlying controls and labels intact. */
(() => {
  'use strict';
  const art = window.CompanionPresentation;
  const rules = [];
  const url = key => 'url("' + art[key] + '")';
  const add = (selector, body) => rules.push('html:not(.art-disabled) ' + selector + '{' + body + '}');
  for (const [page, icon] of Object.entries({ heroes:'menu_heroes', learn:'menu_learn', compare:'hero_grid' })) {
    add('#nav [data-nav="'+page+'"] > span[aria-hidden]', 'display:inline-block;width:23px;height:23px;font-size:0;background:currentColor;mask:'+url(icon)+' center/contain no-repeat');
  }
  add('#nav [aria-current="page"]', 'background-image:linear-gradient(#171d20a8,#171d20a8),'+url('nav_bg_01')+';background-size:100% 100%;color:#fff4d5');
  add('button.star[data-star]', 'font-size:0!important;display:grid;place-content:center');
  for (const state of ['true','false']) {
    const sel = 'button.star[data-star][aria-pressed="'+state+'"]';
    add(sel+'::before','content:"";width:21px;height:21px;background:currentColor;mask:'+url(state==='true'?'icon_star':'icon_star_outline')+' center/contain no-repeat');
  }
  add('.dc-splash-shade::after','content:"";position:absolute;inset:0;background:'+url('paper')+' center/480px auto;opacity:.07;pointer-events:none');
  for (const key in art) {
    if (!key.startsWith('face-')) continue;
    const id = key.slice(5);
    const card = '.ux-hero[data-hero="'+id+'"]';
    const compare = '.ux-cmp-name[data-compare-side="'+id+'"]';
    add(compare+'::before','content:"";display:block;width:46px;height:56px;border-radius:5px;background:'+url(key)+' center 20%/cover no-repeat');
    const happy = url('happy-'+id);
    const selection = '#draftHero + .ux-selection[data-selected="'+id+'"]';
    add(selection+' .hero-art','display:none');
    add(selection+'::before','content:"";flex:none;width:66px;height:78px;background:'+happy+' center/contain no-repeat');
    add(card+':has([data-star][aria-pressed="true"]) .ux-hero-open::before','content:"";position:absolute;top:10px;left:10px;z-index:4;width:38px;height:38px;border-radius:50%;background:'+happy+' center 20%/cover #182125;border:2px solid #e6bf77;pointer-events:none');
    const bg = art['bg-'+id];
    if (bg) {
      const layer = 'linear-gradient(90deg,#101619ee,#10161978),'+url('bg-'+id);
      add('.profile-head:has([data-star="'+id+'"])','background-image:'+layer+';background-size:cover;background-position:center');
      add(card+' .ux-card-stage','background-image:'+layer+';background-size:cover');
    }
  }
  add('.ux-hero-open','position:relative');
  const style = document.createElement('style');
  style.dataset.fx = 'presentation';
  style.textContent = rules.join('\n');
  document.head.append(style);
  const draft = document.getElementById('draftHero');
  draft?.addEventListener('change', () => window.CompanionSounds.play('draft'));
  document.addEventListener('click', e => {
    if (e.target.closest?.('[data-nav]:not([aria-current="page"])')) window.CompanionSounds.play('navigation');
  }, true);
})();
