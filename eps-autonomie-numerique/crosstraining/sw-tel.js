/* Page des téléphones (direct.html) : gardée sur le téléphone pour se rouvrir sans réseau (09/12/2026, en cours : « maintenir hors ligne en cas de perte de connexion »).
   Réseau d'abord (4 s au plus), sinon la copie gardée. Ne touche à rien d'autre que l'ouverture de la page. */
const CACHE = "ct-tel-v1";
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.add(new Request("direct.html", { cache: "no-cache" }))).catch(() => {})); });
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => { const r = e.request; if (r.method !== "GET" || r.mode !== "navigate") return;
  const copie = () => caches.match(r, { ignoreSearch: true });
  e.respondWith(new Promise(res => { let fait = false; const t = setTimeout(() => copie().then(x => { if (x && !fait) { fait = true; res(x); } }), 4000);
    fetch(r).then(x => { clearTimeout(t); if (x && x.ok) { const y = x.clone(); caches.open(CACHE).then(c => c.put(new Request(new URL(r.url).pathname), y)).catch(() => {}); } if (!fait) { fait = true; res(x); } })
      .catch(() => { clearTimeout(t); copie().then(x => { if (!fait) { fait = true; res(x || Response.error()); } }); }); })); });
