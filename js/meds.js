// Medicatie en vitamines, en het voelen van de baby. Puur rekenwerk.
import { addDays, localISO } from './logic.js';

export const takenKey = (iso, id, time) => `${iso}|${id}|${time}`;
// Alles wat op een dag genomen moet worden, op volgorde van tijd.
export const dosesOn = (s, iso) => s.meds.filter(m => m.since <= iso)
  .flatMap(m => m.times.map(time => ({ med: m, time, key: takenKey(iso, m.id, time), done: !!s.taken[takenKey(iso, m.id, time)] })))
  .sort((a, b) => (a.time === b.time ? a.med.name.localeCompare(b.med.name, 'nl') : a.time < b.time ? -1 : 1));

const join = names => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} en ${names.at(-1)}`);
// De komende 30 dagen. Wat al genomen is, valt weg.
export function medReminders(s, now = Date.now()) {
  const out = [], today = localISO(new Date(now));
  for (let i = 0; i < 30; i++) {
    const iso = addDays(today, i), byTime = new Map();
    for (const d of dosesOn(s, iso)) if (!d.done) byTime.set(d.time, [...(byTime.get(d.time) ?? []), d.med.name]);
    for (const [time, names] of byTime) {
      const at = new Date(`${iso}T${time}`).getTime();
      if (at > now) out.push({ id: `m:${iso}:${time}`, at, keep: 43200000, page: 'medicatie', title: 'Tijd voor je medicatie', body: `${join(names)}.` });
    }
  }
  return out.sort((a, b) => a.at - b.at).slice(0, 150);
}

/* ---------- bewegingen ---------- */

export const BLOCKS = ['0-3', '3-6', '6-9', '9-12', '12-15', '15-18', '18-21', '21-24'];
// Tikken binnen 10 minuten horen bij hetzelfde moment.
export function moments(moves) {
  const out = [];
  for (const t of [...moves].sort((a, b) => a - b)) { const m = out.at(-1); if (m && t - m.end <= 600000) { m.end = t; m.n++; } else out.push({ start: t, end: t, n: 1 }); }
  return out;
}
// Momenten per blok van drie uur, over de laatste 14 dagen. Pas vanaf drie verschillende dagen zegt dat iets.
export function pattern(moves, now = Date.now()) {
  const recent = moments(moves.filter(t => t > now - 14 * 86400000));
  const days = new Set(recent.map(m => localISO(new Date(m.start)))).size;
  if (days < 3) return null;
  const counts = BLOCKS.map(() => 0);
  recent.forEach(m => { counts[Math.floor(new Date(m.start).getHours() / 3)]++; });
  return { days, counts };
}
