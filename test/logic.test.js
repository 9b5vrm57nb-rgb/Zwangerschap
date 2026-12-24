import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';
import { gunzipSync } from 'node:zlib';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { COMPARE, compareFor } from '../js/compare.js';
import { CREDITS } from '../js/credits.js';
import { THEMES, RED } from '../js/themes.js';
import { CHANGELOG } from '../js/changelog.js';
import { TASKS, WEEKS, SIZES } from '../js/data.js';

test('weken en dagen, ook over de zomertijd heen', () => {
  assert.deepEqual(L.gestation('2027-04-18', '2027-04-18'), { days: 280, left: 0, week: 40, day: 0 });
  const g = L.gestation('2027-04-18', '2026-12-23');
  assert.equal(`${g.week}+${g.day}`, '23+3');
  assert.equal(L.gestation('2027-04-18', '2027-03-28').left - L.gestation('2027-04-18', '2027-03-29').left, 1);
  assert.equal(L.gestation(L.dueFromPeriod('2026-12-01'), '2026-12-01').days, 0);
});
test('alleen passende datums', () => {
  assert.ok(L.dueIsPlausible('2027-04-18', '2026-12-23'));
  assert.ok(!L.dueIsPlausible('2028-04-18', '2026-12-23'));
  assert.ok(!L.dueIsPlausible('2026-10-01', '2026-12-23'));
  assert.ok(!L.dueIsPlausible('', '2026-12-23'));
});
const MIN = 60000, T = Date.UTC(2027, 3, 18);
const series = (n, gap, dur) => Array.from({ length: n }, (_, i) => ({ start: T + i * gap * MIN, end: T + i * gap * MIN + dur * 1000 }));
const check = c => L.analyseContractions(c, c.at(-1).end + MIN);
test('regelmatige weeën', () => {
  assert.ok(check(series(13, 5, 60)).regular);
  assert.ok(check(series(20, 3, 45)).regular);
  assert.ok(!check(series(6, 5, 60)).regular, 'te kort bezig');
  assert.ok(!check(series(10, 8, 60)).regular, 'te ver uit elkaar');
  assert.ok(!check(series(13, 5, 20)).regular, 'te kort per wee');
  assert.equal(L.analyseContractions(series(13, 5, 60), T + 300 * MIN).count, 0, 'lang geleden');
  // Eerst uren om de 9 minuten, daarna een uur om de 4: het oude deel mag het patroon niet verbergen.
  const slow = series(20, 9, 50).map(c => ({ start: c.start - 200 * MIN, end: c.end - 200 * MIN }));
  assert.ok(check([...slow, ...series(18, 4, 60)]).regular);
});
test('kopie heen en terug, en rommel weigeren', () => {
  const photo = 'data:image/jpeg;base64,AAAA';
  const state = { ...L.emptyState(), due: '2027-04-18', diary: [{ id: 'a', date: '2026-12-01', text: 'x', photo: true }, { id: 'b', date: '2026-12-02', text: 'y', photo: true }] };
  const r = L.readBackup(JSON.parse(JSON.stringify({ app: 'zwangerschap', state, photos: { a: photo, b: 'javascript:1' } })));
  assert.deepEqual(r.photos, [['a', photo]]);
  assert.deepEqual(r.state.diary.map(d => d.photo), [true, false]);
  assert.throws(() => L.readBackup({}));
  assert.throws(() => L.readBackup(null));
});
test('inhoud is compleet', () => {
  for (let w = 0; w <= 42; w++) assert.equal(WEEKS[w]?.length, 2);
  for (let w = 9; w <= 40; w++) assert.ok(SIZES[w][0] > SIZES[w - 1][0] || w > 37, `lengte week ${w}`);
  for (let w = 15; w <= 40; w++) assert.ok(SIZES[w][1] > SIZES[w - 1][1], `gewicht week ${w}`);
  assert.deepEqual([SIZES[20], SIZES[30], SIZES[40]], [[26, 330], [41, 1500], [51, 3600]]);
  assert.equal(new Set(TASKS.map(t => t.id)).size, TASKS.length);
  assert.equal(L.taskPhase({ from: 6, to: 15 }, 15), 'nu');
  assert.equal(L.taskPhase({ from: 6, to: 15 }, 16), 'over');
});
test('versie klopt overal en alle bestanden werken offline', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.equal(sw.match(/VERSION = 'zwanger-(.+?)'/)[1], CHANGELOG[0].version);
  for (const f of readdirSync(new URL('../js/', import.meta.url))) assert.ok(sw.includes(`'js/${f}'`), f);
});
test('vergelijkingen voor elke week', () => {
  for (let w = 4; w <= 42; w++) assert.equal(compareFor(w).length, 3, `week ${w}`);
  for (const i of [0, 1, 2]) { const names = Object.values(COMPARE).map(c => c[i]); assert.equal(new Set(names).size, names.length); }
});
test('tekst is in elk palet goed leesbaar', () => {
  const lum = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const [id, t] of Object.entries(THEMES)) for (const m of ['light', 'dark']) {
    const [ground, raised, ink, soft, , tape, pale, tapeInk] = t[m], [red, redGround] = RED[m];
    for (const [a, b] of [[ink, ground], [ink, raised], [soft, ground], [soft, raised], [tapeInk, tape], [tapeInk, pale], [red, ground], [red, redGround], [ink, redGround]]) {
      assert.ok(ratio(a, b) >= (b === pale && m === 'dark' ? 3 : 4.5), `${id} ${m} ${a} op ${b}: ${ratio(a, b).toFixed(2)}`);
    }
  }
});
test('elke vergelijking heeft een kleine foto en een bronvermelding', () => {
  const credited = new Set(CREDITS.map(c => c[0]));
  for (let w = 4; w <= 40; w++) for (const c of 'abc') {
    const size = statSync(new URL(`../photos/${w}${c}.jpg`, import.meta.url)).size;
    assert.ok(size > 1500 && size < 40000, `${w}${c}: ${size}`);
    assert.ok(credited.has(`${w}${c}`), `${w}${c}`);
  }
  for (const [key, by, lic, , page] of CREDITS) {
    assert.match(page, /^https:\/\/commons\.wikimedia\.org\//, key);
    assert.match(lic, /^(CC0|CC BY|Public domain|No restrictions)/i, key);
    assert.ok(by || !/BY/.test(lic), `${key} mist de maker`);
  }
});
test('3D-modellen', async () => {
  const { MODELS, modelFor } = await import('../js/womb.js');
  assert.deepEqual([modelFor(4), modelFor(5), modelFor(23), modelFor(42)], [null, 5, 24, 40]);
  assert.ok(statSync(new URL('../modellen/wand.webp', import.meta.url)).size > 2000);
  for (const m of MODELS) {
    const b = gunzipSync(readFileSync(new URL(`../modellen/${m}.bin`, import.meta.url)));
    const points = b.readUInt32LE(4), faces = b.readUInt32LE(8), pad = n => n + ((4 - (n % 4)) % 4);
    assert.equal(b.toString('latin1', 0, 4), 'BAB2');
    assert.ok(points < 65536);
    assert.equal(b.length, pad(16 + points * 6) + points * 8 + faces * 6, `model ${m}`);
    for (const f of [`${m}.webp`, `${m}n.webp`]) assert.equal(readFileSync(new URL(`../modellen/${f}`, import.meta.url)).toString('latin1', 8, 12), 'WEBP', f);
  }
});
