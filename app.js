'use strict';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const fmt = d => new Date(d + 'T12:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' });

/* ---------- Dati (localStorage) ---------- */
const KEY = 'dispensa';
const PREFS = { food: [7, 1, 0], med: [30, 7, 0], home: [30], fix: [30], hour: 9 };
const cleanPrefs = p => {
  const days = k => Array.isArray(p?.[k]) ? p[k].filter(n => DAYS.some(d => d[0] === n)) : PREFS[k];
  return { food: days('food'), med: days('med'), home: days('home'), fix: days('fix'), hour: Number.isInteger(p?.hour) && p.hour >= 6 && p.hour <= 22 ? p.hour : PREFS.hour };
};
const DAYS = [[30, '30 giorni prima'], [7, '7 giorni prima'], [3, '3 giorni prima'], [1, 'il giorno prima'], [0, 'il giorno stesso']];
// log: { id, name, kind, code, place, afterOpen, qty, how: 'used' | 'tossed', date }
const cleanState = s => ({
  items: (Array.isArray(s?.items) ? s.items : []).map(Logic.clean).filter(Boolean),
  log: (Array.isArray(s?.log) ? s.log : []).filter(x => x && typeof x.name === 'string' && Logic.isDate(x.date) && ['used', 'tossed'].includes(x.how)),
  prefs: cleanPrefs(s?.prefs),
});
function read() {
  const raw = localStorage.getItem(KEY);
  try { return cleanState(raw ? JSON.parse(raw) : {}); }
  catch { localStorage.setItem(KEY + ':rotto', raw); return cleanState({}); }   // non si perde: resta da parte
}
let state = read();
let kind = '', editing = null, scanned = '';

function save(next) {
  try { localStorage.setItem(KEY, JSON.stringify(next)); }
  catch { toast('Non salvato: memoria del browser piena o bloccata'); return false; }
  state = next;
  render();
  return true;
}

/* ---------- Elenco ---------- */
const usedWord = k => k === 'fix' ? 'Finito' : 'Usato';   // un attrezzo si usa senza consumarlo
function render() {
  const q = $('#q').value.trim().toLowerCase();
  const now = Logic.today();
  const shown = state.items.filter(x => (!kind || x.kind === kind) && (!q || `${x.name} ${x.place} ${x.note}`.toLowerCase().includes(q)))
    .sort((a, b) => (Logic.due(a) || '9999').localeCompare(Logic.due(b) || '9999') || a.name.localeCompare(b.name, 'it'));
  $('#list').innerHTML = Logic.GROUPS.map(([g, title]) => {
    const l = shown.filter(x => Logic.group(x, now) === g);
    return l.length ? `<section class="${g}"><h2>${title} <span>${l.length}</span></h2><ul>${l.map(x => row(x, now)).join('')}</ul></section>` : '';
  }).join('') || (state.items.length
    ? `<p class="empty">${q ? 'Nessun prodotto corrisponde alla ricerca.' : 'Nessun prodotto in questa categoria.'}</p>`
    : '<p class="empty"><b>La dispensa è vuota</b>Aggiungi un prodotto a mano o leggi il codice sulla confezione. Qui vedrai per primo quello che scade prima.</p>');
  const soon = Recipes.expiring(state.items, 7, now).length;
  $('#btn-ideas').hidden = (kind && kind !== 'food') || !state.items.some(x => x.kind === 'food');
  $('#btn-ideas').textContent = soon ? `Ricette per ${soon} ${soon === 1 ? 'cibo' : 'cibi'} in scadenza` : 'Cibi in scadenza e ricette';
  const urgent = state.items.filter(x => ['expired', 'week'].includes(Logic.group(x, now))).length;
  (urgent ? navigator.setAppBadge?.(urgent) : navigator.clearAppBadge?.())?.catch(() => {});
}
const emoji = x => `<span class="emoji" aria-hidden="true">${Emoji.of(x)}</span>`;
function row(x, now) {
  const d = Logic.due(x);
  const info = [Logic.KINDS[x.kind].label, x.place, x.opened ? `aperto ${Logic.since(x.opened, now)}` : ''].filter(Boolean);
  return `<li><button class="item" data-edit="${esc(x.id)}">${emoji(x)}<span class="what"><b>${esc(x.name)}</b><small>${esc(info.join(' · '))}</small></span>
    ${d ? `<span class="when"><b>${Logic.when(x, now)}</b><small>${Logic.isGuess(x) ? `stima ${fmt(d).replace(/ \d{4}$/, '')}` : fmt(d)}</small></span>` : ''}</button>
    <span class="count" role="group" aria-label="Quantità: ${esc(x.name)}"><button data-use="${esc(x.id)}" aria-label="${usedWord(x.kind)} uno: ${esc(x.name)}">−</button><b>${x.qty}</b><button data-plus="${esc(x.id)}" aria-label="Aggiungi uno: ${esc(x.name)}"${x.qty >= Logic.MAX_QTY ? ' disabled' : ''}>+</button></span></li>`;
}

