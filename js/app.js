import * as L from './logic.js';
import * as db from './db.js';
import { SIZES, WEEKS, TASKS, CALL_NOW } from './data.js';
import * as Y from './sync.js';
import * as N from './names.js';
import * as B from './birth.js';
import * as H from './health.js';
import * as K from './baby.js';
import * as F from './food.js';
import { compareFor, nameOf } from './compare.js';
import { CREDITS } from './credits.js';
import { THEMES, themeNow, setTheme, applyTheme } from './themes.js';
import * as R from './reminders.js';
import * as P from './push.js';
import * as M from './meds.js';
import { partnerTip } from './partner.js';
import { icon } from './icons.js';
import { icsFor } from './calendar.js';
import { CHANGELOG } from './changelog.js';

applyTheme();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

const main = document.getElementById('main');
const nav = document.getElementById('nav');
const PREGNANT_TABS = [['week', 'Week'], ['afspraken', 'Afspraken'], ['regelen', 'Regelen'], ['dagboek', 'Dagboek'], ['meer', 'Meer']];
const BABY_TABS = [['baby', 'Vandaag'], ['afspraken', 'Afspraken'], ['regelen', 'Regelen'], ['dagboek', 'Dagboek'], ['meer', 'Meer']];
const tabs = () => (S.baby ? BABY_TABS : PREGNANT_TABS);
let S = L.emptyState();
let tab = 'week';
let shownWeek = null;
let shownDate = L.localISO();

/* ---------- hulpjes ---------- */

// Bouwt elementen. Tekst gaat altijd als tekst de pagina in, nooit als HTML.
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(Infinity).filter(k => k != null && k !== false));
  return el;
}
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const fmt = (iso, opts) => new Intl.DateTimeFormat('nl-BE', opts).format(new Date(iso.length === 10 ? `${iso}T12:00` : iso));
const longDate = iso => fmt(iso, { day: 'numeric', month: 'long', year: 'numeric' });
const when = iso => `${fmt(iso, { weekday: 'long', day: 'numeric', month: 'long' })} om ${iso.slice(11, 16)}`;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const now = () => L.gestation(S.due, L.localISO());
const isBorn = date => S.baby && K.ageDays(S.baby.born, date) >= 0;
// Herinneringen voor deze telefoon: die van jullie samen, en medicatie als die hier aan staat.
const allReminders = () => [...R.reminders(S), ...(P.medsOn() ? M.medReminders(S) : [])].sort((a, b) => a.at - b.at);
const recent = () => L.localMinute(new Date(Date.now() - R.GRACE));
const upcoming = () => R.nextAppointment(S, recent());
const byTime = (a, b) => (a.when < b.when ? -1 : 1);

let toastTimer;
function toast(text) {
  const t = document.getElementById('toast');
  t.textContent = text;
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), 4000);
}

// Past een kopie aan en neemt die pas over als het opslaan is gelukt. Alles gaat op volgorde.
let queue = Promise.resolve();
function inQueue(work) {
  const job = queue.then(work);
  queue = job.catch(() => {});
  return job;
}
function change(edit, store = db.saveState) {
  return inQueue(async () => {
    const next = structuredClone(S);
    edit(next);
    Y.mark(S, next);
    await store(next);
    S = next;
  }).then(() => { render(); syncSoon(800); return true; }, e => {
    console.error(e);
    toast('Opslaan is niet gelukt. Maak ruimte vrij op je telefoon en probeer het opnieuw.');
    return false;
  });
}

function field(label, input, hint) {
  return h('label', { class: 'field' }, h('span', {}, label), input, hint && h('small', {}, hint));
}
const val = (form, name) => form.elements[name].value.trim();

// Venster met een formulier. save geeft false terug als het venster open moet blijven.
function sheet(title, fields, { saveText = 'Opslaan', save, remove, danger } = {}) {
  const close = () => { dlg.close(); };
  let busy = false;
  const form = h('form', {
    onsubmit: async e => {
      e.preventDefault();
      if (busy) return;
      busy = true;
      try { if (await save(form) !== false) close(); } finally { busy = false; }
    },
  },
  h('h2', {}, title), fields,
  h('div', { class: 'actions' },
    h('button', { class: danger ? 'primary danger' : 'primary' }, saveText),
    h('button', { type: 'button', class: 'quiet', onclick: close }, 'Annuleren'),
    remove && h('button', { type: 'button', class: 'quiet red', onclick: async () => { if (await remove()) close(); } }, 'Verwijderen')));
  const dlg = h('dialog', { onclose: () => dlg.remove() }, form);
  document.body.append(dlg);
  dlg.showModal();
  return dlg;
}

/* ---------- begin ---------- */

function dueFields(due = '') {
  const input = h('input', { type: 'date', name: 'date', required: true, value: due });
  const kind = h('select', { name: 'kind' },
    h('option', { value: 'due' }, 'De uitgerekende datum'),
    h('option', { value: 'period' }, 'De eerste dag van mijn laatste menstruatie'));
  return [field('Wat weet je?', kind), field('Datum', input)];
}
function readDue(form) {
  const d = form.elements.date.value;
  const due = form.elements.kind.value === 'period' ? L.dueFromPeriod(d) : d;
  if (L.dueIsPlausible(due, L.localISO())) return due;
  toast('Deze datum past niet bij een zwangerschap van nu. Controleer de datum en wat je hebt gekozen.');
  return null;
}

function viewStart() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  return h('section', { class: 'start' },
    h('h1', {}, 'Hoe ver zijn jullie?'),
    h('p', {}, 'Vul één datum in, dan rekent de app de weken uit. Alles blijft op deze telefoon, tot je hem zelf koppelt aan die van je partner.'),
    !standalone && h('p', { class: 'note' }, 'Zet de app eerst op je beginscherm (deelknop of menu van je browser) en open hem daar. Op een iPhone nemen je gegevens die stap niet mee.'),
    h('form', { onsubmit: async e => {
      e.preventDefault();
      const due = readDue(e.target);
      if (due && await change(s => { s.due = due; })) { scrollTo(0, 0); navigator.storage?.persist?.(); }
    } }, dueFields(), h('button', { class: 'primary' }, 'Beginnen')),
    h('div', { class: 'actions' }, h('button', { class: 'quiet', onclick: joinLink }, 'Koppelcode van je partner invullen'),
      h('button', { class: 'quiet', onclick: pickBackup }, 'Kopie openen')));
}

/* ---------- week ---------- */

function tape(current, selected) {
  const weeks = [];
  for (let w = 0; w <= 42; w++) {
    weeks.push(h('button', {
      class: `mark${w < current ? ' past' : ''}${w === current ? ' today' : ''}`, 'data-week': w,
      'aria-label': `Week ${w}${w === current ? ', nu' : ''}`, 'aria-pressed': String(w === selected),
      onclick: () => { shownWeek = w; render(); main.querySelector(`[data-week="${w}"]`)?.focus({ preventScroll: true }); },
    }, h('span', {}, String(w))));
  }
  return h('div', { class: 'tape', role: 'group', 'aria-label': 'Kies een week' }, weeks);
}

function viewWeek() {
  const g = now();
  const current = Math.min(42, Math.max(0, g.week));
  const w = shownWeek ?? current;
  const size = SIZES[w];
  const [baby, you] = WEEKS[w];
  const next = upcoming();
  const todo = TASKS.filter(t => !S.done[t.id] && L.taskPhase(t, g.week) === 'nu');
  const countdown = g.left > 0 ? `Nog ${plural(g.left, 'dag', 'dagen')} tot ${longDate(S.due)}`
    : g.left === 0 ? 'Vandaag is de uitgerekende datum' : `${plural(-g.left, 'dag', 'dagen')} na ${longDate(S.due)}`;

  const near = g.days >= 252 || S.running || S.contractions.some(c => Date.now() - c.end < 86400000);
  return [
    h('header', { class: 'weekhead' }, h('h1', {}, `${plural(g.week, 'week', 'weken')} en ${plural(g.day, 'dag', 'dagen')}`), h('p', { class: 'soft' }, countdown)),
    tape(current, w),
    near && h('ul', { class: 'lines urgentline' }, pageLine('ween', S.running ? 'Er loopt een wee' : 'Weeën timen', S.running ? 'Tik om te stoppen' : 'En lezen wanneer je belt'),
      pageLine('vertrek', 'Klaar voor vertrek', 'Bellen, route, koffer en noodkaart')),
    h('section', {},
      h('div', { class: 'row' }, h('h2', {}, `Week ${w}`),
        w !== current && h('button', { class: 'quiet', onclick: () => { shownWeek = null; render(); } }, 'Naar deze week')),
      h('div', { class: 'card' },
        size && h('p', { class: 'size' }, h('strong', {}, `${String(size[0]).replace('.', ',')} cm`), size[1] && h('strong', {}, `${size[1].toLocaleString('nl-BE')} gram`),
          h('small', {}, `Gemiddeld, van kruin tot ${w < 14 ? 'stuit' : 'hiel'}`)),
        w >= 4 && [h('h3', {}, w > 40 ? 'Zo lang als, of net iets langer' : size ? 'Ongeveer zo lang als' : 'Ongeveer zo groot als'),
          h('ul', { class: 'compare' }, compareFor(w).map(x => h('li', {}, h('img', { src: x.photo, alt: '', width: 240, height: 240 }), h('span', {}, x.name))))],
        h('h3', {}, 'De baby'), h('p', {}, baby),
        h('h3', {}, 'Jij'), h('p', {}, you),
        partnerTip(w) && w >= 4 && [h('h3', {}, S.me === 'b' ? 'Voor jou als partner' : 'Voor de partner'), h('p', {}, partnerTip(w))])),
    h('section', {}, h('h2', {}, 'Wat komt eraan'),
      h('ul', { class: 'lines' },
        next ? pageLine('afspraken', next.title, when(next.when)) : pageLine('afspraken', 'Nog geen afspraak', 'Voeg je volgende raadpleging toe'),
        S.meds.length > 0 && pageLine('medicatie', 'Medicatie en vitamines', medSummary()),
        iconLine('vragen', 'Vraag opschrijven', R.openQuestions(S).length ? `${plural(R.openQuestions(S).length, 'vraag', 'vragen')} voor je volgende afspraak` : 'Voor je volgende afspraak', () => editQuestion()),
        pageLine('regelen', todo.length ? `${plural(todo.length, 'ding', 'dingen')} te regelen` : 'Alles van nu is geregeld', todo.length ? `Bijvoorbeeld: ${todo[0].title.replace(/^./, c => c.toLowerCase())}` : 'Kijk wat er later komt'))),
    g.days >= 245 && h('section', {}, h('h2', {}, 'Is je baby geboren?'), h('p', {}, 'Dan schakelt de app over naar voeding, slaap en groei.'),
      h('div', { class: 'actions' }, h('button', { class: 'primary', onclick: editBaby }, 'De baby is er'))),
    h('p', { class: 'fine' }, 'Algemene informatie, niet nagekeken door een zorgverlener. Elke baby groeit anders: je gynaecoloog en vroedvrouw kennen jouw situatie.'),
  ];
}

/* ---------- afspraken ---------- */

function editAppointment(a) {
  const isNew = !a;
  a ??= { id: newId(), title: 'Raadpleging gynaecoloog', when: '', place: '', notes: '', questions: [] };
  sheet(isNew ? 'Nieuwe afspraak' : 'Afspraak wijzigen', [
    field('Wat', h('input', { name: 'title', required: true, value: a.title, maxlength: 200 })),
    field('Wanneer', h('input', { name: 'when', type: 'datetime-local', required: true, value: a.when })),
    field('Waar', h('input', { name: 'place', value: a.place, maxlength: 300 })),
    field('Vragen om te stellen', h('textarea', { name: 'questions', rows: 4, value: a.questions.map(q => q.text).join('\n') }), 'Eén vraag per regel'),
    field('Notities', h('textarea', { name: 'notes', rows: 3, value: a.notes }), 'Bijvoorbeeld wat er is besproken'),
  ], {
    save: f => {
      const asked = new Set(a.questions.filter(q => q.done).map(q => q.text));
      const item = {
        id: a.id, title: val(f, 'title') || 'Afspraak', when: f.elements.when.value.slice(0, 16), place: val(f, 'place'), notes: val(f, 'notes'),
        questions: val(f, 'questions').split('\n').map(t => t.trim()).filter(Boolean).map(text => ({ text, done: asked.has(text) })),
      };
      return change(s => { s.appointments = [...s.appointments.filter(x => x.id !== a.id), item]; });
    },
    remove: isNew ? null : () => confirm('Deze afspraak verwijderen?') && change(s => { s.appointments = s.appointments.filter(x => x.id !== a.id); s.questions = s.questions.filter(q => q.done !== a.id); }),
  });
}

function editQuestion(q) {
  sheet(q ? 'Vraag wijzigen' : 'Vraag opschrijven', [field('Wat wil je vragen?', h('textarea', { name: 'text', rows: 3, required: true, maxlength: 500, value: q?.text ?? '' }),
    upcoming() ? `Komt bij: ${upcoming().title}, ${when(upcoming().when)}. Stel je hem dan niet, dan schuift hij door.` : 'Komt vanzelf bij je volgende afspraak zodra je die toevoegt.')], {
    save: f => {
      const text = val(f, 'text');
      if (!text) return false;
      return change(s => { const x = s.questions.find(y => y.id === q?.id); if (x) x.text = text; else s.questions.push({ id: newId(), text, done: false }); });
    },
    remove: q && (() => change(s => { s.questions = s.questions.filter(x => x.id !== q.id); })),
  });
}
const editLink = q => h('button', { class: 'quiet', 'aria-label': `Vraag wijzigen: ${q.text}`, onclick: () => editQuestion(q) }, 'Wijzigen');

function appointmentItem(a) {
  const isNext = upcoming()?.id === a.id;
  const loose = S.questions.filter(q => (q.done ? q.done === a.id : isNext));
  const g = L.gestation(S.due, a.when.slice(0, 10));
  return h('li', { class: 'item' },
    h('div', { class: 'row' }, h('h3', {}, a.title), h('button', { class: 'quiet', 'aria-label': `${a.title} wijzigen`, onclick: () => editAppointment(a) }, 'Wijzigen')),
    h('p', {}, when(a.when), isBorn(a.when.slice(0, 10)) ? `, ${K.ageText(S.baby.born, a.when.slice(0, 10))} oud` : g.days >= 0 && `, ${g.week}+${g.day}`, a.place && [h('br'), a.place]),
    (a.questions.length > 0 || loose.length > 0) && h('div', { class: 'checks' }, a.questions.map((q, i) => h('label', {},
      h('input', { type: 'checkbox', checked: q.done, onchange: e => {
        const on = e.target.checked;
        change(s => { s.appointments.find(x => x.id === a.id).questions[i].done = on; });
      } }), h('span', {}, q.text))),
    loose.map(q => h('div', { class: 'row question' }, h('label', {}, h('input', { type: 'checkbox', checked: !!q.done, onchange: e => {
      const on = e.target.checked;
      change(s => { const x = s.questions.find(y => y.id === q.id); if (x) x.done = on ? a.id : false; });
    } }), h('span', {}, q.text)), editLink(q)))),
    isNext && h('button', { class: 'quiet addq', onclick: () => editQuestion() }, 'Vraag toevoegen'),
    a.notes && h('p', { class: 'pre' }, a.notes),
    a.when >= L.localMinute() && h('button', { class: 'quiet', 'aria-label': `${a.title} in je agenda zetten`, onclick: () => addToCalendar(a) }, 'In je agenda zetten'));
}

