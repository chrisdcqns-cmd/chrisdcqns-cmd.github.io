// EPS – Autonomie et Numérique : service worker de la racine.
// Il gère la page d'accueil, les fichiers communs (eps-*.js, vendor/) et TOUTES les applis du dossier qui n'ont pas
// leur propre service worker (toute nouvelle appli est donc prise en charge sans rien ajouter à mine()).
// Acrosport, Escalade, OrienRun, CO Course et Pose des balises (OWN) gardent le leur : leurs requêtes ne sont pas touchées ici ;
// ces service workers gardent eux-mêmes une copie des fichiers communs (voir SHARED dans chacun).
const CORE = "eps-core-v632";
const B = "/eps-autonomie-numerique/"; // adresse des applications
const CORE_FILES = [B + "icones/arbitre.webp", B + "icones/bilan.webp", B + "icones/chrono.webp", B + "icones/coach.webp", B + "icones/dispenses.webp", B + "icones/echauffement.webp", B + "icones/evaluation.webp", B + "icones/groupes.webp", B + "icones/matchs.webp", B + "icones/observateur.webp", B + "icones/partenaire_en_or.webp", B + "icones/rangement.webp", B + "icones/sequence.webp", B + "icones/situations.webp", B + "icones/suivi_lecon.webp", B + "icones/vierge.webp", "/", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", B, B + "index.html", B + "course-orientation/", B + "course-orientation/index.html", B + "acrosport/", B + "escalade/", B + "orientation/", B + "co-eval/", B + "terrain/", B + "eps-home.js", B + "eps-sw.js", B + "eps-lists.js", B + "hors-ligne.json", B + "eps-eval.js", B + "eps-shell.js", B + "eps-guides.js", B + "eps-lecons.js", B + "eps-banque.js", B + "eps-obs.js", B + "eps-or.js", B + "eps-club.js", B + "eps-maniere.js", B + "eps-tournoi.js", B + "eps-zones.js", B + "eps-qr.js", B + "eps-groupes.js", B + "eps-remed-ref.js", B + "eps-tactique.js", B + "eps-ref.js", B + "eps-culture.js", B + "referentiel/", B + "referentiel/index.html", B + "tactique/", B + "tactique/index.html", B + "tournoi/", B + "tournoi/index.html", B + "boite/", B + "boite/index.html", B + "quiz/", B + "quiz/index.html", B + "carnet/", B + "carnet/index.html", B + "espace/", B + "evars/", B + "espace/index.html", B + "attestation/", B + "attestation/index.html", B + "guide/", B + "guide/index.html", B + "guide/contenu.js", B + "guide/img/accueil-eleve.jpg", B + "guide/img/accueil-prof.jpg", B + "guide/img/acro-eleve.jpg", B + "guide/img/acro-prof.jpg", B + "guide/img/attestation.jpg", B + "guide/img/bad-eleve.jpg", B + "guide/img/bad-prof.jpg", B + "guide/img/bilans.jpg", B + "guide/img/bk-eleve.jpg", B + "guide/img/bk-prof.jpg", B + "guide/img/bia-eleve.jpg", B + "guide/img/bia-prof.jpg", B + "guide/img/hb-eleve.jpg", B + "guide/img/hb-prof.jpg", B + "guide/img/ult-eleve.jpg", B + "guide/img/ult-prof.jpg", B + "guide/img/carnet.jpg", B + "guide/img/ccf-eleve.jpg", B + "guide/img/ccf-prof.jpg", B + "guide/img/classe.jpg", B + "guide/img/console.jpg", B + "guide/img/controle.jpg", B + "guide/img/ct-eleve.jpg", B + "guide/img/ct-prof.jpg", B + "guide/img/dan-eleve.jpg", B + "guide/img/dan-prof.jpg", B + "guide/img/esc-eleve.jpg", B + "guide/img/esc-prof.jpg", B + "guide/img/espace-prof.jpg", B + "guide/img/espace.jpg", B + "guide/img/evaluation.jpg", B + "guide/img/lecon-cours.jpg", B + "guide/img/lecon-eleve.jpg", B + "guide/img/lecon-fiche.jpg", B + "guide/img/ma-classe.jpg", B + "guide/img/mon-espace.jpg", B + "guide/img/ori-eleve.jpg", B + "guide/img/ori-prof.jpg", B + "guide/img/outils.jpg", B + "guide/img/partage.jpg", B + "guide/img/planche-prof.jpg", B + "guide/img/planche-recue.jpg", B + "guide/img/quiz.jpg", B + "guide/img/rel-eleve.jpg", B + "guide/img/rel-prof.jpg", B + "guide/img/step-eleve.jpg", B + "guide/img/step-prof.jpg", B + "guide/img/vol-eleve.jpg", B + "guide/img/vol-prof.jpg", B + "vendor/qrlib.js", B + "vendor/jszip.min.js", B + "vendor/pdf-lib.min.js", B + "vendor/leaflet/leaflet.js", B + "vendor/leaflet/leaflet.css", B + "vendor/leaflet/images/marker-icon.png", B + "vendor/leaflet/images/marker-icon-2x.png", B + "vendor/leaflet/images/marker-shadow.png", B + "vendor/leaflet/images/layers.png", B + "vendor/leaflet/images/layers-2x.png", B + "console/", B + "console/index.html", B + "console/manifest.webmanifest", B + "console/console-180.png", B + "console/console-192.png", B + "console/console-512.png", B + "relais/", B + "relais/index.html", B + "volley/", B + "volley/index.html", B + "volley/echauffement-temps1.webp", B + "volley/echauffement-temps2.webp", B + "volley/trame-situations.js", B + "badminton/", B + "badminton/index.html", B + "badminton/echauffement-deplacements.webp", B + "danse/", B + "danse/index.html", B + "edt/", B + "edt/index.html", B + "edt/manifest.webmanifest", B + "edt/edt-180.png", B + "edt/edt-192.png", B + "edt/edt-512.png", B + "appel-as/", B + "appel-as/index.html", B + "ccf/", B + "ccf/index.html", B + "ccf/docs/esc-pro-1.webp", B + "ccf/docs/esc-pro-2.webp", B + "ccf/docs/esc-pro-3.webp", B + "ccf/docs/esc-pro.pdf", B + "crosstraining/", B + "crosstraining/index.html", B + "crosstraining/scinde.html", B + "crosstraining/ct-plus.js", B + "crosstraining/ct-saisie.js", B + "crosstraining/ct-biblio.js", B + "crosstraining/ct-savoir.js", B + "crosstraining/ct-direct.js", B + "crosstraining/ct-carnet.js", B + "crosstraining/img/etir/abdos-1.webp", B + "crosstraining/img/etir/abdos-2.webp", B + "crosstraining/img/etir/adduc-1.webp", B + "crosstraining/img/etir/adduc-2.webp", B + "crosstraining/img/etir/avbras-1.webp", B + "crosstraining/img/etir/avbras-2.webp", B + "crosstraining/img/etir/biceps-1.webp", B + "crosstraining/img/etir/biceps-2.webp", B + "crosstraining/img/etir/deltoide-1.webp", B + "crosstraining/img/etir/deltoide-2.webp", B + "crosstraining/img/etir/dos-1.webp", B + "crosstraining/img/etir/dos-2.webp", B + "crosstraining/img/etir/epaules-1.webp", B + "crosstraining/img/etir/epaules-2.webp", B + "crosstraining/img/etir/fessiers-1.webp", B + "crosstraining/img/etir/fessiers-2.webp", B + "crosstraining/img/etir/fessiersdebout-2.webp", B + "crosstraining/img/etir/flancs-1.webp", B + "crosstraining/img/etir/flancs-2.webp", B + "crosstraining/img/etir/ischios-1.webp", B + "crosstraining/img/etir/ischios-2.webp", B + "crosstraining/img/etir/mollets-1.webp", B + "crosstraining/img/etir/mollets-2.webp", B + "crosstraining/img/etir/molletsmur-1.webp", B + "crosstraining/img/etir/molletsmur-2.webp", B + "crosstraining/img/etir/nuque-1.webp", B + "crosstraining/img/etir/nuque-2.webp", B + "crosstraining/img/etir/pecto-1.webp", B + "crosstraining/img/etir/pecto-2.webp", B + "crosstraining/img/etir/pectocoude-1.webp", B + "crosstraining/img/etir/pectocoude-2.webp", B + "crosstraining/img/etir/pectodos-1.webp", B + "crosstraining/img/etir/pectodos-2.webp", B + "crosstraining/img/etir/psoas-1.webp", B + "crosstraining/img/etir/psoas-2.webp", B + "crosstraining/img/etir/quadri-1.webp", B + "crosstraining/img/etir/quadri-2.webp", B + "crosstraining/img/etir/rotation-1.webp", B + "crosstraining/img/etir/rotation-2.webp", B + "crosstraining/img/etir/triceps-1.webp", B + "crosstraining/img/etir/triceps-2.webp", B + "crosstraining/img/etir/tricepsdos-1.webp", B + "crosstraining/img/etir/tricepsdos-2.webp", B + "crosstraining/img/carnet/couverture.png", B + "crosstraining/img/carnet/p-cardio.png", B + "crosstraining/img/carnet/p-renfo.png", B + "crosstraining/img/carnet/p-force.png", B + "crosstraining/img/carnet/p-endurance.png", B + "crosstraining/img/carnet/p-condition.png", B + "crosstraining/img/carnet/m-R.png", B + "crosstraining/img/carnet/m-M.png", B + "crosstraining/img/carnet/m-C.png", B + "step/", B + "step/index.html", B + "step/export.js", B + "basket/", B + "basket/index.html", B + "biathlon/", B + "biathlon/index.html", B + "natation/", B + "natation/index.html", B + "tennistable/", B + "tennistable/index.html", B + "handball/", B + "handball/index.html", B + "ultimate/", B + "ultimate/index.html", B + "icones/acrosport.webp", B + "icones/escalade.webp", B + "icones/course_orientation.webp", B + "icones/relais_vitesse.webp", B + "icones/volley_ball.webp", B + "icones/badminton.webp", B + "icones/danse.webp", B + "icones/cross_training.webp", B + "icones/step.webp", B + "icones/basket_ball.webp", B + "icones/biathlon.webp", B + "icones/natation.webp", B + "icones/tennis_de_table.webp", B + "icones/handball.webp", B + "icones/ultimate.webp", B + "icones/ccf.webp", B + "icones/planche_tactique.webp", B + "icones/boite_a_outils.webp", B + "icones/tournoi.webp", B + "icones/quiz.webp", B + "icones/carnet_eleve.webp", B + "icones/emploi_du_temps.webp", B + "icones/console_ordinateur.webp", B + "icones/appel_as.webp", B + "icones/attestation_numerique.webp", B + "icones/espace_eleve.webp", B + "icones/telephones_eleves.webp", B + "icones/suivi_et_competences.webp", B + "icones/textes_officiels.webp", B + "icones/guide.webp", B + "icones/reglages.webp", B + "icones/evars.webp", B + "icones/co_course.webp", B + "icones/pose_des_balises.webp", B + "icones/orienrun.webp", B + "mon-bilan/", B + "mon-bilan/index.html", B + "installer/", B + "installer/index.html", B + "eleves/", B + "eleves/index.html", B + "eleves/manifest.webmanifest"];
importScripts("/eps-autonomie-numerique/eps-sw.js"); // choix copie / réseau, partagé avec les applis à service worker propre
// Bibliothèques externes utilisées par Relais Vitesse (lecture Excel, polices)
const EXT = /^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|cdn\.sheetjs\.com|unpkg\.com\/leaflet@|fonts\.googleapis\.com|fonts\.gstatic\.com)\//; /* 11/12/2026 : SheetJS officiel, Leaflet (cartes de CO) gardés hors ligne */

