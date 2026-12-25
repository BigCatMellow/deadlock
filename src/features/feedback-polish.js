/* Feedback polish from the supplied design package, adapted to the consolidated CSS.
   No new storage, network calls or replacement of current filtering and tooltip logic. */
(()=>{
  'use strict';
  if(window.__dcPolish)return;window.__dcPolish=true;
  const toast=o=>window.dcToast?.(o);
  const make=(tag,cls,txt)=>{const n=document.createElement(tag);n.className=cls||'';n.dataset.fx='polish';if(txt!==undefined)n.textContent=txt;return n};
  const byId=id=>document.getElementById(id);
  const button=(txt,cls,run)=>{const b=make('button',cls,txt);b.type='button';b.onclick=run;return b};
  const heroName=id=>H.get(id)?.name||'Hero';
  let confirmOpen=null;
  window.dcConfirm=o=>{
    if(confirmOpen)return Promise.resolve(false);
    if(typeof HTMLDialogElement==='undefined'||!HTMLDialogElement.prototype.showModal)return Promise.resolve(confirm(o.body||o.title||'Continue?'));
    return new Promise(resolve=>{
      const d=make('dialog','pol-confirm'+(o.danger?' danger':'')),body=make('div','pol-c-body'),title=make('h2','',o.title||'Are you sure?');
      title.id='polConfirmTitle';d.setAttribute('aria-labelledby',title.id);body.append(title);
      if(o.body){const p=make('p','',o.body);p.id='polConfirmBody';d.setAttribute('aria-describedby',p.id);body.append(p)}
      const acts=make('div','pol-c-acts'),no=button(o.cancel||'Cancel','pol-c-no',()=>d.close()),yes=button(o.ok||'OK','pol-c-ok',()=>{answer=true;d.close()});
      let answer=false;acts.append(no,yes);d.append(body,acts);document.body.append(d);confirmOpen=d;
      const opener=document.activeElement;
      d.addEventListener('close',()=>{confirmOpen=null;d.remove();if(opener?.isConnected)opener.focus();resolve(answer)},{once:true});
      d.addEventListener('cancel',e=>{e.stopPropagation()});
      try{d.showModal();(o.danger?no:yes).focus()}catch{confirmOpen=null;d.remove();resolve(false)}
    });
  };
  let closeMile=null;
  window.dcMilestone=o=>{
    closeMile?.();const m=make('div','pol-mile pol-in');m.setAttribute('role','status');
    const c=make('div','pol-m-count'),num=make('b',String(o.count||'✓').length>3?'long':'',o.count||'✓');c.append(num,make('small','',o.unit||''));
    const body=make('div','pol-m-body');if(o.deco)body.append(make('span','pol-deco',o.deco));body.append(make('span','pol-m-title',o.title||''));if(o.body)body.append(make('p','',o.body));
    const acts=make('div','pol-m-acts');
    const esc=e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))close()};
    const close=()=>{m.remove();document.removeEventListener('keydown',esc,true);window.removeEventListener('hashchange',close);if(closeMile===close)closeMile=null};
    for(const a of o.actions?.length?o.actions:[{label:'Nice'}])acts.append(button(a.label,'',()=>{close();a.run?.()}));
    m.append(c,body,acts);document.body.append(m);closeMile=close;
    document.addEventListener('keydown',esc,true);window.addEventListener('hashchange',close);
  };
  const trialToast=(t,owner,deleted,index)=>{
    const key='trial-'+t.id;
    toast({key,kind:storage?'ok':'warn',title:deleted?'Playtest deleted':'Playtest saved',sub:heroName(t.hero)+' · '+average(t).toFixed(1)+'/10'+(storage?'':' · This session only'),
      action:{label:'Undo',run:()=>{
        // An import replaces state; a stale Undo may never mutate a newly imported backup.
        if(state!==owner){toast({key,kind:'warn',title:'Undo unavailable',sub:'A different backup is now loaded.'});return}
        if(deleted){if(!state.trials.some(x=>x.id===t.id))state.trials.splice(Math.min(index,state.trials.length),0,t)}
        else state.trials=state.trials.filter(x=>x.id!==t.id);
        persist();history();toast({key,title:deleted?'Playtest restored':'Playtest removed',icon:'↶'});
        if(!deleted&&!state.trials.length)closeMile?.();
      }}
    });
  };
  const backupLine=()=>{
    let marks=0;try{marks=Object.values(window.companionMatchData?.get()||{}).reduce((a,v)=>a+v.length,0)}catch{}
    return ['Favorites '+(state.favorites?.length||0),'Playtests '+state.trials.length,'Marked items '+marks,'Chapters read '+(state.readChapters?.length||0)].join('. ')+'.';
  };
  window.CompanionFeedback={
    canUndo:()=>typeof window.dcToast==='function',
    trialSaved:t=>{if(!t)return;trialToast(t,state,false,0);if(state.trials.length===1)window.dcMilestone({count:'1',unit:'Playtest',deco:heroName(t.hero),title:'First playtest logged',body:'Log a few more to compare your top heroes.'})},
    trialDeleted:(t,i)=>trialToast(t,state,true,i),
    backupExported:()=>toast({key:'backup',variant:'telegram',head:'Telegram · Backup',title:backupLine()+' Download started. Stop.',action:{label:'OK'}}),
    backupImported:()=>{closeMile?.();toast({key:'backup',variant:'telegram',head:'Telegram · Import',kind:storage?'ok':'warn',title:backupLine()+(storage?' Restored. Stop.':' Restored for this session only. Stop.'),action:{label:'OK'}})},
    backupFailed:message=>toast({key:'backup',kind:'err',title:'Import failed',sub:message,action:{label:'Try again',run:()=>byId('importData')?.click()}})
  };
  const emptyActions={
    homeHeroes:['Browse heroes',()=>go('heroes')],
    heroGrid:['Clear filters',()=>{clearFilters();window.CompanionUX?.syncRosterMode()}],
    weaponGroups:['Clear filters',()=>clearFilters()]
    // Playtests: no second "+ Log playtest" in the empty box; the page's own button sits right above it.
  };
  function decorateEmpty(){
    document.querySelectorAll('.empty').forEach(e=>{
      if(e.querySelector('.pol-empty-act'))return;
      const host=Object.keys(emptyActions).find(id=>e.closest('#'+id));
      if(host){const [label,run]=emptyActions[host];e.append(button(label,'pol-empty-act',run))}
    });
  }
  document.addEventListener('companion:owned',e=>{
    const d=e.detail||{};// Phone: it covers the next card, and "Undo last" stays on that card.
    toast({key:'owned',ms:innerWidth<=760?2500:0,title:d.name,sub:(d.owned?'Bought':'Undone')+' · '+d.done+' of '+d.total,img:d.img,icon:d.owned?'✓':'○',stamp:d.owned?{text:'Bought',ink:'var(--green)'}:undefined,action:d.owned&&typeof d.undo==='function'?{label:'Undo',run:d.undo}:undefined});
    if(d.owned&&d.total&&d.done===d.total)window.dcMilestone({count:d.done+'/'+d.total,unit:'Items',deco:d.heroName,title:'Build complete',body:'Every item in this build is bought.'});
  });
  let lastRead=null,learnState=state;
  function learnCount(){
    const toc=document.querySelector('.zip-toc');if(!toc)return;
    const total=toc.querySelectorAll('button[data-chapter]').length,read=toc.querySelectorAll('.zip-read-check:not(:empty)').length;
    if(learnState!==state){learnState=state;lastRead=read;return}
    if(lastRead!==null&&read===total&&lastRead<total&&total&&!byId('learn').hidden)window.dcMilestone({count:read+'/'+total,unit:'Chapters',deco:'Learn',title:'Guide complete',body:'You have read every chapter.'});
    lastRead=read;
  }
  function ranks(){
    const host=byId('recommendations')?.querySelector('.panel');if(!host||host.querySelector('.pol-ranks'))return;
    const groups=heroes.map(h=>{const entries=state.trials.filter(t=>t.hero===h.id);return {h,n:entries.length,mean:entries.length?entries.reduce((a,t)=>a+average(t),0)/entries.length:0}}).filter(x=>x.n).sort((a,b)=>b.mean-a.mean).slice(0,3);
    if(!groups.length)return;
    const row=make('div','pol-ranks');row.setAttribute('role','list');row.setAttribute('aria-label','Top heroes by recorded enjoyment');
    const order=groups.length===3?[1,0,2]:groups.length===2?[1,0]:[0];
    for(const k of order){const g=groups[k],rank=make('div','pol-rank r'+(k+1));rank.setAttribute('role','listitem');rank.append(make('small','','RANK'),make('b','',String(k+1)),make('span','',g.h.name),make('em','',g.mean.toFixed(1)+'/10 · '+g.n+' match'+(g.n===1?'':'es')));row.append(rank)}
    host.querySelector('h3')?.after(row);
  }
  let queued=false;
  const refresh=()=>{queued=false;decorateEmpty();learnCount();ranks()};
  new MutationObserver(()=>{if(!queued){queued=true;requestAnimationFrame(refresh)}}).observe(byId('workspace')||document.body,{childList:true,subtree:true,characterData:true});
  refresh();
})();
