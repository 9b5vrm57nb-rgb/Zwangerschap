import { gestation } from './logic.js';

export const SYMPTOMS = [
  ['misselijk', 'Misselijk'], ['braken', 'Braken'], ['moe', 'Moe'], ['slaap', 'Slecht geslapen'], ['hoofdpijn', 'Hoofdpijn'],
  ['duizelig', 'Duizelig'], ['maagzuur', 'Brandend maagzuur'], ['constipatie', 'Constipatie'], ['rug', 'Rugpijn'], ['bekken', 'Bekkenpijn'],
  ['hardebuik', 'Harde buiken'], ['krampen', 'Krampen in de benen'], ['gezwollen', 'Gezwollen handen of voeten'], ['adem', 'Kortademig'],
  ['borsten', 'Gevoelige borsten'], ['jeuk', 'Jeuk'], ['plassen', 'Pijn bij het plassen'], ['stemming', 'Somber of angstig'],
];
export const LEVELS = { 1: 'beetje', 2: 'erg' };

// Alarmsignalen volgens onder meer UZA, UZ Gent, UZ Leuven en Gezondheid en Wetenschap.
export const ALARM = [
  'hevige hoofdpijn, of hoofdpijn die niet overgaat',
  'wazig zien, vlekken of lichtflitsen',
  'hevige pijn in je buik of boven in je buik',
  'plots gezwollen gezicht, handen of voeten',
  'bloedverlies of vochtverlies',
  'een baby die minder beweegt dan je gewend bent',
  'koorts, of als je het niet vertrouwt',
];

// Wat te doen bij een ingevulde klacht. De app stelt nooit gerust; geen tekst betekent niet dat het veilig is.
export function advice(levels, days) {
  const l = id => levels[id] ?? 0;
  return [
    l('hoofdpijn') === 2 && 'Erge hoofdpijn: bel nu het verloskwartier of je arts.',
    l('gezwollen') === 2 && 'Erg gezwollen: bel vandaag nog. Kwam het plots, of heb je ook hoofdpijn, vlekken voor je ogen of pijn boven in je buik, bel dan nu.',
    l('hardebuik') > 0 && days < 259 && 'Harde buiken vóór 37 weken: komen ze regelmatig of doen ze pijn, bel dan nu het verloskwartier.',
    l('adem') === 2 && 'Erg kortademig: bel nu je arts. Krijg je plots moeilijk lucht of heb je pijn op je borst, bel 112.',
    l('duizelig') === 2 && 'Erg duizelig: bel vandaag nog je arts of vroedvrouw.',
    l('braken') === 2 && 'Moet je meer dan drie keer per dag braken of hou je geen drinken binnen, bel dan vandaag nog je arts of vroedvrouw.',
    l('plassen') > 0 && 'Pijn bij het plassen: neem vandaag nog contact op met je arts. Het kan een blaasontsteking zijn.',
    l('jeuk') > 0 && 'Jeuk: vertel het aan je arts of vroedvrouw. Bel vandaag nog als het erg is of op je handpalmen en voetzolen zit.',
    l('stemming') === 2 && 'Voel je je erg somber of angstig, praat er dan over met je huisarts of vroedvrouw. Denk je aan zelfdoding, bel dan gratis 1813, dag en nacht.',
  ].filter(Boolean);
}

export function parseWeight(text) {
  const t = text.trim().replace(',', '.');
  if (!/^\d{2,3}(\.\d{1,2})?$/.test(t)) return null;
  const kg = Math.round(Number(t) * 10) / 10;
  return kg >= 30 && kg <= 250 ? kg : null;
}
export const kilo = n => n.toLocaleString('nl-BE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const weightList = state => Object.keys(state.weights).sort().map(date => ({ date, kg: state.weights[date] }));

// Schaal en punten voor een grafiek. points: { x: dagen, v: waarde }; min: kleinste hoogte van de schaal.
export function chartModel(points, box, min = 3) {
  const xs = points.map(p => p.x), ys = points.map(p => p.v);
  const widen = (lo, hi, least) => { const extra = Math.max(0, least - (hi - lo)) / 2; return [lo - extra, hi + extra]; };
  let [x0, x1] = widen(Math.min(...xs), Math.max(...xs), 21);
  if (x0 < 0) { x1 -= x0; x0 = 0; }
  const span = widen(Math.min(...ys), Math.max(...ys), min);
  const step = [0.2, 0.5, 1, 2, 5, 10, 20, 50].find(s => (span[1] - span[0]) / s <= 4) ?? 100;
  const n0 = Math.floor(span[0] / step + 1e-9), n1 = Math.ceil(span[1] / step - 1e-9);
  const x = d => box.l + ((d - x0) / (x1 - x0)) * (box.r - box.l);
  const y = v => box.b - ((v / step - n0) / (n1 - n0)) * (box.b - box.t);
  const wStep = [1, 2, 4, 8, 13, 26].find(s => (x1 - x0) / 7 / s <= 6) ?? 52;
  const weeks = [];
  for (let w = Math.ceil(x0 / 7 / wStep) * wStep; w * 7 <= x1; w += wStep) weeks.push({ w, x: x(w * 7) });
  const grid = [];
  for (let n = n0; n <= n1; n++) grid.push({ v: Math.round(n * step * 10) / 10, y: y(n * step) });
  return { weeks, grid, dots: points.map((p, i) => ({ ...p, x: x(xs[i]), y: y(p.v) })) };
}

export function healthText(state, today, longDate) {
  const since = Object.keys(state.checkins).filter(d => { const g = gestation(today, d); return g.left >= 0 && g.left < 28; }).sort();
  const count = SYMPTOMS.map(([id, name]) => {
    const days = since.filter(d => state.checkins[d].levels[id]);
    const bad = days.filter(d => state.checkins[d].levels[id] === 2).length;
    return days.length ? { n: days.length, line: `- ${name}: ${days.length} ${days.length === 1 ? 'dag' : 'dagen'}${bad ? `, waarvan ${bad} erg` : ''}` } : null;
  }).filter(Boolean).sort((a, b) => b.n - a.n).map(x => x.line);
  const notes = since.filter(d => state.checkins[d].text).map(d => `- ${longDate(d)}: ${state.checkins[d].text}`);
  const w = weightList(state).map(p => `- ${longDate(p.date)}: ${kilo(p.kg)} kg`);
  const g = gestation(state.due, today);
  return [`Overzicht op ${longDate(today)}, ${g.week}+${g.day} weken zwanger`,
    `Klachten in de laatste 4 weken (${since.length} ${since.length === 1 ? 'dag' : 'dagen'} ingevuld)\n${count.join('\n') || '- geen'}`,
    notes.length && `Notities\n${notes.join('\n')}`, w.length && `Gewicht\n${w.join('\n')}`].filter(Boolean).join('\n\n');
}
