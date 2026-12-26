import test from 'node:test';
import assert from 'node:assert/strict';
import * as Y from '../js/sync.js';
import { emptyState } from '../js/logic.js';
import * as B from '../js/birth.js';
import { TASKS } from '../js/data.js';
import { readFileSync } from 'node:fs';
import * as F from '../js/food.js';
import { icsFor } from '../js/calendar.js';
import * as K from '../js/baby.js';
import * as H from '../js/health.js';
import * as R from '../js/reminders.js';
import * as M from '../js/meds.js';
import { partnerTip } from '../js/partner.js';
import { wrap, pdf } from '../js/book.js';
import * as L from '../js/logic.js';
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
  assert.deepEqual(TASKS.filter(t => t.page).map(t => t.page), ['kaartjes', 'plan', 'koffer']);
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
  for (const t of [...TASKS, ...K.BABY_TASKS, ...K.TIPS, ...F.FOOD_SOURCES.map(([id, url]) => ({ id, url }))]) if (t.url) assert.match(new URL(t.url).hostname, /\.be$/, t.id);
  for (const f of ['app', 'data', 'birth', 'health', 'baby', 'food']) {
    assert.doesNotMatch(readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8'), /verloskundige|nederland|rijksoverheid|rivm|\bpns\b|UWV|wekenprik|wekenecho|vluchtkoffer|ruggenprik|zorgpas/i, f);
  }
});
test('klachten en gewicht; privégewicht verlaat de telefoon niet', () => {
  const s = phone(1, { weights: { '2026-12-01': 65 } });
  assert.ok(s.sync.meta['w:2026-12-01']);
  const p = edit(s, x => { x.weightPrivate = true; x.checkins['2026-12-20'] = { levels: { moe: 1 }, text: '' }; }, 100);
  assert.ok(!Object.keys(Y.flatten(p)).some(k => k.startsWith('w:')));
  const other = Y.merge(s, rows(p, ['w:2026-12-01', 'y:2026-12-20'])).next;
  assert.deepEqual([other.weights, other.checkins], [{}, p.checkins]);
  const back = Y.merge(p, [{ k: 'w:2026-12-05', t: 500, v: 70, nr: 9 }]).next;
  assert.deepEqual(back.weights, { '2026-12-01': 65 });
  assert.ok(back.weightPrivate);
  const more = edit(p, x => { x.weights['2026-12-22'] = 66; }, 200);
  assert.ok(!more.sync.meta['w:2026-12-22']);
  const shared = edit(more, x => { x.weightPrivate = false; }, 300);
  assert.ok(shared.sync.meta['w:2026-12-22'].dirty && shared.sync.meta['w:2026-12-01'].dirty);
});
test('advies en invoer', () => {
  assert.deepEqual(['68,5', '68.54', '20', 'abc', '700', ''].map(H.parseWeight), [68.5, 68.5, null, null, null, null]);
  assert.equal(H.advice({ moe: 2 }, 160).length, 0);
  assert.match(H.advice({ hoofdpijn: 2 }, 160)[0], /bel nu/);
  assert.equal(H.advice({ hardebuik: 1 }, 258).length, 1);
  assert.equal(H.advice({ hardebuik: 1 }, 259).length, 0);
  for (const [pts, min] of [[[[100, 65], [100, 65]], 3], [[[40, 60], [250, 78.4]], 3], [[[0, 3.4], [5, 3.2]], 0.8], [[[0, 3.4], [400, 10.1]], 0.8]]) {
    const m = H.chartModel(pts.map(([x, v]) => ({ x, v })), { l: 0, r: 100, t: 0, b: 100 }, min);
    for (const d of m.dots) assert.ok(d.x >= -0.01 && d.x <= 100.01 && d.y >= -0.01 && d.y <= 100.01);
    assert.ok(m.grid.length >= 3 && m.grid.length <= 7 && m.weeks.length >= 2, JSON.stringify(m));
  }
  const s = { ...emptyState(), due: '2027-04-18', weights: { '2026-12-20': 66 }, checkins: { '2026-12-20': { levels: { moe: 2 }, text: 'x' }, '2026-10-01': { levels: { jeuk: 1 }, text: '' } } };
  const t = H.healthText(s, '2026-12-23', d => d);
  assert.match(t, /Moe: 1 dag, waarvan 1 erg/); assert.doesNotMatch(t, /Jeuk/); assert.match(t, /66,0 kg/);
});
test('babyfase: optellen, leeftijd en advies', () => {
  const at = (d, hh, mm = 0) => new Date(2027, 3, d, hh, mm).getTime();
  const logs = [
    { id: '1', type: 'borst', side: 'l', start: at(20, 8), end: at(20, 8, 12) }, { id: '2', type: 'borst', side: 'r', start: at(20, 8, 15), end: at(20, 8, 25) },
    { id: '3', type: 'fles', ml: 60, start: at(20, 11) }, { id: '4', type: 'slaap', start: at(19, 23), end: at(20, 2) }, { id: '5', type: 'slaap', start: at(20, 23), end: null },
    { id: '6', type: 'luier', kind: 'beide', start: at(20, 9) }, { id: '7', type: 'luier', kind: 'plas', start: at(20, 12) },
  ];
  const d = K.daySummary(logs, '2027-04-20', at(21, 1));
  assert.deepEqual([d.feeds, d.ml, d.sleep / 3600000, d.wet, d.dirty], [2, 60, 3, 2, 1]);
  const born = '2027-04-18T10:20';
  assert.deepEqual(['2027-04-18', '2027-04-19', '2027-05-10', '2027-08-17', '2027-08-18'].map(x => K.ageText(born, x)), ['0 dagen', '1 dag', '3 weken', '3 maanden', '4 maanden']);
  assert.match(K.tempAdvice(38, 10), /ziekenhuis/); assert.match(K.tempAdvice(38.2, 60), /nu naar een arts/); assert.equal(K.tempAdvice(37.5, 10), null);
  const g = (n, date = '2027-04-22') => K.weightNote({ '2027-04-18': { g: 3500 }, [date]: { g: n } }, born);
  assert.equal(g(3300).call, false); assert.equal(g(3100).call, true); assert.equal(g(3450, '2027-05-10').call, true); assert.equal(g(3900, '2027-05-10').call, false);
  const s = phone(1, {});
  const a = edit(s, x => { x.baby = { born, name: 'Lou', doctor: '' }; x.logs = [{ id: '1', type: 'borst', start: 5, note: '', end: null, side: 'r' }, { id: '2', type: 'temp', start: 6, note: '', temp: 37.2 }]; x.growth['2027-04-18'] = { g: 3500, cm: 50.5 }; }, 100);
  const b = Y.merge(s, rows(a, ['b', 'l:1', 'l:2', 'm:2027-04-18'])).next;
  assert.deepEqual([b.baby, b.logs, b.growth], [a.baby, a.logs, a.growth]);
  assert.equal(Y.canon(Y.flatten(b)), Y.canon(Y.flatten(a)));
});
test('eten zoeken', () => {
  const first = q => F.searchFood(q)[0]?.name;
  assert.equal(new Set(F.FOODS.map(f => f.name)).size, F.FOODS.length);
  for (const f of F.FOODS) assert.ok(F.VERDICTS[f.verdict] && f.why, f.name);
  assert.equal(first('feta'), 'Feta'); assert.equal(first('AMERICAIN'), 'Américain préparé'); assert.equal(first('hesp') !== undefined, true);
  for (const q of ['feta', 'brie', 'mozzarella']) assert.equal(F.searchFood(q)[0].verdict, 'nee');
  assert.deepEqual(F.searchFood('sushi').map(f => f.verdict).sort(), ['nee', 'op']);
  assert.equal(F.searchFood('baksteen').length, 0);
  assert.ok(F.searchFood('ham').every(f => !/Champ|Alcohol/.test(f.name)) && F.searchFood('ham').length >= 2);
  const says = (q, n) => F.searchFood(q).find(f => f.name.startsWith(n))?.verdict;
  assert.deepEqual([says('hesp', 'Kookham'), says('makreel', 'Gerookte'), says('kip curry', 'Kipcurry'), says('salami', 'Salami'), says('sla', 'Voorgesneden sla'), says('smeerkaas', 'Smeltkaas'), says('tonijn', 'Tonijn uit blik'), says('cola', 'Cola')],
    ['nee', 'nee', 'nee', 'nee', 'nee', 'ja', 'op', 'op']);
  assert.ok(F.searchFood('', 'nee').every(f => f.verdict === 'nee'));
});
test('agendabestand', () => {
  const t = icsFor({ id: 'x', title: 'Echo; week 20, samen', when: '2027-01-05T10:30', place: 'é'.repeat(60) }, new Date(0));
  assert.match(t, /SUMMARY:Echo\\; week 20\\, samen\r\n/);
  assert.ok(t.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75));
  assert.ok(t.replace(/\r\n /g, '').includes(`LOCATION:${'é'.repeat(60)}`));
  assert.ok(t.includes(`DTSTART:${new Date('2027-01-05T10:30').toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`));
});
test('klachten privé en gastenlijst', () => {
  const s = phone(1, { checkins: { '2026-12-01': { levels: { moe: 1 }, text: '' } } });
  const g = { id: 'g', name: 'Oma', address: 'Straat 1\n9000 Gent', sugar: 2, card: true, given: false };
  const a = edit(s, x => { x.checkinsPrivate = true; x.guests = [g]; }, 100);
  const b = Y.merge(s, rows(a, ['y:2026-12-01', 'z:g'])).next;
  assert.deepEqual([b.checkins, b.guests], [{}, [g]]);
  const c = Y.merge(a, rows(b, ['z:g'])).next;
  assert.ok(c.checkinsPrivate && c.checkins['2026-12-01']);
});
test('herinneringen, losse vragen en noodkaart', () => {
  const now = new Date('2027-01-05T09:00').getTime(), local = r => new Date(r.at);
  const q = { id: 'q1', text: 'Mag ik vliegen?', done: false };
  const s = { ...emptyState(), due: '2027-04-18', questions: [q], appointments: [app('a', 'Echo'), { ...app('b', 'Echo'), when: '2027-01-12T10:30', place: 'UZ' }, { ...app('c', 'Later'), when: '2027-01-20T08:00' }] };
  const list = R.reminders(s, now);
  const b = list.find(r => r.id.startsWith('a:b'));
  assert.deepEqual([b.title, b.body, local(b).getHours(), local(b).getDate()], ['Morgen: Echo', 'Om 10:30, UZ. Je hebt 1 vraag klaarstaan.', 18, 11]);
  assert.equal(list.find(r => r.id.startsWith('a:c')).body, 'Om 08:00.');
  assert.ok(!list.some(r => r.id.startsWith('a:a')), 'voorbije afspraak');
  assert.ok(list.every((r, i) => r.at > now && (!i || r.at >= list[i - 1].at)));
  assert.ok(!list.some(r => /Griep/.test(r.title + r.body)));
  const rest = list.find(r => /Moederschapsrust/.test(r.title + r.body));
  assert.equal(L.gestation(s.due, L.localISO(local(rest))).week, 31);
  assert.ok(!R.reminders({ ...s, done: { moederschapsrust: true } }, now).some(r => /Moederschapsrust/.test(r.title + r.body)));
  const baby = R.reminders({ ...s, baby: { born: '2027-01-04T10:00', name: '', doctor: '' } }, now);
  assert.ok(baby.some(r => /aangeven/.test(r.title + r.body)) && !baby.some(r => /Kinderopvang/.test(r.title + r.body)));
  const p = phone(1), card = Object.fromEntries(L.CARD.map(([k]) => [k, 'x']));
  const a = edit(p, x => { x.questions = [q]; x.card = card; x.remind = true; }, 100);
  const m = Y.merge(p, rows(a, ['q:q1', 'i', 'h'])).next;
  assert.deepEqual([m.questions, m.card, m.remind], [[q], card, true]);
  assert.equal(R.nextAppointment(s, '2027-01-12T09:00').id, 'b');
});
test('medicatie en het voelen van de baby', () => {
  const med = { id: 'd', name: 'Vitamine D', dose: '1 pil', since: '2027-01-05', times: ['08:00', '20:00'] }, iron = { ...med, id: 'i', name: 'IJzer', times: ['08:00'] };
  const p = phone(1), now = new Date('2027-01-05T07:00').getTime();
  const a = edit(p, x => { x.meds = [med, iron]; x.taken[M.takenKey('2027-01-05', 'd', '08:00')] = true; x.moves = [now, now + 60000, now + 7200000]; x.profile = { toxo: 'nee', diabetes: true }; }, 100);
  const keys = Object.keys(Y.flatten(a)).filter(k => /^(j|u|o):|^f$/.test(k));
  assert.equal(keys.length, 7);
  const b = Y.merge(p, rows(a, keys)).next;
  assert.deepEqual([b.meds.map(m => m.id).sort(), b.taken, b.moves, b.profile], [['d', 'i'], a.taken, a.moves, a.profile]);
  assert.deepEqual(M.dosesOn(b, '2027-01-04'), []);
  assert.deepEqual(M.dosesOn(b, '2027-01-05').map(d => [d.time, d.med.name, d.done]), [['08:00', 'IJzer', false], ['08:00', 'Vitamine D', true], ['20:00', 'Vitamine D', false]]);
  const list = M.medReminders(b, now);
  assert.equal(list.length, 60); assert.equal(list[0].body, 'IJzer.'); assert.equal(list[2].body, 'IJzer en Vitamine D.');
  assert.deepEqual(M.moments(b.moves).map(m => m.n), [2, 1]);
  assert.equal(M.pattern(b.moves, now + 8000000), null);
  const day = 86400000, many = [0, 1, 2].map(i => now + i * day);
  assert.deepEqual([M.pattern(many, now + 3 * day).days, M.pattern(many, now + 3 * day).counts[2]], [3, 3]);
});
test('voedingslijst op maat, partner en boekje', () => {
  const says = (q, p) => F.searchFood(q, '', p)[0];
  assert.equal(says('chocolade').verdict, 'ja'); assert.equal(says('chocolade', { diabetes: true }).verdict, 'nee');
  assert.equal(says('carpaccio', { toxo: 'ja' }).verdict, 'nee'); assert.equal(says('carpaccio', { toxo: 'nee' }).notes.length, 1); assert.equal(says('carpaccio').notes.length, 0);
  const tagged = F.FOODS.filter(f => F.forProfile(f, { toxo: 'nee', diabetes: true }).notes.length).length;
  assert.equal(tagged, 10 + 8 - 1, 'elke naam in de extra uitleg bestaat; Fruit staat in beide');
  for (let w = 4; w <= 42; w++) assert.ok(partnerTip(w)?.length > 20, String(w));
  assert.deepEqual(wrap(t => t.length, 'een twee drie\n\nvier abcdefghijkl', 8), ['een twee', 'drie', '', 'vier', 'abcdefgh', 'ijkl']);
  const { chunks, size } = pdf([new Uint8Array(5), new Uint8Array(7)]), all = Buffer.concat(chunks.map(c => Buffer.from(c)));
  assert.equal(all.length, size);
  const text = all.toString('latin1'), xref = Number(text.match(/startxref\n(\d+)/)[1]);
  assert.equal(text.slice(xref, xref + 4), 'xref');
  text.slice(xref).match(/\d{10} 00000 n/g).forEach((l, i) => assert.ok(text.slice(Number(l.slice(0, 10))).startsWith(`${i + 1} 0 obj`)));
});
