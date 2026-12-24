/* Vergelijkingen op lengte, bij de maten in data.js (tot en met week 13 zonder beentjes).
   Een vergelijking blijft een ruwe schatting: dieren en snoep zijn niet allemaal even groot.
   Per week: groente of fruit, dier, iets zoets. De foto's heten photos/<week><a, b of c>.jpg. */
export const COMPARE = {
  4: ['een maanzaadje', 'een vlo', 'een suikerkorrel'],
  5: ['een sesamzaadje', 'een klein miertje', 'een discokorreltje'],
  6: ['een linze', 'een lieveheersbeestje', 'een zilverparel van op een taart'],
  7: ['een blauwe bes', 'een vlieg', 'een klein muntsnoepje'],
  8: ['een framboos', 'een honingbij', 'een chocoladeboontje'],
  9: ['een kers', 'een dikke hommel', 'een gombeertje'],
  10: ['een aardbei', 'een huisjesslak', 'een cuberdon'],
  11: ['een abrikoos', 'een koolwitje', 'een praline'],
  12: ['een kleine kiwi', 'een kleine kikker', 'een speculaasje'],
  13: ['een perzik', 'een dwerghamster', 'een klein chocoladereepje'],
  14: ['een kleine aubergine', 'een koolmees', 'een reep chocolade'],
  15: ['een wortel', 'een ijsvogel', 'een zuurstok'],
  16: ['een banaan', 'een hagedis', 'een grote lolly'],
  17: ['een zoete aardappel', 'een spreeuw', 'een Brusselse wafel'],
  18: ['een kleine komkommer', 'een eekhoorn, zonder staart', 'een chocolade kerstman'],
  19: ['een courgette', 'een merel', 'een lange churro'],
  20: ['een maïskolf', 'een egel', 'een hoorntje met twee bollen'],
  21: ['een grote aubergine', 'een cavia', 'een doos pralines'],
  22: ['een krop sla', 'een dwergkonijn', 'een paashaas van koek'],
  23: ['een komkommer', 'een duif', 'een verjaardagstaart'],
  24: ['een ananas', 'een kerkuil', 'een doos donuts'],
  25: ['een bos wortelen met loof', 'een kauw', 'een kerststronk'],
  26: ['een grote courgette', 'een fret, zonder staart', 'een rij macarons'],
  27: ['een bleekselder', 'een bosuil', 'een groot peperkoeken hart'],
  28: ['een pompoen', 'een meerkoet', 'een lange peperkoek'],
  29: ['een bos boerenkool', 'een wild konijn', 'een suikerspin'],
  30: ['een stengel rabarber', 'een houtduif', 'een grote speculaaspop'],
  31: ['een bos snijbiet', 'een kip', 'een reuzenpaasei'],
  32: ['een grote tros bananen', 'een dwergpinguïn', 'een groot kerstbrood'],
  33: ['een witte radijs met loof', 'een ekster', 'een chocoladefontein'],
  34: ['een lange watermeloen', 'een kraai', 'een grote emmer popcorn'],
  35: ['een prei', 'een kat, zonder staart', 'een bakplaat vol koekjes'],
  36: ['een lange witte radijs', 'een slechtvalk', 'een kerstsok vol snoep'],
  37: ['een palmkool', 'een kleine teckel', 'een kleine piñata'],
  38: ['een kleine jackfruit', 'een buizerd', 'een peperkoekhuisje'],
  39: ['een rabarber met blad en al', 'een haas', 'een toren van soesjes'],
  40: ['een grote watermeloen', 'een wilde eend', 'een kauwgomballenautomaat'],
};
export const compareFor = week => {
  const w = Math.min(40, week);
  return COMPARE[w].map((name, i) => ({ name, photo: `photos/${w}${'abc'[i]}.jpg` }));
};
export const nameOf = key => COMPARE[key.slice(0, -1)]['abc'.indexOf(key.at(-1))];
