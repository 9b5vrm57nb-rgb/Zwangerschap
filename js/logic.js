// Rekenwerk zonder scherm of opslag, zodat het te testen is.
const DAY = 86400000;
const MIN = 60000;

// 'JJJJ-MM-DD' naar dagnummer. Via UTC, zodat zomer- en wintertijd geen dag schelen.
export const dayNumber = iso => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / DAY;
};
export const addDays = (iso, n) => new Date((dayNumber(iso) + n) * DAY).toISOString().slice(0, 10);
const p2 = n => String(n).padStart(2, '0');
export const localISO = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const localMinute = (d = new Date()) => `${localISO(d)}T${p2(d.getHours())}:${p2(d.getMinutes())}`;

export const dueFromPeriod = iso => addDays(iso, 280);

export function gestation(due, date) {
  const left = dayNumber(due) - dayNumber(date);
  const days = 280 - left;
  return { days, left, week: Math.floor(days / 7), day: ((days % 7) + 7) % 7 };
}
// Alleen een datum die bij een lopende zwangerschap past.
export function dueIsPlausible(due, today) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(due || '')) return false;
  const { days } = gestation(due, today);
  return days >= 0 && days <= 308;
}

export function taskPhase(task, week) {
  if (week < task.from) return 'later';
  return task.to != null && week > task.to ? 'over' : 'nu';
}

