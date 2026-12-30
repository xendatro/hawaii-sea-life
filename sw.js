// Made by pipeline/build.mjs from pipeline/sw.template.js. Keeps the whole app on the device.
const VERSION = 'app-91d869838d', FILES = ["css/style.css","data/animals.json","fonts/archivo-ext.woff2","fonts/archivo.woff2","fonts/figtree-ext.woff2","fonts/figtree-italic-ext.woff2","fonts/figtree-italic.woff2","fonts/figtree.woff2","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","./","js/data.js","js/explore.js","js/main.js","js/offline.js","js/practice.js","js/ui.js","manifest.webmanifest"];
self.addEventListener('install', e => e.waitUntil(install()));
async function install() {
  const c = await caches.open(VERSION);
  // the version in the address keeps an old copy from a web cache out of the new app
  await Promise.all(FILES.map(async f => { const r = await fetch(f + '?' + VERSION, { cache: 'reload' }); if (!r.ok) throw new Error(f); await c.put(f, r); }));
  await keepComplete(c); await self.skipWaiting();
}
// If every photo was saved before, fetch what this version adds before it takes over. If that fails, the old version stays, still complete.
async function keepComplete(c) {
  const photos = await caches.open('photos'), at = f => new URL('photos/' + f, self.registration.scope).href;
  if (!(await photos.match(at('.all')))) return;
  const { animals } = await (await c.match('data/animals.json')).json(), want = animals.flatMap(a => [a.thumb, ...a.photos.map(p => p.file)]).map(at);
  for (let round = 0; round < 3; round++) {
    const have = new Set((await photos.keys()).map(r => r.url)), todo = want.filter(u => !have.has(u)); if (!todo.length) return;
    await Promise.all(Array.from({ length: 6 }, async () => { while (todo.length) await photos.add(todo.pop()); }));
  }
}
// An open app reopens itself when this takes over (see main.js). The first two versions couldn't, so for those it's done from here.
const FIRST = ['app-338199040d', 'app-faf429cfa2'];
self.addEventListener('activate', e => e.waitUntil(takeOver()));
async function takeOver() {
  const old = (await caches.keys()).filter(k => k.startsWith('app-') && k !== VERSION);
  await Promise.all(old.map(k => caches.delete(k))); await self.clients.claim();
  if (!old.some(k => FIRST.includes(k))) return;
  // Not waited for: the page can't load again until this has finished. The version in the address makes it a real reload, even on the same screen.
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate?.(new URL(`./?${VERSION}${new URL(c.url).hash}`, self.registration.scope).href).catch(() => {});
}
self.addEventListener('fetch', e => {
  const { request: r } = e, url = new URL(r.url);
  if (r.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.includes('/photos/')) return e.respondWith(photo(r));
  if (r.mode === 'navigate') return e.respondWith(caches.match('./', { cacheName: VERSION }).then(hit => hit || fetch(r)));
  e.respondWith(caches.match(r, { cacheName: VERSION, ignoreSearch: true }).then(hit => hit || fetch(r)));
});
// Photos you look at are kept as you go. "Save for the plane" fetches the rest and stores them itself.
async function photo(r) {
  const c = await caches.open('photos'), hit = await c.match(r.url);
  if (hit) return hit;
  const res = await fetch(r);
  if (res.ok && r.destination === 'image') c.put(r.url, res.clone()).catch(() => {});
  return res;
}
