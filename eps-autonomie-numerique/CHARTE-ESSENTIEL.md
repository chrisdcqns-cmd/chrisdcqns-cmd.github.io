# Charte EPS Autonomie et Numérique : l'essentiel (résumé du 11/12/2026)
Lire ceci d'abord ; le détail et l'historique sont dans `CLAUDE.md` (charte complète) et `<appli>/CLAUDE.md`.

## Vocabulaire
- « leçon » (jamais séance), « séquence » (jamais cycle), « situation » pour une fiche de situation. Critère de réussite = ce qu'il faut atteindre ; critère de réalisation = comment faire.

## Ce que l'enseignant veut partout
- Ultra simple (élèves : peu de boutons ; enseignant : peu d'étapes). Tout paramétrable, sans liste à taper : éléments à cocher, ＋ Ajouter, ✕.
- Pas de liste déroulante, pas de calendrier ni de clavier Android (fenêtres, calendrier et clavier de l'appli : eps-lists.js). Texte non sélectionnable, pas de zoom, rien de flottant, fenêtres toujours au-dessus de tout.
- Style « emboîté et lissé » (iDoceo) : segments collés, angles de 4 px, pas de pastilles rondes (exceptions : multicompteur, icônes en relief).
- Degrés : rouge, orange, vert clair, vert foncé (+ formes ✗ ~ ✓).
- Confirmation avant toute suppression (`epsConfirm`), corbeille (`EPSD.trash.keep`), ↩ Annuler.
- Aucun bouton enseignant visible des élèves : appui long 2 s sur le logo.

## Style « Terrain » (01/01/2027)
- Chaque activité a son sol (couleur et lignes du terrain), jaune pour l'action principale, angles droits, police Archivo. Fichiers `eps-terrain.js` / `.css`, rien à écrire dans les applis. Cross-training garde son affiche ; une autre appli peut avoir son style particulier. Détail : `CLAUDE.md`, « 🏟 Style Terrain ».
- Enseignant : cinq destinations à gauche (Aujourd'hui · Préparer · En leçon · Évaluer · Classes). Élève : trois portes (Ma leçon · M'entraîner · Mon bilan).

## Observer : « je touche où ça se passe, puis je dis comment » (01/01/2027, validé par l'enseignant en volley)
- L'écran est le lieu de l'activité ; un appui dit où, un autre dit comment ; les compteurs s'en déduisent. Toujours à côté de l'ancienne façon, avec une bascule. Règles, modèles et pistes par activité : `CLAUDE.md`, « 👆 Je touche où ça se passe ». Une appli à la fois, avec son accord.

## Structure commune d'une appli d'activité
- Barre : Leçon · Équipes · Situations · Évaluer · Suivi · Bilan ; 🔄 ⌂ 🔓 toujours visibles.
- 🧭 Leçons : bandeau Aujourd'hui (Appel, Lancer) + encadré « Leçon du jour » (Composer, Comme la dernière, Préparer un autre jour) + « Préparation détaillée ». 🗂 Séquence, 🔥 Échauffement, 📘 Techniques.
- Côté élève : « Choisis ta classe » puis groupe puis leçon ; ressources sans classe accessibles avant.
- Évaluation : modèle Escalade (fiche, mots de l'élève, proposition d'après les résultats, coefficients des leçons).

## Données et réseau
- Listes, réglages, résultats : magasins `{items, pend, since}` synchronisés et chiffrés (AES-GCM) par le script Google commun ; jamais la clé du partage sur un téléphone d'élève ; prénoms remplacés par des codes vers Claude.
- Hors ligne : service workers (racine `/sw.js` = `eps-core-vN` : l'augmenter à chaque publication) ; bibliothèques dans `vendor/`.

## Sports collectifs
- Basket-ball, Ultimate, Handball (13/12/2026) : même squelette (`<dossier>/index.html`), une tablette par équipe, `EPSD.courts`, mode club, planche. Ultimate : pas d'arbitre (appels, feuille d'esprit du jeu), leçons d'une heure (paramètre `deroule`). Handball : Hand à 4 par défaut (le gardien peut monter), demi-terrain `handball2` pour la carte des tirs et la planche.
## Biathlon (CA1, 13/12/2026)
- `biathlon/` (code `bia`) : une tablette par pas de tir, l'observateur suit un coureur ; cible dessinée comme le boîtier laser du lycée (5 pastilles, rouge = atteinte) ; épreuve du jour réglée par boutons ; situation conseillée pour l'enseignant seulement. Détail : `biathlon/CLAUDE.md`.
## 🧩 Outils à manipuler (13/12/2026)
- 👁 Vue élève → « 🧩 Outils à manipuler » : chaque appli déclare `window.epsOutils=()=>[{id, ico, nom, sub, go | seq | prof}]` juste avant `EPSG_Q`. Un outil s'ouvre directement sur la classe fictive, sans rien demander (ni classe, ni groupe, ni élève). Tout nouvel écran que les élèves manipulent s'y ajoute. Test : `outils/tests/t_outils.py`.

## Ergonomie (26/12/2026, 14 points relus par l'enseignant)
- Élève (`showStudent`) : une situation = un écran ; bandeau d'une ligne (titre, élève, appel, ⋯) ; le nom se choisit une fois, en plein écran (tablette partagée ou téléphone), jamais sur une tablette attribuée à un groupe ; couleur de l'activité ; aucun bouton flottant (`window.epsCallHost`).
- Enseignant, onglet Leçon (`lecUne`) : un seul grand bouton (Composer, ou ▶ Lancer si la leçon est prête) ; le reste en petits boutons. L'éditeur prend la place du bloc (`inlVue`).
- Évaluer : la barre garde les trois entrées, le reste dans « ⋯ Plus » et « ⋯ Outils » (classe `epse-oxo`, pas `epse-open`, déjà prise par Acrosport et OrienRun) ; fiche compacte, critères à déplier. « Message » (aux élèves) seulement dans Suivi, sinon dans ⋯.
- `eps-parcours.js` : échauffements animés (`PARC` : badminton, volley) et gestes des fiches techniques (`GESTE`) ; conseils à toucher. Pas pour Cross-training (160 vidéos). Paramètre `ech_anime`. Les personnages 3D de l'enseignant pourront remplacer le dessin. Test : `t_parcours.py`.
- Une appli qui change d'écran par `location.hash` (Danse) déclenche `popstate` : le geste retour (`eleveLock`) l'ignore.

## Avant de publier
- Augmenter `eps-core-vN`, lancer `outils/verifier.py`, `outils/tests/t_matin.py` et les tests liés au changement ; tour complet (`t_tour.py`) seulement sur demande.
