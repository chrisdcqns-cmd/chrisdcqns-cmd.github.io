// CO Course : fonctionnement hors ligne (l'appli reste disponible sans réseau, même après un rechargement)
const V = "coe-v211", CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png", "../vendor/pdf-lib.min.js", "../vendor/jszip.min.js", "../vendor/leaflet/leaflet.js", "../vendor/leaflet/leaflet.css", "../vendor/leaflet/images/marker-icon.png", "../vendor/leaflet/images/marker-icon-2x.png", "../vendor/leaflet/images/marker-shadow.png", "../vendor/leaflet/images/layers.png", "../vendor/leaflet/images/layers-2x.png", "../eps-lists.js", "../eps-terrain.js", "../eps-terrain.css", "../vendor/polices/archivo-variable.woff2", "../persos/orientation.webp", "../eps-home.js", "../eps-eval.js", "../eps-shell.js", "../eps-lecons.js", "../eps-banque.js", "../eps-obs.js", "../eps-or.js", "../eps-club.js", "../eps-maniere.js", "../eps-tournoi.js", "../eps-zones.js", "../eps-parcours.js", "../eps-groupes.js", "../eps-guides.js", "../eps-remed-ref.js", "../eps-configurer.js", "../eps-propositions.js", "../eps-tactique.js", "../eps-ref.js", "../eps-culture.js", "../eps-gestes.js", "../eps-qr.js", "../icones/arbitre.webp", "../icones/bilan.webp", "../icones/carnet_eleve.webp", "../icones/chrono.webp", "../icones/coach.webp", "../icones/dispenses.webp", "../icones/echauffement.webp", "../icones/evaluation.webp", "../icones/groupes.webp", "../icones/guide.webp", "../icones/matchs.webp", "../icones/observateur.webp", "../icones/partenaire_en_or.webp", "../icones/planche_tactique.webp", "../icones/quiz.webp", "../icones/rangement.webp", "../icones/sequence.webp", "../icones/situations.webp", "../icones/suivi_lecon.webp", "../icones/tournoi.webp", "../icones/vierge.webp", "../icones/co_course.webp"];
const isCommon = p => /\/eps-autonomie-numerique\/(eps-[a-z-]+\.js|icones\/[^/]+)$/.test(p); // fichiers communs : réseau d'abord (mises à jour), copie sinon
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => Promise.all(CORE.map(f => c.add(f).catch(() => {})))).then(() => self.skipWaiting())); /* tolérant (06/12/2026) */ });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(K => Promise.all(K.filter(k => k.startsWith("coe-") && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || !(u.pathname.includes("/co-eval/") || u.pathname.includes("/vendor/") || isCommon(u.pathname))) return;
  if (isCommon(u.pathname)) { e.respondWith(fetch(r, { cache: "no-cache" }).then(y => { if (y.ok) { const z = y.clone(); caches.open(V).then(c => c.put(r, z)); } return y; }).catch(() => caches.match(r, { ignoreSearch: true }).then(x => x || Response.error()))); return; } // le script Google, les fonds IGN… ne passent pas par ici
  const page = r.mode === "navigate" || /\/co-eval\/(index\.html)?$/.test(u.pathname);
  if (page) { // la version en ligne d'abord (mises à jour), la copie du téléphone si pas de réseau
    e.respondWith(new Promise(res => {
      let done = false; const fall = () => caches.match("./index.html").then(x => { if (!done && x) { done = true; res(x); } });
      const t = setTimeout(fall, 4000);
      fetch(r, { cache: "no-store" }).then(x => { clearTimeout(t); if (x.ok) { const y = x.clone(); caches.open(V).then(c => c.put("./index.html", y)); } if (!done) { done = true; res(x); } })
        .catch(() => { clearTimeout(t); caches.match("./index.html").then(x => { if (!done) { done = true; res(x || Response.error()); } }); });
    }));
    return;
  }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(x => x || fetch(r).then(y => { if (y.ok) { const z = y.clone(); caches.open(V).then(c => c.put(r, z)); } return y; })));
});
