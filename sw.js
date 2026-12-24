// Verhoog VERSION bij elke wijziging en beschrijf die in js/changelog.js.
const VERSION = 'zwanger-1.11';
const FILES = ['./', 'style.css', 'manifest.webmanifest', 'fonts/familjen.woff2',
  'js/app.js', 'js/baby.js', 'js/birth.js', 'js/changelog.js', 'js/data.js', 'js/calendar.js', 'js/compare.js', 'js/credits.js', 'js/db.js', 'js/food.js', 'js/health.js', 'js/icons.js', 'js/logic.js', 'js/names.js', 'js/sync.js', 'js/themes.js',
  'icons/180.png', 'icons/192.png', 'icons/512.png'];

// Foto's bij de grootte van de baby. Eigen opslag, zodat ze niet bij elke versie opnieuw worden opgehaald.
// Vervang je foto's, verhoog dan het nummer.
const PHOTOS = 'zwanger-fotos-1';
const PHOTO_FILES = [];
for (let w = 4; w <= 40; w++) for (const c of 'abc') PHOTO_FILES.push(`photos/${w}${c}.jpg`);
async function getPhotos() {
  const cache = await caches.open(PHOTOS);
  const have = new Set((await cache.keys()).map(r => r.url));
  await cache.addAll(PHOTO_FILES.filter(f => !have.has(new URL(f, self.registration.scope).href)));
}

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(getPhotos));
});
// Een nieuwe versie wacht tot iemand op Vernieuwen tikt, of tot de app helemaal is afgesloten.
self.addEventListener('message', e => { if (e.data === 'vernieuwen') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('zwanger-') && k !== VERSION && k !== PHOTOS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(e.request.url.includes('/photos/') ? PHOTOS : VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
