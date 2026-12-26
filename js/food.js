/* Wat kan ik eten? Samengevat uit het FAVV, UZA, UZ Leuven, UZ Gent, Gezond Leven, Gezondheid en Wetenschap en CM.
   FAVV, UZA, UZ Leuven, UZ Gent en Gezond Leven opnieuw nagelezen op 24 december 2026.
   Spreken bronnen elkaar tegen, dan staat hier het strengste advies. */
export const FOOD_CHECKED = '2026-12-24';
export const VERDICTS = { ja: 'Kan', op: 'Let op', nee: 'Liever niet' };

const LISTERIA = 'Er kan listeria in zitten. Die bacterie is gevaarlijk voor je baby.';
const RAW = 'Rauw of niet doorbakken vlees kan toxoplasmose of listeria overdragen.';
const CURED = 'Dit vlees is niet verhit. UZA en UZ Leuven raden het af, zeker als je niet immuun bent voor toxoplasmose. Goed verhit kan het wel, bijvoorbeeld meegebakken op pizza.';
const PACKED = 'Het FAVV raadt dit af: tussen het verpakken en het eten kan listeria groeien, ook in de koelkast.';
const SOFT = 'Het FAVV raadt zachte en verse kaas af, ook van gepasteuriseerde melk, omdat er listeria in kan groeien. Sommige ziekenhuizen vinden de gepasteuriseerde soort wel goed: vraag het je arts. Door en door verhit in een warme schotel kan ze wel.';
const HOT = 'Goed doorbakken of gekookt, tot in de kern.';
const WASH = 'Was het grondig onder stromend water of schil het. Zo spoel je aarde weg waar toxoplasmose in kan zitten.';
const EGG = 'Er zitten vaak rauwe eieren in, met kans op salmonella. Met gepasteuriseerd ei kan het wel.';
const MERCURY = 'Grote roofvissen en paling bevatten vaak veel kwik en andere vervuiling.';
const CAFFEINE = 'Hou het op 2 kopjes of glazen met cafeïne per dag, alles samen geteld: koffie, zwarte en groene thee, cola.';
const LIVER = 'Lever bevat veel vitamine A. Te veel daarvan kan schadelijk zijn voor je baby.';

