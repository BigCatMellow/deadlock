/* Curriculum reader. The two owner-supplied source texts are loaded by learn-content.js. */
(() => {
  'use strict';
  const sources=window.DeadlockHandbookSources;
  const $id=id=>document.getElementById(id);
  const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
  const btn=(text,fn,cls)=>{const n=make('button',cls,text);n.type='button';n.onclick=fn;return n};
  const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const sectionize=source=>{
    const lines=source.split(/\r?\n/),sections=new Map();let title='',body=[];
    const flush=()=>{if(title)sections.set(title,body.join('\n').trim());body=[]};
    let fenced=false;
    for(const line of lines){if(line.startsWith('\x60\x60\x60'))fenced=!fenced;
      if(!fenced&&line.startsWith('## ')){flush();title=line.slice(3)}else body.push(line)}
    flush();return sections;
  };
  const basic=sectionize(sources.fundamentals),advanced=sectionize(sources.advanced);
  const refLinks=new Map([...sources.advanced.matchAll(/^\[([^\]]+)\]:\s+(https:\/\/\S+)\s*$/gm)].map(m=>[m[1],m[2]]));
  function inline(s){
    // Source text is escaped before formatting. Only HTTPS references become links.
    return safe(s).replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g,(_,label,url)=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+label+'</a>')
      .replace(/\[([^\]]+)\]\[([^\]]+)\]/g,(whole,label,key)=>refLinks.has(key)?'<a href="'+safe(refLinks.get(key))+'" target="_blank" rel="noopener noreferrer">'+label+'</a>':whole)
      .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\x60([^\x60]+)\x60/g,'<code>$1</code>');
  }
  const cells=line=>line.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(x=>x.trim());
  const divider=line=>/^\s*\|?[\s:|-]+\|?\s*$/.test(line)&&line.includes('-');
  function diagram(lines){
    const plain=lines.join('\n'),steps=lines.map(l=>l.trim()).filter(l=>l&&!/^[|v↓↑^+\-→]+$/.test(l));
    if(plain.includes('Collect resources')&&plain.includes('Destroy the enemy base')){
      return '<figure class="hb-diagram"><figcaption>Primary game cycle</figcaption><ol class="hb-flow">'+steps.map(x=>'<li>'+safe(x)+'</li>').join('')+'</ol></figure>';
    }
    if(plain.includes('Before')&&plain.includes('After')&&plain.includes('2:2')){
      return '<figure class="hb-diagram"><figcaption>Rotation example · allies : enemies</figcaption><div class="hb-rotation"><span></span><strong>Left</strong><strong>Mid</strong><strong>Right</strong><strong>Before</strong><span>2:2</span><span>2:2</span><span>2:2</span><strong>After</strong><span>1:2</span><span>3:2</span><span>2:2</span></div><p>One ally moves from left to mid.</p></figure>';
    }
    if(plain.includes('Eliminate an enemy')&&plain.includes('Enemy returns too late')){
      return '<figure class="hb-diagram"><figcaption>Gain tempo</figcaption><ol class="hb-flow">'+steps.map(x=>'<li>'+safe(x)+'</li>').join('')+'</ol></figure>';
    }
    return '<figure class="hb-diagram"><pre tabindex="0">'+safe(plain)+'</pre></figure>';
  }
  function markdown(source){
    const lines=source.split('\n'),out=[];let i=0;
    while(i<lines.length){
      let l=lines[i].trim();
      if(!l||/^\[[^\]]+\]:\s+https:/.test(l)){i++;continue}
      if(l.startsWith('\x60\x60\x60')){let code=[];i++;while(i<lines.length&&!lines[i].trim().startsWith('\x60\x60\x60'))code.push(lines[i++]);i++;out.push(diagram(code));continue}
      const h=l.match(/^(#{2,4})\s+(.+)$/);
      if(h){const level=h[1].length===2?2:3;out.push('<h'+level+'>'+inline(h[2])+'</h'+level+'>');i++;continue}
      if(l.startsWith('|')&&i+1<lines.length&&divider(lines[i+1])){
        let header=cells(l);i+=2;let body=[];
        while(i<lines.length&&lines[i].trim().startsWith('|'))body.push(cells(lines[i++]));
        out.push('<div class="hb-table-wrap" tabindex="0" role="region" aria-label="Lesson reference table"><table><thead><tr>'+header.map(x=>'<th scope="col">'+inline(x)+'</th>').join('')+'</tr></thead><tbody>'+body.map(row=>'<tr>'+row.map(x=>'<td>'+inline(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>');continue
      }
      if(/^(?:- |\d+\. )/.test(l)){const ordered=/^\d+\. /.test(l),pattern=ordered?/^\d+\. /:/^- /,items=[];
        while(i<lines.length&&pattern.test(lines[i].trim())){let x=lines[i++].trim().replace(pattern,'').replace(/^\[ \] /,'');items.push('<li>'+inline(x)+'</li>')}
        out.push('<'+(ordered?'ol':'ul')+'>'+items.join('')+'</'+(ordered?'ol':'ul')+'>');continue
      }
      let p=[l];i++;
      while(i<lines.length&&lines[i].trim()&&!/^(?:#{2,4}\s|\x60\x60\x60|\||- |\d+\. |\[[^\]]+\]:\s+https:)/.test(lines[i].trim()))p.push(lines[i++].trim());
      out.push('<p'+(/^\*\*What to do:\*\*/.test(l)?' class="hb-action"':'')+'>'+inline(p.join(' '))+'</p>');
    }
    return out.join('\n')
  }
  const lessons=[];
  function add(id,group,title,source){lessons.push({id,group,title,source})}
  function part(n){const title=[...basic.keys()].find(k=>k.startsWith('Part '+n+' — '));if(!title)throw Error('Missing fundamentals part '+n);return basic.get(title)}
  function advancedPart(n){const title=[...advanced.keys()].find(k=>k.startsWith(n+'. '));if(!title)throw Error('Missing advanced part '+n);return '## '+title+'\n\n'+advanced.get(title)}
  const fundamentals=['Understanding the game','Map and objectives','Souls and the economy','Laning and wave management','Rotations and movement','Heroes and team roles','Items and abilities','Combat','Match phases and objectives','Macro and micro','Team fights','Playing from behind','Making decisions'];
  fundamentals.forEach((title,i)=>add('fundamentals-'+(i+1),'Fundamentals',title,part(i+1)));
  add('fundamentals-practice','Fundamentals','Practice and learning',part(15));
  const advancedGroups=[
    ['M1, carries and farm priority',[1,2]],['Feeding and resource distribution',[3,4,5,6]],
    ['Farming efficiency and opportunity cost',[7,8]],['Scaling, power spikes and tempo',[9,10,11]],
    ['Pressure, space and map control',[12,13,14,15]],['Rotations and objective trading',[16,17,18,19,20]],
    ['Team-fight responsibilities',[21,22,23]],['Combat and counterbuying',[24,25,26]],
    ['Comeback mechanics',[27]],['Advanced decision-making',[29,31,32]]
  ];
  advancedGroups.forEach(([title,nums],i)=>add('advanced-'+(i+1),'Advanced',title,nums.map(advancedPart).join('\n\n')));
  add('reference-terms','Reference','Terminology and abbreviations',part(14)+'\n\n## Quick-reference glossary\n\n'+advanced.get('Quick-reference glossary'));
  add('reference-communications','Reference','Player communications',advancedPart(28));
  add('reference-quiz','Reference','Test your understanding',advanced.get([...advanced.keys()].find(k=>k.startsWith('30. '))));
  add('reference-sources','Reference','Sources and limitations',sources.fundamentals.split('\n## Contents')[0].replace(/^# [^\n]+\n/,'')+'\n\n'+basic.get('References and limitations')+'\n\n## Advanced reference\n\n'+sources.advanced.split('\n## 1. ')[0].replace(/^# [^\n]+\n/,'')+'\n\n'+advanced.get('Sources and limitations'));
  const root=$id('chapters'),learn=$id('learn'),search=$id('learnSearch');
  // Retain original source-owned HTML as the fallback when this enhancement is absent.
  root.replaceChildren(...lessons.map(lesson=>{
    const c=make('details','chapter hb-lesson');c.id=lesson.id;c.dataset.lessonGroup=lesson.group;
    const summary=make('summary','hb-title');summary.append(make('span','',lesson.title));
    const body=make('div','chapter-body hb-body');body.innerHTML=markdown(lesson.source);
    if(lesson.id==='reference-quiz'){
      const key=[...body.querySelectorAll('h3')].find(h=>h.textContent==='Answer key');
      if(key){const answer=make('div','hb-answer');let next=key.nextElementSibling;while(next){const current=next;next=next.nextElementSibling;answer.append(current)}key.after(answer);answer.hidden=true;const reveal=btn('Show answer key',()=>{answer.hidden=!answer.hidden;reveal.textContent=answer.hidden?'Show answer key':'Hide answer key';reveal.setAttribute('aria-expanded',String(!answer.hidden))});reveal.setAttribute('aria-expanded','false');key.after(reveal)}
    }
    c.append(summary,body);return c
  }));
  chapters=[...root.querySelectorAll(':scope > .chapter')];
  learn.querySelector(':scope > .eyebrow').textContent='Field handbook / MOBA training';
  learn.querySelector(':scope > p').textContent='Learn the game from zero. Study the fundamentals, develop advanced decision-making, or look up a term.';
  const groups=['Fundamentals','Advanced','Reference'],ids=new Set(lessons.map(l=>l.id)),storageKey='deadlock-handbook-v1';
  const clean=value=>({completed:Array.isArray(value?.completed)?[...new Set(value.completed.filter(x=>ids.has(x)))]:[],last:ids.has(value?.last)?value.last:''});
  let reading=clean(null);
  try{reading=clean(JSON.parse(localStorage.getItem(storageKey)||'null'))}catch{}
  const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(reading))}catch{}window.CompanionUX?.syncReading?.()};
  const legacy=['fundamentals-1','fundamentals-1','fundamentals-3','fundamentals-8','fundamentals-7','fundamentals-7','fundamentals-6','fundamentals-8','fundamentals-6','fundamentals-1','fundamentals-6','fundamentals-6','fundamentals-6','fundamentals-6','fundamentals-practice','reference-sources','fundamentals-1','reference-sources'];
  const canonical=id=>ids.has(id)?id:legacy[Number(/^section-(\d+)$/.exec(id||'')?.[1])-1]||'';
  const toc=make('nav','zip-toc hb-toc');toc.setAttribute('aria-label','Guide chapters');
  const shell=make('div','zip-learn-shell'),reader=make('div','zip-reader'),pager=make('div','zip-chapter-nav'),progress=make('p','zip-progress'),empty=make('p','notice','No lessons match. Try another search.');
  progress.setAttribute('aria-live','polite');empty.hidden=true;
  const groupBar=make('div','hb-groups');groupBar.setAttribute('role','group');groupBar.setAttribute('aria-label','Learning level');
  root.before(groupBar,progress,shell);shell.append(toc,reader);reader.append(root,empty,pager);
  let activeGroup='Fundamentals',shown='',groupButtons=[],chapterButtons=[];
  const selectLesson=id=>{if(location.hash==='#learn/'+id)show(id,true);else go('learn/'+id)};
  for(const group of groups){
    const b=btn(group,()=>{search.value='';activeGroup=group;const first=lessons.find(l=>l.group===group);selectLesson(first.id)},'hb-group');
    b.dataset.group=group;groupBar.append(b);groupButtons.push(b)
  }
  for(const [i,l] of lessons.entries()){
    const b=btn('',()=>selectLesson(l.id));
    b.append(make('span','',String(lessons.filter(x=>x.group===l.group).indexOf(l)+1).padStart(2,'0')),make('span','',l.title),make('span','zip-read-check',''));
    b.dataset.chapter=l.id;toc.append(b);chapterButtons.push(b)
  }
  function show(id,remember=false){
    const q=search.value.trim(),requested=lessons.find(l=>l.id===canonical(id));
    if(requested&&!q)activeGroup=requested.group;
    const visible=lessons.filter(l=>q?matches(q,$id(l.id).textContent):l.group===activeGroup);
    const lesson=visible.find(l=>l.id===requested?.id)||visible[0];
    shown=lesson?.id||'';
    if(lesson&&remember&&!learn.hidden){reading.last=lesson.id;save()}
    chapters.forEach(c=>{c.hidden=c.id!==shown;c.open=c.id===shown});
    groupButtons.forEach(b=>b.setAttribute('aria-pressed',String(!q&&b.dataset.group===activeGroup)));
    chapterButtons.forEach(b=>{b.hidden=!visible.some(l=>l.id===b.dataset.chapter);b.setAttribute('aria-current',b.dataset.chapter===shown?'page':'false');b.querySelector('.zip-read-check').textContent=reading.completed.includes(b.dataset.chapter)?'✓':''});
    progress.textContent=reading.completed.length+' of '+lessons.length+' sections complete'+(q?' · '+visible.length+' matches':'');
    empty.hidden=!!lesson;pager.replaceChildren();
    if(lesson){
      const i=lessons.indexOf(lesson),c=$id(lesson.id),summary=c.querySelector('summary');
      let label=summary.querySelector('.hb-kicker');if(!label){label=make('span','hb-kicker',lesson.group+' / '+String(visible.findIndex(l=>l.id===lesson.id)+1).padStart(2,'0'));summary.prepend(label)}
      const controls=make('div','hb-complete');
      const done=reading.completed.includes(lesson.id);
      const mark=btn(done?'Completed · undo':'Mark complete',()=>{reading.completed=done?reading.completed.filter(x=>x!==lesson.id):[...reading.completed,lesson.id];reading.last=lesson.id;save();show(lesson.id,false);pager.querySelector('.hb-complete button')?.focus({preventScroll:true})},done?'':'primary');
      mark.setAttribute('aria-pressed',String(done));controls.append(mark);
      pager.append(controls);
      if(i>0)pager.append(btn('← '+lessons[i-1].title,()=>selectLesson(lessons[i-1].id)));
      if(i+1<lessons.length)pager.append(btn('Next: '+lessons[i+1].title,()=>selectLesson(lessons[i+1].id),'primary'));
    }
  }
  function sync(){
    if(learn.hidden)return;
    const raw=location.hash.split('/')[1],id=canonical(raw)||reading.last||lessons[0].id;
    if(raw&&raw!==id){location.replace('#learn/'+id);return}
    search.value='';show(id,true);
  }
  // No automatic completion on opening or searching a lesson.
  search.oninput=()=>show(shown,false);
  window.addEventListener('hashchange',sync);
  window.CompanionHandbook={current:()=>reading.last,completed:()=>[...reading.completed]};
  const ux=window.CompanionUX;
  if(ux){
    const exportData=ux.exportData,restore=ux.restoreExtras;
    ux.exportData=()=>{const result=exportData();result.extras.handbook=clean(reading);return result};
    ux.restoreExtras=raw=>{restore(raw);if(raw?.extras?.handbook){reading=clean(raw.extras.handbook);save();if(!learn.hidden)show(reading.last,true)}};
  }
  // Existing glossary plus definitions from the source quick-reference tables.
  const glossary=[];
  for(const key of ['reference-terms']){
    const c=$id(key);
    for(const row of c.querySelectorAll('tbody tr')){const t=row.cells[0]?.textContent,d=row.cells[1]?.textContent;if(t&&d)glossary.push({name:t,definition:d})}
  }
  window.companionLearning?.addHandbookTerms?.(glossary);
  if(!learn.hidden)sync();else show(reading.last||lessons[0].id,false);
  ux?.syncReading?.();
})();