/* ---------- Usato, buttato, aperto ---------- */
function finish(id, how) {
  const it = state.items.find(x => x.id === id), before = state;
  if (!it) return;
  const entry = { id: uid(), name: it.name, kind: it.kind, code: it.code, place: it.place, afterOpen: it.afterOpen, openGuess: it.openGuess, qty: 1, how, date: Logic.today() };
  if (save({ ...state, items: Logic.take(state.items, id), log: Logic.record(state.log, entry).slice(0, 2000) }))
    toast(`${it.name}: ${how === 'used' ? usedWord(it.kind).toLowerCase() : 'buttato'}, ${it.qty > 2 ? `ne restano ${it.qty - 1}` : it.qty === 2 ? 'ne resta 1' : 'era l\'ultimo: tolto dall\'elenco'}`, () => save(before));
}
function addOne(id) {
  const it = state.items.find(x => x.id === id), before = state;
  if (it && save({ ...state, items: Logic.add(state.items, id) })) toast(`${it.name}: ora sono ${it.qty + 1}`, () => save(before));
}
// Il numero può indicare confezioni (3 litri di latte) o pezzi di una sola confezione (6 uova): all'apertura cambia tutto, quindi si chiede
function askOpen(id) {
  const it = state.items.find(x => x.id === id);
  if (it.qty <= 1) return openSince(id);
  $('#open-title').textContent = `${it.name}: cosa hai aperto?`;
  $('#open-one').textContent = `Una confezione delle ${it.qty}`;
  $('#open-all').textContent = `La confezione che contiene tutti i ${it.qty} pezzi`;
  $('#open-one').onclick = () => { $('#dlg-open').close(); openSince(id); };
  $('#open-all').onclick = () => { $('#dlg-open').close(); openSince(id, true); };
  $('#dlg-open').showModal();
}
/* Aperto da quanto: il giorno di apertura e quanti giorni dura da aperto. Per il cibo la durata è proposta da opened.js;
   se resta quella proposta la data è segnata come stima */
const S = $('#f-since').elements;
const lasting = (name, kind, place) => kind === 'food' ? Opened.of(name, place) : null;
let sinceItem = null, sinceAll = false, sinceGuess = null;
function renderSince() {
  const now = Logic.today(), day = S.opened.value, days = Number(S.afterOpen.value) || null, it = sinceItem;
  for (const b of $('#since-days').children) b.setAttribute('aria-pressed', day === Logic.addDays(now, -b.dataset.ago));
  const own = it.afterOpen && !it.openGuess && days === it.afterOpen;
  $('#since-note').textContent = it.kind === 'med' ? 'Per colliri, sciroppi e creme i giorni sono scritti sulla confezione o nel foglietto illustrativo.'
    : own ? 'La durata che avevi indicato per questo prodotto.'
    : sinceGuess && days === sinceGuess.days ? `Stima per il prodotto chiuso bene in frigo. ${sinceGuess.note} Se sulla confezione c'è un altro numero, scrivi quello.`.replace('  ', ' ')
    : sinceGuess ? '' : 'Non ho una stima per questo prodotto: guarda sulla confezione. Se lasci vuoto, vale la scadenza stampata.';
  const open = Logic.isDate(day) && days ? Logic.addDays(day, days) : null, due = Logic.due({ expiry: it.expiry, opened: day, afterOpen: open && days });
  const late = due && due < now;
  $('#since-sum').innerHTML = !due ? '' : `${it.kind === 'food' ? 'Da consumare entro' : 'Da usare entro'}: <b>${fmt(due)}</b> (${Logic.since(due, now).replace(/^da (.+)/, '$1 fa')})${
    open && it.expiry && it.expiry < open ? `<br>Vale la data ${it.guess ? 'già indicata' : 'sulla confezione'}, che arriva prima.` : ''}${late ? '<br>Il tempo consigliato è già passato.' : ''}`;
  $('#since-sum').classList.toggle('late', !!late);
}
function openSince(id, all = false) {
  const it = sinceItem = state.items.find(x => x.id === id);
  sinceAll = all; sinceGuess = lasting(it.name, it.kind, it.place);
  $('#since-title').textContent = `${it.name}: da quanto è aperto?`;
  S.opened.max = Logic.today();
  S.opened.value = (all || it.qty <= 1) && it.opened || Logic.today();
  S.afterOpen.value = it.afterOpen || sinceGuess?.days || '';
  renderSince();
  $('#dlg-since').showModal();
}
$('#since-days').onclick = e => { if (e.target.dataset.ago) { S.opened.value = Logic.addDays(Logic.today(), -e.target.dataset.ago); renderSince(); } };
S.opened.oninput = S.afterOpen.oninput = renderSince;
$('#f-since').onsubmit = e => {
  e.preventDefault();
  const it = sinceItem, before = state, day = S.opened.value, afterOpen = Number(S.afterOpen.value) || null;
  const openGuess = !!afterOpen && (it.afterOpen === afterOpen ? !!it.openGuess : afterOpen === sinceGuess?.days);
  $('#dlg-since').close();
  if (save({ ...state, items: Logic.open(state.items, it.id, uid(), day, sinceAll, { afterOpen, openGuess }) })) {
    const d = Logic.due({ ...it, opened: day, afterOpen });
    toast(`${it.name}: aperto ${Logic.since(day)}${d ? `, ${it.kind === 'food' ? 'da consumare' : 'da usare'} entro il ${fmt(d)}` : ''}`, () => save(before));
  }
};

