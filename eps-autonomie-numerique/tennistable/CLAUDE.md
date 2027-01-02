# Tennis de table (CA4) : montée-descente, compteur de l'arbitre, situations

Créée le 13/12/2026 (demande de l'enseignant). Dossier `tennistable/` (sans tiret : le nom sert de clé d'objet dans les fichiers communs), code `tt`, couleur `#B91C1C` (clair `#FBE7E7`). Page = source (`eps-source-directe`), modèle commun, bâtie sur `natation/`. Icône `icones/tennis_de_table.webp`.

## Le principe : une tablette par table
- « 🏓 Ma table » : l'arbitre touche une fois le numéro de sa table (`S.tab`, session), voit les deux joueurs du tour de la montée-descente, « ▶ Commencer le match », « Qui sert en premier ? ».
- Compteur (`vRun`) : un appui sur la moitié d'un joueur = un point (`r.p`), le serveur est surligné (`serveur(r)` : `srv` services chacun, un seul à `pts−1` partout), annonce du score (le serveur d'abord), « ↩ Annuler le dernier point » (même après la fin, tant que le résultat n'est pas validé), `gagnant(r)` : `pts` points avec `ecart` d'écart, « ✓ Valider le résultat ».
- « ⚔️ Match libre » : deux joueurs choisis, même compteur. Les dispensés du jour (`eps.disp.v1`) ne jouent pas (arbitres).

## Montée-descente (ancien moteur propre, remplacé le 13/12/2026 : voir plus bas)
- `mdLancer` (au hasard, ou « d'après les résultats » : victoires puis différence de points), `t` = paires par table (table 1 = la plus haute), `att` = attente.
- `mdSuivant` : le gagnant de la table i monte en i−1 (reste en 1), le perdant descend en i+1 ; à la dernière table, le perdant part en attente et le premier qui attend entre (sans attente, il reste). Une table sans résultat : les joueurs restent (le premier compte comme gagnant). Historique `hist`.
- Suivi enseignant : nombre de tables (− / +), points (7 / 11 / 21), tables dessinées (vert = fini, orange = en cours avec le score), « ▶ Tour suivant » (confirmation si des tables n'ont pas fini), « Arrêter », matchs du jour, **situation conseillée pour l'enseignant seulement** (`conseilJ` d'après la part de points gagnés).

## Situations (15, `SITS`, thèmes = problèmes)
Match, Renvoyer, Servir, Placer la balle, Les effets, Accélérer, Se déplacer, Double, Arbitrer. Sources : éduscol CA4 tennis de table, SNEP-FSU (2023), comité du Calvados / USEP / DSDEN 14, C. Sève (revue EP.S), ou Claude ; toutes à relire. Montrées aux élèves après « 👁 Montrer aux élèves ».

## Enseignant
Bilans : matchs, victoires, points sur la séquence, export `.csv`, export commun (`bil-ev`). Évaluation `EVTT` (CA4 : gain des matchs 6, construire le point 6, s'entraîner 4, arbitrer 4 ; proposition « gain » d'après les matchs). Trame « Tennis de table · séquence de 7 leçons » (brouillon).

## Données
Magasin `tt.v1` (`EPSD.store`, préfixe `tt|`) : `j|`, `m|`, `r|`, `c|sits`.

## Outils (`window.epsOutils`)
Le compteur de l'arbitre, un match qui se termine, ma table en montée-descente (démonstrations en mémoire `DEMO`, `MDDEMO`).

Test : `outils/tests/t_tennistable.py`.

## 📋 Règles du match (13/12/2026, demande de l'enseignant)
- `g|<id>` (règles prêtes `REG0` « d-… », modifiables : la version modifiée garde l'id ; supprimer = `off:1`). Écran `vRegs` (liste, « ▶ Règle du jour ») et éditeur `vReg` : découpage de chaque demi-table (profondeur 1-3 depuis le filet × largeur 1-3 vue par le frappeur), zones bonifiées (+`bz`) ou interdites (le point va à l'adversaire), frappes bonifiées (+`bc`) ou interdites (paramètre `coups`), **handicap** (`pour` : les deux, joueur 1 ou joueur 2), **gagner ou perdre avec la manière** (`man` : zones ★, frappes ★, % minimal ; points de match `pts_man` 4 / 3 / 2 / 1).
- Règle du jour `jour.reg`, copiée dans chaque match (`cfg.reg`). Avec une règle : table dessinée (`tableSvg`, demi-table de gauche = joueur 1), l'arbitre touche la frappe gagnante (facultatif) puis l'endroit où la balle est tombée (`ptVal`), ou « ✗ Faute de … » ; `r.x[i]` = {k, z, c, v, m} ; `score` additionne les valeurs ; `manOk`, `ptsMatch`, `r.pm` à la validation. Sans règle : le compteur simple.
- 4 situations reliées à une règle (`reg`) : bouton « 📋 En faire la règle du jour ». Outils : « La table à zones », « Gagner avec la manière ».
- Partenaire en or : bibliothèque « tt » proposée par défaut (`eps-or.js` `DEFLIB`).

## Reprise des outils existants (13/12/2026, demande de l'enseignant : « reprendre l'existant plutôt que recréer »)
- **Gagner ou perdre avec la manière = l'outil commun `eps-maniere.js`** (celui du badminton), généralisé par un profil d'activité `PF` (badminton : demi-terrain 6,70 m, volant ; tennis de table : demi-table 1,37 m × 1,525 m, balle, coups lift / smash / coupé / service / revers, découpages tiers, moitiés, bandes de 30 cm). Encart `EPSMAN.mini` dans le Suivi, entrée Bibliothèque, bouton dans l'éditeur de règles et dans la situation « Gagner avec la manière » (`man:1`). Le contrat « manière » de mes règles (`g.man`) n'est plus proposé (les anciennes règles qui l'avaient le gardent).
- **Multicompteur à contrat** (eps-lecons.js) : `CTOPP.tt`, contrats `CTDEF.tt`.
- **Tables dessinées communes** : `EPSD.courts({sport:"tennistable"})`, fond `COURT_SVG.tennistable` (eps-home.js) ; l'ancienne grille reste en secours.
- **Profil du joueur** (comme badminton / volley) : `profilJ` → zone favorite, frappe favorite, zone fragile, dans les Bilans.
- Partenaire en or : bibliothèque « tt » par défaut.

## 🏆 Montée-descente = Tournoi commun (13/12/2026)
- Le moteur du Tournoi est sorti dans `../eps-tournoi.js` (`window.EPSTN`, même code qu'avant, `scSet` ajouté) ; `tournoi/index.html` le charge.
- L'appli n'a plus de moteur propre : « 🎲 Lancer » crée un tournoi commun `fmt:"md"`, `act:"tennistable"` (`mdLancer`, `jour.tn`), visible et modifiable dans 🏆 Tournoi (autres formes : le gagnant reste, poules, ronde suisse, défis). `mdGet` lit le tournoi (table = terrain, `tm` = match du tournoi) ; la tablette de la table arbitre avec le compteur de l'appli (`r.tm`, `r.tid`) et dépose le score (`mdScore` → `EPSTN.scSet`) ; la tablette de l'enseignant reprend les scores (`applyScores`, toutes les 3 s) : le tour passe tout seul. « ▶ Forcer le tour suivant » (`mdForcer`), « 🏆 Ouvrir dans le Tournoi », classement = `EPSTN.classement`.
- Action « 🏆 Tournoi » de 📅 Séquence (eps-lecons.js, code `tt`).

## 🎯 Table à zones = terrain à zones commun (13/12/2026)
- Le moteur du terrain à zones du badminton est sorti dans `../eps-zones.js` (`EPSZ.court(G)` : géométrie d'une moitié, zones rXcY bornées en mètres, règles n / b / x / g / o, cibles, impacts, noms ; tracés et couleurs fournis par l'activité). Le badminton s'en sert (`BZ()`, mêmes tracés, mêmes étiquettes, Badcode compris) ; le tennis de table aussi (`TZ()` : vraie table 2,74 × 1,525 m bleue, ligne médiane, filet, sol de salle).
- Une règle du match (np × nl bandes égales) devient une situation au format du badminton (`regPre`) ; appui sur la table = `tableHit` (frappeur, zone, hors table = « dehors »), impacts des derniers points affichés. Fautes : Filet, Service (boutons), Dehors (appui hors de la table).
- 📋 **Fiche du joueur** (`ficheJ`, écran `fj`) : impacts sur la table (repère du joueur, toujours à gauche), frappes gagnantes, zones où il marque, fautes par type, zones où il perd des points. Depuis les Bilans et la tablette de la table (prénoms).
- **Tablette de la table** (`tabExtras`) : règle du jour, indicateurs du jour des deux joueurs (victoires, points, % de points gagnés au service `srvJ`, fautes), situations montrées, classement du tournoi.
- 🗺 **Plan de la salle** (`c|salle`, écran `salle`) : tables à glisser, ↻ tourner, dimensions `salle_l` / `salle_p` ; le Suivi montre la salle avec les joueurs et le score de chaque table (sinon les terrains communs).
- 5 situations « Coopérer à deux » (métronome, huit, duo qui accélère, défi du duo, double coopératif) : 24 situations.

- 🔁 « Poules : une par table » (13/12/2026) : tournoi commun `fmt:"poule"`, `o.pt` = 1, autant de poules que de tables, chaque poule reste sur sa table.
- 👆 **Où, puis comment** (02/01/2027, accord de l'enseignant) : sur la table, l'endroit note le point, puis la frappe se donne à ce point (`ttDer`, modifiable jusqu'à l'appui suivant, balle de match comprise) ; réglage `tt_ordre` pour l'ordre d'avant. Match **sans règle** : bascule « Score · Table » (`tt_saisie`, `eps.tt.saisie`, `REGT` = quatre zones par côté sans bonus), score d'abord par défaut. `tt_trace` = points dessinés. Test : `outils/tests/t_coup_direct.py`.
