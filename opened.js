'use strict';

/* Quanto dura un cibo confezionato dopo l'apertura, tenuto in frigo e richiuso. In base al nome; è una stima: se la confezione dice altro vale quella.
   Di solito è il valore più basso tra le fonti:
   - latte fresco 48 ore, a lunga conservazione 3 giorni: Parmalat; Altroconsumo indica 2-3 giorni per fresco e microfiltrato;
   - panna, formaggio spalmabile, formaggi duri, würstel, pancetta, maionese: Ohio State University Extension, HYG-5403;
   - brodo e frutta sciroppata: North Dakota State University, Food Storage Guide;
   - scatolame, sughi pronti, olive, sottaceti, ketchup, senape: FoodKeeper (USDA, FMI); passata 3-5 giorni anche per Mutti;
   - affettati: decalogo del Ministero della Salute per il frigorifero (come in fresh.js).
   Scelte più prudenti delle fonti, o senza una fonte precisa: yogurt, formaggi freschi e a pasta molle, bevande vegetali, succhi, confetture, pesto, besciamella, salmone affumicato. */
const Opened = (() => {
  const R = typeof module !== 'undefined' ? require('./recipes.js') : Recipes;

  const MILK = ['latte', 2], CAN = ['legumi|fagioli|ceci|lenticchie|borlotti|cannellini|piselli', 3];
  const ROWS = [
    MILK, CAN,
    ['(?:latte|bevanda|drink) (?:vegetale|(?:di|d|alla|all|a base di) ?(?:soia|riso|avena|mandorl[ae]|nocciol[ae]))', 5], ['latte di cocco', 3], ['latte (?:condensato|evaporato)', 4],
    ['panna|crema di latte', 3], ['yogurt|yoghurt|skyr|kefir', 5],
    ['ricotta|mozzarell[ae]|mozzarelline|fior di latte|burrata|stracciatella|stracchino|crescenza|robiola|caprino|primo sale|certosa|mascarpone|fiocchi di latte', 3],
    ['formaggio (?:fresco )?spalmabile|philadelphia', 5], ['formaggi?o?|fontina|asiago|gorgonzola|taleggio|caciotta|provola|provolone|scamorza|brie|feta|emmental(?:er)?|edamer', 7], ['parmigiano|grana|pecorino', 21],
    ['prosciutto|mortadella|bresaola|speck|salame|coppa|affettat[oi]|porchetta', 3], ['pancetta|guanciale|bacon', 7], ['wurstel', 4], ['salmone affumicato', 2],
    ['passata|polpa di pomodoro|(?:pomodori )?pelati|(?:sugo|salsa) (?:di|al) pomodoro|sugo|ragu|pesto|besciamella', 3],
    ['tonno|sgombro|mais', 3], ['brodo', 1], ['zuppa|vellutata|minestrone', 3],
    ['(?:frutta|pesche|ananas|albicocche|pere|ciliegie) sciroppat[ae]|ananas in scatola', 2],
    ['olive', 14], ['sottaceti|cetriolini|giardiniera', 7], ['maionese', 60], ['ketchup', 180], ['senape', 365],
    ['marmellata|confettura|composta', 30], ['succo|nettare', 5],
  ];
  // Hanno nel nome una delle parole qui sopra, ma sono altro
  const OTHER = 'panna (?:cotta|acida|spray)|olive ascolane|tonno fresco|succo di limone|composta di fiori';
  const WORDS = R.compile([...ROWS.map(r => [r, r[0]]), [null, `${OTHER}|${R.NOT_FOOD}`]]);
  // Surgelati e secchi, una volta aperti, non seguono queste durate
  const KEEPS = /\b(?:surgelat\w+|congelat\w+|secc(?:o|a|hi|he)|in polvere|disidratat\w+|liofilizzat\w+|granulare|grattugiat\w+)\b/;
  const LONG = /\b(?:uht|(?:a )?lunga conservazione)\b/, CANNED = /\b(?:scatol\w+|barattol\w+|lattin\w+|vetro|less[oaie]|cott[oaie]|precott\w+)\b/;

  /* { days, note } oppure null: prodotto non riconosciuto, o che da aperto non cambia scadenza */
  function of(name, place) {
    const s = R.plain(name);
    if (R.isPet(name) || KEEPS.test(s) || /\b(?:freezer|congelatore|surgelatore)\b/.test(R.plain(place || ''))) return null;
    const row = R.first(name, WORDS, R.LINK);
    if (!row || (row === CAN && !CANNED.test(s))) return null;      // i legumi secchi non hanno fretta
    if (row !== MILK) return { days: row[1], note: '' };
    return LONG.test(s) ? { days: 3, note: '' } : { days: row[1], note: /\bfresco\b/.test(s) ? '' : 'Se è latte a lunga conservazione: 3 giorni.' };
  }
  return { of };
})();
if (typeof module !== 'undefined') module.exports = Opened;
