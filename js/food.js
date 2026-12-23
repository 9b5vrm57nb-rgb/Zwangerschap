/* Wat kan ik eten? Samengevat uit UZA, UZ Leuven, UZ Gent, FAVV, CM, Kind en Gezin, Gezond Leven en
   Gezondheid en Wetenschap (december 2026). Spreken bronnen elkaar tegen, dan staat hier het strengste advies. */
export const VERDICTS = { ja: 'Kan', op: 'Let op', nee: 'Liever niet' };

const LISTERIA = 'Er kan listeria in zitten. Die bacterie is gevaarlijk voor je baby.';
const RAW = 'Rauw of niet doorbakken vlees kan toxoplasmose of listeria overdragen.';
const CURED = 'Dit vlees is niet verhit. Ben je niet immuun voor toxoplasmose, eet het dan alleen goed verhit, bijvoorbeeld op pizza. Vraag je arts of je immuun bent.';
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
  ['Gerookte makreel of warm gerookte vis', 'op', 'Eet het liever goed verhit. Hoe dichter bij de houdbaarheidsdatum, hoe groter de kans op listeria.', 'makreel sprot'],
  ['Groenten, rauw', 'op', `${WASH} Kies op restaurant liever gekookte groenten.`, 'sla salade rauwkost tomaat wortel'],
  ['Groenten, gekookt', 'ja', 'Prima keuze.', 'wok stoofpot'],
  ['Haring, rauw of ingelegd', 'nee', LISTERIA, 'maatje maatjesharing rolmops vis'],
  ['Harde kaas', 'ja', 'Kies kaas van gepasteuriseerde melk en snij de korst eraf.', 'gouda emmental gruyère parmezaan jonge kaas belegen'],
  ['Honing', 'ja', 'Voor jou kan het. Geef het nooit aan een baby jonger dan 1 jaar.', ''],
  ['Ijs uit de winkel', 'ja', 'Industrieel verpakt ijs is in orde, als het niet ontdooid is geweest.', 'roomijs crème glace magnum'],
  ['Softijs', 'nee', 'Je weet niet of de machine goed proper is.', 'ijs soft ijsje'],
  ['Kebab, durum of pita', 'op', 'Alleen als het vlees heet en volledig gaar is. Vraag het zonder rauwe groenten en zonder verse looksaus als je twijfelt.', 'dürüm pitta shoarma gyros frituur'],
  ['Kip, goed doorbakken', 'ja', 'Er mag niets roze meer aan zijn.', 'gevogelte kalkoen'],
  ['Kiemgroenten', 'nee', 'In rauwe scheuten groeien makkelijk bacteriën. Goed verhit kan wel.', 'taugé sojascheuten alfalfa scheuten'],
  ['Koffie', 'op', CAFFEINE, 'cafeïne espresso cappuccino latte decafé'],
  ['Kookham en kippenwit', 'op', 'Vers gesneden of pas geopend, en snel opeten. Laat voorverpakte broodjes en salades ermee staan.', 'hesp charcuterie beleg ham'],
  ['Kruidenthee', 'op', 'Drink het met mate en wissel af. Van veel kruiden is niet bekend of ze veilig zijn.', 'thee munt kamille gember salie venkel'],
  ['Kruidensupplementen', 'nee', 'Neem niets zonder het aan je arts of apotheker te vragen.', 'supplement pillen vitamines ashwagandha'],
  ['Lever en leverworst', 'nee', LIVER, 'leverpastei foie gras'],
  ['Mayonaise uit een pot', 'ja', 'Die is met gepasteuriseerd ei gemaakt. Bewaar hem na openen in de koelkast.', 'saus cocktailsaus tartaar'],
  ['Mayonaise, zelfgemaakt', 'nee', EGG, 'verse saus bearnaise hollandaise'],
  ['Melk, gepasteuriseerd of UHT', 'ja', 'Melk uit de winkel is bijna altijd verhit.', 'yoghurt karnemelk'],
  ['Melk, rauw', 'nee', `${LISTERIA} Koken maakt ze veilig.`, 'hoevemelk boerderij rauwmelks'],
  ['Mosselen en andere schelpdieren', 'nee', 'Meerdere Belgische ziekenhuizen raden schelpdieren af, omdat er bacteriën in kunnen zitten.', 'mossel vongole sint-jakobsvrucht'],
  ['Mozzarella', 'nee', SOFT, 'burrata caprese verse kaas'],
  ['Noten en pindakaas', 'ja', 'Een gezonde keuze, behalve als je er zelf allergisch voor bent.', 'pinda amandel nootjes'],
  ['Oesters', 'nee', 'Rauwe schelpdieren kunnen bacteriën en virussen bevatten.', 'schelpdieren'],
  ['Parmaham en andere gedroogde ham', 'op', CURED, 'rauwe ham hesp serrano ardeense gandaham'],
  ['Paté', 'nee', `${LISTERIA} ${LIVER}`, 'rillettes ardeense paté foie gras'],
  ['Pizza', 'ja', 'Heet uit de oven. Kies geen beleg dat er pas na het bakken op gaat, zoals rauwe ham of burrata.', ''],
  ['Rauwmelkse kaas', 'nee', `${LISTERIA} Op de verpakking staat "au lait cru".`, 'au lait cru boerenkaas hoevekaas'],
  ['Ricotta en verse roerkaas', 'nee', SOFT, 'philadelphia smeerkaas platte kaas mascarpone boursin'],
  ['Salami en andere droge worst', 'op', CURED, 'chorizo fuet boulogne droge worst'],
  ['Salade uit een bakje', 'nee', 'In voorverpakte maaltijdsalades en belegde broodjes kan listeria groeien. Maak ze liever zelf.', 'voorverpakt sla broodje maaltijdsalade'],
  ['Slaatjes van de slager', 'op', 'Zoals kipcurry of vleessalade. Koop ze vers, bewaar ze koud en eet ze dezelfde dag.', 'kip curry beleg vleessla krabsalade'],
  ['Soja en tofu', 'ja', 'Gewone sojaproducten kunnen, maar wissel af. Neem geen sojasupplementen.', 'sojamelk tempeh vegetarisch'],
  ['Sushi met rauwe vis', 'nee', 'Rauwe vis kan bacteriën of parasieten bevatten.', 'sashimi poke bowl maki zalm'],
  ['Sushi met groenten of gebakken vis', 'op', 'Kan als alles vers is en niet naast rauwe vis is klaargemaakt.', 'maki california tempura'],
  ['Thee, zwart of groen', 'op', CAFFEINE, 'cafeïne ijsthee'],
  ['Tiramisu', 'nee', 'Er zitten vaak rauwe eieren in, ook als je hem koopt, en soms alcohol.', 'dessert mascarpone bavarois'],
  ['Tonijn, zwaardvis, haai en marlijn', 'nee', MERCURY, 'vis blik tuna'],
  ['Paling', 'nee', MERCURY, 'vis paling in t groen'],
  ['Vis, goed gebakken of gekookt', 'ja', 'Eet 1 tot 2 keer per week vis, met af en toe vette vis zoals zalm, forel of sardines.', 'zalm kabeljauw forel sardine haring fishsticks'],
  ['Wild', 'op', `${HOT} Laat wild met resten van loodkogels liever staan.`, 'everzwijn hert fazant'],
  ['Zeewier', 'nee', 'Kan arseen en andere zware metalen bevatten. Hijiki is helemaal af te raden.', 'wakame hijiki nori'],
  ['Zoethout en drop', 'nee', 'Bevat glycyrrizine. Laat het liever staan, ook zoethoutthee.', 'dropjes thee'],
  ['Zoetstoffen', 'op', 'Aspartaam kan met mate. Water blijft de beste keuze.', 'light zero aspartaam stevia'],
].map(([name, verdict, why, words]) => ({ name, verdict, why, words }));

const plain = t => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
// Elk getypt woord moet voorkomen; treffers in de naam eerst.
export function searchFood(query, verdict) {
  const q = plain(query).split(/\s+/).filter(Boolean);
  return FOODS.filter(f => !verdict || f.verdict === verdict)
    .map(f => ({ f, name: plain(f.name), all: plain(`${f.name} ${f.words}`) }))
    .filter(x => q.every(w => x.all.includes(w)))
    .sort((a, b) => (q.every(w => b.name.includes(w)) - q.every(w => a.name.includes(w))) || a.name.localeCompare(b.name, 'nl'))
    .map(x => x.f);
}
export const FOOD_SOURCES = [
  ['UZA', 'https://www.uza.be/behandeling/voedingsadvies-gezond-zwanger'],
  ['FAVV over listeria', 'https://favv-afsca.be/nl/themas/voeding/voeding-kopen-en-consumeren/listeria-monocytogenes'],
  ['UZ Leuven over toxoplasmose', 'https://www.uzleuven.be/nl/toxoplasmose'],
  ['CM', 'https://www.cm.be/jonge-gezinnen/nl/ontdek/zwanger-aan-de-feesttafel-wat-kan-je-wel-en-niet-eten'],
];
