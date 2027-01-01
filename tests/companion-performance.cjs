// Local lab only. Run node tests/companion-performance.cjs after tests/build.py.
// No external requests or real user profiles. Timings are diagnostics, not CI thresholds.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');

const dist = path.resolve(__dirname, '../dist');
const web = path.join(dist, 'web');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const file = path.resolve(web, '.' + new URL(req.url, 'http://localhost').pathname);
  if (!file.startsWith(web + path.sep) || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
    return res.writeHead(404).end();
  }
  res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});

async function search(page) {
  await page.locator('#builder .bs-door').click();
  await page.locator('#builder .bs-screen[open] .bp-search').waitFor();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  return page.evaluate(async () => {
    const shop = document.querySelector('#builder .bs-screen[open]');
    const input = shop.querySelector('.bp-search');
    const grid = shop.querySelector('.bp-shop');
    const frame = () => new Promise(requestAnimationFrame);
    const rows = [];
    for (let cycle = 0; cycle < 3; cycle++) {
      for (const value of ['s','sp','spi','spirit','spi','sp','s','','a','ar','a','']) {
        await frame();
        input.value = value;
        const start = performance.now();
        input.dispatchEvent(new Event('input', { bubbles: true }));
        const handler = performance.now() - start;
        await frame();
        const nextFrame = performance.now() - start;
        if (cycle) rows.push({ handler, nextFrame,
          names: Array.from(grid.querySelectorAll('.ux-shop-tile'), t => t.dataset.itemTip) });
      }
    }
    return rows;
  });
}

// Exercise the observer after detaching its card, restoring results and resizing.
async function checkSuggestions(page) {
  const shop = page.locator('#builder .bs-screen[open]');
  const input = shop.locator('.bp-search');
  await input.fill('no-match-98765');
  assert.equal(await shop.locator('.bp-shop .ux-shop-tile').count(), 0);
  await input.fill('');
  for (const width of [390, 1440]) {
    await page.setViewportSize({width, height: 900});
    await page.waitForFunction(() => {
      const grid = document.querySelector('#builder .bp-shop .ux-shop-tile');
      const pick = document.querySelector('#builder .bs .bp-sug-item .ux-shop-tile');
      if (!pick || !grid || !grid.offsetWidth) return false;
      return Math.abs(pick.getBoundingClientRect().width - grid.getBoundingClientRect().width) <= 3;
    }, null, {timeout: 5000});
  }
}

async function run(browser, url, origin, measureSearch) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  try {
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await ctx.route('**/*', r => {
      const u = r.request().url();
      return u.startsWith(origin + '/') || u.startsWith('file:') ? r.continue() : r.abort();
    });
    await page.addInitScript(() => {
      localStorage.setItem('deadlock-startup-splash-enabled', 'false');
      window.longTasks = [];
      new PerformanceObserver(list => longTasks.push(...list.getEntries().map(e => e.duration)))
        .observe({type: 'longtask', buffered: true});
    });
    await page.goto(url + '#hero/vindicta/planner', { waitUntil: 'domcontentloaded' });
    await page.locator('.bp-root').waitFor();
    await page.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length);
    await page.waitForTimeout(1200); // fixed observation window after paint
    const startup = await page.evaluate(() => ({
      fcp: performance.getEntriesByName('first-contentful-paint')[0].startTime,
      dcl: performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,
      maxTask: Math.max(0, ...longTasks),
      elements: document.getElementsByTagName('*').length,
      learn: document.querySelectorAll('#learn *').length,
      closedShop: document.querySelectorAll('#builder .bs-screen:not([open]) *').length
    }));
    const rows = measureSearch ? await search(page) : [];
    if (measureSearch) await checkSuggestions(page);
    assert.deepEqual(errors, []);
    return { startup, rows };
  } finally { await ctx.close(); }
}

const percentile = (values, fraction) =>
  +values.slice().sort((a,b) => a-b)[Math.ceil(values.length * fraction)-1].toFixed(1);

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const origin = 'http://127.0.0.1:' + server.address().port;
    const urls = { file: pathToFileURL(path.join(dist, 'Deadlock_Companion.html')).href, web: origin + '/index.html' };
    const startup = {file: [], web: []}, samples = [];
    console.log('Chromium', browser.version());
    for (let i = 0; i < 3; i++) {
      for (const mode of i % 2 ? ['web', 'file'] : ['file', 'web']) {
        const result = await run(browser, urls[mode], origin, mode === 'web');
        startup[mode].push(result.startup);
        samples.push(...result.rows);
      }
    }
    for (const [mode, runs] of Object.entries(startup)) {
      console.log(mode, 'median', Object.fromEntries(Object.keys(runs[0]).map(k =>
        [k, percentile(runs.map(r => r[k]), .5)])));
    }
    for (const [i, row] of samples.entries()) {
      assert.deepEqual(row.names, samples[i % 12].names);
      assert(row.names.length > 0);
      if (i % 12 === 11) assert.equal(row.names.length, 156);
    }
    console.log('Search result sequence', require('node:crypto').createHash('sha256')
      .update(JSON.stringify(samples.slice(0,12).map(s => s.names))).digest('hex'));
    for (const key of ['handler','nextFrame']) {
      const values = samples.map(s => s[key]);
      console.log(key, values.length, 'median', percentile(values, .5), 'p95', percentile(values, .95));
    }
  } finally { server.close(); await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
