(() => {
  'use strict';

  if (document.querySelector('[data-fx="scene-atmosphere"]')) return;

  function decoration(tag, kind) {
    const element = document.createElement(tag);
    element.dataset.fx = 'scene-' + kind;
    element.setAttribute('aria-hidden', 'true');
    return element;
  }

  function seed(text) {
    let value = 2166136261;
    for (const char of text) {
      value = Math.imul(value ^ char.charCodeAt(0), 16777619);
    }
    return value >>> 0;
  }

  function randomSequence(start) {
    let state = start;
    return () => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function artwork(kind, width, height, draw) {
    const canvas = decoration('canvas', kind);
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(canvas.width / width, canvas.height / height);
      draw(ctx);
    }
    return canvas;
  }

  function polygon(ctx, points) {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.closePath();
  }

  function circle(ctx, x, y, radius) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
  }

  function emblem(ctx, value, type, tint) {
    const sides = type === 'item' ? 4 : 3 + (value % 5);
    const color = tint || ['#ffd28e', '#82f0d9', '#dbadff', '#ff9e8c'][value % 4];
    const core = 13 + (value >>> 9) % 10;
    ctx.translate(48, 48);
    const backing = ctx.createRadialGradient(0, 0, 4, 0, 0, 42);
    backing.addColorStop(0, color + '66');
    backing.addColorStop(1, '#151a2b');
    ctx.fillStyle = backing;
    circle(ctx, 0, 0, 42);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.globalAlpha = .45;
    circle(ctx, 0, 0, 40);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.rotate((type === 'item' ? 0 : (value % 12) * Math.PI / 12) - Math.PI / 2);

    const tips = Array.from({ length: sides * 2 }, (_, index) => {
      const angle = index * Math.PI / sides;
      const radius = index % 2 ? core : 34;
      return [Math.cos(angle) * radius, Math.sin(angle) * radius];
    });
    polygon(ctx, tips);
    ctx.fillStyle = color;
    ctx.globalAlpha = .22;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.stroke();
    circle(ctx, 0, 0, 6);
    ctx.fill();
    for (let index = 0; index < sides; index += 1) {
      ctx.rotate(2 * Math.PI / sides);
      circle(ctx, 23, 0, 2);
      ctx.fill();
    }
  }

  function city(ctx) {
    const width = 720;
    const height = 380;
    const next = randomSequence(240618);
    const sky = ctx.createLinearGradient(0, 30, 0, height);
    sky.addColorStop(0, '#211b43');
    sky.addColorStop(.41, '#674260');
    sky.addColorStop(.72, '#327376');
    sky.addColorStop(1, '#162a2e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    const moon = ctx.createRadialGradient(490, 142, 14, 490, 142, 148);
    moon.addColorStop(0, '#fff0b6');
    moon.addColorStop(.43, '#ffab6c87');
    moon.addColorStop(1, '#d3b37800');
    ctx.fillStyle = moon;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#ffe0a0';
    circle(ctx, 490, 142, 48);
    ctx.fill();
    ctx.strokeStyle = '#e8ce916f';
    ctx.lineWidth = 1;
    for (const radius of [65, 84, 103]) {
      circle(ctx, 490, 142, radius);
      ctx.stroke();
    }
    ctx.fillStyle = '#f1d89eaa';
    for (let point = 0; point < 60; point += 1) {
      ctx.fillRect(next() * width, next() * 220, 1 + next(), 1 + next());
    }

    for (let row = 0; row < 3; row += 1) {
      const ground = 310 + row * 34;
      for (let x = 12 - row * 30; x < width; ) {
        const breadth = 18 + next() * 67;
        const roof = ground - 34 - next() * (row === 1 ? 126 : 84);
        ctx.fillStyle = ['#335356', '#223c43', '#13242d'][row];
        ctx.fillRect(x, roof, breadth, height - roof);
        if (next() < .7) {
          polygon(ctx, [[x - 4, roof], [x + breadth * .52, roof - 12 - next() * 31],
            [x + breadth + 4, roof]]);
          ctx.fill();
        }
        const windows = ['#ffcd70bf', '#ff8669aa', '#78ead4a3', '#cf9afa89'];
        ctx.fillStyle = windows[Math.floor(next() * windows.length)];
        for (let left = x + 7; left < x + breadth - 4; left += 11) {
          for (let top = roof + 9; top < ground - 7; top += 13) {
            if (next() < .48) ctx.fillRect(left, top, 3, 6);
          }
        }
        x += breadth + 3 + next() * 8;
      }
    }

    ctx.fillStyle = '#101d26';
    polygon(ctx, [[452, 380], [452, 294], [476, 294], [476, 195], [484, 183],
      [484, 161], [490, 147], [496, 161], [496, 183], [504, 195],
      [504, 294], [526, 294], [526, 380]]);
    ctx.fill();
    ctx.strokeStyle = '#e2c587';
    ctx.lineWidth = 2;
    circle(ctx, 490, 215, 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(490, 209);
    ctx.lineTo(490, 215);
    ctx.lineTo(495, 217);
    ctx.stroke();

    const horizon = ctx.createLinearGradient(0, 287, width, 354);
    horizon.addColorStop(0, '#71ded059');
    horizon.addColorStop(.62, '#f3bc7177');
    horizon.addColorStop(1, '#f3816c7a');
    ctx.strokeStyle = horizon;
    ctx.beginPath();
    ctx.moveTo(90, 312);
    ctx.quadraticCurveTo(410, 389, 720, 285);
    ctx.stroke();
  }

  function addOrbs(container, count, key) {
    const next = randomSequence(key);
    for (let index = 0; index < count; index += 1) {
      const orb = decoration('i', 'orb');
      orb.style.setProperty('--orb-x', (5 + next() * 90) + '%');
      orb.style.setProperty('--orb-y', (6 + next() * 70) + '%');
      orb.style.setProperty('--orb-size', (2 + next() * 3) + 'px');
      orb.style.setProperty('--orb-color', ['#f0cd82', '#7ce5d1', '#d4a3f4', '#f9a183'][index % 4]);
      orb.style.setProperty('--orb-time', (8 + next() * 11) + 's');
      orb.style.setProperty('--orb-delay', (-next() * 14) + 's');
      container.append(orb);
    }
  }

  const atmosphere = decoration('div', 'atmosphere');
  addOrbs(atmosphere, 10, 74);
  document.body.prepend(atmosphere);

  const banner = document.querySelector('.hero-banner');
  const scene = decoration('div', 'banner');
  if (banner) {
    scene.append(artwork('skyline', 720, 380, city));
    addOrbs(scene, 7, 20);
    banner.prepend(scene);

    // Anchor the two streams to the eye, even when the title changes size.
    const ritual = decoration('span', 'ritual');
    ritual.append(decoration('i', 'rays'), decoration('i', 'pulse'));
    for (const side of ['west', 'east']) {
      // Original crystal and crown seals. Their centres are the sources of the streams.
      const seal = decoration('span', 'seal');
      seal.dataset.patron = side === 'west' ? 'archmother' : 'hidden-king';
      const glyph = side === 'west' ?
        `<path d="M60 17 64 33 60 29 56 33ZM25 34 43 42 41 47ZM95 34 77 42 79 47Z
          M29 56 41 58 44 71ZM91 56 79 58 76 71Z"/>
        <g fill="none" stroke="currentColor" stroke-width="2">
          <path d="M48 77a24 24 0 1 1 24 0M39 69l21 25 21-25"/>
          <path d="M60 35 47 56 60 84 73 56Z"/></g>
        <path d="M60 40 58 56 51 56ZM60 78 62 58 69 58ZM62 41 69 56 62 54ZM58 76 51 58 58 60Z"/>` :
        `<path d="M60 20 65 31 60 38 55 31ZM26 30 33 35 32 42 26 38ZM94 30 87 35 88 42 94 38Z"/>
        <path d="M29 44 47 56 42 37 56 52 60 41 64 52 78 37 73 56 91 44 79 73
          Q60 63 41 73ZM37 54 43 68 55 65ZM83 54 77 68 65 65ZM60 52 55 59 60 65 65 59Z" fill-rule="evenodd"/>
        <path d="M41 76 Q60 66 79 76 L76 80 Q60 72 44 80ZM46 83 55 81 60 88 65 81 74 83 60 95Z"/>`;
      seal.innerHTML = `<svg viewBox="0 0 120 120" fill="currentColor" focusable="false">
        <g fill="none" stroke="currentColor">
          <circle cx="60" cy="60" r="53" stroke-dasharray="1 4.55"/>
          <circle cx="60" cy="60" r="48" stroke-width=".7"/>
          <path d="M60 4 116 60 60 116 4 60Z" opacity=".55"/>
        </g>
        <path d="M60 0 63 8 60 14 57 8ZM60 120 63 112 60 106 57 112ZM0 60 8 57 14 60 8 63ZM120 60 112 57 106 60 112 63Z"/>
        ${glyph}</svg>`;
      ritual.append(seal);
      const arc = decoration('span', side);
      const template = document.createElement('template');
      template.innerHTML = '<svg></svg>';
      const svg = template.content.firstElementChild;
      svg.setAttribute('viewBox', '0 0 600 300');
      svg.setAttribute('preserveAspectRatio', 'none');
      for (const curve of ['M0 150 C175 -35 400 105 600 150',
                           'M0 150 C175 350 310 15 600 150',
                           'M0 150 C230 100 260 245 600 150']) {
        const path = document.createElementNS(svg.namespaceURI, 'path');
        path.setAttribute('d', curve);
        path.setAttribute('pathLength', '1');
        svg.append(path);
      }
      arc.append(svg);
      ritual.append(arc);
    }
    banner.querySelector('.home-title-card')?.append(ritual);
    // Hand-drawn stepped capitals for the skyline. The h1 retains its accessible name.
    const welcome = banner.querySelector('.home-title-lead');
    if (welcome?.textContent.trim().toUpperCase() === 'WELCOME TO THE') {
      const strokes = {
        W:'M0 0L4 20L8 8L12 20L16 0', E:'M10 1H1V19H10M1 11H8',
        L:'M1 0V19H10', C:'M10 5V3L8 1H3L1 3V17L3 19H8L10 17V15',
        O:'M3 1H8L10 3V17L8 19H3L1 17V3Z', M:'M1 20V1L7 13L13 1V20',
        T:'M0 1H12M6 1V20', H:'M1 0V20M10 0V20M1 12H10'
      };
      let x = 2;
      const paths = Array.from('WELCOME TO THE', ch => {
        if (ch === ' ') { x += 10; return ''; }
        const offset = x;
        x += ({W:22,M:20,T:18})[ch] || 17;
        return '<path transform="translate('+offset+' 2)" d="'+strokes[ch]+'"/>';
      });
      welcome.innerHTML = '<svg aria-hidden="true" viewBox="0 0 '+(x-4)+' 24" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linejoin="bevel"><title>Welcome to the</title>'+paths.join('')+'</svg>';
    }
    // The heading keeps its accessible label and plain text spacing.
    const title = banner.querySelector('.home-title-main');
    if (title) {
      // Drawn letters replace the text only once their picture has loaded.
      const lettering = typeof artEmbedded === 'object' && artEmbedded['banner:letters'];
      // Browsers can load a local PNG as an image but block it as a CSS mask.
      const canMask = location.protocol !== 'file:' || String(lettering).startsWith('data:');
      if (canMask && lettering && title.textContent === 'Cursed Apple') {
        const sprite = new Image();
        sprite.onload = () => {
          title.style.setProperty('--title-art', `url("${lettering}")`);
          title.toggleAttribute('data-outlined', true);
        };
        sprite.src = lettering;
      }
      const letters = Array.from(title.textContent);
      const split = letters.indexOf(" ");
      title.replaceChildren(...letters.map((letter, i) => {
        if (letter === ' ') return document.createTextNode(letter);
        const glyph = document.createElement('span');
        glyph.className = i < split ? 'apple-blue' : 'apple-amber';
        glyph.textContent = letter;
        glyph.style.setProperty('--beat', Math.abs(i - (letters.length-1)/2));
        return glyph;
      }));
    }
    addOrbs(scene, 16, 413);
  }

  const wordmark = document.querySelector('.wordmark');
  wordmark?.prepend(artwork('brand', 96, 96, ctx => emblem(ctx, 21, 'brand', '#f2c17b')));

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function syncAnimation() {
    const paused = document.hidden || reducedMotion.matches || document.documentElement.classList.contains('companion-reduce-motion');
    atmosphere.toggleAttribute('data-scene-paused', paused);
    scene.toggleAttribute('data-scene-paused', paused || banner?.closest('[hidden]') != null);
  }
  reducedMotion.addEventListener('change', syncAnimation);
  document.addEventListener('visibilitychange', syncAnimation);
  window.addEventListener('hashchange', syncAnimation);
  window.addEventListener('companion-motion-change', syncAnimation);
  syncAnimation();

  const fallbackSelector = '.hero-art .art-fallback, .item-art .art-fallback';
  const headingSelector = '.page:not(#home) h1';

  function addSigil(fallback) {
    if (fallback.querySelector('[data-fx="scene-sigil"]')) return;
    const key = fallback.parentElement.querySelector('img[data-art]')?.dataset.art;
    if (!key) return;
    const type = key.startsWith('item:') ? 'item' : 'hero';
    const itemColors = { orange: '#ffbd75', green: '#a0ec9b', purple: '#d5a7ff' };
    const family = Object.keys(itemColors).find(color => fallback.parentElement.classList.contains(color));
    fallback.append(artwork('sigil', 96, 96, ctx => emblem(ctx, seed(key), type, itemColors[family])));
  }

  function addTitle(heading) {
    if (heading.querySelector('[data-fx="scene-title"]')) return;
    const key = heading.closest('.page').id;
    heading.prepend(artwork('title', 96, 96, ctx => emblem(ctx, seed(key), 'title')));
  }

  const catalogNode = document.getElementById('data');
  const catalog = catalogNode ? JSON.parse(catalogNode.textContent) : { heroes: [], items: [] };
  const heroIndex = new Map(catalog.heroes.map(hero => [hero.id, hero]));
  const itemIndex = new Map(catalog.items.map(item => [item.name, item]));
  const roleStyles = {
    Control: ['control', 'Crowd control'],
    Support: ['support', 'Support'],
    Healing: ['support', 'Healer'],
    Mobility: ['mobility', 'Mobility'],
    Assassin: ['assassin', 'Assassin'],
    'Tank / brawler': ['brawler', 'Brawler'],
    'Area damage': ['area', 'Area damage'],
    Precision: ['precision', 'Precision'],
    Gunplay: ['gunplay', 'Gunplay'],
    'Trick shots': ['trick', 'Trick shots']
  };
  // The bundled role descriptions clarify which trait leads for these hybrids.
  const leadTraits = {
    baba: 'Area damage', billy: 'Tank / brawler', 'grey-talon': 'Precision',
    mcginnis: 'Control',
    pocket: 'Assassin', seven: 'Area damage', shiv: 'Tank / brawler',
    silver: 'Tank / brawler', vindicta: 'Precision', victor: 'Tank / brawler',
    wraith: 'Gunplay', yamato: 'Assassin'
  };
  const cardSelector = '.tile, .profile-head';
  const toolStyles = {
    heroes: 'gunplay', items: 'support', draft: 'area',
    compare: 'control', tracker: 'mobility', learn: 'precision'
  };

  function showRoles(parent, roles) {
    const row = document.createElement('div');
    row.dataset.fx = 'scene-roles';
    for (const [kind, label, trait] of roles) {
      const badge = document.createElement('button');
      badge.type = 'button';
      badge.dataset.tag = trait;
      badge.dataset.fx = 'scene-role';
      badge.dataset.sceneKind = kind;
      badge.textContent = label;
      row.append(badge);
    }
    parent.append(row);
  }

  const wallpaper = decoration('canvas', 'wallpaper');
  document.body.prepend(wallpaper);
  let wallpaperKey = null;

  function paintWallpaper(ink, key) {
    const width = 1440;
    const height = 1000;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    wallpaper.width = Math.round(width * density);
    wallpaper.height = Math.round(height * density);
    const ctx = wallpaper.getContext('2d');
    if (!ctx) return;
    ctx.scale(wallpaper.width / width, wallpaper.height / height);

    // No character portrait here (bigboss): a calm dusk sky, role-tinted glow and the
    // city skyline along the bottom, drawn at its true proportions.
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#120f22');
    sky.addColorStop(.55, '#1d1a38');
    sky.addColorStop(1, '#211b43');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    const next = randomSequence(seed(key));
    ctx.fillStyle = '#f1d89e';
    for (let i = 0; i < 90; i += 1) {
      ctx.globalAlpha = .15 + next() * .45;
      ctx.fillRect(next() * width, next() * height * .55, 1 + next() * 1.2, 1 + next() * 1.2);
    }
    ctx.globalAlpha = 1;
    for (const [x, y, r, a] of [[.78, .22, .55, '55'], [.18, .1, .4, '30']]) {
      const glow = ctx.createRadialGradient(width * x, height * y, 0, width * x, height * y, width * r);
      glow.addColorStop(0, ink + a);
      glow.addColorStop(1, ink + '00');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
    }
    // Skyline on its own layer, faded out at the top so there is no seam.
    const layer = document.createElement('canvas');
    layer.width = 720; layer.height = 380;
    const lc = layer.getContext('2d');
    if (lc) {
      city(lc);
      lc.globalCompositeOperation = 'destination-in';
      const mask = lc.createLinearGradient(0, 0, 0, 380);
      mask.addColorStop(0, '#0000');
      mask.addColorStop(.45, '#000a');
      mask.addColorStop(1, '#000');
      lc.fillStyle = mask;
      lc.fillRect(0, 0, 720, 380);
      ctx.globalAlpha = .6;
      ctx.drawImage(layer, 0, height - 760, width, 760);
      ctx.globalAlpha = 1;
    }

    const veil = ctx.createLinearGradient(0, 0, width, 0);
    veil.addColorStop(0, '#151528d9');
    veil.addColorStop(.32, '#171b30a3');
    veil.addColorStop(.69, '#19172f00');
    veil.addColorStop(1, '#19172f39');
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, width, height);
  }

  function setWallpaper(card, key) {
    if (wallpaperKey === key) return;
    const ink = getComputedStyle(card).getPropertyValue('--role-ink').trim();
    if (!/^#[0-9a-f]{6}$/i.test(ink)) return;
    wallpaperKey = key;
    paintWallpaper(ink, key);
  }

  function enhanceCard(card) {
    if (card.querySelector('[data-fx="scene-roles"]')) return;
    const id = card.querySelector('[data-star]')?.dataset.star;
    const hero = heroIndex.get(id);
    if (hero) {
      const lead = leadTraits[id] || hero.tags[0];
      const roles = [...new Set([lead, ...hero.tags])].filter(trait => roleStyles[trait]).map(trait => [...roleStyles[trait], trait]);
      const primary = roles[0];
      if (!primary) return;
      card.dataset.sceneKind = primary[0];
      const secondary = roles.find(role => role[0] !== primary[0]);
      const labelHost = card.querySelector('.tiletitle > div:last-child') ||
        card.querySelector('h1')?.parentElement;
      if (labelHost && !card.classList.contains('profile-head')) showRoles(labelHost, secondary ? [primary, secondary] : [primary]);
      if (card.classList.contains('profile-head')) setWallpaper(card, id);
      return;
    }
    const item = itemIndex.get(card.querySelector('.openitem[data-item]')?.dataset.item);
    if (item) {
      const family = { Orange: 'gunplay', Green: 'support', Purple: 'control' }[item.color];
      if (family) {
        card.dataset.sceneKind = family;
        card.dataset.sceneTier = item.tier;
      }
      return;
    }
    const tool = toolStyles[card.querySelector('[data-go]')?.dataset.go];
    if (tool) card.dataset.sceneKind = tool;
  }

  function enhance(root) {
    if (root.matches?.(cardSelector)) enhanceCard(root);
    root.querySelectorAll(cardSelector).forEach(enhanceCard);
    if (root.matches?.(fallbackSelector)) addSigil(root);
    if (root.matches?.(headingSelector)) addTitle(root);
    root.querySelectorAll(fallbackSelector).forEach(addSigil);
    root.querySelectorAll(headingSelector).forEach(addTitle);
  }

  enhance(document.body);
  new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (!node.hasAttribute('data-fx')) enhance(node);
        // Feature-built pages (Build planner, Playtests) mark their nodes data-fx; their page
        // title still gets the same emblem as every other page.
        else if (!node.dataset.fx.startsWith('scene')) {
          if (node.matches(headingSelector)) addTitle(node);
          node.querySelectorAll(headingSelector).forEach(addTitle);
        }
      }
    }
  }).observe(document.body, { childList: true, subtree: true });
})();

