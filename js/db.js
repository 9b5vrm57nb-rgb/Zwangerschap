// Alles staat in IndexedDB op dit toestel. Er is geen server.
const open = new Promise((ok, fail) => {
  const r = indexedDB.open('zwangerschap', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('state'); r.result.createObjectStore('photos'); };
  r.onsuccess = () => ok(r.result);
  r.onerror = () => fail(r.error);
});

async function run(stores, mode, work) {
  const db = await open;
  return new Promise((ok, fail) => {
    const tx = db.transaction(stores, mode);
    const req = work(name => tx.objectStore(name));
    tx.oncomplete = () => ok(req?.result);
    tx.onerror = tx.onabort = () => fail(tx.error);
  });
}

export const loadState = () => run(['state'], 'readonly', s => s('state').get('main'));
export const saveState = state => run(['state'], 'readwrite', s => s('state').put(state, 'main'));
export const getPhoto = id => run(['photos'], 'readonly', s => s('photos').get(id));

// Dagboekregel en foto samen, zodat nooit de helft bewaard blijft.
export const saveWithPhoto = (state, id, photo) => run(['state', 'photos'], 'readwrite', s => {
  if (photo) s('photos').put(photo, id); else s('photos').delete(id);
  s('state').put(state, 'main');
});
export const replaceAll = (state, photos) => run(['state', 'photos'], 'readwrite', s => {
  s('photos').clear();
  photos.forEach(([id, p]) => s('photos').put(p, id));
  s('state').put(state, 'main');
});
export const wipe = () => run(['state', 'photos'], 'readwrite', s => { s('state').clear(); s('photos').clear(); });
