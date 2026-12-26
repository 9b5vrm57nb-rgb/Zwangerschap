/* Laat twee telefoons gelijk lopen. Elk onderdeel (een afspraak, een vinkje, een foto) is een
   eigen regel met een tijdstip t; bij verschil wint de laatste wijziging. Alles wordt hier
   versleuteld met een sleutel uit de koppelcode. Die code gaat nooit naar de server. */
import { cleanState } from './logic.js';

const URL_ = 'https://fhcxwpbqbeqrwhjwgcic.supabase.co/rest/v1/rpc/';
const API_KEY = 'sb_publishable_sAQPxS8hZL2ase1wUQybqw__XgNymel'; // openbaar, geeft alleen toegang tot de koppelfuncties

/* ---------- regels en samenvoegen (puur rekenwerk) ---------- */

export const photoKey = d => (d.photo === true ? d.id : d.photo);
export const canon = v => JSON.stringify(v ?? null, (_, x) => (x && typeof x === 'object' && !Array.isArray(x)
  ? Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])) : x));

export function flatten(s) {
  const r = {};
  if (s.due) r.s = { due: s.due, phone: s.phone, callRule: s.callRule };
  if (s.running) r.r = s.running;
  s.appointments.forEach(a => { r[`a:${a.id}`] = a; });
  s.tasks.forEach(t => { r[`t:${t.id}`] = t; });
  Object.keys(s.done).forEach(id => { r[`v:${id}`] = true; });
  s.contractions.forEach(c => { r[`c:${c.start}`] = c; });
  s.diary.forEach(d => { r[`d:${d.id}`] = d; if (d.photo) r[`p:${photoKey(d)}`] = 1; });
  s.ownNames.forEach(n => { r[`e:${n.name}`] = n; });
  for (const who of ['a', 'b']) for (const [n, v] of Object.entries(s.votes[who])) r[`n${who}:${n}`] = v;
  for (const [id, a] of Object.entries(s.plan)) r[`g:${id}`] = a;
  for (const [id, x] of Object.entries(s.bag)) r[`k:${id}`] = x;
  s.guests.forEach(g => { r[`z:${g.id}`] = g; });
  if (s.baby) r.b = s.baby;
  s.logs.forEach(l => { r[`l:${l.id}`] = l; });
  for (const [d, m] of Object.entries(s.growth)) r[`m:${d}`] = m;
  if (!s.weightPrivate) for (const [d, kg] of Object.entries(s.weights)) r[`w:${d}`] = kg;
  if (!s.checkinsPrivate) for (const [d, c] of Object.entries(s.checkins)) r[`y:${d}`] = c;
  s.questions.forEach(q => { r[`q:${q.id}`] = q; });
  if (s.card) r.i = s.card;
  if (s.remind) r.h = true;
  if (s.profile.toxo || s.profile.diabetes) r.f = s.profile;
  s.meds.forEach(m => { r[`j:${m.id}`] = m; });
  Object.keys(s.taken).forEach(k => { r[`u:${k}`] = true; });
  s.moves.forEach(t => { r[`o:${t}`] = t; });
  s.bagItems.forEach(i => { r[`ke:${i.id}`] = i; });
  return r;
}
function unflatten(r) {
  const of = p => Object.keys(r).filter(k => k.startsWith(p)).sort().map(k => r[k]);
  const map = p => Object.fromEntries(Object.keys(r).filter(k => k.startsWith(p)).map(k => [k.slice(p.length), r[k]]));
  return cleanState({
    ...r.s, running: r.r, appointments: of('a:'), tasks: of('t:'), contractions: of('c:'), diary: of('d:'),
    done: map('v:'), ownNames: of('e:'), votes: { a: map('na:'), b: map('nb:') },
    plan: map('g:'), bag: map('k:'), bagItems: of('ke:'), baby: r.b, guests: of('z:'), logs: of('l:'), growth: map('m:'), weights: map('w:'), checkins: map('y:'), questions: of('q:'), card: r.i, remind: r.h, profile: r.f, meds: of('j:'), taken: map('u:'), moves: of('o:'),
  });
}

// Zet bij een koppeling een tijdstip op alles wat tussen prev en next is veranderd.
export function mark(prev, next, now = Date.now()) {
  if (!next.sync) return;
  const a = flatten(prev), b = flatten(next), { meta } = next.sync;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (canon(a[k]) !== canon(b[k])) meta[k] = { t: Math.max(now, (meta[k]?.t ?? 0) + 1), nr: meta[k]?.nr ?? 0, dirty: true };
  }
}
/* Verhoog KINDS als er een nieuw soort regel bijkomt. Een oudere app heeft die regels wel gezien maar
   weggegooid; na het bijwerken vergeet hij dat en haalt hij alles opnieuw op, zonder iets te wissen. */
