/* Builds sandbox. Drafts and saved builds persist per hero; only "Save for match" changes the queue. */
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

  // Right-click belongs to the planner (add/remove), so the browser's own menu never opens
  // anywhere on it. Text boxes keep theirs for paste.
  document.addEventListener('contextmenu',e=>{
    const t=e.target instanceof Element?e.target:null;
    if (t?.closest('#builder,.bp-root') && !t.closest('input,textarea')) e.preventDefault();
  },true);

  const styles = [['weapon','Weapon alternative'],['spirit','Spirit alternative'],['vitality','Defensive alternative']];
  const drafts = new Map();
  const categories = {Orange:'Weapon',Green:'Vitality',Purple:'Spirit'};
  // Every standard-shop item (tiers 1-4). `limited` only means the effect text is unverified, not that it can't be bought.
  const catalog = () => items.filter(item => item.tier >= 1 && item.tier <= 4);
  const resolve = ref => (typeof findItem === 'function' ? findItem(ref) : undefined) || I.get(ref);
  const souls = n => n.toLocaleString() + ' souls';

  // Two tabs can be open: sharedStore (index.html) looks at what is stored again before every change.
  const store = sharedStore(STORE, text => {
    try {
      const raw = JSON.parse(text || '{}');
      return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    } catch { return {}; }
  });
  const toIds = names => unique(names).map(name => resolve(name)?.id).filter(Boolean);
  const toNames = ids => Array.isArray(ids) ? unique(ids.map(id => resolve(id)?.name).filter(Boolean)) : null;
  function entry(heroId) {
    const value = store.get()[heroId];
    return value && typeof value === 'object' ? value : {};
  }
  /** True when the browser kept it. If not (storage full or blocked), it only lasts until the page closes.
      `builds` is a function: it gets the hero's variants as they are stored now, maybe changed in another tab. */
  function persist(heroId, {builds, ...patch}) {
    const kept = store.change(all => {
      const was = all[heroId] && typeof all[heroId] === 'object' ? all[heroId] : {}, next = {...was, ...patch};
      if (builds) next.builds = builds((Array.isArray(was.builds) ? was.builds : []).filter(build => typeof build?.name === 'string'));
      for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key];
      const {[heroId]: _, ...out} = all;
      if (Object.keys(next).length) out[heroId] = next;
      return out;
    });
    if (builds) window.CompanionQuickBuy?.tellMatchApp();
    const open = drafts.get(heroId);
    if (open) open.seen = listKey(heroId);
    return kept;
  }
  // The list a hero's Build tab starts from: the unsaved one, else the saved one. Changed in another tab: take it over,
  // and keep this tab's list for Undo.
  const startList = heroId => toNames(entry(heroId).draft) ?? window.CompanionQuickBuy?.plan(H.get(heroId)) ?? [];
  const listKey = heroId => startList(heroId).join('\n');
  let live = null; // the Build tab on screen: {heroId, box, update}
  function showOtherTab() {
    for (const [heroId, open] of drafts) {
      const key = listKey(heroId), changed = key !== open.seen && key !== open.order.join('\n');
      open.seen = key;
      if (changed) { open.history.push(open.order); open.order = startList(heroId); }
      if (live?.heroId === heroId && live.box.isConnected) live.update(changed);
    }
  }
  window.addEventListener('storage',event=>{ if (!event.key || event.key===STORE || event.key==='deadlock-quick-buy-v1') showOtherTab(); });
  document.addEventListener('visibilitychange',()=>{ if (!document.hidden) showOtherTab(); });
  // Add one named variant in front; the same name is replaced.
  const withBuild = (name, names) => list => [{name, items: toIds(names)}, ...list.filter(build => build.name !== name)].slice(0, 12);
  // Popular in-game published builds (snapshot from tests/fetch_meta_builds.py, read offline).
  const META = companionCatalog.metaBuilds || null;
  const metaBuilds = heroId => (META?.builds || []).filter(build => build.hero === heroId);
  // Match-data facts (tests/fetch_game_insights.py): the average soul curve marks where a build
  // reaches Lane / Mid / Late, like the minute ranges on in-game and site builds.
  const INSIGHTS = companionCatalog.insights || null;
  function phaseAt(souls) {
    const curve = INSIGHTS?.soulCurve || [], phases = INSIGHTS?.phases || [];
    if (!curve.length || !phases.length) return null;
    const minute = (curve.find(([, worth]) => worth >= souls) || curve[curve.length - 1])[0];
    return phases.find(p => minute >= p.from && (p.to == null || minute < p.to)) || phases[phases.length - 1];
  }
  const phaseLabel = p => p.name + ' · ' + (p.to == null ? p.from + '+ min' : p.from + '–' + p.to + ' min');
  // Core: in the opening dozen of nearly all this hero's popular builds (4 of 5). Notes: the build authors' own item notes,
  // from the popular build closest to this one.
  function buildHints(heroId, order) {
    const builds = metaBuilds(heroId), count = new Map();
    // Only the opening dozen of each build counts (later entries are situational picks).
    for (const b of builds) for (const name of new Set(b.items.slice(0, 12))) count.set(name, (count.get(name) || 0) + 1);
    const need = Math.max(3, builds.length - 1);
    const mine = new Set(order);
    const ranked = [...builds].sort((a, b) => b.items.filter(n => mine.has(n)).length - a.items.filter(n => mine.has(n)).length);
    const note = name => { for (const b of ranked) { const t = b.notes?.[name]; if (t) return {text: t, build: b.name}; } return null; };
    return {core: name => builds.length >= 3 && (count.get(name) || 0) >= need, note};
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
      for (let el = list.parentElement; el && el !== document.documentElement; el = el.parentElement) {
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
      const page = scroller === document.scrollingElement || scroller === document.body;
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

  function render({hero, plan, command, apply, bonus, fresh}) {
    if (fresh) drafts.delete(hero.id);
    const ux = window.CompanionUX;
    const threats = window.CompanionThreats;
    const links = window.CompanionItemConnections;
    links?.clear();
    if (!drafts.has(hero.id)) {
      drafts.set(hero.id, {
        order: (fresh ? null : toNames(entry(hero.id).draft)) ?? [...plan], history: [],
        tab:'all', ticked:[], counters:false, search:'', selected:''
      });
      drafts.get(hero.id).seen = listKey(hero.id);
    }
    const saved = drafts.get(hero.id);
    // A click looks at an item; it never adds by itself (owner request). With a mouse,
    // right-click or Ctrl/Cmd+click adds, so Build mode is only offered on touch screens.
    const mouse = typeof matchMedia==='function' && matchMedia('(hover:hover) and (pointer:fine)').matches;
    if (saved.building === undefined || mouse) saved.building = false;
    saved.selected = '';
    const box = node('section','bp-root');
    const heading = node('h3','qb-title','Your list');
    const order = node('section','bp-order bp-shopview');
    const counter = node('section','bp-counters');
    const layout = node('div','bp-top');
    const browser = node('section','bp-catalog bp-shopview');
    const aside = node('div','bp-side');
    order.setAttribute('aria-label','Draft purchase order');
    browser.setAttribute('aria-label','Browse items for your draft');
    const totals = node('div','bp-totals');
    const library = node('section','bp-library');
    const status = node('p','bp-status');
    status.setAttribute('role','status');
    const hintId = 'bp-drag-hint-'+hero.id;
    const shopStatus = node('p','bp-status'); // the page behind the open shop is silent, so the shop has its own
    shopStatus.setAttribute('role','status');
    const announce = text => { status.textContent = shopStatus.textContent = text; };

    // Shop toolbar: builder switch and search. Pages and filters: build-shop.js.
    const builder = node('button','bp-builder');
    builder.type = 'button';
    builder.setAttribute('aria-pressed',String(saved.building));
    builder.append(node('span','bp-builder-box'),node('span','bp-builder-text','Build mode'));
    builder.title = 'On: tap items to add or remove them. Off: tap to see what an item does.';
    builder.hidden = mouse;
    const search = node('input','bp-search');
    search.type = 'search';
    search.placeholder = 'Search items';
    search.setAttribute('aria-label','Search build items');
    search.value = saved.search;
    const modeRow = node('div','bp-mode-row');
    const modeHelp = node('p','bp-mode-help');
    modeRow.append(builder,modeHelp);
    const suggestions = node('div','bp-suggested');
    const shop = node('div','bp-shop ux-shop');
    shop.setAttribute('aria-label','Item shop');
    const front = window.CompanionBuildShop.create({hero,saved,builds:metaBuilds(hero.id),search,draw:()=>drawShop()});
    front.page.append(front.bar,front.active,front.sign,front.bonus,modeRow,suggestions,shop);
    front.point(shop,name=>links?.relations(name));
    const enemies = node('div','bs-enemies'); // Counters needs the enemy team, so the shop can ask for it
    front.active.before(enemies);
    browser.append(front.root,shopStatus);
    const spent = node('strong','bs-spent');
    const shopUndo = node('button','bs-undo','Undo');
    shopUndo.type = 'button';
    shopUndo.addEventListener('click',undoLast);
    const shopTools = node('div','bs-top-tools');
    shopTools.append(spent,shopUndo);
    const shopScreen = window.CompanionBuildShop.screen({hero,inside:browser,tools:shopTools,
      onOpen:()=>{ if (shopStale) drawShop(); artRefresh(); },
      onClose:()=>{ saved.selected=''; if (links?.host===shop) links.clear(); }});
    shopScreen.box.addEventListener('cancel',e=>{ // Esc first puts a picked card back, then leaves the shop
      if (e.target===shopScreen.box && links?.selected && links.host===shop) { e.preventDefault(); saved.selected=''; links.clear(); }
    });
    aside.append(totals,library);
    layout.append(order,aside);
    const workbench=node('div','lab-planner-workbench');
    workbench.append(layout);
    const guide=node('p','lab-planner-guide','Save for match, and this build waits for you in the Match App.');
    // The page header already explains saving; no second "Your list" heading.
    for (const type of ['pointerenter','pointerdown','focus']) shopScreen.door.addEventListener(type,()=>{ if (shopStale) drawShop(true); });
    box.append(shopScreen.door,counter,workbench,status,shopScreen.box); // the door comes first: enemy advice can be long

    let answers = new Map();
    let book;
    const stageItems = new Set(hero.stages.flatMap(stage => stage.items));
    const relations = name => links?.relations(name);
    const isMatch = item => {
      const tags = item.tags || '';
      return front.shows(item) && (!saved.counters || answers.has(item.name)) &&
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
    const added = name => document.dispatchEvent(new CustomEvent('companion:added',{detail:{name}}));
    const toggleItem = name => saved.order.includes(name)
      ? changeOrder(saved.order.filter(item=>item!==name),name+' removed from the build.')
      : (added(name),changeOrder([...saved.order,name],name+' added to the build at position '+(saved.order.length+1)+'.'));
    const shopTile = name => [...shop.querySelectorAll('.ux-shop-tile')].find(t=>t.dataset.itemTip===name);

    // Light up an item's connections in the shop, like the Items tab. The panel carries
    // the build actions for that item.
    function connect(name, {scroll = false, flip = !saved.building, animate = true} = {}) {
      if (!shopScreen.box.open) return false;
      if (!links || !shopTile(name)) { // the open page doesn't have it: put its lights out too
        saved.selected = '';
        if (links?.host===shop) links.clear();
        return false;
      }
      saved.selected = name;
      links.select(name,scroll,flip,animate,{grid:shop,actions:panelActions,
        inBuild:picked=>saved.order.includes(picked),
        toggle:picked=>{ toggleItem(picked); connect(picked,{flip:true,animate:false}); },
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
    // Open the shop at one item.
    function showInShop(name) {
      shopScreen.open();
      if (!shopTile(name)) { front.all(); saved.counters=false; saved.search=''; search.value=''; drawShop(); }
      connect(name,{scroll:true,flip:false});
    }
    // The build along the top of the shop: click looks, right-click removes, like the cards below it.
    function drawStrip() {
      spent.textContent = souls(book.total);
      const worth = mix(book.held,resolve).souls; // an item that went into another one no longer counts, its upgrade does
      front.invest(Object.fromEntries(COLORS.map((color,i)=>[color,worth[i]])));
      shopUndo.disabled = !saved.history.length;
      if (!saved.order.length) {
        shopScreen.strip.replaceChildren(node('p','bs-empty',mouse ? 'Your build is empty. Right-click an item or press + to add it.' : 'Your build is empty. Press + on an item to add it.'));
        return;
      }
      shopScreen.strip.replaceChildren(...book.rows.map((row,index)=>{
        const b = node('button','bs-own');
        b.type = 'button';
        b.dataset.color = row.item.color;
        b.title = row.name + (mouse ? '. Right-click removes it' : '');
        b.setAttribute('aria-label',(index+1)+'. '+row.name+', show in shop');
        if (row.into) b.classList.add('is-absorbed');
        b.insertAdjacentHTML('beforeend',itemArt(row.item));
        b.addEventListener('click',()=>showInShop(row.name));
        b.addEventListener('contextmenu',e=>{ e.preventDefault(); changeOrder(saved.order.filter(n=>n!==row.name),row.name+' removed from the build.'); });
        return b;
      }));
    }
    function undoLast() {
      const previous = saved.history.pop();
      if (!previous) return false;
      saved.order = previous;
      persist(hero.id,{draft:toIds(saved.order)});
      refresh();
      announce('Last change undone.');
      return true;
    }
    const lastToggle = {name:'',at:0};
    function decorate(item) {
      const tile = ux.shopTile(item);
      front.dress(tile,item);
      const reason = describe(item);
      if (reason) {
        tile.title = reason;
        if (answers.has(item.name) || stageItems.has(item.name)) {
          const badge = node('span','ux-team-suggest bp-suggest',answers.has(item.name) ? 'Counter' : 'Suggested');
          badge.setAttribute('aria-hidden','true');
          tile.querySelector('.ux-shop-mat').append(badge);
        }
      }
      // Right-click adds to the build, like buying in the game's shop (owner request 2026-12-14).
      // Right-click (or Ctrl/Cmd+click) adds the item, or removes it if it's already in.
      // Firefox can be set to ignore page context menus, so the right button's mouseup works
      // too; one press toggles once.
      // The guard is shared by the whole planner: the shop redraws after a toggle, so the
      // contextmenu that follows a mouseup can land on a fresh tile for the same item.
      const addOnly=()=>{
        if (lastToggle.name===item.name && Date.now()-lastToggle.at<600) return;
        lastToggle.name=item.name; lastToggle.at=Date.now();
        toggleItem(item.name);
        connect(item.name,{flip:false,animate:false});
      };
      tile.addEventListener('contextmenu',e=>{ e.preventDefault(); addOnly(); });
      tile.addEventListener('mouseup',e=>{ if (e.button===2) addOnly(); });
      tile.addEventListener('click',e=>{
        if (e.ctrlKey||e.metaKey) { e.preventDefault(); addOnly(); return; }
        if (saved.building) {
          toggleItem(item.name);
          connect(item.name,{flip:false});
          return;
        }
        if (links?.selected===item.name && links.host===shop) { links.flip(); return; }
        connect(item.name);
      });
      // + in the corner on every shop card, the same as Suggested items (owner request 2026-12-17).
      // Front only: hidden while the card is turned over, picked (✕ shows) or already in the build.
      const cell = node('span','bp-shop-cell');
      const add = node('button','bp-remove bp-sug-add bp-shop-add','+');
      add.type = 'button';
      add.title = 'Add '+item.name;
      add.setAttribute('aria-label','Add '+item.name+' to build');
      add.addEventListener('click',e=>{
        e.stopPropagation();
        if (saved.order.includes(item.name)) return;
        toggleItem(item.name);
        connect(item.name,{flip:false,animate:false});
      });
      cell.append(tile,add);
      return cell;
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
      if (saved.tab!=='all') return; // the other pages stay one clean page, like in the game
      if (!picks.length) return;
      suggestions.append(node('h4','qb-title bp-suggested-title','Suggested items'));
      // Suggested items are shop cards, like the tiers (owner request 2026-12-15): tap to turn the
      // card over and read what it does, + in the corner adds it. The reason stays in the tooltip.
      const row = node('ul','bp-sug-list');
      for (const {item,reason} of picks) row.append(suggestionCard(item,reason,row,()=>suggestions.querySelector('.bp-sug-add')?.focus()));
      suggestions.append(row);
    }
    // One suggestion: a shop card that turns over to show what it does, + in the corner adds it.
    // Shared by Suggested items and Pairs with your build.
    function suggestionCard(item, reason, row, refocus) {
      const li = node('li','bp-sug-item');
      const tile = ux.shopTile(item);
      tile.dataset.tier = item.tier;
      tile.removeAttribute('data-item-tip');
      tile.title = reason;
      tile.setAttribute('aria-label',tile.getAttribute('aria-label')+'. '+reason+'. Show what it does');
      tile.addEventListener('click',()=>{
        const show = !tile.classList.contains('is-flipped');
        for (const other of row.querySelectorAll('.ux-shop-tile.is-flipped')) if (other!==tile) other.classList.remove('is-flipped');
        if (show && !tile.querySelector('.ux-shop-back')) {
          const back = node('span','ux-shop-back');
          const fx = node('span','ux-shop-effect',item.effect||'');
          if (fx.textContent.length>56) fx.classList.add('is-long');
          back.append(fx);
          if (item.tier<5) back.append(node('span','ux-shop-cost',[800,1600,3200,6400][item.tier-1].toLocaleString()+' souls'));
          tile.querySelector('.ux-shop-mat').append(back);
        }
        tile.classList.toggle('is-flipped',show);
        tile.setAttribute('aria-pressed',String(show));
      });
      const addOne = () => {
        toggleItem(item.name);
        connect(item.name,{flip:false});
        refocus();
      };
      tile.addEventListener('contextmenu',e=>{ e.preventDefault(); addOne(); });
      const add = node('button','bp-remove bp-sug-add','+');
      add.type = 'button';
      add.title = 'Add '+item.name;
      add.setAttribute('aria-label','Add '+item.name+' to build');
      add.addEventListener('click',addOne);
      li.append(tile,add);
      return li;
    }
    // The page comes first. The shop's cards, two thirds of the work, are made in the first quiet moment after it,
    // or at once when you reach for the shop. While the shop is closed, a change only marks them as out of date.
    let shopStale = true, shopSoon = 0;
    const quiet = window.requestIdleCallback ? fn => requestIdleCallback(fn,{timeout:3000}) : fn => setTimeout(fn,300);
    function drawShop(ahead = false) {
      if (!shopScreen.box.open && !ahead) {
        shopStale = true;
        clearTimeout(shopSoon);
        shopSoon = setTimeout(()=>quiet(()=>{ if (shopStale && box.isConnected) drawShop(true); }),500);
        return;
      }
      shopStale = false;
      front.sync();
      enemies.replaceChildren(...(saved.counters ? [node('span','bs-enemies-name','Enemy team'),threats.enemyPicker(draw)] : []));
      builder.setAttribute('aria-pressed',String(saved.building));
      modeHelp.textContent = saved.building
        ? 'Tap items to add or remove them. Their upgrades and pairings light up.'
        : 'Tap an item to see what it does and how it connects.';
      shop.classList.toggle('is-building',saved.building);
      const visible = catalog().filter(isMatch);
      front.grid(shop,visible,decorate);
      if (!visible.length) {
        shop.append(node('p','notice',saved.counters&&!threats.team.length
          ? 'Pick the enemy team to filter for counters.' : 'No items match here.'));
        if (front.narrowed) {
          const all = node('button','bs-chip','Look in all items');
          all.type = 'button';
          all.addEventListener('click',()=>{ front.all(); drawShop(); search.focus(); });
          shop.append(all);
        }
      }
      markShop();
      drawSuggestions();
      artRefresh();
      if (saved.selected && links?.host===shop && links.selected===saved.selected) connect(saved.selected,{flip:false,animate:false});
    }
    function drawCounters(rows) {
      counter.replaceChildren(node('h3','qb-title','Enemy counters'),threats.enemyPicker(draw));
      if (!rows.length) {
        if (threats.team.length) counter.append(node('p','qb-note','The selected heroes have no threats covered by the current counter guide.'));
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
        // Who brings it: outlined minimap heads, like Team (names stay for screen readers).
        const who = node('p','qb-note bp-threat-who');
        who.setAttribute('aria-label',row.from.map(id=>H.get(id).name).join(', '));
        row.from.forEach(id=>{const f=threats.face?.(id,'mb-face bp-face');if(f){f.title=H.get(id).name;who.append(f)}});
        if (!who.children.length) who.textContent = row.from.map(id=>H.get(id).name).join(', ');
        threat.append(name,who,
          node('p','',row.why),node('p','qb-note bp-threat-state',chosen ? chosen+' in build' : 'Needs an answer'));
        const options = node('div','bp-links');
        for (const item of row.items) {
          const show = node('button','bp-link bp-link-item',item);
          show.type = 'button';
          // Item answers carry the item's game art, like every other item button.
          const it = typeof findItem === 'function' ? findItem(item) : null;
          if (it && typeof itemArt === 'function') { show.textContent = ''; show.insertAdjacentHTML('beforeend', itemArt(it)); show.append(node('span','',item)); }
          show.addEventListener('click',()=>{
            showInShop(item);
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
      start.add(new Option('Saved build','queue'));
      start.add(new Option(hero.name+' guide build','guide'));
      for (const [key,label] of styles) start.add(new Option(label,'style:'+key));
      const popular = metaBuilds(hero.id);
      if (popular.length) {
        const optgroup = node('optgroup');
        optgroup.label = 'Popular builds';
        popular.forEach((build,index)=>optgroup.append(new Option(build.name,'meta:'+index)));
        start.append(optgroup);
      }
      const builds = savedBuilds(hero.id);
      if (builds.length) {
        const optgroup = node('optgroup');
        optgroup.label = 'Saved variants';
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
        else if (value.startsWith('meta:')) next = popular[Number(value.slice(5))]?.items;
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
      const link = window.CompanionQuickBuy.matchBar(hero,saved.order,()=>{
        drafts.delete(hero.id);
        persist(hero.id,{draft:undefined});
        links?.clear();
        apply(saved.order);
      });
      const undo = command('Undo',()=>{
        if (!undoLast()) return;
        order.querySelector('[data-bp-undo]:not(:disabled)')?.focus();
      },'','Undo last build change');
      undo.dataset.bpUndo = '';
      undo.disabled = !saved.history.length;
      const clear = command('Clear build',()=>changeOrder([],'Build cleared. Undo is available.'),'','Clear build');
      clear.disabled = !saved.order.length;
      const quick = command('Quick build',()=>window.CompanionQuickBuy.quickBuild(hero,quick),'bp-quick','Quick build: popular builds, or one made for you');
      actions.append(quick,startOptions(),undo,clear);
      const head = node('div','bp-order-head');
      head.append(node('h3','qb-title','Your build'),actions);
      order.replaceChildren(link,head);
      if (!saved.order.length) {
        order.append(node('p','qb-note','Open the shop to pick items, or choose a starting build above.'));
        drawSynergy();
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
      const hints = buildHints(hero.id, saved.order);
      let lastPhase = null;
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
        tile.setAttribute('aria-label',(index+1)+'. '+tile.getAttribute('aria-label')+'. Show details');
        tile.addEventListener('click',()=>{
          if (typeof openItem==='function') openItem(name);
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
        // Phase mark where the running total reaches the next phase of a typical game.
        const phase = phaseAt(row.total);
        if (phase) {
          li.dataset.phase = phase.name.toLowerCase();
          if (phase !== lastPhase) { li.classList.add('bp-phase-start'); li.prepend(node('span','bp-phase',phaseLabel(phase))); }
          lastPhase = phase;
        }
        if (hints.core(name)) { const core = node('span','bp-core','Core'); core.title = 'In most popular builds for '+hero.name; li.append(core); }
        const author = hints.note(name);
        // Author notes stay folded: one small toggle per item, the note opens on tap.
        if (author) {
          const toggle = node('button','bp-note-toggle','Author note');
          toggle.type = 'button';
          const text = node('small','bp-author-note','“'+author.text+'”');
          text.id = hintId+'-note-'+index; text.hidden = true; text.title = 'From '+author.build;
          toggle.setAttribute('aria-expanded','false'); toggle.setAttribute('aria-controls',text.id);
          toggle.addEventListener('click',e => { e.stopPropagation(); const open = text.hidden; text.hidden = !open; toggle.setAttribute('aria-expanded',String(open)); });
          li.append(toggle,text);
        }
        list.append(li);
      }
      order.append(list);
      drawSynergy();
      sortable(list,box,{announce,commit(next,name,keyboard) {
        changeOrder(next,name+' moved to position '+(next.indexOf(name)+1)+'.');
        if (keyboard) order.querySelector(`[data-bp-name="${CSS.escape(name)}"] .bp-grip`)?.focus();
      }});
    }
    // From the item combo research: items that work with what the build has, and pairs that clash.
    function drawSynergy() {
      const syn = window.CompanionSynergy;
      // The hosted page loads this code and the combo data after the page; draw once they arrive.
      if (!syn?.ready()) { addEventListener('companion-combos',()=>{ if (order.isConnected) drawOrder(); },{once:true}); return; }
      const build = saved.order.map(resolve);
      const box = node('div','bp-synergy');
      for (const {a,b,text} of syn.clashes(build)) {
        const warn = node('p','bp-clash');
        warn.append(node('strong','','Clash: '+a.name+' + '+b.name),document.createTextNode(' '+text));
        box.append(warn);
      }
      const picks = syn.pairs(book.held.map(resolve),3,build);
      if (picks.length) {
        box.append(node('h4','qb-title bp-suggested-title','Pairs with your build'));
        const row = node('ul','bp-sug-list');
        for (const {item,with:partners} of picks) {
          const li = suggestionCard(item,'Pairs with '+partners[0].name,row,()=>order.querySelector('.bp-synergy .bp-sug-add')?.focus());
          li.append(node('small','bp-pair-with','+ '+partners[0].name));
          row.append(li);
        }
        box.append(row);
      }
      // Buy together: the research's best three items for the whole kit, the gun and each ability.
      const sets = syn.bundles(hero);
      if (sets.length) {
        box.append(node('h4','qb-title bp-suggested-title','Buy together'));
        const grid = node('ul','bp-bundles');
        sets.forEach(({label,items:three,gains,goal},n) => {
          const li = node('li','bp-bundle');
          const head = node('div','bp-bundle-head');
          const missing = three.filter(item=>!saved.order.includes(item.name));
          const all = command(missing.length ? 'Add all '+three.length : 'In build',()=>{
            changeOrder([...saved.order,...missing.map(item=>item.name)],missing.map(item=>item.name).join(', ')+' added to the build.');
            order.querySelectorAll('.bp-bundle .bp-bundle-head button')[n]?.focus();
          },'bp-bundle-add','Add '+three.map(item=>item.name).join(', ')+' to build');
          all.disabled = !missing.length;
          head.append(node('strong','bp-bundle-name',label),all);
          const row = node('ul','bp-sug-list');
          for (const item of three) {
            const card = suggestionCard(item,'Buy together for '+label,row,()=>order.querySelectorAll('.bp-bundle .bp-bundle-head button')[n]?.focus());
            if (saved.order.includes(item.name)) card.classList.add('is-in-build');
            row.append(card);
          }
          const list = node('ul','bp-bundle-gains');
          for (const gain of gains) list.append(node('li','',gain));
          // What the combo is for, in one line (James, 2026-12-31).
          li.append(head,...(goal?[node('p','bp-bundle-goal',goal)]:[]),row,list);
          grid.append(li);
        });
        box.append(grid);
      }
      if (box.childNodes.length) order.append(box);
    }
    function drawLibrary() {
      const builds = savedBuilds(hero.id);
      const open = library.querySelector('.bp-share')?.open;
      library.replaceChildren(node('h3','qb-title','Saved variants'));
      const form = node('form','bp-save');
      const name = node('input','bp-save-name');
      name.type = 'text';
      name.maxLength = 40;
      name.placeholder = 'Name, e.g. vs spirit';
      name.setAttribute('aria-label','Variant name');
      const save = command('Save variant',()=>{},'','Save this build as a named variant');
      save.type = 'submit';
      save.disabled = !saved.order.length;
      form.append(name,save);
      form.addEventListener('submit',event=>{
        event.preventDefault();
        if (!saved.order.length) return;
        const label = name.value.trim() || hero.name+' build '+(savedBuilds(hero.id).length+1);
        const kept = persist(hero.id,{builds:withBuild(label,saved.order)});
        drawLibrary();
        drawOrder();
        announce(kept ? 'Saved "'+label+'".' : '"'+label+'" is here for this session only. Your browser could not save it.');
        library.querySelector('.bp-save-name')?.focus();
      });
      library.append(form);
      const list = node('ul','bp-build-list');
      builds.forEach(build=>{
        const li = node('li','bp-build');
        const text = node('span','bp-build-name');
        text.append(node('strong','',build.name),node('small','',build.items.length+' items · '+souls(ledger(build.items,resolve).total)));
        const load = command('Load',()=>changeOrder(build.items,'Loaded "'+build.name+'". Undo is available.'),'','Load '+build.name);
        const remove = command('Delete',()=>{
          // Only the variant on this button, not one with the same name that another tab saved since.
          const isIt = b => b.name===build.name && (toNames(b.items) || []).join()===build.items.join();
          const now = savedBuilds(hero.id), changed = !now.some(isIt) && now.some(b=>b.name===build.name);
          const kept = persist(hero.id,{builds:list=>{ const at = list.findIndex(isIt); return list.filter((_,i)=>i!==at); }});
          drawLibrary();
          drawOrder();
          announce(changed ? '"'+build.name+'" was changed in another tab, so it is still here.' : kept ? 'Deleted "'+build.name+'".' : '"'+build.name+'" is gone for this session only. Your browser could not save the change.');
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
      drawStrip();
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
      drawStrip();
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
    search.addEventListener('input',()=>{saved.search=search.value;drawShop()});
    draw();
    live = {heroId:hero.id, box, update(changed) {
      const typed = ['.bp-save-name','.bp-paste'].map(field=>library.querySelector(field)?.value || '');
      plan = window.CompanionQuickBuy?.plan(hero) ?? plan;
      if (changed) refresh(); else { drawOrder(); drawLibrary(); }
      ['.bp-save-name','.bp-paste'].forEach((field,i)=>{ const input = library.querySelector(field); if (input) input.value = typed[i]; });
      if (changed) announce('This build was changed in another tab. Undo brings yours back.');
    }};
    return box;
  }
  // Backup: item IDs per hero. Restore replaces all planner data; open drafts reload from it.
  function backup() {
    const out = {};
    for (const [heroId, value] of Object.entries(store.get())) {
      if (!H.has(heroId) || !value || typeof value !== 'object') continue;
      const clean = {};
      if (Array.isArray(value.draft)) clean.draft = toIds(toNames(value.draft));
      if (Array.isArray(value.builds)) clean.builds = savedBuilds(heroId).map(build=>({name:build.name,items:toIds(build.items)}));
      if (Object.keys(clean).length) out[heroId] = clean;
    }
    return out;
  }
  /** True when the browser kept it. */
  function restore(table) {
    const all = {};
    for (const [heroId, value] of Object.entries(table || {})) {
      const clean = {};
      if (Array.isArray(value?.draft)) clean.draft = toIds(value.draft);
      if (Array.isArray(value?.builds)) clean.builds = value.builds.map(build=>({name:build.name,items:toIds(build.items)}));
      if (Object.keys(clean).length) all[heroId] = clean;
    }
    const kept = store.change(() => all);
    window.CompanionQuickBuy?.tellMatchApp();
    drafts.clear();
    return kept;
  }
  // ---- Quick build (owner request 2026-12-15): the one-sheet build maker, opened from the Build tab.
  // Starts from the hero's guide build, leans it toward the chosen style, slots in items for the
  // chosen needs and the enemy team's top threats, keeps what's bought, and orders by tier.
  // Every quick build is saved as a named build, so nothing is ever lost.
  const QUICK_STYLES = [['balanced','Balanced',null],['weapon','Damage','Orange'],['spirit','Abilities','Purple'],['vitality','Survival','Green']];
  const QUICK_SIZE = 14;
  function quickBuild(hero, {style = 'balanced', needs = [], owned = []} = {}) {
    const ux = window.CompanionUX, T = window.CompanionThreats;
    const have = new Set(owned.filter(name => I.has(name)));
    const guide = unique(hero.stages.flatMap(stage => stage.items)).filter(name => I.has(name));
    const color = QUICK_STYLES.find(([id]) => id === style)?.[2] || null;
    const alt = color && typeof altBuild === 'function' ? altBuild(hero, style).flatMap(stage => stage.items).filter(name => I.has(name)) : [];
    const known = new Set([...guide, ...alt]);
    const picks = new Map(); // name -> priority (lower sorts first inside a tier)
    const add = (name, pri) => { if (name && I.has(name) && !picks.has(name)) picks.set(name, pri); };
    owned.forEach(name => add(name, 0));
    const counters = [];
    // A need's item leans to the chosen style's colour, or the hero's main colour when balanced.
    const ratio = typeof buildRatio === 'function' ? buildRatio(hero, color ? style : 'hybrid') : hero.ratio || [1,1,1];
    const lean = color || ['Orange','Green','Purple'][ratio.indexOf(Math.max(...ratio))];
    for (const id of needs) {
      const match = catalog().filter(item => !have.has(item.name) && ux?.shopMatches?.(item, {purpose: id}))
        .sort((a, b) => Number(known.has(b.name)) - Number(known.has(a.name)) || Number(b.color === lean) - Number(a.color === lean) || Number(a.tier > 3) - Number(b.tier > 3) || a.tier - b.tier || a.name.localeCompare(b.name))[0];
      if (match) { add(match.name, 1); counters.push(match.name); }
    }
    for (const row of (T?.ranked?.(have) || []).filter(r => !r.handled).slice(0, 2)) { add(row.answer, 1); counters.push(row.answer); }
    const fill = color
      ? [...guide.filter(name => I.get(name).color === color), ...alt.filter(name => I.get(name).color === color), ...guide, ...alt]
      : guide;
    for (const name of fill) { if (picks.size >= Math.max(QUICK_SIZE, have.size + counters.length)) break; add(name, I.get(name).color === color ? 2 : 3); }
    const tier = name => I.get(name)?.tier || 9;
    const items = [...picks.keys()].sort((a, b) => tier(a) - tier(b) || picks.get(a) - picks.get(b));
    return {items, counters: unique(counters)};
  }
  function quickName(style, needs, enemies) {
    const parts = [QUICK_STYLES.find(([id]) => id === style)?.[1] || 'Balanced'];
    const needLabels = needs.map(id => window.CompanionUX?.needs?.find(n => n[0] === id)?.[1]).filter(Boolean);
    if (needLabels.length) parts.push(needLabels.join(', '));
    if (enemies.length) parts.push('vs ' + enemies.map(id => H.get(id)?.name).filter(Boolean).join(', '));
    const name = 'Quick: ' + parts.join(' · ');
    return name.length > 40 ? name.slice(0, 39) + '…' : name;
  }
  function saveBuild(heroId, label, list) {
    return persist(heroId, {builds: withBuild(label, list)});
  }
  // What you are changing on the Build tab and have not saved yet (null when there is nothing).
  const draft = heroId => { const names = toNames(entry(heroId).draft); return names && [...names]; };
  function setDraft(heroId, names) { drafts.delete(heroId); persist(heroId, {draft: names ? toIds(names) : undefined}); }
  window.CompanionBuildPlanner = {render, draft, setDraft, backup, restore, quickBuild, quickName, saveBuild, builds: savedBuilds, metaBuilds, metaInfo: () => META && {source: META.source, fetchedOn: META.fetchedOn}, QUICK_STYLES};
})();