self.addEventListener("install", e => {
  /* copie hors ligne prise sur le site lui-même (repère ?_m, sans cache) : jamais une ancienne version gardée par le CDN */
  const m = EPSW.marque(CORE); /* avec la version : jamais une copie demandée juste avant la publication */
  e.waitUntil(caches.open(CORE).then(c => Promise.all(CORE_FILES.map(f => {
    const u = new URL(f, location.origin); u.searchParams.set("_m", m);
    return fetch(u.href, { cache: "no-cache" }).then(r => { if (!r.ok || r.redirected) throw 0; return c.put(f, r); }).catch(() => c.add(f)).catch(() => {}); /* un fichier qui manque n'empêche plus l'installation (06/12/2026) : il sera gardé à sa première ouverture */
  }))).then(() => self.skipWaiting()));
});
/* version de cette tablette, demandée par les pages (pastille 🟢 / 🔴 du bouton 🔄, eps-home.js) */
/* « eps-fresh » (bouton 🔄 de l'enseignant, 04/12/2026) : pendant 1 min, plus de copie rapide (accueil, eps-home.js) : tout vient du serveur */
let FRESH = 0;
self.addEventListener("message", e => { if (e.data === "eps-ver" && e.source) e.source.postMessage({ epsVer: CORE }); if (e.data === "eps-fresh") EPSW.oublie(), FRESH = Date.now() + 60000; });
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
    return true; /* 06/12/2026 : les applis à service worker propre (OWN) passent aussi par ici tant que le leur n'est pas installé sur la tablette
                    (une appli jamais ouverte en ligne affichait « site inaccessible » sans réseau) ; une fois le leur installé, il prend la main */
  }
  return EXT.test(url.href);
}

