'use strict';

/* Emoji di un prodotto, scelta dal nome: non si salva, quindi vale anche per i prodotti già inseriti.
   Solo emoji fino al 2020 (Unicode 13): le più nuove sui telefoni non aggiornati diventano un quadratino. */
const Emoji = (() => {
  const node = typeof module !== 'undefined';
  const L = node ? require('./logic.js') : Logic, R = node ? require('./recipes.js') : Recipes;

  // Alimenti già riconosciuti dal ricettario
  const FOODS = {
    latte: '🥛', yogurt: '🥣', panna: '🥛', burro: '🧈', uova: '🥚', mozzarella: '🧀', ricotta: '🧀', spalmabile: '🧀', grana: '🧀', formaggio: '🧀', pane: '🍞', pangrattato: '🍞',
    pasta: '🍝', riso: '🍚', sfoglia: '🥧', farina: '🌾', pollo: '🍗', macinato: '🥩', carne: '🥩', salumi: '🥓', pesce: '🐟', tonno: '🐟', acciughe: '🐟', legumi: '🥫', passata: '🍅', pomodori: '🍅',
    zucchine: '🥒', melanzane: '🍆', peperoni: '🫑', carote: '🥕', patate: '🥔', cipolle: '🧅', spinaci: '🥬', cavoli: '🥦', insalata: '🥬', funghi: '🍄', verdure: '🥦',
    banane: '🍌', mele: '🍎', fragole: '🍓', agrumi: '🍊', frutta: '🍎',
  };
  /* [emoji, parole intere, minuscole e senza accenti]. Emoji vuota = si usa quella della categoria:
     serve a non mostrare una mela per l'aceto di mele. A pari parola vale la riga più in alto. */
  const TABLE = {
    food: [
      ['', 'aceto|zucchero|lievito|dado|gelatina|colla di pesce|maionese|senape|salsa|sugo|ragu|dolcificante'],
      ['🥜', 'arachidi|noccioline|nocciol[ae]|mandorl[ae]|noc[ei]|pistacchi|pistacchio|anacardi|pinoli|frutta secca|burro di (?:arachidi|mandorle)'], ['🌰', 'castagn[ae]|marroni'],
      ['🥥', 'cocco|latte di cocco'], ['🥛', 'latte di (?:soia|mandorl[ae]|riso|avena)|bevanda'], ['🍫', 'cioccolat[oa]|cioccolatini|cacao|nutella|crema di nocciole|uov[oa] (?:di )?(?:pasqua|cioccolato)'],
      ['🥖', 'baguette|filone|grissini'], ['🥐', 'cornett[io]|croissant|brioche'], ['🥨', 'cracker|crackers|taralli|pretzel|salatini'], ['🫓', 'piadin[ae]|tortillas?|pita|focaccia'],
      ['🍪', 'biscott[io]|frollini|cookies?|wafer'], ['🍰', 'tort[ae]|merendin[ae]|plumcake|panettone|pandoro|colomba|dolc[ei]|budin[oi]|dessert|tiramisu'], ['🍨', 'gelat[oi]|sorbetto'], ['🍦', 'ghiacciol[io]'],
      ['🍬', 'caramell[ae]|gomme|chewing gum'], ['🍯', 'miele'], ['🍓', 'marmellat[ae]|confettur[ae]'], ['🥣', 'cereali|muesli|granola|corn flakes|avena|porridge'], ['🌾', 'farro|orzo|quinoa|couscous|cous cous|semola|semolino|bulgur|polenta'],
      ['🍕', 'pizz[ae]|pizzette'], ['🥟', 'ravioli|tortellini|tortelloni|agnolotti|pasta ripiena'], ['🍝', 'gnocchi|lasagn[ae]|cannelloni'], ['🍜', 'noodles|ramen'], ['🍲', 'zupp[ae]|minestron[ei]|minestra|vellutat[ae]|brodo'],
      ['🍔', 'hamburger|burger'], ['🌭', 'wurstel'], ['🦐', 'gamber(?:i|etti)'], ['🦑', 'calamar[io]|seppi[ae]|totan[io]'], ['🐙', 'polp[oi]'], ['🦪', 'cozze|vongole|ostriche'], ['🍣', 'sushi'], ['🍟', 'patatine|chips'], ['🍿', 'popcorn|pop corn'],
      ['🌱', 'pisell[io]|fagiolini|soia|tofu|germogli'], ['🌽', 'mais'], ['🥒', 'cetriol[io]|cetriolini'], ['🎃', 'zucca'], ['🥑', 'avocado'], ['🧄', 'aglio'], ['🌶️', 'peperoncin[oi]'], ['🫒', 'oliv[ae]|olio'], ['🌻', 'olio di semi|semi'],
      ['🌿', 'pesto|basilico|prezzemolo|rosmarino|salvia|origano|menta|timo|erbe|spezie|curry|curcuma|cannella|chiodi di garofano|pepe'], ['🧂', 'sale'],
      ['🍐', 'per[ae]'], ['🍑', 'pesc(?:a|he)|albicocc(?:a|he)'], ['🍇', 'uva|uvetta'], ['🥝', 'kiwi'], ['🍍', 'ananas'], ['🥭', 'mango'], ['🍉', 'anguri[ae]'], ['🍈', 'melon[ei]'], ['🍒', 'cilieg(?:ia|ie|e)'], ['🫐', 'mirtill[io]|frutti di bosco'], ['🍋', 'limon[ei]'],
      ['🧃', 'succo|succhi|nettare|spremuta'], ['💧', 'acqua'], ['🥤', 'coca cola|cola|aranciata|gassosa|bibit[ae]|te freddo'], ['🍺', 'birr[ae]'], ['🍷', 'vin[oi]'], ['🍾', 'spumante|prosecco|champagne'], ['🥃', 'whisky|rum|grappa|amaro|liquore'],
      ['☕', 'caffe|cappuccino|orzo solubile'], ['🍵', 'te|tisan[ae]|infus[oi]|camomilla'], ['🍼', 'omogeneizzat[oi]|latte (?:per lattanti|in polvere)'],
      ...Object.entries(R.FOODS).map(([id, f]) => [FOODS[id], f[0]]),
    ],
    med: [
      ['🩹', 'cerott[oi]|garz[ae]|bend[ae]|cotone|medicazion[ei]'], ['🌡️', 'termometr[oi]'], ['🩺', 'misuratore|sfigmomanometro|saturimetro|aerosol'], ['💉', 'siring(?:a|he)|insulina|iniezion[ei]|fial[ae]'],
      ['🧴', 'disinfettant[ei]|acqua ossigenata|alcol|alcool|amuchina|crem[ae]|pomat[ae]|gel|unguento|shampoo|spray'], ['💧', 'colliri?o|gocce|sciropp[oi]|soluzione|fisiologica|lacrime'],
      ['🧊', 'ghiaccio'], ['🧤', 'guant[io]'], ['😷', 'mascherin[ae]'], ['🧪', 'test|tampon[ei]'],
    ],
    home: [
      ['🔋', 'batteri[ae]|pil[ae]'], ['💡', 'lampadin[ae]|led'], ['🕯️', 'candel[ae]'], ['🔥', 'fiammiferi|accendin[oi]|diavolina'], ['🧽', 'spugn[ae]|spugnett[ae]'], ['🧼', 'sapon[ei]|saponett[ae]'],
      ['🧺', 'detersivo (?:per )?(?:la )?(?:lavatrice|bucato)|ammorbidente'], ['🍽️', 'detersivo (?:per )?(?:i )?(?:piatti|lavastoviglie)|(?:pastiglie|sale|capsule) (?:per )?(?:la )?lavastoviglie|brillantante|piatti'],
      ['🧴', 'detersiv[oi]|detergent[ei]|candeggina|sgrassatore|anticalcare|ammoniaca|shampoo|balsamo|bagnoschiuma|docciaschiuma|deodorante|crem[ae]|latte detergente'],
      ['🪥', 'spazzolin[oi]|dentifrici?o?|collutorio|filo interdentale'], ['🪒', 'raso[io]|lamett[ae]'], ['🗑️', 'sacc(?:o|hi|hett[oi])'], ['🧹', 'scop[ae]|mocio'], ['🧤', 'guanti'], ['👶', 'pannolin[oi]'], ['🥤', 'bicchier[ei]|cannucce'],
    ],
    fix: [
      ['🔨', 'martell[oi]'], ['🪛', 'cacciavit[ei]|giraviti?|avvitatore'], ['🔩', 'vit[ei]|bullon[ei]|dad[oi]|tassell[oi]|rondell[ae]'], ['📌', 'chiod[oi]|puntin[ae]'], ['🪚', 'seg(?:a|he)|seghetto'], ['📏', 'metro|righello'], ['📐', 'livella|squadra'],
      ['🖌️', 'vernic[ei]|pittur[ae]|smalt[oi]|pennell[oi]|rull[oi]|stucc[oi]|impregnante'], ['🧴', 'coll[ae]|silicon[ei]|attaccatutto'], ['🛢️', 'lubrificant[ei]|olio|svitol'], ['🪑', 'feltrin[oi]'], ['🔌', 'prolung(?:a|he)|spin[ae]|pres[ae]|ciabatt[ae]'],
      ['🔦', 'torci?[ae]'], ['✂️', 'forbic[ei]'], ['🔒', 'lucchett[oi]'], ['🧵', 'spago|cord[ae]'], ['🧲', 'magnet[ei]|calamit[ae]'], ['🪜', 'scal[ae]'], ['🪓', 'ascia|accetta'], ['🧯', 'estintor[ei]'],
    ],
  };
  const words = Object.fromEntries(Object.entries(TABLE).map(([k, t]) => [k, R.compile(t)]));
  // «Mezza dozzina di uova» sono uova, «bevanda al limone» non è un limone
  const FLAVOUR = new Set('al allo alla all ai agli alle con per senza gusto sapore aroma'.split(' '));

  // Prima le parole della sua categoria, poi le altre tranne il cibo (un dentifricio può stare in Farmaci), infine l'emoji di categoria.
  // Il cibo guarda solo le sue: una crema pasticcera non è una pomata
  function of({ name, kind }) {
    const k = Object.hasOwn(L.KINDS, kind) ? kind : 'food';
    if (k !== 'med' && R.isPet(name)) return '🐾';
    for (const t of k === 'food' ? [k] : [k, ...['med', 'home', 'fix'].filter(x => x !== k)]) {
      const hit = R.first(name, words[t], FLAVOUR);
      if (hit !== null) return hit || L.KINDS[k].icon;
    }
    return L.KINDS[k].icon;
  }
  return { FOODS, of };
})();
if (typeof module !== 'undefined') module.exports = Emoji;