// [naam, oordeel, uitleg, zoekwoorden]
export const FOODS = [
  ['Alcohol', 'nee', 'Er is geen veilige hoeveelheid bekend. Drink het niet, ook geen klein glas.', 'wijn bier cava champagne cocktail porto'],
  ['Alcoholvrij bier of wijn', 'op', 'Kijk op het etiket of er 0,0% op staat. Sommige soorten bevatten toch wat alcohol.', '0.0 mocktail'],
  ['Américain préparé', 'nee', RAW, 'filet americain préparé martino broodje tartaar steak tartare'],
  ['Barbecue', 'op', `${HOT} Gebruik apart gerei voor rauw en gebakken vlees.`, 'bbq grill'],
  ['Biefstuk, rosé of saignant', 'nee', RAW, 'steak bleu saignant à point rosbief rood vlees'],
  ['Biefstuk, goed doorbakken', 'ja', HOT, 'steak bien cuit vlees rund'],
  ['Blauwe kaas', 'nee', LISTERIA, 'roquefort gorgonzola schimmelkaas stilton'],
  ['Brie en camembert', 'nee', SOFT, 'zachte kaas schimmelkaas'],
  ['Carpaccio', 'nee', RAW, 'rauw rund'],
  ['Cola', 'op', CAFFEINE, 'frisdrank pepsi'],
  ['Chocolade', 'ja', 'Met mate. Donkere chocolade bevat wat cafeïne.', 'pralines choco'],
  ['Chocomousse', 'op', EGG, 'chocolademousse dessert'],
  ['Eieren, hard gekookt of goed gebakken', 'ja', 'Het wit en de dooier zijn gestold.', 'ei omelet spiegelei'],
  ['Eieren, zacht of rauw', 'nee', 'Kans op salmonella. Kook of bak tot ook de dooier gestold is.', 'ei zachtgekookt gepocheerd spiegelei lopend'],
  ['Energiedrank', 'nee', 'Bevat veel cafeïne en andere oppeppende stoffen.', 'red bull monster'],
  ['Feta', 'nee', SOFT, 'griekse kaas salade'],
  ['Fruit', 'ja', WASH, 'appel aardbei druiven bessen'],
  ['Garnalen, gekookt', 'op', 'Alleen vers en goed verhit, bijvoorbeeld in een warme schotel. Laat koude, gepelde garnalen liever staan.', 'grijze garnaal scampi schaaldieren garnaalkroket'],
  ['Geitenkaas, zacht', 'nee', SOFT, 'chèvre'],
  ['Gehakt, goed doorbakken', 'ja', 'Er mag niets roze meer aan zijn.', 'balletjes hamburger spaghetti bolognaise'],
  ['Gerookte zalm en andere koud gerookte vis', 'nee', `${LISTERIA} Goed verhit, bijvoorbeeld in een quiche, kan wel.`, 'gerookte forel heilbot vis zalm'],
  ['Gerookte makreel en andere warm gerookte vis', 'nee', 'Het FAVV raadt koud en warm gerookte vis af, omdat er listeria in kan zitten. Goed verhit kan wel.', 'makreel sprot gerookte vis'],
  ['Groenten, rauw', 'op', `${WASH} Koop ze heel en snij ze zelf. Kies op restaurant liever gekookte groenten.`, 'sla salade rauwkost tomaat wortel kruiden'],
  ['Groenten, gekookt', 'ja', 'Prima keuze.', 'wok stoofpot'],
  ['Haring, rauw of ingelegd', 'nee', LISTERIA, 'maatje maatjesharing rolmops vis'],
  ['Harde en halfharde kaas', 'ja', 'Kies kaas van gepasteuriseerde melk en snij de korst eraf.', 'gouda emmental gruyère parmezaan jonge kaas belegen'],
  ['Honing', 'ja', 'Voor jou kan het. Geef het nooit aan een baby jonger dan 1 jaar.', ''],
  ['Ijs uit de winkel', 'ja', 'Industrieel verpakt ijs is in orde, als het niet ontdooid is geweest.', 'roomijs crème glace magnum'],
  ['Softijs', 'nee', 'Je weet niet of de machine goed proper is.', 'ijs soft ijsje'],
  ['Kebab, durum of pita', 'op', 'Alleen als het vlees heet en volledig gaar is. Vraag het zonder rauwe groenten en zonder verse looksaus als je twijfelt.', 'dürüm pitta shoarma gyros frituur'],
  ['Kip, goed doorbakken', 'ja', 'Er mag niets roze meer aan zijn.', 'gevogelte kalkoen'],
  ['Kiemgroenten', 'nee', 'In kiemen en scheuten groeien makkelijk bacteriën, en wassen helpt niet genoeg. Laat ze staan.', 'taugé sojascheuten alfalfa scheuten'],
  ['Koffie', 'op', CAFFEINE, 'cafeïne espresso cappuccino latte decafé'],
  ['Kookham en kippenwit als beleg', 'nee', `${PACKED} Dat geldt voor voorverpakt en gesneden vlees. Goed verhit kan het wel, bijvoorbeeld in een ovenschotel of een warme croque.`, 'hesp charcuterie beleg ham kalkoen kipfilet'],
  ['Kruidenthee', 'op', 'Drink het met mate en wissel af. Van veel kruiden is niet bekend of ze veilig zijn.', 'thee munt kamille gember salie venkel'],
  ['Kruidensupplementen', 'nee', 'Neem niets zonder het aan je arts of apotheker te vragen.', 'supplement pillen vitamines ashwagandha'],
  ['Lever en leverworst', 'nee', LIVER, 'leverpastei foie gras'],
  ['Mayonaise uit een pot', 'ja', 'Die is met gepasteuriseerd ei gemaakt. Bewaar hem na openen in de koelkast.', 'saus cocktailsaus tartaar'],
  ['Mayonaise, zelfgemaakt', 'nee', EGG, 'verse saus bearnaise hollandaise'],
  ['Melk, gepasteuriseerd of UHT', 'ja', 'Melk uit de winkel is bijna altijd verhit.', 'yoghurt karnemelk'],
  ['Melk, rauw', 'nee', `${LISTERIA} Koken maakt ze veilig.`, 'hoevemelk boerderij rauwmelks'],
  ['Mosselen en andere schelpdieren', 'nee', 'Nooit rauw of half gaar. Volgens het UZA kan het als ze goed doorgekookt zijn, maar andere bronnen raden ze helemaal af. Vraag het je arts als je er graag eet.', 'mossel vongole sint-jakobsvrucht'],
  ['Mozzarella', 'nee', SOFT, 'burrata caprese verse kaas'],
  ['Noten en pindakaas', 'ja', 'Een gezonde keuze, behalve als je er zelf allergisch voor bent.', 'pinda amandel nootjes'],
  ['Oesters', 'nee', 'Rauwe schelpdieren kunnen bacteriën en virussen bevatten.', 'schelpdieren'],
  ['Parmaham en andere gedroogde ham', 'nee', CURED, 'rauwe ham hesp serrano ardeense gandaham charcuterie beleg'],
  ['Paté', 'nee', `${LISTERIA} ${LIVER}`, 'rillettes ardeense paté foie gras charcuterie'],
  ['Pizza', 'ja', 'Heet uit de oven. Kies geen beleg dat er pas na het bakken op gaat, zoals rauwe ham of burrata.', ''],
  ['Rauwmelkse kaas', 'nee', `${LISTERIA} Op de verpakking staat "au lait cru".`, 'au lait cru boerenkaas hoevekaas'],
  ['Ricotta, platte kaas en verse roerkaas', 'nee', SOFT, 'philadelphia mascarpone boursin kruidenkaas verse kaas'],
  ['Salami en andere droge worst', 'nee', CURED, 'chorizo fuet boulogne charcuterie beleg'],
  ['Belegde broodjes en maaltijdsalades uit een pakje', 'nee', `${PACKED} Maak ze liever zelf met verse, goed gewassen ingrediënten.`, 'voorverpakt sla broodje maaltijdsalade salade'],
  ['Kipcurry, vleessla en andere slaatjes met mayonaise', 'nee', `${PACKED} Maak ze liever zelf, bijvoorbeeld met tonijn uit blik, en eet ze meteen op.`, 'kip curry beleg krabsalade vissla slager smos'],
  ['Soja en tofu', 'ja', 'Gewone sojaproducten kunnen, maar wissel af. Neem geen sojasupplementen.', 'sojamelk tempeh vegetarisch'],
  ['Sushi met rauwe vis', 'nee', 'Rauwe vis kan bacteriën of parasieten bevatten.', 'sashimi poke bowl maki zalm'],
  ['Sushi met groenten of gebakken vis', 'op', 'Kan als alles vers is en niet naast rauwe vis is klaargemaakt.', 'maki california tempura'],
  ['Thee, zwart of groen', 'op', CAFFEINE, 'cafeïne ijsthee'],
  ['Tiramisu', 'nee', 'Er zitten vaak rauwe eieren in, ook als je hem koopt, en soms alcohol.', 'dessert mascarpone bavarois'],
  ['Zwaardvis, haai en marlijn', 'nee', MERCURY, 'vis roofvis snoek'],
  ['Paling', 'nee', MERCURY, 'vis paling in t groen'],
  ['Vis, goed gebakken of gekookt', 'ja', 'Eet 1 tot 2 keer per week vis, met af en toe vette vis zoals zalm, forel of sardines.', 'zalm kabeljauw forel sardine haring fishsticks'],
  ['Wild', 'op', `${HOT} Laat wild met resten van loodkogels liever staan.`, 'everzwijn hert fazant'],
  ['Zeewier', 'nee', 'Kan arseen en andere zware metalen bevatten. Hijiki is helemaal af te raden.', 'wakame hijiki nori'],
  ['Zoethout en drop', 'nee', 'Bevat glycyrrizine. Laat het liever staan, ook zoethoutthee.', 'dropjes thee'],
  ['Zoetstoffen', 'ja', 'Light- en zerodranken en zoetjes zijn volgens het UZA veilig. Water blijft de beste keuze.', 'light zero aspartaam stevia'],
  ['Tonijn uit blik', 'op', 'Kan af en toe, in een zelfgemaakt slaatje. Wissel af met andere vis, want tonijn bevat kwik.', 'vis tuna tonijnsla'],
  ['Tonijn, vers', 'op', 'Hoogstens 1 keer per week, omdat er kwik in zit, en altijd helemaal doorbakken. Laat rauwe tonijn staan.', 'vis tuna tataki steak'],
  ['Smeltkaas', 'ja', 'Smeltkaas is verhit. UZ Leuven noemt ze samen met harde kaas als de betere keuze.', 'smeerkaas driehoekjes sneetjes la vache qui rit'],
  ['Plantaardige zachte kaas', 'nee', `${PACKED} Plantaardige harde kaas is een betere keuze.`, 'vegan kaas veganistische roomkaas feta mozzarella'],
  ['Voorgesneden sla en groentemix uit een zakje', 'nee', `${PACKED} Ook als er gewassen op staat. Koop een hele krop en was die zelf.`, 'spinazie rucola kruiden salade voorverpakt'],
  ['Voorgesneden meloen en fruitsla', 'nee', `${PACKED} Koop een hele meloen, was de schil en eet hem meteen na het snijden.`, 'fruitsalade watermeloen voorverpakt fruit'],
  ['Champignons, rauw', 'nee', 'Er kan listeria op zitten, vooral op enoki. Bak of kook ze tot ze gaar zijn.', 'paddenstoelen enoki carpaccio'],
  ['Champignons, gebakken of gekookt', 'ja', 'Verhit tot ze door en door gaar zijn.', 'paddenstoelen enoki'],
  ['Diepvriesgroenten, verhit', 'ja', 'Kook, bak of stoom ze tot ze helemaal heet zijn.', 'spinazie erwten wokgroenten diepvries'],
  ['Diepvriesgroenten, enkel ontdooid', 'nee', 'Eet ze niet koud, bijvoorbeeld in een salade. Het FAVV raadt aan ze altijd te verhitten.', 'erwten maïs diepvries'],
  ['Falafel, warm', 'ja', 'Als hij tot in de kern heet is.', 'vegetarisch kikkererwten'],
  ['Falafel, koud', 'nee', PACKED, 'vegetarisch kikkererwten broodje'],
  ['Vegetarische burger, goed gebakken', 'ja', 'Verhit ook vleesvervangers tot in de kern.', 'vegan vleesvervanger worst balletjes'],
  ['Vegetarisch broodbeleg', 'nee', `${PACKED} Rauwe of koude vleesvervangers laat je ook beter staan.`, 'vegan vleesvervanger charcuterie beleg'],
  ['Hotdog en andere worstjes', 'op', 'Alleen als ze stomend heet zijn. Eet ze niet koud uit de verpakking.', 'knakworst frankfurter braadworst'],
  ['Kant-en-klare maaltijd', 'op', 'Verhit ze tot ze stomend heet is. Kies er een met een verre houdbaarheidsdatum.', 'magnetron microgolf maaltijd traiteur lasagne'],
  ['Restjes', 'op', 'UZ Leuven raadt af wat langer dan 12 uur na het klaarmaken of openen in de koelkast staat. Vries het meteen in en verhit het later goed.', 'overschot koelkast geopend'],
  ['Water', 'ja', 'Drink minstens 1,5 liter vocht per dag, vooral water.', 'drinken kraantjeswater bruiswater'],
  ['Frisdrank en fruitsap', 'op', 'Hou het beperkt, want er zit veel suiker in. Cola bevat ook cafeïne.', 'limonade fruitsap ice tea suiker'],
].map(([name, verdict, why, words]) => ({ name, verdict, why, words }));