async function addToCalendar(a) {
  const file = new File([icsFor(a)], 'afspraak.ics', { type: 'text/calendar' });
  if (await giveFile(file)) toast('Open het bestand om de afspraak toe te voegen.');
}
// Via het deelvenster op een telefoon, anders als download. Geeft true na een download.
async function giveFile(file) {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return false; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const url = URL.createObjectURL(file);
  h('a', { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}

function viewAppointments() {
  const t = recent();
  const all = [...S.appointments].sort(byTime);
  const next = all.filter(a => a.when >= t);
  const past = all.filter(a => a.when < t).reverse();
  return [
    h('header', { class: 'top' }, h('h1', {}, 'Afspraken'), h('button', { class: 'primary', onclick: () => editAppointment() }, 'Toevoegen')),
    !next.length && R.openQuestions(S).length > 0 && h('section', {}, h('h2', {}, 'Vragen voor je volgende afspraak'), h('ul', { class: 'names' }, R.openQuestions(S).map(q => h('li', { class: 'row' }, h('span', {}, q.text), editLink(q))))),
    next.length ? h('ul', { class: 'items' }, next.map(appointmentItem))
      : h('p', { class: 'empty' }, 'Er staat niets gepland. Voeg een raadpleging of echo toe en schrijf er meteen je vragen bij.'),
    past.length > 0 && h('details', {}, h('summary', {}, `Geweest (${past.length})`), h('ul', { class: 'items' }, past.map(appointmentItem))),
  ];
}

/* ---------- regelen ---------- */

function taskItem(t, own) {
  const period = !own && (t.when ?? (t.to == null ? `Vanaf week ${t.from}` : now().week < t.from || S.baby ? `Week ${t.from} tot en met ${t.to}` : `Tot en met week ${t.to}`));
  return h('li', { class: 'task' },
    h('input', { type: 'checkbox', checked: !!S.done[t.id], 'aria-label': `${t.title}: klaar`, onchange: e => {
      const on = e.target.checked;
      change(s => { if (on) s.done[t.id] = true; else delete s.done[t.id]; });
    } }),
    h('details', { 'data-id': t.id }, h('summary', {}, h('b', {}, t.title), period && h('small', {}, period)),
      t.text && h('p', {}, t.text, t.url && [' ', h('a', { href: t.url, target: '_blank', rel: 'noopener noreferrer' }, `Meer op ${new URL(t.url).hostname.replace('www.', '')}`)]),
      !own && t.page && h('button', { class: 'quiet', onclick: () => go(t.page) }, t.pageText),
      own && h('button', { class: 'quiet red', 'aria-label': `${t.title} verwijderen`, onclick: () => confirm('Deze taak verwijderen?') && change(s => {
        s.tasks = s.tasks.filter(x => x.id !== t.id); delete s.done[t.id];
      }) }, 'Verwijderen')));
}

function viewTasks() {
  const week = S.baby ? Math.floor(K.ageDays(S.baby.born, L.localISO()) / 7) : now().week;
  const list = S.baby ? K.BABY_TASKS : TASKS;
  const open = list.filter(t => !S.done[t.id]);
  const phase = p => open.filter(t => L.taskPhase(t, week) === p);
  const over = phase('over'), current = phase('nu').sort((a, b) => (a.to ?? 99) - (b.to ?? 99)), later = phase('later');
  const fold = (title, items, hint) => items.length > 0 && h('details', { class: 'fold' }, h('summary', {}, `${title} (${items.length})`), hint && h('p', { class: 'soft' }, hint), h('ul', { class: 'items' }, items));
  const own = S.tasks.filter(t => !S.done[t.id]);
  const done = [...list.filter(t => S.done[t.id]).map(t => [t, false]), ...S.tasks.filter(t => S.done[t.id]).map(t => [t, true])];
  const add = () => sheet('Eigen taak', [field('Wat moet er gebeuren?', h('input', { name: 'title', required: true, maxlength: 200 }))], {
    save: f => (val(f, 'title') ? change(s => { s.tasks.push({ id: `eigen-${newId()}`, title: val(f, 'title') }); }) : false),
  });
  const group = (title, items) => items.length > 0 && h('section', {}, h('h2', {}, title), h('ul', { class: 'items' }, items));
  return [
    h('header', { class: 'top' }, h('h1', {}, 'Regelen'), h('button', { class: 'primary', onclick: add }, 'Toevoegen')),
    h('p', { class: 'soft' }, current.length ? 'Tik op een taak voor uitleg.' : 'Alles van nu is geregeld.'),
    group('Nu', current.map(t => taskItem(t))),
    group('Eigen taken', own.map(t => taskItem(t, true))),
    fold('Nog niet afgevinkt van eerder', over.map(t => taskItem(t)), 'De aangeraden periode is voorbij. Vink af wat klaar is en kijk wat nog nodig is.'),
    fold('Later', later.map(t => taskItem(t))),
    fold('Klaar', done.map(([t, o]) => taskItem(t, o))),
    h('p', { class: 'fine' }, 'Regels voor België, nagekeken in december 2026. Controleer bedragen en termijnen via de links.'),
  ];
}

/* ---------- dagboek ---------- */

async function shrink(file) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1400 / Math.max(img.width, img.height));
  const c = h('canvas', { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return c.toDataURL('image/jpeg', 0.82);
}

async function editDiary(d) {
  const isNew = !d;
  d ??= { id: newId(), date: L.localISO(), text: '', photo: false };
  let photo;
  try { photo = d.photo ? await db.getPhoto(Y.photoKey(d)) : null; } catch { toast('De foto kan niet worden geladen.'); return; }
  const before = photo;
  const pending = d.photo && !photo; // staat nog op de andere telefoon
  let loading = null;
  const preview = h('div', { class: 'preview' });
  const show = () => preview.replaceChildren(...(photo ? [h('img', { src: photo, alt: 'Gekozen foto' }),
    h('button', { type: 'button', class: 'quiet red', onclick: () => { photo = null; show(); } }, 'Foto weghalen')] : pending ? ['De foto is nog niet opgehaald van de andere telefoon.'] : []));
  show();
  sheet(isNew ? 'Nieuw in het dagboek' : 'Dagboek wijzigen', [
    field('Datum', h('input', { type: 'date', name: 'date', required: true, value: d.date })),
    field('Wat wil je onthouden?', h('textarea', { name: 'text', rows: 6, value: d.text })),
    field('Foto', h('input', { type: 'file', name: 'photo', accept: 'image/*', onchange: e => {
      const file = e.target.files[0];
      if (!file) return;
      loading = shrink(file).then(p => { photo = p; show(); }, () => { e.target.value = ''; toast('Deze foto kan niet worden geopend. Kies een andere foto.'); });
    } })), preview,
  ], {
    save: async f => {
      await loading;
      const same = pending ? !photo : photo === before;
      const item = { id: d.id, date: f.elements.date.value, text: val(f, 'text'), photo: same ? d.photo : photo ? newId() : false };
      if (!item.text && !item.photo) { toast('Schrijf iets op of kies een foto.'); return false; }
      return change(s => { s.diary = [...s.diary.filter(x => x.id !== d.id), item]; },
        s => db.savePhotos(s, same || !photo ? [] : [[item.photo, photo]], same || !d.photo ? [] : [Y.photoKey(d)]));
    },
    remove: isNew ? null : () => confirm('Deze dag uit het dagboek verwijderen?')
      && change(s => { s.diary = s.diary.filter(x => x.id !== d.id); }, s => db.savePhotos(s, [], d.photo ? [Y.photoKey(d)] : [])),
  });
}

async function buildBook(e) {
  const button = e.currentTarget, items = [...S.diary].sort((a, b) => (a.date === b.date ? (a.id < b.id ? -1 : 1) : a.date < b.date ? -1 : 1));
  button.disabled = true;
  try {
    const { makeBook } = await import('./book.js');
    const entries = [];
    for (const d of items) {
      const g = L.gestation(S.due, d.date);
      entries.push({ date: longDate(d.date), label: isBorn(d.date) ? `${K.ageText(S.baby.born, d.date)} oud` : g.days >= 0 && g.week <= 42 ? `week ${g.week}` : '', text: d.text, photo: d.photo ? await db.getPhoto(Y.photoKey(d)) : null });
    }
    const first = longDate(items[0].date), last = longDate(items.at(-1).date);
    const { blob, pages } = await makeBook({ title: 'Ons dagboek', sub: first === last ? first : `${first} tot ${last}`, entries, onPage: n => { button.textContent = `Bezig, bladzijde ${n}`; } });
    const file = new File([blob], `dagboek-${L.localISO()}.pdf`, { type: 'application/pdf' });
    // Delen mag alleen meteen na een tik, daarom een tweede knop.
    panel('Je boekje is klaar', () => [h('p', { class: 'gap' }, `${plural(pages, 'bladzijde', 'bladzijden')}, ${(blob.size / 1e6).toFixed(1).replace('.', ',')} MB. Het bestand is niet versleuteld.`),
      h('button', { class: 'primary', onclick: async () => { if (await giveFile(file)) toast('Boekje bewaard.'); } }, 'Bewaren of delen')]);
  } catch (err) { console.error(err); toast('Het boekje is niet gemaakt. Probeer het opnieuw.'); } finally { button.disabled = false; button.textContent = 'Boekje maken'; }
}

function viewDiary() {
  const items = [...S.diary].sort((a, b) => (a.date === b.date ? (a.id < b.id ? 1 : -1) : a.date < b.date ? 1 : -1));
  return [
    h('header', { class: 'top' }, h('h1', {}, 'Dagboek'), h('button', { class: 'primary', onclick: () => editDiary() }, 'Schrijven')),
    items.length ? h('ul', { class: 'items' }, items.map(d => {
      const g = L.gestation(S.due, d.date);
      const img = d.photo && h('img', { class: 'photo', alt: `Foto van ${longDate(d.date)}` });
      if (img) db.getPhoto(Y.photoKey(d)).then(p => { if (p) img.src = p; }).catch(() => {});
      return h('li', { class: 'item' },
        h('div', { class: 'row' }, h('h3', {}, longDate(d.date), isBorn(d.date) ? h('span', { class: 'wk' }, `${K.ageText(S.baby.born, d.date)} oud`) : g.days >= 0 && g.week <= 42 && h('span', { class: 'wk' }, `week ${g.week}`)),
          h('button', { class: 'quiet', 'aria-label': `${longDate(d.date)} wijzigen`, onclick: () => editDiary(d) }, 'Wijzigen')),
        img, d.text && h('p', { class: 'pre' }, d.text));
    })) : h('p', { class: 'empty' }, 'Bewaar hier wat jullie niet willen vergeten. Maak bijvoorbeeld elke vier weken een foto op dezelfde plek.'),
    items.length > 0 && h('section', {}, h('h2', {}, 'Als boekje'), h('p', {}, 'Alle teksten en foto’s in één pdf, om te bewaren of af te drukken op A5.'),
      h('div', { class: 'actions' }, h('button', { class: 'primary', onclick: buildBook }, 'Boekje maken'))),
  ];
}

/* ---------- babynamen ---------- */

const iconLine = (name, title, text, onclick) => h('li', {}, h('button', { class: 'line pageline', onclick }, icon(name), h('b', {}, title), text && h('span', {}, text)));
const pageLine = (page, title, text) => iconLine(page, title, text, () => go(page));
// Kop van een pagina achter een tabblad: eerst terug, dan de titel met eventueel een knop.
const pageHead = (title, action) => [h('button', { class: 'back', onclick: () => go(cameFrom) }, icon('terug'), 'Terug'), h('header', { class: 'top' }, h('h1', {}, title), action)];

const WHO = { a: 'wie zwanger is', b: 'de partner' };
let nameFilter = 'alles', lastVote = null;
function namesSummary() {
  const n = N.matches(S).length;
  return n ? `${plural(n, 'naam', 'namen')} waar jullie allebei ja op zeiden` : 'Kies elk apart wat je mooi vindt';
}
const setMe = who => { lastVote = null; return change(s => { s.me = who; }); };

async function vote(name, v, focus) {
  const { me } = S;
  const before = N.matches(S).includes(name);
  if (!await change(s => { if (v) s.votes[me][name] = v; else delete s.votes[me][name]; })) return;
  lastVote = v ? { me, name } : null;
  render();
  if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
  if (!before && N.matches(S).includes(name)) toast(`Jullie zeiden allebei ja op ${name}.`);
}

function addName() {
  const kind = h('select', { name: 'g' }, h('option', { value: 'b' }, 'Kan allebei'), h('option', { value: 'm' }, 'Meisje'), h('option', { value: 'j' }, 'Jongen'));
  sheet('Naam toevoegen', [
    field('Naam', h('input', { name: 'name', required: true, maxlength: 40, autocapitalize: 'words' })), field('Voor een', kind),
    h('p', {}, 'Je zegt meteen ja op deze naam. Je partner krijgt hem te zien bij het kiezen.'),
  ], {
    saveText: 'Toevoegen',
    save: async f => {
      const name = N.tidyName(val(f, 'name'));
      if (!name) { toast('Gebruik alleen letters, spaties, streepjes en apostroffen.'); return false; }
      const known = N.findName(S, name)?.name;
      if (!known && !await change(s => { s.ownNames.push({ name, g: f.elements.g.value }); })) return false;
      await vote(known ?? name, 'ja');
      return true;
    },
  });
}

function viewNames() {
  const head = pageHead('Babynamen');
  if (!S.me) {
    return [head, h('section', {}, h('h2', {}, 'Wie gebruikt deze telefoon?'),
      h('p', {}, 'Zo houdt de app jullie keuzes uit elkaar. Kies op elke telefoon iemand anders.'),
      h('div', { class: 'actions' }, h('button', { class: 'primary', onclick: () => setMe('a') }, 'Ik ben zwanger'),
        h('button', { class: 'primary', onclick: () => setMe('b') }, 'Ik ben de partner')))];
  }
  const { me } = S;
  const left = N.deck(S, me, nameFilter);
  const card = left[0];
  const both = N.matches(S), yes = N.liked(S, me).filter(n => !both.includes(n));
  const no = Object.keys(S.votes[me]).filter(n => S.votes[me][n] === 'nee').sort((a, b) => a.localeCompare(b, 'nl'));
  const row = (n, label, v) => h('li', { class: 'row' }, h('span', {}, n), h('button', { class: 'quiet', 'aria-label': `${n}: ${label.toLowerCase()}`, onclick: () => vote(n, v) }, label));
  return [
    head,
    h('div', { class: 'choices', role: 'group', 'aria-label': 'Welke namen' }, [['alles', 'Alles'], ['m', 'Meisje'], ['j', 'Jongen']].map(([id, label]) =>
      h('button', { 'aria-pressed': String(nameFilter === id), onclick: () => { nameFilter = id; render(); } }, label))),
    card ? h('div', { class: 'namecard' }, h('p', { class: 'name', 'aria-live': 'polite' }, card.name),
      S.ownNames.includes(card) && h('p', {}, 'Zelf toegevoegd'),
      h('div', { class: 'vote' }, h('button', { id: 'nee', onclick: () => vote(card.name, 'nee', 'nee') }, 'Nee'),
        h('button', { id: 'ja', class: 'yes', onclick: () => vote(card.name, 'ja', 'ja') }, 'Ja')))
      : h('p', { class: 'empty' }, 'Je hebt over alle namen beslist. Voeg er zelf een toe, of haal een naam terug uit je lijst met nee.'),
    h('div', { class: 'row' }, h('span', { class: 'soft' }, `Nog ${plural(left.length, 'naam', 'namen')}`),
      lastVote?.me === me && h('button', { class: 'quiet', onclick: () => vote(lastVote.name, null) }, `${lastVote.name} terughalen`)),
    h('button', { class: 'primary', onclick: addName }, 'Naam toevoegen'),
    h('section', {}, h('h2', {}, 'Allebei ja'),
      both.length ? h('ul', { class: 'names big' }, both.map(n => row(n, 'Toch niet', 'nee')))
        : h('p', { class: 'soft' }, 'Nog geen. Je ziet pas dat je partner ja zei als jij dat ook doet.')),
    yes.length > 0 && h('details', {}, h('summary', {}, `Jouw ja (${yes.length})`), h('ul', { class: 'names' }, yes.map(n => row(n, 'Toch niet', 'nee')))),
    no.length > 0 && h('details', {}, h('summary', {}, `Jouw nee (${no.length})`), h('ul', { class: 'names' }, no.map(n => row(n, 'Toch ja', 'ja')))),
    h('p', { class: 'fine' }, `Hier kiest ${WHO[me]}. `, h('button', { class: 'quiet', onclick: () => setMe(me === 'a' ? 'b' : 'a') }, 'Wisselen'), h('br'),
      S.sync ? 'Jullie keuzes gaan vanzelf naar de andere telefoon.' : 'Koppel jullie telefoons bij Meer, of wissel hier om samen op één telefoon te kiezen.'),
  ];
}

/* ---------- geboorteplan ---------- */

const planItems = B.PLAN.flatMap(g => g.items);
const planned = () => planItems.filter(i => B.answer(S, i.id).length).length;
const planSummary = () => (planned() ? `${planned()} van de ${planItems.length} ingevuld` : 'Wat vinden jullie belangrijk?');

function editPlan(item) {
  const a = S.plan[item.id] ?? { picks: [], text: '' };
  // Een eerder gekozen antwoord blijft staan, ook als het niet meer in de lijst zit.
  const opts = [...new Set([...item.opts, ...a.picks])];
  sheet(item.q, [
    item.hint && h('p', {}, item.hint),
    opts.length > 0 && h('div', { class: 'checks plain' }, opts.map(o => h('label', {}, h('input', { type: 'checkbox', name: 'pick', value: o, checked: a.picks.includes(o) }), h('span', {}, o)))),
    field(opts.length ? 'In eigen woorden' : 'Jullie antwoord', h('textarea', { name: 'text', rows: 4, value: a.text })),
  ], {
    save: f => {
      const picks = [...f.querySelectorAll('[name=pick]:checked')].map(x => x.value), text = val(f, 'text');
      return change(s => { if (picks.length || text) s.plan[item.id] = { picks, text }; else delete s.plan[item.id]; });
    },
  });
}

const sharePlan = () => shareText('Geboorteplan', B.planText(S));
async function shareText(title, text) {
  try {
    if (navigator.share) await navigator.share({ title, text });
    else { await navigator.clipboard.writeText(text); toast(`${title} gekopieerd.`); }
  } catch (e) { if (e.name !== 'AbortError') toast('Delen is niet gelukt. Probeer het opnieuw.'); }
}

function viewPlan() {
  return [
    pageHead('Geboorteplan'),
    h('p', {}, 'Vul in wat jullie belangrijk vinden en sla over wat niet past. Bespreek het vóór week 36 met je gynaecoloog of vroedvrouw. Het zijn wensen: een bevalling kan anders lopen en je mag je altijd bedenken.'),
    planned() > 0 && h('div', { class: 'actions' }, h('button', { class: 'primary', onclick: sharePlan }, navigator.share ? 'Plan delen' : 'Plan kopiëren')),
    B.PLAN.map(g => h('section', {}, h('h2', {}, g.title), h('ul', { class: 'lines' }, g.items.map(i => {
      const a = B.answer(S, i.id);
      return h('li', {}, h('button', { class: 'line', onclick: () => editPlan(i) }, h('b', {}, i.q),
        a.length ? a.map(x => h('span', { class: 'answer pre' }, x)) : h('span', {}, 'Nog niet ingevuld')));
    })))),
  ];
}

/* ---------- ziekenhuiskoffer ---------- */

function bagSummary() {
  const { total, packed } = B.bagCount(S);
  return packed === total ? 'Alles is ingepakt' : `${packed} van de ${total} ingepakt`;
}

function viewBag() {
  const g = now();
  const put = (id, v) => change(s => { if (v) s.bag[id] = v; else delete s.bag[id]; });
  const add = () => sheet('Iets toevoegen', [
    field('Wat moet er mee?', h('input', { name: 'title', required: true, maxlength: 200 })),
    field('Bij', h('select', { name: 'group' }, B.BAG.map(x => h('option', { value: x.id }, x.title)))),
  ], { saveText: 'Toevoegen', save: f => (val(f, 'title') ? change(s => { s.bagItems.push({ id: `eigen-${newId()}`, title: val(f, 'title'), group: f.elements.group.value }); }) : false) });
  const known = new Set(B.BAG.map(x => x.id));
  const own = x => S.bagItems.filter(i => i.group === x.id || (x === B.BAG[0] && !known.has(i.group)));
  const line = (id, title, isOwn) => h('li', { class: 'row packrow' },
    h('label', {}, h('input', { type: 'checkbox', checked: S.bag[id] === 'in', onchange: e => put(id, e.target.checked ? 'in' : null) }), h('span', {}, title)),
    isOwn ? h('button', { class: 'quiet red', 'aria-label': `${title} verwijderen`, onclick: () => confirm(`${title} van de lijst halen?`) && change(s => { s.bagItems = s.bagItems.filter(i => i.id !== id); delete s.bag[id]; }) }, 'Verwijderen')
      : h('button', { class: 'quiet', 'aria-label': `${title}: niet nodig`, onclick: () => put(id, 'niet') }, 'Niet nodig'));
  const skipped = B.BAG.flatMap(x => x.items).filter(([id]) => S.bag[id] === 'niet');
  return [
    pageHead('Ziekenhuiskoffer'),
    h('p', {}, h('strong', {}, `${bagSummary()}. `), g.week < 34 ? 'Zet hem rond week 34 tot 36 klaar.' : 'Zet hem klaar op een plek die jullie allebei weten.',
      ' Vraag het ziekenhuis wat je zelf moet meebrengen.'),
    h('div', { class: 'actions' }, h('button', { class: 'primary', onclick: add }, 'Iets toevoegen')),
    B.BAG.map(x => {
      const lines = [...x.items.filter(([id]) => S.bag[id] !== 'niet').map(([id, t]) => line(id, t)), ...own(x).map(i => line(i.id, i.title, true))];
      return lines.length > 0 && h('section', {}, h('h2', {}, x.title), h('ul', { class: 'names' }, lines));
    }),
    skipped.length > 0 && h('details', {}, h('summary', {}, `Niet nodig (${skipped.length})`), h('ul', { class: 'names' }, skipped.map(([id, t]) =>
      h('li', { class: 'row' }, h('span', {}, t), h('button', { class: 'quiet', 'aria-label': `${t}: toch nodig`, onclick: () => put(id, null) }, 'Toch nodig'))))),
  ];
}

/* ---------- makers van de foto's ---------- */

function viewCredits() {
  const link = (url, text) => h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, text);
  return [
    pageHead('Over de foto’s'),
    h('p', {}, 'De foto’s bij de grootte van de baby komen van Wikimedia Commons. Ze zijn bijgesneden en verkleind. De bijgesneden foto’s vallen onder dezelfde licentie als het origineel.'),
    h('ul', { class: 'lines spaced credits' }, CREDITS.map(([key, by, lic, licUrl, page]) => h('li', {}, h('b', {}, `Week ${key.slice(0, -1)}, ${nameOf(key)}`),
      h('span', {}, link(page, by || 'Maker onbekend'), ', ', licUrl ? link(licUrl, lic) : lic)))),
  ];
}

/* ---------- eten ---------- */

let foodQuery = '', foodVerdict = '';
function editProfile() {
  const { toxo, diabetes } = S.profile;
  sheet('Lijst op maat', [
    field('Ben je immuun voor toxoplasmose?', h('select', { name: 'toxo' }, [['', 'Dat weet ik niet'], ['nee', 'Nee, niet immuun'], ['ja', 'Ja, immuun']].map(([v, t]) => h('option', { value: v, selected: v === toxo }, t))), 'Dat staat in de uitslag van je eerste bloedonderzoek. Vraag het aan je gynaecoloog of vroedvrouw.'),
    h('div', { class: 'checks plain' }, h('label', {}, h('input', { type: 'checkbox', name: 'diabetes', checked: diabetes }), h('span', {}, 'Ik heb zwangerschapsdiabetes'))),
  ], { save: f => change(s => { s.profile = { toxo: f.elements.toxo.value, diabetes: f.elements.diabetes.checked }; }) });
}
function profileBox() {
  const { toxo, diabetes } = S.profile;
  if (!toxo && !diabetes) return h('ul', { class: 'lines' }, iconLine('gezond', 'Pas de lijst aan jou aan', 'Toxoplasmose en zwangerschapsdiabetes', editProfile));
  return h('div', { class: 'advice' },
    toxo === 'ja' && h('span', {}, 'Je bent immuun voor toxoplasmose. Was en verhit alles toch even goed: listeria blijft een risico, dus de oordelen in de lijst veranderen niet.'),
    toxo === 'nee' && h('span', {}, 'Je bent niet immuun voor toxoplasmose. Bij rauw vlees en ongewassen groenten staat daarom een extra zin.'),
    diabetes && h('span', {}, 'Zwangerschapsdiabetes: vermijd toegevoegde suikers, kies volle granen en verdeel het eten over drie maaltijden en drie of vier tussendoortjes. Eet niet zo weinig mogelijk koolhydraten. Het schema van je diëtist gaat altijd voor.'),
    h('button', { class: 'quiet', onclick: editProfile }, 'Aanpassen'));
}

function viewFood() {
  const results = h('div', { 'aria-live': 'polite' });
  const show = () => {
    const list = F.searchFood(foodQuery, foodVerdict, S.profile);
    results.replaceChildren(list.length ? h('ul', { class: 'items' }, list.map(f => h('li', { class: 'item food' }, h('div', { class: 'row' }, h('h3', {}, f.name), h('span', { class: `verdict ${f.verdict}` }, F.VERDICTS[f.verdict])), h('p', {}, f.why), f.notes.map(n => h('p', { class: 'fornote' }, n)))))
      : h('p', { class: 'empty' }, 'Dit staat niet in de lijst. Dat zegt niets over of het veilig is: vraag het aan je vroedvrouw, arts of apotheker.'));
  };
  const input = h('input', { type: 'search', value: foodQuery, 'aria-label': 'Zoek eten of drinken', placeholder: 'Bijvoorbeeld feta of sushi', autocomplete: 'off', oninput: () => { foodQuery = input.value; show(); } });
  const choices = [['', 'Alles'], ...Object.entries(F.VERDICTS)].map(([id, label]) => h('button', { 'aria-pressed': String(foodVerdict === id), onclick: () => {
    foodVerdict = id;
    choices.forEach((b, i) => b.setAttribute('aria-pressed', String(['', ...Object.keys(F.VERDICTS)][i] === id)));
    show();
  } }, label));
  show();
  return [
    pageHead('Mag ik dit eten?'),
    profileBox(),
    h('div', { class: 'field search' }, input),
    h('div', { class: 'choices', role: 'group', 'aria-label': 'Filter' }, choices),
    results,
    h('p', { class: 'fine' }, 'Bronnen geven soms verschillend advies; hier staat dan het strengste. Volg je een ander dieet, luister dan naar je arts. Iets verkeerds gegeten? Meestal gebeurt er niets, maar bel je arts bij koorts of als je je ziek voelt. ', `Nagekeken op ${longDate(F.FOOD_CHECKED)}. Bronnen: `,
      F.FOOD_SOURCES.map(([name, url], i) => [i > 0 && ', ', h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, name)]), '.'),
  ];
}

