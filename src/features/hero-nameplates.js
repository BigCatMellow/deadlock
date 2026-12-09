/* Original Valve name artwork for roster cards and hero headings.
   Uses the existing art registry, settings and offline export. */
(() => {
  'use strict';
  for (const hero of heroes) {
    artMap.set(artKey('nameplate', hero.name), ['../docs/wiki/art/hero-wordmarks/' + hero.id + '/name.webp']);
  }

  function decorate(node, hero) {
    if (!node || !hero || node.querySelector('.dc-name-image')) return;
    node.classList.add('dc-nameplate');
    let text = node.querySelector('.dc-name-text');
    if (!text) {
      text = document.createElement('span');
      text.className = 'dc-name-text';
      text.textContent = hero.name;
      node.replaceChildren(text);
    }
    const image = document.createElement('img');
    image.className = 'dc-name-image';
    image.alt = '';
    image.setAttribute('aria-hidden', 'true');
    image.dataset.art = artKey('nameplate', hero.name);
    image.dataset.fx = 'hero-nameplates';
    image.decoding = 'sync';
    // Keep the text fallback until the actual bitmap is decoded.
    image.addEventListener('load', async () => {
      image.classList.remove('dc-name-decoded');
      const source = image.currentSrc;
      try {
        await image.decode();
        if (image.currentSrc === source && image.complete && image.naturalWidth > 0) image.classList.add('dc-name-decoded');
      } catch { /* Existing loader or text fallback handles unavailable images. */ }
    });
    image.addEventListener('error', () => image.classList.remove('dc-name-decoded'));
    // Load these small labels eagerly; hidden routes are deferred by artRefresh.
    node.append(image);
  }

  function refresh() {
    for (const card of document.querySelectorAll('#heroGrid .ux-hero, #homeHeroes .ux-hero')) {
      const name = card.querySelector('.ux-card-name');
      const stage = card.querySelector('.ux-card-stage');
      // Give the lettering its own plate below the portrait's clipping layer.
      if (name && stage && name.parentElement === stage) stage.after(name);
      decorate(name, H.get(card.dataset.hero));
    }
    decorate(document.querySelector('#profileContent .profile-head h1'), currentHero);
    artRefresh();
  }
  // Watch only the roots replaced by existing renderers. Added artwork does not
  // trigger another render, and filtering/navigation never changes app state here.
  const observer = new MutationObserver(records => {
    if (records.some(r => [...r.addedNodes].some(n => n.nodeType === 1 && !n.matches('.dc-name-image')))) refresh();
  });
  for (const id of ['heroGrid', 'homeHeroes', 'profileContent']) {
    const root = document.getElementById(id);
    if (root) observer.observe(root, { childList: true });
  }
  refresh();
})();
