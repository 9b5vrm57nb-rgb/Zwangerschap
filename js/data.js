/* Gemiddelde maten: [cm, gram]. Nagekeken in december 2026.
   Week 8-13: kruin tot stuit, zonder gewicht (de WHO-curve begint bij week 14).
   Vanaf week 14: kruin tot hiel volgens de Fenton-formule op perinatology.com
   (-0,0219w² + 2,5764w - 17,059) en het mediane geschatte gewicht van de WHO (Kiserud 2017).
   Gewicht in oneven weken 15 t/m 27 is berekend tussen de weken ernaast. Alles is afgerond. */
export const SIZES = {
  8: [1.6], 9: [2.3], 10: [3.1], 11: [4.1], 12: [5.4], 13: [7.4], 14: [15, 90],
  15: [17, 115], 16: [19, 145], 17: [20, 180], 18: [22, 220], 19: [24, 270], 20: [26, 330], 21: [27, 400],
  22: [29, 480], 23: [31, 560], 24: [32, 670], 25: [34, 770], 26: [35, 900], 27: [37, 1050], 28: [38, 1200],
  29: [39, 1350], 30: [41, 1500], 31: [42, 1700], 32: [43, 1900], 33: [44, 2100], 34: [45, 2300], 35: [46, 2550],
  36: [47, 2750], 37: [48, 2950], 38: [49, 3200], 39: [50, 3400], 40: [51, 3600],
};