/* ---------- kaartjes en doopsuiker ---------- */

function guestSummary() {
  const n = S.guests.length;
  return n ? `${S.guests.filter(g => g.card).length} van de ${n} kaartjes verstuurd` : 'Wie krijgt een kaartje?';
}

function editGuest(g) {
  const isNew = !g;
  g ??= { id: newId(), name: '', address: '', sugar: 1, card: false, given: false };
  sheet(isNew ? 'Iemand toevoegen' : 'Wijzigen', [
    field('Naam', h('input', { name: 'name', required: true, value: g.name, maxlength: 200, autocapitalize: 'words' })),
    field('Adres', h('textarea', { name: 'address', rows: 3, value: g.address, maxlength: 500 })),
    field('Aantal doopsuiker', h('input', { name: 'sugar', type: 'number', inputmode: 'numeric', min: 0, max: 50, value: g.sugar })),
  ], {
    save: f => {
      const item = { ...g, name: val(f, 'name'), address: val(f, 'address'), sugar: Math.min(50, Math.max(0, Math.round(Number(f.elements.sugar.value) || 0))) };
      if (!item.name) return false;
      return change(s => {
        const now = s.guests.find(x => x.id === g.id);
        s.guests = [...s.guests.filter(x => x.id !== g.id), { ...item, card: now?.card ?? false, given: now?.given ?? false }];
      });
    },
    remove: isNew ? null : () => confirm(`${g.name} van de lijst halen?`) && change(s => { s.guests = s.guests.filter(x => x.id !== g.id); }),
  });
}

function addGuests() {
  sheet('Meerdere namen', [field('Eén naam of gezin per regel', h('textarea', { name: 'names', rows: 8, required: true, autocapitalize: 'words' }), 'Adressen kun je later aanvullen')], {
    saveText: 'Toevoegen',
    save: f => {
      const have = new Set(S.guests.map(g => g.name.toLowerCase()));
      const names = [...new Set(val(f, 'names').split('\n').map(x => x.trim().slice(0, 200)).filter(Boolean))].filter(n => !have.has(n.toLowerCase()));
      if (!names.length) { toast('Er zijn geen nieuwe namen.'); return false; }
      return change(s => { names.forEach(name => s.guests.push({ id: newId(), name, address: '', sugar: 1, card: false, given: false })); });
    },
  });
}

