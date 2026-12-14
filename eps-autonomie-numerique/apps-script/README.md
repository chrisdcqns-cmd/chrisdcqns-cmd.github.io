# EPS – Autonomie et Numérique : script commun

Ce script Google transporte entre les tablettes ce qui est **commun à toutes les applications** :
réglages communs (établissement, enseignant, année, équipe…), dispenses, listes d'élèves, et les données d'Escalade quand elle passe par le partage commun.

Il est indépendant des scripts propres à une application :
- `relais/apps-script/Code.gs` : Relais Vitesse (courses, synchro de Relais) — **rien à changer** ;
- `danse/apps-script/Code.gs` : ancien script des auto-positionnements de Danse — **plus nécessaire** : le script commun les reçoit maintenant (onglet « Depot »), pour toutes les applis.

Tout est **chiffré sur la tablette** avec la clé secrète : la feuille ne contient aucun nom lisible.

## Installation (une seule fois, environ 5 minutes)

1. Sur Google Drive : **Nouveau → Google Sheets**, nommée par exemple « EPS – partage commun ».
2. Dans la feuille : **Extensions → Apps Script**, efface le code proposé et colle tout le contenu de [`Code.gs`](Code.gs).
3. Clé secrète : ⚙ Paramètres du projet → Propriétés du script → « Ajouter une propriété » `SECRET` = une clé de ton choix (au moins 12 caractères au hasard, sans espace), la même que sur les tablettes (⚙ Partage entre tablettes → « 📋 Copier la clé »). Ne l'écris plus dans Code.gs : un nouveau Code.gs collé en entier ne l'efface ainsi plus (ancienne façon, `const SECRET`, encore acceptée en secours).
4. Enregistre, puis **Déployer → Nouveau déploiement** : type **Application Web**, exécuter en tant que **Moi**, accès **Tout le monde** → **Déployer** → autorise l'accès avec ton compte.
5. Copie l'**URL de l'application Web** (elle se termine par `/exec`).
6. Indique l'adresse dans `eps-home.js` (`DEF_URL`) : elle est alors **préremplie sur toutes les tablettes** (c'est fait pour le script actuel).
7. **Première tablette** : page d'accueil → 🔒 Enseignant → carte « Listes d'élèves » → **⚙ Partage entre tablettes** : tape la clé → **Enregistrer**.
8. **Autres tablettes** : sur la première, rouvre ⚙ Partage entre tablettes → **📲 Régler une autre tablette** : un QR code s'affiche. Scanne-le avec l'appareil photo de l'autre tablette (ou envoie-toi le lien), puis tape ton code enseignant : c'est réglé. Ce QR code contient la clé secrète : ne le montre pas aux élèves.

Les dispenses, listes et réglages déjà présents sur la tablette sont **renvoyés automatiquement** vers le nouveau script ; les autres tablettes les récupèrent dès qu'elles sont réglées à leur tour. Une version plus récente n'est jamais écrasée par une plus ancienne.

