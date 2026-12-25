/* Build planner, on each hero's page (#hero/<id>/planner, the "Build" tab; owner decision 2026-12-16).
   Build the list from the shop and save it: saving makes it that hero's Quick Buy (the next tab).
   The hero page's own header names the hero, so the planner has no title or hero picker of its own.
   The planner itself is build-planner.js; Quick Buy storage stays in match-build.js.
   Old #builder/<id> links are sent here by route() in index.html. */
(() => {
  'use strict';
  const host = () => document.getElementById('builder');
  let saved = '';
  let fresh = ''; // hero whose planner should open on the current Quick Buy (from "Edit order")
  let mounted = null;

  function node(tag, cls = '', text) {
    const el = document.createElement(tag);
    el.className = cls;
    el.dataset.fx = 'build-page';
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function render() {
    const box = host();
    if (!box || typeof currentHero === 'undefined' || !currentHero || profileTab !== 'planner') return;
    const hero = currentHero;
    const parts = [];
    if (saved === hero.id) {
      const note = node('p', 'lab-bp-saved');
      note.setAttribute('role', 'status');
      note.append('✓ Saved. This is now ' + hero.name + '’s Quick Buy.');
      parts.push(note);
    }
    const qb = window.CompanionQuickBuy, planner = window.CompanionBuildPlanner;
    const root = node('div', 'qb-root lab-bp-root');
    if (qb && planner) {
      root.append(planner.render({
        hero, plan: qb.plan(hero), command: qb.command, bonus: qb.bonus, fresh: fresh === hero.id,
        apply(order) { qb.save(hero, order); saved = hero.id; render(); host()?.querySelector('.lab-bp-saved')?.scrollIntoView({ block: 'nearest' }); }
      }));
    } else root.append(node('p', 'muted', 'The planner did not load.'));
    fresh = '';
    parts.push(root);
    mounted = box;
    box.replaceChildren(...parts);
    artRefresh();
  }

  function mount() {
    const box = host();
    // The planner uses shared parts (shop tiles, pickers) from scripts that load later: wait for load.
    if (!box || box === mounted || document.readyState !== 'complete') return;
    render();
  }

  let last = '';
  function sync() {
    let hash = location.hash.slice(1);
    // hero/<id>/planner/queue: open once on the live Quick Buy order, then drop the suffix.
    const q = /^hero\/([^/]+)\/planner\/queue$/.exec(hash);
    if (q) {
      fresh = q[1];
      hash = 'hero/' + fresh + '/planner';
      mounted = null;
      location.replace('#' + hash); // (window.history is shadowed by the app's history() view)
      return;
    }
    if (hash !== last) saved = '';
    last = hash;
    mount();
  }
  const target = document.getElementById('profileContent');
  if (target) new MutationObserver(mount).observe(target, { childList: true, subtree: true });
  window.addEventListener('hashchange', () => setTimeout(sync));
  if (document.readyState === 'complete') sync(); else window.addEventListener('load', sync, { once: true });
  window.CompanionBuildPage = { render };
})();
