'use strict';

/* Regole dell'app, senza schermo né memoria: si provano con `node --test`. */
const Logic = (() => {
  const DAY = 86400000;
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => iso(new Date());
  const toUTC = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const addDays = (s, n) => new Date(toUTC(s) + n * DAY).toISOString().slice(0, 10);
  const diff = (from, to) => Math.round((toUTC(to) - toUTC(from)) / DAY);
  const isDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(toUTC(s)) && new Date(toUTC(s)).toISOString().slice(0, 10) === s;
  // "2027-03" → ultimo giorno del mese: sulle confezioni con solo mese/anno vale fino a quel giorno
  const endOfMonth = ym => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); };

  // Da aperto scade prima: conta la data più vicina tra quella stampata e apertura + giorni
  function due(it) {
    const open = it.opened && it.afterOpen ? addDays(it.opened, it.afterOpen) : null;
    if (it.expiry && open) return open < it.expiry ? open : it.expiry;
    return it.expiry || open;
  }
  // La data che conta è una stima accettata dalla persona (fresh.js per i freschi, opened.js per la durata da aperto), non una scadenza stampata
  const isGuess = it => { const d = due(it); return !!d && !!(d === it.expiry ? it.guess : it.openGuess); };

  // food = cibo, med = farmaci e materiale da medicazione (cerotti, disinfettanti, termometro), home = consumabili per la casa,
  // fix = manutenzione (attrezzi, colle, feltrini); home e fix di solito sono senza scadenza
  const KINDS = { food: { label: 'Cibo', icon: '🥫' }, med: { label: 'Farmaci', icon: '💊' }, home: { label: 'Consumabili', icon: '🧻' }, fix: { label: 'Manutenzione', icon: '🔧' } };
  const kindOf = k => Object.hasOwn(KINDS, k) ? k : 'food';

  const GROUPS = [
    ['expired', 'Scaduti'], ['week', 'Entro 7 giorni'], ['month', 'Entro 30 giorni'], ['later', 'Più avanti'], ['none', 'Senza scadenza'],
  ];
  function group(it, now = today()) {
    const d = due(it);
    if (!d) return 'none';
    const n = diff(now, d);
    return n < 0 ? 'expired' : n <= 7 ? 'week' : n <= 30 ? 'month' : 'later';
  }
  const when = (it, now = today()) => { const d = due(it); return d ? since(d, now) : ''; };
  // Distanza da oggi a parole: «oggi», «da 3 giorni», «tra 2 mesi»
  function since(d, now = today()) {
    const n = diff(now, d);
    if (n === 0) return 'oggi';
    if (n === 1) return 'domani';
    if (n === -1) return 'ieri';
    const a = Math.abs(n);
    const t = a < 60 ? `${a} giorni` : a < 730 ? `${Math.round(a / 30.4)} mesi` : `${Math.floor(a / 365)} anni`;
    return n < 0 ? `da ${t}` : `tra ${t}`;
  }

  // Apre una confezione: se ce ne sono altre uguali, quella aperta diventa una voce a parte.
  // Con all = true il numero indica i pezzi di una sola confezione (6 uova): si apre tutta e il numero resta.
  // `more`: altri dati della confezione aperta (durata da aperto)
  function open(items, id, newId, now = today(), all = false, more = {}) {
    const it = items.find(x => x.id === id);
    if (!it) return items;
    if (all || it.qty <= 1) return items.map(x => x.id === id ? { ...x, ...more, opened: now } : x);
    return items.flatMap(x => x.id === id ? [{ ...x, qty: x.qty - 1 }, { ...x, id: newId, qty: 1, ...more, opened: now }] : [x]);
  }
  function take(items, id, n = 1) {
    return items.flatMap(x => x.id !== id ? [x] : x.qty - n > 0 ? [{ ...x, qty: x.qty - n }] : []);
  }

  const MAX_QTY = 999;
  const add = (items, id) => items.map(x => x.id === id ? { ...x, qty: Math.min(MAX_QTY, x.qty + 1) } : x);

  // Conta da una foto: un tocco mette un segno, un tocco su un segno lo toglie, o lo passa al tipo scelto (t) se era di un altro.
  // Le misure sono in pixel dello schermo
  function mark(marks, x, y, t = 0, reach = 22) {
    const d = m => Math.hypot(m.x - x, m.y - y);
    const near = marks.reduce((a, m) => d(m) <= reach && (!a || d(m) < d(a)) ? m : a, null);
    if (near) return near.t === t ? marks.filter(m => m !== near) : marks.map(m => m === near ? { ...m, t } : m);
    return marks.length < MAX_QTY ? [...marks, { x, y, t }] : marks;
  }

  // Storico: pezzi uguali segnati di seguito nello stesso giorno fanno una riga sola, con il numero
  const count = x => Math.max(1, Math.floor(Number(x.qty)) || 1);
  function record(log, entry) {
    const [last, ...rest] = log;
    const same = last && ['name', 'kind', 'code', 'place', 'afterOpen', 'how', 'date'].every(k => last[k] === entry[k]);
    return same ? [{ ...last, qty: count(last) + count(entry) }, ...rest] : [entry, ...log];
  }

  /* DataMatrix delle confezioni di farmaci (GS1): 01 = codice prodotto, 17 = scadenza AAMMGG, 10 = lotto */
  function parseGS1(raw) {
    let s = String(raw).replace(/^\]d2/, '').replace(/^[\x1d\u00e8]/, '');
    const fixed = { '01': 14, '02': 14, 11: 6, 13: 6, 15: 6, 17: 6 };
    const out = {};
    if (!/^(01\d{14}|17\d{6}|10|21)/.test(s)) return null;
    while (s.length > 2) {
      const ai = s.slice(0, 2);
      let v;
      if (fixed[ai]) {
        v = s.slice(2, 2 + fixed[ai]); s = s.slice(2 + fixed[ai]);
        if (v.length !== fixed[ai] || /\D/.test(v)) break;
      } else {
        const e = s.indexOf('\x1d');
        v = s.slice(2, e < 0 ? undefined : e); s = e < 0 ? '' : s.slice(e);
      }
      s = s.replace(/^\x1d/, '');
      if (ai === '01') out.code = v.replace(/^0/, '');
      if (ai === '10') out.lot = v;
      if (ai === '17') {
        const ym = `20${v.slice(0, 2)}-${v.slice(2, 4)}`, d = v.slice(4);
        const date = d === '00' ? endOfMonth(ym) : `${ym}-${d}`;
        if (isDate(date)) out.expiry = date;
      }
    }
    return out.code || out.expiry ? out : null;
  }

  /* Calendario (.ics): un evento per ogni avviso, all'ora scelta. Così il promemoria arriva
     anche nei calendari che ignorano gli allarmi di un file importato. */
  const icsText = s => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
  function fold(line) {
    const enc = new TextEncoder(), out = [];
    let cur = '', len = 0;
    for (const ch of line) {
      const n = enc.encode(ch).length;
      if (len + n > 73) { out.push(cur); cur = ' '; len = 1; }
      cur += ch; len += n;
    }
    return [...out, cur].join('\r\n');
  }
  function reminders(it, prefs, now = new Date()) {
    const d = due(it);
    if (!d) return [];
    const stamp = `${iso(now)}T${pad(now.getHours())}`;
    return [...new Set(prefs[it.kind])].map(n => ({ n, day: addDays(d, -n) }))
      .filter(r => `${r.day}T${pad(prefs.hour)}` > stamp).sort((a, b) => a.day < b.day ? -1 : 1);
  }
  function ics(items, prefs, now = new Date()) {
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dispensa//IT', 'CALSCALE:GREGORIAN'];
    const dts = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    let count = 0;
    for (const it of items) for (const r of reminders(it, prefs, now)) {
      count++;
      const w = (r.n === 0 ? 'scade oggi' : r.n === 1 ? 'scade domani' : `scade tra ${r.n} giorni`) + (isGuess(it) ? ' (data stimata)' : '');
      const day = r.day.replace(/-/g, '');
      L.push('BEGIN:VEVENT', `UID:${it.id}-${r.n}@dispensa`, `DTSTAMP:${dts}`,
        `DTSTART:${day}T${pad(prefs.hour)}0000`, `DTEND:${day}T${pad(prefs.hour)}1500`,
        `SUMMARY:${icsText(`${KINDS[it.kind].icon} ${it.name}: ${w}`)}`,
        `DESCRIPTION:${icsText([it.qty > 1 ? `Quantità: ${it.qty}` : '', it.place ? `Dove: ${it.place}` : '', it.note].filter(Boolean).join('\n'))}`,
        'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Dispensa', 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT');
    }
    L.push('END:VCALENDAR');
    return { text: L.map(fold).join('\r\n') + '\r\n', count };
  }

  // Ripulisce una voce letta da un backup; null se non è utilizzabile
  function clean(x) {
    if (!x || typeof x.name !== 'string' || !x.name.trim() || !x.id) return null;
    const str = v => typeof v === 'string' ? v : '';
    return {
      id: String(x.id), name: x.name.trim(), kind: kindOf(x.kind), place: str(x.place), code: str(x.code), note: str(x.note),
      qty: Math.max(1, Math.floor(Number(x.qty)) || 1), expiry: isDate(x.expiry) ? x.expiry : null, opened: isDate(x.opened) ? x.opened : null,
      afterOpen: Math.min(3650, Math.max(0, Math.floor(Number(x.afterOpen)) || 0)) || null,
      guess: x.guess === true && isDate(x.expiry), openGuess: x.openGuess === true && Number(x.afterOpen) >= 1,
    };
  }

  return { today, addDays, diff, isDate, endOfMonth, due, isGuess, KINDS, GROUPS, group, when, since, open, take, add, mark, MAX_QTY, count, record, parseGS1, reminders, ics, clean };
})();
if (typeof module !== 'undefined') module.exports = Logic;
