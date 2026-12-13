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

  // Drag to reorder the planned list. Mouse: drag the whole card. Touch and pen: drag the
  // grip, so the page still scrolls under a finger. Keyboard on the grip: Space picks up,
  // arrows move, Space or Enter drops, Escape cancels. commit(names, moved, keyboard).
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function sortable(list, layer, {commit, announce}) {
    const cards = () => [...list.children];
    const names = () => cards().map(li=>li.dataset.bpName);
    const find = name => list.querySelector(`[data-bp-name="${CSS.escape(name)}"]`);
    const scroller = (() => {
      for (let el = list.parentElement; el && el !== document.body; el = el.parentElement) {
        const style = getComputedStyle(el);
        if (/(auto|scroll)/.test(style.overflowY) && el.scrollHeight > el.clientHeight) return el;
      }
      return document.scrollingElement;
    })();
    let drag = null;
    const restore = original => { for (const name of original) list.append(find(name)); };
    // Move a card in the DOM and slide its neighbours into place (FLIP).
    function shift(li, before) {
      if (li.nextElementSibling === before || li === before) return;
      const first = new Map(cards().map(el=>[el,el.getBoundingClientRect()]));
      list.insertBefore(li,before);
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
      for (const el of cards()) { el.style.transition = ''; el.style.transform = ''; }
      const next = names();
      if (next.join('\n') === original.join('\n')) {
        if (keyboard) announce(name+' dropped at position '+(next.indexOf(name)+1)+'.');
        return;
      }
      commit(next,name,keyboard);
    }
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
      const after = y >= r.top && y <= r.bottom ? x > r.left + r.width/2 : y > r.top + r.height/2;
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
      const page = scroller === document.scrollingElement;
      const top = page ? 0 : scroller.getBoundingClientRect().top;
      const bottom = page ? innerHeight : scroller.getBoundingClientRect().bottom;
      const edge = 70;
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
      layer.append(ghost);
      Object.assign(drag,{ghost,active:true});
      li.classList.add('is-placeholder');
      list.classList.add('is-sorting');
      window.CompanionItemTips?.hide?.();
      follow();
      drag.frame = requestAnimationFrame(autoscroll);
    }
    function move(event) {
      if (!drag || event.pointerId !== drag.pointer) return;
      drag.x = event.clientX; drag.y = event.clientY;
      if (!drag.active && Math.hypot(drag.x-drag.sx,drag.y-drag.sy) > 6) begin();
      if (drag.active) { event.preventDefault(); follow(); }
    }
    const up = event => { if (drag && event.pointerId === drag.pointer) end(true); };
    const cancel = event => { if (drag && event.pointerId === drag.pointer) end(false); };
    function end(keep) {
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
      // The pointer-up that ends a drag must not also count as a click on the card.
      const blocker = event=>{event.stopPropagation();event.preventDefault()};
      li.addEventListener('click',blocker,{capture:true,once:true});
      setTimeout(()=>li.removeEventListener('click',blocker,{capture:true}),0);
      if (keep) finish(li.dataset.bpName,original,false); else restore(original);
    }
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
      const drop = keep => {
        if (!lifted) return;
        const original = lifted;
        lifted = null;
        li.classList.remove('is-lifted');
        grip.setAttribute('aria-pressed','false');
        if (keep) { finish(li.dataset.bpName,original,true); return; }
        restore(original);
        announce('Move cancelled. '+li.dataset.bpName+' is back at position '+(original.indexOf(li.dataset.bpName)+1)+'.');
        grip.focus();
      };
      grip.addEventListener('keydown',event=>{
        const key = event.key;
        if (key === ' ' || key === 'Enter') {
          event.preventDefault();
          if (lifted) { drop(true); return; }
          lifted = names();
          li.classList.add('is-lifted');
          grip.setAttribute('aria-pressed','true');
          announce('Picked up '+li.dataset.bpName+', position '+(lifted.indexOf(li.dataset.bpName)+1)+
            ' of '+lifted.length+'. Use arrow keys to move, Space to drop, Escape to cancel.');
          return;
        }
        if (key === 'Escape' && lifted) { event.preventDefault(); event.stopPropagation(); drop(false); return; }
        if (!lifted) return;
        const all = cards(), index = all.indexOf(li);
        const to = key === 'ArrowLeft' || key === 'ArrowUp' ? index-1
          : key === 'ArrowRight' || key === 'ArrowDown' ? index+1
          : key === 'Home' ? 0 : key === 'End' ? all.length-1 : null;
        if (to === null) return;
        event.preventDefault();
        if (to < 0 || to >= all.length || to === index) return;
        moving = true;
        shift(li, to > index ? all[to].nextElementSibling : all[to]);
        grip.focus();
        moving = false;
        announce(li.dataset.bpName+', position '+(to+1)+' of '+all.length+'.');
      });
      grip.addEventListener('blur',()=>{ if (lifted && !moving) drop(true); });
    }
  }

  function render({hero, plan, command, apply, bonus}) {
    const ux = window.CompanionUX;
    const threats = window.CompanionThreats;
    const links = window.CompanionItemConnections;
    links?.clear();
    if (!drafts.has(hero.id)) {
      store = readStore();
      drafts.set(hero.id, {
        order: toNames(entry(hero.id).draft) ?? [...plan], history: [],
        goal:'all', category:'', tier:'', search:'', selected:''
      });
    }
    const saved = drafts.get(hero.id);
    if (saved.building === undefined) saved.building = true;
    saved.selected = '';
    const box = node('section','bp-root');
    const heading = node('h3','qb-title','Build Planner');
    const order = node('section','bp-order bp-shopview');
    const counter = node('section','bp-counters');
    const layout = node('div','bp-top');
    const browser = node('section','bp-catalog bp-shopview');
    const aside = node('div','bp-side');
    const totals = node('div','bp-totals');
    const library = node('section','bp-library');
    const status = node('p','bp-status');
    status.setAttribute('role','status');
    const hintId = 'bp-drag-hint-'+hero.id;
    const announce = text => { status.textContent = text; };

    // Shop toolbar: builder switch, goal, search, category and tier.
    const builder = node('button','bp-builder');
    builder.type = 'button';
    builder.setAttribute('aria-pressed',String(saved.building));
    builder.append(node('span','bp-builder-box'),node('span','bp-builder-text','Build mode'));
    builder.title = 'On: tap items to add or remove them. Off: tap to see what an item does.';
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
    const modeRow = node('div','bp-mode-row');
    const modeHelp = node('p','bp-mode-help');
    modeRow.append(builder,modeHelp);
    const toolbar = node('div','bp-toolbar');
    toolbar.append(search,filter,tierFilter);
    const suggestions = node('div','bp-suggested');
    const shop = node('div','bp-shop ux-shop');
    shop.setAttribute('aria-label','Item shop');
    browser.append(node('h3','qb-title','Item shop'),modeRow,group,toolbar,suggestions,shop);
    aside.append(totals,library);
    layout.append(order,aside);
    box.append(heading,layout,counter,browser,status);

    let answers = new Map();
    let book;
    const stageItems = new Set(hero.stages.flatMap(stage => stage.items));
    const relations = name => links?.relations(name);
    const isMatch = item => {
      const goal = goals.find(([id])=>id===saved.goal);
      const tags = item.tags || '';
      return (!saved.category || saved.category===item.color) &&
        (!saved.tier || String(item.tier)===saved.tier) &&
        (saved.goal==='counters' ? answers.has(item.name) : !goal?.[2] || goal[2].test(tags)) &&
        (!saved.search.trim() || matches(saved.search, item.name + ' ' + tags));
    };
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
      refresh();
      announce(message);
    }
    const toggleItem = name => saved.order.includes(name)
      ? changeOrder(saved.order.filter(item=>item!==name),name+' removed from the build.')
      : changeOrder([...saved.order,name],name+' added to the build at position '+(saved.order.length+1)+'.');
    const shopTile = name => [...shop.querySelectorAll('.ux-shop-tile')].find(t=>t.dataset.itemTip===name);

    // Light up an item's connections in the shop, like the Items tab. The panel carries
    // the build actions for that item.
    function connect(name, {scroll = false, flip = !saved.building, animate = true} = {}) {
      if (!links || !shopTile(name)) { saved.selected = ''; return false; }
      saved.selected = name;
      links.select(name,scroll,flip,animate,{grid:shop,actions:panelActions,
        onSelect:picked=>{saved.selected = picked;}});
      return true;
    }
    function panelActions(name) {
      const wrap = node('span','bp-rel-actions');
      const planned = saved.order.includes(name);
      const toggle = node('button','bp-rel-add',planned ? 'Remove' : 'Add to build');
      toggle.type = 'button';
      toggle.setAttribute('aria-label',(planned ? 'Remove '+name+' from' : 'Add '+name+' to')+' build');
      toggle.addEventListener('click',()=>{
        toggleItem(name);
        connect(name,{flip:false,animate:false});
        document.querySelector('.ux-rel-panel .bp-rel-add')?.focus();
      });
      wrap.append(toggle);
      const path = withComponents(name,saved.order,resolve);
      if (!planned && path.length>1) {
        const chain = node('button','bp-rel-path','+ components');
        chain.type = 'button';
        chain.title = 'Add '+path.join(', ');
        chain.setAttribute('aria-label','Add '+name+' with '+(path.length-1)+' missing component'+(path.length===2?'':'s'));
        chain.addEventListener('click',()=>{
          changeOrder([...saved.order,...path],path.join(', ')+' added to the build.');
          connect(name,{flip:false,animate:false});
        });
        wrap.append(chain);
      }
      return wrap;
    }
    function decorate(item) {
      const tile = ux.shopTile(item);
      const reason = describe(item);
      if (reason) {
        tile.title = reason;
        if (answers.has(item.name) || stageItems.has(item.name)) {
          const badge = node('span','ux-team-suggest bp-suggest',answers.has(item.name) ? 'Counter' : 'Suggested');
          badge.setAttribute('aria-hidden','true');
          tile.querySelector('.ux-shop-mat').append(badge);
        }
      }
      tile.addEventListener('click',()=>{
        if (saved.building) {
          toggleItem(item.name);
          connect(item.name,{flip:false});
          return;
        }
        if (links?.selected===item.name && links.host===shop) { links.flip(); return; }
        connect(item.name);
      });
      return tile;
    }
    // Mark the shop tiles that are in the build with their buy position.
    function markShop() {
      for (const tile of shop.querySelectorAll('.ux-shop-tile')) {
        const name = tile.dataset.itemTip;
        const position = saved.order.indexOf(name);
        tile.classList.toggle('is-in-build',position>=0);
        tile.dataset.bpItem = name;
        let mark = tile.querySelector('.bp-in-build');
        if (position<0) { mark?.remove(); tile.setAttribute('aria-label',tile.getAttribute('aria-label').replace(/ · In build #\d+$/,'')); continue; }
        if (!mark) {
          mark = node('span','bp-in-build');
          mark.setAttribute('aria-hidden','true');
          tile.querySelector('.ux-shop-mat').append(mark);
        }
        mark.textContent = String(position+1);
        tile.setAttribute('aria-label',tile.getAttribute('aria-label').replace(/ · In build #\d+$/,'')+' · In build #'+(position+1));
      }
    }
    function drawSuggestions() {
      const picks = catalog().filter(item=>!saved.order.includes(item.name) && isMatch(item))
        .map(item=>({item,reason:describe(item)})).filter(entry=>entry.reason)
        .sort((a,b)=>Number(answers.has(b.item.name))-Number(answers.has(a.item.name)) || a.item.tier-b.item.tier)
        .slice(0,6);
      suggestions.replaceChildren();
      if (!picks.length) return;
      suggestions.append(node('h4','qb-title bp-suggested-title','Suggested items'));
      const row = node('div','bp-chips');
      for (const {item,reason} of picks) {
        const chip = node('button','bp-chip');
        chip.type = 'button';
        chip.dataset.color = item.color;
        chip.setAttribute('aria-label','Add '+item.name+' to build. '+reason);
        chip.innerHTML = itemArt(item);
        const text = node('span','bp-chip-text');
        text.append(node('strong','',item.name),node('small','',reason));
        chip.append(text,node('span','bp-chip-add','+'));
        chip.addEventListener('click',()=>{
          toggleItem(item.name);
          connect(item.name,{flip:false});
          suggestions.querySelector('.bp-chip')?.focus();
        });
        row.append(chip);
      }
      suggestions.append(row);
    }
    function drawShop() {
      for (const button of group.querySelectorAll('button')) {
        button.setAttribute('aria-pressed',String(button.dataset.goal===saved.goal));
      }
      builder.setAttribute('aria-pressed',String(saved.building));
      modeHelp.textContent = saved.building
        ? 'Tap items to add or remove them. Their upgrades and pairings light up.'
        : 'Tap an item to see what it does and how it connects.';
      shop.dataset.color = saved.category;
      shop.classList.toggle('is-building',saved.building);
      const visible = catalog().filter(isMatch);
      ux.shopGrid(shop,visible,decorate);
      if (!visible.length) shop.append(node('p','notice',saved.goal==='counters'&&!threats.team.length
        ? 'Pick the enemy team to filter for counters.' : 'No items match these filters.'));
      markShop();
      drawSuggestions();
      artRefresh();
      if (saved.selected && links?.host===shop && links.selected===saved.selected) connect(saved.selected,{flip:false,animate:false});
    }
    function drawCounters(rows) {
      counter.replaceChildren(node('h3','qb-title','Enemy counters'),threats.enemyPicker(draw));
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
          node('p','',row.why),node('p','qb-note bp-threat-state',chosen ? chosen+' in build' : 'Needs an answer'));
        const options = node('div','bp-links');
        for (const item of row.items) {
          const show = node('button','bp-link',item);
          show.type = 'button';
          show.addEventListener('click',()=>{
            if (!shopTile(item)) { saved.goal='counters'; saved.search=''; search.value=''; drawShop(); }
            connect(item,{scroll:true,flip:false});
          });
          options.append(show);
        }
        threat.append(options);
        list.append(threat);
      }
      counter.append(list);
    }
    function startOptions() {
      const start = node('select','bp-start');
      start.setAttribute('aria-label','Start build from');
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
        if (next) changeOrder(next.filter(name=>I.has(name)),'Build replaced with '+named+'. Undo is available.');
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
        const term = node('dt','',categories[color]);
        term.style.setProperty('--bp-color','var(--'+color.toLowerCase()+')');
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
        links?.clear();
        apply(saved.order);
      },'','',true);
      use.disabled = !saved.order.length;
      const undo = command('Undo',()=>{
        const previous = saved.history.pop();
        if (!previous) return;
        saved.order = previous;
        persist(hero.id,{draft:toIds(saved.order)});
        refresh();
        announce('Last change undone.');
        order.querySelector('[data-bp-undo]:not(:disabled)')?.focus();
      },'','Undo last build change');
      undo.dataset.bpUndo = '';
      undo.disabled = !saved.history.length;
      const clear = command('Clear build',()=>changeOrder([],'Build cleared. Undo is available.'),'','Clear build');
      clear.disabled = !saved.order.length;
      actions.append(startOptions(),use,undo,clear);
      const head = node('div','bp-order-head');
      head.append(node('h3','qb-title','Your build'),actions);
      order.replaceChildren(head);
      if (!saved.order.length) {
        order.append(node('p','qb-note','Turn on Build mode and tap items in the shop, or pick a starting build above.'));
        return;
      }
      const summary = node('p','bp-summary');
      const slots = book.held.length;
      summary.append(node('strong','',souls(book.total)),
        document.createTextNode(' · '+saved.order.length+(saved.order.length===1?' item':' items')+
          (slots!==saved.order.length ? ' · '+slots+' held after upgrades' : '')));
      const hint = node('p','bp-drag-hint','Drag items to change the buy order.');
      hint.id = hintId;
      order.append(summary,drawMix(book.held),hint);
      const list = node('ol','bp-order-list');
      for (const [index,row] of book.rows.entries()) {
        const {name,item} = row;
        const li = node('li','bp-order-item');
        li.dataset.bpName = name;
        li.dataset.bpOrder = index;
        if (row.into) li.classList.add('is-absorbed');
        if (row.covered) li.classList.add('is-covered');
        const tile = ux.shopTile(item);
        tile.removeAttribute('data-item-tip');
        tile.dataset.bpPlan = name;
        tile.setAttribute('aria-label',(index+1)+'. '+tile.getAttribute('aria-label')+'. Show connections');
        tile.addEventListener('click',()=>{
          if (!connect(name,{flip:false})) announce(name+' is hidden by the shop filters.');
        });
        // Corner notches, like the favourite star on hero cards: grip at the top left,
        // remove at the top right.
        const grip = node('button','bp-grip');
        grip.type = 'button';
        grip.title = 'Drag to reorder';
        grip.setAttribute('aria-label','Reorder '+name);
        grip.setAttribute('aria-describedby',hintId);
        grip.setAttribute('aria-pressed','false');
        grip.append(node('span','bp-grip-dots'));
        const remove = node('button','bp-remove','×');
        remove.type = 'button';
        remove.title = 'Remove '+name;
        remove.setAttribute('aria-label','Remove '+name+' from build');
        remove.addEventListener('click',()=>{
          changeOrder(saved.order.filter(other=>other!==name),name+' removed. Undo is available.');
          (order.querySelector(`[data-bp-order="${index}"] .bp-remove`) ||
            order.querySelector(`[data-bp-order="${index-1}"] .bp-remove`) ||
            order.querySelector('.bp-actions button:not(:disabled)'))?.focus();
        });
        const cost = node('p','bp-cost');
        cost.append(node('strong','bp-cost-paid',item.tier===5 ? 'Brawl' : row.paid.toLocaleString()),
          node('small','',' Σ '+row.total.toLocaleString()));
        if (row.uses.length) cost.title = row.cost.toLocaleString()+' minus '+row.uses.join(' and ');
        li.append(tile,grip,remove,cost);
        const note = row.covered ? 'Already in '+row.covered
          : row.into ? 'Becomes '+row.into
          : row.uses.length ? 'Upgrades '+row.uses.join(', ') : '';
        if (note) li.append(node('small','bp-order-note',note));
        list.append(li);
      }
      order.append(list);
      sortable(list,box,{announce,commit(next,name,keyboard) {
        changeOrder(next,name+' moved to position '+(next.indexOf(name)+1)+'.');
        if (keyboard) order.querySelector(`[data-bp-name="${CSS.escape(name)}"] .bp-grip`)?.focus();
      }});
    }
    function drawLibrary() {
      const builds = savedBuilds(hero.id);
      const open = library.querySelector('.bp-share')?.open;
      library.replaceChildren(node('h3','qb-title','Saved builds'));
      const form = node('form','bp-save');
      const name = node('input','bp-save-name');
      name.type = 'text';
      name.maxLength = 40;
      name.placeholder = 'Name this build';
      name.setAttribute('aria-label','Saved build name');
      const save = command('Save',()=>{},'','Save build with this name');
      save.type = 'submit';
      save.disabled = !saved.order.length;
      form.append(name,save);
      form.addEventListener('submit',event=>{
        event.preventDefault();
        if (!saved.order.length) return;
        const label = name.value.trim() || hero.name+' build '+(builds.length+1);
        const next = [{name:label,items:saved.order},...builds.filter(build=>build.name!==label)];
        persist(hero.id,{builds:next.slice(0,12).map(build=>({name:build.name,items:toIds(build.items)}))});
        drawLibrary();
        drawOrder();
        announce('Saved "'+label+'".');
        library.querySelector('.bp-save-name')?.focus();
      });
      library.append(form);
      if (!builds.length) library.append(node('p','qb-note','Save builds here to keep variants for different matchups.'));
      const list = node('ul','bp-build-list');
      builds.forEach((build,index)=>{
        const li = node('li','bp-build');
        const text = node('span','bp-build-name');
        text.append(node('strong','',build.name),node('small','',build.items.length+' items · '+souls(ledger(build.items,resolve).total)));
        const load = command('Load',()=>changeOrder(build.items,'Loaded "'+build.name+'". Undo is available.'),'','Load '+build.name);
        const remove = command('Delete',()=>{
          persist(hero.id,{builds:builds.filter((_,i)=>i!==index).map(b=>({name:b.name,items:toIds(b.items)}))});
          drawLibrary();
          drawOrder();
          announce('Deleted "'+build.name+'".');
          library.querySelector('.bp-save-name')?.focus();
        },'','Delete '+build.name);
        li.append(text,load,remove);
        list.append(li);
      });
      if (builds.length) library.append(list);
      const share = node('details','bp-share');
      share.open = Boolean(open);
      share.append(node('summary','','Share or import'));
      const code = node('input','bp-code');
      code.readOnly = true;
      code.value = encode(hero.id,saved.order,resolve);
      code.setAttribute('aria-label','Build code');
      const copy = command('Copy code',async ()=>{
        code.select();
        try { await navigator.clipboard.writeText(code.value); announce('Build code copied.'); }
        catch { announce('Build code selected. Copy it with Ctrl+C.'); }
      });
      const paste = node('input','bp-paste');
      paste.type = 'text';
      paste.placeholder = 'Paste a build code or item names';
      paste.setAttribute('aria-label','Build code to import');
      const load = command('Import',()=>{
        const result = decode(paste.value,resolve);
        if (!result.items.length) { announce('No items recognised in that code.'); paste.focus(); return; }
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
    // After a build change: everything except the shop grid, which only updates its marks,
    // so the lit-up connections stay in place.
    function refresh() {
      book = ledger(saved.order,resolve);
      drawCounters(threats.analyseTeam());
      drawOrder();
      markShop();
      drawSuggestions();
      drawLibrary();
      totals.replaceChildren(bonus(saved.order));
      artRefresh();
    }
    function draw() {
      answers = new Map();
      const rows = threats.analyseTeam();
      for (const row of rows) for (const item of row.items) if (!answers.has(item)) answers.set(item,row);
      book = ledger(saved.order,resolve);
      drawCounters(rows);
      drawOrder();
      drawLibrary();
      totals.replaceChildren(bonus(saved.order));
      drawShop();
    }
    builder.addEventListener('click',()=>{
      saved.building = !saved.building;
      links?.clear();
      saved.selected = '';
      drawShop();
      announce(saved.building ? 'Build mode on. Tap items to add or remove them.' : 'Build mode off. Tap items to see their connections.');
    });
    for (const [id,label] of goals) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.dataset.goal = id;
      button.addEventListener('click',()=>{saved.goal=id;drawShop()});
      group.append(button);
    }
    search.addEventListener('input',()=>{saved.search=search.value;drawShop()});
    filter.addEventListener('change',()=>{saved.category=filter.value;drawShop()});
    tierFilter.addEventListener('change',()=>{saved.tier=tierFilter.value;drawShop()});
    draw();
    return box;
  }
  // Backup: item IDs per hero. Restore replaces all planner data; open drafts reload from it.
  function backup() {
    store = readStore();
    const out = {};
    for (const [heroId, value] of Object.entries(store)) {
      if (!H.has(heroId) || !value || typeof value !== 'object') continue;
      const clean = {};
      if (Array.isArray(value.draft)) clean.draft = toIds(toNames(value.draft));
      if (Array.isArray(value.builds)) clean.builds = savedBuilds(heroId).map(build=>({name:build.name,items:toIds(build.items)}));
      if (Object.keys(clean).length) out[heroId] = clean;
    }
    return out;
  }
  function restore(table) {
    store = {};
    for (const [heroId, value] of Object.entries(table || {})) {
      const clean = {};
      if (Array.isArray(value?.draft)) clean.draft = toIds(value.draft);
      if (Array.isArray(value?.builds)) clean.builds = value.builds.map(build=>({name:build.name,items:toIds(build.items)}));
      if (Object.keys(clean).length) store[heroId] = clean;
    }
    try { localStorage.setItem(STORE, JSON.stringify(store)); } catch {}
    drafts.clear();
  }
  window.CompanionBuildPlanner = {render, backup, restore};
})();
