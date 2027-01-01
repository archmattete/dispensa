const test = require('node:test'), assert = require('node:assert');
const O = require('../opened.js'), L = require('../logic.js');

test('da aperto: durata in base al nome', () => {
  for (const [n, d] of Object.entries({
    'Latte': 2, 'Latte fresco intero': 2, 'Latte UHT': 3, 'Latte parzialmente scremato a lunga conservazione': 3, 'Latte di soia': 5, "Bevanda d'avena": 5, 'Bevanda alla mandorla': 5, 'Panna da cucina': 3, 'Yogurt greco': 5,
    'Mozzarella': 3, 'Philadelphia': 5, 'Parmigiano Reggiano': 21, 'Prosciutto cotto': 3, 'Petto di tacchino affettato': 3, 'Passata di pomodoro': 3, 'Passata · Mutti': 3, 'Pesto alla genovese': 3, 'Tonno': 3, 'Ceci in scatola': 3,
    'Brodo di pollo': 1, 'Maionese': 60, 'Succo di mela': 5, 'Marmellata di fragole': 30, 'Salmone affumicato': 2, 'Pesche sciroppate': 2,
  })) assert.equal(O.of(n, 'Frigo')?.days ?? null, d, n);
  assert.match(O.of('Latte').note, /lunga conservazione/);
  assert.equal(O.of('Latte fresco').note, '');
});
test('da aperto: niente stima per altri prodotti, secchi, surgelati e freezer', () => {
  for (const n of ['Biscotti al latte', 'Cioccolato al latte', 'Latte in polvere', 'Latte detergente', 'Panna cotta', 'Ceci', 'Pasta', 'Pasta al tonno', 'Tonno fresco', 'Minestrone surgelato', 'Parmigiano grattugiato', 'Pizza prosciutto', 'Crocchette gatto tonno', 'Boh', ''])
    assert.equal(O.of(n, ''), null, n);
  assert.equal(O.of('Latte', 'Freezer'), null);
});
test('aperto qualche giorno fa: la data parte da lì, resta stima e non supera quella stampata', () => {
  const milk = { id: 'a', name: 'Latte', kind: 'food', qty: 2, expiry: '2027-01-20' };
  const [closed, open] = L.open([milk], 'a', 'b', '2026-12-31', false, { afterOpen: 2, openGuess: true });
  assert.deepEqual([closed.qty, closed.opened, closed.openGuess], [1, undefined, undefined]);
  assert.deepEqual([open.id, open.opened, L.due(open), L.isGuess(open)], ['b', '2026-12-31', '2027-01-02', true]);
  assert.equal(L.isGuess({ ...open, expiry: '2027-01-01' }), false);
  assert.equal(L.isGuess({ ...open, expiry: '2027-01-02' }), false);
  assert.equal(L.isGuess({ ...open, openGuess: false }), false);
  assert.equal(L.clean(open).openGuess, true);
  assert.equal(L.clean({ ...open, afterOpen: null }).openGuess, false);
});
test('aperto da quanto, a parole', () => {
  const s = d => L.since(d, '2027-01-10');
  assert.deepEqual(['2027-01-10', '2027-01-09', '2027-01-07', '2026-10-10', '2027-01-12'].map(s), ['oggi', 'ieri', 'da 3 giorni', 'da 3 mesi', 'tra 2 giorni']);
});
