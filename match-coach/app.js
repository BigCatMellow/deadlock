// Match Coach: one thing to work on, from a player's own recent matches. Data: api.deadlock-api.com, asked only when the player presses a button.
(() => {
  const API = 'https://api.deadlock-api.com/v1/', HEROES = {"1":["Infernus","inferno"],"2":["Seven","gigawatt"],"3":["Vindicta","hornet"],"4":["Lady Geist","ghost"],"6":["Abrams","atlas"],"7":["Wraith","wraith"],"8":["McGinnis","forge"],"10":["Paradox","chrono"],"11":["Dynamo","dynamo"],"12":["Kelvin","kelvin"],"13":["Haze","haze"],"14":["Holliday","astro"],"15":["Bebop","bebop"],"16":["Calico","nano"],"17":["Grey Talon","orion"],"18":["Mo & Krill","krill"],"19":["Shiv","shiv"],"20":["Ivy","tengu"],"25":["Warden","warden"],"27":["Yamato","yamato"],"31":["Lash","lash"],"35":["Viscous","viscous"],"50":["Pocket","synth"],"52":["Mirage","mirage"],"58":["Vyper","viper"],"60":["Sinclair","magician"],"63":["Mina","vampirebat"],"64":["Drifter","drifter"],"65":["Venator","priest"],"66":["Victor","frank"],"67":["Paige","bookworm"],"69":["The Doorman","doorman"],"72":["Billy","punkgoat"],"76":["Graves","necro"],"77":["Apollo","fencer"],"78":["Deadman Danny","deadpack"],"79":["Rem","familiar"],"80":["Silver","werewolf"],"81":["Celeste","unicorn"],"84":["Rat King","ratking"],"85":["Solomon","chessmaster"],"87":["Nurse Harrow","nurse"]};
  const MATCHES = 20, FEWEST = 5, CLEAR = 0.25; // CLEAR: how far from average, in spreads of single matches, before we call it. A guess.
  const APP = 'https://github.com/BigCatMellow/deadlock/releases/latest';
  // per: counted per match of normal length, so long matches don't look better. low: fewer is better.
  const SKILLS = [
    { k: 'denies', n: 'Denies', per: 1, f: 1, unit: 'denies a match', bad: 'Deny more enemy orbs', good: 'You deny a lot of orbs', tip: "Enemy soldiers' orbs can be shot too. Get on the orb early and shoot the moment it lights up.", go: ['Play Orb timing', '../aim-coach/?drill=orbtime'] },
    { k: 'last_hits', n: 'Last hits', per: 1, f: 0, unit: 'last hits a match', bad: 'Get more last hits', good: 'You get a lot of last hits', tip: 'Watch the health of the soldiers in your lane. Shoot the one that is nearly dead, then its orb.', go: ['Play Orb lane', '../aim-coach/?drill=lane'] },
    { k: 'accuracy', n: 'Shots that hit', pct: 1, unit: 'of shots hit', bad: 'Hit more of your shots', good: 'Your shots hit', tip: 'Follow the enemy with your crosshair first, then shoot in short bursts.', go: ['Play Duel strafe', '../aim-coach/?drill=strafe'] },
    { k: 'crit_shot_rate', n: 'Headshots', pct: 1, unit: 'of hits are headshots', bad: 'Hit more heads', good: 'You hit a lot of heads', tip: 'Keep your crosshair at head height, also when nobody is there yet.', go: ['Play Head line', '../aim-coach/?drill=headline'] },
    { k: 'deaths', n: 'Deaths', per: 1, low: 1, f: 1, unit: 'deaths a match', bad: 'Die less often', good: 'You are hard to kill', tip: "Leave the fight sooner. If you can't see where the enemies are, step back.", go: ['Get the Practice app to train escapes', APP] }
  ];
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const show = (s, v) => (s.pct ? Math.round(v * 100) + '%' : v.toFixed(s.f));
  const say = t => { $('msg').textContent = t || ''; $('msg').hidden = !t; };
  class Told extends Error {}
  let turn = 0; // a newer search wins over an older, slower one

  async function get(path, q) {
    const u = new URL(path, API); for (const [k, v] of Object.entries(q || {})) u.searchParams.set(k, v);
    let r; try { r = await fetch(u, { signal: AbortSignal.timeout(40000), referrerPolicy: 'no-referrer' }); } catch (e) { throw new Told("Can't reach the match database. Check your internet and try again."); }
    if ([429, 503, 504].includes(r.status)) { const s = +r.headers.get('retry-after'); throw new Told(`The match database is busy. Try again ${s ? `in ${s < 90 ? s + ' seconds' : Math.ceil(s / 60) + ' minutes'}` : 'in a minute'}.`); }
    if (r.status === 404) return [];
    if (!r.ok) throw new Told('The match database gave an error. Try again later.');
    return r.json();
  }
  // A player number, a 17-digit Steam number, or a profile link holding one. Otherwise null: it is a name.
  function numberIn(t) {
    const long = t.match(/(?:^|\/profiles\/)(7656119\d{10})(?:\/|$)/); if (long) return Number(BigInt(long[1]) - 76561197960265728n);
    return /^\d{5,10}$/.test(t) ? +t : null;
  }

  // Compare per hero, so a hero who never denies doesn't count against you. mine, all: {bucket: hero, ...}; played: {hero: matches}.
  function judge(mine, all, played) {
    return SKILLS.map(s => {
      let n = 0, gap = 0, you = 0, they = 0;
      for (const m of mine) {
        const a = all.find(x => x.bucket === m.bucket), w = played[m.bucket] || 0, me = m[s.k], them = a && a[s.k]; if (!w || !me || !them || !(them.std > 0)) continue;
        const long = x => x.net_worth.avg / x.net_worth_per_min.avg, v = s.per ? me.avg * long(a) / long(m) : me.avg; if (!isFinite(v)) continue;
        n += w; gap += w * (v - them.avg) / them.std; you += w * v; they += w * them.avg;
      }
      return n ? { s, gap: gap / n * (s.low ? -1 : 1), you: you / n, they: they / n } : null;
    }).filter(Boolean).sort((a, b) => a.gap - b.gap);
  }

  const nums = r => `<div class="nums"><div><b>${show(r.s, r.you)}</b>you</div><div><b>${show(r.s, r.they)}</b>average player</div></div><p class="small">${r.s.unit}</p>`;
  function draw(who, list, n, main) {
    const bad = list[0].gap < -CLEAR ? list[0] : null, top = list[list.length - 1], good = top.gap > CLEAR ? top : null, H = HEROES[main] || ['', ''];
    const row = r => `<tr><td>${r.s.n}</td><td>${show(r.s, r.you)}</td><td>${show(r.s, r.they)}</td><td style="color:var(--${r.gap > CLEAR ? 'green' : r.gap < -CLEAR ? 'orange' : 'dim'})">${r.gap > CLEAR ? 'Better' : r.gap < -CLEAR ? 'Work on it' : 'About the same'}</td></tr>`;
    $('out').innerHTML = `<div class="who">${H[1] ? `<img src="../aim-coach/assets/plates/${H[1]}.jpg" alt="">` : ''}<div><h2>${esc(who.name)}</h2><p class="small">Last ${n} matches against real players${H[0] ? `, mostly ${esc(H[0])}` : ''}</p></div><button class="ghost" id="again">Refresh</button><button class="ghost" id="forget" style="margin:0">Forget me</button></div>
      <div class="card" id="bad" style="--c:var(--orange)"><span class="tag">Work on this</span>${bad ? `<h3>${bad.s.bad}</h3>${nums(bad)}<p>${bad.s.tip}</p><a class="go" href="${bad.s.go[1]}">${bad.s.go[0]}</a>` : '<h3>No clear weak spot</h3><p>You are about average or better at everything here. A full training session will find smaller things.</p><a class="go" href="../aim-coach/">Open the aim trainer</a>'}</div>
      ${good ? `<div class="card" id="good" style="--c:var(--green)"><span class="tag">You're good at this</span><h3>${good.s.good}</h3>${nums(good)}</div>` : ''}
      <details><summary>All numbers</summary><table><tr><th></th><th>You</th><th>Average</th><th></th></tr>${list.slice().reverse().map(row).join('')}</table><p class="small" style="margin-top:10px">Average: everyone who played the same heroes in the last 30 days, at every rank. Counts are adjusted for match length.</p></details>`;
    $('out').hidden = false;
    $('again').onclick = () => look(who);
    $('forget').onclick = () => { try { localStorage.removeItem('dmc.me'); } catch (e) {} turn++; $('out').hidden = true; $('people').innerHTML = ''; $('q').value = ''; say('Forgotten.'); $('q').focus(); };
  }

  async function run(text, job) {
    const t = ++turn; say(text); $('people').innerHTML = ''; $('out').hidden = true;
    try { await job(() => t === turn); } catch (e) { if (t === turn) say(e instanceof Told ? e.message : 'Something went wrong. Try again.'); if (!(e instanceof Told)) console.error(e); }
  }
  const look = who => run('Reading your matches. This can take a few seconds.', async fresh => {
    const all = await get(`players/${who.id}/match-history`); if (!fresh()) return;
    const ms = all.filter(m => m.game_mode === 1 && (m.match_mode === 1 || m.match_mode === 4) && HEROES[m.hero_id]).sort((a, b) => b.start_time - a.start_time).slice(0, MATCHES);
    if (ms.length < FEWEST) return say(`${ms.length ? `Only ${ms.length} match${ms.length > 1 ? 'es' : ''}` : 'No matches'} against real players found for ${who.name}. It needs at least ${FEWEST}. Bot matches don't count.`);
    const played = {}; for (const m of ms) played[m.hero_id] = (played[m.hero_id] || 0) + 1;
    const q = { bucket: 'hero', hero_ids: Object.keys(played).join(','), match_mode: 'unranked,ranked' }, ids = ms.map(m => m.match_id);
    const [mine, them] = await Promise.all([get('analytics/player-stats/metrics', { ...q, account_ids: who.id, min_match_id: Math.min(...ids), max_match_id: Math.max(...ids), min_unix_timestamp: ms[ms.length - 1].start_time - 60 }), get('analytics/player-stats/metrics', q)]);
    if (!fresh()) return;
    const list = judge(mine, them, played); if (!list.length) return say('Your matches are there, but without the numbers this page needs. Try again tomorrow.');
    try { localStorage.setItem('dmc.me', JSON.stringify({ id: who.id, name: who.name })); } catch (e) {}
    say(''); draw(who, list, ms.length, Object.keys(played).sort((a, b) => played[b] - played[a])[0]);
  });
  $('find').onsubmit = e => {
    e.preventDefault(); const t = $('q').value.trim(); if (!t) return;
    const id = numberIn(t); if (id) return look({ id, name: `Player ${id}` });
    run('Looking for you.', async fresh => {
      const found = await get('players/steam-search', { search_query: t, limit: 12, min_matches_played_last_30d: 1 }); if (!fresh()) return;
      if (!found.length) return say('Nobody found with that name who played in the last 30 days. Check the spelling, or paste your Steam profile link if it has a long number in it.');
      say('Which one is you?');
      $('people').innerHTML = found.map((p, i) => `<button class="ghost" data-i="${i}"><img src="${/^https:/.test(p.avatarmedium) ? esc(p.avatarmedium) : ''}" alt="" referrerpolicy="no-referrer"><span><b>${esc(p.personaname)}</b><span class="small">${+p.matches_played_last_30d || 0} matches this month</span></span></button>`).join('');
      for (const b of $('people').children) b.onclick = () => { const p = found[b.dataset.i]; look({ id: +p.account_id, name: String(p.personaname) }); };
    });
  };
  // Came before: offer the same player, but ask the database nothing until they press the button.
  try { const me = JSON.parse(localStorage.getItem('dmc.me')); if (me && Number.isInteger(me.id)) { $('people').innerHTML = `<button id="same">Show my matches: ${esc(me.name)}</button>`; $('same').onclick = () => look({ id: me.id, name: String(me.name) }); } } catch (e) {}
})();
