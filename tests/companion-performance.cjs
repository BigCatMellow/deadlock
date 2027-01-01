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

// Fail one local icon and serve a known replacement without contacting the API.
// CDP counts include detached nodes. Report trends separately from live DOM checks.
async function stress(browser, origin) {
  const ctx = await browser.newContext({reducedMotion: 'reduce'});
  try {
    const page = await ctx.newPage();
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const replacement = 'https://assets.deadlock-api.com/test/card.svg';
    const requests = [];
    let broken, available = false;
    await ctx.route('**/*', route => {
      const url = route.request().url();
      if (url === broken) return route.abort();
      if (url.startsWith(origin + '/')) return route.continue();
      requests.push(url);
      if (url === replacement) return route.fulfill({contentType:'image/svg+xml',
        body:'<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12"/>'});
      if (available && url.endsWith('/assets/items')) return route.fulfill({json:[
        {display_name:'Card Trick', type:'ability', image:replacement}
      ]});
      return route.abort();
    });
    await page.addInitScript(() => {
      localStorage.setItem('deadlock-startup-splash-enabled', 'false');
      const parse = JSON.parse;
      window.catalogReads = 0;
      JSON.parse = function(...args) {
        const result = parse.apply(this, args);
        if (result?.heroes && result?.items && result?.metaBuilds) window.catalogReads++;
        return result;
      };
    });
    await page.goto(origin + '/index.html#hero/vindicta/planner');
    await page.locator('#builder .bs-door').waitFor();
    assert.equal(await page.evaluate(() => window.catalogReads), 1);
    const itemRequests = () => requests.filter(u => /\/items(?:\.json)?$/.test(u));
    assert.deepEqual(itemRequests(), []);
    broken = await page.evaluate(() => new URL(artEmbedded['ability:wraith:cardtrick'],location.href).href);
    await page.evaluate(() => go('hero/wraith/planner'));
    await page.waitForFunction(() => failedLookups.has('items'));
    await page.locator('#builder .bs-door').click();
    await page.locator('#builder .bs-screen[open] .bp-search').fill('spirit');
    await page.locator('#builder .bp-shop .ux-shop-tile').first().waitFor();
    await page.locator('#builder .bs-screen[open] .bp-search').fill('');
    await page.locator('#builder .bs-done').click();
    await page.waitForFunction(() => !history.state?.buildShop);
    assert.equal(itemRequests().length, 3); // two API endpoints and one manifest
    available = true;
    await page.evaluate(() => artSet(false));
    assert.equal(await page.locator('#profile img[data-art][src]').count(), 0);
    await page.evaluate(() => artSet(true));
    await page.waitForFunction(url => Array.from(document.images).some(i =>
      i.dataset.art === 'ability:wraith:cardtrick' && i.src === url && i.naturalWidth === 12), replacement);
    const cdp = await ctx.newCDPSession(page);
    for (let i = 1; i <= 50; i++) {
      const hero = i % 2 ? 'vindicta' : 'wraith';
      await page.evaluate(id => go('hero/' + id + '/planner'), hero);
      await page.waitForFunction(id => currentHero?.id === id && !!document.querySelector('#builder .bs-door'), hero);
      await page.locator('#builder .bs-door').click();
      await page.locator('#builder .bs-screen[open] .bp-shop .ux-shop-tile').first().waitFor();
      assert.equal(await page.locator('#builder .bs-screen').count(), 1);
      await page.locator('#builder .bs-done').click();
      await page.waitForFunction(() => !history.state?.buildShop && !document.querySelector('#builder dialog[open]'));
      if ([10,30,50].includes(i)) {
        // Playwright console handles can keep old buttons and their dialog trees alive.
        await cdp.send('Runtime.discardConsoleEntries');
        await cdp.send('HeapProfiler.collectGarbage');
        console.log('After',i,'switches',await cdp.send('Memory.getDOMCounters'));
      }
    }
    assert.equal(itemRequests().length, 5); // a single retry of the primary API and manifest
    assert.deepEqual(errors, []);
    console.log('Catalog, fallback and repeat visits passed');
  } finally { await ctx.close(); }
}

const percentile = (values, fraction) =>
  +values.slice().sort((a,b) => a-b)[Math.ceil(values.length * fraction)-1].toFixed(1);

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const origin = 'http://127.0.0.1:' + server.address().port;
    if (process.argv.includes('--stress')) return await stress(browser, origin);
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