function viewGuests() {
  const list = [...S.guests].sort((a, b) => a.name.localeCompare(b.name, 'nl'));
  const sugar = list.reduce((n, g) => n + g.sugar, 0), noAddress = list.filter(g => !g.address).length;
  const tick = (g, key, label) => h('label', {}, h('input', { type: 'checkbox', checked: g[key], 'aria-label': `${g.name}: ${label.toLowerCase()}`, onchange: e => {
    const on = e.target.checked;
    change(s => { const x = s.guests.find(y => y.id === g.id); if (x) x[key] = on; });
  } }), h('span', {}, label));
  return [
    pageHead('Kaartjes en doopsuiker'),
    h('div', { class: 'actions' }, h('button', { class: 'primary', onclick: () => editGuest() }, 'Iemand toevoegen'), h('button', { class: 'quiet', onclick: addGuests }, 'Meerdere namen')),
    list.length ? [
      h('p', { class: 'gap' }, `${plural(list.length, 'kaartje', 'kaartjes')} en ${sugar} doopsuiker nodig.${noAddress ? ` Bij ${noAddress} ontbreekt het adres.` : ''}`),
      h('ul', { class: 'items' }, list.map(g => h('li', { class: 'item' },
        h('div', { class: 'row' }, h('h3', {}, g.name), h('button', { class: 'quiet', 'aria-label': `${g.name} wijzigen`, onclick: () => editGuest(g) }, 'Wijzigen')),
        g.address && h('p', { class: 'pre soft' }, g.address),
        h('div', { class: 'checks plain side' }, tick(g, 'card', 'Kaartje verstuurd'), g.sugar > 0 && tick(g, 'given', `Doopsuiker gegeven (${g.sugar})`))))),
      h('div', { class: 'actions' }, h('button', { class: 'primary', onclick: () => shareText('Adressen', list.map(g => [g.name, g.address].filter(Boolean).join('\n')).join('\n\n')) }, navigator.share ? 'Adressen delen' : 'Adressen kopiëren')),
    ] : h('p', { class: 'empty' }, 'Schrijf alvast op wie een geboortekaartje krijgt. Na de geboorte vink je af wat verstuurd is.'),
  ];
}

/* ---------- klachten en gewicht ---------- */

const sortedDays = o => Object.keys(o).sort().reverse();
function healthSummary() {
  const last = sortedDays(S.checkins)[0];
  if (last === L.localISO()) return 'Vandaag ingevuld';
  return last ? `Laatst ingevuld op ${longDate(last)}` : 'Schrijf op hoe je je voelt';
}
const levelText = levels => H.SYMPTOMS.filter(([id]) => levels[id]).map(([id, name]) => (levels[id] === 2 ? `${name} (erg)` : name)).join(', ');
const alarmBox = () => h('div', { class: 'advice urgent' }, h('b', {}, 'Bel direct, en vul dit later in, bij:'),
  h('ul', { class: 'dots' }, H.ALARM.map(x => h('li', {}, x))), callButton());

function editCheckin(date) {
  const day = date ?? L.localISO();
  const old = S.checkins[day];
  const levels = { ...old?.levels };
  const row = ([id, name]) => {
    const buttons = [1, 2].map(n => h('button', { type: 'button', 'aria-label': `${name}: ${H.LEVELS[n]}`, 'aria-pressed': String(levels[id] === n), onclick: () => {
      if (levels[id] === n) delete levels[id]; else levels[id] = n;
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(levels[id] === i + 1)));
    } }, H.LEVELS[n]));
    return h('li', {}, h('span', {}, name), h('div', { class: 'levels' }, buttons));
  };
  sheet(old ? 'Klachten wijzigen' : 'Hoe voel je je?', [
    alarmBox(),
    field('Datum', h('input', { type: 'date', name: 'date', required: true, value: day, max: L.localISO() })),
    h('ul', { class: 'symptoms' }, H.SYMPTOMS.map(row)),
    field('Notitie', h('textarea', { name: 'text', rows: 3, value: old?.text ?? '' }), 'Bijvoorbeeld iets anders waar je last van hebt, of wat hielp'),
    S.sync && privateBox('checkinsPrivate'),
  ], {
    save: async f => {
      const d = f.elements.date.value, text = val(f, 'text');
      if (d !== day && S.checkins[d] && !confirm(`Er staat al iets op ${longDate(d)}. Vervangen?`)) return false;
      if (!await change(s => { delete s.checkins[day]; s.checkins[d] = { levels, text }; if (f.elements.checkinsPrivate) s.checkinsPrivate = f.elements.checkinsPrivate.checked; })) return false;
      if (H.advice(levels, L.gestation(S.due, d).days).length) scrollTo(0, 0);
      return true;
    },
    remove: old && (() => confirm('Deze dag verwijderen?') && change(s => { delete s.checkins[day]; })),
  });
}

const PRIVATE = { weightPrivate: 'Gewicht', checkinsPrivate: 'Klachten' };
const privateBox = (key, props) => h('div', { class: 'checks plain' }, h('label', {}, h('input', { type: 'checkbox', name: key, checked: S[key], ...props }),
  h('span', {}, `${PRIVATE[key]} alleen op deze telefoon bewaren`, h('small', {}, 'Je partner ziet het dan niet. Je krijgt het ook niet terug met de koppelcode, wel met een reservekopie.'))));
const privateNow = key => S.sync && privateBox(key, { onchange: e => { const on = e.target.checked; change(s => { s[key] = on; }); } });

function editWeight(date) {
  const day = date ?? L.localISO();
  sheet(date ? 'Gewicht wijzigen' : 'Gewicht toevoegen', [
    field('Datum', h('input', { type: 'date', name: 'date', required: true, value: day, max: L.localISO() })),
    field('Gewicht in kilo', h('input', { name: 'kg', required: true, inputmode: 'decimal', autocomplete: 'off', value: date ? H.kilo(S.weights[date]) : '' })),
    S.sync && privateBox('weightPrivate'),
  ], {
    save: f => {
      const kg = H.parseWeight(val(f, 'kg')), d = f.elements.date.value;
      if (!kg) { toast('Vul een gewicht in tussen 30 en 250 kilo, bijvoorbeeld 68,5.'); return false; }
      return change(s => {
        if (date) delete s.weights[date];
        s.weights[d] = kg;
        if (f.elements.weightPrivate) s.weightPrivate = f.elements.weightPrivate.checked;
      });
    },
    remove: date && (() => confirm('Deze meting verwijderen?') && change(s => { delete s.weights[date]; })),
  });
}

function svg(tag, props = {}, ...kids) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(props)) el.setAttribute(k, v);
  el.append(...kids.flat());
  return el;
}
// points: { x: dagen, v: waarde, sub: tekst bij het punt }
function lineChart(points, { show, axis, label, min }) {
  const W = 350, box = { l: 38, r: 340, t: 12, b: 158 };
  const m = H.chartModel(points, box, min);
  const readout = h('p', { class: 'readout', 'aria-live': 'polite' });
  const cross = svg('line', { class: 'cross', y1: box.t, y2: box.b });
  const dots = m.dots.map(d => svg('circle', { cx: d.x, cy: d.y, r: 4 }));
  const pick = i => {
    const d = m.dots[i];
    readout.replaceChildren(h('strong', {}, show(d.v)), h('span', {}, d.sub));
    cross.setAttribute('x1', d.x); cross.setAttribute('x2', d.x);
    dots.forEach((c, j) => c.setAttribute('r', j === i ? 6 : 4));
  };
  const chart = svg('svg', { viewBox: `0 0 ${W} 196`, role: 'img', 'aria-label': `${label}, ${points.length} metingen. De lijst staat eronder.` },
    m.grid.map(k => [svg('line', { class: 'grid', x1: box.l, x2: box.r, y1: k.y, y2: k.y }), svg('text', { x: box.l - 6, y: k.y + 4, 'text-anchor': 'end' }, k.v.toLocaleString('nl-BE'))]).flat(),
    m.weeks.map(w => svg('text', { x: w.x, y: 175, 'text-anchor': 'middle' }, String(w.w))),
    svg('text', { x: box.r, y: 193, 'text-anchor': 'end' }, axis), cross,
    svg('polyline', { points: m.dots.map(d => `${d.x},${d.y}`).join(' ') }), dots);
  const near = e => {
    const r = chart.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W;
    pick(m.dots.reduce((best, d, i) => (Math.abs(d.x - x) < Math.abs(m.dots[best].x - x) ? i : best), 0));
  };
  chart.addEventListener('pointerdown', near);
  chart.addEventListener('pointermove', near);
  pick(m.dots.length - 1);
  return h('div', { class: 'chart' }, readout, chart);
}
const weightChart = list => lineChart(list.map(p => {
  const g = L.gestation(S.due, p.date);
  return { x: g.days, v: p.kg, sub: `${longDate(p.date)}${g.days >= 0 ? `, ${g.week}+${g.day}` : ''}` };
}), { show: v => `${H.kilo(v)} kg`, axis: 'weken zwanger', label: 'Gewicht per week zwangerschap' });

function viewHealth() {
  const days = sortedDays(S.checkins), today = L.localISO();
  const recent = days.filter(d => L.gestation(today, d).left <= 1);
  const tips = [...new Set(recent.flatMap(d => H.advice(S.checkins[d].levels, L.gestation(S.due, d).days)))];
  const weights = H.weightList(S);
  const dayItem = d => {
    const c = S.checkins[d], g = L.gestation(S.due, d);
    return h('li', {}, h('button', { class: 'line', onclick: () => editCheckin(d) }, h('b', {}, `${longDate(d)}${g.days >= 0 ? `, week ${g.week}` : ''}`),
      h('span', {}, levelText(c.levels) || 'Geen klachten'), c.text && h('span', { class: 'pre' }, c.text)));
  };
  return [
    pageHead('Klachten en gewicht'),
    tips.length > 0 && h('div', { class: 'advice urgent', role: 'status' }, tips.map(t => h('b', {}, t)), callButton()),
    h('section', {}, h('div', { class: 'row' }, h('h2', {}, 'Klachten'), h('button', { class: 'primary', onclick: () => editCheckin(S.checkins[today] ? today : undefined) }, S.checkins[today] ? 'Vandaag wijzigen' : 'Vandaag invullen')),
      days.length ? h('ul', { class: 'lines spaced' }, days.slice(0, 5).map(dayItem)) : h('p', { class: 'soft' }, 'Nog niets ingevuld. Schrijf op waar je last van hebt, dan vergeet je het niet bij je raadpleging.'),
      days.length > 5 && h('details', {}, h('summary', {}, `Eerder (${days.length - 5})`), h('ul', { class: 'lines' }, days.slice(5).map(dayItem))),
      privateNow('checkinsPrivate')),
    h('section', {}, h('div', { class: 'row' }, h('h2', {}, 'Gewicht'), h('button', { class: 'primary', onclick: () => editWeight() }, 'Toevoegen')),
      weights.length > 1 ? weightChart(weights)
        : h('p', { class: 'soft' }, weights.length ? 'Vanaf twee metingen zie je hier een grafiek.' : 'Je hoeft dit niet bij te houden. Vaak word je ook bij de raadpleging gewogen.'),
      weights.length > 0 && h('details', {}, h('summary', {}, `Alle metingen (${weights.length})`), h('ul', { class: 'names' }, [...weights].reverse().map(p =>
        h('li', { class: 'row' }, h('span', {}, `${longDate(p.date)}: ${H.kilo(p.kg)} kg`), h('button', { class: 'quiet', 'aria-label': `Meting van ${longDate(p.date)} wijzigen`, onclick: () => editWeight(p.date) }, 'Wijzigen'))))),
      h('p', { class: 'soft gap' }, 'Hoeveel aankomen bij jou past, hangt af van je gewicht en lengte vóór de zwangerschap. Bespreek het met je gynaecoloog of vroedvrouw. ',
        h('a', { href: 'https://www.uzleuven.be/nl/gynaecologie-en-verloskunde/verloskunde/zwangerschap/gezond-zwanger-zijn/gewichtstoename', target: '_blank', rel: 'noopener noreferrer' }, 'Meer op uzleuven.be')),
      privateNow('weightPrivate')),
    (days.length > 0 || weights.length > 0) && h('section', {}, h('h2', {}, 'Voor je raadpleging'),
      h('p', {}, `Een overzicht van je klachten van de laatste 4 weken${weights.length ? ' en je gewicht' : ''}.`),
      h('div', { class: 'actions' }, h('button', { class: 'primary', onclick: () => shareText('Overzicht', H.healthText(S, L.localISO(), longDate)) }, navigator.share ? 'Overzicht delen' : 'Overzicht kopiëren'))),
    h('section', {}, h('h2', {}, 'Bel direct bij'), h('ul', { class: 'bullets' }, H.ALARM.map(x => h('li', {}, x[0].toUpperCase() + x.slice(1))))),
  ];
}

/* ---------- baby ---------- */

const parseNum = (text, lo, hi) => { const t = text.trim().replace(',', '.'); const n = Number(t); return /^\d+(\.\d+)?$/.test(t) && n >= lo && n <= hi ? n : null; };
const GROWTH = {
  g: { title: 'Gewicht', label: 'Gewicht in gram', lo: 300, hi: 30000, show: v => `${Math.round(v).toLocaleString('nl-BE')} g`, chart: v => v / 1000, chartShow: v => `${v.toLocaleString('nl-BE', { minimumFractionDigits: 2, maximumFractionDigits: 3 })} kg`, min: 0.8 },
  cm: { title: 'Lengte', label: 'Lengte in centimeter', lo: 20, hi: 130, show: v => `${v.toLocaleString('nl-BE')} cm`, min: 4 },
  hc: { title: 'Hoofdomtrek', label: 'Hoofdomtrek in centimeter', lo: 15, hi: 60, show: v => `${v.toLocaleString('nl-BE')} cm`, min: 2 },
};
const growthFields = (m = {}) => Object.entries(GROWTH).map(([k, x]) => field(x.label, h('input', { name: k, inputmode: 'decimal', autocomplete: 'off', value: m[k] ? String(m[k]).replace('.', ',') : '' })));
// Geeft null als iets niet klopt; lege velden mogen.
function readGrowth(f) {
  const m = {};
  for (const [k, x] of Object.entries(GROWTH)) {
    if (!val(f, k)) continue;
    m[k] = parseNum(val(f, k), x.lo, x.hi);
    if (!m[k]) { toast(`${x.label}: vul een getal in tussen ${x.lo} en ${x.hi}.`); return null; }
  }
  return m;
}

function editBaby() {
  const b = S.baby, day = b?.born.slice(0, 10);
  sheet(b ? 'Gegevens van de baby' : 'Proficiat! Wanneer is de baby geboren?', [
    field('Geboren op', h('input', { name: 'born', type: 'datetime-local', required: true, value: b?.born ?? L.localMinute() })),
    field('Naam', h('input', { name: 'name', value: b?.name ?? '', maxlength: 60, autocapitalize: 'words' }), 'Mag je ook later invullen'),
    growthFields(day && S.growth[day]),
    field('Telefoon huisarts of kinderarts', h('input', { name: 'doctor', type: 'tel', value: b?.doctor ?? '', maxlength: 40 })),
  ], {
    save: async f => {
      const born = f.elements.born.value.slice(0, 16), d = born.slice(0, 10), g = L.gestation(S.due, d).days;
      if (born > L.localMinute() || g < 140 || g > 315) { toast('Deze geboortedatum klopt niet met de uitgerekende datum. Controleer de datum.'); return false; }
      const m = readGrowth(f);
      if (!m) return false;
      const ok = await change(s => {
        s.baby = { born, name: val(f, 'name'), doctor: val(f, 'doctor') };
        s.running = null;
        if (day && day !== d) delete s.growth[day];
        if (Object.keys(m).length) s.growth[d] = m; else delete s.growth[d];
      });
      if (ok && !b) go('baby');
      return ok;
    },
  });
}

