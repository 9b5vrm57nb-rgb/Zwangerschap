// Verhoog VERSION bij elke wijziging en beschrijf die in js/changelog.js.
const VERSION = 'zwanger-1.14';
const FILES = ['./', 'style.css', 'manifest.webmanifest', 'fonts/familjen.woff2',
  'js/app.js', 'js/baby.js', 'js/birth.js', 'js/changelog.js', 'js/data.js', 'js/calendar.js', 'js/compare.js', 'js/credits.js', 'js/db.js', 'js/food.js', 'js/health.js', 'js/icons.js', 'js/logic.js', 'js/names.js', 'js/push.js', 'js/reminders.js', 'js/sync.js', 'js/themes.js', 'js/womb.js',
  'icons/180.png', 'icons/192.png', 'icons/512.png'];

// Foto's bij de grootte van de baby. Eigen opslag, zodat ze niet bij elke versie opnieuw worden opgehaald.
// Vervang je foto's, verhoog dan het nummer.
const PHOTOS = 'zwanger-fotos-1';
// 3D-modellen: opgehaald zodra ze nodig zijn, daarna bewaard.
const MODELS = 'zwanger-3d-2';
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
    .then(ks => Promise.all(ks.filter(k => k.startsWith('zwanger-') && k !== VERSION && k !== PHOTOS && k !== MODELS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.url.includes('/modellen/')) {
    e.respondWith(caches.open(MODELS).then(async c => {
      const have = await c.match(e.request);
      if (have) return have;
      const r = await fetch(e.request);
      if (r.ok) await c.put(e.request, r.clone()).catch(() => {});
      return r;
    }));
    return;
  }
  e.respondWith(caches.open(e.request.url.includes('/photos/') ? PHOTOS : VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});

/* ---------- herinneringen ---------- */

// Het seintje van de server is leeg. De teksten zette de app zelf klaar in de opslag (zie js/push.js).
function store(mode, work) {
  return new Promise((ok, fail) => {
    const r = indexedDB.open('zwangerschap', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('state'); r.result.createObjectStore('photos'); };
    r.onerror = () => fail(r.error);
    r.onsuccess = () => {
      const tx = r.result.transaction('state', mode), q = work(tx.objectStore('state'));
      tx.oncomplete = () => { r.result.close(); ok(q.result); };
      tx.onerror = tx.onabort = () => { r.result.close(); fail(tx.error); };
    };
  });
}
async function remind() {
  let due = [], shown = {};
  const t = Date.now();
  try {
    shown = await store('readonly', s => s.get('getoond')) ?? {};
    due = (await store('readonly', s => s.get('meldingen')) ?? []).filter(r => r.at <= t + 60000 && r.at > t - 129600000 && !shown[r.id]);
  } catch (e) { console.error(e); }
  // Kent deze telefoon de tekst nog niet, dan toch iets tonen: dat moet na elk seintje.
  const list = due.length ? due : [{ id: 'algemeen', page: 'afspraken', title: 'Er is een herinnering', body: 'Open de app om te kijken wat eraan komt.' }];
  await Promise.all(list.map(r => self.registration.showNotification(r.title, { body: r.body, tag: r.id, icon: 'icons/192.png', lang: 'nl', data: { open: r.page } })));
  if (due.length) {
    const next = Object.fromEntries([...Object.entries(shown).filter(([, x]) => x > t - 604800000), ...due.map(r => [r.id, t])]);
    await store('readwrite', s => s.put(next, 'getoond')).catch(console.error);
  }
}
self.addEventListener('push', e => { e.waitUntil(remind()); });
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const open = e.notification.data?.open ?? 'week';
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(async list => {
    if (!list.length) return self.clients.openWindow(`./?open=${open}`);
    const c = await list[0].focus();
    c.postMessage({ open });
  }));
});
