// Hält die App offline bereit. Erst Netz (neueste Version, höchstens 3 s warten), sonst aus dem Speicher.
const CACHE = 'organizer-v15';
const HUELLE = ['./', 'index.html', 'style.css', 'app.js', 'galaxie.js', 'diktat.js', 'wochenplan.js', 'nachruecken.js', 'berichtsheft.js', 'mitteilungen.js', 'zeitparser.js', 'lernplan.js', 'config.js', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'vendor/supabase.min.js', 'vendor/pdf-lib.min.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(HUELLE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
// Mitteilungen vom Server (Supabase-Funktion „erinnern")
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data.json(); } catch { d = { titel: 'Organizer', text: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.titel || 'Organizer', { body: d.text || '', tag: d.tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', renotify: true }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => {
    const offen = l.find((c) => c.url.includes('/organizer/'));
    return offen ? offen.focus() : self.clients.openWindow('./');
  }));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== 'GET') return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const gemerkt = () => caches.match(e.request, { ignoreSearch: true });
    const netz = fetch(e.request.url, { cache: 'no-cache' });
    netz.catch(() => {});
    const speichern = (r) => { if (r && r.ok) cache.put(e.request, r.clone()).catch(() => {}); return r; };
    // Netz gewinnt, wenn es innerhalb von 3 s antwortet; sonst (und bei Fehlern) die gemerkte Fassung
    const erste = await Promise.race([netz.then((r) => r, () => undefined), new Promise((ok) => setTimeout(() => ok(null), 3000))]);
    if (erste && erste.ok) return speichern(erste);
    const alt = await gemerkt();
    if (alt) { if (erste === null) netz.then(speichern).catch(() => {}); return alt; }
    if (erste) return erste;                       // Fehlerantwort, aber nichts gemerkt
    try { return speichern(await netz); } catch { return Response.error(); }
  })());
});