const openLog = (type, side) => S.logs.find(l => l.type === type && l.end === null && (!side || l.side === side));
const babyCall = () => {
  const tel = S.baby.doctor.replace(/[^\d+]/g, '');
  return h('div', { class: 'actions' }, tel ? h('a', { class: 'primary', href: `tel:${tel}` }, 'Bel de arts') : h('button', { class: 'quiet', onclick: editBaby }, 'Nummer van je arts invullen'), h('a', { class: 'quiet', href: 'tel:112' }, 'Bel 112'));
};

function toggleTimer(type, side) {
  const t = Date.now(), running = openLog(type, side);
  return change(s => {
    if (running) { const l = s.logs.find(x => x.id === running.id); l.end = Math.max(t, l.start); return; }
    // Een andere kant of een voeding na het slapen: sluit de lopende timer af.
    s.logs.forEach(l => { if (l.end === null) l.end = Math.max(t, l.start); });
    s.logs.push({ id: newId(), type, start: t, end: null, note: '', ...(side ? { side } : {}) });
  });
}

function editLog(type, log) {
  const l = log ?? { type, start: Date.now(), note: '' };
  const timed = type === 'borst' || type === 'slaap';
  const at = ms => (ms ? L.localMinute(new Date(ms)) : '');
  sheet(log ? `${K.TYPES[type]} wijzigen` : K.TYPES[type], [
    type === 'fles' && field('Hoeveel milliliter?', h('input', { name: 'ml', inputmode: 'numeric', required: true, autocomplete: 'off', value: l.ml ?? '' })),
    type === 'temp' && field('Temperatuur in graden', h('input', { name: 'temp', inputmode: 'decimal', required: true, autocomplete: 'off', value: l.temp ? String(l.temp).replace('.', ',') : '' })),
    type === 'luier' && field('Wat zat erin?', h('select', { name: 'kind' }, Object.entries(K.DIAPERS).map(([k, t]) => h('option', { value: k, selected: l.kind === k }, t)))),
    type === 'borst' && field('Kant', h('select', { name: 'side' }, Object.entries(K.SIDES).map(([k, t]) => h('option', { value: k, selected: l.side === k }, t[0].toUpperCase() + t.slice(1))))),
    field(timed ? 'Begin' : 'Tijd', h('input', { name: 'start', type: 'datetime-local', required: true, value: at(l.start) })),
    timed && field('Einde', h('input', { name: 'end', type: 'datetime-local', value: at(l.end) }), 'Leeg laten als het nog bezig is'),
    field('Notitie', h('input', { name: 'note', value: l.note, maxlength: 500 })),
  ], {
    save: async f => {
      const time = (name, old) => { const v = f.elements[name].value.slice(0, 16); return !v ? null : old && v === at(old) ? old : new Date(v).getTime(); };
      const item = { id: l.id ?? newId(), type, start: time('start', l.start), note: val(f, 'note') };
      if (item.start > Date.now()) { toast('Dit tijdstip is nog niet geweest.'); return false; }
      if (timed) {
        item.end = time('end', l.end);
        if (item.end !== null && (item.end < item.start || item.end > Date.now() + 60000 || item.end - item.start > 86400000)) { toast('Het einde klopt niet met het begin.'); return false; }
        if (item.end === null && S.logs.some(x => x.end === null && x.id !== item.id)) { toast('Er loopt al een timer. Vul een einde in of stop die eerst.'); return false; }
      }
      if (type === 'borst') item.side = f.elements.side.value;
      if (type === 'luier') item.kind = f.elements.kind.value;
      if (type === 'fles' && !(item.ml = parseNum(val(f, 'ml'), 1, 500))) { toast('Vul een hoeveelheid in tussen 1 en 500 milliliter.'); return false; }
      if (type === 'temp' && !(item.temp = parseNum(val(f, 'temp'), 30, 43))) { toast('Vul een temperatuur in tussen 30 en 43 graden, bijvoorbeeld 37,2.'); return false; }
      if (!await change(s => { s.logs = [...s.logs.filter(x => x.id !== item.id), item]; })) return false;
      if (type === 'temp') scrollTo(0, 0);
      return true;
    },
    remove: log && (() => confirm('Dit verwijderen?') && change(s => { s.logs = s.logs.filter(x => x.id !== log.id); })),
  });
}

function logText(l) {
  if (l.type === 'fles') return `Fles, ${l.ml} ml`;
  if (l.type === 'luier') return `Luier: ${K.DIAPERS[l.kind].toLowerCase()}`;
  if (l.type === 'temp') return `Temperatuur: ${l.temp.toLocaleString('nl-BE')} °C`;
  return `${l.type === 'borst' ? `Borst ${K.SIDES[l.side]}` : 'Slaap'}, ${l.end === null ? 'bezig' : K.span(l.end - l.start)}`;
}

function viewBaby() {
  const today = L.localISO(), t = Date.now(), { born, name } = S.baby;
  const days = K.ageDays(born, today);
  const sorted = [...S.logs].sort((a, b) => b.start - a.start);
  const temp = sorted.find(l => l.type === 'temp');
  const fever = temp && t - temp.start < 86400000 && K.tempAdvice(temp.temp, days);
  const timer = (type, side, label) => {
    const run = openLog(type, side);
    return h('button', { class: run ? 'log on' : 'log', onclick: () => toggleTimer(type, side) }, h('b', {}, label), run ? h('span', {}, 'Stop ', h('span', { 'data-since': run.start }, L.clock(t - run.start))) : h('span', {}, 'Start'));
  };
  const quick = (type, label) => h('button', { class: 'log', onclick: () => editLog(type) }, h('b', {}, label), h('span', {}, 'Noteren'));
  const ago = (ms, before, after = '') => h('span', {}, before, h('span', { 'data-ago': ms }, K.span(t - ms)), ' geleden', after);
  const feed = K.feedings(S.logs).at(-1);
  const lastFeed = feed?.logs.at(-1), lastSleep = sorted.find(l => l.type === 'slaap'), lastDiaper = sorted.find(l => l.type === 'luier');
  const d = K.daySummary(S.logs, today, t);
  const week = Array.from({ length: 7 }, (_, i) => L.addDays(today, -i)).map(iso => ({ iso, ...K.daySummary(S.logs, iso, t) })).filter(x => x.any);
  const item = l => h('li', {}, h('button', { class: 'line', onclick: () => editLog(l.type, l) }, h('b', {}, `${L.localMinute(new Date(l.start)).slice(11)}  ${logText(l)}`), l.note && h('span', {}, l.note)));
  const byDay = Map.groupBy ? Map.groupBy(sorted, K.logDay) : sorted.reduce((m, l) => m.set(K.logDay(l), [...(m.get(K.logDay(l)) ?? []), l]), new Map());
  const earlier = [...byDay].filter(([iso]) => iso !== today).slice(0, 7);
  return [
    h('header', { class: 'top' }, h('h1', {}, name || 'Jullie baby')),
    h('p', { class: 'soft' }, days === 0 ? 'Vandaag geboren' : `${K.ageText(born, today)} oud`),
    fever && h('div', { class: 'advice urgent', role: 'status' }, h('b', {}, fever), h('span', {}, `Gemeten: ${temp.temp.toLocaleString('nl-BE')} °C om ${L.localMinute(new Date(temp.start)).slice(11)}. Geef een baby jonger dan 3 maanden nooit medicatie zonder een arts.`), babyCall()),
    h('div', { class: 'logs' }, timer('borst', 'l', 'Borst links'), timer('borst', 'r', 'Borst rechts'), quick('fles', 'Fles'), timer('slaap', null, 'Slaap'), quick('luier', 'Luier'), quick('temp', 'Temperatuur')),
    h('ul', { class: 'lines last' },
      h('li', {}, h('b', {}, 'Laatste voeding'), feed ? ago(feed.start, '', lastFeed.type === 'borst' ? `, laatst ${K.SIDES[lastFeed.side]}` : `, ${lastFeed.ml} ml`) : h('span', {}, 'Nog niets genoteerd')),
      h('li', {}, h('b', {}, 'Slaap'), !lastSleep ? h('span', {}, 'Nog niets genoteerd') : lastSleep.end === null ? h('span', {}, 'Slaapt al ', h('span', { 'data-ago': lastSleep.start }, K.span(t - lastSleep.start))) : ago(lastSleep.end, 'Wakker geworden: ')),
      h('li', {}, h('b', {}, 'Laatste luier'), lastDiaper ? ago(lastDiaper.start, '', `, ${K.DIAPERS[lastDiaper.kind].toLowerCase()}`) : h('span', {}, 'Nog niets genoteerd'))),
    h('section', {}, h('h2', {}, 'Vandaag'),
      h('p', {}, `${plural(d.feeds, 'voeding', 'voedingen')}${d.ml ? `, ${d.ml} ml uit de fles` : ''}. ${K.span(d.sleep)} geslapen. ${plural(d.wet, 'plasluier', 'plasluiers')} en ${d.dirty} met stoelgang.`),
      h('ul', { class: 'lines spaced' }, (byDay.get(today) ?? []).map(item))),
    week.length > 1 && h('section', {}, h('h2', {}, 'Laatste dagen'), h('div', { class: 'scroll' }, h('table', {},
      h('thead', {}, h('tr', {}, ['Dag', 'Voeding', 'Fles', 'Slaap', 'Plas', 'Stoel'].map(x => h('th', {}, x)))),
      h('tbody', {}, week.map(x => h('tr', {}, [fmt(x.iso, { weekday: 'short', day: 'numeric' }), x.feeds, x.ml ? `${x.ml} ml` : '', K.span(x.sleep), x.wet, x.dirty].map(c => h('td', {}, String(c))))))))),
    earlier.length > 0 && earlier.map(([iso, list]) => h('details', { class: 'day' }, h('summary', {}, `${fmt(iso, { weekday: 'long', day: 'numeric', month: 'long' })} (${list.length})`), h('ul', { class: 'lines' }, list.map(item)))),
    h('section', {}, h('h2', {}, 'Hulp nodig?'), h('ul', { class: 'lines' }, pageLine('bellen', 'Wanneer bel je een arts?', 'Voor de baby en voor wie bevallen is'))),
  ];
}

function editGrowth(date) {
  const day = date ?? L.localISO();
  sheet(date ? 'Meting wijzigen' : 'Nieuwe meting', [
    field('Datum', h('input', { type: 'date', name: 'date', required: true, value: day, min: S.baby.born.slice(0, 10), max: L.localISO() })),
    growthFields(S.growth[day]),
  ], {
    save: f => {
      const m = readGrowth(f), d = f.elements.date.value;
      if (!m) return false;
      if (!Object.keys(m).length) { toast('Vul minstens één meting in.'); return false; }
      return change(s => {
        if (date && date !== d) delete s.growth[date];
        s.growth[d] = d === day ? m : { ...s.growth[d], ...m };
      });
    },
    remove: date && (() => confirm('Deze meting verwijderen?') && change(s => { delete s.growth[date]; })),
  });
}

function viewGrowth() {
  const { born } = S.baby, dates = Object.keys(S.growth).sort();
  const note = K.weightNote(S.growth, born);
  return [
    pageHead('Groei', h('button', { class: 'primary', onclick: () => editGrowth() }, 'Meten')),
    !dates.length && h('p', { class: 'empty' }, 'Nog geen metingen. Neem ze over uit het kindboekje, na een bezoek aan Kind en Gezin of je arts.'),
    note?.call && h('div', { class: 'advice urgent', role: 'status' }, h('b', {}, `Gewicht: ${note.text} Bel vandaag nog je vroedvrouw of arts.`),
      h('span', {}, 'Een baby mag de eerste dagen tot 10% afvallen en hoort na ongeveer 2 weken terug op het geboortegewicht te zijn.')),
    Object.entries(GROWTH).map(([k, x]) => {
      const list = dates.filter(d => S.growth[d][k]);
      if (!list.length) return null;
      return h('section', {}, h('h2', {}, x.title),
        list.length > 1 ? lineChart(list.map(d => ({ x: Math.max(0, K.ageDays(born, d)), v: (x.chart ?? (v => v))(S.growth[d][k]), sub: `${longDate(d)}, ${K.ageText(born, d)}` })), { show: x.chartShow ?? x.show, axis: 'weken oud', label: x.title, min: x.min })
          : h('p', { class: 'readout' }, h('strong', {}, x.show(S.growth[list[0]][k])), h('span', {}, longDate(list[0]))),
        k === 'g' && note && !note.call && h('p', { class: 'soft' }, note.text));
    }),
    dates.length > 0 && h('details', {}, h('summary', {}, `Alle metingen (${dates.length})`), h('ul', { class: 'lines' }, [...dates].reverse().map(d => h('li', {}, h('button', { class: 'line', onclick: () => editGrowth(d) },
      h('b', {}, `${longDate(d)}, ${K.ageText(born, d)}`), h('span', {}, Object.entries(GROWTH).filter(([k]) => S.growth[d][k]).map(([k, x]) => `${x.title.toLowerCase()} ${x.show(S.growth[d][k])}`).join(', '))))))),
    h('p', { class: 'fine' }, 'De app vergelijkt je baby niet met andere baby’s. Kind en Gezin of je arts zet de metingen op een groeicurve en bespreekt die met jullie. ',
      h('a', { href: 'https://www.kindengezin.be/nl/thema/ontwikkeling-en-gedrag/groei/groei-en-groeicurves', target: '_blank', rel: 'noopener noreferrer' }, 'Meer op kindengezin.be')),
  ];
}

/* ---------- weeën ---------- */

function callButton() {
  const tel = S.phone.replace(/[^\d+]/g, '');
  return tel ? h('a', { class: 'primary call', href: `tel:${tel}` }, 'Bel het verloskwartier')
    : h('button', { class: 'quiet', onclick: openSettings }, 'Nummer van het verloskwartier invullen');
}

