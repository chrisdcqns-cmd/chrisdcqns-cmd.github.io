// EPS – Autonomie et Numérique : service worker de la racine.
// Il gère la page d'accueil, les fichiers communs (eps-*.js, vendor/) et TOUTES les applis du dossier qui n'ont pas
// leur propre service worker (toute nouvelle appli est donc prise en charge sans rien ajouter à mine()).
// Acrosport, Escalade, OrienRun, CO Course et Pose des balises (OWN) gardent le leur : leurs requêtes ne sont pas touchées ici ;
// ces service workers gardent eux-mêmes une copie des fichiers communs (voir SHARED dans chacun).
const CORE = "eps-core-v434";
const B = "/eps-autonomie-numerique/"; // adresse des applications
const CORE_FILES = ["/", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", B, B + "index.html", B + "course-orientation/", B + "course-orientation/index.html", B + "eps-home.js", B + "eps-lists.js", B + "eps-eval.js", B + "eps-shell.js", B + "eps-guides.js", B + "eps-lecons.js", B + "eps-banque.js", B + "eps-obs.js", B + "eps-or.js", B + "eps-club.js", B + "eps-maniere.js", B + "eps-qr.js", B + "eps-groupes.js", B + "eps-remed-ref.js", B + "eps-tactique.js", B + "eps-ref.js", B + "eps-culture.js", B + "referentiel/", B + "referentiel/index.html", B + "tactique/", B + "tactique/index.html", B + "tournoi/", B + "tournoi/index.html", B + "boite/", B + "boite/index.html", B + "quiz/", B + "quiz/index.html", B + "carnet/", B + "carnet/index.html", B + "espace/", B + "espace/index.html", B + "attestation/", B + "attestation/index.html", B + "guide/", B + "guide/index.html", B + "guide/contenu.js", B + "guide/img/accueil-eleve.jpg", B + "guide/img/accueil-prof.jpg", B + "guide/img/acro-eleve.jpg", B + "guide/img/acro-prof.jpg", B + "guide/img/attestation.jpg", B + "guide/img/bad-eleve.jpg", B + "guide/img/bad-prof.jpg", B + "guide/img/bilans.jpg", B + "guide/img/bk-eleve.jpg", B + "guide/img/bk-prof.jpg", B + "guide/img/carnet.jpg", B + "guide/img/ccf-eleve.jpg", B + "guide/img/ccf-prof.jpg", B + "guide/img/classe.jpg", B + "guide/img/console.jpg", B + "guide/img/controle.jpg", B + "guide/img/ct-eleve.jpg", B + "guide/img/ct-prof.jpg", B + "guide/img/dan-eleve.jpg", B + "guide/img/dan-prof.jpg", B + "guide/img/esc-eleve.jpg", B + "guide/img/esc-prof.jpg", B + "guide/img/espace-prof.jpg", B + "guide/img/espace.jpg", B + "guide/img/evaluation.jpg", B + "guide/img/lecon-cours.jpg", B + "guide/img/lecon-eleve.jpg", B + "guide/img/lecon-fiche.jpg", B + "guide/img/ma-classe.jpg", B + "guide/img/mon-espace.jpg", B + "guide/img/ori-eleve.jpg", B + "guide/img/ori-prof.jpg", B + "guide/img/outils.jpg", B + "guide/img/partage.jpg", B + "guide/img/planche-prof.jpg", B + "guide/img/planche-recue.jpg", B + "guide/img/quiz.jpg", B + "guide/img/rel-eleve.jpg", B + "guide/img/rel-prof.jpg", B + "guide/img/step-eleve.jpg", B + "guide/img/step-prof.jpg", B + "guide/img/vol-eleve.jpg", B + "guide/img/vol-prof.jpg", B + "vendor/qrlib.js", B + "vendor/jszip.min.js", B + "vendor/pdf-lib.min.js", B + "console/", B + "console/index.html", B + "console/manifest.webmanifest", B + "console/console-180.png", B + "console/console-192.png", B + "console/console-512.png", B + "relais/", B + "relais/index.html", B + "volley/", B + "volley/index.html", B + "volley/echauffement-temps1.webp", B + "volley/echauffement-temps2.webp", B + "volley/trame-situations.js", B + "badminton/", B + "badminton/index.html", B + "badminton/echauffement-deplacements.webp", B + "danse/", B + "danse/index.html", B + "edt/", B + "edt/index.html", B + "appel-as/", B + "appel-as/index.html", B + "ccf/", B + "ccf/index.html", B + "crosstraining/", B + "crosstraining/index.html", B + "crosstraining/scinde.html", B + "crosstraining/ct-plus.js", B + "crosstraining/ct-saisie.js", B + "crosstraining/ct-biblio.js", B + "step/", B + "step/index.html", B + "step/export.js", B + "basket/", B + "basket/index.html", B + "mon-bilan/", B + "mon-bilan/index.html", B + "installer/", B + "installer/index.html", B + "eleves/", B + "eleves/index.html", B + "eleves/manifest.webmanifest"];
// Bibliothèques externes utilisées par Relais Vitesse (lecture Excel, polices)
const EXT = /^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;

self.addEventListener("install", e => {
  /* copie hors ligne prise sur le site lui-même (repère ?_m, sans cache) : jamais une ancienne version gardée par le CDN */
  const m = String(Math.floor(Date.now() / 60000));
  e.waitUntil(caches.open(CORE).then(c => Promise.all(CORE_FILES.map(f => {
    const u = new URL(f, location.origin); u.searchParams.set("_m", m);
    return fetch(u.href, { cache: "no-cache" }).then(r => { if (!r.ok || r.redirected) throw 0; return c.put(f, r); }).catch(() => c.add(f));
  }))).then(() => self.skipWaiting()));
});
/* version de cette tablette, demandée par les pages (pastille 🟢 / 🔴 du bouton 🔄, eps-home.js) */
/* « eps-fresh » (bouton 🔄 de l'enseignant, 04/12/2026) : pendant 1 min, plus de copie rapide (accueil, eps-home.js) : tout vient du serveur */
let FRESH = 0;
self.addEventListener("message", e => { if (e.data === "eps-ver" && e.source) e.source.postMessage({ epsVer: CORE }); if (e.data === "eps-fresh") FRESH = Date.now() + 60000; });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("eps-core") && k !== CORE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const OWN = ["acrosport/", "escalade/", "orientation/", "co-eval/", "terrain/"]; // applis qui ont leur propre service worker
function mine(url) {
  if (url.origin === location.origin) {
    const p = url.pathname;
    if (p === "/" || p === "/index.html" || p === "/manifest.webmanifest" || p === "/eps-home.js" || /^\/icon-\d+\.png$/.test(p)) return true;
    if (!p.startsWith(B)) return false; // anciennes adresses (redirections) : réseau direct
    if (/\.apk$/i.test(p)) return false; // fichier d'installation de l'appli : téléchargé directement, jamais gardé en cache
    const r = p.slice(B.length);
    return !OWN.some(d => r.startsWith(d));
  }
  return EXT.test(url.href);
}

async function netFetch(req, url, cache) {
  /* Toujours la dernière publication (04/12/2026, « je ne vois pas les changements malgré les rafraîchissements ») : le serveur de
     GitHub Pages (CDN) et le navigateur gardaient jusqu'à 10 min l'ancienne version d'un fichier. On demande l'adresse avec un repère
     qui change chaque minute (?_m=…) : copie neuve au plus tard une minute après la publication ; dans la minute, le cache sert. */
  let res;
  if (url.origin === location.origin) {
    try {
      const u = new URL(req.url); u.searchParams.set("_m", String(Math.floor(Date.now() / 60000)));
      res = await fetch(new Request(u.href, { cache: "no-cache", credentials: "same-origin", headers: req.mode === "navigate" ? undefined : req.headers }));
      if (!res || !res.ok || res.redirected) res = await fetch(req); // dossier sans « / », erreur : demande d'origine
    } catch (e1) { res = await fetch(req); }
  } else res = await fetch(req);
  if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone());
  return res;
}
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (!mine(url)) return; // les autres applications gèrent leurs propres fichiers

  // Page d'accueil commune et eps-home.js : réseau d'abord comme le reste (04/12/2026 : avant, la copie de la tablette passait d'abord
  // et une publication ne se voyait qu'à la 2e ouverture) ; si le réseau tarde plus de 2,5 s, la copie de la tablette sert tout de suite.
  const fast = Date.now() > FRESH && url.origin === location.origin && (url.pathname === B || url.pathname === B + "index.html" || url.pathname === B + "eps-home.js");
  // Réseau d'abord (toujours à jour), le cache si pas de connexion
  e.respondWith((async () => {
    const cache = await caches.open(CORE);
    if (fast) { const hit = await cache.match(req, { ignoreSearch: true }); if (hit) { const net = netFetch(req, url, cache); e.waitUntil(net.catch(() => {}));
      return Promise.race([net.catch(() => hit), new Promise(r => setTimeout(() => r(hit), 2500))]); } }
    try {
      const res = await netFetch(req, url, cache);
      return res;
    } catch (err) {
      // page demandée sans réseau : la copie du dossier de l'appli (…/volley/, …/crosstraining/…), sinon la page d'accueil
      const dir = url.pathname.startsWith(B) ? url.pathname.slice(B.length).split("/")[0] : "";
      const hit = await cache.match(req, { ignoreSearch: true }) ||
        (req.mode === "navigate" ? (dir && await cache.match(B + dir + "/")) || await cache.match(B) : null);
      if (hit) return hit;
      throw err;
    }
  })());
});
