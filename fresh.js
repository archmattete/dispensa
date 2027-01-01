'use strict';

/* Quanto dura di solito un prodotto fresco senza scadenza stampata, in base al nome e a dove sta.
   È una stima: si propone e la persona decide. Le durate sono il valore prudente tra le fonti:
   - carne, pollo, affettati, macinato e pesce in frigo: decalogo del Ministero della Salute per il frigorifero (3 giorni, 48 ore, 3 giorni, 24 ore, 24 ore);
   - avanzi, uova, salsicce, freezer: FoodSafety.gov, Cold Food Storage Chart; University of Minnesota Extension;
   - frutta, verdura, pane, formaggi: FoodKeeper (USDA), University of Nebraska e Ohio State Extension, Produce storage del South Dakota.
   Dove le fonti dicono solo «finché è maturo» (banane, pere, pesche, pomodori fuori dal frigo) il numero è una scelta prudente.
   In freezer il limite riguarda la qualità, non la sicurezza. */
const Fresh = (() => {
  const R = typeof module !== 'undefined' ? require('./recipes.js') : Recipes;

  // [parole intere senza accenti, giorni in frigo, giorni fuori dal frigo, giorni in freezer, dove sta di solito]. 0 = non c'è una stima per quel posto
  const F = 'fridge', O = 'room';
  const RAW = [   // crudi: se nel nome c'è «cotto», «lesso», «avanzato» valgono come avanzi
    ['macinato|macinata|trita|carne (?:macinata|tritata)|hamburger|burger|polpett[ae]|tartare|carpaccio', 1, 0, 90, F],
    ['salsicci[ae]|salsicce|luganega', 1, 0, 30, F],
    ['fegat[oi]|fegatini|trippa|rognon[ei]|cuore', 1, 0, 90, F],
    ['pollo|tacchino|gallina|faraona|anatra|coniglio', 2, 0, 270, F],
    ['carne|manzo|vitello|vitellone|maiale|agnello|bovino|suino|bistecc(?:a|he)|lonza|arista|scaloppin[ae]|costin[ae]|braciol[ae]|arrosto|spezzatino', 3, 0, 120, F],
    ['salmone|trota|sgombro|sardin[ae]|sarde|(?:alici|acciughe|tonno) fresc(?:he|o)', 1, 0, 60, F],
    ['pesce|merluzzo|platessa|orat[ae]|branzin[oi]|spigola|nasello|sogliol[ae]|spada|rombo|gamber(?:i|etti|oni)|scampi|calamar[io]|seppi[ae]|totan[io]|polp[oi]', 1, 0, 90, F],
    ['cozze|vongole|ostriche|frutti di mare|sushi|sashimi', 1, 0, 0, F],
    ['zucchin[aei]', 4, 2, 240, F], ['melanzan[ae]', 5, 0, 240, F], ['peperon[ei]', 5, 0, 180, F], ['cetriol[io]', 5, 0, 0, F],
    ['carot[ae]', 14, 0, 240, F], ['barbabietol[ae]|rap[ae]|ravanell[oi]', 10, 0, 240, F], ['sedano', 7, 0, 240, F], ['finocchi|finocchio', 5, 0, 240, F],
    ['spinaci|spinacini|bietol[ae]|bieta|coste|cavolo nero|cicoria|cime di rapa', 4, 0, 240, F], ['broccol[io]|broccoletti|cavolfior[ei]|cavoletti(?: di bruxelles)?', 4, 0, 240, F],
    ['cavol[io]|verza|cavolo cappuccio', 7, 0, 240, F], ['lattuga|radicchio|iceberg|scarol[ae]|indivia|belga', 5, 0, 0, F], ['insalata|songino|valeriana|rucola|misticanza', 3, 0, 0, F],
    ['funghi|champignon|porcini', 3, 0, 240, F], ['asparagi', 3, 0, 150, F], ['carciof[io]', 7, 0, 240, F], ['fagiolini|taccole', 3, 0, 240, F], ['pisell[io] freschi|fave fresche|pannocchi[ae]', 2, 0, 240, F],
    ['cipollott[oi]', 5, 0, 240, F], ['porr[io]', 7, 0, 240, F], ['verdur[ae]|ortaggi', 3, 0, 240, F],
    ['patat[ae]', 0, 30, 0, O], ['patat[ae] (?:dolc[ei]|american[ae])|batata', 0, 14, 0, O], ['cipoll[ae]|scalogn[io]', 30, 21, 240, O], ['aglio', 7, 30, 30, O], ['zucca|zucche', 30, 21, 240, O],
    ['zenzero', 14, 0, 0, F], ['basilico|prezzemolo|menta|coriandolo|erba cipollina|erbe aromatiche', 4, 0, 30, F],
    ['pomodor[oi]|pomodorini|datterini|ciliegini', 3, 4, 60, O], ['avocado', 3, 3, 0, F],
  ];
  const FRUIT = [
    ['mel[ae]', 21, 10, 0, F], ['per[ae]|pesc(?:a|he)|nettarin[ae]|albicocc(?:a|he)|prugn[ae]|susin[ae]', 4, 3, 60, F], ['banan[ae]', 3, 4, 30, O],
    ['aranc(?:ia|e)|limon[ei]|mandarin[io]|clementin[ae]|pompelm[io]|lime|agrumi', 14, 7, 0, F], ['fragol[ae]|lampon[ei]|more|frutti di bosco', 2, 0, 120, F], ['mirtill[io]', 6, 0, 240, F],
    ['cilieg(?:ia|ie|e)', 3, 0, 0, F], ['uva', 7, 1, 30, F], ['kiwi', 4, 3, 0, F], ['ananas', 5, 2, 240, F], ['mango|papaya', 5, 3, 0, F], ['melon[ei]|anguri[ae]|cocomer[oi]', 5, 3, 30, F],
    ['frutta|fichi|cachi|melagran[ae]', 3, 2, 0, F], ['macedonia', 2, 0, 0, F],
  ];
  const READY = [
    ['prosciutto|mortadella|bresaola|speck|salame|coppa|affettat[oi]|porchetta', 3, 0, 30, F], ['pancetta|guanciale|bacon', 7, 0, 30, F],
    ['uov[oa]', 21, 0, 0, F], ['uov[oa] sod[oe]', 7, 0, 0, F],
    ['ricotta|mozzarell[ae]|mozzarelline|fior di latte|burrata|stracciatella|stracchino|crescenza|robiola|caprino|primo sale', 5, 0, 0, F],
    ['formaggi?o?|fontina|asiago|gorgonzola|taleggio|caciotta|provola|provolone|scamorza|brie', 7, 0, 90, F], ['parmigiano|grana|pecorino', 21, 0, 90, F],
    ['pane|panini|pagnotta|filone|ciabatta|baguette|focaccia', 7, 3, 90, O], ['cornett[io]|brioche|croissant', 0, 2, 60, O],
    ['tort[ae]|crostat[ae]|ciambellone', 4, 3, 60, O], ['pasticcini|bigne|tiramisu|(?:tort[ae]|dolc[ei]) (?:alla|con|di) (?:crema|panna)', 3, 0, 0, F],
    ['pizz[ae]|pizzette|piadin[ae] farcit[ae]', 3, 0, 30, F], ['pasta fresca|(?:tortellini|ravioli|gnocchi|tagliatelle|lasagne) fresch[ei]', 2, 0, 60, F], ['tofu', 5, 0, 150, F],
  ];
  const COOKED = ['avanz[oi]|insalata (?:di|russa)|minestr[ae]|minestron[ei]|zupp[ae]|vellutat[ae]|lasagn[ae]|parmigiana|frittat[ae]|quiche|tort[ae] salat[ae]|risotto|polpettone|spezzatino cotto|(?:ragu|sugo|brodo|besciamella|pesto|hummus) (?:fatt[oa] in casa|casaling[oa]|fresc[oa])', 3, 0, 60, F];
  const DRY = ['pasta|spaghetti|penne|fusilli|riso|farro|orzo|quinoa|couscous|legumi|fagioli|ceci|lenticchie', 0, 0, 0, F];   // senza stima, ma cotti diventano avanzi

  // A pari parola vale la riga più in alto
  const WORDS = R.compile([[COOKED, COOKED[0]], ...[RAW, FRUIT, READY, [DRY]].flatMap(t => t.map(r => [r, r[0]])), [null, R.NOT_FOOD]]);
  const CAN_COOK = new Set([...RAW, DRY]), PLANT = new Set([...RAW.slice(RAW.findIndex(r => r[0].startsWith('zucchin'))), ...FRUIT]);
  // Conserve, secchi e surgelati hanno la loro data: qui non si stima
  const PACKED = /\b(?:surgelat\w+|congelat\w+|in scatola|scatolett\w+|barattol\w+|lattin\w+|sott ?(?:olio|aceto|sale|vuoto)|secc(?:o|a|hi|he)|essiccat\w+|disidratat\w+|sciroppat\w+|candit\w+|in polvere|pelati|affumicat\w+|grattugiat\w+|precott\w+|in salamoia|a lunga conservazione|passa)\b/;
  const IS_COOKED = /\b(?:cott[oaie]|avanzat\w+|less[oaie]|al forno|al vapore|fritt[oaie]|grigliat[oaie]|bollit[oaie]|ripien[oaie]|trifolat\w+|saltat[oaie]|in padella|impanat[oaie])\b| arrosto\b/;
  const IS_CUT = /\b(?:tagliat[oaie]|a fette|a pezzi|a meta|mezz[oa]|sbucciat[oaie])\b/;

  const WHERE = { fridge: 'in frigo', room: 'fuori dal frigo', freezer: 'in freezer' };
  // «Cantina», «fruttiera»: fuori dal frigo. Posto vuoto o sconosciuto: null, e vale quello abituale del prodotto
  function whereOf(place) {
    const p = R.plain(place || '');
    return /\b(?:freezer|congelatore|surgelatore)\b/.test(p) ? 'freezer' : /\bfrigo/.test(p) ? 'fridge'
      : /\b(?:dispensa|ripostiglio|cantina|credenza|fruttiera|cest[oa]|cestino|tavolo|cucina|pensile|mobile|scaffale|portapane|balcone|garage)\b/.test(p) ? 'room' : null;
  }

  /* { days, where } = stima; days 0 = per quel posto non c'è, e `other` dice dove invece c'è.
     null = prodotto non fresco o non riconosciuto */
  function of(name, place) {
    const s = R.plain(name);
    if (R.isPet(name) || PACKED.test(s)) return null;
    let row = R.first(name, WORDS, R.LINK);
    if (!row) return null;
    const cut = PLANT.has(row) && IS_CUT.test(s);
    if (CAN_COOK.has(row) && IS_COOKED.test(s)) row = COOKED;
    if (row === DRY) return null;
    const days = { fridge: cut ? Math.min(row[1] || 2, 3) : row[1], room: cut ? 0 : row[2], freezer: row[3] };
    const usual = days[row[4]] ? row[4] : 'fridge', where = whereOf(place) || usual;
    return { days: days[where], where, other: days[where] ? null : { days: days[usual], where: usual } };
  }
  const span = n => n < 60 ? `${n} ${n === 1 ? 'giorno' : 'giorni'}` : `${Math.round(n / 30)} mesi`;
  const PLACE = { fridge: 'Frigo', room: 'Dispensa', freezer: 'Freezer' };
  return { of, whereOf, span, WHERE, PLACE };
})();
if (typeof module !== 'undefined') module.exports = Fresh;