const plain = t => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
/* Op maat. Immuun zijn voor toxoplasmose verandert geen enkel oordeel: listeria blijft een risico.
   Bij zwangerschapsdiabetes volgens UZ Gent (december 2026): toegevoegde suikers vermijden, koolhydraten spreiden. */
const TOXO = new Set(['Américain préparé', 'Biefstuk, rosé of saignant', 'Carpaccio', 'Parmaham en andere gedroogde ham', 'Salami en andere droge worst', 'Groenten, rauw', 'Fruit', 'Barbecue', 'Wild', 'Kebab, durum of pita']);
const SUGAR = 'Vermijd dit bij zwangerschapsdiabetes: de toegevoegde suiker komt snel in je bloed.';
const DIABETES = {
  'Frisdrank en fruitsap': ['nee', 'Vermijd dit bij zwangerschapsdiabetes, ook puur fruitsap. Water is de beste keuze.'],
  Cola: ['nee', 'Vermijd gewone cola bij zwangerschapsdiabetes. Zero kan, maar telt mee voor de cafeïne.'],
  Chocolade: ['nee', SUGAR], Honing: ['nee', SUGAR], 'Ijs uit de winkel': ['nee', SUGAR], Chocomousse: ['nee', SUGAR],
  Fruit: ['op', 'Bij zwangerschapsdiabetes: één portie per keer, bijvoorbeeld als tussendoortje. Fruit bevat vruchtensuiker.'],
  'Melk, gepasteuriseerd of UHT': ['op', 'Bij zwangerschapsdiabetes telt melk mee, want ze bevat melksuiker. Kies natuur, zonder toegevoegde suiker.'],
};
export function forProfile(f, { toxo = '', diabetes = false } = {}) {
  const sweet = diabetes && DIABETES[f.name], notes = [];
  if (sweet) notes.push(sweet[1]);
  if (toxo === 'nee' && TOXO.has(f.name)) notes.push('Extra belangrijk voor jou, want je bent niet immuun voor toxoplasmose.');
  return { ...f, verdict: sweet ? sweet[0] : f.verdict, notes };
}

