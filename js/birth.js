// Onderwerpen van het geboorteplan. Keuzes zijn voorbeelden; eigen tekst kan altijd.
export const PLAN = [
  { title: 'Rond de bevalling', items: [
    { id: 'plek', q: 'Waar wil je bevallen?', opts: ['In het ziekenhuis', 'In het ziekenhuis, met mijn eigen vroedvrouw', 'In een geboortehuis', 'Thuis, met een vroedvrouw', 'Weet ik nog niet'], hint: 'Schrijf erbij in welk ziekenhuis. Vraag vooraf of je eigen vroedvrouw daar mag begeleiden.' },
    { id: 'wie', q: 'Wie is erbij?', opts: ['Mijn partner', 'Een familielid of vriend(in)', 'Een doula', 'Liever geen studenten of extra mensen'], hint: 'Schrijf de namen erbij.' },
    { id: 'sfeer', q: 'Wat helpt je om te ontspannen?', opts: ['Gedimd licht', 'Eigen muziek', 'Rust, zo min mogelijk praten', 'Aangemoedigd worden', 'Massage', 'Liever niet aangeraakt worden'] },
    { id: 'uitleg', q: 'Hoe wil je betrokken worden?', opts: ['Leg eerst uit wat er gaat gebeuren', 'Vraag altijd mijn toestemming', 'Overleg ook met mijn partner', 'Vertel me alleen wat nodig is'] },
    { id: 'belangrijk', q: 'Wat moeten zorgverleners over je weten?', opts: [], hint: 'Bijvoorbeeld een eerdere ervaring, angst, geloof of taal.' },
  ] },
  { title: 'Weeën en persen', items: [
    { id: 'pijn', q: 'Hoe denk je over pijnstilling?', opts: ['Liever zonder medicijnen', 'Ik wil het pas als ik erom vraag', 'Ik wil graag een epidurale', 'Warm water, bad of douche', 'Ademhaling', 'Ik beslis op het moment zelf'], hint: 'Bespreek vooraf wat er kan op de plek waar je bevalt.' },
    { id: 'houding', q: 'Welke houding heeft je voorkeur?', opts: ['Zelf kunnen bewegen', 'Baarkruk', 'In bad', 'Op handen en knieën', 'Op mijn zij', 'Op bed'] },
    { id: 'geboorte', q: 'Wat wil je bij de geboorte zelf?', opts: ['Meekijken met een spiegel', 'Het hoofdje voelen', 'Zelf de baby aanpakken', 'Mijn partner helpt aanpakken'] },
    { id: 'ingrijpen', q: 'Wat vind je belangrijk als er moet worden ingegrepen?', opts: ['Leg uit waarom het nodig is', 'Bespreek een knip vooraf met mij', 'Mijn partner blijft bij mij'] },
    { id: 'keizersnede', q: 'En als het een keizersnede wordt?', opts: ['Mijn partner is erbij', 'Meekijken als dat kan', 'De baby zo snel mogelijk bij mij', 'Mijn partner blijft bij de baby'] },
  ] },
  { title: 'Na de geboorte', items: [
    { id: 'huid', q: 'Hoe willen jullie het eerste uur doorbrengen?', opts: ['De baby meteen bloot op mijn borst', 'Ook huid-op-huid met mijn partner', 'Wegen en meten mag wachten', 'Eerst rust, daarna bezoek'] },
    { id: 'navelstreng', q: 'Wat willen jullie met de navelstreng en placenta?', opts: ['Afnavelen als de navelstreng is uitgeklopt', 'Mijn partner knipt', 'We willen de placenta zien', 'We willen de placenta niet zien'] },
    { id: 'voeding', q: 'Welke voeding wil je geven?', opts: ['Borstvoeding', 'Flesvoeding', 'Allebei', 'Graag hulp bij het aanleggen'] },
    { id: 'vitk', q: 'Hoe denken jullie over vitamine K na de geboorte?', opts: ['Ja, zoals geadviseerd', 'Eerst uitleg'] },
    { id: 'fotos', q: 'Willen jullie foto’s?', opts: ['Ja, tijdens en na de bevalling', 'Alleen na de geboorte', 'Liever geen foto’s', 'Er komt een geboortefotograaf'] },
    { id: 'overig', q: 'Wat willen jullie nog meer kwijt?', opts: [] },
  ] },
];

export const BAG = [
  { id: 'papieren', title: 'Papieren en overig', items: [
    ['id', 'Identiteitskaart van jullie allebei'], ['boekje', 'Zwangerschapsboekje'], ['bloedgroep', 'Bloedgroepkaart'], ['trouwboekje', 'Trouwboekje of bewijs van erkenning'],
    ['verzekering', 'Gegevens van je hospitalisatieverzekering'], ['plan', 'Geboorteplan'], ['medicatie', 'Medicatie en een lijst van wat je neemt'], ['opladers', 'Telefoons en opladers'], ['geld', 'Bankkaart en kleingeld'],
  ] },
  { id: 'jij', title: 'Voor wie bevalt', items: [
    ['shirt', 'Ruim T-shirt om in te bevallen'], ['kamerjas', 'Kamerjas'], ['pantoffels', 'Pantoffels'], ['sokken', 'Warme sokken'], ['pyjama', 'Pyjama’s of nachthemden'],
    ['ondergoed', 'Ruim ondergoed'], ['bh', 'Borstvoedingsbeha, als je borstvoeding wilt geven'], ['toilet', 'Toiletgerief'], ['handdoeken', 'Handdoeken en washandjes'],
    ['kleding', 'Makkelijke kleren voor de terugweg'], ['lippen', 'Lippenbalsem'], ['bril', 'Bril of lenzen'],
  ] },
  { id: 'baby', title: 'Voor de baby', items: [
    ['autostoel', 'Autostoel (oefen vooraf met vastzetten)'], ['bodys', 'Body’s in een paar kleine maten'], ['pakjes', 'Pakjes in een paar kleine maten'],
    ['mutsje', 'Mutsje'], ['babysokken', 'Sokjes'], ['jasje', 'Jasje voor buiten'], ['deken', 'Dekentje'], ['luiers', 'Luiers, als het ziekenhuis die niet geeft'],
  ] },
  { id: 'partner', title: 'Voor de partner', items: [
    ['pkleding', 'Verse kleren'], ['ptoilet', 'Toiletgerief'], ['eten', 'Eten en drinken voor jullie samen'], ['camera', 'Fototoestel, als je dat wilt gebruiken'],
  ] },
];

export const answer = (state, id) => {
  const a = state.plan[id];
  return a ? [...a.picks, a.text].filter(Boolean) : [];
};
export function planText(state) {
  const parts = PLAN.map(g => {
    const qs = g.items.map(i => [i.q, answer(state, i.id)]).filter(([, a]) => a.length);
    return qs.length ? `${g.title.toUpperCase()}\n\n${qs.map(([q, a]) => `${q}\n${a.map(x => `- ${x}`).join('\n')}`).join('\n\n')}` : null;
  }).filter(Boolean);
  return ['Ons geboorteplan', ...parts, 'Dit zijn onze wensen. We begrijpen dat het anders kan lopen.'].join('\n\n');
}
export function bagCount(state) {
  const all = [...BAG.flatMap(g => g.items.map(([id]) => id)), ...state.bagItems.map(i => i.id)].filter(id => state.bag[id] !== 'niet');
  return { total: all.length, packed: all.filter(id => state.bag[id] === 'in').length };
}
