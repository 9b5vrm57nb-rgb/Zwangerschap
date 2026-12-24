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
  3: ['Een klompje cellen is onderweg naar de baarmoeder en nestelt zich in.', 'Sommige mensen verliezen een klein beetje bloed bij de innesteling. Twijfel je, bel dan je huisarts, gynaecoloog of vroedvrouw.'],
  4: ['De vruchtzak en de placenta worden aangelegd.', 'Een zwangerschapstest kan nu positief zijn. Maak een afspraak bij je gynaecoloog, vroedvrouw of huisarts.'],
  5: ['Het hartje en het zenuwstelsel worden gevormd.', 'Moe, misselijk of gevoelige borsten? Dat komt nu vaak voor.'],
  6: ['Het hartje klopt. Er zijn kleine knopjes waar armen en benen komen.', 'Kleine beetjes eten, verdeeld over de dag, kan helpen tegen misselijkheid.'],
  7: ['Het hoofd groeit snel en het gezicht begint vorm te krijgen.', 'Je moet misschien vaker plassen dan je gewend bent.'],
  8: ['Vingers en tenen beginnen zich te vormen. Het hoofd is bijna de helft van de hele lengte.', 'Rond deze week is vaak je eerste raadpleging.'],
  9: ['De baby maakt eerste kleine bewegingen. Je voelt ze nog niet.', 'Schrijf vragen voor de eerste controle alvast op bij je afspraak.'],
  10: ['De belangrijkste organen zijn aangelegd en groeien nu verder.', 'Denk samen na of jullie de NIPT willen. Die wordt terugbetaald vanaf week 12.'],
  11: ['De vingers en tenen zitten niet meer aan elkaar vast.', 'De misselijkheid kan rond deze tijd op zijn sterkst zijn en daarna afnemen.'],
  12: ['De nagels beginnen te groeien.', 'Rond deze week is de eerste echo die wordt terugbetaald. Vanaf nu kan ook de NIPT, als jullie daarvoor kiezen.'],
  13: ['De baby kan een handje naar het gezicht brengen.', 'Het eerste trimester is bijna voorbij. Vaak komt er weer wat energie terug.'],
  14: ['De nek wordt langer en het hoofd komt rechter te staan. Vanaf nu tellen de beentjes mee in de lengte, dus de baby lijkt ineens veel langer.', 'Je buik kan nu langzaam zichtbaar worden.'],
  15: ['De botten worden steviger.', 'Je baarmoeder groeit. Dat kun je voelen als een trekkend gevoel in je zij.'],
  16: ['De baby beweegt armen en benen steeds soepeler.', 'Sommige mensen voelen nu al een zacht gefladder. Voor een eerste kind is het vaak later.'],
  17: ['Er komt een eerste laagje vet onder de huid.', 'Slapen op je zij wordt vaak prettiger. Een kussen tussen je knieën helpt.'],
  18: ['De oren zitten op hun plek en het gehoor ontwikkelt zich.', 'Je kunt de baby nu gaan voelen, maar het mag ook nog even duren.'],
  19: ['Een wit, vettig laagje beschermt de huid tegen het vruchtwater.', 'De tweede grote echo is rond week 20. Schrijf vooraf op wat jullie willen vragen.'],
  20: ['De baby heeft ongeveer de helft van de lengte bij de geboorte.', 'Je bent op de helft.'],
  21: ['De baby slikt vruchtwater en oefent zo het drinken.', 'De bewegingen worden duidelijker.'],
  22: ['Wenkbrauwen en wimpers worden zichtbaar.', 'Binnenkort kun je je laten vaccineren tegen kinkhoest. Dat gebeurt het best tussen week 24 en 32.'],
  23: ['De baby reageert op geluid en kent straks jullie stemmen.', 'Je partner kan de baby misschien al voelen met een hand op je buik.'],
  24: ['De longen ontwikkelen zich verder, maar zijn nog lang niet klaar.', 'Je leert het ritme van je baby kennen. Beweegt de baby duidelijk minder dan je gewend bent, bel dan direct.'],
  25: ['De baby krijgt meer vet en de huid wordt minder rimpelig.', 'Tussen week 24 en 28 word je getest op zwangerschapsdiabetes. Vertel het ook als je last hebt van je rug of bekken.'],
  26: ['De ogen gaan bijna open.', 'Neem de tijd om te rusten, ook als er nog veel te regelen is.'],
  27: ['De baby kan de ogen openen als hij of zij wakker is.', 'Het laatste trimester komt eraan. Een goed moment om over de bevalling te praten.'],
  28: ['De baby weegt ruim een kilo en heeft tijden van slapen en wakker zijn.', 'Beval je tussen oktober en eind maart? Vraag je arts of vroedvrouw naar de bescherming tegen RSV.'],
  29: ['De spieren en longen groeien door.', 'Brandend maagzuur komt vaak voor. Kleinere maaltijden kunnen helpen.'],
  30: ['De hersenen groeien snel en krijgen meer plooien.', 'Rond deze tijd is de derde echo. Schrijf ook samen op wat jullie belangrijk vinden bij de bevalling.'],
  31: ['De baby kan het hoofd van links naar rechts draaien.', 'Je buik kan af en toe hard worden. Is dat regelmatig of pijnlijk, bel dan het verloskwartier.'],
  32: ['De baby wordt vooral dikker en krijgt minder ruimte.', 'Minder ruimte betekent niet minder bewegen. Je hoort de baby gewoon te blijven voelen. Is het kinkhoestvaccin nog niet gezet, vraag er dan nu naar.'],
  33: ['De botten worden harder, de schedel blijft soepel voor de geboorte.', 'Je werkgever moet uiterlijk 7 weken voor de uitgerekende datum je attest hebben. Is dat in orde?'],
  34: ['Veel baby’s liggen nu met het hoofd naar beneden.', 'Een goed moment om de ziekenhuiskoffer klaar te zetten.'],
  35: ['De longen zijn bijna klaar.', 'Zet het nummer van het verloskwartier in de app, als dat nog niet is gebeurd.'],
  36: ['De baby kan dieper in je bekken zakken.', 'Spreek met je gynaecoloog of vroedvrouw af wanneer je naar het ziekenhuis vertrekt.'],
  37: ['Vanaf nu is de baby voldragen.', 'De bevalling kan beginnen, maar het kan ook nog weken duren.'],
  38: ['De baby groeit nog steeds en bewaart energie voor na de geboorte.', 'Rust als het kan. Vraag hulp met koken of boodschappen.'],
  39: ['Alles is klaar om buiten de baarmoeder te leven.', 'Blijf letten op de bewegingen van de baby. Bel bij twijfel.'],
  40: ['De baby kan elk moment komen.', 'Maar weinig baby’s worden precies op de uitgerekende datum geboren.'],
  41: ['De baby groeit nog een beetje door.', 'Je gynaecoloog of vroedvrouw bespreekt met je hoe het verder gaat als de baby nog even wacht.'],
  42: ['De zwangerschap duurt nu langer dan gemiddeld.', 'Overleg met je gynaecoloog of het ziekenhuis over de volgende stap.'],
};

