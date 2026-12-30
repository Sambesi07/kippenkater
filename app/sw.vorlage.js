// Offline-Speicher: alles beim ersten Besuch laden, danach ohne Netz nutzbar. Liste (Datei: Prüfsumme) und Version setzt der Bauvorgang ein.
const NAME = 'kippenkater-__VERSION__', LISTE = __LISTE__;
const summe = async (r) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await r.arrayBuffer()))].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
const alte = async () => (await caches.keys()).filter((k) => k.startsWith('kippenkater-') && k !== NAME);
/** Unveränderte Dateien kommen aus der alten Fassung, nur Neues wird geladen. So dauert ein Wechsel auch bei schlechtem Netz nur kurz. */
async function hole(c, frueher, u, soll) {
  if (await c.match(u, { ignoreVary: true })) return;
  for (const f of frueher) { const r = await f.match(u, { ignoreVary: true }); if (r && await summe(r.clone()) === soll) return c.put(u, r); }
  const r = await fetch(u + '?' + soll, { cache: 'reload' }); if (!r.ok || await summe(r.clone()) !== soll) throw Error('Nicht geladen: ' + u); await c.put(u, r);
}
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(NAME), frueher = await Promise.all((await alte()).map((k) => caches.open(k))); await Promise.all(Object.entries(LISTE).map(([u, s]) => hole(c, frueher, u, s))); await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const weg = await alte(); await self.clients.claim(); await Promise.all(weg.map((k) => caches.delete(k))); if (!weg.length) return;
  // Seiten, die sich nicht selbst um die neue Fassung kümmern, werden von hier aus neu geladen
  await Promise.all((await self.clients.matchAll({ type: 'window' })).map((s) => new Promise((fertig) => {
    const k = new MessageChannel(), t = setTimeout(() => { fertig(); s.navigate?.(s.url).catch(() => {}); }, 1500); k.port1.onmessage = () => { clearTimeout(t); fertig(); }; s.postMessage('neue Fassung', [k.port2]);
  })));
})()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(NAME).then(async (c) => (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true, ignoreVary: true })) ?? fetch(e.request)));
});
