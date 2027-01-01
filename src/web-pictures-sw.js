/* Keeps the hosted site's pictures on your device between visits (James, 2027-01-01). GitHub Pages lets a browser
   trust its copies for ten minutes only. Every file in art/ is named after its contents, so a saved one is never old.
   The page, its scripts and the sounds are not touched: an update to the site is there at once.
   tests/build.py fills in the list and writes dist/web/sw.js; what is no longer in the list is thrown away. */
'use strict';
const STORE = 'companion-pictures-v1', ART = new URL('art/', self.registration.scope).href;
const NOW = new Set(/*FILES*/[]);
const nameOf = url => url.startsWith(ART) ? url.slice(ART.length) : '';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  const store = await caches.open(STORE);
  for (const request of await store.keys()) if (!NOW.has(nameOf(request.url))) await store.delete(request);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.headers.has('range') || !NOW.has(nameOf(e.request.url))) return; // the browser does it as always
  e.respondWith((async () => {
    const store = await caches.open(STORE).catch(() => null), kept = await store?.match(e.request.url).catch(() => null);
    if (kept) return kept;
    const fresh = await fetch(e.request);
    if (store && fresh.status === 200 && fresh.type === 'basic') e.waitUntil(store.put(e.request.url, fresh.clone()).catch(() => {})); // no room: fine
    return fresh;
  })());
});