// Per week: [de baby, jij]
export const WEEKS = {
  0: ['De telling begint op de eerste dag van je laatste menstruatie. Er is nog geen bevruchting geweest.', 'Slik elke dag 400 microgram foliumzuur, ook als je nog niet zeker weet of je zwanger bent.'],
  1: ['In je eierstok rijpt een eitje.', 'Je lichaam bereidt zich voor op de eisprong.'],
  2: ['Rond deze tijd is de eisprong en kan de bevruchting plaatsvinden.', 'Je merkt hier meestal niets van.'],
  3: ['Een klompje cellen is onderweg naar de baarmoeder en nestelt zich in.', 'Sommige mensen verliezen een klein beetje bloed bij de innesteling. Twijfel je, bel dan je huisarts of verloskundige.'],
  4: ['De vruchtzak en de placenta worden aangelegd.', 'Een zwangerschapstest kan nu positief zijn. Tijd om een verloskundige te kiezen.'],
  5: ['Het hartje en het zenuwstelsel worden gevormd.', 'Moe, misselijk of gevoelige borsten? Dat komt nu vaak voor.'],
  6: ['Het hartje klopt. Er zijn kleine knopjes waar armen en benen komen.', 'Kleine beetjes eten, verdeeld over de dag, kan helpen tegen misselijkheid.'],
  7: ['Het hoofd groeit snel en het gezicht begint vorm te krijgen.', 'Je moet misschien vaker plassen dan je gewend bent.'],
  8: ['Vingers en tenen beginnen zich te vormen. Het hoofd is bijna de helft van de hele lengte.', 'Tussen week 8 en 10 is meestal je eerste afspraak bij de verloskundige.'],
  9: ['De baby maakt eerste kleine bewegingen. Je voelt ze nog niet.', 'Schrijf vragen voor de eerste controle alvast op bij je afspraak.'],
  10: ['De belangrijkste organen zijn aangelegd en groeien nu verder.', 'Vanaf nu kan de NIPT, als je daarvoor kiest. Je bepaalt zelf of je dat wilt.'],
  11: ['De vingers en tenen zitten niet meer aan elkaar vast.', 'De misselijkheid kan rond deze tijd op zijn sterkst zijn en daarna afnemen.'],
  12: ['De nagels beginnen te groeien.', 'Veel mensen vertellen rond deze week dat ze zwanger zijn. Er is geen goed of fout moment.'],
  13: ['De baby kan een handje naar het gezicht brengen.', 'Het eerste trimester is bijna voorbij. Vaak komt er weer wat energie terug.'],
  14: ['De nek wordt langer en het hoofd komt rechter te staan. Vanaf nu tellen de beentjes mee in de lengte, dus de baby lijkt ineens veel langer.', 'Je buik kan nu langzaam zichtbaar worden.'],
  15: ['De botten worden steviger.', 'Je baarmoeder groeit. Dat kun je voelen als een trekkend gevoel in je zij.'],
  16: ['De baby beweegt armen en benen steeds soepeler.', 'Sommige mensen voelen nu al een zacht gefladder. Voor een eerste kind is het vaak later.'],
  17: ['Er komt een eerste laagje vet onder de huid.', 'Slapen op je zij wordt vaak prettiger. Een kussen tussen je knieën helpt.'],
  18: ['De oren zitten op hun plek en het gehoor ontwikkelt zich.', 'Je kunt de baby nu gaan voelen, maar het mag ook nog even duren.'],
  19: ['Een wit, vettig laagje beschermt de huid tegen het vruchtwater.', 'In deze week is bij voorkeur de 20-wekenecho.'],
  20: ['De baby heeft ongeveer de helft van de lengte bij de geboorte.', 'Je bent op de helft.'],
  21: ['De baby slikt vruchtwater en oefent zo het drinken.', 'De bewegingen worden duidelijker.'],
  22: ['Wenkbrauwen en wimpers worden zichtbaar.', 'Vanaf nu kun je de 22-wekenprik halen. Die beschermt je baby tegen kinkhoest.'],
  23: ['De baby reageert op geluid en kent straks jullie stemmen.', 'Je partner kan de baby misschien al voelen met een hand op je buik.'],
  24: ['De longen ontwikkelen zich verder, maar zijn nog lang niet klaar.', 'Je leert het ritme van je baby kennen. Beweegt de baby duidelijk minder dan je gewend bent, bel dan direct.'],
  25: ['De baby krijgt meer vet en de huid wordt minder rimpelig.', 'Last van je rug of bekken? Vertel het bij je volgende controle.'],
  26: ['De ogen gaan bijna open.', 'Neem de tijd om te rusten, ook als er nog veel te regelen is.'],
  27: ['De baby kan de ogen openen als hij of zij wakker is.', 'Het laatste trimester komt eraan. Een goed moment om over de bevalling te praten.'],
  28: ['De baby weegt ruim een kilo en heeft tijden van slapen en wakker zijn.', 'Je hebt nu vaker controles. Neem je vragenlijstje mee.'],
  29: ['De spieren en longen groeien door.', 'Brandend maagzuur komt vaak voor. Kleinere maaltijden kunnen helpen.'],
  30: ['De hersenen groeien snel en krijgen meer plooien.', 'Schrijf samen op wat jullie belangrijk vinden bij de bevalling.'],
  31: ['De baby kan het hoofd van links naar rechts draaien.', 'Je buik kan af en toe hard worden. Is dat regelmatig of pijnlijk, bel dan je verloskundige.'],
  32: ['De baby wordt vooral dikker en krijgt minder ruimte.', 'Minder ruimte betekent niet minder bewegen. Je hoort de baby gewoon te blijven voelen.'],
  33: ['De botten worden harder, de schedel blijft soepel voor de geboorte.', 'Check of je verlof is geregeld bij je werk.'],
  34: ['Veel baby’s liggen nu met het hoofd naar beneden.', 'Een goed moment om de vluchtkoffer klaar te zetten.'],
  35: ['De longen zijn bijna klaar.', 'Zet het nummer van je verloskundige in de app, als dat nog niet is gebeurd.'],
  36: ['De baby kan dieper in je bekken zakken.', 'Spreek met je verloskundige af wanneer je belt als de bevalling begint.'],
  37: ['Vanaf nu is de baby voldragen.', 'De bevalling kan beginnen, maar het kan ook nog weken duren.'],
  38: ['De baby groeit nog steeds en bewaart energie voor na de geboorte.', 'Rust als het kan. Vraag hulp met koken of boodschappen.'],
  39: ['Alles is klaar om buiten de baarmoeder te leven.', 'Blijf letten op de bewegingen van de baby. Bel bij twijfel.'],
  40: ['De baby kan elk moment komen.', 'Maar weinig baby’s worden precies op de uitgerekende datum geboren.'],
  41: ['De baby groeit nog een beetje door.', 'Je verloskundige bespreekt met je hoe het verder gaat als de baby nog even wacht.'],
  42: ['De zwangerschap duurt nu langer dan gemiddeld.', 'Overleg met je verloskundige of het ziekenhuis over de volgende stap.'],
};

/* from en to zijn weken zwangerschap; to is de laatste week waarin het nog op tijd is.
   Bronnen: rijksoverheid.nl, pns.nl, rivm.nl. Nagekeken in december 2026. */
