# Biathlon (CA1) : course et tir à la carabine laser

Créée le 13/12/2026 (demande de l'enseignant). Dossier `biathlon/`, code `bia`, couleur `#75701A` (kaki ; clair `#F1EFD8`). Page = source (`eps-source-directe`), modèle commun (voir `../CLAUDE.md`).

## Le principe
- **Une tablette par pas de tir : l'observateur suit UN coureur.** Élève : classe → « Lancer une épreuve » → il touche le prénom du coureur → « ▶ Départ ».
- **Course** : un seul gros bouton, « ✓ Tour k fini », puis « 🎯 Arrive au pas de tir » au dernier tour de la boucle (ou « 🏁 Arrivée » à la dernière boucle).
- **Tir** : la cible s'affiche, dessinée comme le boîtier laser du lycée (photos de l'enseignant du 13/12/2026 : boîtier blanc, 5 pastilles en ligne, une pastille atteinte s'allume en **rouge**). L'observateur touche chaque pastille atteinte (un nouvel appui l'éteint), « ✗ Tir raté » pour un tir à côté, « ✓ Tir terminé » pour finir la série. À « Tir terminé », toute pastille non atteinte compte comme un tir raté. Ne pas mettre les photos du fabricant ni son logo dans le dépôt : la cible reste un dessin.
- **Pénalité annoncée** en grand après chaque série : tours de pénalité ajoutés à la boucle suivante (« Tour 1 / 5 · dont 2 de pénalité ») ou temps ajouté au temps final, selon le réglage du jour.
- **Autres formes (13/12/2026, demande de l'enseignant : « pas faire que de la course »)** : réglage du jour `eff` = `c` course, `x` circuit d'exercices, `m` circuit puis course. Circuit : exercices cochés (`exos`, pris dans le paramètre `exos` ; « nom ; s » = tenu en secondes) et `rep` répétitions de chacun. Pénalité `pen` = `tour` (course seulement), `exo` (avec un circuit : `repPen` répétitions en plus à chaque exercice du circuit suivant, par tir raté ; en course seule : `repPen` répétitions de chaque exercice coché, payées au tapis avant de repartir) ou `temps`. Sur la tablette, **les exercices passent avant la course** (`exosAFaire` → grand tableau « 7 Pompes · 7 Abdos… », un bouton ; `r.cx` = exercices faits). `finBloc` clôt chaque bloc (`T[i].rep`, `repPen`). Allure et régularité ne sont calculées que sur des boucles de course sans exercices. 6 situations « Autres formes » (`th`), dont 4 avec `pre` : le bouton « 🎯 En faire l'épreuve du jour » pose le réglage (`A.sitPre`).
- **Formats du biathlon (13/12/2026)** : 5 situations `th:"Formats du biathlon"` (sprint, poursuite, individuel, départ groupé, relais), avec `pre`. **Balles de pioche** `pioche` (0 à 3, réglage du jour et paramètre) : `tirsMax(c)` tirs au plus par série, la pénalité ne compte que les pastilles restées éteintes. **🏁 Départs de la poursuite** (Suivi, `A.poursuite`) : retard de chacun sur le premier d'après `meilleurs(classe, jour)`.
- **🧩 Outils à manipuler** (`window.epsOutils`, 👁 Vue élève → Outils) : la cible seule (`cfg.seul`, « ↻ Nouvelle série »), le tir de relais, biathlon classique, avec circuit, circuit puis course, pénalité au tapis, l'arrivée et ses indicateurs. Ce sont des épreuves de démonstration gardées en mémoire (`DEMO`, `rGet`, `r.demo`), jamais enregistrées ; l'épreuve du jour de la classe n'est pas modifiée.
- **Chrono** : il continue pendant le tir, ou s'arrête (réglage du jour `chr`). La durée réelle de chaque série est toujours mesurée (`S[i].d`).
- « ↩ Annuler » revient d'une touche en arrière (`HIST`, 30 états). L'écran porte `data-eps-ownundo` : le petit « ↩ Annuler » commun ne s'affiche pas en double.
- À l'arrivée : indicateurs 🟢 🟠 🔴 (temps final, réussite au tir, durée moyenne d'une série, écart entre les boucles, allure, pénalités), détail des séries et des boucles, bilan en 3 questions avec le coureur.

## Enseignant
- **Listes d'élèves** : toute classe de la liste commune apparaît dans Biathlon sauf si « bia » est dans son `off` (activités décochées, ou déduites de l'emploi du temps quand celui-ci contient du biathlon). Sans classe, l'écran propose « 📥 Importer une liste » et « ✏️ Listes d'élèves ». Vérifié le 13/12/2026 : import d'un fichier → classe visible aussitôt côté enseignant et côté élève.
- **📡 Suivi** (`vProf`, `window.epsCtlOwn`) : ✋ appels, une ligne « Épreuve du jour » (bouton « Régler l'épreuve »), épreuves en course (chrono en direct, suppression avec confirmation), classement du jour avec la colonne **« Situation conseillée »**.
- **🎯 Épreuve du jour** (`vEpr`, aussi dans Bibliothèque et dans « Plus » de l'onglet Leçon) : tout par boutons, aucune saisie : parcours (segments), séries de tir et tirs par série (− / +), position de chaque série (un appui passe à la position suivante), tir raté (tour de pénalité / temps ajouté), pendant le tir (le chrono continue / s'arrête). Les tablettes prennent le réglage au départ de chaque épreuve (copié dans `r.cfg`).
- **Situation conseillée : pour l'enseignant seulement** (`conseilSit` rend `null` hors mode enseignant ; `window.epsConseil` alimente le bilan de fin de leçon commun). Réussite au tir faible → « Tirer essoufflé » si la série est rapide, sinon « Tir à froid » ; série trop longue → « L'approche du pas de tir » ; boucles irrégulières → « Mon allure d'épreuve ». Seuils dans les Paramètres.
- 21 situations (`SITS`, source indiquée sur chacune : éduscol biathlon / duathlon 2020, académies de Grenoble, Strasbourg, Bordeaux, ou « Claude, à relire »), montrées aux élèves seulement après « 👁 Montrer aux élèves » (`c|sits`).
- Bilans : meilleure épreuve de chaque élève (séquence ou jour), export `.csv`. Évaluation commune `EVBI` : grille CA1 proposée (performance 6, enchaîner course et tir 6, s'entraîner 4, rôles 4), `resultats` = épreuves de l'élève, proposition pour « tech » d'après la réussite au tir. Trame `bia-7` (7 leçons, brouillons).

## Données
Magasin `bia.v1` (`EPSD.store`, préfixe `bia|`, relevé toutes les 6 s par `EPSD.syncOne`). Clés de session `bia_*`.
- `j|<classe>|<jour>` : épreuve du jour `{fmt, series, tirs, pos[], pen:'tour'|'temps', chr:1|0}`.
- `r|<classe>|<jour>|<n°>` : épreuve d'un élève `{who, by, cfg, st, t0, pz, pzAt, ph, laps, T:[{k:'c'|'t', at, tours, pen}], S:[{pos, hit[], miss, s0, d}], tot, bil[]}`. `ph` pair = course, impair = tir ; `st` 1 = terminée.
- `c|sits` : situations montrées aux élèves.

## Paramètres (Réglages → Paramètres)
`effort`, `exos`, `circuit`, `rep`, `rep_pen`, `formats` (« nom ; longueur d'un tour ; tours par boucle » : par défaut « Parcours sur demi-terrain ; 60 ; 3 » et « Tour de piste ; 250 ; 1 »), `series`, `tirs`, `positions`, `pos_series`, `pen_mode`, `pen_long` (30 m), `pen_temps` (15 s), `chrono_tir`, `cible_coul`, `cible_img`, seuils `seuil_tir`, `seuil_ttir`, `seuil_reg`, textes `regles`, `secu`, `roles`, `echauf`, `bilan_q`. **Les longueurs (60 m, 30 m) sont des valeurs de départ à mesurer sur place.**

## À ne pas faire
- Pas de saisie au clavier pour les chiffres ; pas de liste déroulante ; pas de bouton rond (les pastilles de la cible sont un dessin SVG).
- Ne pas redessiner l'écran d'épreuve à chaque relevé (le chrono est mis à jour seul, toutes les 200 ms).
- Test : `outils/tests/t_biathlon.py`.
