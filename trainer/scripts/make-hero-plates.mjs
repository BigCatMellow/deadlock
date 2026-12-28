// The medium hero name plates of the companion site (its hero pickers), as pictures for the launcher window.
// The site draws them from layers with its own code (CompanionUX.heroPlate), so this opens the site in Edge, unseen, and takes a picture of each.
// Usage: node scripts/make-hero-plates.mjs <folder with the site's index.html>   (dist/web of the `deadlock` repo; use its main branch)
// Writes assets/hero-plates/<Id>.jpg, by the names in assets/heroes.csv. The name logos are larger than on the site, as the plates are shown smaller.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, 'assets', 'hero-plates');
const page = pathToFileURL(path.resolve(process.argv[2], 'index.html')).href, sleep = ms => new Promise(r => setTimeout(r, ms));
const ids = Object.fromEntries(fs.readFileSync(path.join(root, 'assets', 'heroes.csv'), 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).map(l => l.split(',').reverse()));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'hero-plates-')), port = 9377;
const edge = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', '--disable-gpu', '--no-first-run', '--allow-file-access-from-files', '--hide-scrollbars',
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', page], { stdio: 'ignore' });

const draw = `(() => {
  const css = document.createElement('style'), box = document.createElement('div');
  box.id = 'plates'; box.className = 'ux-hero-picker';
  css.textContent = 'body>*:not(#plates){display:none!important}#plates{display:block!important;position:fixed;inset:0;z-index:999999;background:#000}'
    + '#plates .lab-plate{position:absolute!important;width:320px!important;height:108px!important;min-height:0!important;margin:0!important;padding:0 0 0 14px!important;border:0!important;border-radius:0!important;box-shadow:none!important;transition:none!important;animation:none!important}'
    + '#plates .dc-stickers{display:none!important}#plates .lab-plate>.lab-plate-mark{height:auto!important;width:auto!important;max-height:62px!important;max-width:142px!important;min-width:0;transform-origin:left center}';
  document.head.append(css); document.body.append(box);
  return JSON.stringify(heroes.map((h, i) => {
    const b = document.createElement('button');
    b.className = 'ux-team-pick'; b.innerHTML = heroArt(h) + '<span></span>'; b.lastChild.textContent = h.name;
    b.style.left = i % 4 * 320 + 'px'; b.style.top = Math.floor(i / 4) * 108 + 'px';
    box.append(b); CompanionUX.heroPlate(b, h.id); return h.name;
  }));
})()`;

try {
  let tab;
  for (let i = 0; i < 60 && !tab; i++) { await sleep(300); try { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page' && t.url.startsWith('file:')); } catch { } }
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let n = 0; const waiting = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); waiting[d.id]?.(d.result); };
  const call = (method, params = {}) => new Promise(r => { waiting[++n] = r; ws.send(JSON.stringify({ id: n, method, params })); });
  const run = async expression => (await call('Runtime.evaluate', { expression })).result?.value;
  for (let i = 0; i < 40 && !await run('!!(window.CompanionUX?.heroPlate && window.CompanionHeroIntro?.layers)'); i++) await sleep(300);
  await call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1400, deviceScaleFactor: 1.5, mobile: false });
  const names = JSON.parse(await run(draw));
  let ready = 0;
  for (let i = 0; i < 80 && ready < names.length; i++) { await sleep(500); ready = await run(`[...document.querySelectorAll('#plates .has-mark')].filter(b => [...b.querySelectorAll('.lab-plate-mark,.lab-plate-closeup img')].every(i => i.complete && i.naturalWidth)).length`); }
  await sleep(1000);
  fs.mkdirSync(out, { recursive: true });
  let made = 0;
  for (const [i, name] of names.entries()) {
    if (!ids[name]) { console.log(`not in heroes.csv: ${name}`); continue; }
    const shot = await call('Page.captureScreenshot', { format: 'jpeg', quality: 90, clip: { x: i % 4 * 320, y: Math.floor(i / 4) * 108, width: 320, height: 108, scale: 1 } });
    fs.writeFileSync(path.join(out, ids[name] + '.jpg'), Buffer.from(shot.data, 'base64')); made++;
  }
  console.log(`${made} plates made, ${ready} of ${names.length} fully loaded, missing: ${Object.entries(ids).filter(([, id]) => !fs.existsSync(path.join(out, id + '.jpg'))).map(([name]) => name).join(', ') || 'none'}`);
  await Promise.race([call('Browser.close'), sleep(1500)]);
} finally { edge.kill(); await sleep(500); try { fs.rmSync(profile, { recursive: true, force: true }); } catch { } }
process.exit();
