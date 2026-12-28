// Change VERSION whenever any app file changes. That is what makes phones pick up the update.
// Your food history is NOT stored here, so updating never touches it.
const VERSION = '1.8.0';
const APP = 'kosboek-app-' + VERSION, VENDOR = 'kosboek-vendor-1';
const SHELL = ['./','index.html','style.css','core.js','foods.js','look.js','online.js','recipes.js','planner.js','local.js','personal.js','diet.js','mealdb.js','cook.js','app.js','manifest.webmanifest','icon-192.png','icon-512.png','vendor/head.woff2','vendor/body.woff2'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(APP).then(c => c.addAll(SHELL.map(u => new Request(u, {cache:'reload'}))))));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('kosboek-') && k !== APP && k !== VENDOR) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') self.skipWaiting();
  if (e.data === 'version') e.ports[0].postMessage(VERSION);
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const hit = await (await caches.open(APP)).match(e.request.mode === 'navigate' ? './' : e.request, {ignoreSearch:true});
    if (hit) return hit;
    if (u.pathname.includes('/vendor/')) { // scanner files: large, rarely change, kept across updates
      const c = await caches.open(VENDOR), v = await c.match(e.request);
      if (v) return v;
      const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r;
    }
    return fetch(e.request);
  })());
});
