/* Each hero's saved build: where it is kept, the way to the Match App, its bonuses and the Quick build sheet.
   The Companion is for building, the Match App is for playing (owner, 2026-12-29), so nothing here tracks a match.
   What was marked bought before that stays in the browser and in backups; it is only not shown any more. */
(() => {
  'use strict';
  const OWNED = 'deadlock-match-build-v2';
  const LEGACY = 'deadlock-match-build-v1';
  const QUEUE = 'deadlock-quick-buy-v1';
  const unique = values => [...new Set(values)];

  function convertMarks(raw, roster, resolve, key) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    return Object.fromEntries(roster.filter(h => Array.isArray(raw[h.id])).map(h => [
      h.id, unique(raw[h.id].map(ref => typeof ref === 'string' ? resolve(ref)?.[key] : undefined).filter(Boolean))
    ]));
  }

  // A new item goes in front of the first dearer one, so a cheap answer is not the last thing you buy.
  function placeInOrder(order, name, tierOf) {
    if (order.includes(name)) return order.slice();
    const at = order.findIndex(other => tierOf(other) > tierOf(name));
    return at < 0 ? [...order,name] : [...order.slice(0,at),name,...order.slice(at)];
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
    module.exports = {convertMarks, itemBonuses, placeInOrder};
    return;
  }

  // Two tabs can be open: sharedStore (index.html) looks at what is stored again before every change.
  const table = (key, fallback = '{}') => sharedStore(key, text => {
    try { return convertMarks(JSON.parse(text ?? fallback), heroes, findItem, 'name'); } catch { return {}; }
  }, data => convertMarks(data, heroes, findItem, 'id'));
  // The Match App is on the same web address, so it can read this: every list you made here waits for you there
  // (owner, 2026-12-29: build in the Companion, play with the Match App). The format is in docs/match-app-link.md.
  const READY = 'deadlock-match-ready-v1', MATCH_APP = 'https://bigcatmellow.github.io/deadlock_app/';
  function readyLists() {
    try { const r = JSON.parse(localStorage.getItem(READY)); if (r?.v === 1 && r.builds && typeof r.builds === 'object') return r; } catch {}
    return {v:1, hero:'', builds:{}};
  }
  function tellMatchApp(at = Date.now()) {
    const was = readyLists(), now = {v:1, hero:was.hero, builds:{}}, lists = convertMarks(plans.get(), heroes, findItem, 'id');
    for (const [id, items] of Object.entries(lists)) {
      if (!items.length) continue;
      const same = was.builds[id]?.items?.join() === items.join();
      now.builds[id] = same ? was.builds[id] : {items, at};
      if (!same && at > 1) now.hero = id;
    }
    if (!now.builds[now.hero]) now.hero = '';
    // The builds you gave a name go along, to choose from on the Match tab.
    const named = window.CompanionBuildPlanner?.builds;
    if (!named) { if (was.guides) now.guides = was.guides; }
    else for (const h of heroes) {
      const list = named(h.id).map(b => ({name:String(b.name), items:b.items.map(n => I.get(n)?.id).filter(Boolean)})).filter(b => b.items.length).slice(0,12);
      if (list.length) (now.guides ||= {})[h.id] = list;
    }
    try { if (JSON.stringify(was) !== JSON.stringify(now)) localStorage.setItem(READY, JSON.stringify(now)); return true; } catch { return false; }
  }
  const legacy = (() => { try { return localStorage.getItem(LEGACY) || '{}'; } catch { return '{}'; } })();
  const bought = table(OWNED, legacy), plans = table(QUEUE);
  tellMatchApp(1); // lists from before there was a link
  addEventListener('load', () => tellMatchApp(1)); // and named builds, once the planner is there
  const snapshot = window.CompanionQuickBuyData;
  const getPlan = (hero, stages) => plans.get()[hero.id] ?? unique(stages.flatMap(stage => stage.items)).filter(name => I.has(name));

  function planBonus(order) {
    const active = new Set();
    for (const name of order) {
      const item = I.get(name);
      if (!item) continue;
      for (const component of item.components || []) active.delete(component);
      active.add(item.id);
    }
    return renderBonus([...active]);
  }
  // Said instead of "Saved" when the browser could not store it (full or blocked).
  const notKept = {kind:'warn',sub:'This session only. Your browser could not save it.'};
  // Used by the Build tab, search and the enemy sheet: read, save and add to a hero's build.
  window.CompanionQuickBuy = {
    plan: hero => getPlan(hero, hero.stages),
    /** True when the browser kept it and the Match App can read it. */
    save(hero, order) {
      const names = order.filter(name => I.has(name)), kept = plans.change(all => ({...all, [hero.id]:names}));
      return tellMatchApp() && kept;
    },
    // The build as the Build tab shows it: what you are still changing there, else the saved one.
    current(hero) { return window.CompanionBuildPlanner?.draft(hero.id) ?? this.plan(hero); },
    add(hero, name) {
      if (!I.has(name)) return false;
      const planner = window.CompanionBuildPlanner, draft = planner?.draft(hero.id), tier = n => I.get(n)?.tier || 9;
      if (draft) planner.setDraft(hero.id, placeInOrder(draft,name,tier));
      else { this.save(hero, placeInOrder(this.plan(hero),name,tier)); planner?.setDraft(hero.id); }
      return true;
    },
    notKept,
    command: (...args) => command(...args),
    bonus: order => planBonus(order),
    quickBuild: openQuickBuild,
    matchBar, tellMatchApp
  };
  // The bar on the Build tab: is this list in the Match App, and the way there.
  function matchBar(hero, order, save) {
    const there = readyLists().builds[hero.id]?.items, ids = order.map(name => I.get(name)?.id).filter(Boolean);
    const ready = !!there && there.join() === ids.join(), bar = node('div','mb-link'+(ready ? ' is-ready' : ''));
    bar.setAttribute('role','status');
    const count = order.filter(name => I.get(name)?.tier <= 4).length; // Street Brawl items can't be bought in a normal match
    const sign = node('span','mb-link-sign'); sign.setAttribute('aria-hidden','true');
    sign.innerHTML = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4"><circle cx="24" cy="24" r="14"/><path d="M24 2v12M24 34v12M2 24h12M34 24h12"/><circle cx="24" cy="24" r="3" fill="currentColor" stroke="none"/></svg>';
    const words = node('span','mb-link-words');
    words.append(node('b','',ready ? 'Ready in the Match App' : there ? 'You changed this build' : 'Not in the Match App yet'),
      node('small','',ready ? count+(count === 1 ? ' item is' : ' items are')+' waiting for you there' : 'Save it and it’s waiting for you there'));
    bar.append(sign,words);
    if (ready) { const open = node('a','mb-link-open','Open Match App'); open.href = MATCH_APP; open.target = '_blank'; open.rel = 'noopener'; bar.append(open); }
    else { const b = command('Save for match',save,'mb-link-save','',true); b.disabled = !ids.length; bar.append(b); }
    return bar;
  }
  window.companionMatchData = {
    get: () => JSON.parse(JSON.stringify(bought.get())),
    backup: () => convertMarks(bought.get(), heroes, findItem, 'id'),
    backupQueue: () => convertMarks(plans.get(), heroes, findItem, 'id'),
    /** True when the browser kept all of it. */
    set: (old, queue) => {
      const marks = convertMarks(old, heroes, findItem, 'name'), lists = queue && convertMarks(queue, heroes, findItem, 'name');
      const kept = [bought.change(() => marks), !lists || plans.change(() => lists), tellMatchApp()];
      return kept.every(Boolean);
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
  function panel(cls, label) {
    const details = node('details', cls);
    details.append(node('summary','',label));
    return details;
  }

  function renderBonus(ids) {
    const section = node('section','qb-card qb-bonuses');
    section.append(node('h3','qb-title','Planned bonuses'));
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
      const details = panel('qb-separate','Bonuses shown per item');
      details.append(special);
      section.append(details);
    }
    if (!list.children.length && !special.children.length && ids.length) section.append(node('p','qb-note','No supported passive bonuses for these items.'));
    if (stats.uncovered) section.append(node('p','qb-note',stats.uncovered + (stats.uncovered===1 ? ' item has' : ' items have') + ' no bonus data in this snapshot.'));
    const note = node('p','qb-note qb-source');
    const source = node('a','','Stat data');
    source.href = snapshot.source;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    note.append(source);
    section.append(note);
    return section;
  }

  // Quick build sheet (owner request 2026-12-15): pick a style and what to counter, and it builds
  // and saves a list. Saved builds are listed so you can switch to any of them. Reuses the shared
  // dialog, the .ux-segments control and the Filter by need buttons.
  const quickChoice = {};
  function openQuickBuild(hero, opener) {
    const P = window.CompanionBuildPlanner, ux = window.CompanionUX, T = window.CompanionThreats;
    const pick = quickChoice[hero.id] ||= {style:'balanced', needs:[]};
    ux.modal('quickbuild','Quick build',(body,footer,d) => {
      const section = (title, ...kids) => { const s = node('section','qb-quick-part'); s.append(node('h3','lab-kicker',title),...kids); body.append(s); return s; };
      // Popular builds: the most-played in-game published builds for this hero (offline snapshot).
      const popular = P.metaBuilds?.(hero.id) || [];
      if (popular.length) {
        const list = node('ul','qb-quick-builds qb-quick-popular');
        for (const build of popular) {
          const li = node('li','');
          const text = node('span','qb-quick-name');
          text.append(node('strong','',build.name),node('small','',[build.tag,build.matches30d.toLocaleString()+' games',build.winRate+'% wins'].filter(Boolean).join(' · ')));
          // The in-game build code: search it in the game's build browser instead of retyping the build.
          if (build.buildId) {
            const code = node('span','qb-quick-code');
            code.append(node('small','','In-game code '),node('code','',String(build.buildId)));
            const copy = command('Copy',async () => {
              let ok = false;
              try { await navigator.clipboard.writeText(String(build.buildId)); ok = true; } catch {}
              window.dcToast?.({title:ok ? 'Copied build code '+build.buildId : 'Build code '+build.buildId});
            },'qb-quick-copy','Copy in-game build code for '+build.name);
            code.append(copy);
            text.append(code);
          }
          li.append(text,command('Use',() => use(build.items.filter(n => I.has(n)),build.name),'','Use '+build.name));
          list.append(li);
        }
        const info = P.metaInfo?.();
        const part = section('Popular builds',list);
        if (info) part.append(node('p','qb-quick-source','Most played in the last 30 days · in-game builds via deadlock-api.com · '+info.fetchedOn));
      }
      const styles = node('div','ux-segments qb-quick-style');
      styles.setAttribute('role','group'); styles.setAttribute('aria-label','Play for');
      for (const [id,label] of P.QUICK_STYLES) {
        const b = button(label,() => { pick.style = id; for (const x of styles.children) x.setAttribute('aria-pressed',String(x.dataset.value === id)); });
        b.dataset.value = id; b.setAttribute('aria-pressed',String(pick.style === id)); styles.append(b);
      }
      section('Play for',styles);
      const needs = node('div','lab-needs qb-quick-needs');
      needs.setAttribute('role','group'); needs.setAttribute('aria-label','Counter');
      for (const [id,label,glyph] of ux.needs) {
        const b = ux.needButton(id,label,glyph,() => {
          pick.needs = pick.needs.includes(id) ? pick.needs.filter(x => x !== id) : [...pick.needs,id];
          b.setAttribute('aria-pressed',String(pick.needs.includes(id)));
        });
        b.setAttribute('aria-pressed',String(pick.needs.includes(id)));
        needs.append(b);
      }
      const counter = section('Counter',needs);
      const team = T?.team || [];
      if (team.length) {
        const vs = node('p','qb-quick-vs');
        vs.append(node('span','','Enemies'));
        team.forEach(id => { const f = T.face?.(id,'lab-im-face'); if (f) vs.append(f); });
        counter.append(vs);
      }
      const builds = P.builds(hero.id);
      if (builds.length) {
        const list = node('ul','qb-quick-builds');
        for (const build of builds) {
          const li = node('li','');
          const text = node('span','qb-quick-name');
          text.append(node('strong','',build.name),node('small','',build.items.length+' items'));
          li.append(text,command('Use',() => use(build.items,build.name),'','Use '+build.name));
          list.append(li);
        }
        section('Your builds',list);
      }
      // Switching builds always offers Undo, and an unsaved change on the Build tab comes back with it.
      function use(items,name) {
        const before = window.CompanionQuickBuy.plan(hero), draft = P.draft(hero.id);
        const put = (order,unsaved) => { const kept = window.CompanionQuickBuy.save(hero,order); P.setDraft(hero.id,unsaved); window.CompanionBuildPage?.render(); return kept; };
        const kept = put(items); d.close();
        window.dcToast?.({title:'Using '+name,...(kept ? {} : notKept),action:{label:'Undo',run:() => put(before,draft)}});
      }
      const make = () => {
        const {items} = P.quickBuild(hero,{style:pick.style,needs:pick.needs});
        const name = P.quickName(pick.style,pick.needs,team);
        return {items,name,kept:P.saveBuild(hero.id,name,items)};
      };
      footer.append(
        command('Cancel',() => d.close()),
        command('Save only',() => { const {name,kept} = make(); d.close(); window.CompanionBuildPage?.render(); window.dcToast?.(kept ? {title:'Saved '+name} : {title:name,...notKept}); }),
        command('Save and use',() => { const {items,name} = make(); use(items,name); },'','',true));
    },opener);
  }
})();
