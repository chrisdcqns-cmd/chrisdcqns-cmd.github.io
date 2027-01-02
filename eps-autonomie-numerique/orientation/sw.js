// OrienRun EPS — service worker : appli à jour quand il y a du réseau, utilisable hors connexion sinon.
importScripts("../eps-sw.js"); // copie si la version publiée est celle de la tablette, réseau sinon (08/12/2026)
const CORE = "orienrun-core-v299";
const LIBS = "orienrun-libs-v1";
const CORE_FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
const SHARED = ["../vendor/leaflet/leaflet.js", "../vendor/leaflet/leaflet.css", "../vendor/leaflet/images/marker-icon.png", "../vendor/leaflet/images/marker-icon-2x.png", "../vendor/leaflet/images/marker-shadow.png", "../vendor/leaflet/images/layers.png", "../vendor/leaflet/images/layers-2x.png", "../eps-lists.js", "../eps-terrain.js", "../eps-terrain.css", "../vendor/polices/archivo-variable.woff2", "../persos/orientation.webp", "../eps-home.js", "../eps-eval.js", "../eps-shell.js", "../eps-lecons.js", "../eps-banque.js", "../eps-obs.js", "../eps-or.js", "../eps-club.js", "../eps-maniere.js", "../eps-tournoi.js", "../eps-zones.js", "../eps-parcours.js", "../eps-groupes.js", "../eps-guides.js", "../eps-remed-ref.js", "../eps-configurer.js", "../eps-propositions.js", "../eps-tactique.js", "../eps-ref.js", "../eps-culture.js", "../eps-gestes.js", "../eps-qr.js", "../icones/arbitre.webp", "../icones/bilan.webp", "../icones/carnet_eleve.webp", "../icones/chrono.webp", "../icones/coach.webp", "../icones/dispenses.webp", "../icones/echauffement.webp", "../icones/evaluation.webp", "../icones/groupes.webp", "../icones/guide.webp", "../icones/matchs.webp", "../icones/observateur.webp", "../icones/partenaire_en_or.webp", "../icones/planche_tactique.webp", "../icones/quiz.webp", "../icones/rangement.webp", "../icones/sequence.webp", "../icones/situations.webp", "../icones/suivi_lecon.webp", "../icones/tournoi.webp", "../icones/vierge.webp", "../icones/course_orientation.webp"]; // fichiers communs (dossier parent), gardés aussi ici pour le hors ligne
const LIB_FILES = ["https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js"]; // lecteur QR pour iPhone (hors connexion)
const LIB_HOSTS = ["cdn.jsdelivr.net", "unpkg.com", "cdn.sheetjs.com", "cdnjs.cloudflare.com", "fonts.googleapis.com", "fonts.gstatic.com"];

/* 07/12/2026 : répond au bouton 🔄 (« eps-ver » : sa version, pour savoir si la page est ancienne) */
self.addEventListener("message", e => { if (e.data === "eps-ver" && e.source) e.source.postMessage({ epsVer: CORE }); });
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CORE); await EPSW.installe(c, CORE_FILES.concat(SHARED), "orienrun-core-v", CORE, (f, t) => { const u = new URL(f, self.location.href); u.searchParams.set("_m", EPSW.marque(CORE) + (t ? "-r" : "")); return fetch(u.href, { cache: "no-cache" }); }); /* ⚡ par différence (13/12/2026) */ /* tolérant (06/12/2026) */
    const l = await caches.open(LIBS); await Promise.all(LIB_FILES.map(u => l.add(new Request(u, { mode: "no-cors" })).catch(() => {})));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => (k.startsWith("orienrun-core") && k !== CORE) || (k.startsWith("orienrun-libs") && k !== LIBS)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  // bibliothèques externes (lecteur QR, Leaflet, Excel, polices) : copie locale d'abord
  if (LIB_HOSTS.includes(url.hostname)) {
    e.respondWith((async () => { const c = await caches.open(LIBS); const hit = await c.match(req, { ignoreVary: true }); if (hit) return hit; const res = await fetch(req); if (res.ok || res.type === "opaque") c.put(req, res.clone()); return res; })());
    return;
  }
  if (url.origin !== location.origin) return; // tuiles satellite, Google, etc. : réseau direct
  // page et fichiers de l'appli : réseau d'abord (mises à jour), copie locale si pas de réseau
  e.respondWith((async () => {
    const cache = await caches.open(CORE);
    const hit = (await cache.match(req, { ignoreSearch: true })) || (req.mode === "navigate" ? await cache.match("index.html") : null);
    const md = await EPSW.mode(e, CORE, new URL("sw.js", self.registration.scope).pathname), sh = /\/eps-autonomie-numerique\/(eps-[a-z-]+\.(?:js|css)|vendor\/(?:polices\/)?[^/]+|icones\/[^/]+|persos\/[^/]+)$/.test(url.pathname);
    if (md && sh) { const x = await EPSW.commun(req); if (x) return x; if (hit && md === "loc") return hit; } // fichiers communs : copie de la racine, si c'est la version publiée
    else if (hit && md && md !== "net") { if (md === "same" && EPSW.vieux(hit)) e.waitUntil(fetch(req, { cache: "no-cache" }).then(r => { if (okSame(r)) return cache.put(req, r); }).catch(() => {})); return hit; }
    const net = fetch(req, { cache: "no-cache" }).then(res => { if (okSame(res)) cache.put(req, res.clone()); return res; }); e.waitUntil(net.catch(() => {}));
    if (hit) return netOr(net, hit, req.mode === "navigate" ? 3500 : 8000);
    try { return await net; } catch (err) { if (req.mode === "navigate") return offlinePage(); throw err; }
  })());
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