/* ---------- Scheda ---------- */
const F = $('#f-item').elements;
function monthMode(on) { F.monthOnly.checked = on; F.expiry.hidden = on; F.month.hidden = !on; F.expiry.disabled = on; F.month.disabled = !on; }
const NAMES = {
  med: ['Cerotti', 'Garze sterili', 'Bende', 'Cerotto a nastro', 'Cotone', 'Disinfettante', 'Acqua ossigenata', 'Soluzione fisiologica', 'Ghiaccio istantaneo', 'Guanti monouso', 'Mascherine', 'Termometro', 'Misuratore di pressione'],
  fix: ['Colla vinilica', 'Colla istantanea', 'Colla epossidica', 'Silicone', 'Stucco', 'Vernice', 'Nastro isolante', 'Nastro biadesivo', 'Feltrini', 'Viti', 'Tasselli', 'Chiodi', 'Carta vetrata', 'Lubrificante spray', 'Martello', 'Cacciavite', 'Pinza', 'Chiavi a brugola', 'Metro', 'Trapano', 'Punte da trapano'],
};
const KIND_NOTES = {
  med: 'Medicinali, ma anche cerotti, garze, disinfettanti, termometro. Se non c\'è una scadenza, lascia vuoto.',
  fix: 'Attrezzi, colle, feltrini, viti, vernici. Se non c\'è una scadenza, lascia vuoto.',
};
function kindHint() {
  const k = F.kind.value;
  $('#expiry-label').textContent = k === 'food' ? 'Scadenza' : 'Scadenza (se c\'è)';
  $('#kind-note').textContent = KIND_NOTES[k] || '';
  $('#kind-note').hidden = !KIND_NOTES[k];
  $('[data-act=use]').textContent = usedWord(k);
  $('#names').innerHTML = (NAMES[k] || []).map(n => `<option value="${n}">`).join('');
}
/* Data stimata per i prodotti freschi (fresh.js). Si propone solo se la scadenza è vuota; `guessed` = nel campo c'è la stima.
   In un prodotto nuovo la stima accettata segue nome e posto; in uno già salvato, se cambia posto (dal frigo al freezer) si propone la nuova. */