async function netFetch(req, url, cache, garde) { /* garde : page d'une version plus récente → l'ancienne copie n'est pas mélangée */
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
  if (res && (res.type === "opaque" || (url.origin !== location.origin ? res.ok : okSame(res))) && !(garde && await cache.match(req, { ignoreSearch: true }))) cache.put(req, res.clone());
  return res;
}
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (!mine(url)) return; // les autres applications gèrent leurs propres fichiers
  /* vidéos (10/12/2026, ressources hors ligne) : la copie de la tablette (acro-videos…, voir hors-ligne.json) si elle existe, sinon le réseau ;
     jamais recopiées dans eps-core (elles y prendraient une deuxième fois la place) */
  if (url.origin === location.origin && /\.mp4$/i.test(url.pathname)) { e.respondWith(caches.match(url.origin + url.pathname).then(h => h ? (req.headers.get("range") ? plage(h, req) : h) : fetch(req))); return; }

  // Page d'accueil commune et eps-home.js : 2,5 s au réseau, puis la copie (04/12/2026) ; pages 3,5 s ; fichiers 8 s ; 🔄 de l'enseignant (FRESH) : 15 s
  const fast = Date.now() > FRESH && url.origin === location.origin && (url.pathname === B || url.pathname === B + "index.html" || url.pathname === B + "eps-home.js");
  e.respondWith((async () => {
    const cache = await caches.open(CORE);
    // copie de la tablette : l'adresse elle-même, sinon (page) celle du dossier de l'appli (…/volley/, …/volley/index.html)
    const dir = url.pathname.startsWith(B) ? url.pathname.slice(B.length).split("/")[0] : "";
    const hit = (await cache.match(req, { ignoreSearch: true })) || (req.mode === "navigate" && dir ? (await cache.match(B + dir + "/")) || (await cache.match(B + dir + "/index.html")) : null);
    const same = url.origin === location.origin, md = same && Date.now() > FRESH ? await EPSW.mode(e, CORE, "/sw.js") : "";
    if (hit && (md === "same" || md === "loc")) { if (md === "same" && EPSW.vieux(hit)) e.waitUntil(netFetch(req, url, cache).catch(() => {})); return hit; }
    if (hit && md === "net") return netOr(netFetch(req, url, cache, true), hit, req.mode === "navigate" ? 6000 : 15000, () => EPSW.vu(e, "loc"));
    const net = netFetch(req, url, cache, md === "net"); e.waitUntil(net.catch(() => {}));
    if (hit) return netOr(net, hit, Date.now() < FRESH ? 15000 : fast ? 2500 : req.mode === "navigate" ? 3500 : 8000);
    try { return await net; }
    catch (err) { if (req.mode === "navigate") return offlinePage(); throw err; }
  })());
});
/* 📶 Réseau faible ou perdu (06/12/2026, l'enseignant a vu « site inaccessible » sur des tablettes qui avaient perdu la connexion) : quand la tablette
   a une copie, le réseau a quelques secondes pour répondre ; au-delà, ou s'il répond mal (erreur, portail Wi-Fi qui redirige ailleurs), la copie sert
   tout de suite ; la réponse du réseau, si elle arrive, met la copie à jour pour la prochaine ouverture. Page jamais gardée et pas de réseau : page
   « Pas de réseau » de l'appli (plus l'écran d'erreur du navigateur). */
