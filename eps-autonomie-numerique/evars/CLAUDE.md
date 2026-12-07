# EVARS (outil enseignant + téléphones des élèves, 07/12/2026)

Éducation à la vie affective et relationnelle, et à la sexualité : classe de 1re, axe « Se connaître, vivre et grandir avec son corps » (2 h). Demande de l'enseignant : suivre le déroulé sur sa tablette, lancer les temps et les quiz (pas de Kahoot), voir les réponses en direct, histoires par groupe avec notes reçues et gardées, questions anonymes ; il n'a rien pour projeter : les téléphones des élèves servent d'écran.

- Page autonome (comme `mon-bilan/` : ni eps-lists.js ni eps-home.js). Sans `#j=` : tablette de l'enseignant (mode enseignant commun `eps.teach.until` exigé, clé du partage `eps.share.v1`). Avec `#j=<sid>.<clé de session>[&u=<script>]` (QR code) : téléphone d'élève. **Jamais la clé du partage dans le lien** : la clé de session (AES-GCM, tirée au hasard) ne déchiffre que cette session.
- **Aucun nom d'élève**, nulle part. Un téléphone = un identifiant tiré au hasard (`eps.evars.me.<sid>`).
- **Sans changer Code.gs** : l'enseignant publie l'état (`<sid>|st` : temps lancé, question, réponse révélée) et le contenu (`<sid>c|ct`) comme des bilans (`bil.put`, lus par `?bil=`) ; chaque téléphone dépose ses réponses dans `dan|0EV<sid 10><téléphone 12>` (dépôt des auto-positionnements, une ligne par téléphone, 7 900 caractères au plus) ; la tablette relève `?drops=` toutes les 4 s, les téléphones lisent l'état toutes les 4 s. Envois contrôlés (`dropchk`, relecture de l'état).
- Données de la tablette : `eps.evars.v1` `{c: contenu modifié, sess, got:{téléphone: réponses}, done, out, arch: 12 dernières sessions (bilan en texte)}`.
- Tout le contenu est modifiable (Plus → Modifier le contenu) : durées, guide, règles, débat, quiz, histoires, ressources ; `cv` augmente et les téléphones le rechargent. Le guide de l'enseignant n'est jamais publié (`pubC`).
- Style : angles de 4 px, segments collés, pas d'émoji dans les titres, texte non sélectionnable (sauf champs et `.sel`), fenêtres `#ov` au-dessus de tout, confirmation avant tout retrait. Couleur `#4338CA`.
- Contenu de santé (délais, gratuités, numéros) vérifié le 07/12/2026 sur service-public, HAS, ANSM ; à relire par l'infirmière. Vocabulaire : « session » pour le direct, jamais « séance ».
- Test : `outils/tests/t_evars.py <racine>` (tablette + deux téléphones, faux script).
