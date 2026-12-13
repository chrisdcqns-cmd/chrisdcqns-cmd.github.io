/* Ouverture sans « ancienne interface puis nouvelle » (08/12/2026, remarque de l'enseignant) : partagé par tous les service workers (importScripts).
   Avant : chaque fichier était redemandé au réseau à chaque ouverture (3 Mo) ; en Wi-Fi lent l'écran de base de l'appli se voyait avant les modules communs, et après
   une publication la page s'ouvrait dans l'ancienne version puis se rechargeait dans la nouvelle.
   Désormais, à l'ouverture d'une page, une seule petite question au serveur : quelle version est publiée ?
   - « same » : c'est celle de la tablette → tout vient de la copie (rapide, une seule version) ; une copie de plus d'une heure est relue en arrière-plan ;
   - « net »  : une version plus récente est publiée → tout vient du serveur, l'ancienne copie n'est ni affichée ni mélangée ; la page n'est pas rechargée ensuite (epsSrc) ;
   - « loc »  : pas de réponse en 1,2 s, pas de réseau → copie de la tablette.
   La décision vaut pour toute la page (par client) : jamais deux versions mélangées. */
var EPSW = (function () {
  var PUB = {}, M = new Map();
  function marque(v) { return Math.floor(Date.now() / 60000) + (v ? "-" + v : ""); }
  /* version publiée d'un service worker ; 0 = inconnue. Redemandée à chaque ouverture de page (gardée ms millisecondes pour ses fichiers) */
  function pub(u, re, ms) { var x = PUB[u]; if (x && Date.now() - x.at < (ms || 60000) && x.n) return Promise.resolve(x.n); if (x && x.p) return x.p; x = PUB[u] = { at: Date.now(), n: 0 };
    x.p = fetch(u + "?v=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.ok ? r.text() : ""; }).then(function (t) { var m = re.exec(t); x.n = m ? +m[1] : 0; x.at = Date.now(); x.p = null; return x.n; }, function () { x.p = null; return 0; }); return x.p; }
  function wait(p, ms) { return Promise.race([p, new Promise(function (r) { setTimeout(function () { r(0); }, ms); })]); }
  /* mode de la page qui demande : choisi à l'ouverture (navigate), suivi par ses fichiers */
  function mode(e, core, url) { var nav = e.request.mode === "navigate", id = nav ? e.resultingClientId : e.clientId; if (!nav && id && M.has(id)) return M.get(id);
    if (nav && url !== "/sw.js") pub("/sw.js", /eps-core-v(\d+)/, 3000); /* appli à service worker propre : la version des fichiers communs aussi */
    var k = core.replace(/\d+$/, ""), mine = +core.slice(k.length), p = wait(pub(url, new RegExp(k + "(\\d+)"), nav ? 3000 : 0), 1200).then(function (n) { return !n ? "loc" : n === mine ? "same" : "net"; });
    if (id) { M.set(id, p); if (M.size > 60) M.delete(M.keys().next().value); } return p; }
  function vieux(r) { var d = Date.parse(r.headers.get("date") || ""); return !d || Date.now() - d > 3600e3; }
  /* copie commune (cache eps-core de la racine) d'un fichier partagé, pour les applis à service worker propre : seulement la version publiée (ou la seule connue sans réseau) */
  function commun(req) { return wait(pub("/sw.js", /eps-core-v(\d+)/), 1200).then(function (n) { return caches.keys().then(function (K) { K = K.filter(function (k) { return /^eps-core-v\d+$/.test(k); }).sort(function (a, b) { return +b.slice(10) - +a.slice(10); });
      var k = n ? (K.indexOf("eps-core-v" + n) >= 0 ? "eps-core-v" + n : "") : K[0]; return k ? caches.open(k).then(function (c) { return c.match(req, { ignoreSearch: true }); }) : null; }); }); }
  self.addEventListener("message", function (e) { if (e.data === "eps-src" && e.source) { var p = M.get(e.source.id), s = e.source; if (p) p.then(function (m) { s.postMessage({ epsSrc: m }); }); } });
  /* ⚡ Mise à jour par différence (13/12/2026, demande de l'enseignant : mises à jour lentes, 21 Mo retéléchargés à chaque publication).
     empreintes.json (outils/empreintes.py, refait à chaque publication) donne l'empreinte du contenu de chaque fichier et la version de chaque
     service worker. À l'installation, un fichier déjà sur la tablette (ancienne copie) n'est repris que si SON CONTENU a exactement l'empreinte
     publiée (vérifiée ici, octet par octet) ; sinon il est téléchargé. Empreintes absentes ou d'une autre publication : tout est téléchargé,
     comme avant. Un fichier téléchargé qui n'a pas la bonne empreinte (copie périmée du serveur de GitHub) est redemandé une fois. */
  var EMP = "/eps-autonomie-numerique/empreintes.json";
  function cle(f) { var p = new URL(f, self.location.href).pathname; return /\/$/.test(p) ? p + "index.html" : p; }
  function h16(res) { return res.clone().arrayBuffer().then(function (b) { return crypto.subtle.digest("SHA-256", b); }).then(function (d) { return Array.prototype.map.call(new Uint8Array(d).slice(0, 8), function (x) { return (x < 16 ? "0" : "") + x.toString(16); }).join(""); }); }
  async function installe(c, files, prefix, core, get) {
    var E = null, n = +core.slice(core.replace(/\d+$/, "").length), sw = new URL("sw.js", self.registration ? self.registration.scope : self.location.href).pathname;
    if (self.location.pathname === "/sw.js") sw = "/sw.js";
    try { var r0 = await fetch(EMP + "?_m=" + marque(core) + "-e", { cache: "no-cache" }); if (r0.ok) { var j = await r0.json(); if (j && j.f && j.sw && +j.sw[sw] === n) E = j.f; } } catch (e) {}
    var OC = []; if (E) { var K = (await caches.keys()).filter(function (k) { return k.indexOf(prefix) === 0 && k !== core && /\d+$/.test(k); }).sort(function (a, b) { return +b.replace(/\D+/g, "") - +a.replace(/\D+/g, ""); }); for (var i = 0; i < K.length; i++) OC.push(await caches.open(K[i])); }
    var st = { repris: 0, net: 0, rate: 0 };
    async function one(f) { var h = E && E[cle(f)];
      if (h) for (var k = 0; k < OC.length; k++) { try { var x = await OC[k].match(f, { ignoreSearch: true }); if (x && x.ok && await h16(x) === h) { await c.put(f, x); st.repris++; return; } } catch (e) {} }
      for (var t = 0; t < 2; t++) { try { var r = await get(f, t); if (!r || !r.ok || r.redirected) throw 0; if (h && t === 0 && await h16(r) !== h) continue; await c.put(f, r); st.net++; return; } catch (e) {} }
      try { await c.add(f); st.net++; } catch (e) { st.rate++; } }
    var todo = files.slice(); await Promise.all([0, 1, 2, 3, 4, 5, 6, 7].map(async function () { while (todo.length) await one(todo.shift()); }));
    return st; }
  return { installe: installe, mode: mode, commun: commun, vieux: vieux, marque: marque, vu: function (e, m) { var id = e.request.mode === "navigate" ? e.resultingClientId : e.clientId; if (id) M.set(id, Promise.resolve(m)); }, oublie: function () { PUB = {}; } };
})();
/* 🔔 Rappel des dispensés (13/12/2026, demande de l'enseignant : « 15 min avant le cours du dispensé, la fin de la dispense et le motif s'il y a ») :
   la notification arrive déjà rédigée, chiffrée pour ce téléphone seul (préparée par les tablettes de l'enseignant, envoyée par le script commun) ;
   le navigateur la déchiffre, on l'affiche. Un appui ouvre la fenêtre 🩹 Dispenses de l'accueil sur la classe du cours. Partagé par tous les service workers. */
self.addEventListener("push", function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (er) { try { d = { b: e.data.text() }; } catch (er2) {} }
  e.waitUntil(self.registration.showNotification(d.t || "🩹 Dispensés", { body: d.b || "Ouvre l'appli pour voir les dispensés du jour.", tag: d.g || "eps-disp", renotify: true, icon: "/eps-autonomie-numerique/icones/dispenses.webp", badge: "/eps-autonomie-numerique/icones/dispenses.webp", data: { u: d.u || "/eps-autonomie-numerique/?ouvrir=dispenses" } }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close(); var u = (e.notification.data && e.notification.data.u) || "/eps-autonomie-numerique/?ouvrir=dispenses";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (L) {
    for (var i = 0; i < L.length; i++) if (L[i].url.indexOf("/eps-autonomie-numerique/") >= 0 && "navigate" in L[i]) return L[i].navigate(u).then(function (c) { return c && c.focus(); });
    return self.clients.openWindow(u);
  }));
});