function viewContractions() {
  const g = now();
  const a = L.analyseContractions(S.contractions, Date.now());
  const list = [...S.contractions].sort((x, y) => y.start - x.start);
  const early = g.days < 259;
  const urgent = early || a.regular;
  const toggle = () => {
    const t = Date.now();
    change(s => {
      if (s.running) { s.contractions.push({ start: s.running, end: Math.max(t, s.running) }); s.running = null; } else s.running = t;
    });
  };
  return [
    pageHead('Weeën'),
    h('div', { class: urgent ? 'advice urgent' : 'advice', role: 'status' },
      early ? [h('b', {}, `Je bent ${g.week}+${g.day}. Heb je weeën vóór 37 weken, bel dan direct.`), h('span', {}, 'Wacht niet tot je ze hebt getimed.')]
        : a.regular ? [h('b', {}, 'De weeën komen regelmatig. Bel het verloskwartier.'), h('span', {}, 'Ze komen al ongeveer een uur gemiddeld om de 5 minuten of vaker.')]
          : [h('b', {}, 'Volg de afspraak met je gynaecoloog of vroedvrouw.'), h('span', {}, 'De app kan niet beoordelen of je kunt wachten. Bel bij twijfel, ook ’s nachts.')],
      S.callRule && h('span', { class: 'pre' }, `Jullie afspraak: ${S.callRule}`),
      callButton()),
    h('button', { class: S.running ? 'timer on' : 'timer', onclick: toggle },
      h('b', {}, S.running ? 'Wee is voorbij' : 'Wee begint'),
      h('span', { id: 'tick' }, S.running ? L.clock(Date.now() - S.running) : 'Tik als je hem voelt opkomen')),
    S.running && h('button', { class: 'quiet', onclick: () => change(s => { s.running = null; }) }, 'Per ongeluk gestart'),
    a.count > 1 && h('p', { class: 'size' }, h('strong', {}, `om de ${L.clock(a.interval)}`), h('strong', {}, `${L.clock(a.duration)} lang`),
      h('small', {}, `Gemiddelde van de laatste ${a.count} weeën, in minuten en seconden.`)),
    list.length > 0 && h('section', {}, h('div', { class: 'row' }, h('h2', {}, 'Getimed'),
      h('button', { class: 'quiet red', onclick: () => confirm('Alle getimede weeën wissen?') && change(s => { s.contractions = []; s.running = null; }) }, 'Lijst wissen')),
    h('div', { class: 'scroll' }, h('table', {}, h('thead', {}, h('tr', {}, ['Begin', 'Duur', 'Na vorige', ''].map(x => h('th', {}, x)))),
      h('tbody', {}, list.slice(0, 60).map((c, i) => {
        const d = new Date(c.start), prev = list[i + 1];
        const gap = prev && c.start - prev.start;
        return h('tr', {},
          h('td', {}, L.localISO(d) !== L.localISO() && `${fmt(L.localISO(d), { day: 'numeric', month: 'short' })} `, L.localMinute(d).slice(11)),
          h('td', {}, L.clock(c.end - c.start)),
          h('td', {}, gap ? (gap < 7200000 ? L.clock(gap) : 'lang') : ''),
          h('td', {}, h('button', { class: 'quiet', 'aria-label': `Wee van ${L.localMinute(d).slice(11)} verwijderen`, onclick: () => confirm('Deze wee verwijderen?') && change(s => { s.contractions = s.contractions.filter(x => x.start !== c.start); }) }, 'Wis')));
      }))))),
    h('section', {}, h('h2', {}, 'Bij de hand'), h('ul', { class: 'lines' }, pageLine('plan', 'Geboorteplan', planSummary()), pageLine('koffer', 'Ziekenhuiskoffer', bagSummary()))),
    h('section', {}, h('h2', {}, 'Bel altijd direct als'), h('ul', { class: 'bullets' }, CALL_NOW.map(x => h('li', {}, x))),
      h('p', {}, 'Is er direct levensgevaar? Bel ', h('a', { href: 'tel:112' }, '112'), '.')),
  ];
}

/* ---------- instellingen en kopie ---------- */

/* ---------- medicatie ---------- */

const MED_REMINDERS = false; // aanzetten zodra supabase/meldingen_eigen.sql op de server staat
function medSummary() {
  if (!S.meds.length) return 'Afvinken per dag';
  const list = M.dosesOn(S, L.localISO()), done = list.filter(d => d.done).length;
  return !list.length ? 'Vandaag niets' : done === list.length ? 'Vandaag alles genomen' : `Vandaag ${done} van de ${list.length} genomen`;
}
function editMed(m) {
  const times = m?.times ?? ['08:00'];
  sheet(m ? 'Medicatie wijzigen' : 'Medicatie toevoegen', [
    field('Wat', h('input', { name: 'name', required: true, maxlength: 100, value: m?.name ?? '', placeholder: 'Bijvoorbeeld vitamine D', autocomplete: 'off' })),
    field('Hoeveel', h('input', { name: 'dose', maxlength: 100, value: m?.dose ?? '', placeholder: 'Bijvoorbeeld 1 pil', autocomplete: 'off' })),
    h('div', { class: 'times' }, [0, 1, 2, 3].map(i => field(i ? `Uur ${i + 1}` : 'Hoe laat', h('input', { type: 'time', name: `t${i}`, required: i === 0, value: times[i] ?? '' })))),
    h('p', { class: 'soft' }, 'Neem je het maar één keer per dag, laat de andere uren dan leeg.'),
  ], {
    save: f => {
      const list = [...new Set([0, 1, 2, 3].map(i => f.elements[`t${i}`].value.slice(0, 5)).filter(Boolean))].sort();
      if (!val(f, 'name') || !list.length) return false;
      return change(s => { s.meds = [...s.meds.filter(x => x.id !== m?.id), { id: m?.id ?? newId(), name: val(f, 'name'), dose: val(f, 'dose'), since: m?.since ?? L.localISO(), times: list }]; });
    },
    remove: m && (() => confirm(`${m.name} van de lijst halen? Stop nooit met medicatie zonder je arts te vragen.`) && change(s => { s.meds = s.meds.filter(x => x.id !== m.id); })),
  });
}
function viewMeds() {
  const today = L.localISO(), list = M.dosesOn(S, today);
  const week = [1, 2, 3, 4, 5, 6, 7].map(i => L.addDays(today, -i)).map(iso => [iso, M.dosesOn(S, iso)]).filter(([, l]) => l.length);
  const tick = d => h('li', { class: 'row packrow' }, h('label', {}, h('input', { type: 'checkbox', checked: d.done, onchange: e => {
    const on = e.target.checked;
    change(s => { if (on) s.taken[d.key] = true; else delete s.taken[d.key]; });
  } }), h('span', {}, h('b', {}, d.med.name), h('small', {}, [d.time, d.med.dose].filter(Boolean).join(', ')))));
  return [
    pageHead('Medicatie en vitamines', h('button', { class: 'primary', onclick: () => editMed() }, 'Toevoegen')),
    S.meds.length ? [
      list.length > 0 && h('section', {}, h('h2', {}, 'Vandaag'), h('ul', { class: 'names' }, list.map(tick))),
      MED_REMINDERS && h('section', {}, h('ul', { class: 'lines' }, iconLine('bel', 'Herinner mij', P.medsOn() ? 'Aan op deze telefoon' : 'Uit op deze telefoon', toggleMeds))),
      week.length > 0 && h('details', { class: 'fold' }, h('summary', {}, 'Vorige dagen'), week.map(([iso, l]) => h('section', {}, h('h3', {}, fmt(iso, { weekday: 'long', day: 'numeric', month: 'long' })), h('ul', { class: 'names' }, l.map(tick))))),
      h('section', {}, h('h2', {}, 'Je lijst'), h('ul', { class: 'names' }, [...S.meds].sort((a, b) => a.name.localeCompare(b.name, 'nl')).map(m => h('li', { class: 'row' }, h('span', {}, m.name, h('small', {}, [m.dose, m.times.join(' en ')].filter(Boolean).join(', '))),
        h('button', { class: 'quiet', 'aria-label': `${m.name} wijzigen`, onclick: () => editMed(m) }, 'Wijzigen'))))),
    ] : h('p', { class: 'empty' }, 'Zet hier wat je elke dag neemt, zoals foliumzuur, vitamine D of ijzer. Dan vink je het per dag af.'),
    h('p', { class: 'fine' }, 'Neem of stop niets zonder je arts, vroedvrouw of apotheker te vragen, ook geen vitamines of middelen zonder voorschrift. Een dosis vergeten? Kijk in de bijsluiter of bel je apotheker, en neem niet zomaar dubbel.'),
  ];
}
async function toggleMeds() {
  if (P.medsOn()) P.setMeds(false);
  else if (!S.sync || !P.isOn()) { toast('Zet eerst herinneringen aan op deze telefoon.'); openReminders(); return; } else P.setMeds(true);
  render(); syncSoon();
  toast(P.medsOn() ? 'Je krijgt op deze telefoon een melding als het tijd is.' : 'Geen meldingen meer voor medicatie.');
}

/* ---------- de baby voelen ---------- */

const timeOf = t => L.localMinute(new Date(t)).slice(11);
const movesOn = iso => M.moments(S.moves.filter(t => L.localISO(new Date(t)) === iso));
function moveSummary() {
  const last = S.moves.length ? Math.max(...S.moves) : 0;
  return last ? `Laatst om ${timeOf(last)}${L.localISO(new Date(last)) === L.localISO() ? '' : ` op ${fmt(L.localISO(new Date(last)), { day: 'numeric', month: 'long' })}`}` : 'Leer het ritme van je baby kennen';
}
function viewMoves() {
  const today = L.localISO(), list = movesOn(today), p = M.pattern(S.moves), week = now().week;
  const top = p && Math.max(...p.counts);
  const earlier = [1, 2, 3, 4, 5, 6, 7].map(i => L.addDays(today, -i)).map(iso => [iso, movesOn(iso)]).filter(([, l]) => l.length);
  return [
    pageHead('De baby voelen'),
    h('div', { class: 'advice urgent' }, h('b', {}, 'Beweegt je baby duidelijk minder dan je gewend bent? Bel meteen.'),
      h('span', {}, 'Ga niet eerst tellen of afwachten, ook niet ’s nachts. Bellen mag altijd.'), callButton()),
    h('button', { class: 'timer', onclick: () => change(s => { s.moves.push(Date.now()); }) }, h('b', {}, 'Ik voel de baby'), h('span', {}, list.length ? `Vandaag ${plural(list.length, 'keer', 'keer')}, laatst om ${timeOf(list.at(-1).end)}` : 'Tik als je iets voelt')),
    week < 20 && h('p', { class: 'soft gap' }, 'Voel je nog niets? Dat is vóór week 20 heel gewoon.'),
    p ? h('section', {}, h('h2', {}, 'Wanneer je de baby meestal voelt'),
      h('ul', { class: 'bars' }, M.BLOCKS.map((b, i) => { const bar = h('span', { class: 'bar' }); bar.style.width = `${Math.round(p.counts[i] / top * 100)}%`; return h('li', {}, h('span', { class: 'soft' }, `${b} uur`), h('span', { class: 'track', 'aria-hidden': 'true' }, bar), h('span', {}, String(p.counts[i]))); })),
      h('p', { class: 'soft spaced' }, `Uit ${p.days} dagen waarop je iets aantikte, in de laatste twee weken.`))
      : h('p', { class: 'soft gap' }, 'Na drie dagen aantikken zie je hier op welke uren je de baby meestal voelt.'),
    list.length > 0 && h('section', {}, h('h2', {}, 'Vandaag'), h('ul', { class: 'names' }, [...list].reverse().map(m => h('li', { class: 'row' }, h('span', {}, timeOf(m.start), m.n > 1 && h('small', {}, `${m.n} keer getikt`)),
      h('button', { class: 'quiet', 'aria-label': `Moment van ${timeOf(m.start)} wissen`, onclick: () => change(s => { s.moves = s.moves.filter(t => t < m.start || t > m.end); }) }, 'Wis'))))),
    earlier.length > 0 && h('details', { class: 'fold' }, h('summary', {}, 'Vorige dagen'), h('ul', { class: 'names' }, earlier.map(([iso, l]) => h('li', { class: 'row' }, h('span', {}, fmt(iso, { weekday: 'long', day: 'numeric', month: 'long' })), h('span', { class: 'soft' }, l.map(m => timeOf(m.start)).join(', ')))))),
    h('p', { class: 'fine' }, 'Dit toont alleen wat je zelf aantikt. De app kan niet zien of het goed gaat met je baby. Vertrouw op je gevoel en bel bij twijfel. Bron: ',
      h('a', { href: 'https://www.uzleuven.be/en/gynaecology-and-obstetrics/obstetrics/pregnancy/when-contact-hospital-during-pregnancy', target: '_blank', rel: 'noopener noreferrer' }, 'UZ Leuven'), '.'),
  ];
}

/* ---------- klaar voor vertrek ---------- */

const routeUrl = address => (/iPhone|iPad|Macintosh/.test(navigator.userAgent) ? 'https://maps.apple.com/?daddr=' : 'https://www.google.com/maps/dir/?api=1&destination=') + encodeURIComponent(address);
function viewLeave() {
  const address = S.card?.address, { total, packed } = B.bagCount(S);
  const missing = [
    !S.phone && ['bellen', 'Nummer van het verloskwartier', 'Dan bel je met één tik', openSettings],
    !S.callRule && ['vragen', 'Afspraak over wanneer jullie bellen', 'Vraag het aan je gynaecoloog of vroedvrouw', openSettings],
    !address && ['vertrek', 'Adres van het ziekenhuis', 'Voor de route', editCard],
    !S.card && ['nood', 'Noodkaart', 'Bloedgroep, allergieën, nummers', editCard],
  ].filter(Boolean);
  return [
    pageHead('Klaar voor vertrek'),
    h('div', { class: 'advice' }, h('b', {}, 'Bel altijd eerst het verloskwartier.'), S.callRule && h('span', { class: 'pre' }, `Jullie afspraak: ${S.callRule}`), callButton(),
      address && h('a', { class: 'primary', href: routeUrl(address), target: '_blank', rel: 'noopener noreferrer' }, 'Route naar het ziekenhuis')),
    h('section', {}, h('h2', {}, 'Bij de hand'), h('ul', { class: 'lines' }, pageLine('ween', 'Weeën timen', 'En lezen wanneer je belt'),
      pageLine('koffer', 'Ziekenhuiskoffer', packed === total ? 'Alles is ingepakt' : `Nog ${total - packed} in te pakken`),
      pageLine('nood', 'Noodkaart', cardSummary()), pageLine('plan', 'Geboorteplan', planSummary()))),
    missing.length > 0 && h('section', {}, h('h2', {}, 'Nog in te vullen'), h('ul', { class: 'lines' }, missing.map(m => iconLine(...m)))),
    h('section', {}, h('h2', {}, 'Bel altijd direct als'), callRows(CALL_NOW), h('p', {}, 'Is er direct levensgevaar? Bel ', h('a', { href: 'tel:112' }, '112'), '.')),
    address && h('p', { class: 'fine' }, 'De route opent in de kaartenapp van je telefoon. Die krijgt dan het adres van het ziekenhuis.'),
  ];
}

/* ---------- meer ---------- */

