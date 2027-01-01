'use strict';

/* ===================== Conta i pezzi in una foto =====================
   Riconosce gli oggetti sul dispositivo: la foto non esce da qui.
   Modello D-FINE-S (Objects365) con ONNX Runtime, in vendor/conta: circa 36 MB, scaricati solo al primo uso.
   Conta.find(canvas, nome) → Promise con { name, kind, points }: il nome proposto e i centri dei pezzi, { x, y } da 0 a 1.
   Distingue le arance dalle uova, non le varietà: tarocco, arancia da tavola e mandarino per il modello sono uguali. */
const Conta = (() => {
  const SIDE = 640, CLASSES = 366;
  // Non sono pezzi da contare: persone, mobili, e ciò che contiene o sostiene i pezzi (numeri delle classi di Objects365)
  const SKIP = new Set([0, 1, 3, 10, 13, 16, 21, 27, 53, 61, 96, 99, 103, 134, 167, 168, 169]);

  const area = b => b.w * b.h;
  function iou(a, b) {
    const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    const i = w > 0 && h > 0 ? w * h : 0;
    return i / (area(a) + area(b) - i || 1);
  }

  // Parte del riquadro più piccolo che sta dentro l'altro
  function inside(a, b) {
    const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return w > 0 && h > 0 ? w * h / Math.min(area(a), area(b)) : 0;
  }

  // Dai riquadri { k: classe, p: sicurezza, x, y, w, h } ai pezzi uguali: il gruppo più numeroso della stessa classe o di misura simile.
  // La sicurezza si giudica rispetto al pezzo più sicuro: in un cesto pieno è bassa per tutti. Se il nome dice che cosa contare, vale solo quello
  function pick(boxes, want = null) {
    let all = boxes.filter(b => !SKIP.has(b.k));
    if (want !== null && all.some(b => b.k === want)) all = all.filter(b => b.k === want);
    const keep = [];
    for (const b of all.sort((a, b) => b.p - a.p)) if (keep.every(k => iou(b, k) < 0.5)) keep.push(b);
    if (!keep.length) return [];
    const at = part => Math.max(0.15, keep[0].p * part), sure = keep.filter(b => b.p >= at(0.7));
    const alike = (a, b) => Math.max(area(a), area(b)) < 1.5 * Math.min(area(a), area(b));
    return sure.map(a => keep.filter(b => (b.k === a.k && b.p >= at(0.4)) || (b.p >= at(0.7) && alike(a, b)))
      .reduce((g, b) => g.every(o => inside(b, o) < 0.85) ? [...g, b] : g, []))
      .reduce((best, g) => g.length > best.length ? g : best, []);
  }

  // Nomi dei prodotti di casa: classe → [nome, tipo, come si riconosce nel nome scritto da chi usa l'app]
  const NAMES = {
    9: ['Bottiglie', 'food', /bottigli/], 65: ['Lattine', 'food', /lattin|scatolett|birr[ae]/], 186: ['Uova', 'food', /\buov[ao]\b/],
    83: ['Mele', 'food', /\bmel[ae]\b/], 105: ['Arance', 'food', /aranc|mandarin|clementin|tarocc/], 108: ['Pomodori', 'food', /pomodor/],
    113: ['Banane', 'food', /banan/], 136: ['Limoni', 'food', /limon/], 199: ['Pere', 'food', /\bper[ae]\b/], 182: ['Patate', 'food', /patat/],
    153: ['Carote', 'food', /carot/], 156: ['Fragole', 'food', /fragol/], 159: ['Peperoni', 'food', /peperon[ei]\b/], 180: ['Uva', 'food', /\buva\b/],
    196: ['Cetrioli', 'food', /cetriol/], 217: ['Cipolle', 'food', /cipoll/], 237: ['Pesche', 'food', /\bpesc(a|he)\b/], 262: ['Aglio', 'food', /\baglio\b/],
    275: ['Kiwi', 'food', /kiwi/], 272: ['Prugne', 'food', /prugn|susin/], 289: ['Avocado', 'food', /avocado/], 297: ['Melanzane', 'food', /melanzan/],
    334: ['Pompelmi', 'food', /pompelm/], 251: ['Mango', 'food', /mango/], 247: ['Ananas', 'food', /ananas/], 224: ['Angurie', 'food', /anguri|cocomer/],
    118: ['Zucche', 'food', /\bzucc(a|he)\b/], 142: ['Broccoli', 'food', /broccol/], 234: ['Cavoli', 'food', /cavol/], 261: ['Lattuga', 'food', /lattug|insalat/],
    292: ['Funghi', 'food', /fung[oh]/], 260: ['Mais', 'food', /pannocch/], 283: ['Ciliegie', 'food', /cilieg/], 310: ['Melagrane', 'food', /melagran|melogran/],
    63: ['Pane', 'food', /\bpan(e|ini|ino)\b/], 281: ['Formaggio', 'food', /formagg/], 175: ['Biscotti', 'food', /biscott/], 188: ['Caramelle', 'food', /caramell/],
    161: ['Carta igienica', 'home', /carta igienica/], 162: ['Detersivi', 'home', /detersiv|detergent/], 226: ['Fazzoletti', 'home', /fazzolett/], 294: ['Saponette', 'home', /sapon/],
    227: ['Spazzolini', 'home', /spazzolin/], 72: ['Candele', 'home', /candel/], 333: ['Accendini', 'home', /accendin/],
    243: ['Nastro adesivo', 'fix', /nastr/], 284: ['Pinze', 'fix', /pinz[ae]/], 287: ['Martello', 'fix', /martell/], 293: ['Cacciaviti', 'fix', /cacciavit/], 300: ['Metro', 'fix', /\bmetro\b/], 328: ['Trapano', 'fix', /trapan/],
  };
  const classOf = name => { const e = Object.entries(NAMES).find(([, n]) => n[2].test(String(name).toLowerCase())); return e ? Number(e[0]) : null; };
  // Il nome del gruppo è quello della classe più sicura nel complesso
  function nameOf(group) {
    const sum = {};
    for (const b of group) sum[b.k] = (sum[b.k] || 0) + b.p;
    const top = Object.keys(sum).sort((a, b) => sum[b] - sum[a])[0];
    return NAMES[top] ? { name: NAMES[top][0], kind: NAMES[top][1] } : { name: '', kind: '' };
  }

  // Uscite del modello: per ogni riquadro un punteggio per classe e centro, larghezza, altezza da 0 a 1
  function decode(logits, rects) {
    const out = [];
    for (let i = 0; i * 4 < rects.length; i++) {
      let k = 0;
      for (let c = 1; c < CLASSES; c++) if (logits[i * CLASSES + c] > logits[i * CLASSES + k]) k = c;
      const p = 1 / (1 + Math.exp(-logits[i * CLASSES + k])), [cx, cy, w, h] = rects.subarray(i * 4, i * 4 + 4);
      if (p > 0.1) out.push({ k, p, x: cx - w / 2, y: cy - h / 2, w, h });
    }
    return out;
  }

  let session = null;
  const file = name => new URL(`vendor/conta/${name}`, document.baseURI).href;
  async function get(name) {
    const r = await fetch(file(name));
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.arrayBuffer();
  }
  const load = () => session || (session = (async () => {
    // prima si scarica tutto: se ONNX Runtime parte e un file manca, non riesce più a ripartire fino alla prossima apertura
    const [model] = await Promise.all(['dfine-s-obj365-fp16.onnx', 'ort-wasm-simd-threaded.wasm', 'ort-wasm-simd-threaded.mjs'].map(get));
    if (!window.ort) await new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = file('ort.wasm.min.js');
      s.onload = res;
      s.onerror = () => { s.remove(); rej(new Error('ONNX Runtime non disponibile')); };
      document.head.append(s);
    });
    ort.env.wasm.wasmPaths = file('');
    ort.env.wasm.numThreads = 1;      // GitHub Pages non permette più thread
    ort.env.wasm.proxy = true;        // lavora a parte: lo schermo resta libero
    return ort.InferenceSession.create(new Uint8Array(model));
  })().catch(e => { session = null; throw e; }));

  async function find(canvas, name = '') {
    const s = await load(), c = document.createElement('canvas');
    c.width = c.height = SIDE;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high';
    x.drawImage(canvas, 0, 0, SIDE, SIDE);
    const px = x.getImageData(0, 0, SIDE, SIDE).data, n = SIDE * SIDE, data = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) data[j * n + i] = px[i * 4 + j] / 255;
    const r = await s.run({ pixel_values: new ort.Tensor('float32', data, [1, 3, SIDE, SIDE]) }, ['logits', 'pred_boxes']);
    const group = pick(decode(r.logits.data, r.pred_boxes.data), classOf(name));
    return { ...nameOf(group), points: group.map(b => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })) };
  }

  return { find, pick, classOf, nameOf };
})();
if (typeof module !== 'undefined') module.exports = Conta;