export const TASKS = [
  { id: 'foliumzuur', title: 'Foliumzuur en vitamine D slikken', from: 0, to: 10, text: 'Elke dag 400 microgram foliumzuur tot in week 10, en 10 microgram vitamine D de hele zwangerschap.' },
  { id: 'verloskundige', title: 'Verloskundige kiezen en bellen', from: 4, to: 8, text: 'De eerste afspraak is meestal tussen week 8 en 10.' },
  { id: 'kraamzorg', title: 'Kraamzorg aanvragen', from: 6, to: 15, text: 'Doe dit vóór week 16. In sommige regio’s is het druk, dus eerder is beter.', url: 'https://www.rijksoverheid.nl/vraag-en-antwoord/zwangerschap-en-geboorte/checklist-kind-krijgen' },
  { id: 'nipt', title: 'Samen beslissen over NIPT en echo’s', from: 8, to: 14, text: 'De NIPT kan vanaf week 10. Voor de 13-wekenecho (12+3 tot en met 14+3) lag er in september 2026 een advies om te stoppen: vraag of die nog wordt aangeboden. Meedoen hoeft niet.', url: 'https://www.pns.nl' },
  { id: 'zorgverzekering', title: 'Zorgverzekering bekijken', from: 8, to: 30, text: 'Kijk wat jullie betalen voor kraamzorg, een poliklinische bevalling zonder medische reden en een zwangerschapscursus.' },
  { id: 'erkenning', title: 'Erkenning regelen als jullie niet getrouwd zijn', from: 10, to: 36, text: 'Dat kan al tijdens de zwangerschap bij de gemeente. Zonder erkenning kan de partner juridisch geen ouder zijn. Kijk welke regels voor jullie gelden.', url: 'https://www.rijksoverheid.nl/themas/familie-zorg-en-gezondheid/zwangerschap-en-geboorte' },
  { id: 'opvang', title: 'Kinderopvang zoeken', from: 12, to: 28, text: 'Er zijn vaak wachtlijsten. Schrijf je op tijd in als jullie opvang willen.' },
  { id: 'cursus', title: 'Zwangerschapscursus kiezen', from: 14, to: 28, text: 'Voor jezelf of samen met je partner.' },
  { id: 'echo20', title: '20-wekenecho afspreken', from: 14, to: 19, text: 'Bij voorkeur tussen 19+0 en 19+6. Ook deze echo is je eigen keuze.', url: 'https://www.pns.nl' },
  { id: 'prik22', title: '22-wekenprik halen', from: 22, to: 40, text: 'Beschermt je baby tegen kinkhoest. Kan vanaf week 22. Ben je tussen 15 oktober en 1 maart 22 weken of langer zwanger, dan kun je ook de griepprik krijgen.', url: 'https://www.rivm.nl/griep-griepprik/griepprik/zwangerschap' },
  { id: 'verlof', title: 'Zwangerschapsverlof aanvragen', from: 20, to: 32, text: 'Vertel het je werkgever uiterlijk 7 weken voor de uitgerekende datum. Je verlof begint 6 tot 4 weken voor die datum. Het UWV betaalt de uitkering.', url: 'https://www.rijksoverheid.nl/themas/werk/zwangerschapsverlof-en-bevallingsverlof' },
  { id: 'verlofpartner', title: 'Verlof van je partner bespreken', from: 20, to: 36, text: 'Bij loondienst: één werkweek geboorteverlof, op te nemen binnen 4 weken na de geboorte. Daarna tot 5 weken aanvullend verlof tegen 70%, binnen 6 maanden.', url: 'https://www.rijksoverheid.nl/onderwerpen/geboorteverlof-en-partnerverlof' },
  { id: 'babyspullen', title: 'Babyspullen verzamelen', from: 20, to: 34, text: 'Bedje, kleertjes, luiers en een autostoel. Vraag je kraamzorg welke spullen zij nodig hebben.' },
  { id: 'wensen', title: 'Wensen voor de bevalling opschrijven', from: 28, to: 35, text: 'Waar wil je bevallen, wie is erbij en hoe denk je over pijnstilling? Bespreek het bij een controle.' },
  { id: 'koffer', title: 'Vluchtkoffer inpakken', from: 32, to: 36, text: 'Kleding voor jullie en de baby, identiteitsbewijs, zorgpas, opladers en de autostoel. Ook als je thuis wilt bevallen.' },
  { id: 'belafspraak', title: 'Afspreken wanneer je belt', from: 34, to: 36, text: 'Vraag je verloskundige wanneer je moet bellen als het begint. Schrijf het antwoord op bij Instellingen, dan staat het bij de weeëntimer.' },
  { id: 'aangifte', title: 'Geboorte aangeven bij de gemeente', from: 37, text: 'Binnen 3 dagen na de dag van de geboorte, in de gemeente waar de baby is geboren. Kan bij veel gemeenten ook online.' },
  { id: 'zorgbaby', title: 'Baby aanmelden bij een zorgverzekering', from: 37, text: 'Binnen 4 maanden na de geboorte. Ook een baby moet een eigen inschrijving hebben, de basisverzekering is gratis tot 18 jaar.' },
];

export const CALL_NOW = [
  'Je bent nog geen 37 weken zwanger en hebt weeën, vochtverlies of bloedverlies.',
  'Je verliest helderrood bloed.',
  'Je vruchtwater is groen of bruin.',
  'De baby beweegt duidelijk minder dan je gewend bent.',
  'Je hebt koorts.',
  'Je vliezen zijn gebroken en je weet niet of de baby is ingedaald.',
  'Je vertrouwt het niet. Dat is reden genoeg.',
];
