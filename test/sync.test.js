import test from 'node:test';
import assert from 'node:assert/strict';
import * as Y from '../js/sync.js';
import { emptyState } from '../js/logic.js';
import * as B from '../js/birth.js';
import { TASKS } from '../js/data.js';
import { readFileSync } from 'node:fs';
import * as N from '../js/names.js';

const phone = (t, extra) => { const s = { ...emptyState(), due: '2027-04-18', ...extra }; s.sync = Y.newLink(s, 'x', t); return s; };
const edit = (s, f, now) => { const n = structuredClone(s); f(n); Y.mark(s, n, now); return n; };
const rows = (s, ks) => { const f = Y.flatten(s); return ks.map((k, i) => ({ k, t: s.sync.meta[k].t, v: k[0] === 'p' && f[k] ? 'data' : f[k] ?? null, nr: i + 1 })); };
const app = (id, title) => ({ id, title, when: '2027-01-01T10:00', place: '', notes: '', questions: [] });

test('laatste wijziging wint op beide telefoons', () => {
  const start = phone(1, { appointments: [app('a', 'oud')] });
  const a = edit(start, s => { s.appointments[0].title = 'A'; }, 100);
  const b = edit(start, s => { s.appointments[0].title = 'B'; s.done.nipt = true; }, 200);
  const a2 = Y.merge(a, rows(b, ['a:a', 'v:nipt'])).next;
  const b2 = Y.merge(b, rows(a, ['a:a'])).next;
  assert.equal(a2.appointments[0].title, 'B');
  assert.equal(b2.appointments[0].title, 'B');
  assert.ok(a2.done.nipt);
  assert.ok(b2.sync.meta['a:a'].dirty, 'de winnaar stuurt opnieuw');
  assert.ok(!a2.sync.meta['a:a'].dirty);
});
test('gelijk tijdstip geeft overal dezelfde uitkomst', () => {
  const s = phone(1, { appointments: [app('a', 'oud')] });
  const a = edit(s, x => { x.appointments[0].title = 'A'; }, 100), b = edit(s, x => { x.appointments[0].title = 'B'; }, 100);
  assert.equal(Y.merge(a, rows(b, ['a:a'])).next.appointments[0].title, Y.merge(b, rows(a, ['a:a'])).next.appointments[0].title);
});
test('verwijderen gaat mee; aansluiten overschrijft niets', () => {
  const s = phone(5, { appointments: [app('a', 'x')] });
  const gone = edit(s, x => { x.appointments = []; }, 50);
  const joiner = phone(0, { due: '2027-04-20', appointments: [app('a', 'x'), app('b', 'eigen')] });
  const n = Y.merge(joiner, rows(gone, ['a:a', 's'])).next;
  assert.deepEqual(n.appointments.map(x => x.id), ['b']);
  assert.equal(n.due, '2027-04-18');
  assert.ok(n.sync.meta['a:b'].dirty);
});
test('foto blijft als de winnende dagboekregel hem nog gebruikt', () => {
  const s = phone(1, { diary: [{ id: 'd', date: '2026-12-01', text: '', photo: 'foto1' }] });
  const removed = edit(s, x => { x.diary[0].photo = false; }, 100);
  const kept = edit(s, x => { x.diary[0].text = 'mooi'; }, 200);
  const m = Y.merge(kept, rows(removed, ['d:d', 'p:foto1']));
  assert.deepEqual(m.dels, []);
  assert.ok(m.next.sync.meta['p:foto1'].dirty);
  const m2 = Y.merge(s, rows(removed, ['d:d', 'p:foto1']));
  assert.deepEqual(m2.dels, ['foto1']);
});
test('versleuteling en koppelcode', async () => {
  const secret = Y.newSecret();
  assert.equal(Y.readCode(`Hoi! ${Y.codeOf(secret)}\n`), secret);
  assert.equal(Y.readCode('zwanger.kort'), null);
  const keys = await Y.keysFor(secret);
  const row = await Y.seal(keys, { k: 'a:1', t: 3, v: 'geheim é' });
  assert.ok(!atob(row.d).includes('geheim'));
  assert.deepEqual(await Y.unseal(keys, { ...row, nr: 9 }), { k: 'a:1', t: 3, v: 'geheim é', nr: 9 });
  const other = await Y.keysFor(Y.newSecret());
  await assert.rejects(Y.unseal(other, row));
  await assert.rejects(Y.unseal(keys, { ...row, k: 'f'.repeat(64) }));
});
test('namen: los kiezen, samen een lijst', () => {
  assert.equal(new Set(N.NAMES.map(n => n.name)).size, N.NAMES.length);
  for (const n of N.NAMES) assert.equal(N.tidyName(n.name), n.name);
  assert.equal(N.tidyName(' anne-fleur '), 'Anne-fleur');
  for (const bad of ['', '__proto__', '<b>', '123']) assert.equal(N.tidyName(bad), null);
  const s = phone(1, {});
  const a = { ...edit(s, x => { x.votes.a.Emma = 'ja'; x.votes.a.Noah = 'ja'; x.ownNames.push({ name: 'Zilver', g: 'b' }); }, 100), me: 'a' };
  const b = { ...edit(s, x => { x.votes.b.Emma = 'ja'; x.votes.b.Noah = 'nee'; }, 120), me: 'b' };
  const b2 = Y.merge(b, rows(a, ['na:Emma', 'na:Noah', 'e:Zilver'])).next;
  assert.deepEqual(N.matches(b2), ['Emma']);
  assert.equal(b2.me, 'b');
  assert.equal(N.deck(b2, 'b', 'm')[0].name, 'Zilver');
  assert.ok(!N.deck(b2, 'b', 'alles').some(n => n.name === 'Emma'));
});
test('bijwerken vanaf een versie die namen niet kende, wist niets', () => {
  const a = edit(phone(1, {}), x => { x.votes.a.Emma = 'ja'; }, 100);
  const old = phone(1, {}); // versie 1.3: heeft de regel gezien, maar niet bewaard
  delete old.sync.kinds; old.sync.since = 7; old.sync.meta['na:Emma'] = { t: 100, nr: 1 };
  const up = Y.relearn(old);
  assert.equal(up.sync.since, 0);
  const n = Y.merge(up, rows(a, ['na:Emma'])).next;
  assert.equal(n.votes.a.Emma, 'ja');
  assert.ok(!n.sync.meta['na:Emma'].dirty);
  assert.equal(Y.relearn(n), n);
});
test('geboorteplan en koffer lopen gelijk', () => {
  const ids = [...B.PLAN.flatMap(g => g.items.map(i => i.id)), ...B.BAG.flatMap(g => g.items.map(i => i[0]))];
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(TASKS.filter(t => t.page).map(t => t.page), ['plan', 'koffer']);
  const s = phone(1, {});
  const a = edit(s, x => { x.plan.pijn = { picks: ['Ademhaling'], text: 'Rustig aan' }; x.bag.id = 'in'; x.bag.bh = 'niet'; x.bagItems.push({ id: 'eigen-1', title: 'Kussen', group: 'jij' }); }, 100);
  const b = Y.merge(s, rows(a, ['g:pijn', 'k:id', 'k:bh', 'ke:eigen-1'])).next;
  assert.deepEqual([b.plan, b.bag, b.bagItems], [a.plan, a.bag, a.bagItems]);
  assert.equal(B.bagCount(b).packed, 1);
  assert.match(B.planText(b), /pijnstilling\?\n- Ademhaling\n- Rustig aan/);
  const c = edit(b, x => { delete x.plan.pijn; }, 200);
  assert.deepEqual(Y.merge(a, rows(c, ['g:pijn'])).next.plan, {});
});
test('inhoud is Belgisch', () => {
  for (const t of TASKS) if (t.url) assert.match(new URL(t.url).hostname, /\.be$/, t.id);
  for (const f of ['app', 'data', 'birth']) {
    assert.doesNotMatch(readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8'), /verloskundige|nederland|rijksoverheid|rivm|\bpns\b|UWV|wekenprik|wekenecho|vluchtkoffer|ruggenprik|zorgpas/i, f);
  }
});
