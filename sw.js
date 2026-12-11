// Service worker: simpan kerangka aplikasi supaya cepat & bisa dibuka tanpa sinyal. Video tidak di-cache (besar).
const VERSI = 'ap-v14', KERANGKA = ['./', 'index.html', 'style.css', 'app.js', 'game.js', 'data/katalog.json', 'manifest.webmanifest', 'ikon/ikon-192.png', 'ikon/favicon.ico'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSI).then(c => c.addAll(KERANGKA))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSI).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.pathname.includes('/v/') || u.pathname.endsWith('.mp4') || u.pathname.includes('/api/') || u.origin !== location.origin) return;
  // jaringan dulu (konten selalu terbaru), cache sebagai cadangan
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const c = r.clone(); caches.open(VERSI).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
