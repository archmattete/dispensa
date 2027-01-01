const test = require('node:test'), assert = require('node:assert');
const L = require('../logic.js');
const base = { id: 'a', name: 'Latte', kind: 'food', qty: 1, expiry: '2027-01-10' };
const prefs = { food: [7, 1, 0], med: [30, 7, 0], hour: 9 };

test('da aperto vale la data più vicina', () => {
  assert.equal(L.due({ ...base, opened: '2027-01-01', afterOpen: 3 }), '2027-01-04');
  assert.equal(L.due({ ...base, opened: '2027-01-09', afterOpen: 30 }), '2027-01-10');
  assert.equal(L.due({ ...base, expiry: null }), null);
});
test('fine mese, anche bisestile', () => {
  assert.equal(L.endOfMonth('2028-02'), '2028-02-29');
  assert.equal(L.endOfMonth('2027-12'), '2027-12-31');
  assert.equal(L.isDate('2027-02-30'), false);
});
test('gruppi: nel giorno di scadenza non è ancora scaduto', () => {
  assert.equal(L.group(base, '2027-01-10'), 'week');
  assert.equal(L.group(base, '2027-01-11'), 'expired');
  assert.equal(L.group(base, '2027-01-02'), 'month');
  assert.equal(L.when(base, '2027-01-09'), 'domani');
});
test('aprire una di tre confezioni la separa', () => {
  const r = L.open([{ ...base, qty: 3 }], 'a', 'b', '2027-01-01');
  assert.deepEqual(r.map(x => [x.id, x.qty, x.opened]), [['a', 2, undefined], ['b', 1, '2027-01-01']]);
});
test('usare scala la quantità e toglie a zero', () => {
  assert.equal(L.take([{ ...base, qty: 2 }], 'a')[0].qty, 1);
  assert.equal(L.take([base], 'a').length, 0);
});
test('DataMatrix dei farmaci', () => {
  assert.deepEqual(L.parseGS1('0108012345678901' + '17280200' + '10AB12\x1d21XYZ'), { code: '8012345678901', expiry: '2028-02-29', lot: 'AB12' });
  assert.deepEqual(L.parseGS1(']d2010801234567890121S1\x1d1728063010L'), { code: '8012345678901', expiry: '2028-06-30', lot: 'L' });
  assert.equal(L.parseGS1('8012345678901'), null);
});
test('calendario: salta gli avvisi passati e rispetta il formato', () => {
  const now = new Date(2027, 0, 5, 12);
  const { text, count } = L.ics([{ ...base, name: 'Latte, intero; ' + 'è'.repeat(80) }], prefs, now);
  assert.equal(count, 2);
  assert.match(text, /DTSTART:20270109T090000\r\n/);
  assert.match(text, /Latte\\, intero\\;/);
  for (const l of text.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75);
});
test('backup: scarta le voci rotte, corregge i numeri', () => {
  assert.equal(L.clean({ id: 1 }), null);
  assert.equal(L.clean({ ...base, qty: -4, expiry: 'boh' }).qty, 1);
  assert.equal(L.clean({ ...base, expiry: 'boh' }).expiry, null);
});
test('consumabili: categoria conservata, senza scadenza e con avvisi propri', () => {
  const pile = L.clean({ id: 'p', name: 'Batterie AA', kind: 'home', qty: 8 });
  assert.equal(pile.kind, 'home');
  assert.equal(L.group(pile), 'none');
  assert.equal(L.clean({ ...base, kind: 'toString' }).kind, 'food');
  const now = new Date(2026, 11, 26, 10), p = { ...prefs, home: [30] };
  assert.equal(L.ics([pile], p, now).count, 0);
  const r = L.ics([{ ...pile, expiry: '2028-03-31' }], p, now);
  assert.equal(r.count, 1);
  assert.match(r.text, /🧻 Batterie AA: scade tra 30 giorni/);
});
test('farmaci: cerotti e termometro senza scadenza, disinfettante con scadenza lontana', () => {
  const now = new Date(2026, 11, 26, 10), day = '2026-12-26', p = { ...prefs, med: [30] };
  const term = L.clean({ id: 't', name: 'Termometro', kind: 'med' });
  assert.equal(term.kind, 'med');
  assert.equal(L.group(term, day), 'none');
  const dis = L.clean({ id: 'd', name: 'Disinfettante', kind: 'med', expiry: '2029-12-31' });
  assert.equal(L.group(dis, day), 'later');
  assert.equal(L.ics([term, dis], p, now).count, 1);
});
test('manutenzione: categoria conservata, attrezzi senza scadenza e colle con avviso', () => {
  const now = new Date(2026, 11, 26, 10), p = { ...prefs, fix: [30] };
  const tool = L.clean({ id: 'm', name: 'Martello', kind: 'fix' });
  assert.equal(tool.kind, 'fix');
  assert.equal(L.group(tool), 'none');
  const r = L.ics([tool, L.clean({ id: 'c', name: 'Silicone', kind: 'fix', expiry: '2027-12-31' })], p, now);
  assert.equal(r.count, 1);
  assert.match(r.text, /🔧 Silicone: scade tra 30 giorni/);
});

test('contatore: 6 uova, tre usate, ne restano 3', () => {
  let r = [{ ...base, name: 'Uova', qty: 6 }];
  for (let i = 0; i < 3; i++) r = L.take(r, 'a');
  assert.equal(r[0].qty, 3);
  assert.equal(L.add(r, 'a')[0].qty, 4);
  assert.equal(L.add([{ ...base, qty: L.MAX_QTY }], 'a')[0].qty, L.MAX_QTY);
});
test('aprire la confezione che contiene tutti i pezzi non la divide', () => {
  const r = L.open([{ ...base, qty: 6 }], 'a', 'b', '2027-01-01', true);
  assert.deepEqual(r.map(x => [x.id, x.qty, x.opened]), [['a', 6, '2027-01-01']]);
});
test('storico: pezzi uguali dello stesso giorno in una riga', () => {
  const e = { id: '1', name: 'Uova', kind: 'food', code: '', place: '', afterOpen: null, qty: 1, how: 'used', date: '2027-01-01' };
  const log = L.record(L.record([], e), { ...e, id: '2' });
  assert.deepEqual(log.map(x => [x.id, x.qty]), [['1', 2]]);
  assert.equal(L.record(log, { ...e, how: 'tossed' }).length, 2);
  assert.equal(L.record(log, { ...e, date: '2027-01-02' }).length, 2);
  assert.equal(L.count({}), 1);
});

test('conta da una foto: un tocco segna, un tocco sul segno lo toglie', () => {
  let m = L.mark([], 50, 50);
  m = L.mark(m, 120, 50);
  m = L.mark(m, 90, 50);
  assert.equal(m.length, 3);
  assert.deepEqual(L.mark(m, 100, 50), [{ x: 50, y: 50, t: 0 }, { x: 120, y: 50, t: 0 }]);   // toglie il più vicino, non il primo
  assert.equal(L.mark(m, 200, 200).length, 4);
  const full = Array.from({ length: L.MAX_QTY }, (_, i) => ({ x: i * 100, y: 0, t: 0 }));
  assert.equal(L.mark(full, 50, 900).length, L.MAX_QTY);
});

test('conta da una foto: un segno passa da un tipo all\'altro', () => {
  let m = L.mark(L.mark([], 50, 50), 120, 50);
  m = L.mark(m, 120, 50, 1);
  assert.deepEqual(m, [{ x: 50, y: 50, t: 0 }, { x: 120, y: 50, t: 1 }]);
  assert.equal(L.mark(m, 120, 50, 1).length, 1);
});
