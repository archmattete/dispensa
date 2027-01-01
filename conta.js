'use strict';

/* ===================== Conta i pezzi in una foto =====================
   Riconosce gli oggetti sul dispositivo: la foto non esce da qui.
   Modello D-FINE-S (Objects365) con ONNX Runtime, in vendor/conta: circa 36 MB, scaricati solo al primo uso.
   Conta.find(canvas) → Promise con i centri dei pezzi, { x, y } da 0 a 1. */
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

  // Dai riquadri { k: classe, p: sicurezza, x, y, w, h } ai pezzi uguali: il gruppo più numeroso della stessa classe o di misura simile
  function pick(boxes) {
    const keep = [];
    for (const b of boxes.filter(b => !SKIP.has(b.k)).sort((a, b) => b.p - a.p)) if (keep.every(k => iou(b, k) < 0.6)) keep.push(b);
    if (!keep.length) return [];
    const min = Math.max(0.15, Math.min(0.4, keep[0].p * 0.9), keep[0].p * 0.6), sure = keep.filter(b => b.p >= min);
    const like = (a, b) => a.k === b.k || Math.max(area(a), area(b)) < 2 * Math.min(area(a), area(b));
    return sure.map(a => sure.filter(b => like(a, b))).reduce((best, g) => g.length > best.length ? g : best, []);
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

  async function find(canvas) {
    const s = await load(), c = document.createElement('canvas');
    c.width = c.height = SIDE;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high';
    x.drawImage(canvas, 0, 0, SIDE, SIDE);
    const px = x.getImageData(0, 0, SIDE, SIDE).data, n = SIDE * SIDE, data = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) data[j * n + i] = px[i * 4 + j] / 255;
    const r = await s.run({ pixel_values: new ort.Tensor('float32', data, [1, 3, SIDE, SIDE]) }, ['logits', 'pred_boxes']);
    return pick(decode(r.logits.data, r.pred_boxes.data)).map(b => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 }));
  }

  return { find, pick };
})();
if (typeof module !== 'undefined') module.exports = Conta;
