// A ogni pubblicazione aumenta il numero
const CACHE = 'dispensa-v11';
// Il riconoscimento dei pezzi pesa circa 36 MB: si scarica al primo uso e resta tra una versione e l'altra. Aumenta il numero solo se cambia vendor/conta
const BIG = 'dispensa-conta-1';
const FILES = ['./', 'index.html', 'style.css', 'logic.js', 'recipes.js', 'emoji.js', 'fresh.js', 'opened.js', 'barcode.js', 'conta.js', 'app.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'vendor/zxing/zxing.min.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  // sullo stesso dominio possono esserci altre app: si toccano solo le proprie cache
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('dispensa-') && k !== CACHE && k !== BIG).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Rete prima, copia salvata se offline o se la rete è lenta
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (new URL(e.request.url).pathname.includes('/vendor/conta/')) {
    e.respondWith((async () => {
      const c = await caches.open(BIG), hit = await c.match(e.request);
      if (hit) return hit;
      const r = await fetch(e.request);
      if (r.ok) e.waitUntil(c.put(e.request, r.clone()).catch(() => {}));      // memoria piena o scaricamento interrotto: si riprova la prossima volta
      return r;
    })());
    return;
  }
  e.respondWith((async () => {
    const c = await caches.open(CACHE), cached = () => c.match(e.request, { ignoreSearch: true });
    try {
      const r = await fetch(e.request, { cache: 'no-cache', signal: AbortSignal.timeout(6000) });
      if (!r.ok) return (await cached()) || r;
      e.waitUntil(c.put(e.request, r.clone()));
      return r;
    } catch { return (await cached()) || Response.error(); }
  })());
});
