import * as L from './logic.js';
import * as db from './db.js';
import { SIZES, WEEKS, TASKS, CALL_NOW } from './data.js';
import { CHANGELOG } from './changelog.js';

const main = document.getElementById('main');
const nav = document.getElementById('nav');
const TABS = [['week', 'Week'], ['afspraken', 'Afspraken'], ['regelen', 'Regelen'], ['dagboek', 'Dagboek'], ['ween', 'Weeën']];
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
const fmt = (iso, opts) => new Intl.DateTimeFormat('nl-NL', opts).format(new Date(iso.length === 10 ? `${iso}T12:00` : iso));
const longDate = iso => fmt(iso, { day: 'numeric', month: 'long', year: 'numeric' });
const when = iso => `${fmt(iso, { weekday: 'long', day: 'numeric', month: 'long' })} om ${iso.slice(11, 16)}`;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const now = () => L.gestation(S.due, L.localISO());
const byTime = (a, b) => (a.when < b.when ? -1 : 1);

let toastTimer;
function toast(text) {
  const t = document.getElementById('toast');
  t.textContent = text;
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), 4000);
}

// Past een kopie aan en neemt die pas over als het opslaan is gelukt.
let queue = Promise.resolve();
function change(edit, store = db.saveState) {
  const job = queue.then(async () => {
    const next = structuredClone(S);
    edit(next);
    await store(next);
    S = next;
  });
  queue = job.catch(() => {});
  return job.then(() => { render(); return true; }, e => {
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
    h('p', {}, 'Vul één datum in, dan rekent de app de weken uit. Alles blijft op deze telefoon.'),
    !standalone && h('p', { class: 'note' }, 'Zet de app eerst op je beginscherm (deelknop of menu van je browser) en open hem daar. Op een iPhone nemen je gegevens die stap niet mee.'),
    h('form', { onsubmit: async e => {
      e.preventDefault();
      const due = readDue(e.target);
      if (due && await change(s => { s.due = due; })) { scrollTo(0, 0); navigator.storage?.persist?.(); }
    } }, dueFields(), h('button', { class: 'primary' }, 'Beginnen')),
    h('button', { class: 'quiet', onclick: pickBackup }, 'Kopie van een andere telefoon openen'));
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
  const next = S.appointments.filter(a => a.when >= L.localMinute()).sort(byTime)[0];
  const todo = TASKS.filter(t => !S.done[t.id] && L.taskPhase(t, g.week) === 'nu');
  const countdown = g.left > 0 ? `Nog ${plural(g.left, 'dag', 'dagen')} tot ${longDate(S.due)}`
    : g.left === 0 ? 'Vandaag is de uitgerekende datum' : `${plural(-g.left, 'dag', 'dagen')} na ${longDate(S.due)}`;

  return [
    h('header', { class: 'top' },
      h('h1', {}, plural(g.week, 'week', 'weken'), h('br'), `en ${plural(g.day, 'dag', 'dagen')}`),
      h('button', { class: 'quiet', onclick: openSettings }, 'Instellingen')),
    h('p', { class: 'countdown' }, countdown),
    tape(current, w),
    h('section', { class: 'weektext' },
      h('div', { class: 'row' }, h('h2', {}, `Week ${w}`),
        w !== current && h('button', { class: 'quiet', onclick: () => { shownWeek = null; render(); } }, 'Naar deze week')),
      size && h('p', { class: 'size' }, h('strong', {}, `${String(size[0]).replace('.', ',')} cm`), size[1] && h('strong', {}, `${size[1].toLocaleString('nl-NL')} gram`),
        h('small', {}, `Gemiddeld, van kruin tot ${w < 14 ? 'stuit' : 'hiel'}. Elke baby groeit anders. Bij jullie echo hoort een eigen schatting.`)),
      h('h3', {}, 'De baby'), h('p', {}, baby),
      h('h3', {}, 'Jij'), h('p', {}, you)),
    h('section', {}, h('h2', {}, 'Wat komt eraan'),
      h('ul', { class: 'lines' },
        h('li', {}, h('button', { class: 'line', onclick: () => go('afspraken') },
          next ? [h('b', {}, next.title), h('span', {}, when(next.when))] : [h('b', {}, 'Nog geen afspraak'), h('span', {}, 'Voeg je eerstvolgende controle toe')])),
        h('li', {}, h('button', { class: 'line', onclick: () => go('regelen') },
          h('b', {}, todo.length ? `${plural(todo.length, 'ding', 'dingen')} te regelen` : 'Alles van nu is geregeld'),
          todo.length > 0 && h('span', {}, `Bijvoorbeeld: ${todo[0].title.replace(/^./, c => c.toLowerCase())}`))))),
    h('p', { class: 'fine' }, 'De teksten zijn algemene informatie en niet door een zorgverlener nagekeken. Je verloskundige kent jouw situatie.'),
  ];
}

/* ---------- afspraken ---------- */

function editAppointment(a) {
  const isNew = !a;
  a ??= { id: newId(), title: 'Controle verloskundige', when: '', place: '', notes: '', questions: [] };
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
    remove: isNew ? null : () => confirm('Deze afspraak verwijderen?') && change(s => { s.appointments = s.appointments.filter(x => x.id !== a.id); }),
  });
}