const KINDS = 8;
export function relearn(state) {
  if (!state.sync || state.sync.kinds === KINDS) return state;
  const have = flatten(state), sync = structuredClone(state.sync);
  for (const k of Object.keys(sync.meta)) if (!(k in have) && !sync.meta[k].dirty) delete sync.meta[k];
  return { ...state, sync: { ...sync, since: 0, kinds: KINDS } };
}
// t = 0 voor wie aansluit: bij verschil gaan de gegevens van de ander dan voor.
export const newLink = (state, secret, t) => ({
  kinds: KINDS, secret, since: 0, last: 0,
  meta: Object.fromEntries(Object.keys(flatten(state)).map(k => [k, { t, nr: 0, dirty: true }])),
});

export function merge(state, rows) {
  const local = flatten(state);
  const sync = structuredClone(state.sync);
  const { meta } = sync;
  const puts = new Map(), dels = new Set();
  for (const { k, t, v, nr } of rows) {
    const isPhoto = k.startsWith('p:');
    const m = meta[k];
    const mine = canon(local[k]);
    const theirs = isPhoto ? canon(v ? 1 : null) : canon(v);
    if (!m || t > m.t || (t === m.t && theirs > mine)) {
      meta[k] = { t, nr };
      if (v == null) delete local[k]; else local[k] = isPhoto ? 1 : v;
      if (isPhoto && v) { puts.set(k.slice(2), v); dels.delete(k.slice(2)); }
      if (isPhoto && !v) { dels.add(k.slice(2)); puts.delete(k.slice(2)); }
    } else meta[k] = { t: m.t, nr, dirty: !(t === m.t && theirs === mine) };
  }
  const next = { ...unflatten(local), me: state.me, weightPrivate: state.weightPrivate, checkinsPrivate: state.checkinsPrivate, sync };
  if (state.weightPrivate) next.weights = state.weights;
  if (state.checkinsPrivate) next.checkins = state.checkins;
  // Is een foto elders weggehaald, maar gebruikt de winnende dagboekregel hem nog? Dan blijft hij.
  for (const d of next.diary) {
    const id = d.photo && photoKey(d);
    if (id && dels.delete(id)) meta[`p:${id}`] = { t: meta[`p:${id}`].t + 1, nr: meta[`p:${id}`].nr, dirty: true };
  }
  return { next, puts: [...puts], dels: [...dels] };
}

/* ---------- koppelcode en versleuteling ---------- */

const enc = new TextEncoder(), dec = new TextDecoder();
const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
function b64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(s);
}
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export const newSecret = () => b64(crypto.getRandomValues(new Uint8Array(32))).replaceAll('+', '-').replaceAll('/', '_').replace('=', '');
export const codeOf = secret => `zwanger.${secret}`;
export const readCode = text => text.match(/zwanger\.([\w-]{43})(?![\w-])/)?.[1] ?? null;

const known = new Map();
export function keysFor(secret) {
  if (!known.has(secret)) known.set(secret, (async () => {
    const raw = unb64(`${secret.replaceAll('-', '+').replaceAll('_', '/')}=`);
    const base = await crypto.subtle.importKey('raw', raw, 'HKDF', false, ['deriveBits']);
    const derive = (info, bits) => crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: enc.encode(info) }, base, bits);
    return {
      room: hex(await derive('kamer', 128)), proof: hex(await derive('bewijs', 256)),
      aes: await crypto.subtle.importKey('raw', await derive('inhoud', 256), 'AES-GCM', false, ['encrypt', 'decrypt']),
      mac: await crypto.subtle.importKey('raw', await derive('sleutels', 256), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']),
    };
  })());
  return known.get(secret);
}
const rowKey = async (keys, k) => hex(await crypto.subtle.sign('HMAC', keys.mac, enc.encode(k)));
export async function seal(keys, { k, t, v }) {
  const id = await rowKey(keys, k);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(id) }, keys.aes, enc.encode(JSON.stringify({ k, t, v }))));
  const all = new Uint8Array(12 + body.length);
  all.set(iv); all.set(body, 12);
  return { k: id, d: b64(all) };
}
export async function unseal(keys, row) {
  const all = unb64(row.d);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.subarray(0, 12), additionalData: enc.encode(row.k) }, keys.aes, all.subarray(12));
  return { ...JSON.parse(dec.decode(plain)), nr: row.nr };
}

