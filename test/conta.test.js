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
