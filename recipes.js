'use strict';

/* Ricettario antispreco: è dentro l'app, quindi funziona offline e non manda fuori l'elenco dei prodotti. */
const Recipes = (() => {
  const L = typeof module !== 'undefined' ? require('./logic.js') : Logic;

  /* Alimenti riconosciuti dal nome: [parole, altri utilizzi, come congelarlo].
     Le parole sono intere, minuscole e senza accenti. */
  const FOODS = {
    latte: ['latte', 'Budino, besciamella, purè o una tazza di cioccolata calda.', 'Si congela in bottiglia non piena; da scongelato usalo per cucinare.'],
    yogurt: ['yogurt|yoghurt|skyr|kefir', 'Salsa con limone ed erbe, marinata per il pollo, frullati.', 'Si congela, ma cambia consistenza: poi usalo nei dolci o nei frullati.'],
    panna: ['panna|crema di latte', 'Vellutate, sughi per la pasta, ganache al cioccolato.', 'Si congela a cubetti, da usare nei piatti cotti.'],
    burro: ['burro', 'Biscotti, besciamella, burro aromatizzato alle erbe.', 'Si congela a pezzi, ben avvolto.'],
    uova: ['uov[oa]', 'Uova sode, crêpe, frittata, pasta fresca.', 'Non congelarle nel guscio: sbattile e mettile in un contenitore.'],
    mozzarella: ['mozzarell[ae]|mozzarelline|fior di latte|burrata|provola|scamorza', 'Pizza, toast, pasta al forno, verdure ripiene.', 'Si congela a dadini, da usare poi solo in cottura.'],
    ricotta: ['ricotta', 'Ripieno per torte salate, crema per la pasta, dolci al cucchiaio.', 'Si congela, ma diventa granulosa: poi usala nei ripieni.'],
    spalmabile: ['formaggio (?:fresco )?spalmabile|philadelphia|robiola|stracchino|crescenza|certosa|fiocchi di latte|caprino|mascarpone', 'Crema per la pasta, ripieni, mantecare il risotto.', ''],
    grana: ['parmigiano|grana|pecorino', 'Cialde croccanti al forno, polpette, pesto. La crosta, raschiata, insaporisce il minestrone.', 'Si congela grattugiato.'],
    formaggio: ['formaggio|formaggi|fontina|emmental(?:er)?|asiago|gorgonzola|taleggio|edamer|provolone|caciotta|gruyere|brie|feta|sottilette', 'Fonduta, toast, gratin, polenta con formaggio.', 'I formaggi stagionati si congelano grattugiati o a cubetti, da usare in cottura.'],
    pane: ['pane|panini|pancarre|pan bauletto|baguette|ciabatta|filone|pagnotta', 'Bruschette, crostini per le zuppe, pangrattato fatto in casa.', 'Si congela a fette, pronte da tostare.'],
    pangrattato: ['pangrattato|pane grattugiato|pan grattato', 'Gratin, polpette, pasta con le briciole tostate.', ''],
    pasta: ['pasta|spaghetti|penne|fusilli|rigatoni|linguine|farfalle|tagliatelle|bucatini|maccheroni|ditalini|orecchiette|pappardelle|fettuccine', 'Pasta al forno, minestre, frittata di pasta.', ''],
    riso: ['riso|risotto', 'Riso in insalata, minestre, arancini, budino di riso.', 'Già cotto si congela a porzioni, raffreddato in fretta.'],
    sfoglia: ['pasta (?:sfoglia|brise|brisee|frolla)|(?:sfoglia|brise|brisee)', 'Torte salate, grissini, fagottini dolci o salati.', 'Si congela nella sua confezione, prima della scadenza.'],
    farina: ['farina', 'Pancake, piadine, crostate, pizza.', ''],
    pollo: ['pollo|tacchino', 'Spezzatino, straccetti, brodo, insalata di pollo.', 'Crudo si congela entro la scadenza, se non è già stato scongelato.'],
    macinato: ['macinato|macinata|carne (?:macinata|tritata)|trita', 'Ragù, polpette, ripieno per le verdure.', 'Crudo si congela entro la scadenza, se non è già stato scongelato.'],
    carne: ['carne|manzo|vitello|maiale|bovino|suino|bistecca|bistecche|lonza|arista|scaloppine|salsiccia|salsicce', 'Spezzatino, straccetti con verdure, ragù a pezzi.', 'Cruda si congela entro la scadenza, se non è già stata scongelata.'],
    salumi: ['prosciutto|speck|mortadella|pancetta|bacon|guanciale|salame|bresaola|wurstel', 'Toast, torte salate, ripieni, dadini croccanti sulla pasta.', 'Si congelano, da usare poi in cottura.'],
    pesce: ['pesce|merluzzo|salmone|platessa|orata|branzino|nasello|sogliola|trota|spada|gamber(?:i|etti)', 'Al cartoccio, in umido, polpette di pesce.', 'Crudo si congela entro la scadenza, se non è già stato scongelato.'],
    tonno: ['tonno|sgombro', 'Insalate, crostini, polpette, sugo per la pasta.', ''],
    acciughe: ['acciughe|alici|pasta d acciughe', 'Sugo veloce, pizza, crostini con burro.', ''],
    legumi: ['legumi|fagioli|ceci|lenticchie|borlotti|cannellini|piselli', 'Zuppe, hummus, burger di legumi, insalate.', 'Cotti e scolati si congelano a porzioni.'],
    passata: ['passata|polpa di pomodoro|pomodori pelati|pelati|sugo di pomodoro', 'Sugo, pizza, uova al pomodoro, carne alla pizzaiola.', 'Aperta, si congela a porzioni.'],
    pomodori: ['pomodor[oi]|pomodorini|datterini|ciliegini', 'Sugo fresco, bruschette, pomodorini al forno.', 'Si congelano interi, da usare poi per il sugo.'],
    zucchine: ['zucchin[ae]|zucchini', 'Trifolate, grigliate, ripiene, nella frittata.', 'Si congelano a rondelle, già scottate.'],
    melanzane: ['melanzan[ae]', 'Parmigiana, caponata, crema di melanzane.', 'Si congelano già cotte.'],
    peperoni: ['peperon[ei]', 'Peperonata, ripieni, crema per la pasta.', 'Si congelano a listarelle.'],
    carote: ['carot[ae]', 'Vellutata, torta di carote, soffritto pronto.', 'Si congelano a rondelle o tritate per il soffritto.'],
    patate: ['patat[ae]', 'Purè, gnocchi, gattò, patate al forno.', 'Si congelano già cotte; crude anneriscono.'],
    cipolle: ['cipoll[ae]|cipollotti|porr[io]|scalogn[io]', 'Cipolle caramellate, zuppa, soffritto pronto.', 'Si congelano tritate.'],
    spinaci: ['spinaci|spinacini|bietol[ae]|bieta|coste|cavolo nero', 'Ripieni, contorno saltato, minestre.', 'Si congelano già sbollentati e strizzati.'],
    cavoli: ['broccol[io]|cavolfior[ei]|cavol[io]|verza|cime di rapa', 'Gratin, pasta, vellutata.', 'Si congelano a cimette, già sbollentate.'],
    insalata: ['insalata|lattuga|rucola|songino|valeriana|radicchio|misticanza|iceberg', 'Saltata in padella, nel minestrone, in un pesto veloce.', ''],
    funghi: ['funghi|champignon|porcini', 'Trifolati, risotto, crostini.', 'Si congelano già cotti.'],
    verdure: ['verdur[ae]|zucca|sedano|finocchio|finocchi|asparagi|fagiolini|carciof[io]|minestrone', 'Minestrone, vellutata, verdure al forno.', 'Quasi tutte si congelano dopo averle sbollentate.'],
    banane: ['banan[ae]', 'Frullati, pancake, plumcake.', 'Si congelano sbucciate e a rondelle: frullate diventano gelato.'],
    mele: ['mel[ae]|per[ae]', 'Composta, torta, frutta cotta con cannella.', 'Si congelano già cotte, in composta.'],
    fragole: ['fragol[ae]|mirtill[io]|lampon[ei]|frutti di bosco|more', 'Frullati, composta veloce, sopra lo yogurt.', 'Si congelano distese su un vassoio e poi in sacchetto.'],
    agrumi: ['arancia|arance|limon[ei]|mandarin[io]|clementine|pompelm[io]', 'Spremuta, insalata di arance, scorza nei dolci.', 'Succo e scorza grattugiata si congelano.'],
    frutta: ['frutta|pesca|pesche|albicocca|albicocche|prugn[ae]|uva|kiwi|ananas|mango|melon[ei]|ciliegia|ciliegie|ciliege', 'Macedonia, frullati, composta.', 'Si congela a pezzi, per i frullati.'],
  };

  // Prodotti che contengono nel nome un ingrediente, ma non lo sono: niente idee sbagliate
  const NOT_FOOD = 'latte (?:di (?:cocco|soia|mandorl[ae]|riso|avena|nocciol[ae])|condensato|in polvere|detergente|per lattanti|fermentato)|burro di (?:arachidi|cacao|mandorle)|insalata (?:di|russa)|riso soffiato|farina di (?:ceci|cocco|mandorle)|uov[oa] (?:di )?(?:pasqua|cioccolato)|pasta (?:di (?:mandorle|zucchero)|madre|ripiena)|'
    + 'succo|nettare|spremuta|bevanda|biscotti|frollini|gelato|ghiaccioli|cioccolat[oa]|cioccolatini|crema|torta|merendin[ae]|snack|barrett[ae]|cereali|budino|dessert|cracker|crackers|grissini|fette biscottate|te|tisana|infuso|aceto|olio|salsa|sugo|ragu|pesto|marmellata|confettura|composta|caramelle|patatine|chips|gnocchi|pizza|pizzette|ravioli|tortellini|agnolotti|cannelloni|lasagne|omogeneizzat[oi]|dado|brodo|zuppa|vellutata|panettone|pandoro|lievito';
  const PETS = /\b(?:gatt[io]|gattini|cane|cani|cuccioli|crocchette)\b/;
  // «Petto di pollo» è pollo, «biscotti al latte» non è latte
  const PACK = new Set('petto petti filetto filetti fetta fette fettina fettine coscia cosce sovracosce fuso fusi ali trancio tranci tagliata straccetti bocconcini spezzatino macinato arrosto confezione vasetto vasetti barattolo bottiglia brick busta sacchetto cespo mazzo cestino vaschetta scatola scatoletta cuori cimette'.split(' '));
  const LINK = new Set('di d del dello della dell dei degli delle al allo alla all ai agli alle con da in e per su senza gusto sapore aroma'.split(' '));

  const plain = s => String(s).split(' · ')[0].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const compile = list => list.map(([id, w]) => [id, new RegExp(`\\b(?:${w})\\b`, 'g')]);
  const WORDS = compile([...Object.entries(FOODS).map(([id, f]) => [id, f[0]]), [null, NOT_FOOD]]);
  const isPet = name => PETS.test(plain(name));

  /* Che cos'è? In italiano la parola principale viene prima: vale la prima trovata, e a pari posto la più lunga.
     Dopo una parola di `links` (un gusto, un ingrediente) non è il prodotto, salvo che prima ci sia solo la confezione. */
  function first(name, words, links) {
    const s = plain(name);
    let best = null;
    for (const [id, re] of words) for (const m of s.matchAll(re))
      if (!best || m.index < best.at || (m.index === best.at && m[0].length > best.len)) best = { id, at: m.index, len: m[0].length };
    if (!best) return null;
    const before = s.slice(0, best.at).split(' ').filter(Boolean);
    if (links.has(before.at(-1)) && !before.every(w => PACK.has(w) || LINK.has(w))) return null;
    return best.id;
  }
  const foodOf = name => isPet(name) ? null : first(name, WORDS, LINK);

  const VERDURE = 'zucchine|peperoni|carote|spinaci|cavoli|melanzane|funghi|cipolle|patate|pomodori|verdure';
  const FORMAGGI = 'formaggio|mozzarella|grana|spalmabile|ricotta';
  const FRUTTA = 'fragole|banane|mele|frutta|agrumi';

  /* Dosi per 2 persone, dove non indicato. need: [alimenti che vanno bene, dose]; base: quello che di solito c'è in casa */
  const BOOK = [
    { name: 'Frittata al forno con verdure', min: 35, need: [['uova', '4 uova'], [VERDURE, '300 g di verdure'], [FORMAGGI, '50 g di formaggio']], base: 'olio, sale, pepe', how: ['Taglia le verdure a pezzetti e cuocile in padella con un filo d\'olio finché sono tenere.', 'Sbatti le uova con il formaggio, sale e pepe, poi unisci le verdure.', 'Versa in una teglia con carta forno e cuoci a 180 °C per circa 20 minuti, finché è soda anche al centro.'] },
    { name: 'Torta salata svuotafrigo', min: 50, need: [['sfoglia', '1 rotolo di pasta sfoglia'], [VERDURE, '300 g di verdure'], ['ricotta|spalmabile|formaggio|mozzarella', '200 g di formaggio'], ['uova', '2 uova']], base: 'olio, sale, pepe', how: ['Cuoci le verdure in padella finché perdono l\'acqua e lasciale intiepidire.', 'Mescola formaggio, uova, sale e pepe, poi aggiungi le verdure.', 'Stendi la sfoglia in teglia, riempila, ripiega i bordi e cuoci a 180 °C per 35 minuti.'] },
    { name: 'Vellutata di verdure', min: 35, need: [[VERDURE, '500 g di verdure'], ['patate', '1 patata'], ['panna|latte|spalmabile|yogurt', '4 cucchiai di panna, latte o formaggio fresco']], base: 'olio, sale, brodo o acqua', how: ['Taglia tutto a pezzi e fai insaporire in pentola con un filo d\'olio.', 'Copri a filo di brodo e cuoci 25 minuti, finché le verdure sono morbide.', 'Frulla e aggiungi fuori dal fuoco la parte cremosa.'] },
    { name: 'Minestrone con legumi', min: 50, need: [[VERDURE, '500 g di verdure miste'], ['legumi', '1 barattolo di legumi'], ['pasta|riso', '100 g di pasta piccola o riso']], base: 'olio, sale, acqua', how: ['Taglia le verdure a dadini e falle insaporire in pentola con l\'olio.', 'Copri d\'acqua e cuoci 30 minuti.', 'Unisci i legumi scolati e la pasta, e cuoci per il tempo indicato sulla confezione.'] },
    { name: 'Verdure gratinate', min: 45, need: [['zucchine|cavoli|melanzane|peperoni|patate|pomodori|verdure', '600 g di verdure'], ['pangrattato|pane', '4 cucchiai di pangrattato o pane sbriciolato'], ['grana|formaggio', '40 g di formaggio grattugiato']], base: 'olio, sale, erbe', how: ['Taglia le verdure; quelle dure sbollentale 5 minuti.', 'Disponile in teglia con olio e sale, poi copri con pane e formaggio.', 'Cuoci a 200 °C per 25 minuti, finché sono dorate.'] },
    { name: 'Pasta cremosa con verdure', min: 25, need: [['pasta', '180 g di pasta'], ['zucchine|spinaci|cavoli|funghi|peperoni|melanzane|verdure', '300 g di verdure'], ['ricotta|spalmabile|panna', '100 g di ricotta o formaggio fresco']], base: 'olio, aglio, sale', how: ['Salta le verdure a pezzetti in padella con olio e aglio.', 'Cuoci la pasta e tieni da parte un po\' d\'acqua di cottura.', 'Mescola tutto fuori dal fuoco con il formaggio e l\'acqua che serve a farne una crema.'] },
    { name: 'Pasta al forno', min: 50, need: [['pasta', '200 g di pasta'], ['passata|pomodori', '400 g di passata'], ['mozzarella|formaggio', '150 g di mozzarella'], ['salumi|macinato|melanzane', '100 g di salumi, macinato o melanzane']], base: 'olio, sale', how: ['Cuoci bene in padella macinato o melanzane, poi unisci la passata e lascia andare 15 minuti.', 'Scola la pasta a metà cottura e condiscila con il sugo.', 'Alterna in teglia con mozzarella e salumi, e cuoci a 200 °C per 25 minuti.'] },
    { name: 'Pasta al tonno', min: 20, need: [['pasta', '180 g di pasta'], ['tonno', '1 scatoletta di tonno'], ['pomodori|passata', '250 g di pomodorini o passata']], base: 'olio, aglio, sale', how: ['Fai insaporire l\'aglio nell\'olio e cuoci il pomodoro 10 minuti.', 'Aggiungi il tonno sgocciolato.', 'Scola la pasta e saltala nel sugo.'] },
    { name: 'Pasta acciughe e briciole', min: 20, need: [['pasta', '180 g di pasta'], ['acciughe', '5 acciughe'], ['pangrattato|pane', '4 cucchiai di briciole di pane']], base: 'olio, aglio', how: ['Tosta le briciole in padella con poco olio e mettile da parte.', 'Sciogli le acciughe a fuoco basso con olio e aglio.', 'Condisci la pasta con un po\' d\'acqua di cottura e finisci con le briciole.'] },
    { name: 'Pasta e legumi', min: 30, need: [['pasta', '150 g di pasta corta'], ['legumi', '1 barattolo di legumi'], ['cipolle|carote', '1 cipolla o carota']], base: 'olio, sale, rosmarino', how: ['Fai appassire la verdura tritata nell\'olio.', 'Unisci i legumi, copri d\'acqua e cuoci 10 minuti; frullane una parte.', 'Cuoci la pasta direttamente nella zuppa, aggiungendo acqua calda se serve.'] },
    { name: 'Pasta panna e salumi', min: 20, need: [['pasta', '180 g di pasta'], ['panna|spalmabile', '100 ml di panna o formaggio fresco'], ['salumi', '80 g di prosciutto o pancetta']], base: 'olio, sale, pepe', how: ['Rosola bene i salumi a listarelle.', 'Unisci la panna e scalda a fuoco basso.', 'Aggiungi la pasta scolata, pepe e poca acqua di cottura.'] },
    { name: 'Risotto con quello che c\'è', min: 30, need: [['riso', '160 g di riso'], [VERDURE, '250 g di verdure'], ['burro|grana|spalmabile|formaggio', '30 g di burro o formaggio']], base: 'cipolla, brodo, sale', how: ['Cuoci le verdure a dadini con la cipolla.', 'Tosta il riso, poi aggiungi brodo caldo poco alla volta per circa 18 minuti.', 'Spegni e manteca con burro o formaggio.'] },
    { name: 'Riso saltato con uova e verdure', min: 30, need: [['riso', '160 g di riso'], ['uova', '2 uova'], ['carote|zucchine|legumi|peperoni|cipolle|verdure', '200 g di verdure o piselli']], base: 'olio, sale o salsa di soia', how: ['Lessa il riso e scolalo.', 'Salta le verdure a dadini a fuoco vivo.', 'Aggiungi le uova, strapazzale finché sono rapprese, poi unisci il riso e insaporisci.'] },
    { name: 'Budino di riso', min: 40, need: [['latte', '500 ml di latte'], ['riso', '100 g di riso'], ['agrumi', 'scorza di limone o arancia']], base: 'zucchero, cannella', how: ['Porta a bollore il latte con la scorza.', 'Aggiungi il riso e cuoci a fuoco basso 30 minuti, mescolando spesso.', 'Unisci 3 cucchiai di zucchero e servi tiepido con cannella.'] },
    { name: 'Polpette al sugo', min: 45, need: [['macinato', '300 g di carne macinata'], ['pane|pangrattato', '60 g di pane'], ['uova', '1 uovo'], ['passata|pomodori', '400 g di passata']], base: 'olio, sale, prezzemolo', how: ['Ammolla il pane in acqua o latte e strizzalo.', 'Impastalo con carne, uovo e sale e forma le polpette.', 'Rosolale, copri con la passata e cuoci 25 minuti: all\'interno non devono restare rosa.'] },
    { name: 'Verdure ripiene', min: 60, need: [['zucchine|peperoni|melanzane|pomodori', '4 zucchine, peperoni o melanzane'], ['macinato', '250 g di carne macinata'], ['pangrattato|pane', '3 cucchiai di pangrattato'], ['uova', '1 uovo']], base: 'olio, sale', how: ['Svuota le verdure e trita la polpa.', 'Mescola polpa, carne, pangrattato, uovo e sale, e riempi le verdure.', 'Cuoci in teglia con un filo d\'olio a 180 °C per 45 minuti, finché la carne è ben cotta.'] },
    { name: 'Pollo allo yogurt e limone', min: 40, need: [['pollo', '400 g di pollo'], ['yogurt', '125 g di yogurt bianco'], ['agrumi', '1 limone']], base: 'olio, sale, spezie', how: ['Mescola yogurt, succo di limone, spezie e sale.', 'Unisci il pollo a pezzi e lascialo 20 minuti in frigo.', 'Cuocilo in padella 15 minuti o più: all\'interno non deve essere rosa.'] },
    { name: 'Straccetti con verdure', min: 25, need: [['pollo|carne', '350 g di carne a strisce'], ['zucchine|peperoni|carote|cavoli|funghi|cipolle|insalata|verdure', '300 g di verdure']], base: 'olio, sale, erbe', how: ['Salta le verdure a listarelle a fuoco vivo e mettile da parte.', 'Rosola la carne nella stessa padella finché è cotta all\'interno.', 'Rimetti le verdure, insaporisci e servi.'] },
    { name: 'Spezzatino con patate', min: 90, need: [['carne', '500 g di carne a pezzi'], ['patate', '3 patate'], ['carote|cipolle', '1 carota o cipolla'], ['passata', '200 g di passata']], base: 'olio, sale, brodo', how: ['Rosola la carne con carota e cipolla.', 'Aggiungi passata e brodo, copri e cuoci un\'ora a fuoco basso.', 'Unisci le patate a pezzi e cuoci altri 25 minuti.'] },
    { name: 'Pesce al cartoccio', min: 30, need: [['pesce', '2 filetti di pesce'], ['pomodori|zucchine|patate|verdure', '200 g di verdure a fette sottili'], ['agrumi', '1 limone']], base: 'olio, sale, erbe', how: ['Metti le verdure su un foglio di carta forno e sopra il pesce.', 'Condisci con olio, sale, erbe e fette di limone, e chiudi bene.', 'Cuoci a 190 °C per circa 20 minuti, finché il pesce si sfalda.'] },
    { name: 'Polpette di patate e pesce', min: 45, need: [['pesce|tonno', '200 g di pesce o tonno'], ['patate', '3 patate'], ['uova', '1 uovo'], ['pangrattato|pane', 'pangrattato per la panatura']], base: 'olio, sale, prezzemolo', how: ['Lessa le patate e schiacciale; cuoci il pesce, se è fresco.', 'Impasta tutto con uovo, sale e prezzemolo e passa le polpette nel pangrattato.', 'Cuoci in forno a 200 °C per 20 minuti con un filo d\'olio.'] },
    { name: 'Gattò di patate', min: 70, need: [['patate', '600 g di patate'], ['mozzarella|formaggio', '150 g di formaggio'], ['salumi', '80 g di salumi'], ['uova', '1 uovo'], ['latte|burro', 'poco latte o burro']], base: 'pangrattato, sale', how: ['Lessa le patate e schiacciale con uovo, latte e sale.', 'Stendine metà in teglia, farcisci con formaggio e salumi e copri con il resto.', 'Cospargi di pangrattato e cuoci a 190 °C per 35 minuti.'] },
    { name: 'Hummus veloce', min: 10, need: [['legumi', '1 barattolo di ceci o cannellini'], ['agrumi', 'mezzo limone'], ['yogurt', '2 cucchiai di yogurt bianco']], base: 'olio, aglio, sale', how: ['Scola e sciacqua i legumi.', 'Frulla tutto, aggiungendo acqua finché è cremoso.', 'Servi con pane tostato o verdure crude.'] },
    { name: 'Insalata di legumi e tonno', min: 10, need: [['legumi', '1 barattolo di legumi'], ['tonno', '1 scatoletta di tonno'], ['cipolle|pomodori|insalata', 'cipolla, pomodori o insalata']], base: 'olio, aceto, sale', how: ['Scola e sciacqua i legumi.', 'Unisci tonno e verdure a pezzetti.', 'Condisci e lascia insaporire qualche minuto.'] },
    { name: 'Insalatona con crostini', min: 15, need: [['insalata', '150 g di insalata'], ['pane', '2 fette di pane'], ['uova|pollo|tonno|mozzarella|formaggio', 'uova sode, pollo cotto, tonno o formaggio']], base: 'olio, aceto, sale', how: ['Taglia il pane a cubetti e tostalo in padella con poco olio.', 'Prepara la parte proteica, ben cotta se è pollo.', 'Unisci tutto e condisci all\'ultimo.'] },
    { name: 'Pesto di insalata', min: 10, need: [['insalata|spinaci', '100 g di rucola, insalata o spinacini'], ['grana', '40 g di grana'], ['pasta', '180 g di pasta']], base: 'olio, frutta secca, sale', how: ['Lava e asciuga bene le foglie.', 'Frullale con grana, una manciata di frutta secca, olio e sale.', 'Condisci la pasta con un po\' d\'acqua di cottura.'] },
    { name: 'Uova al pomodoro', min: 20, need: [['uova', '4 uova'], ['passata|pomodori', '400 g di passata'], ['pane', 'pane per accompagnare']], base: 'olio, aglio, sale', how: ['Cuoci la passata 10 minuti con olio, aglio e sale.', 'Fai quattro incavi e rompici le uova.', 'Copri e cuoci finché albume e tuorlo sono rappresi.'] },
    { name: 'Pancotto al pomodoro', min: 30, need: [['pane', '200 g di pane raffermo'], ['passata|pomodori', '400 g di pomodoro']], base: 'olio, aglio, basilico, brodo', how: ['Cuoci il pomodoro con olio e aglio 10 minuti.', 'Unisci il pane a pezzi e brodo sufficiente a coprirlo.', 'Cuoci 15 minuti mescolando, finché è cremoso.'] },
    { name: 'Toast o crostoni filanti', min: 15, need: [['pane', '4 fette di pane'], ['mozzarella|formaggio|spalmabile', '100 g di formaggio'], ['salumi|pomodori|funghi|acciughe', 'salumi, pomodori, funghi o acciughe']], base: 'olio, origano', how: ['Copri il pane con formaggio e condimento.', 'Inforna a 200 °C per 10 minuti, finché il formaggio è fuso.'] },
    { name: 'French toast', min: 15, need: [['pane', '4 fette di pane'], ['uova', '2 uova'], ['latte', '100 ml di latte'], [FRUTTA, 'frutta per servire']], base: 'burro, zucchero', how: ['Sbatti uova, latte e un cucchiaio di zucchero.', 'Bagna bene le fette di pane.', 'Cuocile in padella con il burro finché sono dorate e l\'uovo è rappreso.'] },
    { name: 'Torta di pane e latte', min: 65, need: [['pane', '250 g di pane raffermo'], ['latte', '500 ml di latte'], ['uova', '2 uova'], [FRUTTA, '2 frutti a pezzi']], base: 'zucchero, cacao o uvetta', how: ['Ammolla il pane nel latte tiepido e schiaccialo.', 'Unisci uova, 80 g di zucchero, frutta e cacao o uvetta.', 'Cuoci in teglia a 180 °C per 45 minuti.'] },
    { name: 'Pancake', min: 20, need: [['farina', '150 g di farina'], ['latte|yogurt', '200 ml di latte o yogurt'], ['uova', '1 uovo'], [FRUTTA, 'frutta per servire']], base: 'zucchero, lievito per dolci', how: ['Mescola farina, un cucchiaio di zucchero e un cucchiaino di lievito, poi unisci latte e uovo.', 'Cuoci a cucchiaiate in padella antiaderente, circa 2 minuti per lato.', 'Servi con la frutta.'] },
    { name: 'Plumcake alla banana', min: 65, need: [['banane', '3 banane mature'], ['farina', '200 g di farina'], ['uova', '2 uova'], ['burro|yogurt', '80 g di burro o yogurt']], base: 'zucchero, lievito per dolci', how: ['Schiaccia le banane e uniscile a uova, burro fuso e 80 g di zucchero.', 'Aggiungi farina e una bustina di lievito.', 'Cuoci a 175 °C per 45-50 minuti: lo stecchino deve uscire asciutto.'] },
    { name: 'Torta allo yogurt e frutta', min: 55, need: [['yogurt', '125 g di yogurt'], ['farina', '220 g di farina'], ['uova', '3 uova'], [FRUTTA, '2 frutti a pezzi']], base: 'zucchero, olio di semi, lievito per dolci', how: ['Monta le uova con 150 g di zucchero.', 'Unisci yogurt, 80 ml di olio, farina e una bustina di lievito, poi la frutta.', 'Cuoci a 180 °C per 40 minuti: lo stecchino deve uscire asciutto.'] },
    { name: 'Sfogliatine alla frutta', min: 35, need: [['sfoglia', '1 rotolo di pasta sfoglia'], ['mele|fragole|frutta|banane', '2 frutti a fettine']], base: 'zucchero, cannella', how: ['Taglia la sfoglia a rettangoli.', 'Metti la frutta al centro con poco zucchero e cannella.', 'Cuoci a 200 °C per 20 minuti, finché è dorata.'] },
    { name: 'Crumble di frutta', min: 45, need: [['mele|fragole|frutta', '500 g di frutta'], ['farina', '100 g di farina'], ['burro', '60 g di burro freddo']], base: 'zucchero', how: ['Metti la frutta a pezzi in una pirofila.', 'Lavora con le dita farina, burro e 60 g di zucchero, fino a fare delle briciole.', 'Copri la frutta e cuoci a 180 °C per 30 minuti.'] },
    { name: 'Frullato di frutta', min: 5, need: [[FRUTTA, '2 frutti'], ['latte|yogurt', '250 ml di latte o yogurt']], base: 'miele, se serve', how: ['Taglia la frutta a pezzi.', 'Frulla con latte o yogurt e bevilo subito.'] },
    { name: 'Coppa di yogurt o ricotta con frutta', min: 5, need: [['yogurt|ricotta|spalmabile', '250 g di yogurt, ricotta o mascarpone'], ['fragole|banane|mele|frutta|agrumi', '1 o 2 frutti']], base: 'miele, biscotti o frutta secca', how: ['Mescola la parte cremosa con poco miele.', 'Alterna nel bicchiere con frutta e biscotti sbriciolati.'] },
    { name: 'Biscotti al burro e agrumi', min: 45, need: [['burro', '125 g di burro'], ['farina', '250 g di farina'], ['uova', '1 uovo'], ['agrumi', 'scorza di 1 limone o arancia']], base: 'zucchero', how: ['Impasta velocemente tutto con 100 g di zucchero e lascia 20 minuti in frigo.', 'Stendi e ritaglia i biscotti.', 'Cuoci a 175 °C per circa 12 minuti.'] },
  ];

  const byDue = (a, b) => (L.due(a) || '9999').localeCompare(L.due(b) || '9999') || a.name.localeCompare(b.name, 'it');
  // Cibi ancora buoni che scadono entro i giorni scelti, prima i più urgenti
  function expiring(items, days, now = L.today()) {
    return items.filter(x => { const d = L.due(x); return x.kind === 'food' && d && d >= now && L.diff(now, d) <= days; }).sort(byDue);
  }
  const expired = (items, now = L.today()) => items.filter(x => x.kind === 'food' && L.due(x) && L.due(x) < now).sort(byDue);

  /* Ricette che usano almeno un cibo in scadenza (o quello scelto con `only`).
     Prima quelle che ne usano di più, poi quelle a cui manca meno. Gli scaduti non si usano mai. */
  function ideas(items, days, now = L.today(), only = null) {
    const soon = new Set(expiring(items, days, now).map(x => x.id));
    const have = items.filter(x => x.kind === 'food' && !(L.due(x) && L.due(x) < now)).sort((a, b) => (b.id === only) - (a.id === only) || byDue(a, b))
      .map(x => ({ item: x, food: foodOf(x.name), soon: soon.has(x.id) })).filter(x => x.food);
    return BOOK.map((r, at) => {
      const taken = new Set();
      const slots = r.need.map(([foods, dose]) => {
        const f = foods.split('|'), h = have.find(x => f.includes(x.food) && !taken.has(x.item.id));
        if (h) taken.add(h.item.id);
        return { dose, item: h?.item || null, soon: !!h?.soon };
      });
      return { ...r, at, slots, uses: new Set(slots.filter(s => s.soon).map(s => s.item.id)).size, missing: slots.filter(s => !s.item).length };
    }).filter(r => only ? r.slots.some(s => s.soon && s.item.id === only) : r.uses)
      .sort((a, b) => b.uses - a.uses || a.missing - b.missing || a.min - b.min || a.at - b.at);
  }

  // Altri utilizzi di un prodotto; null se l'alimento non è riconosciuto
  function tip(it) {
    const f = FOODS[foodOf(it.name)];
    if (!f) return null;
    return { use: f[1], freeze: /freezer|congelat/i.test(it.place || '') ? '' : f[2] };
  }
  const searchUrl = it => `https://www.google.com/search?q=${encodeURIComponent(`ricette con ${it.name.split(' · ')[0]}`)}`;

  return { FOODS, BOOK, NOT_FOOD, LINK, plain, compile, first, isPet, foodOf, expiring, expired, ideas, tip, searchUrl };
})();
if (typeof module !== 'undefined') module.exports = Recipes;
