/* Holst ESM – Service Worker: App-Dateien offline vorhalten */
const V = 'esm-v4';
const CORE = ['./', 'index.html', 'schema.js', 'typ.js', 'einwand.js', 'info.js', 'calc.js', 'pdf.js', 'app.js', 'vendor/jspdf.umd.min.js', 'logo.jpg', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.hostname.endsWith('open-meteo.com')) return; // Wetterdaten nie cachen
  if (u.origin === location.origin) {
    // App-Dateien: sofort aus dem Cache (auch bei schwachem Netz im Keller), im Hintergrund aktualisieren
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
      const net = fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; }).catch(() => hit || caches.match('index.html'));
      return hit || net;
    }));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(n => { const c = n.clone(); caches.open(V).then(x => x.put(e.request, c)); return n; })));
  }
});