let guessed = false, guessWhere = null;
function guessHint() {
  const box = $('#guess'), p = box.querySelector('p'), ok = $('#guess-ok');
  const g = F.kind.value === 'food' ? Fresh.of(F.name.value, F.place.value) : null;
  if (guessed && !editing) {
    guessed = !!g?.days;
    F.expiry.value = guessed ? Logic.addDays(Logic.today(), g.days) : '';
  }
  const moved = guessed && editing && g && g.where !== guessWhere;
  const empty = !(F.monthOnly.checked ? F.month.value : F.expiry.value);
  $('#expiry-label').textContent = guessed ? 'Scadenza (stima)' : F.kind.value === 'food' ? 'Scadenza' : 'Scadenza (se c\'è)';
  ok.hidden = !(g?.days && (empty || moved));
  box.hidden = !(guessed || (g && empty));
  if (box.hidden) return;
  const lasts = x => `${Fresh.WHERE[x.where]} dura circa ${Fresh.span(x.days)}`;
  p.textContent = !ok.hidden ? `${moved ? 'Hai cambiato posto?' : 'Senza scadenza stampata?'} Di solito ${lasts(g)}: da oggi, fino al ${fmt(Logic.addDays(Logic.today(), g.days))}.`
    : guessed && !moved ? 'Data stimata, non stampata: controlla sempre il prodotto prima di mangiarlo. Se sulla confezione c\'è una data, scrivi quella.'
    : `Non ho una stima per questo prodotto ${Fresh.WHERE[g.where]}. Di solito ${lasts(g.other)}.`;
}
$('#guess-ok').onclick = () => {
  const g = Fresh.of(F.name.value, F.place.value);
  monthMode(false);
  F.expiry.value = Logic.addDays(Logic.today(), g.days);
  if (!F.place.value.trim()) F.place.value = Fresh.PLACE[g.where];
  guessed = true; guessWhere = g.where;
  guessHint();
  F.expiry.focus({ preventScroll: true });   // il pulsante è sparito
};
/* Durata da aperto nella scheda: si propone quando c'è il giorno di apertura e manca la durata. `openGuessed` = nel campo c'è la stima */
let openGuessed = false;
function openHint() {
  const g = lasting(F.name.value, F.kind.value, F.place.value), day = F.opened.value, ask = g && !F.afterOpen.value;
  const show = Logic.isDate(day) && (ask || openGuessed);
  $('#lasts').hidden = !show;
  $('#lasts-ok').hidden = !ask;
  if (!show) return;
  const until = fmt(Logic.addDays(day, g && ask ? g.days : Number(F.afterOpen.value)));
  $('#lasts p').textContent = ask ? `Da aperto, in frigo, di solito dura circa ${Fresh.span(g.days)}: fino al ${until}. ${g.note}`.trim()
    : `Durata stimata: fino al ${until}. Se sulla confezione c'è un altro numero, scrivi quello.`;
}
$('#lasts-ok').onclick = () => {
  F.afterOpen.value = lasting(F.name.value, F.kind.value, F.place.value).days;
  openGuessed = true;
  openHint();
  F.afterOpen.focus({ preventScroll: true });   // il pulsante è sparito
};
F.opened.oninput = openHint;
F.afterOpen.oninput = () => { openGuessed = false; openHint(); };
F.name.oninput = F.place.oninput = () => {
  guessHint();
  if (openGuessed && !editing) {                // prodotto nuovo: la stima segue il nome
    const g = lasting(F.name.value, F.kind.value, F.place.value);
    openGuessed = !!g; F.afterOpen.value = g?.days ?? '';
  }
  openHint();
};
F.expiry.oninput = F.month.oninput = () => { guessed = false; guessHint(); };

function openItem(it, preset = {}, msg = '') {
  editing = it?.id || null;
  const v = { kind: kind || 'food', qty: 1, ...preset, ...it };
  scanned = v.code || '';
  more = []; renderMore();
  $('#f-item').reset();
  F.kind.value = v.kind;
  kindHint();
  for (const k of ['name', 'expiry', 'qty', 'place', 'opened', 'afterOpen', 'note']) F[k].value = v[k] ?? '';
  F.month.value = v.expiry ? v.expiry.slice(0, 7) : '';
  monthMode(false);
  guessed = !!v.guess; guessWhere = Fresh.of(v.name || '', v.place)?.where;
  guessHint();
  openGuessed = !!v.openGuess;
  openHint();
  $('#item-title').textContent = it ? 'Modifica' : 'Aggiungi';
  $('#item-acts').hidden = $('#item-del').hidden = !it;
  $('#item-msg').textContent = msg; $('#item-msg').hidden = !msg;
  $('#places').innerHTML = [...new Set(['Frigo', 'Freezer', 'Dispensa', 'Armadietto dei farmaci', 'Bagno', 'Ripostiglio', 'Cassetta degli attrezzi', ...state.items.map(x => x.place).filter(Boolean)])].map(p => `<option value="${esc(p)}">`).join('');
  $('#dlg-item').showModal();
}
for (const r of F.kind) r.onchange = () => { kindHint(); guessHint(); openHint(); };
F.monthOnly.onchange = () => {
  const on = F.monthOnly.checked;
  if (guessed) { guessed = false; F.expiry.value = F.month.value = ''; }   // si sta leggendo la confezione: la stima non serve più
  if (on && F.expiry.value) F.month.value = F.expiry.value.slice(0, 7);
  if (!on && /^\d{4}-\d\d$/.test(F.month.value)) F.expiry.value = Logic.endOfMonth(F.month.value);
  monthMode(on);
  guessHint();
};
$('#f-item').onsubmit = e => {
  e.preventDefault();
  const name = F.name.value.trim();
  if (!name) { F.name.value = ''; F.name.reportValidity(); return; }
  const expiry = F.monthOnly.checked ? (F.month.value ? Logic.endOfMonth(F.month.value) : null) : F.expiry.value;
  const it = Logic.clean({ id: editing || uid(), name, kind: F.kind.value, qty: F.qty.value, expiry, place: F.place.value.trim(), opened: F.opened.value, afterOpen: F.afterOpen.value, note: F.note.value.trim(), code: scanned, guess: guessed, openGuess: openGuessed });
  // gli altri tipi della foto: stesso posto e stessa scadenza (se è una stima, ognuno la sua), ma non codice, apertura e note
  const others = more.map(x => {
    const days = it.guess && Fresh.of(x.name, it.place)?.days;
    return Logic.clean({ id: uid(), ...x, kind: it.kind, place: it.place, expiry: !it.guess ? it.expiry : days ? Logic.addDays(Logic.today(), days) : null, guess: !!days });
  });
  if (save({ ...state, items: [...(editing ? state.items.map(x => x.id === editing ? it : x) : [...state.items, it]), ...others] })) {
    $('#dlg-item').close();
    toast(others.length ? `Salvati ${others.length + 1} prodotti` : editing ? 'Modifiche salvate' : `${Emoji.of(it)} ${it.name} aggiunto`);
    navigator.storage?.persist?.().catch(() => {});
  }
};
$('#item-acts').onclick = e => {
  const a = e.target.dataset.act;
  if (!a) return;
  $('#dlg-item').close();
  if (a === 'open') askOpen(editing); else finish(editing, a === 'use' ? 'used' : 'tossed');
};
$('#item-del').onclick = () => {
  const before = state, it = state.items.find(x => x.id === editing);
  $('#dlg-item').close();
  if (save({ ...state, items: state.items.filter(x => x.id !== editing) })) toast(`${it.name} eliminato`, () => save(before));
};

