/* Item synergy from the item x ability research (src/data/item-combos.json, docs/item-ability-combos):
   which shop items pair with a build, which pairs clash, and which items an ability scales with.
   Data only: the Build tab (build-planner.js) and Abilities (prototype-ui.js) draw it with their own cards. */
(() => {
  'use strict';
  let data = null;
  // The offline page carries the data in #item-combos; the hosted page loads item-combos.js (deferred),
  // so callers re-draw on "companion-combos" when it arrives.
  function load() {
    if (data) return data;
    let found = window.CompanionItemCombos;
    if (!found) try { found = JSON.parse(document.getElementById('item-combos')?.textContent || 'null'); } catch (e) { found = null; }
    if (found?.items) data = found;
    return data;
  }
  const item = id => (typeof items !== 'undefined' ? items : []).find(i => i.id === id);
  let graph = null;
  function links() {
    if (!graph && load()) {
      graph = new Map();
      for (const [a, b, score] of data.links || []) {
        if (!graph.has(a)) graph.set(a, new Map());
        if (!graph.has(b)) graph.set(b, new Map());
        graph.get(a).set(b, score); graph.get(b).set(a, score);
      }
    }
    return graph;
  }

  // Shop items that work with what the build already has, best first: [{item, with: [items]}].
  // Skips items in the build, their components, and upgrades of them (those show as "Upgrades").
  // `build` is what is held after upgrades; `skip` (default: build) is everything already bought.
  function pairs(build, limit = 3, skip = build) {
    const g = links();
    if (!g) return [];
    const have = build.filter(Boolean), ids = new Set(skip.filter(Boolean).map(i => i.id));
    const near = new Set();
    for (const i of skip.filter(Boolean)) for (const c of i.components || []) near.add(c);
    const scored = new Map();
    for (const own of have) for (const [other, score] of g.get(own.id) || []) {
      const x = item(other);
      if (!x || ids.has(other) || near.has(other) || (x.components || []).some(c => ids.has(c)) || x.tier > 4) continue;
      const row = scored.get(other) || {item: x, score: 0, with: []};
      row.score += score; row.with.push([score, own]);
      scored.set(other, row);
    }
    return [...scored.values()].sort((a, b) => b.score - a.score || a.item.tier - b.item.tier).slice(0, limit)
      .map(row => ({item: row.item, with: row.with.sort((a, b) => b[0] - a[0]).map(w => w[1])}));
  }

  // Pairs in the build that work against each other: [{a, b, text}].
  function clashes(build) {
    if (!load()) return [];
    const out = [], ids = new Set(build.filter(Boolean).map(i => i.id));
    for (const a of build.filter(Boolean)) for (const [b, kind, text] of data.items[a.id]?.chains || []) {
      if (kind === 'clash' && ids.has(b) && !out.some(c => c.a.id === b && c.b.id === a.id)) out.push({a, b: item(b), text});
    }
    return out.filter(c => c.b);
  }

  // Items an ability scales with best: [{item, gain}] (gain is one word: Bigger, Longer, More often...).
  function scales(heroId, abilityId) {
    return (load()?.abilities?.[heroId]?.[abilityId] || []).map(([id, gain]) => ({item: item(id), gain})).filter(r => r.item);
  }

  // "Buy together": the best three-item set for the whole kit, the gun and each ability, with its biggest
  // gains: [{target, label, ability, items, gains, goal}]. target is 'kit', 'gun' or an ability ID.
  function bundles(hero) {
    return (load()?.bundles?.[hero.id] || []).map(([target, ids, gains, goal]) => {
      const ability = hero.abilities.find(a => a.id === target);
      return {target, ability, label: ability ? ability.name : target === 'gun' ? 'Gun' : 'Whole kit',
        items: ids.map(item).filter(Boolean), gains, goal};
    }).filter(b => b.items.length);
  }

  window.CompanionSynergy = {ready: () => !!load(), pairs, clashes, scales, bundles};
})();