const callRows = list => h('ul', { class: 'bullets' }, list.map(x => h('li', {}, x[0].toUpperCase() + x.slice(1))));
function viewCall() {
  if (!S.baby) return [pageHead('Wanneer bel je?'), h('section', {}, h('h2', {}, 'Bel altijd direct als'), callRows(CALL_NOW)),
    h('section', {}, h('h2', {}, 'En ook bij'), callRows(H.ALARM.slice(0, 4)),
    h('p', {}, 'Is er direct levensgevaar? Bel ', h('a', { href: 'tel:112' }, '112'), '.'), h('div', { class: 'actions' }, callButton())), cardRow()];
  return [pageHead('Wanneer bel je?'),
    h('section', {}, h('h2', {}, 'Bel direct een arts bij'), h('ul', { class: 'bullets' }, K.ALARM.map(x => h('li', {}, x[0].toUpperCase() + x.slice(1)))), babyCall()),
    h('section', {}, h('h2', {}, 'En voor wie bevallen is'), h('p', {}, 'Bel je vroedvrouw, gynaecoloog of het ziekenhuis bij:'), h('ul', { class: 'bullets' }, K.ALARM_PARENT.map(x => h('li', {}, x[0].toUpperCase() + x.slice(1)))),
      h('div', { class: 'gap' }, 'Voel je je somber, angstig of kun je ook niet slapen als de baby slaapt? Praat erover met je huisarts of vroedvrouw, ook als partner. Denk je aan zelfdoding, bel dan gratis ', h('a', { href: 'tel:1813' }, '1813'), ', dag en nacht.')),
  ];
}
const viewTips = () => [pageHead('Goed om te weten'),
    K.TIPS.map(x => h('section', {}, h('h2', {}, x.title), h('p', {}, x.text, ' ', h('a', { href: x.url, target: '_blank', rel: 'noopener noreferrer' }, `Meer op ${new URL(x.url).hostname.replace('www.', '')}`)))),
];
const cardRow = () => h('ul', { class: 'lines spaced' }, pageLine('nood', 'Noodkaart', cardSummary()));
const cardSummary = () => (S.card ? 'Bloedgroep, allergieën, nummers' : 'Voor als het snel moet gaan');
const telLink = (number, text) => { const tel = number.replace(/[^\d+]/g, ''); return tel && h('a', { class: 'primary', href: `tel:${tel}` }, text); };
function editCard() {
  const c = S.card ?? {};
  const input = { born: { type: 'date' }, contactPhone: { type: 'tel' }, blood: { placeholder: 'Bijvoorbeeld O+' } };
  const hint = { medical: 'Bijvoorbeeld diabetes, GBS of een eerdere keizersnede', meds: 'Met de dosis', allergies: 'Ook voor medicatie of latex' };
  sheet('Noodkaart', L.CARD.map(([k, label]) => field(label, ['meds', 'medical', 'allergies'].includes(k) ? h('textarea', { name: k, rows: 2, maxlength: 500, value: c[k] ?? '' })
    : h('input', { name: k, value: c[k] ?? '', maxlength: 200, autocomplete: 'off', ...input[k] }), hint[k])), {
    save: f => {
      const card = Object.fromEntries(L.CARD.map(([k]) => [k, val(f, k)]));
      return change(s => { s.card = Object.values(card).some(Boolean) ? card : null; });
    },
  });
}
function cardLines() {
  const c = S.card ?? {}, g = now();
  return [
    ...L.CARD.slice(0, 2), ['now', S.baby ? 'Bevallen' : 'Zwanger'], ...L.CARD.slice(2),
  ].map(([k, label]) => [label, k === 'now' ? (S.baby ? longDate(S.baby.born.slice(0, 10)) : `${plural(g.week, 'week', 'weken')} en ${plural(g.day, 'dag', 'dagen')}, uitgerekend op ${longDate(S.due)}`)
    : k === 'born' && c[k] ? longDate(c[k]) : k === 'meds' && !c[k] ? S.meds.map(m => [m.name, m.dose].filter(Boolean).join(' ')).join(', ') : c[k]]).filter(([, v]) => v);
}
function viewCard() {
  const c = S.card;
  return [
    pageHead('Noodkaart', c && h('button', { class: 'primary', onclick: editCard }, 'Wijzigen')),
    c ? h('ul', { class: 'lines carddata' }, cardLines().map(([label, v]) => h('li', {}, h('span', { class: 'soft' }, label), h('strong', { class: 'pre' }, v))))
      : [h('p', { class: 'empty' }, 'Zet hier je bloedgroep, allergieën, medicatie en belangrijke nummers bij elkaar. Je partner heeft de kaart dan ook, als jullie telefoons gekoppeld zijn.'),
        h('button', { class: 'primary', onclick: editCard }, 'Kaart invullen')],
    h('div', { class: 'actions' }, h('a', { class: 'primary danger', href: 'tel:112' }, 'Bel 112'), !S.baby && telLink(S.phone, 'Bel het verloskwartier'), c && telLink(c.contactPhone, `Bel ${c.contact || 'contactpersoon'}`),
      c && h('button', { class: 'quiet', onclick: () => shareText('Noodkaart', cardLines().map(x => x.join(': ')).join('\n')) }, navigator.share ? 'Kaart delen' : 'Kaart kopiëren')),
    h('p', { class: 'fine' }, 'Werkt ook zonder internet. Is je telefoon vergrendeld, dan kan een hulpverlener deze kaart niet zien. Vul daarom ook de medische ID van je telefoon in: op iPhone in de app Gezondheid, op Android bij Veiligheid en noodgevallen.'),
  ];
}

function viewMore() {
  const rows = (title, ...items) => h('section', {}, h('h2', {}, title), h('ul', { class: 'lines' }, items));
  const cards = pageLine('kaartjes', 'Kaartjes en doopsuiker', guestSummary());
  const linked = !S.sync ? 'Laat twee telefoons gelijk lopen' : syncError ? 'Gekoppeld, nu geen verbinding' : 'Gekoppeld';
  return [
    h('header', { class: 'top' }, h('h1', {}, 'Meer')),
    S.baby ? [
      rows('De baby', pageLine('groei', 'Groei', 'Gewicht, lengte en hoofdomtrek'), pageLine('bellen', 'Wanneer bel je een arts?', 'Voor de baby en voor wie bevallen is'), pageLine('weetjes', 'Goed om te weten', 'Drinken en veilig slapen')),
      rows('Samen', pageLine('medicatie', 'Medicatie en vitamines', medSummary()), pageLine('nood', 'Noodkaart', cardSummary()), cards),
    ] : [
      rows('Gezondheid', pageLine('bellen', 'Wanneer bel je?', 'Wanneer je niet mag wachten'), pageLine('nood', 'Noodkaart', cardSummary()), pageLine('ween', 'Weeën', 'Timen hoe vaak ze komen'), pageLine('bewegen', 'De baby voelen', moveSummary()), pageLine('medicatie', 'Medicatie en vitamines', medSummary()), pageLine('gezond', 'Klachten en gewicht', healthSummary()), pageLine('eten', 'Mag ik dit eten?', 'Zoek eten en drinken op')),
      rows('Voorbereiden', pageLine('vertrek', 'Klaar voor vertrek', 'Alles voor als het begint'), pageLine('namen', 'Babynamen', namesSummary()), pageLine('plan', 'Geboorteplan', planSummary()), pageLine('koffer', 'Ziekenhuiskoffer', bagSummary()), cards),
    ],
    rows('Instellingen',
      iconLine('datum', S.baby ? 'Telefoonnummer' : 'Datum en telefoonnummer', S.baby ? 'Van je vroedvrouw of materniteit' : `Uitgerekend op ${longDate(S.due)}`, openSettings),
      (S.baby || now().days >= 154) && iconLine('baby', S.baby ? 'Gegevens van de baby' : 'De baby is er', S.baby ? 'Naam, geboorte en arts' : 'Schakel over naar voeding en slaap', S.baby ? openBabySettings : editBaby),
      iconLine('bel', 'Herinneringen', P.isOn() && S.sync ? 'Aan op deze telefoon' : 'Uit op deze telefoon', openReminders),
      iconLine('koppelen', 'Telefoons koppelen', linked, openLink),
      iconLine('kleuren', 'Kleuren', 'Kleur kiezen, licht of donker', openColors),
      iconLine('kopie', 'Kopie en wissen', 'Alles bewaren of verwijderen', openData)),
    h('p', { class: 'fine' }, h('button', { class: 'quiet', onclick: () => go('fotos') }, 'Over de foto’s')),
    versionLine(),
  ];
}

/* ---------- instellingen ---------- */

// Venster zonder formulier.
function panel(title, build) {
  const dlg = h('dialog', { 'aria-label': title, onclose: () => dlg.remove() });
  dlg.append(...[h('h2', {}, title), build(dlg)].flat(Infinity).filter(Boolean), h('div', { class: 'actions' }, h('button', { class: 'quiet', onclick: () => dlg.close() }, 'Sluiten')));
  document.body.append(dlg);
  dlg.showModal();
  dlg.scrollTop = 0;
  return dlg;
}
function openReminders() {
  const again = () => { dlg.close(); render(); openReminders(); };
  const busy = work => async e => {
    const button = e.currentTarget;
    button.disabled = true;
    try { await work(); } catch (err) { console.error(err); toast('Dat is niet gelukt. Controleer je internet en probeer het opnieuw.'); } finally { button.disabled = false; }
  };
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const dlg = panel('Herinneringen', () => {
    const intro = h('p', { class: 'gap' }, 'Je krijgt een melding om 18 uur op de dag vóór een afspraak, en als een taak bijna klaar moet zijn.');
    if (!P.possible()) return [intro, h('p', {}, standalone ? 'Deze telefoon ondersteunt geen meldingen. Werk je telefoon bij als dat kan.' : 'Zet de app eerst op je beginscherm en open hem daar. Op een iPhone werken meldingen alleen zo.')];
    if (!S.sync) return [intro, h('p', {}, 'Koppel eerst jullie telefoons. De meldingen lopen via dezelfde koppeling.'), h('div', { class: 'actions' }, h('button', { class: 'primary', onclick: () => { dlg.close(); openLink(); } }, 'Telefoons koppelen'))];
    const { secret } = S.sync;
    if (P.isOn()) {
      const list = R.reminders(S).slice(0, 4);
      return [h('p', { class: 'gap' }, 'Herinneringen staan aan op deze telefoon.'),
        list.length > 0 && [h('h3', {}, 'Komt eraan'), h('ul', { class: 'bullets' }, list.map(x => h('li', {}, h('b', {}, x.title), h('small', {}, when(L.localMinute(new Date(x.at)))))))],
        h('div', { class: 'actions' }, h('button', { class: 'primary', onclick: busy(async () => { if (await P.test(secret)) toast('De proefmelding komt binnen een minuut of twee. Je mag de app sluiten.'); else toast('Dat is niet gelukt. Zet herinneringen uit en weer aan.'); }) }, 'Proefmelding sturen'),
          h('button', { class: 'quiet red', onclick: busy(async () => {
            if (await P.turnOff(secret) === 0) await change(s => { s.remind = false; });
            again();
          }) }, 'Uitzetten'))];
    }
    return [intro, h('p', {}, 'De server weet dan wanneer hij een seintje stuurt, maar niet waarover het gaat. Zet het op elke telefoon apart aan.'),
      Notification.permission === 'denied' ? h('p', {}, h('b', {}, 'Meldingen zijn geblokkeerd. Sta ze toe in de instellingen van je telefoon en open de app opnieuw.'))
        : h('div', { class: 'actions' }, h('button', { class: 'primary', onclick: busy(async () => {
          const result = await P.turnOn(secret);
          if (result === 'weg') { toast('De koppeling bestaat niet meer.'); return; }
          if (result === 'aan') await change(s => { s.remind = true; });
          again();
        }) }, 'Aanzetten'))];
  });
}
const openColors = () => panel('Kleuren', colorSection);
const openLink = () => panel('Telefoons koppelen', linkSection);
const openData = () => panel('Kopie en wissen', dlg => [
  h('section', {}, h('h3', {}, 'Reservekopie'),
    h('p', {}, `Een bestand met alles, ook foto’s. Het is niet versleuteld, dus bewaar het op een veilige plek. Openen vervangt alles op ${S.sync ? 'beide telefoons' : 'deze telefoon'}.`),
    h('div', { class: 'actions' }, h('button', { class: 'primary', onclick: shareBackup }, 'Kopie maken'),
      h('button', { class: 'quiet', onclick: pickBackup }, 'Kopie openen'))),
  h('section', {}, h('h3', {}, 'Alles wissen'),
    h('p', {}, 'Verwijdert alle gegevens en foto’s uit de app op deze telefoon. Een kopie die je eerder hebt verstuurd, blijft bestaan.'),
    h('button', { class: 'quiet red', onclick: () => { dlg.close(); askWipe(); } }, 'Alles wissen')),
]);
const openBabySettings = () => panel('Gegevens van de baby', dlg => h('div', { class: 'actions' },
  h('button', { class: 'primary', onclick: () => { dlg.close(); editBaby(); } }, 'Gegevens wijzigen'),
  h('button', { class: 'quiet', onclick: async () => {
    if (confirm('Terug naar de zwangerschap? Voeding, slaap en groei blijven bewaard.') && await change(s => { s.baby = null; })) { dlg.close(); go('week'); }
  } }, 'Terug naar zwangerschap')));

function openSettings() {
  sheet(S.baby ? 'Telefoonnummer' : 'Datum en telefoonnummer', S.baby ? [field('Telefoon vroedvrouw of materniteit', h('input', { name: 'phone', type: 'tel', value: S.phone, maxlength: 40 }))] : [
    dueFields(S.due),
    field('Telefoon verloskwartier', h('input', { name: 'phone', type: 'tel', value: S.phone, maxlength: 40 }), 'Of het nummer van je vroedvrouw. Kies een nummer dat ook ’s nachts werkt.'),
    field('Wanneer moeten jullie bellen?', h('textarea', { name: 'callRule', rows: 3, value: S.callRule }), 'De afspraak met je gynaecoloog of vroedvrouw. Dit staat bij de weeëntimer.'),
  ], {
    save: f => {
      if (S.baby) return change(s => { s.phone = val(f, 'phone'); });
      const same = f.elements.kind.value === 'due' && f.elements.date.value === S.due;
      const due = same ? S.due : readDue(f);
      if (!due) return false;
      return change(s => { s.due = due; s.phone = val(f, 'phone'); s.callRule = val(f, 'callRule'); });
    },
  });
}

function colorSection() {
  const { theme, mode } = themeNow();
  // Knoppen waarvan er altijd één aan staat.
  const pick = (key, current, items) => {
    const buttons = items.map(([id, ...content]) => h('button', { type: 'button', 'aria-pressed': String(id === current), onclick: () => {
      setTheme(key, id);
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(items[i][0] === id)));
    } }, content));
    return buttons;
  };
  const dot = c => { const d = h('span', { class: 'dot', 'aria-hidden': 'true' }); d.style.background = c; return d; };
  return h('section', {}, h('p', {}, 'Alleen op deze telefoon.'),
    h('div', { class: 'swatches', role: 'group', 'aria-label': 'Kleur' }, pick('kleur', theme, Object.entries(THEMES).map(([id, t]) => [id, dot(t.light[5]), t.name]))),
    h('div', { class: 'choices', role: 'group', 'aria-label': 'Licht of donker' }, pick('licht', mode, [['auto', 'Automatisch'], ['light', 'Licht'], ['dark', 'Donker']])));
}

