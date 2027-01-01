const test = require('node:test'), assert = require('node:assert');
const Fr = require('../fresh.js'), L = require('../logic.js');
const days = (place, o) => { for (const [n, d] of Object.entries(o)) assert.equal(Fr.of(n, place)?.days ?? null, d, `${n} / ${place}`); };

test('freschi: durata in frigo, prudente su carne e pesce', () => days('Frigo', {
  'Zucchine': 4, 'Petto di pollo': 2, 'Carne macinata': 1, 'Macinato di manzo': 1, 'Bistecche': 3, 'Filetti di merluzzo': 1, 'Salmone': 1, 'Prosciutto cotto': 3, 'Uova': 21, 'Uova sode': 7,
  'Pesche': 4, 'Mele': 21, 'Insalata': 3, 'Ricotta': 5, 'Torta salata': 3, 'Cipollotti': 5, 'Cavolo nero': 4, 'Formaggio': 7,
}));
test('freschi: il posto cambia la durata; se manca vale quello abituale', () => {
  days('Freezer', { 'Petto di pollo': 270, 'Pane': 90, 'Zucchine': 240 });
  days('Dispensa', { 'Pane': 3, 'Patate': 30, 'Patate dolci': 14, 'Mele': 10 });
  days('', { 'Pane': 3, 'Zucchine': 4, 'Pomodorini': 4 });
  assert.equal(Fr.of('Pane', '').where, 'room');
  assert.equal(Fr.of('Zucchine', 'Ripiano blu').where, 'fridge');
  assert.deepEqual(Fr.of('Pollo', 'Dispensa'), { days: 0, where: 'room', other: { days: 2, where: 'fridge' } });
});
test('freschi: cotto o avanzato dura come gli avanzi, tagliato dura meno', () => days('Frigo', {
  'Pasta avanzata': 3, 'Patate al forno': 3, 'Riso cotto': 3, 'Pollo arrosto': 3, 'Avanzi di pollo': 3, 'Insalata di riso': 3, 'Ragù fatto in casa': 3, 'Melone tagliato': 3, 'Zucca a pezzi': 3, 'Carote tagliate': 3,
}));
test('freschi: niente stima per confezionati, secchi, conserve e nomi non riconosciuti', () => {
  for (const n of ['Latte', 'Pasta', 'Riso', 'Ceci', 'Tonno', 'Piselli surgelati', 'Funghi secchi', 'Pomodori pelati', 'Pane grattugiato', 'Biscotti al latte', 'Succo di mela', 'Purè di patate', 'Crema di zucchine', 'Patatine', 'Salmone affumicato', 'Uva passa', 'Uovo di Pasqua', 'Aceto di mele', 'Crocchette gatto pollo', 'Farina', 'Boh', ''])
    assert.equal(Fr.of(n, 'Frigo'), null, n);
});
test('data stimata: resta segnata, ma non vale senza data o se conta quella da aperto', () => {
  const it = L.clean({ id: 'z', name: 'Zucchine', kind: 'food', expiry: '2027-01-05', guess: true });
  assert.ok(it.guess && L.isGuess(it));
  assert.equal(L.clean({ ...it, expiry: null }).guess, false);
  assert.equal(L.clean({ ...it, guess: undefined }).guess, false);
  assert.equal(L.isGuess({ ...it, opened: '2027-01-01', afterOpen: 1 }), false);
  assert.match(L.ics([it], { food: [1], hour: 9 }, new Date(2027, 0, 1, 8)).text, /scade domani \(data stimata\)/);
});
