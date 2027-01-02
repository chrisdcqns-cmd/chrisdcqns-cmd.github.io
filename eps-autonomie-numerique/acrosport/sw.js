// Acrosport EPS — service worker : appli toujours à jour quand il y a du réseau, utilisable hors connexion sinon.
importScripts("../eps-sw.js"); // copie si la version publiée est celle de la tablette, réseau sinon (08/12/2026)
const CORE = "acro-core-v319";
const VIDEOS = "acro-videos-v1";
const CORE_FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "trame-1gt.js"];
// images des figures, prises et échauffements (sorties de la page le 29/11/2026) : gardées sur la tablette pour le hors ligne
const IMG_FILES = ["img/b-003cfacde408.webp", "img/b-00fb4b24d520.webp", "img/b-0166c7373735.webp", "img/b-03a37d589557.webp", "img/b-03d7a980c941.webp", "img/b-0496a38f83ff.webp", "img/b-061ba7494fac.webp", "img/b-0a04fbf63ac6.webp", "img/b-0a5797df4f72.webp", "img/b-0fb8bcd31a3a.webp", "img/b-102834dd41e3.webp", "img/b-12204a45bab0.webp", "img/b-161cdc283e35.webp", "img/b-1899a91dcc6d.webp", "img/b-2132fd21cc1a.webp", "img/b-25613cf01d3d.webp", "img/b-270cc9bf3e4c.webp", "img/b-2a4e0a977e7e.webp", "img/b-2e535ebcd069.webp", "img/b-3494b1a9e53f.webp", "img/b-3777574a12f4.webp", "img/b-393aa97bddd1.webp", "img/b-39b846b3221e.webp", "img/b-3c7c278694e9.webp", "img/b-3e653691c4b8.webp", "img/b-41957b1b332b.webp", "img/b-4595b7e0bcd7.webp", "img/b-475103ae7500.webp", "img/b-4c7714484f80.webp", "img/b-4dce2e3a03fa.webp", "img/b-51e3d60ad82e.webp", "img/b-53be6962dac0.webp", "img/b-54cf6c908349.webp", "img/b-54d941d650f7.webp", "img/b-54e6b9950426.webp", "img/b-5532d15749a3.webp", "img/b-5572df169bf0.webp", "img/b-562845132804.webp", "img/b-59c46a65e4e0.webp", "img/b-5a0b92a67b6a.webp", "img/b-5c8731ebf7d4.webp", "img/b-5f536499a356.webp", "img/b-5fcd25b51c4f.webp", "img/b-659d6aec01e3.webp", "img/b-6753a4dc3594.webp", "img/b-696092cfd1d9.webp", "img/b-69b1ba4f843a.webp", "img/b-6b716aa890fb.webp", "img/b-6b9ace9493b9.webp", "img/b-6f0fda4411f8.webp", "img/b-6f3c974f8994.webp", "img/b-7093267e7cad.webp", "img/b-7375e35b5b2a.webp", "img/b-738b9efe1bf3.webp", "img/b-76f6a8d2b819.webp", "img/b-7c9b77c5c2e0.webp", "img/b-7d65cc403589.webp", "img/b-7ec9942fa226.webp", "img/b-8029fa477b1d.webp", "img/b-8030cb50ac7b.webp", "img/b-891f350164f8.webp", "img/b-8bd8c52659ba.webp", "img/b-8d82461cf226.webp", "img/b-928f2fa73ee7.webp", "img/b-96faa70f5876.webp", "img/b-97aa12473556.webp", "img/b-9823535d0d47.webp", "img/b-9f954199f561.webp", "img/b-9ffac54f7ed3.webp", "img/b-a035e4ffaa36.webp", "img/b-a20aa7729e23.webp", "img/b-a6ee5db91579.webp", "img/b-adcc51ba84a6.webp", "img/b-af3239b20e4b.webp", "img/b-b1077659ab50.webp", "img/b-b19772eef386.webp", "img/b-b41b839888c2.webp", "img/b-b4cc3d251d7b.webp", "img/b-b5310539cb64.webp", "img/b-b65fd02a3526.webp", "img/b-b7b759b6e345.webp", "img/b-bd28fd8edf21.webp", "img/b-bdae933afd46.webp", "img/b-bf0c0fe5fd0b.webp", "img/b-bf3673bc064b.webp", "img/b-c01e6b20642b.webp", "img/b-c0b977f6e9e4.webp", "img/b-c85c40340acf.webp", "img/b-cb7aefe27f01.webp", "img/b-d2ceb148b478.webp", "img/b-d4a8830b8eff.webp", "img/b-d7269c99820a.webp", "img/b-d9040647e181.webp", "img/b-da3494ea629b.webp", "img/b-db92e8dbf79a.webp", "img/b-dcc622cd19cf.webp", "img/b-de73a3744b32.webp", "img/b-de9b5d95e6d0.webp", "img/b-df6c4e029f56.webp", "img/b-e0b67b5c59f0.webp", "img/b-e0eac5dac175.webp", "img/b-e1c8a8d78ba4.webp", "img/b-e5e371c2b7c0.webp", "img/b-e88afb372907.webp", "img/b-e964cb1bbc1b.webp", "img/b-ebc4472dcb95.webp", "img/b-ebffce28f44f.webp", "img/b-ec06ebbf2191.webp", "img/b-ed28433d3c11.webp", "img/b-ee9cd3beebdb.webp", "img/b-f58dab533e69.webp", "img/b-fcbd5ac4f4dc.webp", "img/b-fd04ca5b763d.webp", "img/b-fee80d6dc1f4.webp", "img/b-ff51e7aac3e0.webp", "img/image150.webp", "img/image151.webp", "img/image152.webp", "img/image153.webp", "img/image154.webp", "img/image155.webp", "img/image156.webp", "img/image157.webp", "img/image158.webp", "img/image159.webp", "img/image160.webp", "img/image161.webp", "img/image162.webp", "img/image163.webp", "img/image164.webp", "img/image165.webp", "img/image166.webp", "img/image167.webp", "img/image168.webp", "img/image169.webp", "img/image170.webp", "img/image171.webp", "img/image172.webp", "img/image173.webp", "img/image174.webp", "img/image175.webp", "img/image176.webp", "img/image177.webp", "img/image178.webp", "img/image179.webp", "img/image18.webp", "img/image180.webp", "img/image181.webp", "img/image182.webp", "img/image183.webp", "img/image184.webp", "img/image185.webp", "img/image186.webp", "img/image187.webp", "img/image188.webp", "img/image189.webp", "img/image19.webp", "img/image190.webp", "img/image191.webp", "img/image192.webp", "img/image193.webp", "img/image194.webp", "img/image195.webp", "img/image196.webp", "img/image197.webp", "img/image198.webp", "img/image199.webp", "img/image200.webp", "img/image201.webp", "img/image202.webp", "img/image203.webp", "img/image204.webp", "img/image205.webp", "img/image206.webp", "img/image207.webp", "img/image208.webp", "img/image209.webp", "img/image210.webp", "img/image211.webp", "img/image212.webp", "img/image213.webp", "img/image214.webp", "img/image215.webp", "img/image216.webp", "img/image217.webp", "img/image218.webp", "img/image219.webp", "img/image220.webp", "img/image221.webp", "img/image222.webp", "img/image223.webp", "img/image224.webp", "img/image225.webp", "img/image226.webp", "img/image227.webp", "img/image228.webp", "img/image229.webp", "img/image230.webp", "img/image231.webp", "img/image232.webp", "img/image233.webp", "img/image234.webp", "img/image235.webp", "img/image236.webp", "img/image237.webp", "img/image238.webp", "img/image239.webp", "img/image240.webp", "img/image241.webp", "img/image242.webp", "img/image243.webp", "img/image244.webp", "img/image245.webp", "img/image246.webp", "img/image247.webp", "img/image248.webp", "img/image249.webp", "img/image250.webp", "img/image251.webp", "img/image252.webp", "img/image253.webp", "img/image254.webp", "img/image255.webp", "img/image256.webp", "img/image257.webp", "img/image258.webp", "img/image259.webp", "img/image260.webp", "img/image261.webp", "img/image262.webp", "img/image263.webp", "img/image264.webp", "img/image265.webp", "img/image266.webp", "img/image267.webp", "img/image268.webp", "img/image269.webp", "img/image270.webp", "img/image271.webp", "img/image272.webp", "img/image273.webp", "img/image274.webp", "img/image275.webp", "img/image276.webp", "img/image277.webp", "img/image278.webp", "img/image279.webp", "img/image280.webp", "img/image281.webp", "img/image282.webp", "img/image283.webp", "img/image284.webp", "img/image285.webp", "img/image286.webp", "img/image287.webp", "img/image288.webp", "img/image289.webp", "img/image290.webp", "img/image291.webp", "img/image292.webp", "img/image293.webp", "img/image294.webp", "img/image295.webp", "img/image296.webp", "img/image297.webp", "img/image298.webp", "img/image299.webp", "img/image300.webp", "img/image301.webp", "img/image302.webp", "img/image303.webp", "img/image304.webp", "img/image305.webp", "img/image306.webp", "img/image307.webp", "img/image308.webp", "img/image309.webp", "img/image310.webp", "img/image311.webp", "img/image312.webp", "img/image313.webp", "img/image314.webp", "img/image315.webp", "img/image316.webp", "img/image317.webp", "img/image318.webp", "img/image319.webp", "img/image320.webp", "img/image321.webp", "img/image322.webp", "img/image323.webp", "img/image324.webp", "img/image325.webp", "img/image330.webp", "img/image332.webp", "img/image333.webp", "img/image335.webp", "img/image338.webp", "img/image340.webp", "img/image342.webp", "img/image348.webp", "img/image362.webp", "img/image365.webp", "img/image37.webp", "img/image373.webp", "img/image374.webp", "img/image376.webp", "img/image377.webp", "img/image383.webp", "img/image388.webp", "img/image389.webp", "img/image392.webp", "img/image416.webp", "img/image42.webp", "img/image423.webp", "img/image427.webp", "img/image429.webp", "img/image45.webp", "img/image470.webp", "img/image474.webp", "img/image476.webp", "img/image477.webp", "img/image48.webp", "img/image508.webp", "img/image54.webp", "img/image55.webp", "img/image57.webp", "img/image58.webp", "img/image59.webp", "img/image60.webp", "img/image61.webp", "img/image64.webp", "img/image65.webp", "img/image67.webp", "img/image68.webp", "img/image69.webp", "img/image70.webp", "img/image71.webp", "img/image72.webp", "img/image74.webp", "img/image75.webp", "img/image76.webp", "img/image77.webp", "img/image78.webp", "img/image79.webp", "img/image80.webp"];
const SHARED = ["../eps-lists.js", "../eps-terrain.js", "../eps-terrain.css", "../vendor/polices/archivo-variable.woff2", "../persos/acrosport.webp", "../eps-home.js", "../eps-eval.js", "../eps-shell.js", "../eps-lecons.js", "../eps-banque.js", "../eps-obs.js", "../eps-or.js", "../eps-club.js", "../eps-maniere.js", "../eps-tournoi.js", "../eps-zones.js", "../eps-parcours.js", "../eps-groupes.js", "../eps-guides.js", "../eps-remed-ref.js", "../eps-configurer.js", "../eps-propositions.js", "../eps-tactique.js", "../eps-ref.js", "../eps-culture.js", "../eps-gestes.js", "../eps-qr.js", "../icones/arbitre.webp", "../icones/bilan.webp", "../icones/carnet_eleve.webp", "../icones/chrono.webp", "../icones/coach.webp", "../icones/dispenses.webp", "../icones/echauffement.webp", "../icones/evaluation.webp", "../icones/groupes.webp", "../icones/guide.webp", "../icones/matchs.webp", "../icones/observateur.webp", "../icones/partenaire_en_or.webp", "../icones/planche_tactique.webp", "../icones/quiz.webp", "../icones/rangement.webp", "../icones/sequence.webp", "../icones/situations.webp", "../icones/suivi_lecon.webp", "../icones/tournoi.webp", "../icones/vierge.webp", "../icones/acrosport.webp"]; // fichiers communs (dossier parent), gardés aussi ici pour le hors ligne


