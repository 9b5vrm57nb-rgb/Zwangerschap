// Meldingen op deze telefoon aan- en uitzetten. Zie ook reminders.js, sw.js en supabase/meldingen.sql.
import * as db from './db.js';
import { rpc, keysFor } from './sync.js';

const PUBLIC_KEY = 'BKoqhKYav91vM2TubLKR8QAq13PyJSGO32aSPIyMSnWtDLz3IIES6r3WxqxqCIsoB07aBgtMDGbX3yyJ1ygV0F8'; // openbaar
const KEEP = 'meldingen'; // alleen op deze telefoon: { adres, tijden }
let written = '', checked = false;
const kept = () => { try { return JSON.parse(localStorage.getItem(KEEP)) ?? {}; } catch { return {}; } };
const keep = x => localStorage.setItem(KEEP, JSON.stringify({ ...kept(), ...x }));

export const possible = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
// Medicatieherinneringen: alleen op de telefoon die ze aanzet.
export const medsOn = () => isOn() && !!kept().medicatie;
export const setMeds = on => keep({ medicatie: on, eigen: null });
export const isOn = () => possible() && Notification.permission === 'granted' && !!kept().adres;
const bytes = s => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));

async function subscribe() {
  const reg = await navigator.serviceWorker.ready;
  return await reg.pushManager.getSubscription() ?? reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(PUBLIC_KEY) });
}
// Geeft 'aan', 'geweigerd' of 'weg' (geen koppeling meer). Vraag eerst toestemming: dat moet meteen na de tik.
export async function turnOn(secret) {
  if (await Notification.requestPermission() !== 'granted') return 'geweigerd';
  const { endpoint } = await subscribe();
  if (await rpc('koppel_adres', await keysFor(secret), { p_adres: endpoint, p_aan: true }) === null) return 'weg';
  keep({ adres: endpoint, tijden: null });
  return 'aan';
}
// Geeft hoeveel telefoons nog meldingen krijgen.
export async function turnOff(secret) {
  const { adres } = kept();
  const left = secret && adres ? await rpc('koppel_adres', await keysFor(secret), { p_adres: adres, p_aan: false }) : 0;
  await forget();
  return left ?? 0;
}
export async function forget() {
  written = ''; checked = false;
  localStorage.removeItem(KEEP);
  if (!possible()) return;
  const reg = await navigator.serviceWorker.getRegistration();
  await (await reg?.pushManager.getSubscription())?.unsubscribe();
}
export async function test(secret) {
  const { adres } = kept();
  await db.saveReminders([{ id: `proef:${Date.now()}`, at: Date.now(), page: 'week', title: 'Herinneringen werken', body: 'Zo ziet een herinnering eruit.' }, ...await db.loadReminders()]);
  return rpc('koppel_proef', await keysFor(secret), { p_adres: adres });
}

// Teksten op de telefoon bijwerken. Een proefmelding die nog moet komen blijft staan.
export async function write(list) {
  const text = JSON.stringify(list);
  if (text === written) return;
  written = text;
  const past = (await db.loadReminders()).filter(r => r.at <= Date.now() && r.at > Date.now() - (r.keep ?? 129600000) && !list.some(x => x.id === r.id));
  await db.saveReminders([...past, ...list]);
}
// Na een geslaagde ronde gelijklopen: tijdstippen doorgeven, en het meldadres als dat is veranderd.
export async function publish(secret, list, own) {
  if (isOn()) {
    const { endpoint } = await subscribe();
    const old = kept().adres;
    // Eén keer per keer dat de app opent, ook als het adres gelijk bleef: de server kan het vergeten zijn.
    if (!checked || endpoint !== old) {
      await rpc('koppel_adres', await keysFor(secret), { p_adres: endpoint, p_aan: true });
      keep({ adres: endpoint });
      checked = true;
      if (endpoint !== old) await rpc('koppel_adres', await keysFor(secret), { p_adres: old, p_aan: false });
    }
  }
  await publishOwn(secret, own);
  const times = [...new Set(list.map(r => r.at))].slice(0, 200), text = `${secret.slice(0, 6)}:${times.join()}`;
  if (kept().tijden === text) return;
  if (await rpc('koppel_tijden', await keysFor(secret), { p_tijden: times })) keep({ tijden: text });
}
async function publishOwn(secret, own) {
  if (!isOn()) return;
  const times = kept().medicatie ? [...new Set(own.map(r => r.at))].slice(0, 200) : [], text = times.join();
  if ((kept().eigen ?? '-') === text || (!times.length && kept().eigen === undefined)) return;
  const done = await rpc('koppel_tijden_eigen', await keysFor(secret), { p_adres: kept().adres, p_tijden: times });
  if (done) keep({ eigen: text }); else checked = false; // de server kent dit adres niet meer: volgende ronde opnieuw aanmelden
}