/* from en to zijn weken zwangerschap; to is de laatste week waarin het nog op tijd is.
   Regels voor België, met Vlaanderen als uitgangspunt. Nagekeken in december 2026. */
export const TASKS = [
  { id: 'foliumzuur', title: 'Foliumzuur slikken', from: 0, to: 12, text: 'Elke dag 400 microgram tot het einde van de derde maand. Vraag je arts of je meer nodig hebt en of vitamine D voor jou nuttig is.', url: 'https://www.cm.be/jonge-gezinnen/nl/ontdek/5-vragen-over-foliumzuur' },
  { id: 'raadpleging', title: 'Eerste raadpleging afspreken', from: 4, to: 8, text: 'Bij je gynaecoloog, vroedvrouw of huisarts. De eerste afspraak is vaak rond week 8. Kies ook in welk ziekenhuis je wilt bevallen.', url: 'https://www.uzgent.be/patient/zoek-een-arts-of-dienst/vrouwenkliniek/verloskunde/zwangerschap/welke-onderzoeken-komen-aan-bod-tijdens-zwangerschapsconsultaties' },
  { id: 'opvang', title: 'Kinderopvang zoeken', from: 6, to: 24, text: 'Kind en Gezin raadt aan er vroeg mee te beginnen. Er zijn vaak wachtlijsten.', url: 'https://www.kindengezin.be/sites/default/files/2021-05/Checklist%20zwangerschap%20en%20geboorte.pdf' },
  { id: 'hospitalisatie', title: 'Hospitalisatieverzekering nakijken', from: 4, to: 20, text: 'Kijk wat er wordt betaald, zeker voor een eenpersoonskamer. Sluit je pas nu aan, dan geldt vaak een wachttijd. Vraag ook hoelang jullie verzekerd moeten zijn om de baby zonder wachttijd mee te verzekeren.', url: 'https://www.kindengezin.be/nl/thema/zwangerschap-en-geboorte/voorbereiden-op-de-geboorte/financiele-aspect-van-zwangerschap-en' },
  { id: 'nipt', title: 'Samen beslissen over de NIPT', from: 9, to: 16, text: 'Een bloedtest die onder meer kijkt naar het downsyndroom. Het ziekenfonds betaalt hem terug vanaf week 12; zelf betaal je minder dan 10 euro, zonder de raadpleging. Meedoen hoeft niet.', url: 'https://www.uza.be/nl/zorgaanbod/niet-invasieve-prenatale-test-nipt' },
  { id: 'echos', title: 'Drie echo’s plannen', from: 10, to: 32, text: 'Bij een gewone zwangerschap worden er drie terugbetaald: rond week 12, rond week 20 en rond week 30 tot 32.', url: 'https://www.uzleuven.be/en/gynaecology-and-obstetrics/obstetrics/pregnancy/pregnancy-check-ups/ultrasounds-during-pregnancy' },
  { id: 'kraamzorg', title: 'Kraamzorg en vroedvrouw aan huis regelen', from: 12, to: 28, text: 'Na enkele dagen ga je naar huis. Een vroedvrouw volgt jou en de baby op, kraamzorg helpt thuis. Vraag je ziekenfonds wat het terugbetaalt.', url: 'https://www.kindengezin.be/sites/default/files/2021-05/Checklist%20zwangerschap%20en%20geboorte.pdf' },
  { id: 'cursus', title: 'Voorbereiding op de bevalling kiezen', from: 14, to: 28, text: 'Bijvoorbeeld een infoavond van het ziekenhuis of lessen bij een vroedvrouw of kinesist, alleen of samen.' },
  { id: 'erkenning', title: 'Kind erkennen als jullie niet getrouwd zijn', from: 12, to: 36, text: 'Ga samen naar de gemeente met een attest van de uitgerekende datum. In veel gemeenten kan het pas vanaf de zesde maand. Het kan ook bij de aangifte of later.', url: 'https://www.vlaanderen.be/en/recognition-of-a-child' },
  { id: 'babyspullen', title: 'Babyspullen en geboortelijst', from: 18, to: 34, text: 'Bedje, kleertjes, luiers en een autostoel. Denk ook aan geboortekaartjes en doopsuiker, als jullie dat willen.', page: 'kaartjes', pageText: 'Kaartjes en doopsuiker openen' },
  { id: 'moederschapsrust', title: 'Moederschapsrust aanvragen', from: 20, to: 32, text: 'Werknemers hebben recht op 15 weken: tot 6 weken voor de bevalling, waarvan de laatste week verplicht is, en minstens 9 weken erna. Geef je werkgever uiterlijk 7 weken voor de uitgerekende datum een medisch attest en verwittig je ziekenfonds. Voor zelfstandigen gelden andere regels.', url: 'https://werk.belgie.be/nl/themas/feestdagen-en-verloven/moederschapsverlof' },
  { id: 'geboorteverlof', title: 'Geboorteverlof van je partner bespreken', from: 20, to: 36, text: 'Werknemers krijgen 20 dagen, op te nemen binnen 4 maanden na de bevalling. De werkgever betaalt de eerste 3 dagen, daarna betaalt het ziekenfonds 82% van het begrensde brutoloon. Kijk ook naar ouderschapsverlof.', url: 'https://www.belgium.be/nl/werk/verlof_en_loopbaanonderbrekingen/vaderschapsverlof_en_geboorteverlof_voor_meeouders' },
  { id: 'startbedrag', title: 'Startbedrag van het Groeipakket aanvragen', from: 23, to: 40, text: 'In Vlaanderen kan dat vanaf ongeveer 4 maanden voor de uitgerekende datum. Uitbetalen kan vanaf 2 maanden ervoor. In Brussel en Wallonië heet het anders en vraag je het aan bij je kinderbijslagfonds.', url: 'https://www.vlaanderen.be/en/vlaams-groeipakket/allowances/startbedrag-for-birth-or-adoption' },
  { id: 'suikertest', title: 'Test op zwangerschapsdiabetes', from: 24, to: 28, text: 'Je arts of vroedvrouw plant die meestal in tussen week 24 en 28.', url: 'https://www.kindengezin.be/sites/default/files/2021-05/Checklist%20zwangerschap%20en%20geboorte.pdf' },
  { id: 'kinkhoest', title: 'Vaccin tegen kinkhoest', from: 24, to: 32, text: 'Beschermt je baby, wordt bij elke zwangerschap aangeraden en is gratis. Later dan week 32 kan ook nog.', url: 'https://www.departementzorg.be/nl/alles-over-vaccineren/vaccinaties-rond-je-zwangerschap' },
  { id: 'griep', title: 'Griepvaccin in het griepseizoen', from: 0, to: 40, quiet: true, text: 'Aangeraden voor wie in de winter zwanger is, het liefst tussen half oktober en half november. Vraag het aan je huisarts, vroedvrouw of apotheker.', url: 'https://www.departementzorg.be/nl/alles-over-vaccineren/vaccinaties-rond-je-zwangerschap' },
  { id: 'rsv', title: 'Bescherming tegen RSV bespreken', from: 28, to: 36, text: 'Voor wie bevalt tussen begin oktober en eind maart. Jij krijgt een vaccin tussen week 28 en 36, minstens 2 weken na dat tegen kinkhoest, of de baby krijgt na de geboorte een inspuiting met antistoffen.', url: 'https://www.departementzorg.be/nl/infectieziekte/respiratoir-syncytieel-virus-rsv' },
  { id: 'wensen', title: 'Geboorteplan maken', from: 28, to: 35, text: 'Wie is erbij en hoe denk je over pijnstilling? Bespreek het bij een raadpleging.', page: 'plan', pageText: 'Geboorteplan openen' },
  { id: 'koffer', title: 'Ziekenhuiskoffer inpakken', from: 32, to: 36, text: 'Zorg dat hij rond week 34 klaarstaat. Kijk op de site van je ziekenhuis wat je zelf moet meebrengen.', page: 'koffer', pageText: 'Ziekenhuiskoffer openen' },
  { id: 'vertrekafspraak', title: 'Afspreken wanneer je vertrekt', from: 34, to: 36, text: 'Vraag je gynaecoloog of vroedvrouw wanneer je moet bellen of vertrekken. Schrijf het antwoord op bij Meer, onder Datum en telefoonnummer, dan staat het bij de weeëntimer.' },
  { id: 'aangifte', title: 'Geboorte aangeven bij de gemeente', from: 37, text: 'Binnen 15 dagen na de geboorte, in de gemeente waar de baby is geboren.', url: 'https://www.vlaanderen.be/en/declaration-of-birth' },
  { id: 'ziekenfonds', title: 'Baby inschrijven bij het ziekenfonds', from: 37, text: 'Zo snel mogelijk, met het uittreksel uit de geboorteakte. Verwittig ook je hospitalisatieverzekering, meestal binnen 30 dagen.', url: 'https://www.kindengezin.be/nl/thema/zwangerschap-en-geboorte/voorbereiden-op-de-geboorte/financiele-aspect-van-zwangerschap-en' },
];

export const CALL_NOW = [
  'Je bent nog geen 37 weken zwanger en hebt weeën, vochtverlies of bloedverlies.',
  'Je verliest helderrood bloed.',
  'Je vruchtwater is groen of bruin.',
  'De baby beweegt duidelijk minder dan je gewend bent.',
  'Je hebt koorts.',
  'Je vliezen zijn gebroken, ook als je nog geen weeën hebt.',
  'Je vertrouwt het niet. Dat is reden genoeg.',
];