/* ---------- server ---------- */

export async function rpc(name, keys, body = {}) {
  const r = await fetch(URL_ + name, {
    method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(60000),
    headers: { apikey: API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_kamer: keys.room, p_bewijs: keys.proof, ...body }),
  });
  if (!r.ok) throw new Error(`Server antwoordt met ${r.status}`);
  return r.json();
}
export const createRoom = async secret => rpc('koppel_maak', await keysFor(secret));
export const deleteRoom = async secret => rpc('koppel_wis', await keysFor(secret));
export const roomExists = async secret => (await rpc('koppel_haal', await keysFor(secret), { p_na: 9e15 })) !== null;

/* Eén ronde: ophalen, samenvoegen, versturen. store heeft get(), getPhoto(id) en
   commit(edit), waarbij edit(next) de foto's {puts, dels} teruggeeft die mee moeten.
   Geeft 'ok', 'weg' (koppeling bestaat niet meer) of 'vol'. */
export async function syncOnce(store) {
  const { secret } = store.get().sync;
  const keys = await keysFor(secret);
  const commit = edit => store.commit(next => {
    if (next.sync?.secret !== secret) throw new Error('Koppeling is intussen gewijzigd');
    return edit(next);
  });
  for (let round = 0; round < 6; round++) {
    for (;;) {
      const res = await rpc('koppel_haal', keys, { p_na: store.get().sync.since });
      if (res === null) return 'weg';
      if (!res.regels.length) break;
      const rows = await Promise.all(res.regels.map(r => unseal(keys, r)));
      await commit(next => {
        const m = merge(next, rows);
        Object.assign(next, m.next);
        next.sync.since = rows.at(-1).nr;
        return m;
      });
      if (rows.length < 10) break;
    }

    const s = store.get();
    const flat = flatten(s);
    // Nieuwe foto's eerst en weggehaalde foto's laatst, zodat een dagboekregel nooit vooruitloopt.
    const rank = k => (!k.startsWith('p:') ? 1 : flat[k] ? 0 : 2);
    const dirty = Object.keys(s.sync.meta).filter(k => s.sync.meta[k].dirty).sort((a, b) => rank(a) - rank(b));
    // Niet bij elke ronde alles opnieuw opslaan als er niets veranderde.
    if (!dirty.length) { if (Date.now() - s.sync.last > 60000) await commit(next => { next.sync.last = Date.now(); }); return 'ok'; }

    let batch = [], size = 0, conflict = false;
    const send = async () => {
      if (!batch.length) return true;
      const res = await rpc('koppel_stuur', keys, { p_regels: batch.map(({ row }) => row) });
      if (res === null) return 'weg';
      if (res.vol) return 'vol';
      const sent = batch;
      batch = []; size = 0;
      await commit(next => {
        const nrs = Object.values(res.ok).sort((a, b) => a - b);
        for (const { k, t, row } of sent) {
          const nr = res.ok[row.k], m = next.sync.meta[k];
          if (!nr) { conflict = true; continue; }
          next.sync.meta[k] = { t: m.t, nr, dirty: m.t !== t };
        }
        // Sluit dit precies aan op wat we al hadden, dan hoeven we het niet terug te halen.
        if (nrs[0] === next.sync.since + 1) next.sync.since = nrs.at(-1);
      });
      return true;
    };
    for (const k of dirty) {
      const { t, nr } = s.sync.meta[k];
      let v = flat[k] ?? null;
      if (k.startsWith('p:') && v) {
        v = await store.getPhoto(k.slice(2));
        if (!v) { await commit(next => { if (next.sync.meta[k]?.t === t) next.sync.meta[k].dirty = false; }); continue; }
      }
      const row = { ...await seal(keys, { k, t, v }), nr };
      if (batch.length && (batch.length >= 100 || size + row.d.length > 2000000)) {
        const done = await send();
        if (done !== true) return done;
      }
      batch.push({ k, t, row });
      size += row.d.length;
    }
    const done = await send();
    if (done !== true) return done;
    if (!conflict && !Object.values(store.get().sync.meta).some(m => m.dirty)) {
      await commit(next => { next.sync.last = Date.now(); });
      return 'ok';
    }
  }
  return 'ok';
}