Relais Vitesse garde son propre script : la tablette conserve son réglage Relais (s'il n'était pas saisi dans Relais, il est recopié depuis l'ancien partage au moment où tu enregistres le nouveau).

## Bon à savoir

- Si tu modifies le code : **Déployer → Gérer les déploiements → ✏️ → Version : Nouvelle version → Déployer** (l'URL ne change pas).
- L'ancienne feuille (celle de Relais) peut garder ses anciens enregistrements de partage : ils ne servent plus aux autres applications.

## Appel AS (mise à jour du script, une seule fois)

L'application **Appel AS** lit et coche le fichier d'appel de l'association sportive (un autre Google Sheets, que ton compte peut modifier). Seules des **cases à cocher déjà présentes** peuvent être modifiées : le script n'écrit rien d'autre dans ce fichier.

1. Ouvre la feuille « EPS – partage commun » → **Extensions → Apps Script**.
2. Remplace tout le code par le nouveau contenu de [`Code.gs`](Code.gs) — **garde ta ligne `const SECRET = '…';`** telle quelle.
3. Enregistre (💾), choisis la fonction **`autoriserAppelAS`** dans la liste en haut, clique **▶ Exécuter** et accepte l'autorisation (« Afficher, modifier, créer et supprimer toutes vos feuilles de calcul Google Sheets » : c'est ce qui permet d'ouvrir le fichier d'appel).
4. **Déployer → Gérer les déploiements → ✏️ → Version : Nouvelle version → Déployer** (l'adresse ne change pas).
5. Dans l'application : ⚙️ Réglages → « Lien du fichier d'appel de l'association sportive » (ou directement dans Appel AS au premier lancement).

Structure reconnue automatiquement : un onglet par mois (l'onglet du mois en cours s'ouvre seul), une ligne d'en-tête juste au-dessus des cases (Prénom, Nom, Classe, puis une colonne par date) ; la colonne du jour (« ven. 20/11 ») est choisie automatiquement.

## ✨ Reformuler (Claude)
1. Propriétés du script (roue dentée « Paramètres du projet ») : `ANTHROPIC_KEY` = la clé créée sur platform.claude.com (jamais dans les applis ni dans le dépôt).
2. Colle ce `Code.gs`, enregistre, puis ▶ Exécuter `testerClaude` une fois : Google demande l'autorisation « se connecter à un service externe » ; le journal affiche un commentaire reformulé.
3. Déployer > Gérer les déploiements > ✏️ > Version : Nouvelle version > Déployer (même adresse /exec).
Les applis envoient seulement les notes de l'enseignant, l'activité et les degrés (jamais le nom de l'élève). Modèle : `CLAUDE_MODEL` (Claude Haiku 5.5).

## 🏸 Badminton : « Décris ta situation » et coach virtuel (Claude)
Même clé `ANTHROPIC_KEY`. Après avoir collé ce `Code.gs` et redéployé (nouvelle version), ▶ Exécuter `testerBadminton` une fois : le journal affiche le réglage d'une situation (JSON).
- « Décris ta situation » (Terrain & scoring, mode enseignant) : modèle `CLAUDE_MODEL_SIT` (Claude Sonnet 5.5), réponse structurée (outil `regler_situation`), validée par l'enseignant dans l'appli.
- Coach virtuel (tablette de terrain, élèves choisis par l'enseignant) : `CLAUDE_MODEL` (Haiku), statistiques anonymes seulement.
- Garde-fou : 300 demandes par heure au plus (`quota_`).

## 📝 Fiches de leçon (Claude)

Les fiches de leçon (toutes les applis d'activité) utilisent aussi la clé `ANTHROPIC_KEY` : rien de plus à créer.
- Après avoir collé le nouveau `Code.gs` : **Déployer > Gérer les déploiements > ✏️ > Version : Nouvelle version > Déployer** (la même adresse reste valable).
- Les PDF et les photos déposés dans « 📂 Mes documents » sont lus par Claude (9 Mo au plus par fichier ; coupe un gros PDF en plusieurs).
- Les brouillons de leçon utilisent le modèle `CLAUDE_MODEL_LECON` (en haut de la partie « Leçons » du script), plus précis pour un travail long ; les reformulations courtes gardent `CLAUDE_MODEL`.
- Aucun nom d'élève n'est envoyé à Claude : seulement tes documents et tes fiches de leçon.

## 🌐 Bilans en ligne (page « Mon bilan »)

Le script crée tout seul une feuille « Bilans » (données chiffrées avec le code de chaque élève : illisibles sans lui). Après avoir collé le nouveau `Code.gs` : **Déployer > Gérer les déploiements > ✏️ > Nouvelle version**. Le déploiement doit rester accessible à « Tout le monde » (c'est déjà le cas pour le partage entre tablettes) pour que la page « Mon bilan » puisse lire les fiches.

## 💾 Sauvegarde quotidienne sur Drive

Une seule fois, après avoir collé le nouveau `Code.gs` : en haut de l'éditeur, choisis la fonction **installerSauvegarde**, puis **▶ Exécuter** et accepte l'autorisation (Drive). Une première copie est faite tout de suite, puis chaque nuit vers 3 h dans le dossier Drive « Sauvegardes EPS » (les 14 dernières sont gardées). Si la sauvegarde était déjà installée chaque dimanche, relance simplement **installerSauvegarde** : l'ancien déclencheur est remplacé. La pastille de synchronisation des applis affiche ⚠ si la sauvegarde n'est pas installée ou a plus de 2 jours (9 jours tant qu'elle est hebdomadaire).

## Auto-positionnements des élèves (mise à jour du script, une seule fois)

Le script commun reçoit maintenant les positionnements envoyés par les élèves depuis le lien (QR code) de leur fiche, pour **toutes les applis** (onglet « Depot », données chiffrées, aucun nom lisible). Il n'y a plus besoin du script de Danse.

1. Ouvre la feuille « EPS – partage commun » → **Extensions → Apps Script**.
2. Remplace tout le code par le nouveau contenu de [`Code.gs`](Code.gs) — **garde ta ligne `const SECRET = '…';`**.
3. **Déployer → Gérer les déploiements → ✏️ → Version : Nouvelle version → Déployer** (l'adresse ne change pas).
4. Dans Danse → ⚙ Réglages : la liste de vérification affiche « Envoi automatique des positionnements ✓ Par ton script commun ». Les fiches PDF générées ensuite portent des liens vers ce script.

Les liens déjà distribués qui pointent vers l'ancien script de Danse continuent d'être relevés tant que cet ancien script reste réglé dans Danse (Réglages → « Ancien script de Danse »).

### 🏸 Badminton : indicateurs de performance proposés par Claude
Mode `badind` (Claude Sonnet, outil `proposer_indicateurs`) : l'appli envoie la leçon, le temps et la situation reliée (aucune donnée d'élève) ; Claude choisit 2 à 4 indicateurs dans la liste que l'appli sait calculer ou faire compter, et peut en inventer 2 (comptage par l'observateur ou observable). Même clé `ANTHROPIC_KEY`. Après avoir collé le nouveau `Code.gs` : Déployer → Gérer les déploiements → modifier → Nouvelle version, puis lancer `testerIndicateurs` une fois.

## Modèles réglables et mise en cache (26/11/2026)
- Modèles par défaut : `claude-haiku-5-5` (reformulations courtes) et `claude-sonnet-5-5` (leçons, grilles, bilans, console, situations). Pour en changer sans toucher au code : propriétés du script `CLAUDE_MODELE_RAPIDE` et `CLAUDE_MODELE_PRECIS` (laisser vide = valeur par défaut). Si un modèle est retiré, le message d'erreur le dit et rappelle ces deux propriétés.
- Fiches de leçon : la consigne générale et les documents de l'enseignant sont marqués pour la mise en cache (`cache_control`, 5 minutes) dès que les documents dépassent 4 000 caractères ; la consigne propre au mode (importer, suivante, variante…) est placée à la fin de la demande pour que le début reste identique d'un appel à l'autre. Si l'API refuse la mise en cache, la même demande repart sans (`sansCache_`).
- Réponses JSON : `lisJson_` (message clair si la réponse est coupée ou mal formée).

## Confirmation de réception (26/11/2026)
- `?chk=["clé",…]` (avec la clé) renvoie `chk: {clé: u}` : la version que la feuille détient. Les tablettes ne retirent un envoi de leur file d'attente qu'après cette confirmation (`res.chkv = 1` signale que le script sait le faire). Sans cette version du script, les applis gardent l'ancien comportement.

## 🔔 Rappel des dispensés sur le téléphone (13/12/2026)

15 min avant chacun de tes cours où un élève est dispensé, ton téléphone reçoit une notification (élèves, inapte total ou partiel, fin de la dispense, motif).
- Tes tablettes préparent chaque notification **déjà chiffrée pour ton téléphone seul** ; le script la garde (onglet « Rappels ») et l'envoie à l'heure : il ne peut pas la lire.
- Après avoir recollé ce Code.gs : **Déployer → Gérer les déploiements → ✏️ → Version : nouvelle version → Déployer** (l'adresse ne change pas). Aucune autorisation nouvelle.
- Le déclencheur « rapEnvoi » (toutes les 5 minutes) se pose tout seul au premier rappel reçu ; sinon, lance une fois `installerRappel`.
- Sur l'iPhone : ouvre l'appli depuis son icône de l'écran d'accueil → ⚙ Réglages → 📱 Tablettes → « 🔔 Activer sur cet appareil », puis « 📨 Envoyer un rappel test ».

### Rappel de chaque cours et cours annulés (13/12/2026)

En plus des dispensés (15 min avant), un rappel arrive 5 min avant chaque cours (heures calées sur les sonneries réglées dans ⚙ Réglages). Avant chaque envoi, le script relit l'agenda Pronote : si le cours y est annulé, rien n'est envoyé. Après avoir recopié ce Code.gs : **Déployer → Gérer les déploiements → ✏️ → Nouvelle version**.

Depuis le 13/12/2026 (soir) : chaque rappel donne la 1re sonnerie, le début et la fin du cours, et le script vérifie chaque minute (il remplace tout seul l'ancien déclencheur de 5 minutes dès que l'appli renvoie le planning).
