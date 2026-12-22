// Immer zuerst das Netz, damit Kurse aktuell sind; ohne Netz der letzte Stand.
const C = 'aktien-3', APP = ["./","calc.js","chart.js","daten.js","depot.js","icon-180.png","icon-192.png","icon-512.png","kern.js","lightweight-charts.js","los.js","maerkte.js","manifest.webmanifest","start.js","style.css","vergleich.js","werkzeuge.js","wert.js","data/werte.json"];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(APP))); });
self.addEventListener('activate', e => e.waitUntil(Promise.all([clients.claim(), caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('aktien-') && n !== C).map(n => caches.delete(n))))])));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); } return r; }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || Response.error()));
});
