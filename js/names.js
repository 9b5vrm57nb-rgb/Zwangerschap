// Namen om uit te kiezen. Dit is een eigen selectie, geen ranglijst.
const M = `Emma Julia Mila Sophie Olivia Yara Saar Nora Tess Noor Milou Sara Liv Evi Zoë Lotte Anna Fenna Lauren Eva
Lynn Nina Elin Maud Isa Roos Fien Lena Vera Sofie Hailey Nova Loïs Maria Lieke Bo  Julie Elise Olivia Ella Livia
Hannah Jasmijn Fleur Sanne Iris Amy Lisa Rosa Lina Maya Suze Feline Jara Ivy Naomi Esmée Puck Floor Pleun Veerle Linde
Merel Marit Jet Juna Alya Amina Aisha Fatima Samira Yasmin Inaya Leyla Ayla Elif Zeynep Lola Luna Lily Sofia Aurora Norah
Benthe Britt Carlijn Charlotte Amélie Elisabeth Johanna Margot Josephine Philine Willemijn Hanna Ilse Marijn Tirza Mirthe
Janna Wende Annelie     Fay Romy Bente Kiki Tara Vita Zara
Marie Louise Lore Camille Elena Axelle Juliette Renée Margaux Nore Oona Laure Helena Hélène Lotte Ellis Febe Amber Astrid Lara Jade Mira Paulien Roxanne Stella Ines Aline`;
const J = `Noah Liam Luca Lucas Mees Finn James Milan Levi Sem Daan Noud Luuk Adam Sam Hugo Benjamin Bram Mason Thomas
Gijs  Siem Thijs Teun Jesse Guus Max Lars Ties Jens Julian Tobias Jack Otis Floris Willem Jan Pieter Hendrik Jurre
Morris Olivier David Mats Stijn Ruben Tijn Mohammed Ali Yusuf Ibrahim Omar Bilal Ilyas Amir Hamza Zayn Emir Kerem Cas Dex
Joep Koen Mick Niek Oscar Pepijn Quinten Rens Sven  Vince Wout Xavi Abel Aron Berend Casper Dirk Elias Felix 
 Ivo  Joris Kasper Lasse Maarten Nathan Oliver Philip Rutger Samuel   Valentijn    Jorn
Louis Arthur Victor Leon Simon Jonas Tibbe
Lowie Kobe Seppe Wannes Warre Arne Stan Robbe Senne Ferre Viktor Gust Miel Maxim Mathis Mathias Emiel Jef Cyriel Achiel Basiel Jasper Lander Matteo Alexander Emile Briek Jules Rik Wolf`;
const U = `Robin Charlie Jip Sam Noa Senna Bo Alex Kai Sky River Jamie Lou Puck Quinn Riley Luca Marijn Jools Jona Micha
Dani Rowan Remy Pip Yoni Sasha Eden Nour`;

const words = t => t.trim().split(/\s+/);
const both = new Set(words(U));
// g: m = meisje, j = jongen, b = allebei
export const NAMES = [
  ...[...both].map(name => ({ name, g: 'b' })),
  ...[...new Set(words(M))].filter(n => !both.has(n)).map(name => ({ name, g: 'm' })),
  ...[...new Set(words(J))].filter(n => !both.has(n)).map(name => ({ name, g: 'j' })),
];

// Vaste, door elkaar geschudde volgorde. Op beide telefoons gelijk, zodat jullie snel over dezelfde namen beslissen.
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); h ^= h >>> 15; return Math.imul(h, 2246822519) >>> 0; };
const ORDER = [...NAMES].sort((a, b) => hash(a.name) - hash(b.name));

export function tidyName(text) {
  const t = text.normalize('NFC').trim().replace(/\s+/g, ' ');
  if (!/^\p{L}[\p{L}\p{M}'’ .-]{0,39}$/u.test(t)) return null;
  return t[0].toLocaleUpperCase('nl') + t.slice(1);
}
export const findName = (state, name) => [...NAMES, ...state.ownNames].find(n => n.name.toLowerCase() === name.toLowerCase());

// Namen waar deze persoon nog over moet beslissen; zelf toegevoegde namen eerst.
export function deck(state, me, filter) {
  return [...state.ownNames, ...ORDER].filter(n => !state.votes[me][n.name] && (filter === 'alles' || n.g === 'b' || n.g === filter));
}
export const liked = (state, who) => Object.keys(state.votes[who]).filter(n => state.votes[who][n] === 'ja').sort((a, b) => a.localeCompare(b, 'nl'));
export const matches = state => liked(state, 'a').filter(n => state.votes.b[n] === 'ja');
