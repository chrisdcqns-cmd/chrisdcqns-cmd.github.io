# Natation (CA1) : nager, observer, progresser — et le savoir-nager

Créée le 13/12/2026 (demande de l'enseignant). Dossier `natation/`, code `nat`, couleur `#0E6E8C` (bleu bassin ; clair `#E1F1F6`). Page = source (`eps-source-directe`), modèle commun (voir `../CLAUDE.md`), bâtie sur le modèle de `biathlon/`.

## Le principe : la tablette de l'observateur (souvent un dispensé)
- « 👁 Observer un nageur » → « Qui observe ? » (les **dispensés du jour** d'abord, lus dans `eps.disp.v1` : `dispenses(cls)`) → « Qui nage ? » : gros bouton **« 🎯 Le prochain à observer »** (`aObserver(cls)` : présents, non dispensés, ni observés aujourd'hui ni observés en ce moment sur une autre tablette), puis la liste (ceux à observer en premier).
- Observation : nage et distance (réglage du jour, modifiable avant le départ), « ▶ Départ », gros bouton **« ✋ Cycle de bras »** (main droite dans l'eau : 1 cycle = 2 bras en nage alternée), « 💨 Respiration », « 🏁 Arrivée », puis « 👁 Ce que j'ai vu » (paramètre `obs`, un appui ✓, deux ✗, trois efface) et « ✓ Enregistrer ».
- 👆 **Le bassin au doigt** (02/01/2027, accord de l'enseignant ; préfixe `nb…`) : pendant la longueur, l'observateur touche l'endroit où ça coince puis dit quoi (`na_raisons`, 5 au plus), pendant que « Cycle de bras » reste à la même place. Une ligne par longueur (50 m dans 25 m = aller, retour), plots tous les `na_plots` mètres : **les mêmes que les vrais, posés d'un seul côté du bassin**. En plus seulement : `o.pb = [{m, r, t}]` ; indices inchangés. À l'arrivée et dans la fiche `nbListe`, dans le Suivi `nbClasse` (où et pourquoi dans la classe). « Côté » pour l'autre bord (`eps.nat.cote`). Réglages `na_pool, na_long, na_plots, na_raisons`. Test : `outils/tests/t_natation_bassin.py`.
- **Indices** (`indices(o)`, éduscol natation de vitesse) : vitesse V = d / t ; **indice de coup de bras** = amplitude A = (d − partie non nagée `pnn`) / cycles ; fréquence = cycles / min ; **indice de nage IN = V × A** ; cycles par respiration. Couleurs 🟢 🟠 🔴 : `seuil_in`, `seuil_a`, `seuil_v`, `seuil_r`.
- « ↩ Annuler » (`HIST`), `data-eps-ownundo`.

## Situations (20, `SITS`, thèmes `TH` = problèmes)
S'immerger, Respirer, Flotter et s'équilibrer, Se propulser avec les jambes, Se tracter avec les bras, Nager le crawl, Nager vite, Savoir-nager. Sources : éduscol (séquence natation cycles 2-4 ; natation de vitesse 2016), académie de Strasbourg, arrêté du savoir-nager, ou « Claude, à relire ». Montrées aux élèves seulement après « 👁 Montrer aux élèves » (`c|sits`). **Situation conseillée pour l'enseignant seulement** (`conseilSit` : observations « pas vu » d'abord — tête, respiration, corps à plat, battements — puis amplitude, respiration, IN).

## 🛟 Savoir-nager (ASNS, arrêté du 28 février 2022)
- `ASNS` : les 9 étapes du parcours de 50 m (fiche test, académie de Lyon / Loire), chacune avec ses exercices (`ex`). Élève : lecture seule (parcours, exercices, connaissances). Enseignant : validation élève par élève (`a|<classe>|<élève>` : `et`, `cn`, `ok`), attestation quand tout est coché. Connaissances et attitudes : paramètre `asns_cn` (à adapter au texte officiel).
- Tuile « Savoir-nager » de l'accueil = `natation/?asns=1` (l'appli s'ouvre sur cet écran).

## Enseignant
- 📡 Suivi (`vProf`, `window.epsCtlOwn`) : appels, nage et distance du jour (boutons), observés / à observer, observations en cours avec leur observateur, tableau du jour (IN, amplitude, situation conseillée).
- Bilans : meilleur indice de nage par élève (séquence ou jour), export `.csv`, export commun de l'évaluation (`bil-ev`). Évaluation `EVNA` (CA1 : performance 6, indice de nage 6, s'entraîner 4, rôles 4) ; proposition pour « tech » d'après l'IN.
- Trame « Natation · séquence de 7 leçons » (brouillon).

## Données
Magasin `nat.v1` (`EPSD.store`, préfixe `nat|`, `EPSD.syncOne` toutes les 6 s) : `j|`, `o|`, `a|`, `c|sits` (voir l'en-tête du script).

## Outils (`window.epsOutils`)
Observer un nageur, les indices d'une longueur, le prochain à observer, le parcours du savoir-nager (démonstrations en mémoire `DEMO`).

Test : `outils/tests/t_natation.py`.

- 🧩 Savoir-nager, problèmes rencontrés (13/12/2026) : chaque étape `ASNS[i].pb` = [problème, situation, critère de réussite], affichés sous les exercices de l'étape (`.na-pb`). Propositions de Claude, à relire.
