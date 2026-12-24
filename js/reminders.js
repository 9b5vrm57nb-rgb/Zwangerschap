/* Welke herinneringen eraan komen, puur rekenwerk. De teksten blijven op de telefoon;
   alleen de tijdstippen gaan naar de server, die dan een leeg seintje stuurt. */
import { TASKS } from './data.js';
import { BABY_TASKS } from './baby.js';
import { addDays } from './logic.js';

const at = (iso, time) => new Date(`${iso}T${time}`).getTime();

// Vragen die nog gesteld moeten worden bij afspraak a: die van de afspraak zelf, en losse vragen bij de eerstvolgende.
export const nextAppointment = (s, minute) => s.appointments.filter(a => a.when >= minute).sort((a, b) => (a.when < b.when ? -1 : 1))[0];
// Een afspraak blijft nog drie uur de eerstvolgende, zodat je vragen niet verdwijnen terwijl je er zit.
export const GRACE = 10800000;
export const openQuestions = s => s.questions.filter(q => !q.done);

export function reminders(s, now = Date.now()) {
  if (!s.due) return [];
  const out = [];
  const upcoming = [...s.appointments].sort((a, b) => (a.when < b.when ? -1 : 1)).filter(a => at(a.when.slice(0, 10), a.when.slice(11)) > now);
  upcoming.forEach((a, i) => {
    const n = a.questions.filter(q => !q.done).length + (i ? 0 : openQuestions(s).length);
    out.push({ id: `a:${a.id}:${a.when}`, at: at(addDays(a.when.slice(0, 10), -1), '18:00'), page: 'afspraken', title: `Morgen: ${a.title}`,
      body: [`Om ${a.when.slice(11)}${a.place ? `, ${a.place}` : ''}.`, n > 0 && `Je hebt ${n} ${n === 1 ? 'vraag' : 'vragen'} klaarstaan.`].filter(Boolean).join(' ') });
  });
  // Een taak: aan het begin van de voorlaatste week waarin ze moet gebeuren. Taken van dezelfde dag samen.
  const start = s.baby ? s.baby.born.slice(0, 10) : addDays(s.due, -280);
  const days = new Map();
  for (const t of s.baby ? BABY_TASKS : TASKS) {
    if (t.to == null || t.quiet || s.done[t.id]) continue;
    const day = addDays(start, s.baby ? Math.max(3, (t.to - 1) * 7) : (t.to - 1) * 7);
    days.set(day, [...(days.get(day) ?? []), t]);
  }
  for (const [day, list] of days) {
    out.push({ id: `t:${day}:${list.map(t => t.id).join()}`, at: at(day, '10:00'), page: 'regelen',
      title: list.length === 1 ? list[0].title : `${list.length} dingen te regelen`,
      body: list.length === 1 ? (list[0].when ? `${list[0].when}.` : `Regel dit tot en met week ${list[0].to}.`) : `${list.map(t => t.title).join(', ')}.` });
  }
  return out.filter(r => r.at > now).sort((a, b) => a.at - b.at);
}