function appointmentItem(a) {
  const g = L.gestation(S.due, a.when.slice(0, 10));
  return h('li', { class: 'item' },
    h('div', { class: 'row' }, h('h3', {}, a.title), h('button', { class: 'quiet', 'aria-label': `${a.title} wijzigen`, onclick: () => editAppointment(a) }, 'Wijzigen')),
    h('p', {}, when(a.when), g.days >= 0 && `, ${g.week}+${g.day}`, a.place && [h('br'), a.place]),
    a.questions.length > 0 && h('div', { class: 'checks' }, a.questions.map((q, i) => h('label', {},
      h('input', { type: 'checkbox', checked: q.done, onchange: e => {
        const on = e.target.checked;
        change(s => { s.appointments.find(x => x.id === a.id).questions[i].done = on; });
      } }), h('span', {}, q.text)))),
    a.notes && h('p', { class: 'pre' }, a.notes));
}

function viewAppointments() {
  const t = L.localMinute();
  const all = [...S.appointments].sort(byTime);
  const next = all.filter(a => a.when >= t);
  const past = all.filter(a => a.when < t).reverse();
  return [
    h('header', { class: 'top' }, h('h1', {}, 'Afspraken'), h('button', { class: 'primary', onclick: () => editAppointment() }, 'Toevoegen')),
    next.length ? h('ul', { class: 'items' }, next.map(appointmentItem))
      : h('p', { class: 'empty' }, 'Er staat niets gepland. Voeg een controle of echo toe en schrijf er meteen je vragen bij.'),
    past.length > 0 && h('details', {}, h('summary', {}, `Geweest (${past.length})`), h('ul', { class: 'items' }, past.map(appointmentItem))),
  ];
}

/* ---------- regelen ---------- */

function taskItem(t, own) {
  return h('li', { class: 'task' },
    h('label', {}, h('input', { type: 'checkbox', checked: !!S.done[t.id], onchange: e => {
      const on = e.target.checked;
      change(s => { if (on) s.done[t.id] = true; else delete s.done[t.id]; });
    } }), h('span', {}, h('b', {}, t.title),
      !own && h('small', {}, t.to == null ? `Vanaf week ${t.from}` : `Week ${t.from} tot en met ${t.to}`))),
    t.text && h('p', {}, t.text, t.url && [' ', h('a', { href: t.url, target: '_blank', rel: 'noopener noreferrer' }, `Meer op ${new URL(t.url).hostname.replace('www.', '')}`)]),
    own && h('button', { class: 'quiet red', 'aria-label': `${t.title} verwijderen`, onclick: () => confirm('Deze taak verwijderen?') && change(s => {
      s.tasks = s.tasks.filter(x => x.id !== t.id); delete s.done[t.id];
    }) }, 'Verwijderen'));
}