function askWipe() {
  sheet('Alles wissen?', [h('p', {}, 'Dit kan niet ongedaan worden gemaakt.'),
    S.sync && h('div', { class: 'checks' }, h('label', {}, h('input', { type: 'checkbox', name: 'online' }),
      h('span', {}, 'Wis ook de online gegevens. De koppeling stopt dan en de andere telefoon houdt wat daarop staat.')))], {
    saveText: 'Alles wissen', danger: true,
    save: async f => {
      if (S.sync && P.isOn()) await P.turnOff(S.sync.secret).catch(console.warn);
      if (S.sync && f.elements.online.checked) {
        try { await Y.deleteRoom(S.sync.secret); } catch { toast('Online wissen is niet gelukt. Er is niets gewist. Controleer je internet en probeer het opnieuw.'); return false; }
      }
      try { await inQueue(async () => { await db.wipe(); S = L.emptyState(); }); } catch { toast('Wissen is niet gelukt. Probeer het opnieuw.'); return false; }
      tab = 'week'; shownWeek = null;
      P.forget().catch(console.error);
      render(); toast('Alles is gewist.');
      return true;
    },
  });
}

async function shareBackup() {
  try {
    const state = { ...S, me: null, weightPrivate: false, checkinsPrivate: false, sync: null }; // de koppelcode hoort niet in een kopie
    const photos = {};
    for (const d of state.diary) if (d.photo) { const p = await db.getPhoto(Y.photoKey(d)); if (p) photos[Y.photoKey(d)] = p; }
    const name = `zwangerschap-${L.localISO()}.json`;
    const file = new File([JSON.stringify({ app: 'zwangerschap', version: 1, state, photos })], name, { type: 'application/json' });
    if (await giveFile(file)) toast('Kopie gemaakt.');
  } catch (e) { console.error(e); toast('De kopie is niet gemaakt. Probeer het opnieuw.'); }
}

function pickBackup() {
  const input = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
    const file = input.files[0];
    input.remove();
    if (!file) return;
    let copy;
    try { copy = L.readBackup(JSON.parse(await file.text())); } catch { toast('Dit bestand is geen kopie van deze app.'); return; }
    if (S.due && !confirm(`Alles op ${S.sync ? 'beide telefoons' : 'deze telefoon'} vervangen door de kopie?`)) return;
    try {
      await inQueue(async () => {
        const next = { ...copy.state, me: S.me, weightPrivate: S.weightPrivate, checkinsPrivate: S.checkinsPrivate, remind: S.remind, sync: structuredClone(S.sync) };
        Y.mark(S, next);
        await db.replaceAll(next, copy.photos);
        S = next;
      });
    } catch { toast('Openen is niet gelukt. Er is niets veranderd.'); return; }
    shownWeek = null;
    syncSoon();
    navigator.storage?.persist?.();
    document.querySelectorAll('dialog').forEach(d => d.close());
    render(); toast('Kopie geopend.');
  } });
  document.body.append(input);
  input.click();
}

/* ---------- gelijk lopen ---------- */

const store = {
  get: () => S,
  getPhoto: db.getPhoto,
  commit: edit => inQueue(async () => {
    const next = structuredClone(S);
    const photos = edit(next);
    await db.savePhotos(next, photos?.puts, photos?.dels);
    const changed = photos && (photos.puts.length || Y.canon(Y.flatten(S)) !== Y.canon(Y.flatten(next)));
    const had = N.matches(S);
    S = next;
    if (changed) render();
    const fresh = photos && S.me ? N.matches(S).filter(n => !had.includes(n)) : [];
    if (fresh.length) toast(fresh.length === 1 ? `Jullie zeiden allebei ja op ${fresh[0]}.` : `Jullie hebben ${fresh.length} nieuwe namen waar jullie allebei ja op zeiden.`);
  }),
};

let syncing = false, again = false, syncTimer, syncError = '';
function syncSoon(ms = 0) {
  if (!S.sync) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(syncNow, ms);
}
async function syncNow() {
  if (!S.sync) return;
  if (syncing) { again = true; return; }
  syncing = true;
  const { secret } = S.sync;
  try {
    const result = await Y.syncOnce(store);
    if (result === 'vol' && syncError !== 'vol') toast('De online opslag is vol. Nieuwe wijzigingen gaan niet meer naar de andere telefoon. Haal wat foto’s uit het dagboek.');
    syncError = result === 'vol' ? 'vol' : '';
    if (result !== 'weg' && S.remind && S.sync?.secret === secret) await P.publish(secret, R.reminders(S), M.medReminders(S));
    if (result === 'weg' && S.sync?.secret === secret) {
      await unlink();
      toast('De koppeling is gestopt. Alles staat nog op deze telefoon.');
    }
  } catch (e) {
    console.warn('Gelijk lopen lukt nu niet:', e.message);
    if (syncError !== 'vol') syncError = 'verbinding';
  }
  syncing = false;
  if (again) { again = false; syncSoon(); }
}
const unlink = () => { P.forget().catch(console.error); return store.commit(s => { s.sync = null; s.remind = false; }); };
setInterval(() => { if (!document.hidden) syncSoon(); }, 10000);
addEventListener('online', () => syncSoon());
document.addEventListener('visibilitychange', () => syncSoon());

function linkStatus() {
  const dirty = Object.values(S.sync.meta).some(m => m.dirty);
  const last = S.sync.last ? `Laatst gelijk op ${when(L.localMinute(new Date(S.sync.last)))}.` : 'Nog niet eerder gelijk.';
  if (syncError === 'vol') return `De online opslag is vol. ${last}`;
  if (syncError) return `Geen verbinding. De app probeert het vanzelf opnieuw. ${last}`;
  return dirty ? `Bezig met bijwerken. ${last}` : last;
}

function linkSection(dlg) {
  if (S.sync) {
    return h('section', {}, h('p', {}, `Deze telefoon is gekoppeld. ${linkStatus()}`),
      h('div', { class: 'actions' }, h('button', { class: 'primary', onclick: showCode }, 'Koppelcode tonen'),
        h('button', { class: 'quiet red', onclick: async () => {
          if (!confirm('De koppeling stoppen? De online gegevens worden gewist. Beide telefoons houden wat er nu op staat.')) return;
          const { secret } = S.sync;
          try { await Y.deleteRoom(secret); await unlink(); } catch { toast('Stoppen is niet gelukt. Controleer je internet en probeer het opnieuw.'); return; }
          dlg.close(); toast('De koppeling is gestopt.');
        } }, 'Koppeling stoppen')));
  }
  return h('section', {},
    h('p', {}, 'Laat twee telefoons vanzelf gelijk lopen. Alles wordt op je telefoon versleuteld en daarna online bewaard. Alleen wie de koppelcode heeft, kan het lezen.'),
    h('div', { class: 'actions' }, h('button', { class: 'primary', onclick: async e => {
      const button = e.target;
      button.disabled = true;
      try {
        const secret = Y.newSecret();
        if (!await Y.createRoom(secret)) { toast('Er kan geen koppeling meer bij. Stop eerst een oude koppeling.'); return; }
        await store.commit(s => { s.sync = Y.newLink(s, secret, Date.now()); });
        syncSoon(); dlg.close(); showCode();
      } catch (err) { console.error(err); toast('Koppelen is niet gelukt. Controleer je internet en probeer het opnieuw.'); } finally { button.disabled = false; }
    } }, 'Koppelcode maken'), h('button', { class: 'quiet', onclick: () => { dlg.close(); joinLink(); } }, 'Koppelcode invullen')));
}

function showCode() {
  const code = Y.codeOf(S.sync.secret);
  sheet('Koppelcode', [
    h('p', {}, 'Stuur deze code naar je partner. In de app op de andere telefoon: tik op het beginscherm, of bij Meer en Telefoons koppelen, op Koppelcode invullen en plak de code.'),
    h('p', { class: 'code' }, code),
    h('p', {}, 'Wie deze code heeft, kan alles lezen en wijzigen. Deel hem alleen met elkaar en verwijder daarna het bericht. Bewaar de code op een veilige plek: raakt je telefoon kwijt, dan haal je hiermee alles terug.'),
  ], {
    saveText: navigator.share ? 'Code versturen' : 'Code kopiëren',
    save: async () => {
      try {
        if (navigator.share) await navigator.share({ text: code });
        else { await navigator.clipboard.writeText(code); toast('Code gekopieerd.'); }
      } catch (e) { if (e.name !== 'AbortError') toast('Dat is niet gelukt. Houd de code ingedrukt om hem te kopiëren.'); }
      return false;
    },
  });
}

function joinLink() {
  sheet('Koppelcode invullen', [
    field('Code van je partner', h('textarea', { name: 'code', rows: 3, required: true, autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' })),
    S.due && h('p', {}, 'Wat op deze telefoon staat, komt erbij. Is iets op beide telefoons verschillend, dan gaat de versie van je partner voor.'),
  ], {
    saveText: 'Koppelen',
    save: async f => {
      const secret = Y.readCode(val(f, 'code'));
      if (!secret) { toast('Deze code klopt niet. Plak de hele code, die begint met "zwanger."'); return false; }
      try {
        if (!await Y.roomExists(secret)) { toast('Deze koppeling bestaat niet meer. Vraag je partner om een nieuwe code.'); return false; }
        await store.commit(s => { s.sync = Y.newLink(s, secret, 0); });
      } catch { toast('Koppelen is niet gelukt. Controleer je internet en probeer het opnieuw.'); return false; }
      navigator.storage?.persist?.();
      toast('Gekoppeld. De gegevens worden opgehaald.');
      syncSoon();
      return true;
    },
  });
}

/* ---------- versie ---------- */

function openChangelog() {
  const dlg = h('dialog', { 'aria-labelledby': 'nieuw', onclose: () => dlg.remove() },
    h('h2', { id: 'nieuw' }, 'Wat is er nieuw'),
    CHANGELOG.map(v => h('section', {}, h('h3', {}, `Versie ${v.version}`), h('small', {}, longDate(v.date)),
      h('ul', { class: 'bullets' }, v.items.map(x => h('li', {}, x))))),
    h('div', { class: 'actions' }, h('button', { class: 'primary', onclick: () => dlg.close() }, 'Sluiten')));
  document.body.append(dlg);
  dlg.showModal();
  dlg.scrollTop = 0;
}
const versionLine = () => h('footer', {}, h('button', { class: 'quiet', onclick: openChangelog }, `Versie ${CHANGELOG[0].version}, bekijk wat er nieuw is`));

function showUpdate(reg) {
  const bar = document.getElementById('update');
  if (bar.childElementCount) return;
  const button = h('button', { class: 'primary', onclick: () => {
    button.disabled = true;
    button.textContent = 'Bezig…';
    let done = false;
    const reload = () => { if (!done) { done = true; location.reload(); } };
    navigator.serviceWorker.addEventListener('controllerchange', reload);
    if (reg.waiting) reg.waiting.postMessage('vernieuwen'); else reload();
    setTimeout(reload, 5000);
  } }, 'Vernieuwen');
  bar.append(h('span', {}, 'Er is een nieuwe versie'), button);
}

async function watchUpdates() {
  const reg = await navigator.serviceWorker.register('sw.js');
  // Zonder controller is dit de allereerste installatie en valt er niets te vernieuwen.
  const check = () => { if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg); };
  const follow = w => w?.addEventListener('statechange', check);
  check();
  follow(reg.installing);
  reg.addEventListener('updatefound', () => follow(reg.installing));
  const look = () => { if (!document.hidden) reg.update().catch(() => {}); };
  document.addEventListener('visibilitychange', look);
  setInterval(look, 3600000);
}

/* ---------- tekenen ---------- */

// Pagina's die je vanaf een tabblad opent; Terug gaat naar dat tabblad.
const isTab = t => tabs().some(([id]) => id === t);
let cameFrom = 'week';
function go(t) { if (isTab(tab) && !isTab(t)) cameFrom = tab; tab = t; shownWeek = null; render(); scrollTo(0, 0); }

let lastTab;
const foldKey = d => d.dataset.id ?? d.querySelector('summary').textContent.split(' (')[0];
function render() {
  const opened = lastTab === tab ? [...main.querySelectorAll('details')].map(d => d.open && foldKey(d)).filter(Boolean) : [];
  lastTab = tab;
  nav.hidden = !S.due;
  if (!S.due) { main.replaceChildren(viewStart(), versionLine()); return; }
  // Na de geboorte vervallen Week en Weeën, ook als de andere telefoon dat net heeft ingesteld.
  const other = S.baby ? { week: 'baby', ween: 'baby', bewegen: 'baby', vertrek: 'baby' } : { baby: 'week', groei: 'week', weetjes: 'week' };
  tab = other[tab] ?? tab;
  cameFrom = other[cameFrom] ?? cameFrom;
  const views = { baby: viewBaby, groei: viewGrowth, week: viewWeek, afspraken: viewAppointments, regelen: viewTasks, dagboek: viewDiary, ween: viewContractions, namen: viewNames, plan: viewPlan, koffer: viewBag, gezond: viewHealth, eten: viewFood, kaartjes: viewGuests, fotos: viewCredits, meer: viewMore, bellen: viewCall, weetjes: viewTips, nood: viewCard, medicatie: viewMeds, bewegen: viewMoves, vertrek: viewLeave };
  main.replaceChildren(...[views[tab]()].flat(Infinity).filter(Boolean));
  main.querySelectorAll('details').forEach(d => { d.open = opened.includes(foldKey(d)); });
  nav.replaceChildren(...tabs().map(([id, label]) => h('button', { 'aria-current': id === (isTab(tab) ? tab : cameFrom) ? 'page' : null, onclick: () => go(id) }, icon(id), label)));
  if (S.sync) P.write(allReminders()).catch(console.error);
  const strip = main.querySelector('.tape');
  if (strip) {
    const m = strip.querySelector('[aria-pressed="true"]');
    strip.scrollLeft = m.offsetLeft - (strip.clientWidth - m.offsetWidth) / 2;
  }
}

setInterval(() => {
  const tick = document.getElementById('tick');
  if (S.running && tick) tick.textContent = L.clock(Date.now() - S.running);
  document.querySelectorAll('[data-since]').forEach(x => { x.textContent = L.clock(Date.now() - x.dataset.since); });
  document.querySelectorAll('[data-ago]').forEach(x => { x.textContent = K.span(Date.now() - x.dataset.ago); });
}, 500);
// Een nieuwe dag, of een timer die lang op de achtergrond stond.
document.addEventListener('visibilitychange', () => {
  if (document.hidden || document.querySelector('dialog')) return;
  if (L.localISO() !== shownDate || tab === 'ween' || tab === 'baby') { shownDate = L.localISO(); render(); }
});

try {
  S = Y.relearn({ ...L.emptyState(), ...(await db.loadState()) });
  const asked = new URLSearchParams(location.search).get('open');
  if (asked) { history.replaceState(null, '', './'); if (S.due && (isTab(asked) || asked === 'medicatie')) tab = asked; }
  render();
  syncSoon();
} catch (e) {
  console.error(e);
  main.replaceChildren(h('p', { class: 'empty' }, 'De opslag op dit toestel is niet bereikbaar. Gebruik geen privévenster en open de app opnieuw.'));
}
navigator.serviceWorker?.addEventListener('message', e => { if (S.due && (isTab(e.data?.open) || e.data?.open === 'medicatie') && !document.querySelector('dialog')) go(e.data.open); });
if ('serviceWorker' in navigator) watchUpdates().catch(console.error);
