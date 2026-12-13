# Basket-ball (CA4) — notes de l'appli

- `index.html` autonome (repère `eps-source-directe`), couleur `#A4161A`, code d'appli `bk`, dossier `basket`. Charte commune : `../CLAUDE.md`.
- Deux formes de jeu (`MODES`) : `3` = 3 contre 3 (demi-terrain, terrain `basket3` d'eps-tactique.js) et `4` = 4 contre 4 (tout terrain, `basket`). Durée, score qui arrête le match, temps pour tirer, boutons de points et règles : paramètres `m3_*` / `m4_*` (`modeCfg`). La forme du jour est choisie par l'enseignant (`j.mode`) ; `j.libre` laisse le choix aux équipes (sessionStorage `bk_mode`).
- Une tablette par équipe : classe (écran commun) → équipe → accueil d'équipe (leçon du jour commune, match, rencontres, observer, planche, bilan, règles, échauffement). Sans classe : règles, systèmes de jeu, échauffement.
- Magasin `bk.v1` (`EPSD.store`, préfixe `bk|`, relevé toutes les 6 s par `EPSD.syncOne`) : `e|<classe>` équipes, `j|<classe>|<jour>` leçon du jour (forme, terrains, bonus, rotations `r`), `m|…` matchs (`ev` : points `p`, bonus `b`, fautes `f` ; `by` = tablette qui tient la marque, les autres sont en lecture), `o|…` observations (`coll`, `ind`, `tir`), `p|<classe>|<équipe>|…` schémas, `b|…` bilans d'équipe. Tout élément porte `cls`.
- Rencontres (`rencontres(ids, nt)`) : toutes les équipes se rencontrent ; par rotation, au plus `nt` matchs, les équipes au repos sont affectées à un terrain (arbitrage, observation). Match d'une rotation : identifiant fixe `matchId` (les tablettes ouvrent le même match).
- Observation : indicateurs dans `indic(o)` ; seuils `seuil_tir`, `seuil_reu`, `seuil_eff` (« orange ; vert ») ; zones de tir `zoneTir` (raquette, mi-distance, derrière l'arc : distance au panier (16 ; 75) > 67,5).
- **Bouton de la barre du haut** `#modeBar` (demande de l'enseignant) : forme de jeu affichée `modeVu()` ; enseignant = forme du jour de la classe (`jourSet`), élève = seulement si `j.libre`, sans classe = choix local `S.modeLoc`. `📋` à côté : planche commune en direct (enseignant) ou planche de l'équipe (élève). Sous-titre et tuile « en construction » tant que l'enseignant ne dit pas de le retirer.
- Fiches d'observation (d'après les ressources des académies de Martinique, Nice, Lyon, Nancy-Metz) : `coll` 6 compteurs (0 panier, 1 tir manqué, 2 balle perdue, 3 tir en position favorable **en plus**, 4 contre-attaque, 5 ballon gagné), `ind` 8 compteurs (0 tir réussi, 1 manqué, 2 passe, 3 perte, 4 ballon gagné, 5 rebond, 6 passe décisive, 7 faute) ; `o.simple` (case du jour) garde 3 / 4 compteurs ; `o.pf` / `o.cs` = bilan avec le joueur ; contrat d'équipe `b.ct = {k, v}` ; seuil « orange ; vert » inversé quand le premier est le plus grand (`seuil_perte`).
- Situations `SITS` (17, source académique sur chacune, `d` = schéma) : visibles des élèves seulement si l'enseignant les montre (`c|sits` → `on`) ; `conseilSit(o)` propose **à l'enseignant seulement** (13/12/2026 ; fiche terminée et colonne « Situation conseillée » du Suivi, `conseilEq`) une situation selon l'indicateur le plus faible ; copiées dans la banque commune par `window.EPS_REMED_APP.basket` (fusion à la fin d'eps-remed-ref.js).
- Planche : `SYS` = systèmes de jeu prêts (coordonnées du terrain `basket3` ou `basket`) ; éditeur `EPSTAC.editor` ; l'enseignant envoie par `EPSD.plan.send`.
- Communs : `EVBK` (`EPSE.store`, grille CA4 proposée, `groups` = équipes), `EPSTBK` (`EPST.init`), `EPS_TRAMES` (`bk-3c3-4c4`, 8 leçons en brouillon), `epsCheck`, `epsNiveaux`, `epsTabInfo` (équipe), `epsGroupesLog`.
- Tests : scénario complet enseignant / élève et synchronisation avec le faux script (`outils/tests/t_basket.py`, `t_basket_sync.py`).
- 27/11/2026 : la leçon du jour de l'enseignant (`vProf`) est le seul écran de suivi (`window.epsCtlOwn`) : ✋ appels en tête, puis les terrains (`terrainsBK` → `EPSD.courts`, 2 terrains côte à côte par défaut : `nt` vaut 2 quand rien n'est réglé). `epsTabInfo().lieu` = terrain du match en cours.
- Terrains dessinés : 👁 équipes au repos de la rotation (`rot.off`) sur le côté extérieur de leur terrain.
- 🚫 Terrains fermés : `terA(j)` = terrains utilisés, `terN(j, mi)` = terrain du match n° mi d'une rotation (au lieu de `mi+1`) ; `rencontres` reçoit `terA(j).length`.
- 📡 onglet Suivi commun : `S.suivi` (1 = suivi : terrains, rotations, matchs, classement, observations ; 0 = Séquence : réglages du jour, équipes, rencontres, schémas), `epsCtlOwn.on()`.
- Terrains dessinés : 3 contre 3 = 4 demi-terrains (`demi4`, `nt` = 4 par défaut), 4 contre 4 = 2 terrains entiers (`duo`, `nt` = 2 par défaut) ; un autre nombre = grille simple avec le tracé correspondant.
- **28/11/2026 (bilan commun)** : évaluation : `evbkItems(e, classe)` alimente « 📊 Ses résultats » et la proposition (`tech` : efficacité observée ; `tact` : matchs gagnés par l'équipe).

## 🏀 Placer les équipes, demi-groupes, résultats (04/12/2026)
- 📡 Suivi : `bkPlace` (glisser les équipes sur les terrains, `kDnd`) → « 📤 Envoyer » ajoute une rotation `{m:[[a,b] | null par terrain], off, man:1}` (terrains vides = null, gérés par `prochain`, `rotHtml`).
- ✂ Demi-groupes : enregistrement `d|classe|jour` ; `eqs()` ajoute « Équipe A / B » (id `équipe-a/-b`, `demi:1`) ; `eqsBase()` = équipes enregistrées ; `eqSave` ne garde jamais les demi-groupes.
- `mtListBK` : résultats du jour (score, fautes, marqueurs, indicateurs des fiches d'observation).

## 🧩 Outils à manipuler (13/12/2026)
- 👁 Vue élève → « 🧩 Outils à manipuler » (mécanisme commun, voir `../CLAUDE.md`) : `window.epsOutils` déclaré juste avant `EPSG_Q`. Ici : fiches à compteurs (une par type d'`OBS`), match, planche : `outilEq`, `outilObs`, `outilMatch`. Tout nouvel outil que les élèves manipulent s'ajoute à cette liste ; test `outils/tests/t_outils.py`.

## Schémas classés et exercices de défense (13/12/2026)
- Chaque schéma (`SYS`) porte `cat` (Attaque / Défense) et `th` (thème de travail) ; filtre « Tout / Attaque / Défense » en haut de l'écran Systèmes (`A.sysCat`, `S.sysCat`).
- Nouveaux schémas très simples et nouvelles situations d'attaque et de défense (thème « Défendre »), rédigés par Claude : à relire.
