/* Builds sandbox. Only sending the draft to Quick Buy changes the saved queue. */
(() => {
  'use strict';
  const goals = [
    ['all','All items',null],
    ['damage','Damage',/weapon damage|fire rate|bullet damage|headshot|precision|melee|spirit damage|shred/],
    ['abilities','Abilities',/spirit|cooldown|charges|duration|ability|range/],
    ['healing','Healing',/healing|regeneration|lifesteal|sustain|recovery/],
    ['survival','Survival',/health|barrier|defense|armor|resistan|mobility|stamina|cleanse|survival/],
    ['counters','Counters',null]
  ];
  const drafts = new Map();
  const categories = {Orange:'Weapon',Green:'Vitality',Purple:'Spirit'};
  const catalog = () => items.filter(item => item.tier >= 1 && item.tier <= 4 && !item.limited);
  const relationTypes = [
    ['from','Builds from'],['into','Upgrades into'],['works','Suggested pairings']
  ];
  function node(tag, cls, text) {
    const element = document.createElement(tag);
    if (cls) element.className = cls;
    if (text) element.textContent = text;
    return element;
  }

  function render({hero, plan, command, apply, bonus}) {
    const art = window.CompanionUX;
    const threats = window.CompanionThreats;
    const saved = drafts.get(hero.id) ?? {
      order:[...plan], goal:'all', category:'', search:'', selected:'', limit:18
    };
    drafts.set(hero.id,saved);
    const box = node('section','bp-root');
    const heading = node('h3','qb-title','Build Planner');
    const counter = node('section','bp-counters');
    const layout = node('div','bp-layout');
    const browser = node('section','bp-catalog');
    const aside = node('div','bp-side');
    const group = node('div','ux-segments bp-goals');
    group.setAttribute('role','group');
    group.setAttribute('aria-label','Build goal');
    const search = node('input','bp-search');
    search.type = 'search';
    search.placeholder = 'Search items';
    search.setAttribute('aria-label','Search build items');
    search.value = saved.search;
    const filter = node('select','bp-category');
    filter.setAttribute('aria-label','Item category');
    filter.add(new Option('All categories',''));
    for (const [key,label] of Object.entries(categories)) filter.add(new Option(label,key));
    filter.value = saved.category;
    const toolbar = node('div','bp-toolbar');
    toolbar.append(search,filter);
    const results = node('div','bp-results');
    const order = node('section','bp-order');
    const inspector = node('section','bp-inspector');
    const totals = node('div','bp-totals');
    const status = node('p','bp-status');
    status.setAttribute('role','status');
    browser.append(node('h3','qb-title','Browse items'),group,toolbar,results);
    aside.append(totals,inspector);
    layout.append(browser,aside);
    box.append(heading,order,counter,layout,status);

    const relations = name => window.CompanionItemConnections?.relations(name);
    const stageItems = new Set(hero.stages.flatMap(stage => stage.items));
    const isMatch = item => {
      const goal = goals.find(([id])=>id===saved.goal);
      const tags = item.tags || '';
      return (!saved.category || saved.category===item.color) &&
        (saved.goal==='counters' ? answers.has(item.name) : !goal?.[2] || goal[2].test(tags)) &&
        (!saved.search.trim() || matches(saved.search, item.name + ' ' + tags));
    };
    let answers;
    const describe = item => {
      const reason = answers.get(item.name);
      if (reason) return 'Counters ' + reason.name.toLowerCase();
      if (stageItems.has(item.name)) return 'Suggested for '+hero.name;
      const connection = relations(item.name);
      const prior = saved.order.find(name=>connection?.from.includes(name));
      if (prior) return 'Upgrades '+prior;
      const pair = saved.order.find(name=>connection?.works.includes(name));
      return pair ? 'Pairs with '+pair : '';
    };
    function changeOrder(next, message) {
      saved.order = next;
      draw();
      status.textContent = message;
    }
    function select(name, focus = true) {
      saved.selected = name;
      drawInspector();
      for (const button of results.querySelectorAll('[data-bp-item]')) {
        button.setAttribute('aria-pressed',String(button.dataset.bpItem===name));
      }
      if (focus) inspector.querySelector('h3')?.focus();
    }
    function browse(label, name) {
      const control = node('button','bp-link',label);
      control.type = 'button';
      control.addEventListener('click',()=>select(name));
      return control;
    }
    function drawCounters(rows) {
      const title = node('h3','qb-title','Enemy counters');
      counter.replaceChildren(title,threats.enemyPicker(draw));
      if (!rows.length) {
        counter.append(node('p','qb-note',threats.team.length
          ? 'The selected heroes have no threats covered by the current counter guide.'
          : 'Pick the opposing heroes to see what your build needs to answer.'));
        return;
      }
      const list = node('div','bp-threats');
      for (const row of rows) {
        const threat = node('article','bp-threat');
        threat.style.setProperty('--threat',row.color);
        const name = node('h4','bp-threat-name');
        name.append(threats.icon(row.id),document.createTextNode(row.name));
        const chosen = row.items.find(item=>saved.order.includes(item));
        threat.append(name,node('p','qb-note',row.from.map(id=>H.get(id).name).join(', ')),
          node('p','',row.why),node('p','qb-note',chosen ? chosen+' in draft' : 'Needs an answer'));
        const options = node('div','bp-links');
        row.items.forEach(item=>options.append(browse(item,item)));
        threat.append(options);
        list.append(threat);
      }
      counter.append(list);
    }
    function itemGrid(entries, suggested = false) {
      const grid = node('div','ux-shop-items bp-grid');
      for (const {item,reason} of entries) {
        const cell = node('div','bp-cell');
        const tile = art.shopTile(item);
        tile.removeAttribute('data-item-tip');
        tile.dataset.bpItem = item.name;
        tile.setAttribute('aria-pressed',String(saved.selected===item.name));
        tile.addEventListener('click',()=>select(item.name));
        if (suggested) {
          const badge = node('span','ux-team-suggest','Suggested');
          badge.setAttribute('aria-hidden','true');
          tile.querySelector('.ux-shop-mat').append(badge);
        }
        cell.append(tile);
        const note = [saved.order.includes(item.name)?'In draft':'',reason].filter(Boolean).join(' · ');
        if (note) cell.append(node('small','bp-reason',note));
        grid.append(cell);
      }
      return grid;
    }
    function drawCatalog() {
      results.replaceChildren();
      for (const button of group.querySelectorAll('button')) {
        button.setAttribute('aria-pressed',String(button.dataset.goal===saved.goal));
      }
      const available = catalog().filter(isMatch)
        .map(item=>({item,reason:describe(item)}))
        .sort((a,b)=>Number(answers.has(b.item.name))-Number(answers.has(a.item.name)) ||
          a.item.tier-b.item.tier || a.item.name.localeCompare(b.item.name));
      if (!available.length) {
        results.append(node('p','qb-note',saved.goal==='counters'&&!threats.team.length
          ? 'Pick the enemy team to filter for counters.' : 'No items match these filters.'));
        return;
      }
      const suggested = available.filter(({item,reason})=>reason&&!saved.order.includes(item.name)).slice(0,6);
      const featured = new Set(suggested.map(({item})=>item.id));
      const rest = available.filter(({item})=>!featured.has(item.id));
      if (suggested.length) {
        const section = node('section','bp-suggested');
        section.append(node('h4','qb-title bp-suggested-title','Suggested items'),itemGrid(suggested,true));
        results.append(section);
      }
      if (rest.length) {
        if (suggested.length) results.append(node('h4','qb-title bp-catalog-title','More items'));
        results.append(itemGrid(rest.slice(0,saved.limit)));
      }
      if (rest.length>saved.limit) {
        results.append(command('Show more items',()=>{saved.limit+=18;drawCatalog()}));
      }
      artRefresh();
    }
    function orderTool(text, label, action) {
      const tool = node('button','bp-order-tool',text);
      tool.type = 'button';
      tool.title = label;
      tool.setAttribute('aria-label',label);
      const key = text==='←' ? 'nav-arrow-west' : text==='→' ? 'nav-arrow-east' : null;
      const icon = key && window.CompanionNativeUI?.icon(key,'bp-order-icon');
      if (icon) {
        const fallback = node('span','bp-order-fallback',text);
        fallback.setAttribute('aria-hidden','true');
        tool.replaceChildren(icon,fallback);
      }
      tool.addEventListener('click',action);
      return tool;
    }
    function drawOrder() {
      const actions = node('div','bp-actions');
      const use = command('Use in Quick Buy',()=>{
        drafts.delete(hero.id);
        apply(saved.order);
      },'','',true);
      const clear = command('Clear draft',()=>changeOrder([],'Draft cleared.'));
      clear.disabled = !saved.order.length;
      actions.append(use,clear);
      const heading = node('div','bp-order-head');
      heading.append(node('h3','qb-title','Planned items'),actions);
      order.replaceChildren(heading);
      const list = node('ol','bp-order-list');
      for (const [index,name] of saved.order.entries()) {
        const item = I.get(name);
        const row = node('li','bp-order-item');
        const open = browse(name,name);
        open.innerHTML = itemArt(item);
        open.append(node('span','',name));
        const controls = node('div','bp-order-actions');
        for (const [offset,label] of [[-1,'Earlier'],[1,'Later']]) {
          const move = orderTool(offset<0?'←':'→',label+': '+name,()=>{
            const next = [...saved.order];
            [next[index],next[index+offset]] = [next[index+offset],next[index]];
            changeOrder(next,name+' moved '+label.toLowerCase()+'.');
            order.querySelector(`[data-bp-order="${index+offset}"] [data-bp-move="${offset}"]:not(:disabled)`)?.focus();
          });
          move.dataset.bpMove = offset;
          move.disabled = !saved.order[index+offset];
          controls.append(move);
        }
        controls.append(orderTool('×','Remove '+name+' from draft',()=>{
          changeOrder(saved.order.filter(item=>item!==name),name+' removed.');
          order.querySelector('[data-bp-order="'+index+'"] .bp-link, .bp-actions button:not(:disabled)')?.focus();
        }));
        const number = node('span','bp-order-number',String(index+1));
        number.setAttribute('aria-hidden','true');
        row.dataset.bpOrder = index;
        row.append(number,open,controls);
        list.append(row);
      }
      order.append(saved.order.length ? list : node('p','qb-note','Browse items to start a draft.'));
    }
    function drawInspector() {
      inspector.replaceChildren();
      const item = I.get(saved.selected);
      const title = node('h3','qb-title',item?.name || 'Item connections');
      title.tabIndex = -1;
      inspector.append(title);
      if (!item) {
        inspector.append(node('p','qb-note','Choose an item to see its upgrade path and suggested pairings.'));
        return;
      }
      const add = command('Add to draft',()=>{
        changeOrder([...saved.order,item.name],item.name+' added.');
        inspector.querySelector('h3').focus();
      },'bp-add','Add '+item.name+' to draft');
      add.disabled = saved.order.includes(item.name);
      if (add.disabled) {
        add.textContent = 'In draft';
        add.setAttribute('aria-label',item.name+' is in draft');
      }
      const back = command('Back to items',()=>{
        const tile = [...results.querySelectorAll('[data-bp-item]')].find(el=>el.dataset.bpItem===item.name);
        (tile || search).focus();
      },'bp-return');
      inspector.append(node('p','qb-note',categories[item.color]+' · Tier '+item.tier),node('p','',item.effect),add,back);
      const links = relations(item.name);
      for (const [key,label] of relationTypes) {
        if (!links?.[key]?.length) continue;
        const section = node('div','bp-links');
        section.append(node('h4','',label));
        for (const name of links[key]) section.append(browse(name,name));
        inspector.append(section);
      }
      artRefresh();
    }
    function draw() {
      const rows = threats.analyseTeam();
      answers = new Map();
      for (const row of rows) for (const item of row.items) {
        if (!answers.has(item)) answers.set(item,row);
      }
      drawCounters(rows);
      drawCatalog();
      drawOrder();
      drawInspector();
      totals.replaceChildren(bonus(saved.order));
      artRefresh();
    }
    for (const [id,label] of goals) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.dataset.goal = id;
      button.addEventListener('click',()=>{saved.goal=id;saved.limit=18;drawCatalog()});
      group.append(button);
    }
    search.addEventListener('input',()=>{saved.search=search.value;saved.limit=18;drawCatalog()});
    filter.addEventListener('change',()=>{saved.category=filter.value;saved.limit=18;drawCatalog()});
    draw();
    return box;
  }
  window.CompanionBuildPlanner = {render};
})();
