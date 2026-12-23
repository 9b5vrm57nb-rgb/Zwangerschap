// Agendabestand (iCalendar) voor één afspraak, met een melding een dag en twee uur vooraf.
const esc = t => t.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, x => `\\${x}`);
const utc = d => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
// Regels mogen volgens de standaard hoogstens 75 bytes lang zijn.
function fold(line) {
  const out = [];
  let cur = '', size = 0;
  for (const c of line) {
    const n = new TextEncoder().encode(c).length;
    if (size + n > 74) { out.push(cur); cur = ' '; size = 1; }
    cur += c; size += n;
  }
  return [...out, cur].join('\r\n');
}
export function icsFor(a, now = new Date()) {
  const start = new Date(a.when);
  const alarm = t => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(a.title)}`, `TRIGGER:${t}`, 'END:VALARM'];
  return `${['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Zwangerschap//NL', 'METHOD:PUBLISH', 'BEGIN:VEVENT', `UID:${a.id}@zwangerschap`, `DTSTAMP:${utc(now)}`,
    `DTSTART:${utc(start)}`, `DTEND:${utc(new Date(start.getTime() + 3600000))}`, `SUMMARY:${esc(a.title)}`, ...(a.place ? [`LOCATION:${esc(a.place)}`] : []),
    ...alarm('-P1D'), ...alarm('-PT2H'), 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n')}\r\n`;
}
