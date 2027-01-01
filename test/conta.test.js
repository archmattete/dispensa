const test = require('node:test'), assert = require('node:assert');
const C = require('../conta.js');
const egg = (x, p = 0.8, more = {}) => ({ k: 186, p, x, y: 0.4, w: 0.1, h: 0.1, ...more });

test('conta i pezzi uguali, una volta sola ciascuno', () => {
  assert.equal(C.pick([egg(0.1), egg(0.3), egg(0.5), egg(0.505, 0.6)]).length, 3);
  assert.equal(C.pick([egg(0.1), egg(0.3, 0.8, { k: 83 }), egg(0.5)]).length, 3, 'stessa misura, classe incerta');
  assert.deepEqual(C.pick([]), []);
});
test('lascia fuori tavolo, ciotola, oggetti diversi e riquadri poco sicuri', () => {
  const r = C.pick([egg(0.1), egg(0.3), egg(0.7, 0.2), { k: 27, p: 0.95, x: 0, y: 0, w: 1, h: 1 }, { k: 9, p: 0.9, x: 0.6, y: 0, w: 0.2, h: 0.9 }]);
  assert.equal(r.length, 2);
  assert.ok(r.every(b => b.k === 186));
});
test('in un cesto pieno la sicurezza è bassa per tutti: si contano lo stesso', () => {
  const orange = (x, p) => egg(x, p, { k: 105 });
  assert.equal(C.pick([orange(0.1, 0.43), orange(0.25, 0.37), orange(0.4, 0.33), orange(0.55, 0.3), orange(0.7, 0.2)]).length, 5);
});
test('il nome scritto dice che cosa contare, quello riconosciuto viene proposto', () => {
  const boxes = [egg(0.1), egg(0.3), egg(0.5), egg(0.7, 0.6, { k: 136, y: 0.1 })];
  assert.equal(C.pick(boxes, C.classOf('Limoni bio')).length, 1);
  assert.equal(C.pick(boxes, C.classOf('Kiwi')).length, 4, 'se non c\'è, conta quello che vede');
  assert.equal(C.classOf('Arance tarocco'), 105);
  assert.equal(C.classOf('Peperoncino'), null);
  assert.deepEqual(C.nameOf([egg(0.1), egg(0.2)]), { name: 'Uova', kind: 'food' });
  assert.equal(C.nameOf([egg(0.1, 0.9, { k: 34 })]).name, '');
});
