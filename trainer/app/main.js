// The window of the practice app. All real work (server, Deadlock, settings) is done by scripts\start.ps1, which this starts and listens to.
const { app, BrowserWindow, ipcMain, protocol, screen } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
const sites = require('./sites.js');

// The project folder is somewhere above this file, also when packed.
let root = __dirname;
while (!fs.existsSync(path.join(root, 'scripts', 'start.ps1'))) { const up = path.dirname(root); if (up === root) break; root = up; }
const arg = name => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const shot = arg('shot'), test = !!shot || process.argv.includes('--test'); // --shot=picture.png --view=save|progress|shop|busy --size=1500,950

protocol.registerSchemesAsPrivileged([{ scheme: 'art', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
app.setAppUserModelId('Private.DeadlockPractice');
if (test) app.setPath('userData', path.join(app.getPath('temp'), 'deadlock-practice-test'));
else if (!app.requestSingleInstanceLock()) app.exit(0);

let win, job = null, leaving = false;
const place = () => path.join(app.getPath('userData'), 'window.json');
const send = (what, data) => { if (win && !win.isDestroyed()) win.webContents.send(what, data); };
const powershell = args => spawn(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'),
  ['-NoProfile', '-ExecutionPolicy', 'Bypass', ...args], { cwd: root, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ORB_APP: '1' } });

function open() {
  const area = screen.getPrimaryDisplay().workAreaSize;
  let at = { width: Math.round(area.width * .8), height: Math.round(area.height * .88) }, big = false;
  try {
    const old = JSON.parse(fs.readFileSync(place(), 'utf8')), spot = screen.getDisplayMatching(old).workArea; // that screen may be gone
    if (old.x < spot.x + spot.width - 100 && old.x + old.width > spot.x + 100 && old.y >= spot.y - 10 && old.y < spot.y + spot.height - 60) { at = { x: old.x, y: old.y, width: old.width, height: old.height }; big = old.big; }
  } catch { }
  if (arg('size')) { const [width, height] = arg('size').split(',').map(Number); const room = screen.getAllDisplays().find(d => d.workArea.width >= width && d.workArea.height >= height)?.workArea; at = { x: room?.x, y: room?.y, width, height }; big = false; } // Windows cuts it to the screen it is on
  win = new BrowserWindow({ ...at, minWidth: 980, minHeight: 640, frame: false, show: false, backgroundColor: '#111413', title: 'Deadlock Practice', icon: path.join(root, 'assets', 'practice.ico'), paintWhenInitiallyHidden: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: !shot } });
  win.removeMenu();
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  if (!shot) win.once('ready-to-show', () => { if (big) win.maximize(); win.show(); });
  // Everything grows with a large window.
  const scale = () => { const [w, h] = win.getContentSize(); win.webContents.setZoomFactor(Math.min(2.5, Math.max(1, Math.min(w / 1600, h / 960)))); };
  win.on('resize', scale); win.webContents.on('did-finish-load', scale);
  win.on('maximize', () => send('big', true)); win.on('unmaximize', () => send('big', false));
  win.on('close', e => {
    if (job && !leaving) { e.preventDefault(); if (win.isMinimized()) win.restore(); send('leaving'); return; }
    if (!test) try { fs.writeFileSync(place(), JSON.stringify({ ...win.getNormalBounds(), big: win.isMaximized() })); } catch { }
  });
  sites.start(win, { icon: path.join(root, 'assets', 'practice.ico'), test });
  win.loadFile(path.join(__dirname, 'index.html'), { query: { view: arg('view') || '', still: shot && !arg('at') ? '1' : '', at: arg('at') || '', hero: arg('hero') || '' } });
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
app.on('quit', () => { if (job) job.kill(); }); // the server goes with it

app.whenReady().then(() => {
  const assets = path.join(root, 'assets') + path.sep;
  protocol.handle('art', async request => {
    const file = path.normalize(path.join(assets, decodeURIComponent(new URL(request.url).pathname)));
    const kind = { '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' }[path.extname(file).toLowerCase()];
    if (!kind || !file.startsWith(assets)) return new Response('', { status: 404 });
    try { return new Response(await fs.promises.readFile(file), { headers: { 'content-type': kind, 'access-control-allow-origin': '*' } }); } // the menu icons are masks, which need that permission
    catch { return new Response('', { status: 404 }); }
  });
  // Start PowerShell while Chromium creates the window. Only the first request
  // consumes this result. Later requests need fresh choices and progress.
  initialData = readData();
  open();
});

let initialData;
function readData() {
  return new Promise(done => {
    const p = powershell(['-File', path.join(root, 'scripts', 'app-data.ps1')]);
    let out = '', err = '';
    p.stdout.setEncoding('utf8').on('data', t => out += t);
    p.stderr.setEncoding('utf8').on('data', t => err += t);
    p.on('error', e => done({ error: e.message }));
    p.on('close', code => {
      try {
        if (code !== 0) throw new Error();
        const data = JSON.parse(out);
        data.shop = JSON.parse(fs.readFileSync(path.join(root, 'assets', 'shop.json'), 'utf8'));
        done(data);
      } catch { done({ error: err.trim() || 'The list of practices could not be read.' }); }
    });
  }).catch(error => ({ error: error.message }));
}
// A site title bar shares the preload, but never owns a practice session.
function topFrame(event) {
  return !event.sender.isDestroyed() && event.senderFrame != null && event.senderFrame === event.sender.mainFrame;
}
function launcherHandle(channel, handler) {
  ipcMain.handle(channel, (event, ...args) => {
    if (!topFrame(event) || !win || win.isDestroyed() || event.sender !== win.webContents) {
      throw new Error('Only the Practice window can perform this action.');
    }
    return handler(event, ...args);
  });
}
launcherHandle('data', () => {
  const result = initialData || readData();
  initialData = null;
  return result;
});

launcherHandle('play', (_, pick) => {
  if (job) return 'busy';
  if (typeof pick !== 'string' || !/^[\w-]+\|[\w, ]*(\|[\w,]*)?$/.test(pick)) return false;
  if (pick === 'normal|') sites.beside();
  const extra = test ? ['-NoGame', '-StopAfter', '4', '-Port', '27298'] : [];
  const p = job = powershell(['-File', path.join(root, 'scripts', 'start.ps1'), '-Pick', pick, ...extra]);
  let rest = '', err = '', inGame = false, trouble = false;
  p.stdout.setEncoding('utf8').on('data', t => {
    const lines = (rest + t).split(/\r?\n/); rest = lines.pop();
    for (const line of lines) {
      const cut = line.indexOf('|'); if (cut < 0 || !line.slice(cut + 1).trim()) continue;
      const colour = line.slice(0, cut), text = line.slice(cut + 1).trim();
      if (colour === 'Yellow') {
        trouble = true;
        if (inGame && !test && win.isMinimized()) win.restore();
      }
      if (/^You are in/.test(text)) { inGame = true; trouble = false; if (!test) win.minimize(); }
      if (/^Deadlock is open/.test(text) && !test) win.minimize(); // the normal game: only the match app stays next to it
      if (shot) console.log(`step ${colour}|${text}`);
      send('step', { text, trouble: colour === 'Yellow', inGame });
    }
  });
  p.stderr.setEncoding('utf8').on('data', t => { err = (err + t).slice(0, 65536); });
  p.on('error', e => err += e.message);
  p.on('close', code => {
    job = null;
    if (code !== 0 && !p.killed && !trouble && !err.trim()) err = 'The practice launcher stopped unexpectedly. Try again.';
    if (err.trim()) { trouble = true; try { fs.writeFileSync(path.join(root, 'server', 'app-error.log'), err); } catch { } }
    if (leaving) { win.close(); return; }
    if (shot) console.log(`done trouble=${trouble} ${err.trim()}`);
    if (p.killed && fs.existsSync(path.join(root, 'server', 'gameinfo.before'))) {
      send('step', { text: 'Practice stopped. Close Deadlock to restore your normal settings.', trouble: true, inGame });
      trouble = true;
    }
    send('done', { trouble, stopped: p.killed, error: err.trim().split(/\r?\n/)[0] || '' });
    if (inGame && win.isMinimized()) win.restore();
  });
  return true;
});
launcherHandle('link', (_, name) => { sites.open(name); });
ipcMain.handle('again', e => { if (topFrame(e)) sites.again(e.sender); });
launcherHandle('stop', () => { if (job) job.kill(); });
launcherHandle('leave', () => { leaving = true; if (job) job.kill(); else win.close(); });
ipcMain.handle('window', (event, action) => {
  if (!topFrame(event)) return;
  const target = event.sender === win.webContents ? win : sites.of(event.sender);
  if (!target || target.isDestroyed()) return;
  if (action === 'small') target.minimize();
  else if (action === 'big') target.isMaximized() ? target.unmaximize() : target.maximize();
  else if (action === 'close') target.close();
});
launcherHandle('shop', async (_, right, of) => {
  if (!Number.isInteger(right) || !Number.isInteger(of) || of < 1 || of > 10 || right < 0 || right > of) return 'invalid';
  if (test) return 'skipped';
  return require('./score.js').saveScore(path.join(root, 'my-progress.csv'), right, of);
});
launcherHandle('drawn', async () => { // for --shot
  if (!shot) return;
  await new Promise(r => setTimeout(r, 2500));
  await win.webContents.capturePage(); await new Promise(r => setTimeout(r, 250)); // a hidden window first hands out an old picture
  fs.writeFileSync(shot, (await win.webContents.capturePage()).toPNG()); app.exit(0);
});
