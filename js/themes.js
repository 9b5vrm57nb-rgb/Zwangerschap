// Elk palet: ondergrond, vlakken, tekst, zachte tekst, lijnen, accent, licht accent, tekst op accent.
const KEYS = ['ground', 'raised', 'ink', 'soft', 'rule', 'tape', 'tape-pale', 'tape-ink'];
export const THEMES = {
  lavendel: { name: 'Lavendel', light: ['#f5f3fa', '#ffffff', '#3c3459', '#686081', '#dad5e8', '#cdbff0', '#e8e1f9', '#332a52'], dark: ['#211d30', '#2c2740', '#ece8f7', '#b3abc9', '#443d5e', '#b3a2e0', '#7d70a6', '#1c1730'] },
  roos: { name: 'Roos', light: ['#fbf3f5', '#ffffff', '#5a2e40', '#80596a', '#ecd6dd', '#f2bfcc', '#fae1e7', '#4d2233'], dark: ['#2b1d23', '#38272f', '#f8e9ee', '#cdaab6', '#56404a', '#e0a3b3', '#a07280', '#2a141c'] },
  salie: { name: 'Salie', light: ['#f2f6f1', '#ffffff', '#30473a', '#586e60', '#d3dfd2', '#b9d6ba', '#dfecdd', '#243a2d'], dark: ['#1b251f', '#26332b', '#e6f0e8', '#a8bcad', '#3b4d42', '#9cc2a0', '#6b8a70', '#142018'] },
  zee: { name: 'Zee', light: ['#f0f6fa', '#ffffff', '#26425a', '#54697c', '#d0dfe9', '#b1d4ea', '#dcecf6', '#1c364b'], dark: ['#17222c', '#213040', '#e6eff6', '#a4b8c8', '#36495b', '#94c0dc', '#668aa3', '#101c26'] },
};
export const RED = { light: ['#a8283a', '#fde4e6'], dark: ['#ffa3a8', '#55242b'] };

const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
export const themeNow = () => ({ theme: THEMES[read('kleur')] ? read('kleur') : 'lavendel', mode: ['light', 'dark'].includes(read('licht')) ? read('licht') : 'auto' });
export function applyTheme() {
  const { theme, mode } = themeNow();
  const m = mode === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : mode;
  const root = document.documentElement.style;
  THEMES[theme][m].forEach((c, i) => root.setProperty(`--${KEYS[i]}`, c));
  root.setProperty('--red', RED[m][0]);
  root.setProperty('--red-ground', RED[m][1]);
  root.colorScheme = m;
  document.querySelectorAll('meta[name=theme-color]').forEach(x => { x.content = THEMES[theme][m][0]; });
}
export function setTheme(key, value) {
  try { localStorage.setItem(key, value); } catch { /* dan geldt de keuze niet */ }
  applyTheme();
}
