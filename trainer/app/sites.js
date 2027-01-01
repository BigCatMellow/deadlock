// The user's sites, live from the web, so a change there is here at once. Each has a window of its own and fills all of it,
// with our title bar see-through on top (user, 2026-12-28). In a window from below: our page (frame, loading), the site, the bar.
const { app, BrowserWindow, WebContentsView, screen, session, shell } = require('electron');
const fs = require('node:fs'), path = require('node:path');

const SITES = { site: { name: 'Companion', url: 'https://bigcatmellow.github.io/deadlock/' }, match: { name: 'Match App', url: 'https://bigcatmellow.github.io/deadlock_app/' },
  aim: { name: 'Aim Trainer', url: 'https://bigcatmellow.github.io/deadlock/aim-coach/' } };
const FILES = { site: 'companion.json', match: 'match.json', aim: 'aim.json' };
/** Which site an address belongs to. The aim trainer lies inside the companion's address, so the longest one wins. */
const whose = to => Object.keys(SITES).filter(k => to.startsWith(SITES[k].url)).sort((a, b) => SITES[b].url.length - SITES[a].url.length)[0];
const place = id => path.join(app.getPath('userData'), FILES[id]), old = id => { try { return JSON.parse(fs.readFileSync(place(id), 'utf8')); } catch { return {}; } };
const BARS = '::-webkit-scrollbar{width:11px;height:11px}::-webkit-scrollbar-track{background:#141817}::-webkit-scrollbar-thumb{border:solid transparent;border-width:0 3px;background:#8d7a50 padding-box;border-radius:5px;min-height:44px}::-webkit-scrollbar-thumb:hover{background-color:#d0b581}'; // the same as ours
const ROOM = fs.readFileSync(path.join(__dirname, 'site.css'), 'utf8');
let win, icon, test, quitting = false;
const windows = {}, gone = w => !w || w.isDestroyed();

