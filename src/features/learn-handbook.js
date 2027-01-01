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
  // Fixed repository paths support direct source opening; builds use verified registry data.
  // artAdd accepts HTTPS only, so trusted local fallbacks are registered directly.
  const repoArt=(key,path)=>{if(!embeddedArt(artEmbedded[key]))artMap.set(key,[path,...(artMap.get(key)||[])])};
  for(const name of ['Wraith','Kelvin','Paradox','Dynamo','Lash','Abrams','Seven','Ivy','Haze','Infernus','Vindicta','Bebop']){
    for(const [kind,file] of [['hero-minimap','minimap'],['hero-icon','icon']])
      repoArt(kind+':'+artNorm(name),'../docs/wiki/art/game/heroes/'+name.toLowerCase()+'/'+file+'.png');
  }
  const portrait=(name,side,kind='hero-icon')=>'<span role="img" aria-label="'+safe(name)+' · '+(side==='ally'?'Ally':'Enemy')+'" title="'+safe(name)+'" class="hb-portrait hb-'+side+'" data-hb-hero="'+safe(name.toLowerCase())+'"><span class="hb-portrait-fallback" aria-hidden="true">'+safe(name[0])+'</span>'+artwork(kind+':'+artNorm(name),'hb-portrait-art')+'</span>';
  const marker=(x,y,name,side,size=24)=>'<foreignObject x="'+(x-size/2)+'" y="'+(y-size/2)+'" width="'+size+'" height="'+size+'"><div xmlns="http://www.w3.org/1999/xhtml" class="hb-map-portrait">'+portrait(name,side,'hero-minimap')+'</div></foreignObject>';
  const example=(text)=>'<p class="hb-example">'+safe(text)+'</p>';
  const chip=(name,role,side)=>'<div class="hb-hero-chip hb-'+side+'">'+portrait(name,side)+'<strong>'+safe(name)+'</strong><span>'+safe(role)+'</span></div>';
  const line=(x1,y1,x2,y2,cls='hb-route')=>'<path class="'+cls+'" d="M'+x1+' '+y1+'L'+x2+' '+y2+'" />';
  const label=(x,y,t,cls='hb-map-label')=>'<text x="'+x+'" y="'+y+'" class="'+cls+'" text-anchor="middle">'+safe(t)+'</text>';
  const tower=(x,y,side)=>'<g class="hb-'+side+'" transform="translate('+x+' '+y+')"><path class="hb-symbol" d="M-9 10V-5L-5-5V-11H5V-5H9V10Z"/><path class="hb-symbol-line" d="M-4 10V3H4V10M0-10V-16"/></g>';
  const unit=(x,y,side)=>'<g class="hb-'+side+'" transform="translate('+x+' '+y+')">'+('<path class="hb-symbol" d="'+(side==='ally'?'M-5-5L5 0L-5 5Z':'M5-5L-5 0L5 5Z')+'"/>')+'</g>';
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
  repoArt('city:battlefield','../docs/wiki/art/game/learn/battlefield.png');
  for(const name of ['blue','street'])repoArt('city:'+name,'../docs/wiki/art/game/environment/'+name+'.jpg');
  for(const id of ['extra-health','extended-magazine','bullet-resilience','spirit-resilience','healbane','extra-stamina','toxic-bullets'])
    repoArt('item:'+artNorm(id),'../docs/wiki/art/game/items/'+id+'.png');
  for(const [hero,file,id] of [['kelvin','3-arctic-beam','arctic-beam'],['abrams','2-shoulder-charge','shoulder-charge'],['dynamo','4-singularity','singularity']])
    repoArt('ability:'+hero+':'+artNorm(id),'../docs/wiki/art/game/abilities/'+hero+'/'+file+'.png');
  const mapLanes=[{"color":"#29b1cc","d":"M141.0 320.3L141.0 303.1L141.0 292.8L141.0 275.0L141.0 261.7L141.0 251.2L141.0 244.3L141.0 231.9L141.0 224.8L141.2 217.7L142.4 211.3L145.5 206.9L151.9 202.7L160.0 198.1L161.9 185.2L161.9 178.1L161.9 171.0L161.0 165.7L160.0 160.0L159.0 154.3L158.1 149.0L158.1 141.9L158.1 134.8L160.0 121.9L168.1 117.3L174.5 113.1L177.9 108.8L178.9 102.6L179.0 95.2L179.0 88.1L179.0 71.9L179.0 58.3L178.7 42.3L179.0 29.5L179.0 16.9L179.0 2.9L179.0 -0.5"},{"color":"#59b247","d":"M143.8 320.6L146.9 303.1L148.1 295.2L147.9 283.8L148.3 271.4L164.3 258.1L185.2 254.5L194.4 253.3L205.9 249.5L220.7 236.2L230.7 236.0L236.4 236.0L240.2 234.3L243.5 228.6L244.8 219.0L255.2 212.4L257.3 206.4L267.1 198.1L266.8 188.6L268.5 177.1L270.8 165.8L273.5 160.0L276.1 154.2L278.4 141.0L281.9 132.2L282.4 127.1L281.5 123.6L272.4 118.1L267.4 115.6L262.9 112.4L260.7 104.8L261.9 95.2L256.2 88.6L247.6 82.9L239.2 76.9L233.3 72.4L225.7 67.6L219.9 64.0L208.1 61.7L198.6 58.1L186.4 48.6L185.7 39.0L185.0 24.8L183.8 16.9L182.0 3.7L179.9 -0.7"},{"color":"#F1CC30","d":"M178.1 -0.5L176.0 3.7L174.3 16.9L173.1 24.8L172.1 36.2L171.7 48.6L152.4 61.9L134.8 63.5L125.4 62.7L112.4 64.3L96.7 75.0L89.3 79.6L83.8 82.1L77.7 85.8L75.5 91.4L74.0 101.0L68.6 107.6L63.8 114.6L55.9 121.9L53.3 131.4L51.7 142.9L49.3 154.2L46.7 160.0L44.0 165.8L41.8 179.0L38.3 187.8L37.6 192.9L38.6 196.4L47.6 201.9L52.6 204.4L57.1 207.6L59.0 215.2L62.9 224.8L68.6 232.4L79.0 237.1L85.7 240.0L90.5 244.8L95.2 247.6L102.9 255.2L111.9 258.3L121.4 261.9L133.6 271.4L134.0 283.8L133.8 295.2L135.0 303.1L138.1 320.6"}];
  // Lane paths come from the API map snapshot; example heroes are illustrative positions.
  function battlefield(players=[]){
    return '<div class="hb-battlefield">'+artwork('city:battlefield','hb-battlefield-art')+svg(320,320,'Game minimap with three zipline lanes'+(players.length?'; illustrative hero positions':''),
      mapLanes.map(l=>'<path d="'+l.d+'" fill="none" stroke="'+l.color+'" stroke-width="2.5" opacity=".85"/>').join('')+
      players.map(([name,side,x,y])=>marker(x,y,name,side,24)).join(''))+'</div>';
  }
  function diagram(lines){
    const plain=lines.join('\n'),steps=lines.map(l=>l.trim()).filter(l=>l&&!/^[|v↓↑^+\-→]+$/.test(l));
    if(plain.includes('Collect resources')&&plain.includes('Destroy the enemy base'))
      return figure('game-cycle','Primary game cycle',flow(steps));
    if(plain.includes('ENEMY BASE')&&plain.includes('ALLY BASE')){
      return figure('battlefield','The battlefield',battlefield()+ '<p class="hb-diagram-note">Game minimap © Valve, via Deadlock API. Yellow, blue and green lines trace the three zipline lanes. Bases sit at opposite ends; routes and neutral areas connect the lanes. Defenses lie along the lanes toward each base. Check the in-game map for current objective icons and changes after updates.</p>');
    }
    if(plain.includes('Ally defense')&&plain.includes('A A A A'))
      return figure('trooper-wave','Trooper waves meet', '<div class="hb-lane-ends"><span>Ally defense</span><span>Enemy defense</span></div>'+lane(160,'Friendly and enemy troopers meet in the lane')+legend);
    if(plain.includes('| Neutral')&&plain.includes('Near ally defense')){
      const rows=[['Neutral',160,'Waves meet near the center.'],['Pushing',242,'Your wave advances toward the enemy defense.'],['Incoming',91,'The enemy wave advances toward your defense.'],['Near ally defense',67,'Waves meet close to your defense.']];
      return figure('wave-management','Wave positions',example('Four snapshots of the same lane. The triangles are troopers, not heroes.')+'<div class="hb-lane-ends"><span>Ally defense</span><span>Enemy defense</span></div><div class="hb-wave-rows">'+rows.map(([name,x,note])=>'<div class="hb-wave-row" data-wave="'+safe(name)+'"><strong>'+safe(name)+'</strong>'+lane(x,name)+'<span class="hb-diagram-note">'+safe(note)+'</span></div>').join('')+'</div>'+legend);
    }
    if(plain.includes('Before')&&plain.includes('After')&&plain.includes('2:2')){
      // Keep the same twelve players in both snapshots: only Kelvin changes lane.
      const allies=[['Kelvin','Wraith'],['Dynamo','Lash'],['Seven','Ivy']];
      const enemies=[['Paradox','Abrams'],['Haze','Infernus'],['Vindicta','Bebop']];
      const player=(name,side)=>'<div class="hb-lane-player hb-'+side+'"'+(name==='Kelvin'?' data-rotating="true"':'')+'>'+portrait(name,side,'hero-minimap')+'<span>'+safe(name)+'</span></div>';
      const team=(names,side)=>'<div class="hb-lane-team hb-'+side+'" aria-label="'+(side==='ally'?'Allies':'Enemies')+'"><small>'+(side==='ally'?'Allies':'Enemies')+'</small>'+names.map(name=>player(name,side)).join('')+'</div>';
      const board=after=>{
        const positions=after?[['Wraith'],['Kelvin','Dynamo','Lash'],['Seven','Ivy']]:allies;
        return '<div class="hb-rotation-stage"><strong>'+(after?'After':'Before')+'</strong><div class="hb-rotation-lanes">'+['Left','Mid','Right'].map((name,i)=>
          '<div><b>'+name+'</b>'+team(enemies[i],'enemy')+team(positions[i],'ally')+'<span>'+positions[i].length+' : 2</span></div>').join('')+'</div></div>';
      };
      return figure('rotation','Rotation example',example('Example teams: each icon is one player. Follow Kelvin from left to mid; every other hero stays in the same lane. Left becomes 1 : 2; mid becomes 3 : 2.')+scene(board(false)+'<div class="hb-between">↓ Kelvin moves from left to mid</div>'+board(true),'blue')+legend+'<p class="hb-diagram-note">Wraith now faces Paradox and Abrams alone. Kelvin joins Dynamo and Lash against Haze and Infernus. Rotate only when Wraith and the wave can safely handle your absence.</p>');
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
      return figure('space','Creating space',example('Kelvin draws four enemies left. Wraith, Dynamo, Lash, Seven and Ivy can act on the right, but Vindicta and Bebop can still respond.')+'<div class="hb-two"><div><strong>Left side</strong>'+svg(140,76,'Paradox, Abrams, Haze and Infernus pursue Kelvin',['Paradox','Abrams','Haze','Infernus'].map((name,i)=>marker(16+i*31,20,name,'enemy',26)).join('')+marker(112,57,'Kelvin','ally',28)+arrow(75,30,102,51,'hb-motion hb-enemy'))+'<p>4 enemies pursue 1 ally.</p></div><div><strong>Right side</strong>'+svg(140,76,'Wraith, Dynamo, Lash, Seven and Ivy can act elsewhere; Vindicta and Bebop remain available',['Wraith','Dynamo','Lash','Seven','Ivy'].map((name,i)=>marker(14+i*28,57,name,'ally',25)).join('')+['Vindicta','Bebop'].map((name,i)=>marker(55+i*30,20,name,'enemy',26)).join(''))+'<p>5 allies can act elsewhere. 2 enemies remain available.</p></div></div>'+legend);
    if(plain.includes('NORTH: Enemy group attacks'))
      return figure('cross-map','Cross-map play',example('The enemy group is occupied in the north. Your team can attack in the south.')+'<div class="hb-objective-row"><strong>North</strong>'+scene(svg(320,58,'Paradox, Abrams and Haze attack your structure',tower(24,29,'ally')+marker(244,29,'Paradox','enemy',28)+['Abrams','Haze'].map((name,i)=>marker(267+i*23,29,name,'enemy',23)).join('')+arrow(220,29,55,29,'hb-motion hb-enemy')),'street')+'<p>Enemy group attacks your structure.</p></div><div class="hb-objective-row"><strong>South</strong>'+scene(svg(320,58,'Wraith, Dynamo and Lash attack their structure',marker(30,29,'Wraith','ally',28)+['Dynamo','Lash'].map((name,i)=>marker(53+i*23,29,name,'ally',23)).join('')+tower(296,29,'enemy')+arrow(100,29,265,29,'hb-motion hb-ally')),'blue')+'<p>Friendly group attacks their structure.</p></div>'+legend);
    if(plain.includes('MAIN AREA:')&&plain.includes('SIDE LANE:'))
      return figure('split-push','Split pushing',example('Wraith and Dynamo fight with their team. Kelvin threatens a structure in a different lane.')+'<div class="hb-objective-row"><strong>Main area</strong>'+scene(svg(320,58,'Wraith, Dynamo and Lash engage Paradox, Abrams and Haze',marker(90,29,'Wraith','ally',28)+marker(120,29,'Dynamo','ally',28)+marker(145,29,'Lash','ally',24)+marker(180,29,'Paradox','enemy',28)+['Abrams','Haze'].map((name,i)=>marker(205+i*25,29,name,'enemy',24)).join('')),'blue')+'<p>Friendly group engages enemy group.</p></div><div class="hb-objective-row"><strong>Side lane</strong>'+scene(svg(320,58,'Kelvin threatens an enemy structure',marker(85,29,'Kelvin','ally',32)+tower(280,29,'enemy')+arrow(105,29,250,29,'hb-motion hb-ally')),'street')+'<p>A separate friendly player threatens a structure. An enemy may leave the main group to defend.</p></div>'+legend);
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
  // Worked examples are editorial situations, never claims about live balance or fixed roles.
  const cases={
    'fundamentals-1':{anchor:'4. Snowballing',title:'Turn a resource lead into progress',steps:[['Wraith','ally','Collect a safe wave','A resource lead lets you purchase useful upgrades.'],['Dynamo','ally','Create a safe opening','Help Wraith approach a defended objective.'],['Paradox','enemy','Respond to pressure','If Paradox retreats, use the opening to advance the wave rather than chase.']],items:['extra-health','extended-magazine']},
    'fundamentals-2':{anchor:'8. How to win',title:'Follow the lane toward the base',steps:[['Kelvin','ally','Protect the advancing wave','The troopers help your team advance toward defenses.'],['Wraith','ally','Attack the objective when safe','A kill matters when it gives your team time or space to progress.']],map:[['Kelvin','ally',144,180],['Wraith','ally',148,154],['Paradox','enemy',158,120]]},
    'fundamentals-3':{anchor:'13. Opportunity cost',title:'A chase has a price',steps:[['Wraith','ally','Collect the available wave','Choose a safe source of souls.'],['Paradox','enemy','Retreat out of reach','Following Paradox can cost you the wave even if nobody dies.']],numbers:[['Safe wave','Resources collected'],['Failed chase','Time spent + wave missed']]},
    'fundamentals-4':{anchor:'21. Push before you leave',title:'Make time for a rotation',steps:[['Kelvin','ally','Clear the wave safely','The opposing team must respond to your advancing troopers.'],['Wraith','ally','Stay with the lane','Check whether Wraith can handle the next wave before Kelvin leaves.'],['Dynamo','ally','Wait for help in mid','Kelvin can use the brief opening to join Dynamo.']],map:[['Wraith','ally',50,160],['Kelvin','ally',95,173],['Dynamo','ally',146,173],['Paradox','enemy',45,125]]},
    'fundamentals-5':{anchor:'23. Gank',title:'Approach together from different directions',steps:[['Dynamo','ally','Hold the enemy’s attention','Keep a safe position while help approaches.'],['Kelvin','ally','Arrive from another route','A second angle can limit the enemy’s retreat.'],['Haze','enemy','React to the extra player','The advantage disappears if Kelvin arrives after Dynamo retreats.']],map:[['Dynamo','ally',145,174],['Kelvin','ally',192,150],['Haze','enemy',151,128]]},
    'fundamentals-6':{anchor:'29. Synergy',title:'Give each teammate a useful job',steps:[['Dynamo','ally','Create an opening','Help the team start a favorable engagement.'],['Wraith','ally','Follow up with damage','Use the opportunity while staying in a safe position.'],['Kelvin','ally','Protect the retreat','Help an exposed teammate disengage if the attack fails.']],ability:['Kelvin','arctic-beam']},
    'fundamentals-7':{anchor:'36. Itemization',title:'Buy for the problem in this fight',steps:[['Wraith','ally','Check what is hurting you','Choose the relevant damage protection rather than buying automatically.'],['Haze','enemy','Weapon pressure','If weapon damage is the problem, examine bullet protection.']],items:['bullet-resilience','spirit-resilience','healbane']},
    'fundamentals-8':{anchor:'46. Kiting and spacing',title:'Keep space while you attack',steps:[['Wraith','ally','Shoot, then reposition','Maintain room to move instead of standing in melee range.'],['Abrams','enemy','Try to close the gap','Use cover and movement before Abrams reaches you.']],ability:['Abrams','shoulder-charge'],items:['extra-stamina']},
    'fundamentals-9':{anchor:'52. Soul Urn',title:'An escort needs more than a carrier',steps:[['Kelvin','ally','Carry the objective','Move along a route your team can protect.'],['Dynamo','ally','Protect the approach','Watch where an enemy can intercept the carrier.'],['Wraith','ally','Keep pressure in another lane','An enemy answering Wraith has less time to contest the escort.']],map:[['Kelvin','ally',100,173],['Dynamo','ally',130,155],['Wraith','ally',257,157],['Paradox','enemy',150,125]]},
    'fundamentals-10':{anchor:'56. Map awareness',title:'Missing enemies change the safe route',steps:[['Wraith','ally','See two enemies leave view','Treat their location as unknown.'],['Kelvin','ally','Choose a protected route','Stay near teammates or controlled territory until you have information.']],map:[['Wraith','ally',50,166],['Kelvin','ally',135,194],['Dynamo','ally',148,182]]},
    'fundamentals-11':{anchor:'64. After you win a fight',title:'Spend the time your team just earned',steps:[['Wraith','ally','Advance with the team','Use the opening to pressure a reachable objective.'],['Dynamo','ally','Watch for returning enemies','End the attack before the local advantage expires.'],['Kelvin','ally','Cover the exit','Leave together when the next fight would be unfavorable.']],map:[['Wraith','ally',155,117],['Dynamo','ally',174,143],['Kelvin','ally',146,167]]},
    'fundamentals-12':{anchor:'66. Play from behind',title:'Recover without offering another easy kill',steps:[['Wraith','ally','Take a protected wave','Collect resources where teammates can help you.'],['Kelvin','ally','Cover the approach','Make it harder for the stronger enemy to attack alone.'],['Abrams','enemy','Threaten the exposed route','Do not enter that route just because a camp is available.']],map:[['Wraith','ally',135,223],['Kelvin','ally',151,199],['Abrams','enemy',207,162]]},
    'fundamentals-13':{anchor:'72. Example mid-game sequence',title:'Use new information to change your plan',steps:[['Wraith','ally','Observe','Notice a safe wave and check the nearby enemy positions.'],['Dynamo','ally','Decide together','Choose a reachable objective after the wave is clear.'],['Kelvin','ally','Reassess','If enemies return, regroup rather than continue the original attack.']]},
    'fundamentals-practice':{anchor:'74. Learning curriculum',title:'Practice one thing, then review it',steps:[['Wraith','ally','Practice farming','For one match, focus on securing available souls safely.'],['Kelvin','ally','Practice rotation timing','Next, check the wave before every move to another lane.'],['Dynamo','ally','Practice helping a teammate','Then focus on following up or protecting a retreat.']]},
    'advanced-1':{anchor:'2. Understand farm priority',title:'Who can turn this camp into useful power?',steps:[['Wraith','ally','Needs 500 souls','In this example, a small amount completes an important purchase.'],['Dynamo','ally','Needs 2,000 souls','Letting Wraith finish the purchase may give the team an immediate benefit.']],numbers:[['Wraith','500 to next purchase'],['Dynamo','2,000 to next purchase']]},
    'advanced-2':{anchor:'4. Understand Haunted Souls',title:'Protect the resources you have already collected',steps:[['Wraith','ally','Carry 1,500 haunted souls','Part of this example total is at risk if you die.'],['Abrams','enemy','Wait for an unsafe chase','Do not let an optional fight turn your resources into an enemy pickup.']],numbers:[['Secured','3,000'],['Haunted','1,500'],['Total','4,500']]},
    'advanced-3':{anchor:'7. Understand farming efficiency',title:'Choose a route that keeps producing value',steps:[['Wraith','ally','Clear the safe wave','Start with the resource already in reach.'],['Kelvin','ally','Check the nearby route','Take an available camp if the route remains safe.'],['Dynamo','ally','Signal the next useful move','Continue toward a lane or objective that needs help.']],map:[['Wraith','ally',51,161],['Kelvin','ally',100,189],['Dynamo','ally',146,181]]},
    'advanced-4':{anchor:'10. Understand power spikes and timings',title:'Finish the upgrade before an optional fight',steps:[['Wraith','ally','Collect the missing 300 souls','In this example, the next purchase costs 3,200 and you already have 2,900.'],['Dynamo','ally','Wait for the purchase','Coordinate around the completed upgrade rather than rushing the fight.']],numbers:[['Current','2,900'],['Still needed','300'],['Purchase','3,200']]},
    'advanced-5':{anchor:'15. Understand strong side and weak side',title:'Numbers create different jobs on each side',steps:[['Wraith','ally','Play the weak side carefully','Avoid a fight you cannot win while help is elsewhere.'],['Dynamo','ally','Use the stronger group','Help Kelvin and Lash convert their local advantage into progress.'],['Kelvin','ally','Do not stay after the advantage ends','Recheck enemy movement before the next attack.']],map:[['Wraith','ally',46,172],['Paradox','enemy',40,135],['Abrams','enemy',66,135],['Dynamo','ally',147,169],['Kelvin','ally',170,181],['Lash','ally',126,183]]},
    'advanced-6':{anchor:'20. Understand resetting',title:'End the play and prepare for the next one',steps:[['Wraith','ally','Stop the extended chase','You have already created pressure.'],['Dynamo','ally','Recover and regroup','Restore health and check important cooldowns.'],['Kelvin','ally','Recheck the lanes','Choose the next objective from the new map situation.']],map:[['Wraith','ally',146,158],['Dynamo','ally',142,199],['Kelvin','ally',99,192]]},
    'advanced-7':{anchor:'23. Understand cooldown tracking',title:'A used ability creates a temporary opening',steps:[['Dynamo','ally','Use an important ability','The team gains an opportunity while the effect is active.'],['Wraith','ally','Plan around the recovery period','Do not assume the same protection or control is ready for the next fight.']],ability:['Dynamo','singularity']},
    'advanced-8':{anchor:'26. Understand counterbuying',title:'Match the purchase to the cause of the loss',steps:[['Abrams','enemy','Recover health during combat','Look at healing reduction if enemy recovery is the problem.'],['Wraith','ally','Check the activation conditions','Choose an item whose effect you can actually apply in this fight.']],items:['healbane','toxic-bullets','bullet-resilience']},
    'advanced-9':{anchor:'27. Understand comeback mechanics',title:'A lead is still vulnerable to a bad decision',steps:[['Haze','enemy','Walk ahead of support','A wealthy player can still be caught alone.'],['Dynamo','ally','Coordinate the catch','Use a local numbers advantage instead of taking a fair fight while behind.'],['Wraith','ally','Use the opening to recover','Collect safe resources and advance an objective before the enemy returns.']]},
    'reference-communications':{anchor:'28. Understand advanced player communications',title:'Make a call your teammates can act on',steps:[['Wraith','ally','“Two enemies missing from left”','Report what you saw and where, rather than claiming to know their destination.'],['Dynamo','ally','“Wait; my important ability is not ready”','Explain why the team should delay the engagement.'],['Kelvin','ally','“Leaving left to help mid”','Give Wraith time to adjust before you rotate.']]},
    'advanced-10':{anchor:'29. Apply the concepts during a match',title:'Choose between a chase and an exposed objective',steps:[['Paradox','enemy','Retreat far from the fight','Following can waste the advantage you just earned.'],['Wraith','ally','Check the wave and objective','A reachable defense may be a better use of your time.'],['Dynamo','ally','Watch the enemy return routes','Leave when the opportunity ends.']],map:[['Paradox','enemy',231,97],['Wraith','ally',151,131],['Dynamo','ally',175,159]]}
  };
  function workedExample(c){
    const steps='<ol class="hb-case-steps">'+c.steps.map(([name,side,action,why])=>'<li>'+portrait(name,side,'hero-minimap')+'<div><strong>'+safe(name)+' · '+safe(action)+'</strong><p>'+safe(why)+'</p></div></li>').join('')+'</ol>';
    const numbers=c.numbers?'<div class="hb-case-numbers">'+c.numbers.map(([label,value])=>'<div><span>'+safe(label)+'</span><strong>'+safe(value)+'</strong></div>').join('')+'</div>':'';
    const gear=c.items?'<div class="hb-case-items">'+c.items.map(id=>{
      const item=items.find(i=>i.id===id);if(!item)throw Error('Unknown handbook item '+id);
      return '<div>'+artwork('item:'+artNorm(item.id),'hb-case-item-art')+'<strong>'+safe(item.name)+'</strong><p>'+safe(item.effect)+'</p></div>';
    }).join('')+'</div><p class="hb-diagram-note">Item examples, not a required build. Check the current tooltip and activation conditions.</p>':'';
    let ability='';
    if(c.ability){const [name,id]=c.ability,h=heroes.find(h=>h.name===name),a=h?.abilities.find(a=>a.id===id);if(!a)throw Error('Unknown handbook ability '+name+'/'+id);
      ability='<div class="hb-case-ability">'+artwork('ability:'+artNorm(name)+':'+artNorm(id),'hb-case-item-art')+'<div><strong>'+safe(name)+' · '+safe(a.name)+'</strong><p>'+safe(a.effect)+'</p></div></div>';
    }
    return '<figure class="hb-worked-example"><figcaption>Worked example · '+safe(c.title)+'</figcaption>'+(c.map?battlefield(c.map)+'<p class="hb-diagram-note">Illustrative hero positions on the game minimap; not a prescribed route or a live match.</p>':'')+steps+numbers+gear+ability+(c.numbers?'<p class="hb-diagram-note">Example values for this lesson, not measured match results.</p>':'')+'</figure>';
  }
  function addExample(body,lesson){
    const c=cases[lesson.id];if(!c)return;
    const fragment=document.createElement('template');fragment.innerHTML=workedExample(c);
    const heading=[...body.querySelectorAll('h2,h3')].find(h=>h.textContent===c.anchor);
    if(!heading)throw Error('Missing handbook example anchor '+c.anchor);
    let end=heading.nextElementSibling;while(end&&!/^H[23]$/.test(end.tagName))end=end.nextElementSibling;
    if(end)end.before(fragment.content);else body.append(fragment.content);
  }
  const root=$id('chapters'),learn=$id('learn'),search=$id('learnSearch');
  // Retain original source-owned HTML as the fallback when this enhancement is absent.
  root.replaceChildren(...lessons.map(lesson=>{
    const c=make('details','chapter hb-lesson');c.id=lesson.id;c.dataset.lessonGroup=lesson.group;
    const summary=make('summary','hb-title');summary.append(make('span','',lesson.title));
    const body=make('div','chapter-body hb-body');body.innerHTML=markdown(lesson.source);
    addExample(body,lesson);
    // Decorate exact table terms; keep labels and source text intact.
    const termGlyphs={
      'Health':'health','HP':'health','Max HP':'health','Healing':'heal',
      'Weapon':'bullet','Weapon damage':'bullet','Bullet damage':'bullet','Spirit':'spirit','Spirit damage':'spirit',
      'Melee damage':'melee','Bullet resistance':'bullet-resist','Spirit resistance':'spirit-resist',
      'Lifesteal':'lifesteal','Stamina':'stamina','Mobility':'movement','Cooldown':'cooldown',
      'Spirit Power':'spirit','Spirit power':'spirit','Spirit scaling':'spirit','Bullet resistance':'bullet-resist','Spirit resistance':'spirit-resist','Regeneration':'heal','Heal':'heal','Movement speed':'movement','Cooldown reduction':'cooldown','Melee':'melee','Duration':'duration','Stun':'stun','Slow':'slow','Silence':'silence',
      'Disarm':'disarm','Cleanse':'cleanse'
    };
    for(const cell of body.querySelectorAll('tbody tr > td:first-child')){
      const key=termGlyphs[cell.textContent.trim()];
      const glyph=key&&window.CompanionNativeUI?.icon('learn-'+key,'native-learn-glyph');
      if(glyph)cell.prepend(glyph);
    }
    const example=[...body.querySelectorAll('p > strong')].find(el=>
      el.textContent==='M1' && el.nextSibling?.textContent?.startsWith(' means Mouse Button 1'));
    const input=example && window.CompanionNativeUI?.icon('m1','native-learn-glyph');
    if(input)example.before(input);
    if(lesson.id==='reference-quiz'){
      const question3=[...body.querySelectorAll('h3')].find(h=>h.textContent==='Question 3');
      const question8=[...body.querySelectorAll('h3')].find(h=>h.textContent==='Question 8');
      const picture=make('figure','hb-quiz-scene');
      picture.innerHTML='<figcaption>Question 3 · Example player positions</figcaption>'+battlefield([
        ['Kelvin','ally',60,160],['Paradox','enemy',38,123],['Abrams','enemy',64,122],['Haze','enemy',38,146],['Infernus','enemy',65,143],
        ['Wraith','ally',248,173],['Dynamo','ally',275,175],['Lash','ally',250,199],['Seven','ally',277,201],['Ivy','ally',264,225],['Vindicta','enemy',253,128],['Bebop','enemy',279,128]
      ])+'<p class="hb-diagram-note">Illustrative positions. Count the heroes on each side before choosing your answer.</p>';
      question3?.nextElementSibling?.after(picture);
      const interaction=make('figure','hb-quiz-scene');
      interaction.innerHTML='<figcaption>Question 8 · Who is protecting whom?</figcaption><div class="hb-hero-line">'+chip('Wraith','Under attack','ally')+chip('Kelvin','Restricts the attacker','ally')+chip('Paradox','Attacks Wraith','enemy')+'</div>';
      question8?.nextElementSibling?.after(interaction);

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
  // Another tab may have marked lessons since: look again first, then change one thing. Not when only this tab has the latest.
  let kept=true;
  const look=()=>{if(!kept)return;try{const text=localStorage.getItem(storageKey);if(text)reading=clean(JSON.parse(text))}catch{}};
  const save=()=>{kept=true;try{localStorage.setItem(storageKey,JSON.stringify(reading))}catch{kept=false}window.CompanionUX?.syncReading?.();return kept};
  const legacy=['fundamentals-1','fundamentals-1','fundamentals-3','fundamentals-8','fundamentals-7','fundamentals-7','fundamentals-6','fundamentals-8','fundamentals-6','fundamentals-1','fundamentals-6','fundamentals-6','fundamentals-6','fundamentals-6','fundamentals-practice','reference-sources','fundamentals-1','reference-sources'];
  const canonical=id=>ids.has(id)?id:legacy[Number(/^section-(\d+)$/.exec(id||'')?.[1])-1]||'';
  const toc=make('nav','zip-toc hb-toc');toc.setAttribute('aria-label','Guide chapters');
  const shell=make('div','zip-learn-shell'),reader=make('div','zip-reader'),pager=make('div','zip-chapter-nav'),progress=make('p','zip-progress'),empty=make('p','notice','No lessons match. Try another search.');
  progress.setAttribute('aria-live','polite');empty.hidden=true;
  const meter=make('progress','lab-reading-meter');meter.max=lessons.length;meter.value=0;meter.setAttribute('aria-label','Lessons marked complete');
  const groupBar=make('div','hb-groups');groupBar.setAttribute('role','group');groupBar.setAttribute('aria-label','Learning level');
  // Phone: contents start closed and the summary names the lesson being read (owner request 2026-12-16).
  const phone=()=>matchMedia('(max-width:760px)').matches;
  const contents=make('details','lab-contents');contents.open=!phone();
  const contentsCurrent=make('span','lab-contents-current','');
  const contentsSummary=make('summary','');contentsSummary.append(make('span','lab-contents-label','Lesson contents'),contentsCurrent,make('span','lab-contents-all','All lessons'));
  contents.append(contentsSummary,toc);
  const readingStatus=make('div','lab-reading-status');readingStatus.append(progress,meter);
  root.before(groupBar,readingStatus,shell);shell.append(contents,reader);reader.append(root,empty,pager);
  let activeGroup='Fundamentals',shown='',groupButtons=[],chapterButtons=[];
  const selectLesson=id=>{if(location.hash==='#learn/'+id)show(id,true);else go('learn/'+id)};
  for(const group of groups){
    const b=btn(group,()=>{search.value='';activeGroup=group;const first=lessons.find(l=>l.group===group);selectLesson(first.id)},'hb-group');
    b.dataset.group=group;groupBar.append(b);groupButtons.push(b)
  }
  for(const [i,l] of lessons.entries()){
    const b=btn('',()=>{if(phone())contents.open=false;selectLesson(l.id)});
    b.append(make('span','',String(lessons.filter(x=>x.group===l.group).indexOf(l)+1).padStart(2,'0')),make('span','',l.title),make('span','zip-read-check',''));
    b.dataset.chapter=l.id;toc.append(b);chapterButtons.push(b)
  }
  function show(id,remember=false){
    const q=search.value.trim(),requested=lessons.find(l=>l.id===canonical(id));
    if(requested&&!q)activeGroup=requested.group;
    const visible=lessons.filter(l=>q?matches(q,$id(l.id).textContent):l.group===activeGroup);
    const lesson=visible.find(l=>l.id===requested?.id)||visible[0];
    shown=lesson?.id||'';
    if(lesson)contentsCurrent.textContent=String(lessons.filter(x=>x.group===lesson.group).indexOf(lesson)+1).padStart(2,'0')+' · '+lesson.title;
    if(q)contents.open=true;
    if(lesson&&remember&&!learn.hidden){look();reading.last=lesson.id;save()}
    chapters.forEach(c=>{c.hidden=c.id!==shown;c.open=c.id===shown});
    groupButtons.forEach(b=>b.setAttribute('aria-pressed',String(!q&&b.dataset.group===activeGroup)));
    chapterButtons.forEach(b=>{b.hidden=!visible.some(l=>l.id===b.dataset.chapter);b.setAttribute('aria-current',b.dataset.chapter===shown?'page':'false');b.querySelector('.zip-read-check').textContent=reading.completed.includes(b.dataset.chapter)?'✓':''});
    progress.textContent=reading.completed.length+' of '+lessons.length+' sections complete'+(q?' · '+visible.length+' matches':'');
    meter.value=reading.completed.length;
    empty.hidden=!!lesson;pager.replaceChildren();
    if(lesson){
      const i=lessons.indexOf(lesson),c=$id(lesson.id),summary=c.querySelector('summary');
      let label=summary.querySelector('.hb-kicker');if(!label){label=make('span','hb-kicker',lesson.group+' / '+String(visible.findIndex(l=>l.id===lesson.id)+1).padStart(2,'0'));summary.prepend(label)}
      const controls=make('div','hb-complete');
      const done=reading.completed.includes(lesson.id);
      const mark=btn(done?'Completed · undo':'Mark complete',()=>{look();reading.completed=done?reading.completed.filter(x=>x!==lesson.id):[...new Set([...reading.completed,lesson.id])];reading.last=lesson.id;save();show(lesson.id,false);pager.querySelector('.hb-complete button')?.focus({preventScroll:true})},done?'':'primary');
      mark.setAttribute('aria-pressed',String(done));controls.append(mark);

      if(lesson.group==='Fundamentals'&&lesson.id!=='fundamentals-practice'){
        controls.append(btn('Practice what you learned',()=>selectLesson('fundamentals-practice')));
      }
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
    ux.exportData=()=>{look();const result=exportData();result.extras.handbook=clean(reading);return result};
    ux.restoreExtras=raw=>{
      const rest=restore(raw);
      if(raw.version===2||!raw.extras.handbook)return rest;
      reading=clean(raw.extras.handbook);
      const saved=save();
      if(!learn.hidden)show(reading.last,true);
      return rest&&saved;
    };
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