/* ---------- Riconosci e conta da una foto ----------
   I pezzi riconosciuti (conta.js) diventano segni, che si correggono con un tocco. Nella stessa foto possono esserci più tipi:
   il primo riempie la scheda, gli altri (more) si aggiungono salvando.
   La foto resta in memoria finché la finestra è aperta: non si salva e non si invia. */
const MAX_TYPES = 5;
let marks = [], types = [], type = 0, more = [], photoId = 0, photoMsg = '', photoKind = '';
const perType = () => types.map((name, t) => ({ name: name.trim(), t, qty: marks.filter(m => m.t === t).length })).filter(x => x.qty);
function renderMarks() {
  const c = $('#photo'), seen = {}, used = perType(), nameless = used.length > 1 && used.some(x => !x.name);
  $('#photo-marks').innerHTML = marks.map(m => `<i data-t="${m.t}" style="left:${m.x / c.clientWidth * 100}%;top:${m.y / c.clientHeight * 100}%">${seen[m.t] = (seen[m.t] || 0) + 1}</i>`).join('');
  $('#photo-types').innerHTML = types.map((name, t) => `<button type="button" class="chip" data-type="${t}" aria-pressed="${t === type}"><b><i data-t="${t}"></i>${esc(name.trim() || `Tipo ${t + 1}`)}: ${seen[t] || 0}</b></button>`).join('')
    + (types.length < MAX_TYPES ? '<button type="button" class="chip" data-new>+ Altro tipo</button>' : '');
  $('#photo-hint').hidden = !type || !!seen[type];
  $('#photo-sum').innerHTML = [photoMsg, nameless ? 'Scrivi il nome di ogni tipo.' : marks.length ? `Segnati: <b>${marks.length}</b>` : ''].filter(Boolean).join('<br>');
  $('#photo-ok').textContent = used.length > 1 ? `Usa ${used.length} tipi` : marks.length ? `Usa ${marks.length}` : 'Usa';
  $('#photo-clear').disabled = !marks.length;
  $('#photo-ok').disabled = !marks.length || nameless;
}
function chooseType(t) { type = t; $('#photo-name').value = types[t]; renderMarks(); }
function renderMore() {
  $('#item-more').textContent = more.length ? `Salvando aggiungi anche: ${more.map(x => `${x.name} (${x.qty})`).join(', ')}. Avranno lo stesso posto e la stessa scadenza. Se la scadenza è stimata, ognuno avrà la sua stima.` : '';
  $('#item-more').hidden = !more.length;
}
$('#photo-file').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  let bmp;
  try { bmp = await createImageBitmap(f, { imageOrientation: 'from-image' }); }
  catch { toast('Non riesco ad aprire questa foto: prova con un\'altra'); return; }
  const c = $('#photo'), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  const given = F.name.value.trim(), id = ++photoId;
  marks = []; types = [given]; photoKind = '';
  photoMsg = 'Guardo la foto… La prima volta scarico circa 36 MB.';
  $('#dlg-photo').showModal();
  chooseType(0);
  let found = null;
  try { found = await Conta.find(c, given); } catch { /* sotto */ }
  if (id !== photoId) return;                      // finestra chiusa o altra foto
  photoMsg = !found ? 'Non riesco a contare da solo (sei offline?): tocca tu ogni pezzo.'
    : !found.points.length ? 'Non ho riconosciuto i pezzi: toccali tu.' : '';
  if (found?.points.length) {
    // chi ha già cominciato a toccare non perde i suoi segni
    const auto = found.points.map(p => ({ x: p.x * c.clientWidth, y: p.y * c.clientHeight, t: 0 }));
    marks = [...marks, ...auto.filter(a => marks.every(m => Math.hypot(m.x - a.x, m.y - a.y) > 30))];
    if (!types[0].trim() && found.name) {
      types[0] = found.name; photoKind = found.kind;
      if (type === 0) $('#photo-name').value = found.name;
    }
  }
  renderMarks();
};
$('#photo').onclick = e => { marks = Logic.mark(marks, e.offsetX, e.offsetY, type); renderMarks(); };
$('#photo-name').oninput = e => { types[type] = e.target.value; if (type === 0) photoKind = ''; renderMarks(); };
$('#photo-types').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  if ('new' in b.dataset) { types.push(''); chooseType(types.length - 1); $('#photo-name').focus(); }
  else chooseType(Number(b.dataset.type));
};
$('#photo-clear').onclick = () => { marks = []; renderMarks(); };
$('#photo-ok').onclick = () => {
  const [first, ...rest] = perType();
  F.qty.value = first.qty;
  if (first.name) F.name.value = first.name;
  if (photoKind && !editing && first.t === 0) { F.kind.value = photoKind; kindHint(); }
  F.name.oninput();                                // le stime seguono il nome
  more = rest.map(({ name, qty }) => ({ name, qty }));
  renderMore();
  $('#dlg-photo').close();
};
$('#dlg-photo').onclose = () => { photoId++; marks = []; $('#photo').width = $('#photo').height = 1; };
// se il telefono ruota cambia la misura della foto: i segni restano sui pezzi
let photoW = 0;
new ResizeObserver(([x]) => {
  const w = x.contentRect.width;
  if (w && photoW && marks.length) marks = marks.map(m => ({ ...m, x: m.x * w / photoW, y: m.y * w / photoW }));
  if (w) photoW = w;
}).observe($('#photo'));

