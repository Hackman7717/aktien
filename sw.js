// App-Dateien kommen sofort aus dem Speicher und wechseln nur als ganzer Satz mit einer neuen Version. Daten: zuerst das Netz, nach vier Sekunden der letzte Stand.
const C = 'aktien-app-4963781a9c', D = 'aktien-daten', APP = ["./","calc.js","chart.js","daten.js","depot.js","icon-180.png","icon-192.png","icon-512.png","kern.js","lightweight-charts.js","los.js","maerkte.js","manifest.webmanifest","start.js","style.css","vergleich.js","werkzeuge.js","wert.js"];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(APP.map(u => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('aktien-') && n !== C && n !== D).map(n => caches.delete(n)))).then(() => clients.claim())));
const net = e => fetch(e.request, { cache: 'no-cache' }).then(async r => { if (r.ok) { const k = r.clone(); await caches.open(D).then(c => c.put(e.request, k)).catch(() => {}); } return r; });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(registration.scope)) return;
  if (!u.pathname.includes('/data/')) { e.respondWith(caches.open(C).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); return; }
  const n = net(e); e.waitUntil(n.catch(() => {}));
  e.respondWith((async () => { const old = await caches.open(D).then(c => c.match(e.request)); if (!old) return n; return Promise.race([n.then(r => r.ok ? r : old).catch(() => old), new Promise(f => setTimeout(() => f(old), 4000))]); })());
});