function viewTasks() {
  const { week } = now();
  const open = TASKS.filter(t => !S.done[t.id]);
  const phase = p => open.filter(t => L.taskPhase(t, week) === p);
  const over = phase('over'), current = phase('nu'), later = phase('later');
  const own = S.tasks.filter(t => !S.done[t.id]);
  const done = [...TASKS.filter(t => S.done[t.id]).map(t => [t, false]), ...S.tasks.filter(t => S.done[t.id]).map(t => [t, true])];
  const add = () => sheet('Eigen taak', [field('Wat moet er gebeuren?', h('input', { name: 'title', required: true, maxlength: 200 }))], {
    save: f => (val(f, 'title') ? change(s => { s.tasks.push({ id: `eigen-${newId()}`, title: val(f, 'title') }); }) : false),
  });
  const group = (title, items, hint) => items.length > 0 && h('section', {}, h('h2', {}, title), hint && h('p', {}, hint), h('ul', { class: 'items' }, items));
  return [
    h('header', { class: 'top' }, h('h1', {}, 'Regelen'), h('button', { class: 'primary', onclick: add }, 'Toevoegen')),
    group('Nu', current.map(t => taskItem(t))),
    group('Eigen taken', own.map(t => taskItem(t, true))),
    group('Al geweest', over.map(t => taskItem(t)), 'De aangeraden periode is voorbij. Vink af wat klaar is en kijk wat nog nodig is.'),
    later.length > 0 && h('details', {}, h('summary', {}, `Later (${later.length})`), h('ul', { class: 'items' }, later.map(t => taskItem(t)))),
    done.length > 0 && h('details', {}, h('summary', {}, `Klaar (${done.length})`), h('ul', { class: 'items' }, done.map(([t, o]) => taskItem(t, o)))),
    h('p', { class: 'fine' }, 'Regels nagekeken in december 2026. Controleer bedragen en termijnen via de links.'),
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
  try { photo = d.photo ? await db.getPhoto(d.id) : null; } catch { toast('De foto kan niet worden geladen.'); return; }
  let loading = null;
  const preview = h('div', { class: 'preview' });
  const show = () => preview.replaceChildren(...(photo ? [h('img', { src: photo, alt: 'Gekozen foto' }),
    h('button', { type: 'button', class: 'quiet red', onclick: () => { photo = null; show(); } }, 'Foto weghalen')] : []));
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
      const item = { id: d.id, date: f.elements.date.value, text: val(f, 'text'), photo: !!photo };
      if (!item.text && !photo) { toast('Schrijf iets op of kies een foto.'); return false; }
      return change(s => { s.diary = [...s.diary.filter(x => x.id !== d.id), item]; }, s => db.saveWithPhoto(s, d.id, photo));
    },
    remove: isNew ? null : () => confirm('Deze dag uit het dagboek verwijderen?')
      && change(s => { s.diary = s.diary.filter(x => x.id !== d.id); }, s => db.saveWithPhoto(s, d.id, null)),
  });
}

function viewDiary() {
  const items = [...S.diary].sort((a, b) => (a.date === b.date ? (a.id < b.id ? 1 : -1) : a.date < b.date ? 1 : -1));
  return [
    h('header', { class: 'top' }, h('h1', {}, 'Dagboek'), h('button', { class: 'primary', onclick: () => editDiary() }, 'Schrijven')),
    items.length ? h('ul', { class: 'items' }, items.map(d => {
      const g = L.gestation(S.due, d.date);
      const img = d.photo && h('img', { class: 'photo', alt: `Foto van ${longDate(d.date)}` });
      if (img) db.getPhoto(d.id).then(p => { if (p) img.src = p; }).catch(() => {});
      return h('li', { class: 'item' },
        h('div', { class: 'row' }, h('h3', {}, longDate(d.date), g.days >= 0 && g.week <= 42 && h('span', { class: 'wk' }, `week ${g.week}`)),
          h('button', { class: 'quiet', 'aria-label': `${longDate(d.date)} wijzigen`, onclick: () => editDiary(d) }, 'Wijzigen')),
        img, d.text && h('p', { class: 'pre' }, d.text));
    })) : h('p', { class: 'empty' }, 'Bewaar hier wat jullie niet willen vergeten. Maak bijvoorbeeld elke vier weken een buikfoto op dezelfde plek.'),
  ];
}

