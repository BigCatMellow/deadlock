/* Quick Buy uses the existing hero builds and item details. Purchases are marked manually. */
(() => {
  'use strict';
  const OWNED = 'deadlock-match-build-v2';
  const LEGACY = 'deadlock-match-build-v1';
  const QUEUE = 'deadlock-quick-buy-v1';
  const unique = values => [...new Set(values)];
  const owns = (table, key) => Object.hasOwn(table, key);

  function convertMarks(raw, roster, resolve, key) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    return Object.fromEntries(roster.filter(h => Array.isArray(raw[h.id])).map(h => [
      h.id, unique(raw[h.id].map(ref => typeof ref === 'string' ? resolve(ref)?.[key] : undefined).filter(Boolean))
    ]));
  }

  function activeQueue(stages, custom, bought, lookup) {
    const planned = custom ?? stages.flatMap(stage => stage.items);
    const owned = new Set(bought);
    return unique(planned).filter(name => lookup(name) && !owned.has(name));
  }

  function itemBonuses(selection, snapshot, lookup = () => undefined) {
    const labels = new Map(Object.entries(snapshot.definitions).map(([key, definition]) => [definition[0].toLowerCase(),key]));
    const rows = new Map();
    let uncovered = 0;
    for (const id of unique(selection)) {
      const fromSnapshot = snapshot.items[id];
      const bonuses = new Map(fromSnapshot);
      // When the app has a verified stat for the current item, prefer that value.
      for (const [text, label] of lookup(id)?.stats || []) {
        const key = labels.get(label.toLowerCase());
        if (!key) continue;
        const unit = snapshot.definitions[key][1];
        const number = unit ? text.slice(0,-unit.length) : text;
        if (text.endsWith(unit) && /^[+-]?\d+(\.\d+)?$/.test(number)) bonuses.set(key,Number(number));
      }
      if (!fromSnapshot && !bonuses.size) { uncovered++; continue; }
      for (const [key, value] of bonuses) {
        if (!snapshot.definitions[key] || !Number.isFinite(value)) continue;
        if (!rows.has(key)) rows.set(key, []);
        rows.get(key).push(value);
      }
    }
    return {rows, uncovered};
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = {convertMarks, activeQueue, itemBonuses};
    return;
  }

  function read(key, fallback = '{}') {
    try { return convertMarks(JSON.parse(localStorage.getItem(key) ?? fallback), heroes, findItem, 'name'); }
    catch { return {}; }
  }
  function write(key, table) {
    try { localStorage.setItem(key, JSON.stringify(convertMarks(table, heroes, findItem, 'id'))); }
    catch {}
  }
  const legacy = (() => { try { return localStorage.getItem(LEGACY) || '{}'; } catch { return '{}'; } })();
  let bought = read(OWNED, legacy);
  let plans = read(QUEUE);
  let root = null;
  let mountedKey = '';
  let mountedHero = '';
  let edit = false;
  let planning = false;
  let plannedBonuses = false;
  let query = '';
  const snapshot = window.CompanionQuickBuyData;
  const category = {Orange:'Weapon', Green:'Vitality', Purple:'Spirit'};
  const prices = [0, 800, 1600, 3200, 6400];
  const getPlan = (hero, stages) => plans[hero.id] ?? unique(stages.flatMap(stage => stage.items)).filter(name => I.has(name));

  window.companionMatchData = {
    get: () => JSON.parse(JSON.stringify(bought)),
    backup: () => convertMarks(bought, heroes, findItem, 'id'),
    backupQueue: () => convertMarks(plans, heroes, findItem, 'id'),
    set: (old, queue) => {
      bought = convertMarks(old, heroes, findItem, 'name');
      if (queue !== undefined) plans = convertMarks(queue, heroes, findItem, 'name');
      write(OWNED, bought);
      write(QUEUE, plans);
      if (root?.isConnected) render();
    }
  };

  function node(tag, cls = '', text) {
    const el = document.createElement(tag);
    el.className = cls;
    el.dataset.fx = 'match-build';
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function button(text, action, cls = '', label = '') {
    const el = node('button', cls, text);
    el.type = 'button';
    if (label) el.setAttribute('aria-label', label);
    el.addEventListener('click', action);
    return el;
  }
  function command(text, action, cls = '', label = '', primary = false) {
    const el = button(text,action,cls ? 'qb-command '+cls : 'qb-command',label);
    if (primary) el.dataset.qbPrimary = '';
    window.CompanionNativeUI?.button(el,'action');
    return el;
  }
  function focusControl(el, key) {
    el.dataset.qbFocus = key;
    return el;
  }
  function focusAfter(key) {
    if (!key) return;
    const options = [...root.querySelectorAll('[data-qb-focus]')];
    const available = el => !el.disabled && el.getClientRects().length > 0;
    (options.find(el => el.dataset.qbFocus === key && available(el)) ||
      options.find(el => el.dataset.qbFocus === 'add' && available(el)))?.focus({preventScroll:true});
  }

  function mark(name, hero, stages, image, focus) {
    const owned = new Set(bought[hero.id] || []);
    const nowOwned = !owned.delete(name);
    if (nowOwned) owned.add(name);
    bought[hero.id] = [...owned];
    write(OWNED, bought);
    const plan = getPlan(hero, stages);
    const done = plan.filter(item => owned.has(item)).length;
    document.dispatchEvent(new CustomEvent('companion:owned', {
      detail: {hero:hero.id, heroName:hero.name, style:'Quick Buy', name, owned:nowOwned, done, total:plan.length, img:image}
    }));
    window.CompanionItemTips?.hide();
    render(focus);
  }

  function itemRow(item, hero, stages, mode, note = '') {
    const owned = (bought[hero.id] || []).includes(item.name);
    const row = node('div', 'qb-item mb-item' + (owned ? ' is-owned' : ''));
    row.dataset.itemId = item.id;
    row.dataset.color = item.color;
    row.dataset.tipOwner = '';
    const open = button('', () => {}, 'qb-item-main mb-open', item.name + '. Show details');
    open.dataset.item = item.name;
    open.dataset.tipHover = 'off';
    const art = node('span', 'qb-item-art');
    art.setAttribute('aria-hidden','true');
    art.innerHTML = itemArt(item);
    const text = node('span','qb-item-label');
    const price = item.tier === 5 ? 'Brawl legendary' : (prices[item.tier]?.toLocaleString() || '') + ' souls';
    text.append(node('strong','',item.name),node('small','',category[item.color] + ' · ' + price));
    if (note) text.append(node('small','mb-effect',note));
    open.append(art,text);

    const toggle = focusControl(command(owned ? 'Undo' : 'Bought', () => {
      mark(item.name,hero,stages,art.querySelector('img')?.currentSrc || '',owned ? 'add' : 'next');
    },'qb-bought mb-toggle', (owned ? 'Undo purchase of ' : 'Mark bought: ') + item.name, mode==='next'&&!owned), mode==='next'?'next':'buy-'+item.id);
    toggle.dataset.matchName = item.name;
    toggle.dataset.tipOwn = '';
    toggle.setAttribute('aria-pressed', String(owned));
    row.append(open,toggle);
    return row;
  }

  function panel(cls, label, openPanels) {
    const details = node('details', cls);
    details.dataset.qbPanel = cls;
    details.open = openPanels.has(cls);
    details.append(node('summary','',label));
    return details;
  }

  function paintResults(container, hero, stages, plan, owned) {
    container.replaceChildren();
    if (query.trim().length < 2) return;
    const text = query.trim().toLowerCase();
    const hits = items.filter(item => item.name.toLowerCase().includes(text))
      .sort((a,b) => Number(!a.name.toLowerCase().startsWith(text)) - Number(!b.name.toLowerCase().startsWith(text)) ||
        a.name.localeCompare(b.name)).slice(0,6);
    if (!hits.length) { container.append(node('p','qb-note','No items match.')); return; }
    for (const item of hits) {
      const row = itemRow(item,hero,stages,'search');
      if (!owned.has(item.name) && !plan.includes(item.name)) {
        const add = command('Queue', () => {
          plans[hero.id] = [item.name,...plan];
          write(QUEUE,plans);
          query = '';
          container.closest('details').open = false;
          render('next');
        },'qb-queue', 'Queue ' + item.name);
        row.insertBefore(add,row.lastChild);
      }
      container.append(row);
    }
    artRefresh();
  }

  function renderBonus(ids, total, openPanels, draft = false) {
    const section = node('section','qb-card qb-bonuses');
    const title = node('h3','qb-title',draft?'Draft bonuses':'Item bonuses');
    if (draft) section.append(title);
    else {
      const control = focusControl(command(plannedBonuses ? 'Show bought' : 'Include queue', () => {
        plannedBonuses = !plannedBonuses;
        render('bonus-mode');
      },'',plannedBonuses ? 'Show bought bonuses' : 'Include queued bonuses'),'bonus-mode');
      control.setAttribute('aria-pressed',String(plannedBonuses));
      const head = node('div','qb-head');
      head.append(title,control);
      section.append(head,node('p','qb-note',plannedBonuses ? 'Bought + queued items' : total + ' bought'));
    }
    const stats = itemBonuses(ids,snapshot,findItem);
    const list = node('dl','qb-stats');
    const special = node('dl','qb-stats');
    for (const [key,[text,unit,icon,additive]] of Object.entries(snapshot.definitions)) {
      const values = stats.rows.get(key);
      if (!values?.length) continue;
      const group = additive ? list : special;
      const name = node('dt');
      const iconKey = 'qb-icon:'+icon;
      const vector = node('img','qb-stat-icon');
      vector.alt = '';
      const embedded = artEmbedded[iconKey];
      vector.src = embeddedSvg(embedded) ? embedded : '../docs/wiki/art/game/companion-ui/property-icons/'+icon+'.svg';
      name.append(vector,document.createTextNode(text));
      const format = n => (n > 0 ? '+' : '') + Number(n.toFixed(2)).toLocaleString() + unit;
      const value = additive ? format(values.reduce((a,b) => a+b,0)) : values.map(format).join(' · ');
      group.append(name,node('dd','',value));
    }
    if (list.children.length) section.append(list);
    if (special.children.length) {
      const details = panel('qb-separate','Bonuses shown per item',openPanels);
      details.append(special);
      section.append(details);
    }
    if (!list.children.length && !special.children.length) {
      section.append(node('p','qb-note',ids.length ? 'No supported passive bonuses for these items.' :
        draft ? 'Add an item to see its bonuses.' : 'Mark a purchase to see its bonuses.'));
    }
    if (stats.uncovered) section.append(node('p','qb-note',stats.uncovered + (stats.uncovered===1 ? ' item has' : ' items have') + ' no bonus data in this snapshot.'));
    const note = node('p','qb-note','Item bonuses only. Excludes procs, imbues, and investment bonuses. ');
    const source = node('a','','Stat data');
    source.href = snapshot.source;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    note.append(source);
    section.append(note);
    return section;
  }

  function render(focus) {
    if (!root?.isConnected || !currentHero || profileTab !== 'builds') return;
    const hero = currentHero;
    const stages = buildStyle === 'hybrid' ? hero.stages : altBuild(hero,buildStyle);
    const plan = getPlan(hero,stages);
    const marked = bought[hero.id] || [];
    const owned = new Set(marked);
    const pending = activeQueue(stages,plan,marked,name => I.get(name));
    const openPanels = new Set([...root.querySelectorAll('details[open][data-qb-panel]')].map(el => el.dataset.qbPanel));
    const approach = root.querySelector('#profileStyle')?.closest('label') || document.getElementById('profileStyle')?.closest('label');

    const modes = node('div','ux-segments qb-modes');
    modes.setAttribute('role','group');
    modes.setAttribute('aria-label','Build workspace');
    for (const [label,value,key] of [['Quick Buy',false,'quick-buy-mode'],['Build Planner',true,'planner-mode']]) {
      const control = focusControl(button(label,()=>{
        if (planning===value) return;
        planning=value;
        render(key);
      }),key);
      control.setAttribute('aria-pressed',String(planning===value));
      modes.append(control);
    }
    if (planning && window.CompanionBuildPlanner) {
      const hidden = node('div');
      hidden.hidden = true;
      if (approach) hidden.append(approach);
      const planner = window.CompanionBuildPlanner.render({hero,plan,command,
        apply(order) {
          plans[hero.id]=order.filter(name=>I.has(name));write(QUEUE,plans);
          planning=false;edit=false;render('quick-buy-mode');
        },
        bonus(order) {
          const active = new Set();
          for (const name of order) {
            const item = I.get(name);
            if (!item) continue;
            for (const component of item.components || []) active.delete(component);
            active.add(item.id);
          }
          return renderBonus([...active],0,new Set(),true);
        }
      });
      root.replaceChildren(modes,hidden,planner);
      root.setAttribute('aria-label','Build Planner');
      artRefresh();
      focusAfter(focus);
      return;
    }

    const layout = node('div','qb-layout');
    const queue = node('section','qb-card qb-shop');
    const head = node('div','qb-head');
    const toggleEdit = focusControl(command(edit ? 'Done' : 'Edit queue', () => {
      edit = !edit;
      render('edit');
    },'',edit ? 'Done editing queue' : ''),'edit');
    toggleEdit.setAttribute('aria-pressed',String(edit));
    head.append(node('h3','qb-title','Quick Buy'),toggleEdit);
    queue.append(head);
    if (edit) {
      const controls = node('div','qb-edit-controls');
      if (approach) controls.append(approach);
      if (owns(plans,hero.id)) controls.append(command('Restore suggested queue',() => {
        delete plans[hero.id];write(QUEUE,plans);render('edit');
      }));
      queue.append(controls);
    } else if (approach) {
      const hidden = node('div');
      hidden.hidden = true;
      hidden.append(approach);
      queue.append(hidden);
    }

    const add = panel('qb-add','Add an item',openPanels);
    focusControl(add.firstChild,'add');
    const search = node('input','qb-search');
    search.type = 'search';
    search.placeholder = 'Search by item name';
    search.setAttribute('aria-label','Search Quick Buy items');
    search.value = query;
    const results = node('div','qb-results');
    search.addEventListener('input',() => {query=search.value;paintResults(results,hero,stages,plan,owned)});
    add.addEventListener('toggle',() => {
      if (add.open && add.isConnected && document.activeElement === add.firstChild) search.focus();
    });
    add.append(search,results);
    queue.append(add);
    const visible = edit ? pending : pending.slice(0,3);
    const createRow = (name,index) => {
      const row = itemRow(I.get(name),hero,stages,index===0?'next':'queue');
      if (index===0 && !edit) row.classList.add('is-next');
      if (edit) {
        const editActions = node('div','qb-edit-actions');
        const move = (offset,label) => {
          const neighbor = pending[index+offset];
          const control = focusControl(command(label,() => {
            const order = [...plan];
            const a = order.indexOf(name), b = order.indexOf(neighbor);
            [order[a],order[b]] = [order[b],order[a]];
            plans[hero.id] = order;write(QUEUE,plans);
            render('move-'+offset+name);
          },'',(offset<0?'Move earlier: ':'Move later: ')+name),'move-'+offset+name);
          control.disabled = !neighbor;
          return control;
        };
        editActions.append(move(-1,'Up'),move(1,'Down'),command('Remove',() => {
          plans[hero.id] = plan.filter(item => item!==name);write(QUEUE,plans);render('edit');
        },'','Remove from queue: '+name));
        row.append(editActions);
      }
      return row;
    };
    if (visible.length) {
      queue.append(node('p','qb-note',pending.length + ' queued'));
      visible.forEach((name,index) => queue.append(createRow(name,index)));
    } else queue.append(node('p','qb-note','Queue empty. Add an item to plan your next buy.'));
    if (!edit && pending.length>3) {
      const rest = panel('qb-more','Show '+(pending.length-3)+' more in queue',openPanels);
      pending.slice(3).forEach((name,index) => rest.append(createRow(name,index+3)));
      queue.append(rest);
    }

    const bonusIds = unique((plannedBonuses ? [...marked,...pending] : marked).map(name => I.get(name)?.id).filter(Boolean));
    const bonus = renderBonus(bonusIds,marked.length,openPanels);
    layout.append(queue,bonus);
    const inventory = panel('qb-owned','Bought items · '+marked.length,openPanels);
    if (marked.length) marked.forEach(name => {if (I.has(name)) inventory.append(itemRow(I.get(name),hero,stages,'owned'))});
    else inventory.append(node('p','qb-note','No purchases marked yet.'));
    const threats = window.CompanionThreats?.section?.({
      owned,card:(name,note) => itemRow(I.get(name),hero,stages,'counter',note),
      rerender:() => render()
    });
    if(threats)threats.node.prepend(node('h3','qb-title qb-counter-title','Enemy counters'));
    const reset = focusControl(command('Reset match',async () => {
      const ok = window.dcConfirm ? await window.dcConfirm({title:'Reset match?',body:'Clear bought items and the enemy team? Your Quick Buy queue will be kept.',ok:'Reset match',danger:true}) : confirm('Clear bought items and the enemy team?');
      if (!ok || !root?.isConnected || currentHero.id !== hero.id) return;
      delete bought[hero.id];
      write(OWNED,bought);
      window.CompanionThreats?.clear();
      render('add');
    }),'reset');
    reset.dataset.matchReset = '';
    reset.disabled = !marked.length && !window.CompanionThreats?.team?.length;
    const actions = node('div','qb-footer');
    actions.append(reset);
    root.setAttribute('aria-label','Match Quick Buy');
    root.replaceChildren(modes,layout,inventory,...(threats?[threats.node]:[]),actions);
    if (add.open) paintResults(results,hero,stages,plan,owned);
    artRefresh();
    focusAfter(focus);
  }

  function mount() {
    const select = document.getElementById('profileStyle');
    const host = select?.closest('.panel');
    if (!host || !currentHero || profileTab !== 'builds' || document.getElementById('profile').hidden || !snapshot) return;
    const key = currentHero.id+'|'+buildStyle;
    if (root?.isConnected && host.contains(root) && mountedKey===key) return;
    if (mountedHero!==currentHero.id) { edit=false;planning=false;plannedBonuses=false;query=''; }
    mountedHero=currentHero.id;
    mountedKey=key;
    for (const el of host.children) {
      if (el.matches('.notice,.bar,.bar-label,h3') || (el.tagName==='DIV' && el.querySelector(':scope > .itembtn'))) el.dataset.matchOriginal='';
    }
    for (const heading of host.querySelectorAll(':scope > h3')) {
      if (heading.nextElementSibling?.tagName==='DIV') heading.nextElementSibling.dataset.matchOriginal='';
    }
    root=node('div','mb-root qb-root');
    root.setAttribute('aria-label','Match Quick Buy');
    select.closest('label').after(root);
    render();
  }
  const target=document.getElementById('profileContent');
  if (target) {
    new MutationObserver(mount).observe(target,{childList:true,subtree:true});
    window.addEventListener('hashchange',mount);
    mount();
  }
})();
