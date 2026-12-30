// Najpierw sieć (świeża wersja), a bez połączenia ostatnia zapisana kopia.
const CACHE = 'leitnergo-1';
const FILES = ['./', 'style.css', 'icon.svg', 'manifest.webmanifest', 'data/words.json',
  'js/app.js', 'js/leitner.js', 'js/store.js', 'js/speech.js',
  'fonts/fg-latin.woff2', 'fonts/fg-latin-ext.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('leitnergo-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((res) => {
    if (res.ok) {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy)));
    }
    return res;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) ?? Response.error()));
});