/* ---------- weeën ---------- */

function callButton() {
  const tel = S.phone.replace(/[^\d+]/g, '');
  return tel ? h('a', { class: 'primary call', href: `tel:${tel}` }, 'Bel de verloskundige')
    : h('button', { class: 'quiet', onclick: openSettings }, 'Nummer van je verloskundige invullen');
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
    h('header', { class: 'top' }, h('h1', {}, 'Weeën')),
    h('div', { class: urgent ? 'advice urgent' : 'advice', role: 'status' },
      early ? [h('b', {}, `Je bent ${g.week}+${g.day}. Heb je weeën vóór 37 weken, bel dan direct.`), h('span', {}, 'Wacht niet tot je ze hebt getimed.')]
        : a.regular ? [h('b', {}, 'De weeën komen regelmatig. Bel je verloskundige.'), h('span', {}, 'Ze komen al ongeveer een uur gemiddeld om de 5 minuten of vaker.')]
          : [h('b', {}, 'Volg de afspraak met je verloskundige.'), h('span', {}, 'De app kan niet beoordelen of je kunt wachten. Bel bij twijfel, ook ’s nachts.')],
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
    h('section', {}, h('h2', {}, 'Bel altijd direct als'), h('ul', { class: 'bullets' }, CALL_NOW.map(x => h('li', {}, x))),
      h('p', {}, 'Is er direct levensgevaar? Bel ', h('a', { href: 'tel:112' }, '112'), '.')),
  ];
}

/* ---------- instellingen en kopie ---------- */

function openSettings() {
  const dlg = sheet('Instellingen', [
    dueFields(S.due),
    field('Telefoon verloskundige', h('input', { name: 'phone', type: 'tel', value: S.phone, maxlength: 40 }), 'Het spoednummer, dat ook ’s nachts werkt'),
    field('Wanneer moeten jullie bellen?', h('textarea', { name: 'callRule', rows: 3, value: S.callRule }), 'De afspraak met je verloskundige. Dit staat bij de weeëntimer.'),
  ], {
    save: f => {
      const same = f.elements.kind.value === 'due' && f.elements.date.value === S.due;
      const due = same ? S.due : readDue(f);
      if (!due) return false;
      return change(s => { s.due = due; s.phone = val(f, 'phone'); s.callRule = val(f, 'callRule'); });
    },
  });
  dlg.append(
    h('section', {}, h('h2', {}, 'Kopie voor je partner of als reserve'),
      h('p', {}, 'De kopie bevat alles, ook foto’s. Stuur hem alleen naar elkaar. Wijzigingen daarna gaan niet vanzelf mee, en openen vervangt alles op die telefoon.'),
      h('div', { class: 'actions' }, h('button', { class: 'primary', onclick: shareBackup }, 'Kopie maken'),
        h('button', { class: 'quiet', onclick: pickBackup }, 'Kopie openen'))),
    h('section', {}, h('h2', {}, 'Alles wissen'),
      h('p', {}, 'Verwijdert alle gegevens en foto’s uit de app op deze telefoon. Een kopie die je eerder hebt verstuurd, blijft bestaan.'),
      h('button', { class: 'quiet red', onclick: () => { dlg.close(); askWipe(); } }, 'Alles wissen')));
}

