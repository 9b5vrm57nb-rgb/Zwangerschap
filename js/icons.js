// Eenvoudige lijntekeningen, 24 bij 24.
const PATHS = {
  week: 'M12 21s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 8a4.3 4.3 0 0 1 7.5 2.8C19.5 16.4 12 21 12 21Z',
  afspraken: 'M4 6.5h16V20H4zM4 10.5h16M8 4v4M16 4v4',
  regelen: 'M4 7l1.5 1.5L8.5 5.5M4 16l1.5 1.5 3-3M12 7h8M12 16h8',
  dagboek: 'M6 4h12v16H6zM9.5 4v16M12.5 8.5h2.5',
  meer: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z',
  bellen: 'M6 4h3l1.5 4.5L8.5 10a11 11 0 0 0 5.5 5.5l1.5-2L20 15v3a2 2 0 0 1-2 2A14 14 0 0 1 4 6a2 2 0 0 1 2-2Z',
  eten: 'M8 4v16M5 4v4a3 3 0 0 0 6 0V4M17 20V4c-2 1-3.5 3.5-3.5 7H17',
  gezond: 'M3 12h4l2.5-6 4 12L16 12h5',
  ween: 'M12 7a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM12 10.500v3.500l2.500 1.500M9.500 3.500h5',
  namen: 'M4 12V5h7l9 9-7 7zM8 8.800v.2',
  plan: 'M6 4h8l4 4v12H6zM9 12h6M9 16h6M14 4v4h4',
  koffer: 'M4 9h16v11H4zM9 9V5h6v4M4 14h16',
  kaartjes: 'M4 6h16v12H4zM4 7l8 6 8-6',
  groei: 'M4 20V4M4 20h16M7.500 16l4-5 3 2.500L20 7',
  weetjes: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM12 11v5M12 8v.2',
  baby: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM9 11v.2M15 11v.2M9 14.500c1.800 1.700 4.200 1.700 6 0M12 4c-1 1.500 0 3 1.500 2.500',
  datum: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM9 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
  kleuren: 'M12 4s6 6.200 6 10.200a6 6 0 0 1-12 0C6 10.200 12 4 12 4Z',
  koppelen: 'M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1',
  kopie: 'M12 4v11M8 11.500l4 4 4-4M5 20h14',
  fotos: 'M4 6h16v13H4zM4 16l5-5 4 4 2-2 5 4M15.500 9.500v.2',
  bel: 'M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15ZM10 20.500h4M12 5V3.500',
  vragen: 'M4 5h16v11h-8l-4 4v-4H4zM10 9.200a2 2 0 1 1 2.500 1.900l-.5.900M12 13.800v.1',
  nood: 'M4 6h16v13H4zM12 9.500v6M9 12.500h6',
  medicatie: 'M8.500 19a4.500 4.500 0 0 1-3.200-7.700l6-6a4.500 4.500 0 0 1 6.400 6.400l-6 6A4.500 4.500 0 0 1 8.500 19ZM8.500 8.500l6 6',
  bewegen: 'M12 20c4 0 6-3 6-6.500S16 6 12 6s-6 4-6 7.500S8 20 12 20ZM2.500 10v6M21.500 10v6M12 11v4M10 13h4',
  vertrek: 'M4 16v-4l2-5h9l4 5h1v4h-2M8 16h7M4 16h1M6.500 18.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM16.500 18.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM5 12h13',
  terug: 'M14.500 6l-6 6 6 6',
};
export function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const el = document.createElementNS(ns, 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', class: 'icon', 'aria-hidden': 'true' })) el.setAttribute(k, v);
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', PATHS[name]);
  el.append(path);
  return el;
}