/** A site in a window. It can do nothing but be a web page. tell('loading' | 'ready' | 'failed') */
function page(url, tell, first = url) {
  const view = new WebContentsView({ webPreferences: { partition: 'persist:sites', sandbox: true, contextIsolation: true, nodeIntegration: false } }), web = view.webContents;
  view.setBackgroundColor('#111413'); view.state = 'loading';
  const now = state => { view.state = state; tell(state); };
  const elsewhere = to => { // from one site to the other stays in the app, the rest opens in the normal browser
    const id = whose(to); if (id) open(id, { to }); else if (/^https:\/\//.test(to)) shell.openExternal(to);
  };
  web.setWindowOpenHandler(({ url: to }) => { elsewhere(to); return { action: 'deny' }; });
  web.on('will-navigate', e => { if (whose(e.url) !== whose(url)) { e.preventDefault(); elsewhere(e.url); } });
  web.on('did-start-navigation', e => { if (e.isMainFrame && !e.isSameDocument) now('loading'); });
  web.on('dom-ready', () => { web.insertCSS(BARS + ROOM).catch(() => { }); if (view.state !== 'failed') now('ready'); });
  web.on('did-fail-load', (_, code, __, ___, main) => { if (main && code !== -3) now('failed'); }); // -3: another page came first
  web.on('render-process-gone', () => { if (!web.isDestroyed()) now('failed'); });
  // The owner may close or navigate again before the first scheduled load.
  const pending = setImmediate(() => view.navigate(first));
  web.once('destroyed', () => clearImmediate(pending));
  let navigation = 0;
  view.navigate = to => {
    clearImmediate(pending);
    const request = ++navigation;
    if (!web.isDestroyed()) web.loadURL(to).catch(error => {
      if (request === navigation && view.state === 'loading' && !web.isDestroyed() && error.code !== 'ERR_ABORTED' && error.errno !== -3) now('failed');
    });
  };
  return view;
}

/** Where a window goes the first time: the match app on a screen turned sideways if there is one, the companion large on the main screen. */
function spot(id) {
  if (id === 'match') { const tall = screen.getAllDisplays().find(d => d.bounds.height > d.bounds.width); return tall ? { ...tall.workArea, big: true } : { width: 620, height: 1080 }; }
  const { width, height } = screen.getPrimaryDisplay().workAreaSize; return { width: Math.round(width * .75), height: Math.round(height * .85) };
}
function open(id, { to, quietly } = {}) {
  const have = windows[id];
  if (!gone(have)) { if (quietly) { if (have.isMinimized()) have.showInactive(); return; } if (have.isMinimized()) have.restore(); have.show(); have.view.webContents.focus(); if (to || have.view.state === 'failed') have.view.navigate(to || SITES[id].url); return; }
  const at = old(id); let { big, ...where } = spot(id);
  if (at.width) { const s = screen.getDisplayMatching(at).workArea; // that screen may be gone
    if (at.x < s.x + s.width - 100 && at.x + at.width > s.x + 100 && at.y >= s.y - 10 && at.y < s.y + s.height - 60) { where = { x: at.x, y: at.y, width: at.width, height: at.height }; big = at.big; } }
  const w = windows[id] = new BrowserWindow({ ...where, minWidth: 360, minHeight: 480, frame: false, show: false, backgroundColor: '#111413', title: SITES[id].name, icon,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  const bar = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  const fill = () => { const [a, b] = w.getContentSize(), edge = w.isMaximized() ? 0 : 4; view.setBounds({ x: edge, y: edge, width: a - 2 * edge, height: b - 2 * edge }); view.setVisible(view.state === 'ready'); bar.setBounds({ x: edge, y: edge, width: a - 2 * edge, height: 34 }); };
  const view = page(SITES[id].url, state => { if (!w.isDestroyed()) { fill(); w.webContents.send('site', state); } }, to);
  w.view = view; w.bar = bar; bar.setBackgroundColor('#00000000'); w.contentView.addChildView(view); w.contentView.addChildView(bar); fill();
  bar.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); bar.webContents.on('will-navigate', e => e.preventDefault()); bar.webContents.loadFile(path.join(__dirname, 'window.html'), { query: { name: SITES[id].name, bar: '1' } });
  w.removeMenu(); w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.webContents.on('will-navigate', e => e.preventDefault());
  w.webContents.on('did-finish-load', () => w.webContents.send('site', view.state)); w.on('resize', fill);
  const reading = on => { if (id !== 'match' && !gone(win)) win.webContents.send('reading', on); }; w.on('focus', () => reading(true)); w.on('blur', () => reading(false));
  w.once('ready-to-show', () => { if (test) return; if (big) w.maximize(); if (quietly) w.showInactive(); else w.show(); });
  w.on('close', () => { if (!test) try { fs.writeFileSync(place(id), JSON.stringify({ ...w.getNormalBounds(), big: w.isMaximized(), open: quitting })); } catch { } });
  w.on('closed', () => { reading(false); view.webContents?.close(); bar.webContents?.close(); if (windows[id] === w) delete windows[id]; });
  w.loadFile(path.join(__dirname, 'window.html'), { query: { name: SITES[id].name } });
}

module.exports = {
  open: id => { if (Object.hasOwn(SITES, id)) open(id); },
  /** The normal game starts: the match app stands ready next to it, without taking the keyboard (user, 2026-12-29). */
  beside: () => open('match', { quietly: true }),
  again: web => { const id = Object.keys(windows).find(k => !gone(windows[k]) && windows[k].webContents === web); if (id) windows[id].view.navigate(SITES[id].url); },
  /** The launcher closes: these windows go with it, and come back with it. */
  start(window, options) {
    win = window; ({ icon, test } = options);
    session.fromPartition('persist:sites').setPermissionRequestHandler((web, what, answer) => answer(what === 'fullscreen' || what === 'clipboard-sanitized-write' || (what === 'pointerLock' && whose(web.getURL()) === 'aim'))); // it aims with the mouse held
    win.on('closed', () => { quitting = true; for (const w of Object.values(windows)) if (!gone(w)) w.close(); });
    if (!test) win.once('show', () => { for (const id of Object.keys(SITES)) if (old(id).open) open(id, { quietly: true }); });
  },
  windows, of: web => Object.values(windows).find(w => !gone(w) && w.bar.webContents === web),
};
