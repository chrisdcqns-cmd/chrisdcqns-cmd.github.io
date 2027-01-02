// Terrain (OrienRun) — service worker : appli utilisable sans réseau ; fonds de carte IGN gardés en cache quand on les a vus.
importScripts("../eps-sw.js"); // copie si la version publiée est celle de la tablette, réseau sinon (08/12/2026)
const CORE = "terrain-core-v168", LIBS = "terrain-libs-v1", TILES = "terrain-tiles-v1", MAX_TILES = 2500;
const CORE_FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "../eps-lists.js", "../eps-terrain.js", "../eps-terrain.css", "../vendor/polices/archivo-variable.woff2", "../icones/pose_des_balises.webp", "../vendor/leaflet/leaflet.js", "../vendor/leaflet/leaflet.css", "../vendor/leaflet/images/marker-icon.png", "../vendor/leaflet/images/marker-icon-2x.png", "../vendor/leaflet/images/marker-shadow.png", "../vendor/leaflet/images/layers.png", "../vendor/leaflet/images/layers-2x.png"];
const isShared = p => /\/eps-autonomie-numerique\/(eps-[a-z-]+\.(?:js|css)|vendor\/(?:polices\/)?[^/]+|icones\/[^/]+|persos\/[^/]+)$/.test(p);
const LIB_FILES = []; /* 11/12/2026 : Leaflet copié dans ../vendor/leaflet (plus de unpkg.com) */
/* 07/12/2026 : répond au bouton 🔄 (« eps-ver » : sa version, pour savoir si la page est ancienne) */
self.addEventListener("message", e => { if (e.data === "eps-ver" && e.source) e.source.postMessage({ epsVer: CORE }); });
self.addEventListener("install", e => e.waitUntil((async () => {
  const c = await caches.open(CORE); await EPSW.installe(c, CORE_FILES, "terrain-core-v", CORE, (f, t) => { const u = new URL(f, self.location.href); u.searchParams.set("_m", EPSW.marque(CORE) + (t ? "-r" : "")); return fetch(u.href, { cache: "no-cache" }); }); /* ⚡ par différence (13/12/2026) */ /* tolérant (06/12/2026) */
  const l = await caches.open(LIBS); await Promise.all(LIB_FILES.map(u => l.add(u).catch(() => {})));
  await self.skipWaiting();
})()));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(K => Promise.all(K.filter(k => k.startsWith("terrain-") && ![CORE, LIBS, TILES].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname === "data.geopf.fr") { // tuiles IGN : cache d'abord (utile sans réseau sur le terrain)
    e.respondWith((async () => { const c = await caches.open(TILES); const hit = await c.match(req); if (hit) return hit;
      try { const res = await fetch(req); if (res.ok || res.type === "opaque") { c.put(req, res.clone()); c.keys().then(k => { if (k.length > MAX_TILES) k.slice(0, k.length - MAX_TILES).forEach(x => c.delete(x)); }); } return res; } catch (err) { return new Response("", { status: 504 }); } })());
    return;
  }
  if (url.hostname === "unpkg.com") { e.respondWith(caches.open(LIBS).then(async c => (await c.match(req)) || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }))); return; }
  if (url.origin !== location.origin || !(url.pathname.startsWith(new URL("./", self.registration.scope).pathname) || isShared(url.pathname))) return;
  e.respondWith((async () => { const c = await caches.open(CORE); const hit = (await c.match(req, { ignoreSearch: true })) || (req.mode === "navigate" ? await c.match("index.html") : null);
    const md = await EPSW.mode(e, CORE, new URL("sw.js", self.registration.scope).pathname), sh = /\/eps-autonomie-numerique\/(eps-[a-z-]+\.(?:js|css)|vendor\/(?:polices\/)?[^/]+|icones\/[^/]+|persos\/[^/]+)$/.test(url.pathname);
    if (md && sh) { const x = await EPSW.commun(req); if (x) return x; if (hit && md === "loc") return hit; } // fichiers communs : copie de la racine, si c'est la version publiée
    else if (hit && md && md !== "net") { if (md === "same" && EPSW.vieux(hit)) e.waitUntil(fetch(req, { cache: "no-cache" }).then(r => { if (okSame(r)) return c.put(req, r); }).catch(() => {})); return hit; }
    const net = fetch(req, { cache: "no-cache" }).then(r => { if (okSame(r)) c.put(req, r.clone()); return r; }); e.waitUntil(net.catch(() => {}));
    if (hit) return netOr(net, hit, req.mode === "navigate" ? 3500 : 8000);
    try { return await net; } catch (err) { if (req.mode === "navigate") return offlinePage(); throw err; } })());
});

/* 📶 Réseau faible ou perdu (06/12/2026, l'enseignant a vu « site inaccessible » sur des tablettes qui avaient perdu la connexion) : quand la tablette
   a une copie, le réseau a quelques secondes pour répondre ; au-delà, ou s'il répond mal (erreur, portail Wi-Fi qui redirige ailleurs), la copie sert
   tout de suite ; la réponse du réseau, si elle arrive, met la copie à jour pour la prochaine ouverture. Page jamais gardée et pas de réseau : page
   « Pas de réseau » de l'appli (plus l'écran d'erreur du navigateur). */
function okSame(r) { try { return !!r && r.ok && (!r.url || new URL(r.url).origin === self.location.origin); } catch (e) { return false; } } /* jamais garder la page d'un portail Wi-Fi */
function netOr(net, hit, ms) { if (!hit) return net; return new Promise(res => { let done = 0; const fin = x => { if (!done) { done = 1; res(x); } }, t = setTimeout(() => fin(hit), ms);
  net.then(r => { clearTimeout(t); let bad = !r || !(r.ok || r.type === "opaque"); try { if (r && r.url && new URL(r.url).origin !== self.location.origin && r.type !== "opaque") bad = true; } catch (x) {} fin(bad ? hit : r); }, () => { clearTimeout(t); fin(hit); }); }); }
function offlinePage() { return new Response('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pas de réseau</title><body style="margin:0;font:18px/1.45 system-ui,sans-serif;background:#F5F3EE;color:#14171C;display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center"><div style="padding:24px;max-width:520px"><h1 style="font-size:26px;margin:0 0 10px">Pas de réseau</h1><p style="margin:0 0 18px">Cette page n\'est pas encore gardée sur la tablette. Ouvre-la une fois avec du réseau : elle marchera ensuite sans connexion. Les autres activités déjà ouvertes restent utilisables.</p><button onclick="location.reload()" style="min-height:52px;padding:0 22px;font:800 17px system-ui;border:0;border-radius:4px;background:#14171C;color:#fff">Réessayer</button> <a href="/eps-autonomie-numerique/" style="display:inline-flex;align-items:center;min-height:52px;padding:0 22px;font:800 17px system-ui;border:1.5px solid #14171C;border-radius:4px;color:#14171C;text-decoration:none;margin-left:6px">Accueil</a></div></body></html>', { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }); }

/* copie prise sur le site lui-même (repère avec la version), jamais une ancienne gardée 10 min par le serveur de GitHub */
function neuf(c, f) { const u = new URL(f, self.location.href); u.searchParams.set("_m", EPSW.marque(CORE)); return fetch(u.href, { cache: "no-cache" }).then(r => { if (!r.ok || r.redirected) throw 0; return c.put(f, r); }).catch(() => c.add(f)).catch(() => {}); }