async function plage(h, req) { const buf = await h.arrayBuffer(), m = /bytes=(\d+)-(\d*)/.exec(req.headers.get("range") || ""), a = m ? +m[1] : 0, b = m && m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(a, b + 1), { status: 206, headers: { "Content-Type": "video/mp4", "Content-Range": `bytes ${a}-${b}/${buf.byteLength}`, "Content-Length": String(b - a + 1), "Accept-Ranges": "bytes" } }); }
function okSame(r) { try { return !!r && r.ok && (!r.url || new URL(r.url).origin === self.location.origin); } catch (e) { return false; } } /* jamais garder la page d'un portail Wi-Fi */
function netOr(net, hit, ms, vieux) { if (!hit) return net; return new Promise(res => { let done = 0; const fin = x => { if (!done) { done = 1; res(x); } }, old = () => { if (!done && vieux) vieux(); fin(hit); }, t = setTimeout(old, ms);
  net.then(r => { clearTimeout(t); let bad = !r || !(r.ok || r.type === "opaque"); try { if (r && r.url && new URL(r.url).origin !== self.location.origin && r.type !== "opaque") bad = true; } catch (x) {} bad ? old() : fin(r); }, () => { clearTimeout(t); old(); }); }); }
function offlinePage() { return new Response('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pas de réseau</title><body style="margin:0;font:18px/1.45 system-ui,sans-serif;background:#F5F3EE;color:#14171C;display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center"><div style="padding:24px;max-width:520px"><h1 style="font-size:26px;margin:0 0 10px">Pas de réseau</h1><p style="margin:0 0 18px">Cette page n\'est pas encore gardée sur la tablette. Ouvre-la une fois avec du réseau : elle marchera ensuite sans connexion. Les autres activités déjà ouvertes restent utilisables.</p><button onclick="location.reload()" style="min-height:52px;padding:0 22px;font:800 17px system-ui;border:0;border-radius:4px;background:#14171C;color:#fff">Réessayer</button> <a href="/eps-autonomie-numerique/" style="display:inline-flex;align-items:center;min-height:52px;padding:0 22px;font:800 17px system-ui;border:1.5px solid #14171C;border-radius:4px;color:#14171C;text-decoration:none;margin-left:6px">Accueil</a></div></body></html>', { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }); }