/* images : elles ne changent jamais (29/11/2026). À l'installation d'une nouvelle version, on reprend celles déjà sur la tablette (ancien cache)
   au lieu de les retélécharger ; seules les nouvelles viennent du réseau, et une image qui manque n'empêche pas l'installation. */
async function keepImages(c) {
  const olds = (await caches.keys()).filter(k => k.startsWith("acro-core") && k !== CORE);
  const todo = IMG_FILES.slice();
  const one = async u => { if (await c.match(u)) return;
    for (const k of olds) { const hit = await (await caches.open(k)).match(u); if (hit) { await c.put(u, hit); return; } }
    try { const r = await fetch(u); if (r.ok) await c.put(u, r); } catch (err) {} };
  await Promise.all(Array.from({ length: 6 }, async () => { while (todo.length) await one(todo.shift()); }));
}
/* 07/12/2026 : répond au bouton 🔄 (« eps-ver » : sa version, pour savoir si la page est ancienne) */
self.addEventListener("message", e => { if (e.data === "eps-ver" && e.source) e.source.postMessage({ epsVer: CORE }); });
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CORE).then(async c => { await EPSW.installe(c, CORE_FILES.concat(SHARED), "acro-core-v", CORE, (f, t) => { const u = new URL(f, self.location.href); u.searchParams.set("_m", EPSW.marque(CORE) + (t ? "-r" : "")); return fetch(u.href, { cache: "no-cache" }); }); await keepImages(c); /* ⚡ par différence (13/12/2026) */ }).then(() => self.skipWaiting())); /* tolérant (06/12/2026) */
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("acro-core") && k !== CORE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function rangeFrom(cached, req) {
  const buf = await cached.arrayBuffer();
  const m = /bytes=(\d+)-(\d*)/.exec(req.headers.get("range") || "");
  const start = m ? +m[1] : 0;
  const end = m && m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: { "Content-Type": "video/mp4", "Content-Range": `bytes ${start}-${end}/${buf.byteLength}`, "Content-Length": String(end - start + 1), "Accept-Ranges": "bytes" }
  });
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // vidéos : depuis la tablette si elles ont été téléchargées, sinon depuis internet
  if (url.pathname.endsWith(".mp4")) {
    e.respondWith((async () => {
      const cache = await caches.open(VIDEOS);
      const name = url.pathname.replace(/^.*\/v\//, "");
      const hit = await cache.match("v/" + name) || await cache.match(req.url) || await cache.match("/acrosport/v/" + name); // vidéos téléchargées à l'ancienne adresse /acrosport/
      if (hit) return req.headers.get("range") ? rangeFrom(hit, req) : hit;
      return fetch(req);
    })());
    return;
  }

  // images (img/) : copie de la tablette d'abord, sans demander au réseau ; réseau seulement si elle manque
  if (/\/img\/[^/]+\.webp$/.test(url.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(CORE);
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    })());
    return;
  }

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
