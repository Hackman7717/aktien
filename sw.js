// Immer zuerst das Netz, damit Kurse aktuell sind; ohne Netz der letzte Stand.
const C = 'aktien-2';
const APP = ["./","calc.js","daten.js","depot.js","icon-180.png","icon-192.png","icon-512.png","kern.js","lightweight-charts.js","los.js","maerkte.js","manifest.webmanifest","start.js","style.css","vergleich.js","werkzeuge.js","wert.js","data/werte.json.bin"];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(APP))); });
self.addEventListener('activate', e => e.waitUntil(Promise.all([clients.claim(), caches.delete('aktien-1')])));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); } return r; }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || Response.error()));
});
