/* Trame de séquence proposée (fiches de leçon communes, eps-lecons.js) : créée en brouillon par « 📥 Trame proposée ».
   08/12/2026 (demande de l'enseignant) : pas de situations, une thématique par position du voltigeur + positions déjà vues à valider à l'échauffement,
   pour aller vers une composition. th = objectifs du jour (window.epsLecThema, index.html) : main = thématique, rev = à revoir, et 0 = et / ou, nb 0 = sans limite. */
(window.EPS_TRAMES = window.EPS_TRAMES || []).push({
  id: "acro-voltigeur-7",
  nom: "Acrosport · 7 leçons par position du voltigeur",
  voie: "gt",
  seq: "Acrosport par position du voltigeur",
  sources: "démarche de l'enseignant (thématiques par position du voltigeur) ; programme EPS LGT 2019, CA3.",
  lecons: [
    { num: "1", titre: "Horizontale", but: "Réaliser 4 pyramides à l'horizontale.", th: { main: [{ t: "horiz", n: 4 }], rev: [], et: 0, nb: 0 }, mat: "Tapis, une tablette par groupe" },
    { num: "2", titre: "Équerre", but: "À l'échauffement, valider 2 pyramides à l'horizontale.\nRéaliser 4 pyramides à l'équerre.", th: { main: [{ t: "equerre", n: 4 }], rev: [{ t: "horiz", n: 2 }], et: 0, nb: 0 }, mat: "Tapis, une tablette par groupe" },
    { num: "3", titre: "Position redressée", but: "À l'échauffement, valider 2 pyramides à l'équerre et / ou 2 à l'horizontale.\nRéaliser 4 pyramides en position redressée.", th: { main: [{ t: "redresse", n: 4 }], rev: [{ t: "equerre", n: 2 }, { t: "horiz", n: 2 }], et: 0, nb: 0 }, mat: "Tapis, une tablette par groupe" },
    { num: "4", titre: "ATR", but: "À l'échauffement, valider 2 pyramides en position redressée et / ou 2 à l'équerre.\nRéaliser 2 pyramides à l'ATR, avec un pareur.", th: { main: [{ t: "atr", n: 2 }], rev: [{ t: "redresse", n: 2 }, { t: "equerre", n: 2 }], et: 0, nb: 0 }, mat: "Tapis doublés pour l'ATR, une tablette par groupe" },
    { num: "5", titre: "Composer l'enchaînement", but: "Choisir ses pyramides dans ses favoris, les placer sur le tapis et les relier.", mat: "Tapis, une tablette par groupe" },
    { num: "6", titre: "Répétition générale", but: "Présenter l'enchaînement complet à un autre groupe, puis le corriger d'après son retour.", mat: "Tapis, une tablette par groupe" },
    { num: "7", titre: "Évaluation", but: "Présenter l'enchaînement devant un public et des juges.", mat: "Tapis, une tablette par groupe" }
  ]
});