function askWipe() {
  sheet('Alles wissen?', [h('p', {}, 'Dit kan niet ongedaan worden gemaakt.')], {
    saveText: 'Alles wissen', danger: true,
    save: async () => {
      try { await queue; await db.wipe(); } catch { toast('Wissen is niet gelukt. Probeer het opnieuw.'); return false; }
      S = L.emptyState(); tab = 'week'; shownWeek = null;
      render(); toast('Alles is gewist.');
      return true;
    },
  });
}

async function shareBackup() {
  try {
    const state = S;
    const photos = {};
    for (const d of state.diary) if (d.photo) { const p = await db.getPhoto(d.id); if (p) photos[d.id] = p; }
    const name = `zwangerschap-${L.localISO()}.json`;
    const file = new File([JSON.stringify({ app: 'zwangerschap', version: 1, state, photos })], name, { type: 'application/json' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const url = URL.createObjectURL(file);
    h('a', { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast('Kopie gemaakt.');
  } catch (e) { console.error(e); toast('De kopie is niet gemaakt. Probeer het opnieuw.'); }
}

function pickBackup() {
  const input = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
    const file = input.files[0];
    input.remove();
    if (!file) return;
    let copy;
    try { copy = L.readBackup(JSON.parse(await file.text())); } catch { toast('Dit bestand is geen kopie van deze app.'); return; }
    if (S.due && !confirm('Alles op deze telefoon vervangen door de kopie?')) return;
    try { await queue; await db.replaceAll(copy.state, copy.photos); } catch { toast('Openen is niet gelukt. Er is niets veranderd.'); return; }
    S = copy.state; shownWeek = null;
    navigator.storage?.persist?.();
    document.querySelectorAll('dialog').forEach(d => d.close());
    render(); toast('Kopie geopend.');
  } });
  document.body.append(input);
  input.click();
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

function go(t) { tab = t; shownWeek = null; render(); scrollTo(0, 0); }

let lastTab;
function render() {
  const opened = lastTab === tab ? [...main.querySelectorAll('details')].map(d => d.open && d.querySelector('summary').textContent.split(' (')[0]).filter(Boolean) : [];
  lastTab = tab;
  nav.hidden = !S.due;
  if (!S.due) { main.replaceChildren(viewStart(), versionLine()); return; }
  const views = { week: viewWeek, afspraken: viewAppointments, regelen: viewTasks, dagboek: viewDiary, ween: viewContractions };
  main.replaceChildren(...[views[tab]()].flat().filter(Boolean), versionLine());
  main.querySelectorAll('details').forEach(d => { d.open = opened.includes(d.querySelector('summary').textContent.split(' (')[0]); });
  nav.replaceChildren(...TABS.map(([id, label]) => h('button', { 'aria-current': id === tab ? 'page' : null, onclick: () => go(id) }, label)));
  const strip = main.querySelector('.tape');
  if (strip) {
    const m = strip.querySelector('[aria-pressed="true"]');
    strip.scrollLeft = m.offsetLeft - (strip.clientWidth - m.offsetWidth) / 2;
  }
}

setInterval(() => {
  const tick = document.getElementById('tick');
  if (S.running && tick) tick.textContent = L.clock(Date.now() - S.running);
}, 500);
// Een nieuwe dag, of een timer die lang op de achtergrond stond.
document.addEventListener('visibilitychange', () => {
  if (document.hidden || document.querySelector('dialog')) return;
  if (L.localISO() !== shownDate || tab === 'ween') { shownDate = L.localISO(); render(); }
});

try {
  S = { ...L.emptyState(), ...(await db.loadState()) };
  render();
} catch (e) {
  console.error(e);
  main.replaceChildren(h('p', { class: 'empty' }, 'De opslag op dit toestel is niet bereikbaar. Gebruik geen privévenster en open de app opnieuw.'));
}
if ('serviceWorker' in navigator) watchUpdates().catch(console.error);