/* ---------- Lettura del codice ----------
   Prima si guarda tra i prodotti già inseriti, poi (solo per il cibo) su Open Food Facts. */
async function lookupFood(code) {
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}?fields=product_name,product_name_it,brands`, { signal: AbortSignal.timeout(8000), credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const p = (await r.json()).product;
  const name = p?.product_name_it || p?.product_name;
  return name ? [name, p.brands?.split(',')[0].trim()].filter(Boolean).join(' · ').slice(0, 120) : null;
}
async function gotCode(raw) {
  const gs = Logic.parseGS1(raw), code = gs?.code || raw;
  const preset = { code, expiry: gs?.expiry, note: gs?.lot ? `Lotto ${gs.lot}` : '' };
  if (gs) preset.kind = 'med';
  const known = [...state.items].reverse().find(x => x.code === code) || state.log.find(x => x.code === code);
  if (known) return openItem(null, { ...preset, name: known.name, kind: known.kind, place: known.place, afterOpen: known.afterOpen, openGuess: known.openGuess }, 'Prodotto già inserito in passato: controlla la scadenza.');
  if (gs) return openItem(null, preset, `${gs.expiry ? 'Scadenza letta dalla confezione. ' : ''}Scrivi il nome del farmaco: la prossima volta lo ricorderò.`);
  if (!Barcode.validEAN(code)) return openItem(null, preset, 'Codice letto. Scrivi il nome: la prossima volta lo ricorderò.');
  toast('Cerco il prodotto…');
  let msg = 'Prodotto trovato su Open Food Facts: aggiungi la scadenza.';
  try {
    preset.name = await lookupFood(code);
    if (!preset.name) msg = 'Prodotto non trovato. Scrivi il nome: la prossima volta lo ricorderò.';
  } catch { msg = 'Ricerca non riuscita (sei offline?). Scrivi il nome: la prossima volta lo ricorderò.'; }
  $('#toast').hidden = true;
  if (!document.querySelector('dialog[open]')) openItem(null, preset, msg);
}

/* ---------- Cibi in scadenza e ricette ---------- */
let ideaDays = 7, ideaFood = null, ideaAll = false;
function renderIdeas() {
  const now = Logic.today(), foods = Recipes.expiring(state.items, ideaDays, now), old = Recipes.expired(state.items, now);
  if (!foods.some(x => x.id === ideaFood)) ideaFood = null;
  for (const b of $('#idea-days').children) b.setAttribute('aria-pressed', Number(b.dataset.n) === ideaDays);
  const warn = old.length ? `<p class="note"><b>${old.length === 1 ? 'Scaduto, escluso' : 'Scaduti, esclusi'} dalle ricette:</b> ${esc(old.map(x => x.name).join(', '))}. Se sulla confezione c'è «da consumare entro», il prodotto non va mangiato. Con «preferibilmente entro» può essere ancora buono: controllalo prima.${old.some(Logic.isGuess) ? ' Se la data è una stima, frutta, verdura e pane si controllano; carne, pesce e avanzi è meglio buttarli.' : ''}</p>` : '';
  if (!foods.length) {
    $('#ideas').innerHTML = `<p class="empty"><b>Niente in scadenza</b>Nessun cibo scade entro ${ideaDays} giorni.</p>${warn}`;
    return;
  }
  const chip = (id, name, w) => `<button class="chip" data-food="${esc(id)}" aria-pressed="${(ideaFood || '') === id}"><b>${esc(name)}</b>${w ? `<small>${w}</small>` : ''}</button>`;
  const recipes = Recipes.ideas(state.items, ideaDays, now, ideaFood), shown = ideaAll ? recipes : recipes.slice(0, 6);
  $('#ideas').innerHTML = `<div class="chips" role="group" aria-label="Scegli un cibo">${foods.length > 1 ? chip('', 'Tutti', `${foods.length} cibi`) : ''}${foods.map(x => chip(foods.length > 1 ? x.id : '', x.name, Logic.when(x, now))).join('')}</div>
    ${shown.length ? `<h3>Ricette</h3>${shown.map(recipe).join('')}` : ''}
    ${recipes.length > shown.length ? `<button class="btn wide" data-more>Mostra altre ${recipes.length - shown.length}</button>` : ''}
    <h3>Altri utilizzi</h3><ul class="tips">${foods.filter(x => !ideaFood || x.id === ideaFood).map(tipRow).join('')}</ul>${warn}`;
}
function recipe(r) {
  const li = s => s.item ? `<li><b>${esc(s.item.name)}</b>${s.soon ? ' <em>in scadenza</em>' : ''}<small>${s.dose}</small></li>` : `<li class="miss">Manca: ${s.dose}</li>`;
  const names = r.slots.filter(s => s.soon).map(s => s.item.name).join(', ');
  return `<details><summary><b>${r.name}</b><small>${r.min} min · ${r.missing ? `${r.missing === 1 ? 'manca 1 ingrediente' : `mancano ${r.missing} ingredienti`}` : 'hai gli ingredienti principali'}</small><small>Usa: ${esc(names)}</small></summary>
    <ul>${r.slots.map(li).join('')}<li>In più: ${r.base}</li></ul><ol>${r.how.map(h => `<li>${h}</li>`).join('')}</ol></details>`;
}
function tipRow(x) {
  const t = Recipes.tip(x);
  return `<li><b>${esc(x.name)}</b><p>${t ? `${t.use}${t.freeze ? ` ${t.freeze}` : ''}` : 'Non ho idee pronte per questo prodotto.'}</p><a href="${esc(Recipes.searchUrl(x))}" target="_blank" rel="noopener noreferrer">Cerca ricette online</a></li>`;
}
$('#btn-ideas').onclick = () => { ideaFood = null; ideaAll = false; renderIdeas(); $('#dlg-ideas').showModal(); $('#dlg-ideas').scrollTop = 0; };
$('#idea-days').onclick = e => { if (e.target.dataset.n) { ideaDays = Number(e.target.dataset.n); ideaAll = false; renderIdeas(); } };
$('#ideas').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  if ('more' in b.dataset) ideaAll = true;
  else { ideaFood = b.dataset.food || null; ideaAll = false; }
  renderIdeas();
  if (!ideaAll) [...document.querySelectorAll('.chip')].find(c => c.dataset.food === (ideaFood || ''))?.focus();
};