export function clock(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${p2(s % 60)}`;
}

/* Herkent een regelmatig patroon: een uur lang weeën, gemiddeld om de 5 minuten of
   vaker en gemiddeld minstens 40 seconden lang. Belgische ziekenhuizen noemen meestal
   weeën om de 5 minuten gedurende een uur; hier de ruime kant, zodat de app eerder zegt: bel. */
export function analyseContractions(list, now) {
  const c = list.filter(x => x.end).sort((a, b) => a.start - b.start);
  const last = c.at(-1);
  if (!last || now - last.end > 20 * MIN) return { count: 0, regular: false };
  let i = c.length - 1;
  while (i > 0 && c[i].start - c[i - 1].start <= 10 * MIN) i--;
  const from = Math.max(i, c.findIndex(x => x.start >= last.start - 65 * MIN));
  const run = c.slice(from);
  const span = last.start - run[0].start;
  const interval = run.length > 1 ? span / (run.length - 1) : null;
  const duration = run.reduce((s, x) => s + x.end - x.start, 0) / run.length;
  return {
    count: run.length, interval, duration,
    regular: span >= 55 * MIN && interval <= 5 * MIN && duration >= 40000,
  };
}

const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
const str = (x, max = 20000) => (typeof x === 'string' ? x.slice(0, max) : '');
const list = x => (Array.isArray(x) ? x.filter(isObj) : []);
const isDate = x => /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(dayNumber(x));

const isMinute = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(x);

// De velden van de noodkaart: naam, vraag, soort veld.
export const CARD = [
  ['name', 'Naam'], ['born', 'Geboortedatum'], ['blood', 'Bloedgroep'], ['allergies', 'Allergieën'], ['meds', 'Medicatie'], ['medical', 'Medische info'],
  ['hospital', 'Ziekenhuis'], ['address', 'Adres van het ziekenhuis'], ['doctor', 'Gynaecoloog of vroedvrouw'], ['contact', 'Contactpersoon'], ['contactPhone', 'Telefoon contactpersoon'],
];

export const emptyState = () => ({
  due: '', phone: '', callRule: '', appointments: [], tasks: [], done: {}, diary: [], contractions: [], running: null, sync: null,
  // me: wie deze telefoon gebruikt (a = zwanger, b = partner); blijft op dit toestel.
  ownNames: [], votes: { a: {}, b: {} }, me: null,
  // plan: antwoorden per onderwerp; bag: 'in' of 'niet' (niet nodig) per spul.
  plan: {}, bag: {}, bagItems: [],
  // Per datum. Privé: gaat niet naar de andere telefoon; die keuze blijft op dit toestel.
  weights: {}, checkins: {}, weightPrivate: false, checkinsPrivate: false,
  // Losse vragen voor de eerstvolgende afspraak; done is het nummer van de afspraak waar ze gesteld zijn.
  questions: [],
  // profile: past de voedingslijst aan. meds: medicatie met tijden; taken: 'datum|nummer|tijd'. moves: tijdstippen waarop de baby is gevoeld.
  profile: { toxo: '', diabetes: false }, meds: [], taken: {}, moves: [],
  // Noodkaart. remind: er is minstens één telefoon met herinneringen.
  card: null, remind: false,
  // Voor geboortekaartjes en doopsuiker.
  guests: [],
  // Na de geboorte. baby: { born, name, doctor }; logs: voeding, slaap, luier, temperatuur; growth per datum.
  baby: null, logs: [], growth: {},
});

const votes = v => Object.fromEntries(Object.entries(isObj(v) ? v : {}).filter(([, x]) => x === 'ja' || x === 'nee'));
// Neem alleen over wat we kennen en wat klopt; voor een kopie en voor de andere telefoon.
export function cleanState(s) {
  return {
    ...emptyState(), due: isDate(s.due) ? s.due : '', phone: str(s.phone, 40), callRule: str(s.callRule),
    appointments: list(s.appointments).filter(a => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(a.when)).map(a => ({
      id: str(a.id, 60), title: str(a.title), when: a.when, place: str(a.place), notes: str(a.notes),
      questions: list(a.questions).map(q => ({ text: str(q.text), done: !!q.done })),
    })),
    tasks: list(s.tasks).map(t => ({ id: str(t.id, 60), title: str(t.title) })),
    done: Object.fromEntries(Object.entries(isObj(s.done) ? s.done : {}).filter(([, v]) => v === true)),
    // photo is false, een fotonummer, of true (oude vorm: het nummer is dat van de regel zelf)
    diary: list(s.diary).filter(d => isDate(d.date)).map(d => ({
      id: str(d.id, 60), date: d.date, text: str(d.text), photo: d.photo === true || str(d.photo, 60) || false,
    })),
    contractions: list(s.contractions).filter(c => c.start > 0 && c.end >= c.start).map(c => ({ start: c.start, end: c.end })),
    running: s.running > 0 ? s.running : null,
    ownNames: list(s.ownNames).filter(n => str(n.name, 40)).map(n => ({ name: str(n.name, 40), g: ['m', 'j'].includes(n.g) ? n.g : 'b' })),
    votes: { a: votes(s.votes?.a), b: votes(s.votes?.b) },
    plan: Object.fromEntries(Object.entries(isObj(s.plan) ? s.plan : {}).filter(([, a]) => isObj(a)).map(([id, a]) => [id, {
      picks: (Array.isArray(a.picks) ? a.picks : []).filter(x => typeof x === 'string').map(x => str(x, 200)), text: str(a.text),
    }])),
    bag: Object.fromEntries(Object.entries(isObj(s.bag) ? s.bag : {}).filter(([, x]) => x === 'in' || x === 'niet')),
    weights: Object.fromEntries(Object.entries(isObj(s.weights) ? s.weights : {}).filter(([d, kg]) => isDate(d) && kg >= 30 && kg <= 250)),
    checkins: Object.fromEntries(Object.entries(isObj(s.checkins) ? s.checkins : {}).filter(([d, c]) => isDate(d) && isObj(c)).map(([d, c]) => [d, {
      levels: Object.fromEntries(Object.entries(isObj(c.levels) ? c.levels : {}).filter(([, l]) => l === 1 || l === 2)), text: str(c.text),
    }])),
    baby: isObj(s.baby) && isMinute(s.baby.born) ? { born: s.baby.born, name: str(s.baby.name, 60), doctor: str(s.baby.doctor, 40) } : null,
    logs: list(s.logs).filter(l => ['borst', 'fles', 'slaap', 'luier', 'temp'].includes(l.type) && l.start > 0).map(l => ({
      id: str(l.id, 60), type: l.type, start: l.start, note: str(l.note, 2000),
      ...(l.type === 'borst' || l.type === 'slaap' ? { end: l.end >= l.start ? l.end : null } : {}),
      ...(l.type === 'borst' ? { side: l.side === 'r' ? 'r' : 'l' } : {}),
      ...(l.type === 'fles' ? { ml: l.ml > 0 ? l.ml : 0 } : {}),
      ...(l.type === 'luier' ? { kind: ['stoel', 'beide'].includes(l.kind) ? l.kind : 'plas' } : {}),
      ...(l.type === 'temp' ? { temp: Number(l.temp) || 0 } : {}),
    })),
    guests: list(s.guests).filter(g => str(g.name)).map(g => ({ id: str(g.id, 60), name: str(g.name, 200), address: str(g.address, 500), sugar: g.sugar > 0 ? g.sugar : 0, card: !!g.card, given: !!g.given })),
    growth: Object.fromEntries(Object.entries(isObj(s.growth) ? s.growth : {}).filter(([d, m]) => isDate(d) && isObj(m)).map(([d, m]) => [d,
      Object.fromEntries(['g', 'cm', 'hc'].filter(k => m[k] > 0).map(k => [k, m[k]]))])),
    questions: list(s.questions).filter(q => str(q.text)).map(q => ({ id: str(q.id, 60), text: str(q.text, 500), done: str(q.done, 60) || false })),
    card: isObj(s.card) ? Object.fromEntries(CARD.map(([k]) => [k, str(s.card[k], 500)])) : null,
    remind: s.remind === true,
    profile: { toxo: ['ja', 'nee'].includes(s.profile?.toxo) ? s.profile.toxo : '', diabetes: s.profile?.diabetes === true },
    meds: list(s.meds).filter(m => str(m.name) && isDate(m.since)).map(m => ({ id: str(m.id, 60), name: str(m.name, 100), dose: str(m.dose, 100), since: m.since,
      times: [...new Set((Array.isArray(m.times) ? m.times : []).filter(t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t)))].sort().slice(0, 4) })).filter(m => m.times.length),
    taken: Object.fromEntries(Object.entries(isObj(s.taken) ? s.taken : {}).filter(([, v]) => v === true)),
    moves: (Array.isArray(s.moves) ? s.moves : []).filter(t => Number.isFinite(t) && t > 0),
    bagItems: list(s.bagItems).map(i => ({ id: str(i.id, 60), title: str(i.title, 200), group: str(i.group, 20) })),
  };
}

export function readBackup(raw) {
  if (!isObj(raw) || raw.app !== 'zwangerschap' || !isObj(raw.state) || !isDate(raw.state.due)) {
    throw new Error('Dit is geen kopie van deze app.');
  }
  const state = { ...cleanState(raw.state), running: null };
  const photos = Object.entries(isObj(raw.photos) ? raw.photos : {})
    .filter(([, v]) => typeof v === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v));
  const have = new Set(photos.map(([k]) => k));
  state.diary.forEach(d => { if (!have.has(d.photo === true ? d.id : d.photo)) d.photo = false; });
  return { state, photos };
}
