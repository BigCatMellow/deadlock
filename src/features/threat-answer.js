/* Builds tab: what to buy against the enemy team, at a glance.
   Tap the enemy heroes once; the biggest threat they bring and the item that answers it
   show as one card, with the other threats on one line underneath (tap one to make it the
   main answer). Built for a few seconds' glance during a match.

   The threats and answer items come from this guide's own data: the "Adapt to opponents"
   lists that used to be the Counters tab, and each hero's tags and build mix. They are a
   rule of thumb, not verified per-matchup advice; the rules are listed in
   docs/threat-answer.md. Match-build.js draws the section; this file holds the model,
   the saved team and the markup. */
(function (root) {
  'use strict';
  // Threat -> what answers it (first one not yet owned is suggested), in tie-break order.
  const THREATS = [
    { id: 'heal', name: 'Healing', color: '#82d5a0', why: 'Cuts their healing', items: ['Healbane', 'Toxic Bullets', 'Decay'] },
    { id: 'gun', name: 'Gunfire', color: '#efa64a', why: 'Take less gun damage', items: ['Bullet Resilience', 'Metal Skin'] },
    { id: 'spirit', name: 'Spirit', color: '#b495ed', why: 'Take less spirit damage', items: ['Spirit Resilience', 'Spellbreaker'] },
    { id: 'stun', name: 'Stuns', color: '#8fb6e8', why: 'Shake off stuns and disables', items: ['Dispel Magic', 'Unstoppable'] },
    { id: 'dive', name: 'Divers', color: '#7fd4c1', why: 'Get away when they jump you', items: ['Warp Stone', 'Extra Stamina'] }
  ];
  const TEAM_SIZE = 6;
  const STORE = 'deadlock-enemy-team-v1';
  // Which threats a hero brings, from their tags and build mix ([weapon, vitality, spirit] %).
  function heroThreats(h) {
    if (!h) return [];
    const tags = h?.tags || [], [weapon = 0, , spirit = 0] = h?.ratio || [];
    const out = [];
    // Healers, and heroes who live off their own healing (their versus advice says to cut it).
    if (tags.includes('Healing') || h.versus?.items?.some(([id]) => id === 'healbane')) out.push('heal');
    // Main damage type: whichever share is larger (both when even). Every hero deals damage,
    // so every hero counts once toward Gunfire or Spirit; hybrids no longer count twice.
    if (weapon >= spirit) out.push('gun');
    if (spirit >= weapon) out.push('spirit');
    if (tags.includes('Control')) out.push('stun');
    if (tags.includes('Assassin')) out.push('dive');
    return out;
  }
  // Rank the team's threats: most enemies first, then the fixed order above. A threat whose
  // answers are all owned is covered and drops out. `pin` moves one threat to the front.
  function analyse(team, lookupHero, owned, pin) {
    const has = name => owned.has(name);
    const rows = THREATS.map((t, order) => {
      const from = team.filter(id => heroThreats(lookupHero(id)).includes(t.id));
      const answer = t.items.find(n => !has(n)) || null;
      return { ...t, order, from, answer };
    }).filter(r => r.from.length && r.answer);
    rows.sort((a, b) => b.from.length - a.from.length || a.order - b.order);
    const i = rows.findIndex(r => r.id === pin);
    if (i > 0) rows.unshift(...rows.splice(i, 1));
    return rows;
  }
  function cleanTeam(value, valid) {
    const ids = Array.isArray(value) ? value : [];
    return [...new Set(ids.filter(id => typeof id === 'string' && valid(id)))].slice(0, TEAM_SIZE);
  }

  // Valve property glyphs; see docs/native-interface-assets.md for pinned provenance.
  const NATIVE_GLYPHS = {
  "heal": "<svg class=\"mb-native-glyph\" aria-hidden=\"true\" focusable=\"false\" width=\"24\" height=\"24\" viewBox=\"0 0 128 128\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path d=\"M92.0059 9C107.475 9.00022 120 22.237 120 38.6592C120 68.2957 85.5894 87.6846 66.6162 116.752C65.1163 119.062 62.8837 119.062 61.3838 116.752C42.4106 87.6846 8.00022 68.2957 8 38.6592C8 22.2808 20.5245 9.00022 35.9941 9C40.2312 9.02587 44.4049 10.0351 48.1855 11.9482C49.3884 12.5569 50.5406 13.2524 51.6343 14.0271C52.9137 14.9332 52.473 16.8509 51.0109 17.4168C37.5479 22.6271 28 35.6977 28 51C28 70.8823 44.1177 87 64 87C83.8823 87 100 70.8823 100 51C100 35.6974 90.4516 22.6267 76.9882 17.4167C75.5261 16.8509 75.0854 14.9333 76.3648 14.0273C77.4588 13.2526 78.6113 12.557 79.8145 11.9482C83.5951 10.0351 87.7688 9.02587 92.0059 9Z\" fill=\"currentColor\"/>\n<path d=\"M69 46H84V56H69V71H59V56H44V46H59V31H69V46Z\" fill=\"currentColor\"/>\n</svg>",
  "gun": "<svg class=\"mb-native-glyph\" aria-hidden=\"true\" focusable=\"false\" width=\"24\" height=\"24\" viewBox=\"0 0 128 128\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path d=\"M32.0027 9C40.8042 9 48.6533 13.3022 53.7875 20.0238H53.7766C57.1324 24.4142 58.5664 26.6091 59.9993 26.6084C61.4318 26.6078 62.8632 24.4129 66.2125 20.0238C71.3467 13.3022 79.1958 9 87.9973 9C103.466 9 116 22.2789 116 38.6558C116 38.7707 115.999 38.8854 115.998 39H4.00155C4.00052 38.8854 4 38.7707 4 38.6558C4 22.2789 16.5345 9 32.0027 9Z\" fill=\"currentColor\"/>\n<path d=\"M24.5608 79C27.3761 82.0873 30.3317 85.1748 33.3264 88.303C41.7966 97.1509 50.5788 106.325 57.3782 116.742C58.8889 119.051 61.1111 119.051 62.6218 116.742C69.4174 106.328 78.1987 97.1556 86.6692 88.3073C89.6652 85.1778 92.6222 82.0889 95.4388 79H24.5608Z\" fill=\"currentColor\"/>\n<path d=\"M123 59.0055C123 59.0055 117.403 49 100.88 49H75V69H100.88C117.413 69 123 58.9945 123 58.9945V59.0055Z\" fill=\"currentColor\"/>\n<path d=\"M67 57C68.1046 57 69 57.8954 69 59C69 60.1046 68.1046 61 67 61H7C5.89543 61 5 60.1046 5 59C5 57.8954 5.89543 57 7 57H67Z\" fill=\"currentColor\"/>\n</svg>",
  "spirit": "<svg class=\"mb-native-glyph\" aria-hidden=\"true\" focusable=\"false\" width=\"24\" height=\"24\" viewBox=\"0 0 128 128\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path fill-rule=\"evenodd\" clip-rule=\"evenodd\" d=\"M66.2532 6.37122C65.2804 4.54292 62.7195 4.54293 61.7471 6.37122L44.1015 39.5393C43.7322 40.233 43.0786 40.7202 42.3208 40.8656L6.09636 47.8197C4.0996 48.2031 3.30824 50.6996 4.70387 52.2131L30.0227 79.6659C30.5523 80.2401 30.8021 81.0281 30.7029 81.8119L25.9605 119.278C25.6991 121.343 27.7709 122.886 29.6061 121.993L62.8996 105.792C63.5958 105.453 64.4041 105.453 65.1007 105.792L98.3941 121.993C100.229 122.886 102.301 121.343 102.039 119.278L97.2971 81.8119C97.198 81.0281 97.4478 80.2401 97.9775 79.6659L123.296 52.2131C124.692 50.6996 123.9 48.2031 121.904 47.8197L85.6794 40.8656C84.9216 40.7202 84.2676 40.233 83.8987 39.5393L66.2532 6.37122ZM61.591 25.1546C62.4149 22.8569 65.585 22.8569 66.4088 25.1546L74.0468 46.4571C74.0262 46.6577 74.0427 46.8669 74.1027 47.0765L80.7174 70.2705C81.0437 71.4137 82.4267 71.8103 83.2841 71.0064L89.8403 64.8601C90.2444 64.4812 90.4268 63.9135 90.3212 63.3625L88.2169 52.3689H105.054C107.473 52.3689 108.549 55.4865 106.667 57.0454L88.2542 72.3055C88.002 72.3447 87.7539 72.4484 87.5329 72.6233L68.8712 87.3875C67.9513 88.1151 68.0948 89.5801 69.1376 90.1057L77.1093 94.1261C77.6011 94.3739 78.1829 94.3413 78.6453 94.0398L87.1338 88.5041L91.7117 104.982C92.3741 107.366 89.7479 109.28 87.7692 107.856L65.4784 91.817C65.1775 91.6009 64.8427 91.4579 64.4968 91.3885L49.094 80.6881C48.1185 80.0104 46.79 80.6347 46.6536 81.8342L45.6334 90.8129C45.5701 91.3705 45.7949 91.9218 46.2268 92.2674L53.6701 98.2257L40.3621 107.852C38.3884 109.28 35.7592 107.376 36.4112 104.992L43.1392 80.3897C43.1792 80.3161 43.2113 80.236 43.2337 80.1503L49.1451 57.6041C49.3367 56.8737 48.7365 56.1808 48.0061 56.2894L38.1921 57.7505C37.809 57.8078 37.4899 58.0808 37.3666 58.4569L34.247 67.9728L21.4828 57.6794C19.5888 56.152 20.607 53.0327 23.0163 52.9813L48.6012 52.4376C48.6776 52.4473 48.7558 52.4511 48.835 52.4491L69.3532 51.9036C70.4695 51.8738 71.1996 50.6927 70.7491 49.6451L67.0293 40.995C66.7781 40.411 66.2149 40.0346 65.5925 40.0346H56.256L61.591 25.1546Z\" fill=\"currentColor\"/>\n</svg>",
  "stun": "<svg class=\"mb-native-glyph\" aria-hidden=\"true\" focusable=\"false\" width=\"24\" height=\"24\" viewBox=\"0 0 128 128\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path d=\"M50.2793 105.034C50.2371 106.729 49.0917 107.304 47.2786 106.382C43.5171 104.472 39.7514 102.562 36.0787 100.491C34.4219 99.5566 33.1033 99.4932 31.4085 100.474C27.8795 102.515 24.2321 104.354 20.5763 106.158C19.7859 106.547 18.4884 106.83 17.8967 106.441C17.3684 106.095 17.2374 104.717 17.36 103.859C17.9686 99.6158 18.6575 95.3809 19.4521 91.1714C19.7183 89.7514 19.414 88.7582 18.3912 87.7861C15.2806 84.8234 12.1953 81.8353 9.19038 78.7754C8.57333 78.1499 7.79568 76.8144 8.04926 76.396C8.49303 75.6733 9.64683 75.1576 10.5766 75.0013C14.8073 74.2786 19.0801 73.8094 23.2938 73.0233C24.2744 72.8374 25.4324 71.9456 25.9184 71.0538C27.9006 67.4107 29.5996 63.6154 31.5268 59.9426C32.0044 59.034 32.9427 58.3704 33.6696 57.5928C34.4473 58.4 35.4616 59.0847 35.9646 60.0356C37.8326 63.5816 39.5823 67.1909 41.2729 70.8256C41.9364 72.2583 42.8662 72.9472 44.4469 73.1459C48.6353 73.67 52.8109 74.2955 56.9697 75.0013C57.8403 75.1492 59.066 75.6437 59.3196 76.2945C59.5563 76.8947 58.9096 78.1161 58.3095 78.7289C55.5031 81.5987 52.663 84.4388 49.6707 87.1099C48.0351 88.5722 47.6801 90.0557 48.1281 92.152C48.9353 95.9303 49.4552 99.7679 50.0934 103.58C50.1737 104.066 50.2202 104.556 50.2836 105.047L50.2793 105.034Z\" fill=\"currentColor\"/>\n<path d=\"M62.4899 21C72.5572 21.0803 81.999 23.4471 90.663 28.6582C93.4313 30.3234 93.6765 33.4552 91.1829 34.9555C89.6403 35.8853 88.2371 35.3782 86.8255 34.5498C79.2941 30.1375 71.116 28.0327 62.4308 28.1088C50.6645 28.2144 40.1408 31.7223 31.5486 40.0948C27.8927 43.6577 25.3484 47.901 23.9284 52.812C23.5015 54.2913 22.8802 55.5972 21.1812 55.9649C18.2735 56.5989 16.2617 54.287 17.0901 51.1426C18.4552 45.9484 20.9615 41.3289 24.4905 37.3012C33.2138 27.3396 44.4686 22.53 57.431 21.2578C59.1088 21.093 60.8036 21.0803 62.4942 21H62.4899Z\" fill=\"currentColor\"/>\n<path d=\"M96.1817 62.5384C96.5409 60.514 96.8832 58.3585 97.3186 56.2284C97.6271 54.7154 97.327 53.5616 96.0718 52.5134C94.508 51.2159 93.0964 49.7283 91.6763 48.2659C90.531 47.0868 90.7761 46.2964 92.4117 46.0048C94.6221 45.6118 96.8832 45.4723 99.0641 44.9651C99.9347 44.7622 100.915 44.0395 101.376 43.2746C102.53 41.3558 103.392 39.2637 104.419 37.2646C105.142 35.8572 105.957 35.946 106.65 37.2984C107.703 39.3609 108.624 41.4995 109.782 43.5028C110.167 44.1663 111.05 44.7834 111.807 44.944C114 45.4131 116.249 45.5991 118.459 45.9921C119.025 46.0936 119.816 46.4359 119.976 46.8628C120.116 47.2347 119.6 47.9701 119.211 48.3969C118.214 49.4831 117.229 50.6327 116.046 51.4822C113.742 53.139 113.146 55.1761 113.949 57.8387C114.372 59.2419 114.562 60.7253 114.752 62.1834C114.993 64.0304 114.452 64.4319 112.8 63.6162C110.911 62.6864 109.127 61.5114 107.174 60.7422C106.211 60.3661 104.854 60.3492 103.899 60.7295C101.887 61.5283 100.04 62.7371 98.0835 63.688C96.7226 64.3473 96.169 64.0008 96.1817 62.5384Z\" fill=\"currentColor\"/>\n<path d=\"M69.7293 100.519C67.6964 100.333 66.2171 99.1245 65.9804 97.2987C65.7311 95.3842 66.9018 93.8711 68.9981 93.4147C72.4975 92.6539 76.0773 92.1637 79.4795 91.0902C89.1242 88.0429 96.6936 82.3373 101.372 73.1449C102.501 70.9218 104.538 70.2287 106.427 71.2684C108.189 72.2405 108.671 74.2438 107.581 76.4035C101.562 88.305 91.5459 95.1179 79.0189 98.6216C75.9843 99.4711 72.8314 99.8937 69.7335 100.515L69.7293 100.519Z\" fill=\"currentColor\"/>\n</svg>",
  "dive": "<svg class=\"mb-native-glyph\" aria-hidden=\"true\" focusable=\"false\" width=\"24\" height=\"24\" viewBox=\"0 0 128 128\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path d=\"M92.4342 72.4711L128 34.3552L79.7256 2L67.9542 31.8506L21.9199 87.2257L45.6456 103.141L54.2856 96.9254L69.3485 118.989L94.1714 124.977L119.566 125L125.188 116.666L106.88 103.665L92.4342 72.4711Z\" fill=\"currentColor\"/>\n<path d=\"M57.3261 15.1835H13.2347C10.789 15.1835 8.82324 13.2253 8.82324 10.789C8.82324 8.35269 10.789 6.39453 13.2347 6.39453H57.3261C59.7718 6.39453 61.7375 8.35269 61.7375 10.789C61.7375 13.2253 59.7718 15.1835 57.3261 15.1835Z\" fill=\"currentColor\"/>\n<path d=\"M39.6797 41.5277H8.82256C6.37685 41.5277 4.41113 39.5696 4.41113 37.1333C4.41113 34.6969 6.37685 32.7388 8.82256 32.7388H39.6797C42.1254 32.7388 44.0911 34.6969 44.0911 37.1333C44.0911 39.5696 42.1254 41.5277 39.6797 41.5277Z\" fill=\"currentColor\"/>\n<path d=\"M17.6457 67.8944H4.41143C1.96571 67.8944 0 65.9363 0 63.5C0 61.0636 1.96571 59.1055 4.41143 59.1055H17.6457C20.0914 59.1055 22.0571 61.0636 22.0571 63.5C22.0571 65.9363 20.0914 67.8944 17.6457 67.8944Z\" fill=\"currentColor\"/>\n</svg>"
};

  if (typeof module === 'object' && module.exports) {
    module.exports = { THREATS, TEAM_SIZE, STORE, heroThreats, analyse, cleanTeam, NATIVE_GLYPHS };
    return;
  }

  for (const threat of THREATS) threat.items = threat.items.map(ref => findItem(ref)?.name).filter(Boolean);
  const doc = root.document;
  let team = [], pin = '';
  try {
    const raw = JSON.parse(root.localStorage.getItem(STORE) || '{}');
    team = cleanTeam(raw.team, id => typeof H !== 'undefined' && H.has(id));
    pin = typeof raw.pin === 'string' ? raw.pin : '';
  } catch {}
  const save = () => { try { root.localStorage.setItem(STORE, JSON.stringify({ team, pin })); } catch {} };
  const GLYPH = {
    heal: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
    gun: '<path d="M3 10h12l6 2-6 2H3z"/>',
    spirit: '<path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z"/>',
    stun: '<path d="M13 2L4 14h6l-2 8 9-12h-6z"/>',
    dive: '<path d="M4 6l6 6-6 6M11 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linejoin="round"/>'
  };
  const glyph = (id, size) => `<span class="mb-glyph-pair" style="--glyph-size:${size}px">${NATIVE_GLYPHS[id]}<svg class="mb-fallback-glyph" viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true" focusable="false">${GLYPH[id]}</svg></span>`;
  function el(tag, cls, text) { const n = doc.createElement(tag); if (cls) n.className = cls; n.dataset.fx = 'threat-answer'; if (text !== undefined) n.textContent = text; return n; }
  function face(id, cls) {
    const h = H.get(id), f = el('span', cls || 'mb-face');
    // Built copies use hash-verified minimap heads; direct source previews use the same local PNG.
    const key = 'hero-minimap:' + artNorm(h.name);
    if (!artMap.has(key)) artMap.set(key, ['../docs/wiki/art/game/heroes/' + h.id + '/minimap.png']);
    f.innerHTML = heroArt(h, false, false, 'hero-minimap');
    f.querySelectorAll('img[data-art]').forEach(img => artAttach(img));
    return f;
  }

  function enemyPicker(rerender) {
    // Enemy team: tap any face or + to pick the whole team at once (tap heroes on and off).
    const row = el('div', 'mb-team');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', 'Enemy team');
    // Heroes marked banned in the Team builder can't be on the enemy team.
    const banned = () => { try { const v = JSON.parse(root.localStorage.getItem('deadlock-banned-v1') || '[]'); return Array.isArray(v) ? v.filter(id => H.has(id)) : []; } catch { return []; } };
    const open = b => {
      if (typeof root.CompanionUX?.pickTeam !== 'function') return;
      root.CompanionUX.pickTeam(team, b, value => {
        team = cleanTeam(value, x => H.has(x));
        save(); rerender();
      }, { max: TEAM_SIZE, title: 'Enemy team', tone: 'enemy', banned: banned() });
    };
    team.forEach(id => {
      const b = el('button', 'mb-slot is-on'); b.type = 'button';
      b.append(face(id, 'mb-slot-face'));
      b.setAttribute('aria-label', 'Enemy: ' + H.get(id).name + '. How to play against them');
      b.title=H.get(id).name;
      // Tapping an enemy answers "how do I fight them?"; Edit changes the team.
      if (H.get(id).versus) b.dataset.versus = id; else b.addEventListener('click', () => open(b));
      row.append(b);
    });
    if (team.length < TEAM_SIZE) {
      const b = el('button', 'mb-slot'); b.type = 'button'; b.textContent = '+';
      b.setAttribute('aria-label', team.length ? 'Add enemy heroes' : 'Pick the enemy team');
      b.addEventListener('click', () => open(b));
      row.append(b);
    }
    // Count and Clear travel together, so a narrow screen never strands Clear on its own line.
    const meta = el('span', 'mb-team-meta');
    const label = el('span', 'mb-team-label', team.length+' / '+TEAM_SIZE+' enemies');
    meta.append(label);
    row.append(meta);
    if (team.length) {
      const edit = el('button', 'mb-team-clear mb-team-edit', 'Edit');
      edit.type = 'button';
      edit.setAttribute('aria-label', 'Edit the enemy team');
      edit.addEventListener('click', () => open(edit));
      meta.append(edit);
      const clear = el('button', 'mb-team-clear', 'Clear');
      clear.type = 'button';
      clear.setAttribute('aria-label', 'Clear the enemy team');
      clear.addEventListener('click', () => { team = []; pin = ''; save(); rerender(); });
      meta.append(clear);
    }
    return row;
  }

  function section(ctx) {
    const box = el('section', 'mb-threat');
    box.append(enemyPicker(ctx.rerender));
    const rows = team.length ? analyse(team, id => H.get(id), ctx.owned, pin) : [];
    if (!team.length) {
      const empty=el('div','lab-counter-empty');
      empty.append(el('p','mb-threat-hint','Pick the enemy team to see suggested counters.'));
      const pick=el('button','lab-counter-pick','Choose enemy heroes');pick.type='button';
      pick.addEventListener('click',()=>box.querySelector('.mb-slot')?.click());
      empty.append(pick);box.append(empty);return {node:box,answered:false};
    }
    if (!rows.length) {
      const known=analyse(team,id=>H.get(id),new Set(),pin);
      box.append(el('p','mb-threat-hint',known.length?'All suggested counter items are marked bought.':'No clear counter suggestion for this team.'));
      return {node:box,answered:false};
    }
    // The answer: biggest threat -> the item for it.
    const top = rows[0], answer = el('div', 'mb-answer');
    answer.style.setProperty('--threat', top.color);
    const threat = el('div', 'mb-threat-main');
    const ring = el('span', 'mb-threat-ring'); ring.innerHTML = glyph(top.id, 44);
    const what = el('div', 'mb-threat-what'); what.append(el('b', '', top.name));
    const src = el('span', 'mb-threat-src');
    top.from.forEach(id => {
      const hero=el('span','lab-threat-hero');
      hero.append(face(id,'mb-face'),el('span','lab-threat-name',H.get(id).name));
      src.append(hero);
    });
    src.setAttribute('aria-label', 'From ' + top.from.map(id => H.get(id).name).join(', '));
    what.append(src); threat.append(ring, what);
    const arrow = el('span', 'mb-threat-arrow', '→'); arrow.setAttribute('aria-hidden', 'true');
    const card = ctx.card(top.answer, top.why);
    card.classList.add('mb-answer-card');
    const response=el('div','lab-counter-response');
    response.append(el('div','lab-kicker','Buy if needed'),card);
    answer.append(threat, arrow, response);
    box.append(answer);
    // The other threats, one tap to make any of them the main answer.
    if (rows.length > 1) {
      const also = el('div', 'mb-also');
      also.setAttribute('role', 'group');
      also.setAttribute('aria-label', 'Other threats');
      also.append(el('span','lab-alternative-label','Other problems'))
      rows.slice(1).forEach(r => {
        const b = el('button', 'mb-also-item'); b.type = 'button';
        b.style.setProperty('--threat', r.color);
        b.setAttribute('aria-label', r.name + ' from ' + r.from.length + ': ' + r.answer + '. Show as main answer');
        const g = el('span', 'mb-also-glyph'); g.innerHTML = glyph(r.id, 18);
        const art = el('span', 'mb-also-art'); art.innerHTML = itemArt(I.get(r.answer));
        b.append(g, el('span', 'mb-also-name', r.name), el('span', 'mb-also-to', '→'), art, el('span', 'mb-also-item-name', r.answer));
        b.addEventListener('click', () => { pin = r.id; save(); ctx.rerender(); });
        also.append(b);
      });
      box.append(also);
    }
    return { node: box, answered: true, top: top.id };
  }

  root.CompanionThreats = {
    THREATS, heroThreats, section, enemyPicker,
    analyseTeam: () => analyse(team, id => H.get(id), new Set()),
    // In match: at most one live counter. A threat is handled once any of its answers is
    // bought (no nagging for the second answer) or the player chose "Not now".
    live(owned, skip = new Set()) {
      return this.ranked(owned, skip).find(r => !r.handled) || null;
    },
    // One ranking for every page (Team, Quick Buy, Build planner): same order, same answer,
    // and the same idea of "handled" (an answer bought, or "Not now" in this match).
    ranked(owned = new Set(), skip = new Set()) {
      if (!team.length) return [];
      return analyse(team, id => H.get(id), new Set(), pin)
        .map(r => ({ ...r, handled: r.items.some(n => owned.has(n)) || skip.has(r.id), answer: r.items.find(n => !owned.has(n)) || r.answer }));
    },
    face,
    icon(id) {
      const span = el('span','mb-also-glyph');
      span.innerHTML = glyph(id,22);
      return span;
    },
    get team() { return team.slice(); },
    setTeam(ids) { team = cleanTeam(ids, x => H.has(x)); save(); },
    clear() { team = []; pin = ''; save(); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
