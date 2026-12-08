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
  return { mode: mode, commun: commun, vieux: vieux, marque: marque, vu: function (e, m) { var id = e.request.mode === "navigate" ? e.resultingClientId : e.clientId; if (id) M.set(id, Promise.resolve(m)); }, oublie: function () { PUB = {}; } };
})();