/* ---------- Storico ---------- */
function openLog() {
  const month = Logic.today().slice(0, 7), n = how => state.log.filter(x => x.how === how && x.date.startsWith(month)).reduce((t, x) => t + Logic.count(x), 0);
  $('#log').innerHTML = state.log.length
    ? `<p class="sum">Questo mese: <b>${n('used')}</b> usati, <b>${n('tossed')}</b> buttati</p><ul>${state.log.slice(0, 200).map(x => `<li>${emoji(x)}<div><b>${esc(x.name)}</b><small>${x.how === 'used' ? usedWord(x.kind) : 'Buttato'}${Logic.count(x) > 1 ? ` · ${Logic.count(x)} pezzi` : ''} · ${fmt(x.date)}</small></div></li>`).join('')}</ul>`
    : '<p class="empty">Quando segni un prodotto come usato o buttato, lo ritrovi qui.</p>';
  $('#dlg-log').showModal();
}

/* ---------- Opzioni ---------- */
function openMenu() {
  for (const box of document.querySelectorAll('[data-days]'))
    box.innerHTML = DAYS.map(([d, t]) => `<label class="check"><input type="checkbox" value="${d}"${state.prefs[box.dataset.days].includes(d) ? ' checked' : ''}> ${t}</label>`).join('');
  $('#f-prefs').elements.hour.innerHTML = Array.from({ length: 17 }, (_, i) => i + 6).map(h => `<option value="${h}"${h === state.prefs.hour ? ' selected' : ''}>${h}:00</option>`).join('');
  $('#dlg-menu').showModal();
}
$('#f-prefs').onchange = () => {
  const pick = k => [...document.querySelectorAll(`[data-days=${k}] input:checked`)].map(i => Number(i.value));
  save({ ...state, prefs: { food: pick('food'), med: pick('med'), home: pick('home'), fix: pick('fix'), hour: Number($('#f-prefs').elements.hour.value) } });
};
function download(text, name, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
$('#btn-ics').onclick = () => {
  const { text, count } = Logic.ics(state.items, state.prefs);
  if (!count) { toast('Nessun avviso futuro da creare'); return; }
  download(text, 'dispensa.ics', 'text/calendar');
  toast(`${count} ${count === 1 ? 'avviso pronto' : 'avvisi pronti'}: apri il file con il calendario`);
};
$('#btn-export').onclick = () => download(JSON.stringify(state, null, 1), `dispensa-${Logic.today()}.json`, 'application/json');
$('#import').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  let data;
  try { data = JSON.parse(await f.text()); } catch { /* sotto */ }
  if (!Array.isArray(data?.items)) { toast('Questo file non è una copia di Dispensa'); return; }
  const next = cleanState(data), before = state;
  if (!confirm(`La copia contiene ${next.items.length} prodotti e sostituisce i ${state.items.length} attuali. Continuare?`)) return;
  if (save(next)) { $('#dlg-menu').close(); toast('Copia ripristinata', () => save(before)); }
};

