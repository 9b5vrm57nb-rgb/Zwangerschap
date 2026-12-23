import { dayNumber, localISO } from './logic.js';

const MIN = 60000, HOUR = 60 * MIN;
export const TYPES = { borst: 'Borst', fles: 'Fles', slaap: 'Slaap', luier: 'Luier', temp: 'Temperatuur' };
export const SIDES = { l: 'links', r: 'rechts' };
export const DIAPERS = { plas: 'Plas', stoel: 'Stoelgang', beide: 'Plas en stoelgang' };

export const ageDays = (born, date) => dayNumber(date) - dayNumber(born.slice(0, 10));
export function ageText(born, date) {
  const d = ageDays(born, date);
  if (d < 14) return `${d} ${d === 1 ? 'dag' : 'dagen'}`;
  if (d < 91) return `${Math.floor(d / 7)} weken`;
  const m = ageMonths(born, date);
  return m < 24 ? `${m} maanden` : `${Math.floor(m / 12)} jaar`;
}
export function ageMonths(born, date) {
  const [y, m, d] = born.slice(0, 10).split('-').map(Number), [y2, m2, d2] = date.split('-').map(Number);
  return (y2 - y) * 12 + m2 - m - (d2 < d ? 1 : 0);
}
export function span(ms) {
  const m = Math.max(0, Math.floor(ms / MIN));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} u ${m % 60 ? `${m % 60} min` : ''}`.trim();
}

const dayStart = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
const nextStart = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d + 1).getTime(); };

// Links en rechts vlak na elkaar is één voeding.
export function feedings(logs) {
  const list = logs.filter(l => l.type === 'borst' || l.type === 'fles').sort((a, b) => a.start - b.start);
  const out = [];
  for (const l of list) {
    const prev = out.at(-1), end = l.end ?? l.start;
    if (prev && l.start - prev.end < 30 * MIN) { prev.end = Math.max(prev.end, end); prev.logs.push(l); } else out.push({ start: l.start, end, logs: [l] });
  }
  return out;
}
export function daySummary(logs, iso, now) {
  const a = dayStart(iso), b = nextStart(iso);
  const here = logs.filter(l => l.start >= a && l.start < b);
  const sleep = logs.filter(l => l.type === 'slaap').reduce((s, l) => s + Math.max(0, Math.min(l.end ?? now, b) - Math.max(l.start, a)), 0);
  const diaper = (...k) => here.filter(l => l.type === 'luier' && k.includes(l.kind)).length;
  return {
    feeds: feedings(logs).filter(f => f.start >= a && f.start < b).length,
    ml: here.reduce((s, l) => s + (l.type === 'fles' ? l.ml : 0), 0),
    sleep, wet: diaper('plas', 'beide'), dirty: diaper('stoel', 'beide'), any: here.length > 0 || sleep > 0,
  };
}
export const logDay = l => localISO(new Date(l.start));

export function tempAdvice(temp, days) {
  if (temp >= 38 && days < 31) return 'Koorts bij een baby jonger dan 1 maand: ga nu naar het ziekenhuis.';
  if (temp >= 38 && days < 92) return 'Koorts bij een baby jonger dan 3 maanden: ga nu naar een arts. Bel buiten de uren de wachtdienst of spoed.';
  if (temp >= 38) return 'Je baby heeft koorts. Bel een arts als je baby suf is, slecht drinkt, weinig plast of als je het niet vertrouwt.';
  if (temp < 36 && days < 92) return 'Dit is laag. Leg je baby huid-op-huid onder een deken, meet opnieuw en bel een arts als het niet snel stijgt of je baby suf is.';
  return null;
}
// Pasgeborenen vallen eerst af; tot 10% kan, en na ongeveer 2 weken is het geboortegewicht terug.
export function weightNote(growth, born) {
  const list = Object.keys(growth).filter(d => growth[d].g).sort().map(d => ({ d, g: growth[d].g }));
  const first = list[0], last = list.at(-1);
  if (list.length < 2 || first.d !== born.slice(0, 10)) return null;
  const days = ageDays(born, last.d), pct = ((last.g - first.g) / first.g) * 100;
  const late = days > 14 && last.g < first.g;
  const text = `${pct < 0 ? '−' : '+'}${Math.abs(pct).toLocaleString('nl-BE', { maximumFractionDigits: 1 })}% sinds de geboorte.`;
  return { text, call: pct < -10 || late };
}

export const ALARM = [
  'een temperatuur van 38 °C of meer, als je baby jonger is dan 3 maanden',
  'een baby die suf of slap is, of moeilijk wakker wordt',
  'een baby die nauwelijks drinkt of plast',
  'moeilijk ademen of een grauwe of blauwe kleur: bel 112',
  'stuipen of wegvallen: bel 112',
];
export const ALARM_PARENT = [
  'plots veel bloedverlies, grote klonters of een slechte geur',
  'koorts boven 38 °C, of aanhoudende buikpijn',
  'een pijnlijke, rode borst',
  'hevige hoofdpijn of vlekken voor je ogen',
];
export const TIPS = [
  { title: 'Drinken', text: 'In de eerste weken drinkt een baby aan de borst meestal 8 tot 12 keer per 24 uur. Is de voeding na dag 4 of 5 goed op gang, dan zie je minstens 6 plasluiers per dag. Zijn het er minder, bel dan je vroedvrouw.', url: 'https://www.gezondheidenwetenschap.be/richtlijnen/borstvoeding' },
  { title: 'Veilig slapen', text: 'Leg je baby altijd op de rug, in een eigen bedje op jullie kamer, zeker de eerste 6 maanden. Hou de kamer rond 18 °C. Gebruik een passende slaapzak, geen dekbed of kussen.', url: 'https://www.kindengezin.be/nl/faq/veilig-slapen' },
];

// from en to zijn weken na de geboorte. Zelfde id als tijdens de zwangerschap: een vinkje blijft staan.
export const BABY_TASKS = [
  { id: 'aangifte', title: 'Geboorte aangeven bij de gemeente', from: 0, to: 1, when: 'Binnen 15 dagen na de geboorte', text: 'In de gemeente waar de baby is geboren.', url: 'https://www.vlaanderen.be/en/declaration-of-birth' },
  { id: 'ziekenfonds', title: 'Baby inschrijven bij het ziekenfonds', from: 0, to: 4, when: 'Zo snel mogelijk', text: 'Met het uittreksel uit de geboorteakte. Verwittig ook je hospitalisatieverzekering, meestal binnen 30 dagen.', url: 'https://www.kindengezin.be/nl/thema/zwangerschap-en-geboorte/voorbereiden-op-de-geboorte/financiele-aspect-van-zwangerschap-en' },
  { id: 'bloedtest', title: 'Bloedtest van de pasgeborene', from: 0, to: 1, when: 'Eerste dagen', text: 'Een gratis onderzoek naar aangeboren aandoeningen, dat op tijd moet gebeuren. Vraag je vroedvrouw of het al is afgenomen.', url: 'https://www.cm.be/jonge-gezinnen/nl/thema/kinderen/gezondheid/je-pasgeboren-baby-en-zijn-gezondheid' },
  { id: 'huisbezoek', title: 'Huisbezoek van Kind en Gezin', from: 0, to: 4, when: 'Eerste weken', text: 'De verpleegkundige weegt en meet je baby. Vraag ook wanneer de gehoortest is en waar het consultatiebureau is.', url: 'https://www.kindengezin.be/nl/thema/ontwikkeling-en-gedrag/groei/groei-en-groeicurves' },
  { id: 'startbedrag', title: 'Startbedrag van het Groeipakket aanvragen', from: 0, to: 8, when: 'Als je dat nog niet deed', text: 'In Vlaanderen. In Brussel en Wallonië vraag je het aan bij je kinderbijslagfonds.', url: 'https://www.vlaanderen.be/en/vlaams-groeipakket/allowances/startbedrag-for-birth-or-adoption' },
  { id: 'geboorteverlof', title: 'Geboorteverlof van je partner opnemen', from: 0, to: 16, when: 'Binnen 4 maanden na de geboorte', text: '20 dagen voor werknemers.', url: 'https://www.belgium.be/nl/werk/verlof_en_loopbaanonderbrekingen/vaderschapsverlof_en_geboorteverlof_voor_meeouders' },
  { id: 'postnataal', title: 'Controle na de bevalling', from: 3, to: 8, when: 'Ongeveer 6 weken na de bevalling', text: 'Bij je gynaecoloog of vroedvrouw. Vertel ook hoe je je voelt.', url: 'https://www.kindengezin.be/nl/thema/zwangerschap-en-geboorte/na-de-geboorte/postnataal-onderzoek-en-ongemakken' },
  ...[['v8', 6, 9, '8 weken', 'Het eerste moment. Het vaccin tegen polio is verplicht. Rotavirus is niet gratis, maar wordt wel terugbetaald.'], ['v12', 10, 13, '12 weken', 'Het tweede moment.'], ['v16', 14, 18, '16 weken', 'Het derde moment.'],
    ['v52', 50, 56, '12 maanden', 'Onder meer tegen mazelen, bof en rubella.'], ['v65', 63, 70, '15 maanden', 'Met de herhaling van het vaccin tegen polio.']].map(([id, from, to, at, text]) => (
    { id, title: `Vaccins op ${at}`, from, to, when: `Rond ${at}`, text: `${text} Bij Kind en Gezin of je arts.`, url: 'https://www.laatjevaccineren.be/beleid/basisvaccinatieschema' })),
];
