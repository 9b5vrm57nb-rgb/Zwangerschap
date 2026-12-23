// Verhoog VERSION bij elke wijziging, zodat telefoons de nieuwe bestanden ophalen.
const VERSION = 'zwanger-v1';
const FILES = ['./', 'style.css', 'manifest.webmanifest', 'fonts/familjen.woff2',
  'js/app.js', 'js/data.js', 'js/db.js', 'js/logic.js',
  'icons/180.png', 'icons/192.png', 'icons/512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('zwanger-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