// Elk getypt woord moet voorkomen. Eerst wat in de naam met dat woord begint, dan in de zoekwoorden, dan midden in een woord.
export function searchFood(query, verdict, profile) {
  const q = plain(query).split(/\s+/).filter(Boolean);
  const starts = (text, w) => text.split(/[^a-z0-9]+/).some(x => x.startsWith(w));
  const hits = FOODS.map(f => forProfile(f, profile)).filter(f => !verdict || f.verdict === verdict)
    .map(f => ({ f, name: plain(f.name), all: plain(`${f.name} ${f.words}`) }))
    .filter(x => q.every(w => x.all.includes(w)))
    .map(x => ({ ...x, rank: q.every(w => starts(x.name, w)) ? 3 : q.every(w => x.name.includes(w) && w.length > 3) ? 2 : q.every(w => starts(x.all, w)) ? 1 : 0 }));
  // Korte woorden zoals ham en ei zitten in van alles; toon dan alleen de echte treffers.
  const real = q.some(w => w.length < 4) && hits.some(x => x.rank) ? hits.filter(x => x.rank) : hits;
  return real.sort((a, b) => b.rank - a.rank || a.name.localeCompare(b.name, 'nl')).map(x => x.f);
}
export const FOOD_SOURCES = [
  ['FAVV', 'https://favv-afsca.be/nl/themas/voeding/voeding-kopen-en-consumeren/listeria-monocytogenes'],
  ['UZA over voeding', 'https://www.uza.be/nl/zorgaanbod/zwangerschap'],
  ['UZA over listeriose', 'https://www.uza.be/nl/zorgaanbod/listeriose'],
  ['UZ Leuven over listeriose', 'https://www.uzleuven.be/nl/listeriose'],
  ['UZ Leuven over toxoplasmose', 'https://www.uzleuven.be/nl/toxoplasmose'],
  ['Gezond Leven', 'https://www.gezondleven.be/themas/voeding/voedingsadvies-op-maat/levensfase/voedingsadvies-bij-kinderwens-en-zwangerschap'],
];
