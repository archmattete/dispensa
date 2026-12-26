const test = require('node:test'), assert = require('node:assert');
const R = require('../recipes.js');
const now = '2027-01-10';
const f = (id, name, expiry, more) => ({ id, name, kind: 'food', qty: 1, expiry, place: '', ...more });

test('riconosce gli alimenti dal nome', () => {
  const ok = { 'Latte intero': 'latte', 'Petto di pollo': 'pollo', 'Filetti di merluzzo': 'pesce', 'Yogurt alla fragola · Müller': 'yogurt', "Pasta all'uovo": 'pasta', 'Pasta sfoglia': 'sfoglia',
    'Pane grattugiato': 'pangrattato', 'Barilla Spaghetti n. 5': 'pasta', 'Fior di latte': 'mozzarella', 'Passata di pomodoro': 'passata', 'UOVA fresche': 'uova', "Pasta d'acciughe": 'acciughe',
    'Bistecca': 'carne', 'Salsicce': 'carne', 'Pesche': 'frutta', 'Arancia': 'agrumi', 'Arance': 'agrumi', 'Formaggio': 'formaggio', 'Finocchi': 'verdure', 'Purè di patate': null };
  for (const [n, id] of Object.entries(ok)) assert.equal(R.foodOf(n), id, n);
});
test('non scambia per ingrediente un prodotto che lo contiene', () => {
  for (const n of ['Biscotti al latte', 'Latte di cocco', 'Burro di arachidi', 'Succo di mela', 'Aceto di mele', 'Uovo di Pasqua', 'Ravioli ricotta e spinaci', 'Crocchette gatto pollo', 'Tè al limone', 'Miele'])
    assert.equal(R.foodOf(n), null, n);
});
test('in scadenza: da oggi al limite, solo cibo, mai gli scaduti', () => {
  const l = [f('a', 'Latte', '2027-01-17'), f('b', 'Pane', now), f('c', 'Uova', '2027-01-09'), f('d', 'Riso', '2027-01-18'), f('e', 'Burro', null), f('m', 'Sciroppo', now, { kind: 'med' })];
  assert.deepEqual(R.expiring(l, 7, now).map(x => x.id), ['b', 'a']);
  assert.deepEqual(R.expired(l, now).map(x => x.id), ['c']);
  for (const r of R.ideas(l, 7, now)) assert.ok(r.slots.every(s => s.item?.id !== 'c'), r.name);
});
test('conta la durata da aperto', () => {
  assert.equal(R.expiring([f('a', 'Latte', '2027-03-01', { opened: '2027-01-09', afterOpen: 3 })], 7, now).length, 1);
});
test('prima le ricette che usano più cibi in scadenza e a cui manca meno', () => {
  const r = R.ideas([f('a', 'Zucchine', '2027-01-11'), f('b', 'Uova', '2027-01-12'), f('c', 'Parmigiano', '2027-06-01')], 7, now);
  assert.equal(r[0].name, 'Frittata al forno con verdure');
  assert.deepEqual([r[0].uses, r[0].missing], [2, 0]);
  assert.ok(R.ideas([f('c', 'Parmigiano', '2027-06-01')], 7, now).length === 0);
});
test('scegliendo un cibo, ogni ricetta usa proprio quello', () => {
  const l = [f('a', 'Zucchine', '2027-01-11'), f('b', 'Carote', '2027-01-12')];
  const r = R.ideas(l, 7, now, 'b');
  assert.ok(r.length && r.every(x => x.slots.some(s => s.item?.id === 'b')));
});
test('ogni alimento ha almeno una ricetta e ogni ricetta usa alimenti esistenti', () => {
  const used = new Set(R.BOOK.flatMap(r => r.need.flatMap(n => n[0].split('|'))));
  assert.deepEqual([...used].filter(x => !R.FOODS[x]), []);
  assert.deepEqual(Object.keys(R.FOODS).filter(x => !used.has(x)), []);
});
test('niente consiglio di congelare quello che è già in freezer', () => {
  assert.ok(R.tip(f('a', 'Pane', now)).freeze);
  assert.equal(R.tip(f('a', 'Pane', now, { place: 'Freezer' })).freeze, '');
  assert.equal(R.tip(f('a', 'Prodotto misterioso', now)), null);
});
