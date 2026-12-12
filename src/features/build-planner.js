/* Builds sandbox. Drafts and saved builds persist per hero; only "Use in Quick Buy" changes the queue. */
(() => {
  'use strict';
  const STORE = 'deadlock-build-planner-v1';
  const PRICES = [0, 800, 1600, 3200, 6400];
  const COLORS = ['Orange','Green','Purple'];
  const price = item => PRICES[item?.tier] ?? 0;
  const unique = values => [...new Set(values)];

  // Walk the draft in buy order. An upgrade bought while its component is held absorbs that
  // component: the component's price is credited and it no longer takes a slot.
  function ledger(order, resolve) {
    const held = new Set(), rows = [], into = new Map();
    let total = 0;
    for (const name of unique(order)) {
      const item = resolve(name);
      if (!item) continue;
      const parts = (item.components || []).map(id => resolve(id)?.name).filter(Boolean);
      const uses = parts.filter(part => held.has(part));
      const covered = [...held].find(other =>
        (resolve(other)?.components || []).some(id => resolve(id)?.name === name)) || '';
      const cost = price(item);
      const paid = Math.max(0, cost - uses.reduce((sum, part) => sum + price(resolve(part)), 0));
      for (const part of uses) { held.delete(part); into.set(part, name); }
      held.add(name);
      total += paid;
      rows.push({name, item, cost, paid, uses, covered, total});
    }
    for (const row of rows) row.into = into.get(row.name) || '';
    return {rows, total, held: rows.filter(row => held.has(row.name)).map(row => row.name)};
  }

  // Share of soul value per category (Weapon, Vitality, Spirit) for the items still held.
  function mix(held, resolve) {
    const souls = [0, 0, 0];
    for (const name of held) {
      const item = resolve(name);
      const index = COLORS.indexOf(item?.color);
      if (index >= 0) souls[index] += price(item);
    }
    const sum = souls.reduce((a, b) => a + b, 0);
    return {souls, share: souls.map(value => sum ? Math.round(value * 100 / sum) : 0)};
  }

  // Components first (deepest first), then the item, skipping anything already planned.
  function withComponents(name, order, resolve, seen = new Set()) {
    const item = resolve(name);
    if (!item || seen.has(item.name)) return [];
    seen.add(item.name);
    const parts = (item.components || []).flatMap(id => {
      const part = resolve(id);
      return part ? withComponents(part.name, order, resolve, seen) : [];
    });
    return [...parts, ...(order.includes(item.name) ? [] : [item.name])];
  }

  function encode(heroId, order, resolve) {
    return 'dlb1:' + heroId + ':' + unique(order).map(name => resolve(name)?.id).filter(Boolean).join(',');
  }
  // Accepts a dlb1 code, or a plain list of item names or IDs separated by commas or lines.
  function decode(text, resolve) {
    const raw = String(text || '').trim();
    const code = raw.match(/^dlb1:([a-z0-9-]*):(.*)$/is);
    const parts = (code ? code[2] : raw).split(/[,;\n]+/).map(part => part.trim()).filter(Boolean);
    const found = [], unknown = [];
    for (const part of parts) {
      const item = resolve(part);
      if (item) found.push(item.name); else unknown.push(part);
    }
    return {hero: code ? code[1] : '', items: unique(found), unknown};
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = {ledger, mix, withComponents, encode, decode, PRICES};
    return;
  }

  const goals = [
    ['all','All items',null],
    ['damage','Damage',/weapon damage|fire rate|bullet damage|headshot|precision|melee|spirit damage|shred/],
    ['abilities','Abilities',/spirit|cooldown|charges|duration|ability|range/],
    ['healing','Healing',/healing|regeneration|lifesteal|sustain|recovery/],
    ['survival','Survival',/health|barrier|defense|armor|resistan|mobility|stamina|cleanse|survival/],
    ['counters','Counters',null]
  ];
  const styles = [['weapon','Weapon alternative'],['spirit','Spirit alternative'],['vitality','Defensive alternative']];
  const drafts = new Map();
  const categories = {Orange:'Weapon',Green:'Vitality',Purple:'Spirit'};
  const catalog = () => items.filter(item => item.tier >= 1 && item.tier <= 4 && !item.limited);
  const relationTypes = [
    ['from','Builds from'],['into','Upgrades into'],['works','Suggested pairings']
  ];
  const resolve = ref => (typeof findItem === 'function' ? findItem(ref) : undefined) || I.get(ref);
  const souls = n => n.toLocaleString() + ' souls';

  function readStore() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE) || '{}');
      return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    } catch { return {}; }
  }
  let store = readStore();
  const toIds = names => unique(names).map(name => resolve(name)?.id).filter(Boolean);
  const toNames = ids => Array.isArray(ids) ? unique(ids.map(id => resolve(id)?.name).filter(Boolean)) : null;
  function entry(heroId) {
    const value = store[heroId];
    return value && typeof value === 'object' ? value : {};
  }
  function persist(heroId, patch) {
    const next = {...entry(heroId), ...patch};
    for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key];
    if (Object.keys(next).length) store[heroId] = next; else delete store[heroId];
    try { localStorage.setItem(STORE, JSON.stringify(store)); } catch {}
  }
  const savedBuilds = heroId => (Array.isArray(entry(heroId).builds) ? entry(heroId).builds : [])
    .filter(build => build && typeof build.name === 'string')
    .map(build => ({name: build.name, items: toNames(build.items) || []}));

  function node(tag, cls, text) {
    const element = document.createElement(tag);
    if (cls) element.className = cls;
    if (text) element.textContent = text;
    return element;
  }

  function render({hero, plan, command, apply, bonus}) {
    const art = window.CompanionUX;
    const threats = window.CompanionThreats;
    if (!drafts.has(hero.id)) {
      store = readStore();
      drafts.set(hero.id, {
        order: toNames(entry(hero.id).draft) ?? [...plan], history: [],
        goal:'all', category:'', tier:'', search:'', selected:'', limit:18
      });
    }
    const saved = drafts.get(hero.id);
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
    const tierFilter = node('select','bp-tier');
    tierFilter.setAttribute('aria-label','Item tier');
    tierFilter.add(new Option('All tiers',''));
    for (const tier of [1,2,3,4]) tierFilter.add(new Option('Tier '+tier+' · '+PRICES[tier].toLocaleString(),String(tier)));
    tierFilter.value = saved.tier;
    const toolbar = node('div','bp-toolbar');
    toolbar.append(search,filter,tierFilter);
    const results = node('div','bp-results');
    const order = node('section','bp-order');
    const inspector = node('section','bp-inspector');
    const totals = node('div','bp-totals');
    const library = node('section','bp-library');
    const status = node('p','bp-status');
    const hintId = 'bp-drag-hint-'+hero.id;
    status.setAttribute('role','status');
    browser.append(node('h3','qb-title','Browse items'),group,toolbar,results);
    aside.append(totals,inspector,library);
    layout.append(browser,aside);
    box.append(heading,order,counter,layout,status);

    const relations = name => window.CompanionItemConnections?.relations(name);
    const stageItems = new Set(hero.stages.flatMap(stage => stage.items));
    const isMatch = item => {
      const goal = goals.find(([id])=>id===saved.goal);
      const tags = item.tags || '';
      return (!saved.category || saved.category===item.color) &&
        (!saved.tier || String(item.tier)===saved.tier) &&
        (saved.goal==='counters' ? answers.has(item.name) : !goal?.[2] || goal[2].test(tags)) &&
        (!saved.search.trim() || matches(saved.search, item.name + ' ' + tags));
    };
    let answers;
    let book;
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
      if (next.join('\n') !== saved.order.join('\n')) {
        saved.history.push(saved.order);
        if (saved.history.length > 30) saved.history.shift();
      }
      saved.order = unique(next);
      persist(hero.id,{draft:toIds(saved.order)});
      draw();
      status.textContent = message;
    }
    const toggleItem = name => saved.order.includes(name)
      ? changeOrder(saved.order.filter(item=>item!==name),name+' removed.')
      : changeOrder([...saved.order,name],name+' added.');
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
        threat.dataset.covered = String(Boolean(chosen));
        threat.append(name,node('p','qb-note',row.from.map(id=>H.get(id).name).join(', ')),
          node('p','',row.why),node('p','qb-note bp-threat-state',chosen ? chosen+' in draft' : 'Needs an answer'));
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
        const planned = saved.order.includes(item.name);
        const quick = node('button','bp-quick',planned ? '✓ In draft' : '+ Add');
        quick.type = 'button';
        quick.setAttribute('aria-pressed',String(planned));
        quick.setAttribute('aria-label',(planned ? 'Remove '+item.name+' from' : 'Quick add '+item.name+' to')+' draft');
        quick.addEventListener('click',()=>{
          toggleItem(item.name);
          [...results.querySelectorAll('.bp-quick')].find(el=>el.dataset.bpQuick===item.name)?.focus();
        });
        quick.dataset.bpQuick = item.name;
        cell.append(tile,quick);
        if (reason) cell.append(node('small','bp-reason',reason));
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
    function removeTool(name, index) {
      const tool = node('button','bp-order-tool bp-remove','×');
      tool.type = 'button';
      tool.title = 'Remove '+name;
      tool.setAttribute('aria-label','Remove '+name+' from draft');
      tool.addEventListener('click',()=>{
        changeOrder(saved.order.filter(item=>item!==name),name+' removed. Undo is available.');
        order.querySelector('[data-bp-order="'+index+'"] .bp-link, .bp-actions button:not(:disabled)')?.focus();
      });
      return tool;
    }
    // Drag to reorder. Mouse: drag the whole card. Touch and pen: drag the grip, so the page
    // still scrolls under a finger. Keyboard: Space on the grip picks up, arrows move,
    // Space or Enter drops, Escape cancels.
    const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    function sortable(list) {
      const cards = () => [...list.children];
      const names = () => cards().map(li=>li.dataset.bpName);
      const scroller = (() => {
        for (let el = list.parentElement; el && el !== document.body; el = el.parentElement) {
          const style = getComputedStyle(el);
          if (/(auto|scroll)/.test(style.overflowY) && el.scrollHeight > el.clientHeight) return el;
        }
        return document.scrollingElement;
      })();
      function renumber() {
        cards().forEach((li,i)=>{li.querySelector('.bp-order-number').textContent = String(i+1)});
      }
      // Move a card in the DOM and slide its neighbours into place (FLIP).
      function shift(li, before) {
        if (li.nextElementSibling === before || li === before) return;
        const first = new Map(cards().map(el=>[el,el.getBoundingClientRect()]));
        list.insertBefore(li,before);
        renumber();
        if (reduced()) return;
        for (const el of cards()) {
          if (el === li && drag) continue;
          const a = first.get(el), b = el.getBoundingClientRect();
          const dx = a.left-b.left, dy = a.top-b.top;
          if (!dx && !dy) continue;
          el.style.transition = 'none';
          el.style.transform = `translate(${dx}px,${dy}px)`;
          requestAnimationFrame(()=>{el.style.transition = 'transform .16s ease';el.style.transform = ''});
        }
      }
      function finish(name, original, keyboard) {
        const next = names();
        for (const el of cards()) { el.style.transition = ''; el.style.transform = ''; }
        if (next.join('\n') === original.join('\n')) {
          renumber();
          status.textContent = keyboard ? name+' dropped at position '+(next.indexOf(name)+1)+'.' : '';
          return;
        }
        changeOrder(next,name+' moved to position '+(next.indexOf(name)+1)+'.');
        if (keyboard) order.querySelector(`[data-bp-name="${CSS.escape(name)}"] .bp-grip`)?.focus();
      }

      let drag = null;
      function target(x, y) {
        let best = null, distance = Infinity;
        for (const el of cards()) {
          if (el === drag.li) continue;
          const r = el.getBoundingClientRect();
          const dx = x < r.left ? r.left-x : x > r.right ? x-r.right : 0;
          const dy = y < r.top ? r.top-y : y > r.bottom ? y-r.bottom : 0;
          const d = dx*dx + dy*dy*4;
          if (d < distance) { distance = d; best = {el,r}; }
        }
        if (!best) return;
        const {el,r} = best;
        const sameRow = y >= r.top && y <= r.bottom;
        const after = sameRow ? x > r.left + r.width/2 : y > r.top + r.height/2;
        shift(drag.li, after ? el.nextElementSibling : el);
      }
      function follow() {
        if (!drag?.active) return;
        // A transformed ancestor makes position:fixed relative to it, so measure the real origin.
        const ghost = drag.ghost;
        ghost.style.transform = 'none';
        const origin = ghost.getBoundingClientRect();
        ghost.style.transform = `translate(${drag.x-drag.dx-origin.left}px,${drag.y-drag.dy-origin.top}px)`;
        target(drag.x,drag.y);
      }
      function autoscroll() {
        if (!drag?.active) return;
        const edge = 70, top = scroller === document.scrollingElement ? 0 : scroller.getBoundingClientRect().top;
        const bottom = scroller === document.scrollingElement ? innerHeight : scroller.getBoundingClientRect().bottom;
        const speed = drag.y < top+edge ? -(top+edge-drag.y)/4 : drag.y > bottom-edge ? (drag.y-bottom+edge)/4 : 0;
        if (speed) { scroller.scrollTop += speed; follow(); }
        drag.frame = requestAnimationFrame(autoscroll);
      }
      function begin() {
        const {li} = drag;
        const r = li.getBoundingClientRect();
        drag.dx = drag.x - r.left; drag.dy = drag.y - r.top;
        const ghost = li.cloneNode(true);
        ghost.classList.add('bp-ghost');
        ghost.removeAttribute('data-bp-name');
        ghost.setAttribute('aria-hidden','true');
        ghost.style.width = r.width+'px';
        ghost.style.height = r.height+'px';
        box.append(ghost);
        drag.ghost = ghost;
        drag.active = true;
        li.classList.add('is-placeholder');
        list.classList.add('is-sorting');
        follow();
        drag.frame = requestAnimationFrame(autoscroll);
      }
      function end(commit) {
        if (!drag) return;
        const {li,active,ghost,original,frame} = drag;
        cancelAnimationFrame(frame);
        removeEventListener('pointermove',move);
        removeEventListener('pointerup',up);
        removeEventListener('pointercancel',cancel);
        ghost?.remove();
        li.classList.remove('is-placeholder');
        list.classList.remove('is-sorting');
        drag = null;
        if (!active) return;
        // The pointer-up that ends a drag must not also open the item.
        const blocker = event=>{event.stopPropagation();event.preventDefault()};
        li.addEventListener('click',blocker,{capture:true,once:true});
        setTimeout(()=>li.removeEventListener('click',blocker,{capture:true}),0);
        if (!commit) {
          for (const name of original) list.append(list.querySelector(`[data-bp-name="${CSS.escape(name)}"]`));
          renumber();
          return;
        }
        finish(li.dataset.bpName,original,false);
      }
      function move(event) {
        if (!drag || event.pointerId !== drag.pointer) return;
        drag.x = event.clientX; drag.y = event.clientY;
        if (!drag.active && Math.hypot(drag.x-drag.sx,drag.y-drag.sy) > 6) begin();
        if (drag.active) { event.preventDefault(); follow(); }
      }
      const up = event => { if (drag && event.pointerId === drag.pointer) end(true); };
      const cancel = event => { if (drag && event.pointerId === drag.pointer) end(false); };
      list.addEventListener('dragstart',event=>event.preventDefault());
      for (const li of cards()) {
        li.addEventListener('pointerdown',event=>{
          if (drag || event.button !== 0 || event.target.closest('.bp-remove')) return;
          const onGrip = Boolean(event.target.closest('.bp-grip'));
          if (event.pointerType !== 'mouse' && !onGrip) return;
          drag = {li,pointer:event.pointerId,x:event.clientX,y:event.clientY,sx:event.clientX,sy:event.clientY,
            active:false,original:names()};
          if (onGrip) event.preventDefault();
          // Listen on window: the card moves in the DOM while dragging, which would drop pointer capture.
          addEventListener('pointermove',move,{passive:false});
          addEventListener('pointerup',up);
          addEventListener('pointercancel',cancel);
        });
        const grip = li.querySelector('.bp-grip');
        let lifted = null, moving = false;
        const drop = (commit) => {
          if (!lifted) return;
          const original = lifted;
          lifted = null;
          li.classList.remove('is-lifted');
          grip.setAttribute('aria-pressed','false');
          if (!commit) {
            for (const name of original) list.append(list.querySelector(`[data-bp-name="${CSS.escape(name)}"]`));
            renumber();
            status.textContent = 'Move cancelled. '+li.dataset.bpName+' is back at position '+(original.indexOf(li.dataset.bpName)+1)+'.';
            grip.focus();
            return;
          }
          finish(li.dataset.bpName,original,true);
        };
        grip.addEventListener('keydown',event=>{
          const key = event.key;
          if (key === ' ' || key === 'Enter') {
            event.preventDefault();
            if (lifted) { drop(true); return; }
            lifted = names();
            li.classList.add('is-lifted');
            grip.setAttribute('aria-pressed','true');
            status.textContent = 'Picked up '+li.dataset.bpName+', position '+(lifted.indexOf(li.dataset.bpName)+1)+
              ' of '+lifted.length+'. Use arrow keys to move, Space to drop, Escape to cancel.';
            return;
          }
          if (key === 'Escape' && lifted) { event.preventDefault(); drop(false); return; }
          if (!lifted) return;
          const all = cards(), index = all.indexOf(li);
          let to = index;
          if (key === 'ArrowLeft' || key === 'ArrowUp') to = index-1;
          else if (key === 'ArrowRight' || key === 'ArrowDown') to = index+1;
          else if (key === 'Home') to = 0;
          else if (key === 'End') to = all.length-1;
          else return;
          event.preventDefault();
          if (to < 0 || to >= all.length || to === index) return;
          moving = true;
          shift(li, to > index ? all[to].nextElementSibling : all[to]);
          grip.focus();
          moving = false;
          status.textContent = li.dataset.bpName+', position '+(to+1)+' of '+all.length+'.';
        });
        grip.addEventListener('blur',()=>{ if (lifted && !moving) drop(true); });
      }
    }
    function startOptions() {
      const start = node('select','bp-start');
      start.setAttribute('aria-label','Start draft from');
      start.add(new Option('Start from…',''));
      start.add(new Option('Quick Buy queue','queue'));
      start.add(new Option(hero.name+' guide build','guide'));
      for (const [key,label] of styles) start.add(new Option(label,'style:'+key));
      const builds = savedBuilds(hero.id);
      if (builds.length) {
        const optgroup = node('optgroup');
        optgroup.label = 'Saved builds';
        builds.forEach((build,index)=>optgroup.append(new Option(build.name,'saved:'+index)));
        start.append(optgroup);
      }
      start.addEventListener('change',()=>{
        const value = start.value;
        const named = start.selectedOptions[0]?.textContent || '';
        let next = null;
        if (value==='queue') next = plan;
        else if (value==='guide') next = hero.stages.flatMap(stage=>stage.items);
        else if (value.startsWith('style:')) next = altBuild(hero,value.slice(6)).flatMap(stage=>stage.items);
        else if (value.startsWith('saved:')) next = builds[Number(value.slice(6))]?.items;
        if (next) changeOrder(next.filter(name=>I.has(name)),'Draft replaced with '+named+'. Undo is available.');
        order.querySelector('.bp-start')?.focus();
      });
      return start;
    }
    function drawMix(held) {
      const {share,souls:value} = mix(held,resolve);
      const target = typeof buildRatio==='function' ? buildRatio(hero,typeof buildStyle==='string'?buildStyle:'hybrid') : hero.ratio;
      const wrap = node('div','bp-mix');
      const bar = node('div','bp-mix-bar');
      bar.setAttribute('aria-hidden','true');
      const legend = node('dl','bp-mix-legend');
      COLORS.forEach((color,index)=>{
        const part = node('span','bp-mix-part');
        part.style.setProperty('--bp-share',share[index]+'%');
        part.style.setProperty('--bp-color','var(--'+color.toLowerCase()+')');
        bar.append(part);
        const gap = share[index]-target[index];
        const term = node('dt','');
        term.style.setProperty('--bp-color','var(--'+color.toLowerCase()+')');
        term.textContent = categories[color];
        const detail = node('dd','',share[index]+'%');
        detail.append(node('small','',' / '+target[index]+'% target'));
        if (value.some(Boolean) && Math.abs(gap)>=15) detail.dataset.off = gap>0 ? 'high' : 'low';
        legend.append(term,detail);
      });
      const marks = node('div','bp-mix-target');
      marks.setAttribute('aria-hidden','true');
      let edge = 0;
      for (const step of target.slice(0,2)) {
        edge += step;
        const mark = node('span','');
        mark.style.left = edge+'%';
        marks.append(mark);
      }
      bar.append(marks);
      wrap.append(bar,legend);
      return wrap;
    }
    function drawOrder() {
      const actions = node('div','bp-actions');
      const use = command('Use in Quick Buy',()=>{
        drafts.delete(hero.id);
        persist(hero.id,{draft:undefined});
        apply(saved.order);
      },'','',true);
      use.disabled = !saved.order.length;
      const undo = command('Undo',()=>{
        const previous = saved.history.pop();
        if (!previous) return;
        saved.order = previous;
        persist(hero.id,{draft:toIds(saved.order)});
        draw();
        status.textContent = 'Last change undone.';
        order.querySelector('[data-bp-undo]:not(:disabled)')?.focus();
      },'','Undo last draft change');
      undo.dataset.bpUndo = '';
      undo.disabled = !saved.history.length;
      const clear = command('Clear draft',()=>changeOrder([],'Draft cleared. Undo is available.'));
      clear.disabled = !saved.order.length;
      actions.append(startOptions(),use,undo,clear);
      const heading = node('div','bp-order-head');
      heading.append(node('h3','qb-title','Planned items'),actions);
      order.replaceChildren(heading);
      const summary = node('p','bp-summary');
      const slots = book.held.length;
      summary.append(node('strong','',souls(book.total)),
        document.createTextNode(' · '+saved.order.length+(saved.order.length===1?' item':' items')+
          (slots!==saved.order.length ? ' · '+slots+' held after upgrades' : '')));
      if (saved.order.length) order.append(summary,drawMix(book.held));
      const list = node('ol','bp-order-list');
      for (const [index,row] of book.rows.entries()) {
        const {name,item} = row;
        const li = node('li','bp-order-item');
        li.dataset.color = item.color;
        li.dataset.bpName = name;
        if (row.into) li.classList.add('is-absorbed');
        if (row.covered) li.classList.add('is-covered');
        const open = browse(name,name);
        open.innerHTML = itemArt(item);
        open.append(node('span','',name));
        const cost = node('small','bp-cost');
        cost.append(node('span','bp-cost-paid',item.tier===5 ? 'Brawl legendary' : row.paid.toLocaleString()));
        if (row.uses.length) cost.title = 'Uses '+row.uses.join(' and ')+': '+row.cost.toLocaleString()+' minus component credit';
        cost.append(document.createTextNode(' · Σ '+row.total.toLocaleString()));
        const note = row.covered ? 'Already in '+row.covered
          : row.into ? 'Becomes '+row.into
          : row.uses.length ? 'Upgrades '+row.uses.join(', ') : '';
        const controls = node('div','bp-order-actions');
        const grip = node('button','bp-grip');
        grip.type = 'button';
        grip.title = 'Drag to reorder';
        grip.setAttribute('aria-label','Reorder '+name);
        grip.setAttribute('aria-describedby',hintId);
        grip.setAttribute('aria-pressed','false');
        grip.append(node('span','bp-grip-dots'));
        controls.append(grip,removeTool(name,index));
        const number = node('span','bp-order-number',String(index+1));
        number.setAttribute('aria-hidden','true');
        li.dataset.bpOrder = index;
        li.append(number,open,cost);
        if (note) li.append(node('small','bp-order-note',note));
        li.append(controls);
        list.append(li);
      }
      if (saved.order.length) {
        const hint = node('p','bp-drag-hint','Drag cards to change the buy order.');
        hint.id = hintId;
        order.append(hint,list);
        sortable(list);
      } else order.append(node('p','qb-note','Browse items to start a draft, or pick a starting build above.'));
    }
    function drawInspector() {
      inspector.replaceChildren();
      const item = I.get(saved.selected);
      const title = node('h3','qb-title',item?.name || 'Item connections');
      title.tabIndex = -1;
      inspector.append(title);
      if (!item) {
        inspector.append(node('p','qb-note','Choose an item to see its cost, upgrade path and suggested pairings.'));
        return;
      }
      const planned = saved.order.includes(item.name);
      const add = command(planned ? 'Remove from draft' : 'Add to draft',()=>{
        toggleItem(item.name);
        inspector.querySelector('h3').focus();
      },'bp-add',(planned ? 'Remove '+item.name+' from' : 'Add '+item.name+' to')+' draft');
      const path = withComponents(item.name,saved.order,resolve);
      const chain = command('Add with components',()=>{
        changeOrder([...saved.order,...path],path.join(', ')+' added.');
        inspector.querySelector('h3').focus();
      },'bp-add-path','Add '+item.name+' with '+(path.length-1)+' missing component'+(path.length===2?'':'s'));
      const back = command('Back to items',()=>{
        const tile = [...results.querySelectorAll('[data-bp-item]')].find(el=>el.dataset.bpItem===item.name);
        (tile || search).focus();
      },'bp-return');
      const row = book.rows.find(entry=>entry.name===item.name);
      const credit = row?.uses.length ? row.paid.toLocaleString()+' after '+row.uses.join(', ') : '';
      inspector.append(node('p','qb-note',categories[item.color]+' · '+(item.tier===5?'Brawl legendary':'Tier '+item.tier+' · '+souls(price(item)))+(credit?' · '+credit:'')),
        node('p','',item.effect));
      const buttons = node('div','bp-actions');
      buttons.append(add);
      if (path.length>1 && !planned) buttons.append(chain);
      buttons.append(back);
      inspector.append(buttons);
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
    function drawLibrary() {
      const builds = savedBuilds(hero.id);
      library.replaceChildren(node('h3','qb-title','Saved builds'));
      const form = node('form','bp-save');
      const name = node('input','bp-save-name');
      name.type = 'text';
      name.maxLength = 40;
      name.placeholder = 'Name this draft';
      name.setAttribute('aria-label','Saved build name');
      const save = command('Save draft',()=>{},'','Save draft as a named build');
      save.type = 'submit';
      save.disabled = !saved.order.length;
      form.append(name,save);
      form.addEventListener('submit',event=>{
        event.preventDefault();
        if (!saved.order.length) return;
        const label = name.value.trim() || hero.name+' build '+(builds.length+1);
        const next = builds.filter(build=>build.name!==label);
        next.unshift({name:label,items:saved.order});
        persist(hero.id,{builds:next.slice(0,12).map(build=>({name:build.name,items:toIds(build.items)}))});
        drawLibrary();
        drawOrder();
        status.textContent = 'Saved "'+label+'".';
        library.querySelector('.bp-save-name')?.focus();
      });
      library.append(form);
      if (!builds.length) library.append(node('p','qb-note','Save drafts here to compare builds or keep variants for different matchups.'));
      const list = node('ul','bp-build-list');
      builds.forEach((build,index)=>{
        const li = node('li','bp-build');
        const value = ledger(build.items,resolve).total;
        const text = node('span','bp-build-name');
        text.append(node('strong','',build.name),node('small','',build.items.length+' items · '+souls(value)));
        const load = command('Load',()=>changeOrder(build.items,'Loaded "'+build.name+'". Undo is available.'),'','Load '+build.name);
        const remove = command('Delete',()=>{
          persist(hero.id,{builds:builds.filter((_,i)=>i!==index).map(b=>({name:b.name,items:toIds(b.items)}))});
          drawLibrary();
          drawOrder();
          status.textContent = 'Deleted "'+build.name+'".';
          library.querySelector('.bp-save-name')?.focus();
        },'','Delete '+build.name);
        li.append(text,load,remove);
        list.append(li);
      });
      if (builds.length) library.append(list);

      const share = node('details','bp-share');
      share.append(node('summary','','Share or import'));
      const code = node('input','bp-code');
      code.readOnly = true;
      code.value = encode(hero.id,saved.order,resolve);
      code.setAttribute('aria-label','Build code for this draft');
      const copy = command('Copy code',async ()=>{
        code.select();
        try { await navigator.clipboard.writeText(code.value); status.textContent = 'Build code copied.'; }
        catch { status.textContent = 'Build code selected. Copy it with Ctrl+C.'; }
      });
      const paste = node('input','bp-paste');
      paste.type = 'text';
      paste.placeholder = 'Paste a build code or item names';
      paste.setAttribute('aria-label','Build code to import');
      const load = command('Import',()=>{
        const result = decode(paste.value,resolve);
        if (!result.items.length) { status.textContent = 'No items recognised in that code.'; paste.focus(); return; }
        const other = result.hero && result.hero!==hero.id ? H.get(result.hero)?.name : '';
        changeOrder(result.items,'Imported '+result.items.length+' items'+(other?' from a '+other+' build':'')+
          (result.unknown.length ? '. Skipped: '+result.unknown.join(', ') : '')+'. Undo is available.');
      });
      const codeRow = node('div','bp-code-row');
      codeRow.append(code,copy);
      const pasteRow = node('div','bp-code-row');
      pasteRow.append(paste,load);
      share.append(codeRow,pasteRow);
      library.append(share);
    }
    function draw() {
      const rows = threats.analyseTeam();
      answers = new Map();
      for (const row of rows) for (const item of row.items) {
        if (!answers.has(item)) answers.set(item,row);
      }
      book = ledger(saved.order,resolve);
      drawCounters(rows);
      drawCatalog();
      drawOrder();
      drawInspector();
      const open = library.querySelector('.bp-share')?.open;
      drawLibrary();
      if (open) library.querySelector('.bp-share').open = true;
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
    tierFilter.addEventListener('change',()=>{saved.tier=tierFilter.value;saved.limit=18;drawCatalog()});
    draw();
    return box;
  }
  window.CompanionBuildPlanner = {render};
})();
