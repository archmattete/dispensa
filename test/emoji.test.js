const test = require('node:test'), assert = require('node:assert');
const E = require('../emoji.js'), R = require('../recipes.js');
const all = (kind, o) => { for (const [name, e] of Object.entries(o)) assert.equal(E.of({ name, kind }), e, name); };

test('emoji: cibo dal nome', () => all('food', {
  'Uova': '🥚', 'Uova fresche · Coop': '🥚', '6 uova': '🥚', 'Mezza dozzina di uova': '🥚', 'Latte intero': '🥛', 'Petto di pollo': '🍗', 'Mele': '🍎', 'Pere': '🍐', 'Pesche': '🍑', 'Limoni': '🍋', 'Arance': '🍊',
  'Barilla Spaghetti n. 5': '🍝', 'Tè verde': '🍵', 'Caffè': '☕', 'Purè di patate': '🥔', 'Zucca': '🎃', 'Gamberetti': '🦐', 'Olio extravergine di oliva': '🫒', 'Passata di pomodoro': '🍅', 'Parmigiano': '🧀',
}));
test('emoji: conta il prodotto, non il gusto o un ingrediente', () => all('food', {
  'Biscotti al latte': '🍪', 'Succo di mela': '🧃', 'Torta di mele': '🍰', 'Yogurt alla fragola': '🥣', "Pasta all'uovo": '🍝', 'Burro di arachidi': '🥜', 'Uovo di Pasqua': '🍫', 'Aceto di mele': '🥫', 'Integratore al limone': '🥫', 'Crema pasticcera': '🥫', 'Crocchette gatto pollo': '🐾',
}));
test('emoji: farmaci, consumabili e manutenzione', () => {
  all('med', { 'Cerotti': '🩹', 'Termometro': '🌡️', 'Acqua ossigenata': '🧴', 'Tachipirina 1000': '💊', 'Dentifricio': '🪥', 'Collirio': '💧' });
  all('home', { 'Batterie AA': '🔋', 'Carta igienica': '🧻', 'Detersivo per piatti': '🍽️', 'Detersivo al limone': '🧴', 'Sacchetti per il pane': '🗑️' });
  all('fix', { 'Martello': '🔨', 'Viti': '🔩', 'Colla vinilica': '🧴', 'Olio lubrificante': '🛢️', 'Trapano': '🔧' });
});
test('emoji: generica se il nome o la categoria non sono riconosciuti; ogni alimento del ricettario ne ha una', () => {
  assert.equal(E.of({ name: 'Prodotto misterioso', kind: 'food' }), '🥫');
  assert.equal(E.of({ name: 'Boh', kind: 'toString' }), '🥫');
  assert.deepEqual(Object.keys(R.FOODS).filter(id => !E.FOODS[id]), []);
});