/* ---------- Avvisi a schermo ---------- */
let toastT;
function toast(text, undo) {
  const t = $('#toast'), b = t.querySelector('button');
  // dentro la finestra aperta, altrimenti resterebbe coperto
  (document.querySelector('dialog[open]') || document.body).append(t);
  t.querySelector('span').textContent = text;
  b.hidden = !undo;
  b.onclick = () => { t.hidden = true; undo(); };
  t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { t.hidden = true; }, undo ? 7000 : 4000);
}

/* ---------- Comandi ---------- */
$('#btn-add').onclick = () => openItem(null);
$('#btn-scan').onclick = async () => { const c = await Barcode.scan(); if (c) gotCode(c); };
$('#btn-log').onclick = openLog;
$('#btn-menu').onclick = openMenu;
$('#q').oninput = render;
$('#kinds').onclick = e => {
  if (!('kind' in e.target.dataset)) return;
  kind = e.target.dataset.kind;
  for (const b of $('#kinds').children) b.setAttribute('aria-pressed', b === e.target);
  render();
};
$('#list').onclick = e => {
  const b = e.target.closest('button');
  const again = k => [...document.querySelectorAll(`[data-${k}]`)].find(x => x.dataset[k] === b.dataset[k])?.focus();   // l'elenco è stato ridisegnato
  if (b?.dataset.use) { finish(b.dataset.use, 'used'); again('use'); }
  else if (b?.dataset.plus) { addOne(b.dataset.plus); again('plus'); }
  else if (b?.dataset.edit) openItem(state.items.find(x => x.id === b.dataset.edit));
};
document.addEventListener('click', e => { if (e.target.matches('[data-close]')) e.target.closest('dialog').close(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });          // il giorno può essere cambiato
window.addEventListener('storage', e => { if (e.key === KEY) { state = read(); render(); } });     // altra scheda aperta

render();
navigator.serviceWorker?.register('sw.js').catch(() => {});
