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
  // The handbook's ASCII examples are conceptual diagrams, not coordinates.
  // Use existing manifest-backed game artwork and hand-authored tactical overlays.
  // Images use the same artwork controls and offline registry as the rest of the app.
  const figure=(kind,title,body)=>'<figure class="hb-diagram hb-visual" data-diagram="'+kind+'"><figcaption>'+safe(title)+'</figcaption>'+body+'</figure>';
  const svg=(w,h,label,body)=>'<svg class="hb-map" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+safe(label)+'" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>';
  const artwork=(key,cls)=>'<img class="'+cls+'" data-art="'+key+'" alt="" loading="eager" decoding="async" referrerpolicy="no-referrer" aria-hidden="true">';
  const scene=(body,key='street')=>'<div class="hb-scene">'+artwork('city:'+key,'hb-scene-art')+'<div class="hb-scene-content">'+body+'</div></div>';
  const portrait=(name,side)=>'<span class="hb-portrait hb-'+side+'" data-hb-hero="'+safe(name.toLowerCase())+'"><span class="hb-portrait-fallback" aria-hidden="true">'+safe(name[0])+'</span>'+artwork('hero:'+name.toLowerCase(),'hb-portrait-art')+'</span>';
  const marker=(x,y,name,side,size=24)=>'<foreignObject x="'+(x-size/2)+'" y="'+(y-size/2)+'" width="'+size+'" height="'+size+'"><div xmlns="http://www.w3.org/1999/xhtml" class="hb-map-portrait">'+portrait(name,side)+'</div></foreignObject>';
  const example=(text)=>'<p class="hb-example">'+safe(text)+'</p>';
  const chip=(name,role,side)=>'<div class="hb-hero-chip hb-'+side+'">'+portrait(name,side)+'<strong>'+safe(name)+'</strong><span>'+safe(role)+'</span></div>';
  const line=(x1,y1,x2,y2,cls='hb-route')=>'<path class="'+cls+'" d="M'+x1+' '+y1+'L'+x2+' '+y2+'" />';
  const label=(x,y,t,cls='hb-map-label')=>'<text x="'+x+'" y="'+y+'" class="'+cls+'" text-anchor="middle">'+safe(t)+'</text>';
  const tower=(x,y,side)=>'<g class="hb-'+side+'" transform="translate('+x+' '+y+')"><path class="hb-symbol" d="M-9 10V-5L-5-5V-11H5V-5H9V10Z"/><path class="hb-symbol-line" d="M-4 10V3H4V10M0-10V-16"/></g>';
  const unit=(x,y,side,hero=false)=>'<g class="hb-'+side+'" transform="translate('+x+' '+y+')">'+(hero?'<circle class="hb-symbol" r="8"/><path class="hb-symbol-line" d="M-3 2L0-3L3 2"/>':'<path class="hb-symbol" d="'+(side==='ally'?'M-5-5L5 0L-5 5Z':'M5-5L-5 0L5 5Z')+'"/>')+'</g>';
  const arrow=(x1,y1,x2,y2,cls='hb-motion')=>{
    const angle=Math.atan2(y2-y1,x2-x1),head=7;
    return '<path class="'+cls+'" d="M'+x1+' '+y1+'L'+x2+' '+y2+'M'+(x2-head*Math.cos(angle-.55))+' '+(y2-head*Math.sin(angle-.55))+'L'+x2+' '+y2+'L'+(x2-head*Math.cos(angle+.55))+' '+(y2-head*Math.sin(angle+.55))+'"/>';
  };
  const legend='<div class="hb-legend"><span><i class="hb-key hb-key-ally"></i>Ally</span><span><i class="hb-key hb-key-enemy"></i>Enemy</span></div>';
  const flow=steps=>'<ol class="hb-flow">'+steps.map(x=>'<li>'+safe(x)+'</li>').join('')+'</ol>';
  function lane(x,caption){
    return scene(svg(320,46,caption+', ally defense on left and enemy defense on right',
      '<rect class="hb-lane-road" x="17" y="10" width="286" height="26" rx="5"/>'+
      line(23,23,297,23,'hb-lane-center')+tower(20,23,'ally')+tower(300,23,'enemy')+
      [31,19,7].map(d=>unit(x-d,23,'ally')).join('')+[7,19,31].map(d=>unit(x+d,23,'enemy')).join('')));
  }
  function diagram(lines){
    const plain=lines.join('\n'),steps=lines.map(l=>l.trim()).filter(l=>l&&!/^[|v↓↑^+\-→]+$/.test(l));
    if(plain.includes('Collect resources')&&plain.includes('Destroy the enemy base'))
      return figure('game-cycle','Primary game cycle',flow(steps));
    if(plain.includes('ENEMY BASE')&&plain.includes('ALLY BASE')){
      const roads=[65,160,255].map(x=>line(160,25,x,52)+line(x,52,x,175)+line(x,175,160,202)).join('');
      return figure('battlefield','Conceptual battlefield',svg(320,230,'Three lanes connect enemy and ally bases, with defenses and jungle areas between the lanes.',
        roads+'<rect class="hb-enemy-zone" x="110" y="8" width="100" height="26" rx="3"/>'+label(160,25,'ENEMY BASE')+
        '<rect class="hb-ally-zone" x="110" y="193" width="100" height="26" rx="3"/>'+label(160,210,'ALLY BASE')+
        [65,160,255].map((x,i)=>tower(x,63,'enemy')+tower(x,165,'ally')+label(x,116,['LEFT','MID','RIGHT'][i])).join('')+
        label(112,140,'Jungle','hb-map-small')+label(208,140,'Jungle','hb-map-small'))+legend+'<p class="hb-diagram-note">Conceptual map, not actual building positions.</p>');
    }
    if(plain.includes('Ally defense')&&plain.includes('A A A A'))
      return figure('trooper-wave','Trooper waves meet', '<div class="hb-lane-ends"><span>Ally defense</span><span>Enemy defense</span></div>'+lane(160,'Friendly and enemy troopers meet in the lane')+legend);
    if(plain.includes('| Neutral')&&plain.includes('Near ally defense')){
      const rows=[['Neutral',160,'Waves meet near the center.'],['Pushing',242,'Your wave advances toward the enemy defense.'],['Incoming',91,'The enemy wave advances toward your defense.'],['Near ally defense',67,'Waves meet close to your defense.']];
      return figure('wave-management','Wave positions',example('Four snapshots of the same lane. The triangles are troopers, not heroes.')+'<div class="hb-lane-ends"><span>Ally defense</span><span>Enemy defense</span></div><div class="hb-wave-rows">'+rows.map(([name,x,note])=>'<div class="hb-wave-row" data-wave="'+safe(name)+'"><strong>'+safe(name)+'</strong>'+lane(x,name)+'<span class="hb-diagram-note">'+safe(note)+'</span></div>').join('')+'</div>'+legend);
    }
    if(plain.includes('Before')&&plain.includes('After')&&plain.includes('2:2')){
      const board=(after)=>'<div class="hb-rotation-stage"><strong>'+(after?'After':'Before')+'</strong><div class="hb-rotation-lanes">'+['Left','Mid','Right'].map((n,i)=>{const allies=after?[1,3,2][i]:2,kelvin=after?i===1:i===0;return '<div><b>'+n+'</b>'+svg(80,56,allies+' allies versus 2 enemies'+(kelvin?', including Kelvin':''),Array.from({length:allies},(_,j)=>kelvin&&j===0?marker(15+j*23,42,'Kelvin','ally',23):unit(15+j*23,42,'ally',true)).join('')+[29,51].map(x=>unit(x,13,'enemy',true)).join(''))+'<span>'+allies+' : 2</span></div>'}).join('')+'</div></div>';
      return figure('rotation','Rotation example',example('Kelvin leaves left lane to help mid. Left becomes 1 : 2; mid becomes 3 : 2.')+scene(board(false)+'<div class="hb-between">↓ Kelvin moves from left to mid</div>'+board(true),'blue')+legend);
    }
    if(plain.includes('Enemy backline')&&plain.includes('Ally flank'))
      return figure('team-positioning','Team-fight positions',example('Example heroes, not fixed roles. Wraith attacks from behind Dynamo. Lash approaches from the side.')+scene(svg(320,232,'Enemy backline: Paradox. Enemy frontline: Abrams. Ally frontline: Dynamo. Ally backline: Wraith. Lash moves around the flank.',
        '<rect class="hb-enemy-zone" x="35" y="5" width="250" height="95" rx="4"/><rect class="hb-ally-zone" x="35" y="125" width="250" height="100" rx="4"/>'+
        label(160,20,'Enemy backline')+marker(160,38,'Paradox','enemy',28)+label(160,59,'Paradox','hb-map-small')+
        label(82,82,'Enemy frontline','hb-map-small')+marker(160,83,'Abrams','enemy',26)+line(28,112,292,112,'hb-lane-center')+
        marker(160,143,'Dynamo','ally',28)+label(89,146,'Ally frontline','hb-map-small')+label(160,164,'Dynamo','hb-map-small')+
        marker(160,189,'Wraith','ally',28)+label(160,209,'Wraith · ally backline','hb-map-small')+
        marker(272,166,'Lash','ally',26)+label(272,189,'Lash · flank','hb-map-small')+arrow(272,149,272,74,'hb-motion hb-ally')),'blue')+legend);
    if(plain.includes('Observe -> Evaluate'))
      return figure('decision-cycle','Decision cycle',flow(['Observe','Evaluate','Decide','Act','Reassess'])+'<p class="hb-between">↻ Return to Observe when conditions change.</p>');
    if(plain.includes('Floating Soul Orb appears'))
      return figure('soul-denial','Soul denial',flow(steps.slice(0,3))+'<div class="hb-two hb-swing"><div class="hb-ally-zone">Your income increases</div><div class="hb-enemy-zone">Enemy expected income decreases</div></div>');
    if(plain.includes('Eliminate an enemy')&&plain.includes('Enemy returns too late'))
      return figure('tempo','Gain tempo',flow(steps));
    if(plain.includes('4 enemies pursue 1 ally'))
      return figure('space','Creating space','<div class="hb-two"><div><strong>Left side</strong>'+svg(140,76,'Four enemies pursue one ally',[18,40,62,84].map(x=>unit(x,20,'enemy',true)).join('')+unit(112,57,'ally',true)+arrow(75,30,102,51,'hb-motion hb-enemy'))+'<p>4 enemies pursue 1 ally.</p></div><div><strong>Right side</strong>'+svg(140,76,'Five allies can act elsewhere; two enemies remain available',[18,44,70,96,122].map(x=>unit(x,57,'ally',true)).join('')+[55,85].map(x=>unit(x,20,'enemy',true)).join(''))+'<p>5 allies can act elsewhere. 2 enemies remain available.</p></div></div>'+legend);
    if(plain.includes('NORTH: Enemy group attacks'))
      return figure('cross-map','Cross-map play',example('The enemy group is occupied in the north. Your team can attack in the south.')+'<div class="hb-objective-row"><strong>North</strong>'+scene(svg(320,58,'Enemy group including Paradox attacks your structure',tower(24,29,'ally')+marker(244,29,'Paradox','enemy',28)+[267,290].map(x=>unit(x,29,'enemy',true)).join('')+arrow(220,29,55,29,'hb-motion hb-enemy')),'street')+'<p>Enemy group attacks your structure.</p></div><div class="hb-objective-row"><strong>South</strong>'+scene(svg(320,58,'Friendly group including Wraith attacks their structure',marker(30,29,'Wraith','ally',28)+[53,76].map(x=>unit(x,29,'ally',true)).join('')+tower(296,29,'enemy')+arrow(100,29,265,29,'hb-motion hb-ally')),'blue')+'<p>Friendly group attacks their structure.</p></div>'+legend);
    if(plain.includes('MAIN AREA:')&&plain.includes('SIDE LANE:'))
      return figure('split-push','Split pushing',example('Wraith and Dynamo fight with their team. Kelvin threatens a structure in a different lane.')+'<div class="hb-objective-row"><strong>Main area</strong>'+scene(svg(320,58,'Wraith, Dynamo and an ally engage an enemy group',marker(90,29,'Wraith','ally',28)+marker(120,29,'Dynamo','ally',28)+unit(145,29,'ally',true)+marker(180,29,'Paradox','enemy',28)+[205,230].map(x=>unit(x,29,'enemy',true)).join('')),'blue')+'<p>Friendly group engages enemy group.</p></div><div class="hb-objective-row"><strong>Side lane</strong>'+scene(svg(320,58,'Kelvin threatens an enemy structure',marker(85,29,'Kelvin','ally',32)+tower(280,29,'enemy')+arrow(105,29,250,29,'hb-motion hb-ally')),'street')+'<p>A separate friendly player threatens a structure. An enemy may leave the main group to defend.</p></div>'+legend);
    if(plain.includes('Friendly carry')&&plain.includes('Stops the attacker'))
      return figure('peel','Peeling',example('Kelvin protects Wraith from an attacking Paradox.')+scene('<div class="hb-hero-line">'+chip('Wraith','Carry · Ally','ally')+chip('Kelvin','Protector · Ally','ally')+chip('Paradox','Attacker · Enemy','enemy')+'</div>'+
        svg(320,45,'Paradox attacks toward Wraith. Kelvin intercepts the attack.',arrow(267,22,183,22,'hb-motion hb-enemy')+'<path class="hb-shield" d="M160 4L173 10V24Q173 34 160 41Q147 34 147 24V10Z"/>'+line(53,22,134,22,'hb-lane-center')+line(139,12,139,32,'hb-motion hb-ally')))+
        '<p class="hb-diagram-note">Kelvin stops Paradox from reaching Wraith. Wraith can continue attacking from a safer position.</p>');
    if(plain.includes('Ultimate used')&&plain.includes('Cooldown window'))
      return figure('cooldown','Cooldown window','<div class="hb-timing"><div><strong>Ultimate used</strong><strong>Ultimate ready</strong></div><div class="hb-timing-track"><span></span></div><p>Cooldown window · Opportunity to act</p></div>');
    // Preserve an accessible text fallback for future, unrecognized source diagrams.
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
    const example=[...body.querySelectorAll('p > strong')].find(el=>
      el.textContent==='M1' && el.nextSibling?.textContent?.startsWith(' means Mouse Button 1'));
    const input=example && window.CompanionNativeUI?.icon('m1','native-learn-glyph');
    if(input)example.before(input);
    if(lesson.id==='reference-quiz'){
      const key=[...body.querySelectorAll('h3')].find(h=>h.textContent==='Answer key');
      if(key){const answer=make('div','hb-answer');let next=key.nextElementSibling;while(next){const current=next;next=next.nextElementSibling;answer.append(current)}key.after(answer);answer.hidden=true;const reveal=btn('Show answer key',()=>{answer.hidden=!answer.hidden;reveal.textContent=answer.hidden?'Show answer key':'Hide answer key';reveal.setAttribute('aria-expanded',String(!answer.hidden))});reveal.setAttribute('aria-expanded','false');key.after(reveal)}
    }
    c.append(summary,body);return c
  }));
  chapters=[...root.querySelectorAll(':scope > .chapter')];
  learn.querySelector(':scope > .eyebrow').textContent='Field handbook / MOBA training';
  learn.querySelector(':scope > p')?.remove();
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
    artRefresh();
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
