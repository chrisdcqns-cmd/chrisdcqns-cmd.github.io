/* Cross-training · bases enrichies (28/11/2026, demande de l'enseignant à partir de la ressource « Le crosstraining au lycée »,
   FPC académie de Lyon 2019, recoupée avec des sources en ligne). Chargé AVANT le script de index.html : ne fait que déclarer
   window.CTP (données + vues) ; les fonctions utilisent les variables de index.html (S, $, h, rendre, stLd, stPut, lancerGC…)
   au moment de l'appel seulement. Tout ce qui est ajouté ici peut être supprimé / remis dans ⚙ Réglages → 🗂 Contenus
   (liste « off » du magasin partagé ct.v1 → cfg.off, suivie par toutes les tablettes).
   Choix de l'enseignant : bancs, élastiques, medicine balls, kettlebells de 6 kg au plus, cordes ; ni haltérophilie,
   ni gymnastique avancée, ni yoga ; leçons de 1 h 30 de pratique ; séquence de 8 leçons. */
(function () {
"use strict";
const X = (id, dossier, en, fr, o, p, secu, niv) => Object.assign({ id, dossier, en, fr, famille: "G", mesure: "reps", qte: 10, impact: "faible", themes: ["R"], prim: [], sec: [],
  paser: { P: p[0], A: p[1], S: p[2], E: p[3], R: p[4] }, secu, niveaux: niv.map(n => ({ nom: n[0], consigne: n[1], rep: n[2], norep: n[3] })) }, o);

/* ======================= 20 EXERCICES (échelle simple, du plus facile au plus dur) ======================= */
const EXOS = [
X("gainagelat", "Gainage lateral", "Side plank", "Gainage latéral", { mesure: "temps", qte: 20, prim: ["Obliques", "Transverse"], sec: ["Épaules", "Fessiers"] },
  ["Coude sous l'épaule, corps de profil.", "Bassin haut, corps en ligne droite.", "Même durée des deux côtés.", "Respirer régulièrement, sans bloquer.", "Immobile pendant toute la durée."],
  "Épaule au-dessus du coude ; arrêter si l'épaule fait mal.",
  [["Genou au sol", "Sur le coude et le genou du bas, bassin monté. 20 s par côté.", "Épaule, hanche et genou alignés, tenus.", "Bassin qui redescend ou qui recule."],
   ["Jambes tendues", "Sur le coude et le bord du pied, corps droit. 30 s par côté.", "Corps en ligne de la tête aux pieds, tenu.", "Bassin qui tombe, fesses en arrière."],
   ["Jambe du dessus levée", "Gainage latéral jambes tendues, jambe du dessus levée. 30 s par côté.", "Alignement tenu, jambe décollée.", "Jambe qui se repose, bassin qui tourne."]]),
X("birddog", "Bird-dog", "Bird-dog", "Planche une main un genou", { qte: 12, echauffement: true, prim: ["Lombaires", "Fessiers"], sec: ["Transverse", "Épaules"] },
  ["À quatre pattes, mains sous les épaules, genoux sous les hanches.", "Bras et jambe à l'horizontale.", "Alterner droite et gauche.", "Souffler en allongeant.", "Lent : 2 s pour monter, 2 s pour revenir."],
  "Dos plat : ne pas creuser le bas du dos en levant la jambe.",
  [["Lever un bras", "À quatre pattes, tendre un bras devant, alterner.", "Bras à l'horizontale, bassin immobile.", "Bassin qui tourne, dos qui se creuse."],
   ["Bras et jambe opposés", "Tendre un bras et la jambe opposée, tenir 2 s, alterner.", "Bras et jambe à l'horizontale 2 s, dos plat.", "Jambe trop haute, bassin qui penche."],
   ["Coude et genou sous le corps", "Bras et jambe opposés tendus, puis coude et genou se touchent sous le corps.", "Extension complète puis contact coude-genou.", "Pas de contact, perte d'équilibre."]]),
X("donkey", "Donkey kick", "Donkey kick", "Extension de jambe arrière", { qte: 16, prim: ["Fessiers"], sec: ["Ischio-jambiers", "Lombaires"] },
  ["À quatre pattes, dos plat.", "Monter le pied vers le plafond, genou plié à 90°.", "Même nombre de chaque côté.", "Souffler en montant.", "Monter en 1 s, redescendre en 2 s."],
  "Le bas du dos ne se creuse pas : c'est la fesse qui travaille.",
  [["Pied sous la hanche", "Monter le genou plié sans dépasser la hauteur du bassin.", "Cuisse qui recule nettement, dos immobile.", "Petit mouvement, dos qui bouge."],
   ["Pied à hauteur de hanche", "Monter jusqu'à avoir la cuisse dans le prolongement du buste.", "Cuisse alignée avec le buste.", "Cuisse sous l'horizontale."],
   ["Pied au-dessus de la hanche", "Monter le pied au-dessus du bassin, tenir 1 s.", "Pied plus haut que le bassin, 1 s tenue, dos plat.", "Dos creusé pour monter plus haut."]]),
X("bicyclette", "Bicyclette", "Bicycle crunch", "Bicyclette", { qte: 20, themes: ["R", "M"], prim: ["Abdominaux", "Obliques"], sec: ["Fléchisseurs de hanche"] },
  ["Sur le dos, mains aux tempes, bas du dos au sol.", "Coude vers le genou opposé.", "Alterner droite et gauche.", "Souffler à chaque rotation.", "Rythme régulier, sans à-coups."],
  "Ne pas tirer sur la nuque ; bas du dos collé au sol.",
  [["Lente, pieds qui se posent", "Un genou monte, le coude opposé va vers lui, le pied se repose.", "Épaule décollée, coude vers le genou.", "Seuls les bras bougent."],
   ["Épaules décollées", "Pédaler sans reposer les pieds, épaules décollées.", "Pieds décollés, coude vers le genou opposé.", "Pieds qui se posent, épaules au sol."],
   ["Jambes tendues", "La jambe libre se tend près du sol à chaque rotation.", "Jambe tendue décollée + coude vers le genou.", "Jambe qui retombe, bas du dos décollé."]]),
X("relevejambes", "Releves de jambes", "Leg raise", "Relevés de jambes", { qte: 12, prim: ["Abdominaux", "Fléchisseurs de hanche"], sec: ["Transverse"] },
  ["Sur le dos, mains le long du corps, bas du dos au sol.", "Jambes à la verticale puis près du sol.", "Les deux jambes ensemble.", "Souffler en montant.", "Descente lente (3 s)."],
  "Si le bas du dos se décolle, plier les genoux ou réduire l'amplitude.",
  [["Genoux pliés", "Ramener les genoux pliés au-dessus des hanches, reposer les pieds.", "Genoux au-dessus des hanches, dos au sol.", "Dos qui se décolle."],
   ["Une jambe après l'autre", "Jambes tendues à la verticale, en descendre une près du sol, alterner.", "Jambe tendue près du sol, sans la poser.", "Jambe pliée, dos décollé."],
   ["Deux jambes tendues", "Descendre les deux jambes tendues près du sol puis remonter.", "Jambes tendues à 10 cm du sol, dos au sol.", "Pieds posés, dos creusé."]]),
X("mollets", "Mollets debout", "Calf raise", "Mollets debout", { qte: 15, prim: ["Mollets"], sec: [] },
  ["Debout, pieds parallèles, mains en appui léger si besoin.", "Monter le plus haut possible sur la pointe.", "Poids réparti sur les deux pieds.", "Souffler en montant.", "Monter en 1 s, descendre en 2 s."],
  "Chevilles dans l'axe : ne pas rouler sur le bord du pied.",
  [["Deux pieds", "Monter sur la pointe des deux pieds, redescendre.", "Talons décollés au maximum.", "Petite amplitude, rebond."],
   ["Deux pieds, 2 s tenues", "Monter, tenir 2 s en haut, redescendre lentement.", "2 s tenues en haut.", "Pas de maintien."],
   ["Un pied", "Sur un seul pied, l'autre décollé.", "Montée complète sur un pied.", "Pied libre qui aide, amplitude réduite."]]),
X("hrpu", "Hand release push-up", "Hand-release push-up", "Pompe mains relâchées", { qte: 8, themes: ["R", "M"], prim: ["Pectoraux", "Triceps"], sec: ["Épaules", "Transverse", "Abdominaux"] },
  ["Mains sous les épaules, corps gainé.", "Poitrine posée au sol, bras tendus en haut.", "Pousser des deux bras en même temps.", "Souffler en poussant.", "Poser, décoller les mains, pousser."],
  "Corps en bloc : le bassin monte avec les épaules.",
  [["Sur les genoux", "Poser la poitrine, décoller les mains du sol, pousser sur les genoux.", "Mains décollées + bras tendus, corps aligné.", "Mains qui restent au sol, bassin qui traîne."],
   ["Sur les pieds", "Poser la poitrine, décoller les mains, pousser sur les pieds.", "Mains décollées + corps qui monte en bloc.", "Corps qui ondule."],
   ["Mains et pieds décollés", "Au sol, décoller mains et pieds 1 s, reposer, pousser.", "Mains et pieds décollés + poussée en bloc.", "Un seul appui décollé."]]),
X("pompedeclinee", "Pompe declinee", "Decline push-up", "Pompe pieds surélevés", { qte: 8, prim: ["Pectoraux", "Épaules"], sec: ["Triceps", "Transverse"] },
  ["Mains un peu plus larges que les épaules.", "Poitrine près du support ou du sol.", "Coudes à 45° du corps.", "Souffler en poussant.", "Descente 2 s, poussée dynamique."],
  "Banc stable et calé ; corps gainé, sans creuser le dos.",
  [["Mains surélevées", "Mains sur un banc ou contre un mur, pieds au sol.", "Poitrine près du banc puis bras tendus.", "Amplitude réduite, bassin cassé."],
   ["Pieds sur une marche", "Pieds sur une marche basse, mains au sol.", "Poitrine près du sol, corps aligné.", "Fesses en l'air."],
   ["Pieds sur un banc", "Pieds sur un banc, mains au sol.", "Poitrine près du sol, corps aligné.", "Dos creusé, amplitude réduite."]]),
X("fentemarchee", "Fente marchee", "Walking lunge", "Fente marchée", { mesure: "distance", qte: 1, themes: ["R", "M"], prim: ["Quadriceps", "Fessiers"], sec: ["Ischio-jambiers", "Adducteurs"] },
  ["Buste droit, regard devant.", "Genou arrière près du sol.", "Un pas à droite, un pas à gauche.", "Souffler en remontant.", "Avancer sans s'arrêter, sans se précipiter."],
  "Genou avant au-dessus du pied, il ne rentre pas vers l'intérieur.",
  [["Petit pas", "Avancer en fentes sur 10 m, revenir en marchant.", "Genou arrière sous le niveau du genou avant.", "Pas trop court, buste penché."],
   ["Genou près du sol", "Avancer en fentes sur 10 m, genou arrière qui frôle le sol.", "Genou arrière à 5 cm du sol.", "Genou trop haut."],
   ["Bras tendus en haut", "Fentes sur 15 m, bras tendus au-dessus de la tête.", "Genou près du sol + bras tendus.", "Bras qui redescendent, buste penché."]]),
X("talonsfesses", "Talons-fesses", "Butt kicks", "Talons-fesses", { famille: "M", qte: 30, impact: "moyen", themes: ["C"], echauffement: true, prim: ["Ischio-jambiers", "Mollets"], sec: ["Quadriceps"] },
  ["Buste droit, légèrement penché en avant.", "Le talon vient toucher la fesse.", "Alterner droite et gauche.", "Respiration régulière.", "Sur l'avant du pied."],
  "Sol non glissant ; rester sur l'avant du pied.",
  [["En marchant", "Marcher sur place en amenant le talon à la fesse.", "Talon près de la fesse.", "Talon à mi-hauteur."],
   ["En courant sur place", "Courir sur place, talons aux fesses.", "Talon qui touche ou frôle la fesse.", "Genoux qui montent devant."],
   ["Fréquence maximale", "Le plus vite possible, bras actifs.", "Hauteur gardée à fréquence maximale.", "La fréquence monte, les talons baissent."]]),
X("sautgroupe", "Saut groupe", "Tuck jump", "Saut groupé", { famille: "M", qte: 8, impact: "fort", themes: ["C", "M"], prim: ["Quadriceps", "Fessiers", "Mollets"], sec: ["Abdominaux", "Fléchisseurs de hanche"] },
  ["Pieds largeur de hanches, bras en arrière.", "Genoux à hauteur de hanches en l'air.", "Décollage et réception sur les deux pieds.", "Souffler à l'impulsion.", "Réception amortie, sans bruit."],
  "Réception genoux fléchis, sur sol souple si possible ; arrêter si la technique se dégrade.",
  [["Avec sursaut", "Un saut groupé, un petit sursaut, un saut groupé.", "Genoux qui montent, réception amortie.", "Réception jambes tendues."],
   ["Sans sursaut", "Sauts groupés enchaînés sans sursaut.", "Genoux à hauteur de hanches à chaque saut.", "Genoux bas, temps d'arrêt."],
   ["Genoux à la poitrine", "Sauts enchaînés, genoux le plus haut possible.", "Genoux au-dessus des hanches, réception silencieuse.", "Hauteur qui baisse, réception bruyante."]]),
X("fentebulgare", "Fente bulgare", "Bulgarian split squat", "Fente bulgare", { qte: 10, prim: ["Quadriceps", "Fessiers"], sec: ["Ischio-jambiers", "Adducteurs"] },
  ["Pied avant à plat, buste droit.", "Genou arrière près du sol.", "Même nombre de chaque côté.", "Souffler en remontant.", "Descente 2 s, remontée contrôlée."],
  "Banc calé ; le genou avant reste au-dessus du pied.",
  [["Pied arrière au sol", "En position de fente, pieds fixes, descendre et remonter.", "Genou arrière près du sol puis jambes tendues.", "Genou trop haut, buste penché."],
   ["Pied arrière sur une marche", "Pied arrière posé sur une marche basse.", "Cuisse avant à l'horizontale.", "Amplitude réduite."],
   ["Pied arrière sur un banc", "Pied arrière posé sur un banc.", "Cuisse avant à l'horizontale, équilibre tenu.", "Appui sur le pied arrière, déséquilibre."]]),
X("echelle", "Echelle de rythme", "Agility ladder", "Échelle de rythme", { famille: "M", mesure: "distance", qte: 2, impact: "moyen", themes: ["C"], echauffement: true, prim: ["Mollets", "Quadriceps"], sec: ["Fléchisseurs de hanche"] },
  ["Sur l'avant du pied, regard devant.", "Un appui net dans chaque case.", "Départ pied droit puis pied gauche.", "Respiration régulière.", "Appuis brefs et réguliers."],
  "Échelle à plat ou lignes tracées à la craie ; ne pas regarder ses pieds en fin de passage.",
  [["Un appui par case", "Traverser l'échelle, un pied par case.", "Un appui dans chaque case, sans toucher les barreaux.", "Case sautée, barreau touché."],
   ["Deux appuis par case", "Deux pieds dans chaque case, l'un après l'autre.", "Deux appuis par case.", "Un seul appui, barreau touché."],
   ["Latéral, entrée-sortie", "De profil : deux pieds dedans, deux pieds dehors.", "Entrée-sortie dans chaque case.", "Case sautée."],
   ["Avec montées de genoux", "Deux appuis par case, genoux à hauteur de hanches.", "Genoux hauts + deux appuis par case.", "Genoux bas."]]),
X("boxjump", "Box jump", "Box jump", "Saut sur banc", { famille: "M", qte: 10, impact: "fort", themes: ["C", "M"], prim: ["Quadriceps", "Fessiers", "Mollets"], sec: ["Ischio-jambiers"] },
  ["Face au banc, pieds largeur de hanches.", "Debout, hanches tendues, sur le banc.", "Décollage et réception sur les deux pieds.", "Souffler à l'impulsion.", "Descendre en pas, jamais en sautant en arrière."],
  "Banc calé contre un mur ou tenu ; pieds entiers sur le banc ; descente en pas.",
  [["Montée en pas", "Monter un pied puis l'autre, se redresser, redescendre.", "Debout hanches tendues sur le banc.", "Buste penché, pas de redressement."],
   ["Saut, descente en pas", "Sauter à deux pieds sur le banc, descendre en pas.", "Deux pieds entiers sur le banc + hanches tendues.", "Talons dans le vide, pas de redressement."],
   ["Saut stabilisé", "Sauter, tenir 2 s debout sur le banc, descendre en pas.", "Réception silencieuse + 2 s tenues.", "Déséquilibre, réception bruyante."],
   ["Sauts enchaînés", "Enchaîner les sauts, descente en pas rapide.", "Chaque saut redressé, rythme régulier.", "Redressement oublié."]]),
X("dips", "Dips sur banc", "Bench dip", "Dips sur banc", { qte: 10, prim: ["Triceps"], sec: ["Pectoraux", "Épaules"] },
  ["Mains sur le bord du banc, doigts vers l'avant, dos près du banc.", "Coudes à 90° en bas, bras tendus en haut.", "Descendre droit, coudes vers l'arrière.", "Souffler en poussant.", "Descente 2 s."],
  "Ne pas descendre plus bas que coudes à 90° : l'épaule ne doit pas faire mal.",
  [["Jambes pliées, demi-amplitude", "Pieds près du banc, descendre à mi-chemin.", "Coudes pliés à 45° puis bras tendus.", "Fesses qui s'éloignent du banc."],
   ["Jambes pliées, coudes à 90°", "Pieds près du banc, descendre jusqu'à 90°.", "Coudes à 90° puis bras tendus.", "Amplitude réduite."],
   ["Jambes tendues", "Jambes tendues, talons au sol.", "Coudes à 90° puis bras tendus.", "Jambes qui poussent."],
   ["Jambes tendues, 2 s en bas", "Jambes tendues, tenir 2 s en bas.", "2 s tenues à 90°.", "Pas de maintien."]]),
X("tirageelas", "Tirage elastique", "Band row", "Tirage à l'élastique", { materiel: "ELAS", qte: 12, prim: ["Dorsaux"], sec: ["Trapèzes", "Biceps", "Épaules", "Transverse"] },
  ["Élastique fixé à hauteur de poitrine (espalier, poteau) ou tenu par un partenaire.", "Mains jusqu'aux côtes, bras tendus au retour.", "Tirer des deux côtés pareil.", "Souffler en tirant.", "Tirer en 1 s, revenir en 2 s."],
  "Vérifier l'attache et l'état de l'élastique ; ne jamais le lâcher tendu.",
  [["Deux mains, peu tendu", "Debout, tirer les deux mains vers les côtes.", "Coudes derrière le buste, épaules basses.", "Épaules qui montent, buste qui recule."],
   ["Élastique tendu, 2 s tenues", "Reculer d'un pas, tenir 2 s coudes en arrière.", "2 s tenues, omoplates serrées.", "Pas de maintien."],
   ["Un bras", "Tirer d'une main, l'autre sur la hanche.", "Coude derrière le buste, bassin de face.", "Buste qui tourne."],
   ["Un bras, pieds joints", "Un bras, pieds joints : le tronc résiste à la rotation.", "Bassin et épaules de face.", "Rotation du tronc."]]),
X("ecarteelas", "Ecarte elastique", "Band pull-apart", "Écarté à l'élastique", { materiel: "ELAS", qte: 12, echauffement: true, prim: ["Épaules", "Trapèzes"], sec: [] },
  ["Debout, élastique tenu bras tendus devant, mains largeur d'épaules.", "Écarter jusqu'à toucher la poitrine.", "Les deux bras s'écartent en même temps.", "Souffler en écartant.", "Écarter en 1 s, revenir en 2 s."],
  "Bras à hauteur de poitrine ; ne pas lâcher l'élastique tendu.",
  [["Petite amplitude", "Écarter les mains de 30 cm, revenir.", "Bras tendus, épaules basses.", "Coudes pliés."],
   ["Jusqu'à la poitrine", "Écarter jusqu'à ce que l'élastique touche la poitrine.", "Contact avec la poitrine, bras tendus.", "Amplitude incomplète."],
   ["2 s tenues", "Tenir 2 s bras écartés.", "2 s tenues, omoplates serrées.", "Pas de maintien."],
   ["Prise plus serrée", "Mains plus proches : l'élastique est plus dur.", "Contact poitrine, bras tendus.", "Coudes pliés, dos cambré."]]),
X("thruster", "Thruster", "Thruster", "Squat + développé", { materiel: "MB", famille: "M", qte: 10, impact: "moyen", themes: ["M", "C"], prim: ["Quadriceps", "Fessiers", "Épaules"], sec: ["Triceps", "Transverse"] },
  ["Ballon contre la poitrine, coudes hauts.", "Squat puis bras tendus au-dessus de la tête.", "Pousser des deux bras.", "Souffler en poussant le ballon.", "L'élan des jambes lance le ballon : un seul mouvement."],
  "Dos neutre en bas, sans cambrer en haut ; medicine ball léger.",
  [["Demi-squat, 2 kg", "Demi-squat puis ballon au-dessus de la tête.", "Bras tendus en haut, talons au sol.", "Bras pliés en haut."],
   ["Squat complet, 2 kg", "Squat complet puis ballon au-dessus de la tête.", "Pli de hanche sous le genou + bras tendus.", "Squat trop haut."],
   ["Squat complet, 3 kg", "Même mouvement, ballon de 3 kg.", "Pli de hanche sous le genou + bras tendus.", "Dos arrondi, arrêt entre squat et poussée."],
   ["Squat complet, 4 kg", "Même mouvement, ballon de 4 kg.", "Profondeur + bras tendus, mouvement continu.", "Cambrure en haut."]]),
X("pushpress", "Push press", "Push press", "Développé avec élan des jambes", { materiel: "MB", qte: 10, themes: ["R", "M"], prim: ["Épaules", "Triceps"], sec: ["Quadriceps", "Transverse"] },
  ["Debout, ballon contre la poitrine, pieds largeur de hanches.", "Bras tendus, ballon au-dessus de la tête.", "Pousser des deux bras.", "Souffler en poussant.", "Petite flexion des jambes puis poussée."],
  "Ventre serré : ne pas cambrer en haut.",
  [["Sans charge", "Geste seul, mains jointes.", "Flexion des jambes puis bras tendus.", "Pas de flexion des jambes."],
   ["2 kg", "Avec un ballon de 2 kg.", "Bras tendus au-dessus de la tête.", "Bras devant la tête."],
   ["3 kg", "Avec un ballon de 3 kg.", "Bras tendus, oreilles dégagées.", "Dos cambré."],
   ["4 kg", "Avec un ballon de 4 kg.", "Bras tendus, ventre serré.", "Dos cambré, bras pliés."]]),
X("twistmb", "Twist russe ballon", "Weighted Russian twist", "Rotation du buste, assis, avec ballon", { materiel: "MB", qte: 20, prim: ["Obliques", "Abdominaux"], sec: ["Fléchisseurs de hanche"] },
  ["Assis, buste incliné, dos droit, ballon devant la poitrine.", "Ballon claqué au sol de chaque côté.", "Tourner autant à droite qu'à gauche.", "Souffler à chaque rotation.", "Rotation contrôlée, sans lancer."],
  "Dos droit : ce sont les épaules qui tournent, pas seulement les bras.",
  [["Pieds au sol, 2 kg", "Talons posés, claquer le ballon au sol de chaque côté.", "Ballon qui touche le sol de chaque côté.", "Seuls les bras bougent."],
   ["Pieds décollés, 2 kg", "Pieds décollés du sol.", "Pieds décollés + ballon au sol.", "Pieds qui se posent."],
   ["Pieds décollés, 3 kg", "Pieds décollés, ballon de 3 kg.", "Pieds décollés + ballon au sol.", "Dos arrondi."],
   ["À 2, dos à dos", "Assis dos à dos, se passer le ballon d'un côté puis de l'autre.", "Passe donnée de main à main, des deux côtés.", "Ballon lancé, dos qui s'arrondit."]])
];

/* ======================= 27 WOD (charges et volumes allégés pour le lycée) =======================
   items : [exercice, niveau, quantité, options] · options : g = groupe d'une même minute (EMOM), fixe = quantité qui ne suit pas l'échelle
   ech : échelle « 21-15-9 » (mêmes répétitions pour tous) ou « x1-x2-x3 » (quantité × n) · duo : répartition du travail à 2 */
const W = (id, nom, mat, theme, format, params, items, note, o) => Object.assign({ id, nom, mat, theme, format, params, items, note }, o || {});
const WODS = [
W("p1", "21-15-9 lycée", ["PC"], "M", "echelle", { cap: 10 }, [["burpee", 1, 21], ["fente", 2, 21], ["squat", 2, 21]], "WOD test : à refaire en fin de séquence pour mesurer ses progrès.", { ech: "21-15-9", test: 1, origine: "Évaluation, exemple 1" }),
W("p2", "Échelle montante", ["PC"], "M", "montante", { minutes: 10, pas: 1 }, [["pompe", 1, 2], ["squat", 2, 2], ["situp", 2, 2]], "2 répétitions de chaque, puis 3, puis 4… Score : le dernier palier terminé.", { origine: "Évaluation, exemple 2, choix 1" }),
W("p3", "15-10-5 navette", ["PC"], "C", "echelle", { cap: 10 }, [["burpee", 1, 15], ["fente", 2, 15], ["squat", 2, 15], ["navette", 1, 2, { fixe: 1 }]], "2 allers-retours de navette après chaque série.", { ech: "15-10-5", origine: "Évaluation vécue au stage" }),
W("p4", "Trois tours dehors", ["PC"], "C", "fortime", { tours: 3, cap: 12 }, [["navette", 1, 5], ["squat", 2, 20], ["pompe", 1, 10]], "Dehors : 250 m de course à la place des 5 allers-retours.", { ext: 1, origine: "WOD en extérieur" }),
W("p5", "Death by burpees", ["PC"], "M", "deathby", { minutes: 12, pas: 1 }, [["burpee", 1, 3]], "3 burpees la première minute, puis un de plus chaque minute. Score : la dernière minute réussie.", { origine: "Partie Metcon" }),
W("p6", "Échelle ×3", ["PC"], "M", "echelle", { cap: 12 }, [["jumpingjack", 2, 20], ["squat", 2, 10], ["hrpu", 1, 5]], "Trois paliers : 20-10-5, puis 40-20-10, puis 60-30-15.", { ech: "x1-x2-x3", origine: "For Time niveau 2 (4 paliers ramenés à 3)" }),
W("p7", "Défi A", ["PC"], "C", "fortime", { tours: 1, cap: 6 }, [["russiantwist", 1, 40], ["grimpeur", 2, 40], ["echelle", 1, 4]], "Défi chrono en trio : 1 juge-chronométreur, 2 pratiquants ; 3 passages (en même temps, moitié-moitié, libre).", { duo: "libre", origine: "Mini-WOD A du stage" }),
W("p8", "21-15-9 matériel", ["MB"], "M", "echelle", { cap: 10 }, [["wallball", 2, 21], ["pompe", 1, 21], ["boxjump", 1, 21]], "Une ligne au mur par élève ; banc calé.", { ech: "21-15-9", origine: "For Time niveau 1" }),
W("p9", "Échelle montante ballon", ["MB"], "M", "montante", { minutes: 10, pas: 1 }, [["thruster", 2, 2], ["hrpu", 1, 2], ["relevejambes", 2, 2]], "Ballon de 2 à 3 kg.", { origine: "Évaluation, exemple 2, choix 2" }),
W("p10", "Échelle montante banc", ["KB"], "M", "montante", { minutes: 10, pas: 1 }, [["boxjump", 1, 2], ["dips", 2, 2], ["swing", 2, 2]], "Kettlebell de 4 à 6 kg.", { origine: "Évaluation, exemple 2, choix 3" }),
W("p11", "EMOM swing-burpee", ["KB"], "C", "emom", { minutes: 10 }, [["burpee", 1, 6, { g: 1 }], ["swing", 2, 6, { g: 1 }], ["navette", 1, 2, { g: 2 }]], "Minutes impaires : 6 burpees + 6 swings ; minutes paires : 2 allers-retours.", { origine: "EMOM niveau 1" }),
W("p12", "1-3-5", ["KB", "MB"], "M", "amrap", { minutes: 7, cible: 8 }, [["kbdeadlift", 2, 1], ["pompe", 1, 3], ["wallball", 2, 5]], "Court et intense : garder des répétitions valides.", { origine: "AMRAP niveau 2" }),
W("p13", "Trio kettlebell", ["KB", "CORDE", "ELAS"], "M", "fortime", { tours: 3, cap: 12 }, [["swing", 2, 15], ["squat", 2, 20], ["corde", 3, 50], ["tirageelas", 2, 10], ["boxjump", 1, 10]], "Sans élastique : 10 pompes à la place des tirages.", { origine: "« TDM »" }),
W("p14", "EMOM 6-6-6", ["MB"], "R", "emom", { minutes: 8 }, [["pushpress", 2, 6, { g: 1 }], ["wallball", 2, 6, { g: 1 }], ["boxjump", 1, 6, { g: 1 }]], "Les trois exercices chaque minute ; le reste de la minute = repos.", { origine: "« Barbie WOD » (10 kg ramenés à 3 kg)" }),
W("p15", "EMOM trois minutes", ["MB"], "R", "emom", { minutes: 9 }, [["burpee", 1, 5, { g: 1 }], ["dips", 2, 10, { g: 1 }], ["wallball", 2, 10, { g: 2 }], ["grimpeur", 2, 10, { g: 2 }], ["hrpu", 1, 10, { g: 3 }], ["planche", 2, 20, { g: 3 }]], "Trois minutes différentes qui tournent, 3 fois.", { origine: "« Jens »" }),
W("p16", "Death by trio", ["MB", "KB"], "M", "deathby", { minutes: 10, pas: 1 }, [["burpee", 1, 3], ["wallball", 2, 3], ["goblet", 2, 3]], "3 de chaque la première minute, puis 4, puis 5…", { origine: "« On the WOD again »" }),
W("p17", "Grand tour", ["MB", "KB"], "M", "amrap", { minutes: 10, cible: 2 }, [["ours", 2, 1], ["wallball", 2, 15], ["navette", 1, 5], ["fentemarchee", 1, 1], ["bicyclette", 2, 30], ["kbdeadlift", 2, 15]], "Dehors : 250 m de course à la place de la navette.", { ext: 1, origine: "« Takanas » (charges allégées)" }),
W("p18", "Défi B", ["MB"], "R", "fortime", { tours: 1, cap: 6 }, [["hrpu", 1, 16], ["fentebulgare", 1, 16], ["wallball", 2, 16]], "Défi chrono en trio : 1 juge-chronométreur, 2 pratiquants ; 3 passages.", { duo: "libre", origine: "Mini-WOD B du stage" }),
W("p19", "Défi C", ["CORDE"], "C", "fortime", { tours: 1, cap: 6 }, [["boxjump", 1, 20], ["dips", 1, 16], ["corde", 3, 80]], "Défi chrono en trio : 1 juge-chronométreur, 2 pratiquants ; 3 passages.", { duo: "libre", origine: "Mini-WOD C du stage" }),
W("p20", "Duo complice", ["MB"], "R", "emom", { minutes: 12 }, [["pompe", 1, 10], ["burpee", 1, 10], ["twistmb", 4, 10], ["wallball", 2, 10]], "À 2, face à face : on se tape dans la main à chaque pompe et à chaque burpee ; rotations dos à dos ; wall ball chacun son tour.", { duo: "meme", origine: "« Friendly »" }),
W("p21", "Duo en parallèle", ["CORDE"], "M", "fortime", { tours: 3, cap: 15 }, [["pompe", 1, 10], ["corde", 3, 40], ["boxjump", 1, 10], ["dips", 1, 10]], "Chacun son exercice, puis on échange : pompes / corde, corde / sauts sur banc, sauts sur banc / dips, dips / pompes.", { duo: "para", origine: "« Help us »" }),
W("p22", "Relais d'équipe", ["KB"], "M", "fortime", { tours: 1, cap: 15 }, [["swing", 2, 60], ["boxjump", 1, 60], ["hrpu", 1, 60]], "Équipe de 2 à 4 : un seul travaille à la fois, on se répartit les 60 répétitions.", { duo: "tour", origine: "« HIT the WOD jack » (100 ramenés à 60)" }),
W("p23", "Duo longue distance", ["KB", "CORDE", "ELAS"], "M", "fortime", { tours: 1, cap: 15 }, [["navette", 2, 1], ["swing", 2, 20], ["corde", 3, 100], ["tirageelas", 2, 30], ["squat", 2, 60], ["jumpingjack", 2, 100]], "À 2, on se répartit le travail comme on veut.", { duo: "libre", origine: "« The Givors WOD »" }),
W("p24", "Duo moitié-moitié", ["MB"], "M", "fortime", { tours: 1, cap: 12 }, [["wallball", 2, 40], ["pushpress", 2, 40], ["grimpeur", 2, 60], ["hrpu", 1, 40], ["boxjump", 1, 20]], "À 2 : chacun fait la moitié de chaque exercice.", { duo: "moitie", origine: "« Mickie » (volumes divisés par 2)" }),
W("p25", "Une minute chacun", ["KB", "MB"], "C", "emom", { minutes: 10 }, [["dips", 1, 15], ["swing", 2, 15], ["jumpingjack", 2, 40], ["fente", 3, 30], ["twistmb", 2, 40]], "À 2 : l'un travaille pendant 1 min, l'autre trottine, puis on change.", { duo: "tour", origine: "« Mickiki »" }),
W("p26", "Adapté · bas du corps seul", ["KB"], "M", "montante", { minutes: 10, pas: 1 }, [["boxjump", 1, 2], ["goblet", 2, 2], ["navette", 1, 2]], "Pour un élève gêné au haut du corps (bras, épaule, poignet).", { adapt: "bas", origine: "Évaluation adaptée, choix 1" }),
W("p27", "Adapté · haut du corps seul", ["ELAS"], "M", "montante", { minutes: 10, pas: 1 }, [["pompe", 1, 2], ["tirageelas", 2, 2], ["russiantwist", 1, 2]], "Pour un élève gêné au bas du corps (cheville, genou).", { adapt: "haut", origine: "Évaluation adaptée, choix 2" }),
/* WOD ciblés par zone du corps (08/12/2026, demande de l'enseignant : « upper body », « lower body ») : repris de WOD publiés, adaptés aux exercices et au matériel du lycée */
W("p28", "Haut du corps · 15-10-5", ["PC"], "M", "echelle", { cap: 10 }, [["pompedeclinee", 1, 15], ["dips", 1, 15], ["pompe", 1, 15]], "Upper body. 15, puis 10, puis 5 répétitions de chaque, le plus vite possible. Baisse d'un niveau plutôt que de bâcler l'amplitude.", { ech: "15-10-5", zone: "haut", origine: "Adapté du WOD « JT » de CrossFit (21-15-9 : handstand push-ups, ring dips, push-ups) : pompes pieds surélevés et dips sur banc à la place, 15-10-5" }),
W("p29", "Haut du corps · AMRAP dips et pompes", ["PC"], "M", "amrap", { minutes: 10, cible: 4 }, [["dips", 1, 10], ["situp", 1, 10], ["pompedeclinee", 1, 8], ["situp", 1, 10]], "Upper body, avec des relevés de buste entre les deux. Le plus de tours possible en 10 min.", { origine: "Adapté du WOD CrossFit du 15/11/2020 (AMRAP 10 min : 20 dips, 15 GHD sit-ups, 20 handstand push-ups, 15 GHD sit-ups) : quantités réduites, pompes pieds surélevés" }),
W("p30", "Bas du corps · circuit", ["PC"], "R", "circuit", { tours: 3, recupEx: 0, recupTour: 60 }, [["squat", 2, 12], ["squat", 3, 10], ["fentemarchee", 1, 1], ["donkey", 1, 20]], "Lower body. Squats, squats sautés, fentes marchées, extensions de jambe arrière : 3 tours, 1 min de récupération entre les tours.", { zone: "bas", origine: "Adapté d'un circuit sans matériel de WorkoutLabs (air squats, jump squats, walking lunges, donkey kicks)" }),
W("p31", "Bas du corps · EMOM", ["PC"], "C", "emom", { minutes: 12 }, [["squat", 2, 12], ["fente", 2, 12], ["squat", 3, 8], ["patineur", 1, 12]], "Lower body. Un exercice par minute, à tour de rôle ; le temps qui reste = repos.", { emode: "tour", zone: "bas", origine: "Adapté d'un EMOM jambes sans matériel (squats, reverse lunges, good mornings, jump squats, lateral jumps ; article de Bustle) : sans les good mornings" }),
W("p32", "Bas du corps · kettlebell 21-15-9", ["KB"], "M", "echelle", { cap: 12 }, [["goblet", 1, 21], ["swing", 1, 21], ["fente", 2, 21]], "Lower body avec kettlebell (6 kg au plus). 21, puis 15, puis 9 répétitions de chaque. Objectif : finir en moins de 12 min.", { ech: "21-15-9", zone: "bas", origine: "Adapté du « 12-min lower-body workout » d'EVO Fitness (21-15-9 : goblet squats, kettlebell swings, jumping lunges) : fentes sans saut" }),
W("p33", "Haut du corps · medicine ball", ["MB"], "R", "circuit", { tours: 4, recupEx: 0, recupTour: 60 }, [["pompe", 1, 10], ["chestpass", 1, 12]], "Upper body avec medicine ball. 10 pompes puis 12 passes poitrine (contre un mur ou à deux), 4 tours, 1 min de récupération entre les tours.", { zone: "haut", origine: "Adapté du « Med Ball Upper Body Workout » de Redefining Strength (circuit 2 : gainage planche, 10-15 push-ups, 10-20 chest pass, 3 à 5 tours) : sans le gainage" }),
W("p34", "Haut du corps · élastique 45 / 15", ["ELAS"], "C", "intervalles", { travail: 45, repos: 15, tours: 3 }, [["tirageelas", 1, 12], ["ecarteelas", 1, 12], ["pompe", 1, 10]], "Upper body avec élastique. 45 s d'effort, 15 s pour changer d'exercice, 3 tours.", { zone: "haut", origine: "Adapté d'un circuit élastique de Tom's Guide (45 s / 15 s, 3 à 5 tours : row, overhead press, raises, plank row, flyes) : tirage, écarté et pompes, les seuls exercices proches de la bibliothèque" }),
/* WOD Team (08/12/2026) : les quatre exemples du tableau 1 de Quidu et Tourneur (2025), adaptés aux exercices de la bibliothèque ; chaque écart est noté dans « origine » */
W("p35", "Team · relais (You go, I go)", ["KB", "ELAS", "MB"], "C", "amrap", { minutes: 12, cible: 3 }, [["kbdeadlift", 1, 20], ["tirageelas", 1, 20], ["boxjump", 1, 20], ["pushpress", 1, 20], ["jumpingjack", 1, 40]], "À 2, en relais : l'un travaille, l'autre récupère, 10 répétitions chacun avant de passer à l'exercice suivant. Le plus de tours possible en 12 min.", { duo: "tour", origine: "Quidu et Tourneur, Enseigner l'EPS n° 297 (2025), tableau 1 : AMRAP 12 min, 20 deadlift, 20 rowing, 20 box jump, 20 push press, 40 jumping jack. Adapté : soulevé de terre kettlebell, tirage à l'élastique à la place du « rowing »" }),
W("p36", "Team · synchronisation", ["MB", "KB"], "M", "emom", { minutes: 12 }, [["burpee", 1, 12], ["thruster", 1, 12], ["kbdeadlift", 1, 9]], "À 2, côte à côte, chaque répétition en même temps : il faut se parler pour trouver le rythme. Un exercice par minute, à tour de rôle ; le temps qui reste = repos.", { duo: "meme", emode: "tour", origine: "Quidu et Tourneur, Enseigner l'EPS n° 297 (2025), tableau 1 : EMOM 12 min, 12 burpees synchro, 12 thrusters synchro, 1 « DT » (9 deadlift, 6 clean, 3 jerk) synchro. Adapté : le « DT » est réduit à ses 9 soulevés de terre, avec kettlebell" }),
W("p37", "Team · répartition libre", ["CORDE", "KB"], "M", "fortime", { tours: 1, cap: 20 }, [["corde", 1, 100], ["goblet", 1, 80], ["shouldertap", 1, 120], ["kbclean", 1, 40], ["burpee", 1, 20], ["swing", 1, 20]], "À 2 : un total à finir le plus vite possible, à se partager librement. On décide d'une stratégie avant, on la change en route si l'un fatigue.", { duo: "libre", origine: "Quidu et Tourneur, Enseigner l'EPS n° 297 (2025), tableau 1 : For Time, 100 single under, 80 squats lestés, 120 tap plank, 40 clean, 20 burpees, 20 dumbbell swing. Adapté : kettlebell à la place de l'haltère ; temps limite de 20 min ajouté par l'appli" }),
W("p38", "Team · hybride (Hyrox adapté)", ["KB", "MB"], "C", "fortime", { tours: 1, cap: 25 }, [["navette", 1, 5], ["kbdeadlift", 1, 40], ["navette", 1, 5], ["burpee", 1, 40], ["navette", 1, 5], ["wallball", 1, 40], ["navette", 1, 5], ["pompe", 1, 40], ["navette", 1, 5], ["fente", 1, 80]], "À 2 : la course se fait ensemble, côte à côte (on s'accorde sur l'allure) ; chaque atelier est à se partager librement.", { duo: "libre", origine: "Quidu et Tourneur, Enseigner l'EPS n° 297 (2025), tableau 1 : Hyrox adapté, 200 m de course ensemble avant chaque atelier, puis 40 deadlift, 40 burpees, 40 wall ball, 40 push up, 80 lunges à se partager. Adapté : 200 m = 5 allers-retours de 20 m en navette ; temps limite de 25 min ajouté par l'appli" })
];
/* 08/12/2026 : vocabulaire des WOD Team de Quidu et Tourneur (2025) : relais, synchronisation, répartition libre ; les clés ne changent pas */
const DUO = { meme: "à 2, en synchronisation (en même temps)", moitie: "à 2, moitié-moitié", tour: "à 2, en relais (à tour de rôle)", para: "à 2, en parallèle puis on échange", libre: "à 2 ou 3, répartition libre" };

/* ======================= ÉCHAUFFEMENTS (12) · DÉFIS ET JEUX (7) · RETOUR AU CALME (6) ======================= */
const E = (ex, travail, repos) => ({ ex, travail, repos: repos || 0 });
const ECHAUF = [
 { id: "reveil", nom: "Mobilisation articulaire", type: "guide", eleve: 1, duree: 5, mat: "Aucun", texte: "Des chevilles à la nuque, puis trois mouvements lents de tout le corps.",
   chrono: { type: "seq", nom: "Mobilisation articulaire", tours: 1, recupTour: 0, ex: [], etapes: ["Chevilles : cercles", "Genoux : petites flexions", "Hanches : grands cercles", "Dos : enroulé puis déroulé", "Épaules : cercles de bras", "Nuque : oui, non, peut-être", "Chenille lente", "Squats lents", "Fentes avec rotation du buste", "Montées de genoux légères"].map(x => E(x, 26, 4)) } },
 { id: "troistours", nom: "Trois tours", type: "guide", eleve: 1, duree: 6, mat: "Aucun", texte: "3 tours : 30 jumping jacks, 5 flexions de buste dos plat, 5 squats, 5 pompes, 5 fentes par jambe.", src: ["Modèle de la ressource, sans barre"],
   chrono: { type: "seq", nom: "Trois tours", tours: 3, recupTour: 15, ex: [], etapes: [E("30 jumping jacks", 35, 5), E("5 flexions de buste, dos plat", 20, 5), E("5 squats", 15, 5), E("5 pompes", 15, 5), E("5 fentes par jambe", 20, 0)] } },
 { id: "tabata", nom: "Tabata d'échauffement", type: "guide", eleve: 1, duree: 4, mat: "Aucun", texte: "8 fois 20 s d'effort et 10 s de repos, en changeant d'exercice : jumping jacks, superman, montées de genoux, gainage creux. Intensité modérée : c'est un échauffement.",
   src: ["Routine de l'académie de Bordeaux", "https://ent2d.ac-bordeaux.fr/disciplines/eps/wp-content/uploads/sites/33/2020/03/Carnet-crossfit-home-routine-échauffement-1.pdf"],
   chrono: { type: "int", nom: "Tabata d'échauffement", travail: 20, repos: 10, stations: 1, tours: 8, recupTour: 0, ex: ["Jumping jack", "Superman", "High knees", "Hollow"] } },
 { id: "elastique", nom: "Échauffement à l'élastique", type: "guide", eleve: 1, duree: 5, mat: "Élastiques", texte: "2 tours de 10 répétitions : tirages, écartés, rotations d'épaules, pas latéraux élastique au-dessus des genoux.",
   chrono: { type: "seq", nom: "Échauffement à l'élastique", tours: 2, recupTour: 20, ex: [], etapes: [E("10 tirages à l'élastique", 35, 5), E("10 écartés", 35, 5), E("10 rotations d'épaules, coudes au corps", 35, 5), E("10 pas latéraux, élastique au-dessus des genoux", 35, 0)] } },
 { id: "skill", nom: "Skill du jour décomposé", type: "spec", eleve: 1, duree: 8, mat: "Selon le skill", texte: "Le mouvement du jour, étape par étape : niveau 1, puis 2, puis 3. Par 2 : un athlète, un juge qui regarde les critères ✓ REP / ✗ NO REP de la fiche, puis on change. Exemples : burpee en 4 temps ; squat en quart, puis demi, puis complet." },
 { id: "roxanne", nom: "Roxanne", type: "musique", duree: 3, mat: "Enceinte", texte: "Sur le morceau « Roxanne » (The Police) : planche, squat tenu ou petit footing. À chaque fois que le prénom est chanté (26 fois), une pompe, un squat ou un burpee selon le niveau.",
   regles: ["Niveau 1 : squat ; niveau 2 : pompe sur les genoux ; niveau 3 : burpee.", "On peut passer au niveau du dessous en cours de route.", "On note jusqu'où on est allé pour faire mieux la prochaine fois."], src: ["Fit&Well", "https://www.fitandwell.com/exercise/strength-workouts/have-you-tried-the-roxanne-push-up-challenge-i-guarantee-itll-leave-a-smile-on-your-face-at-the-end-of-your-next-workout"] },
 { id: "sallyup", nom: "Sally up", type: "musique", duree: 3.5, mat: "Enceinte", texte: "Sur le morceau « Flower » (Moby) : on descend quand on entend « down », on remonte quand on entend « up », on tient la position entre les deux. 30 répétitions en 3 min 30.",
   regles: ["Niveau 1 : squat ; niveau 2 : pompe sur les genoux ; niveau 3 : pompe.", "Si on lâche, on reprend au signal suivant."], src: ["BarBend", "https://barbend.com/?p=24901"] },
 { id: "morpion", nom: "Morpion-relais", type: "jeu", duree: 6, mat: "9 cerceaux (ou craie), 3 chasubles par équipe", texte: "Deux équipes en relais posent leurs 3 objets dans une grille de 9 cases pour en aligner 3.",
   regles: ["2 équipes de 3 à 6, en colonne derrière une ligne, à 10 m de la grille.", "Un relayeur part poser un objet dans une case libre, revient taper dans la main du suivant.", "Quand les 3 objets sont posés, le relayeur en déplace un vers une case vide.", "La première équipe qui aligne 3 objets gagne ; l'équipe battue fait 5 squats."],
   variantes: "Déplacement imposé (pas chassés, marche de l'ours) ; grille plus loin ; 2 grilles pour 4 équipes.", src: ["USEP Lot-et-Garonne", "https://lotetgaronne.comite.usep.org/wp-content/uploads/sites/62/2022/09/relais-morpion.pdf"] },
 { id: "hippo", nom: "Hippo glouton", type: "jeu", duree: 6, mat: "Plots et balles au centre, 4 cerceaux", texte: "Quatre équipes aux coins ramènent dans leur camp le plus d'objets possible, un à la fois.",
   regles: ["Tous les objets au centre, une équipe par coin avec son cerceau.", "Un relayeur à la fois : il ramène un seul objet, le pose (sans le lancer), tape dans la main du suivant.", "Déplacement imposé à l'aller : marche de l'ours, fentes, pas chassés.", "Quand le centre est vide, l'équipe qui a le plus d'objets gagne."],
   variantes: "Manche 2 : on peut aussi aller prendre un objet chez les voisins.", src: ["Principe du jeu (Ville de Mississauga) ; relais et déplacements ajoutés", "https://www.mississauga.ca/wp-content/uploads/sites/5/2020/06/03141712/Hungry-Hungry-Humans-Game.pdf"] },
 { id: "oie", nom: "Jeu de l'oie", type: "jeu", duree: 8, mat: "Aucun : le plateau est dans l'appli", outil: "oie", texte: "Par équipes de 3 : on lance le dé, on avance, et toute l'équipe fait l'exercice de la case.",
   regles: ["Chaque équipe lance le dé à son tour.", "Toute l'équipe fait l'exercice de la case avant de relancer.", "La première équipe arrivée au bout gagne."], src: ["Collège Françoise Dolto, académie d'Amiens", "https://francoise-dolto-guise.ac-amiens.fr/spip/IMG/pdf/regles_du_jeu.pdf"] },
 { id: "teamrelais", nom: "Échauffement en équipe · relais", type: "jeu", duree: 10, mat: "Selon le circuit choisi", texte: "Par équipes de 4, un circuit d'échauffement en relais : le plus de tours possible en 10 min, chaque tour validé rapporte 1 point à l'équipe.",
   regles: ["Équipes de 4, les mêmes toute la séquence : 2 débutants et 2 élèves plus à l'aise.", "Un seul travaille à la fois, dans l'ordre : débutant, à l'aise, débutant, à l'aise.", "Débutant : 15 répétitions (ou 15 s) par exercice ; à l'aise : 30 répétitions (ou 30 s).", "Chaque tour validé rapporte 1 point à l'équipe, quel que soit le niveau de celui qui l'a fait.", "À la fin des 10 min, on note le score de chaque équipe au tableau."],
   variantes: "Un nouveau circuit chaque semaine ; un observateur valide les mouvements ; chacun choisit l'exercice où il se sent le plus à l'aise.", src: ["Dietsch, « Enseigner le Crossfitness en EPS : au-delà des apparences », Enseigner l'EPS n° 279 (2019) : le « WOD en équipe »"] },
 { id: "teamsynchro", nom: "Échauffement à deux · synchronisation", type: "jeu", duree: 6, mat: "Aucun", texte: "À 2, côte à côte : chaque répétition se fait en même temps. 3 tours tranquilles : 10 squats, 10 jumping jacks, 5 chenilles, 10 fentes.",
   regles: ["On descend et on remonte ensemble : il faut se parler pour trouver le rythme.", "Le plus lent donne le tempo.", "Intensité modérée : c'est un échauffement."],
   src: ["Proposition de l'appli, d'après le format « synchronisation » de Quidu et Tourneur, Enseigner l'EPS n° 297 (2025)"] },
 { id: "teamlibre", nom: "Échauffement à deux · répartition libre", type: "jeu", duree: 6, mat: "Aucun", texte: "À 2, un total à se partager comme on veut : 60 jumping jacks, 40 squats, 30 montées de genoux, 20 pompes (niveau au choix), 20 fentes.",
   regles: ["On se met d'accord sur la répartition avant de commencer.", "On peut la changer en route si l'un fatigue : « remplace-moi si tu peux ».", "Un seul travaille à la fois, l'autre compte et encourage."],
   src: ["Proposition de l'appli, d'après le format « répartition libre » de Quidu et Tourneur, Enseigner l'EPS n° 297 (2025)"] },
 { id: "ronde", nom: "La ronde", type: "jeu", duree: 5, mat: "Aucun", texte: "En cercle : chacun son tour propose un exercice de la bibliothèque, tout le monde le fait 20 s.",
   regles: ["Un meneur par exercice, on tourne dans le sens des aiguilles d'une montre.", "On ne propose pas deux fois de suite la même partie du corps.", "Intensité qui monte au fil du tour."] },
 { id: "chenille", nom: "La chenille", type: "jeu", duree: 5, mat: "Aucun", texte: "Footing en file indienne : le dernier remonte en tête en accélérant, puis annonce un exercice.",
   regles: ["Files de 5 à 6, allure de footing tranquille.", "Le dernier remonte la file en accélérant et prend la tête.", "Arrivé en tête, il annonce un exercice que toute la file fait 10 fois, puis on repart."] }
];
const DEFIS = [
 { id: "trio", nom: "Défi chrono en trio", duree: 15, mat: "Selon le mini-WOD", wods: ["p7", "p18", "p19"], texte: "1 juge-chronométreur, 2 pratiquants, 3 passages sur un mini-WOD.",
   regles: ["Passage 1 : les deux pratiquants font tout le mini-WOD en même temps.", "Passage 2 : moitié-moitié, on se partage chaque exercice.", "Passage 3 : répartition libre, chronométrée : battre le temps du passage 2.", "Le juge compte les ✓ REP et annonce les ✗ NO REP ; on tourne les rôles."], src: ["Ressource, lundi après-midi du stage"] },
 { id: "deathby", nom: "Death by du jour", duree: 12, mat: "Aucun", wods: ["p5", "p16"], texte: "Qui tient le plus de minutes ? Une répétition de plus chaque minute, jusqu'à ne plus finir dans la minute.",
   regles: ["Par 2 : un athlète, un juge, puis on change.", "Minute non terminée = fin du défi : on note la dernière minute réussie.", "Technique d'abord : une répétition non valable ne compte pas."], src: ["Ressource, partie Metcon"] },
 { id: "relais", nom: "Relais d'équipe", duree: 15, mat: "Kettlebells, bancs", wods: ["p22"], texte: "Un gros volume à se répartir : un seul travaille à la fois.",
   regles: ["Équipes de 2 à 4.", "On change quand on veut, en se tapant dans la main.", "Une répétition non valable est refaite."], src: ["Ressource, « HIT the WOD jack »"] },
 { id: "ninja", nom: "Parcours Ninja", duree: 15, mat: "Bancs, plinth, espaliers, tapis, ligne d'équilibre", texte: "Un parcours chronométré d'équilibre, d'agilité et de force.",
   regles: ["6 à 8 obstacles : passer sous un banc, marcher sur une ligne, franchir un plinth, traverser en marche de l'ours, slalom, suspension aux espaliers.", "Un passage de reconnaissance en marchant, puis deux passages chronométrés.", "Une pénalité de 5 s par obstacle raté ; on retient le meilleur temps."], variantes: "En relais par équipes de 3.", src: ["Ressource, mardi après-midi du stage"] },
 { id: "de", nom: "Dé du WOD", duree: 10, mat: "Aucun", outil: "de", texte: "L'appli tire au sort un exercice et une quantité dans la bibliothèque : on le fait, on relance.",
   regles: ["Par 2 ou 3, 6 tirages.", "On choisit son niveau ; le partenaire valide les répétitions."] },
 { id: "duel", nom: "Duel de juges", duree: 10, mat: "Aucun", texte: "Deux juges comptent le même athlète : le juge le plus juste marque le point.",
   regles: ["Par 3 : un athlète fait 15 répétitions d'un exercice, sans tout réussir exprès.", "Les deux juges comptent en silence les ✓ REP et les ✗ NO REP.", "On compare : même compte = 1 point chacun ; sinon l'athlète dit qui a raison, critères de la fiche à l'appui.", "On tourne les rôles."] },
 { id: "record", nom: "Record de classe", duree: 15, mat: "Selon le WOD", wods: ["p1"], texte: "Un WOD de référence refait dans la séquence : on affiche les progrès de chacun, pas un classement.",
   regles: ["Même WOD, mêmes niveaux qu'au premier essai.", "On compare son temps du jour à son premier temps.", "Record de classe = le plus grand nombre d'élèves qui progressent."], src: ["Ressource, notion de « benchmark »"] }
];
const CALME = [
 { id: "respiration", nom: "Respiration lente", duree: 2, texte: "Assis ou allongé, par le nez : inspiration et expiration comptées sur 4.",
   chrono: { type: "seq", calme: 1, muet: 2, nom: "Respiration lente", tours: 15, recupTour: 0, ex: [], etapes: [E("Inspire par le nez", 4), E("Expire lentement", 4)] } },
 { id: "contraction", nom: "Contraction-relâchement", duree: 2, texte: "Allongé : inspirer en contractant tous les muscles, relâcher d'un coup en soufflant. 3 fois.",
   chrono: { type: "seq", calme: 1, muet: 1, nom: "Contraction-relâchement", tours: 3, recupTour: 0, ex: [], etapes: [E("Respire calmement", 15), E("Inspire et contracte tout le corps", 6), E("Relâche d'un coup, souffle par la bouche", 15)] } },
 { id: "poupee", nom: "Poupée de chiffon", duree: 5, texte: "À 2 : l'un est allongé et complètement relâché, l'autre mobilise doucement ses articulations une à une (chevilles, genoux, hanches, épaules, poignets, nuque), puis on change.",
   chrono: { type: "seq", calme: 1, nom: "Poupée de chiffon", tours: 1, recupTour: 0, ex: [], etapes: [Object.assign(E("A est relâché, B mobilise ses articulations", 140, 15), { reposNom: "On change de rôle" }), E("B est relâché, A mobilise ses articulations", 140)] } },
 { id: "balayage", nom: "Balayage corporel", duree: 3, texte: "Allongé, yeux fermés : l'attention passe lentement des pieds à la tête, chaque zone se relâche.",
   chrono: { type: "seq", calme: 1, muet: 1, nom: "Balayage corporel", tours: 1, recupTour: 0, ex: [], etapes: ["Installe-toi, respire calmement", "Pieds et chevilles : ils deviennent lourds", "Mollets et genoux se relâchent", "Cuisses et bassin s'enfoncent dans le sol", "Ventre : il monte et descend tout seul", "Dos et épaules se posent", "Bras et mains : lourds, détendus", "Nuque, mâchoire et front se relâchent", "Tout le corps est détendu : reste immobile"].map(x => E(x, 20)) } },
 { id: "mobelas", nom: "Mobilité à l'élastique", duree: 4, texte: "Mouvements amples et lents avec l'élastique : épaules puis hanches.",
   chrono: { type: "seq", calme: 1, nom: "Mobilité à l'élastique", tours: 1, recupTour: 0, ex: [], etapes: ["Passages au-dessus de la tête, bras tendus", "Écartés lents devant la poitrine", "Écartés lents derrière la nuque", "Pas latéraux lents, élastique au-dessus des genoux", "Ouverture de hanche : genou vers l'extérieur, à droite", "Ouverture de hanche : genou vers l'extérieur, à gauche"].map(x => E(x, 35, 5)) } },
 { id: "balle", nom: "Automassage à la balle", duree: 4, texte: "Pression modérée et mouvements lents ; jamais sur une articulation ni sur une zone douloureuse. Effets modestes : c'est facultatif.",
   src: ["Wiewelhove et coll., 2019", "https://www.frontiersin.org/articles/10.3389/fphys.2019.00376/full"],
   chrono: { type: "seq", calme: 1, nom: "Automassage à la balle", tours: 1, recupTour: 0, ex: [], etapes: ["Mollet droit, balle au sol", "Mollet gauche, balle au sol", "Cuisse droite, dessus puis côté", "Cuisse gauche, dessus puis côté", "Fessiers, assis sur la balle", "Haut du dos, balle contre un mur"].map(x => E(x, 35, 5)) } }
];

/* ======================= CONNAISSANCES ======================= */
const LEXIQUE = [["WOD", "L'entraînement du jour"], ["Warm-up", "L'échauffement"], ["Skill", "L'habileté : le temps de travail technique"], ["Metcon", "La partie intense de la leçon"],
 ["AMRAP", "Le plus de tours possible dans le temps donné"], ["EMOM", "Chaque minute, au début de la minute"], ["For Time", "Le plus vite possible"], ["Tabata", "8 fois 20 s d'effort et 10 s de repos"],
 ["Death by", "Une répétition de plus chaque minute"], ["Time cap", "Le temps limite"], ["Round, set, rep", "Tour, série, répétition"], ["No rep", "Répétition non valable"],
 ["Scaler", "Adapter : choisir son niveau"], ["Benchmark", "Un WOD de référence, refait pour mesurer ses progrès"], ["PR", "Record personnel"], ["BW", "Poids du corps"], ["Team", "En équipe"], ["Box", "La salle"],
 /* 08/12/2026 (demande de l'enseignant : « rajoute le buy-in et le cash-out ») : toujours ajouter à la fin, le rang sert d'identifiant (lex:<i>) */
 ["Buy-in", "Un travail imposé AVANT le WOD, chrono lancé : je le termine, puis je commence le WOD"], ["Cash-out", "Un travail imposé À LA FIN du WOD, avant d'arrêter le chrono"],
 /* 08/12/2026 : formats de WOD Team (Quidu et Tourneur, 2025) */
 ["Relais (You go, I go)", "En équipe : un seul travaille pendant que l'autre récupère, puis on change"], ["Synchro", "En équipe : chaque répétition se fait ensemble, en même temps"], ["Répartition libre", "En équipe : un total à finir, que l'on se partage comme on veut"], ["Hybride", "En équipe : un WOD qui mélange plusieurs de ces formats"],
 ["Chipper", "Une longue liste d'exercices, faite une seule fois, dans l'ordre"], ["E2MOM", "Toutes les 2 minutes, au début des 2 minutes"], ["21-15-9", "Une échelle : 21 répétitions de chaque exercice, puis 15, puis 9"]];
const REGLES = ["La technique passe avant la vitesse : si mon geste se dégrade, je ralentis ou je baisse d'un niveau.", "Je choisis mon niveau ; adapter n'est pas tricher.", "Pas de mouvement difficile quand je suis très fatigué.",
 "Dos droit, genoux dans l'axe des pieds, talons au sol.", "Je descends aussi bas que je contrôle, pas plus.", "Je souffle pendant l'effort et je ne travaille jamais à charge maximale."];
const IDEES = [
 ["Le squat profond abîme les genoux", "Faux. Une revue de plus de 160 articles ne trouve pas de risque accru pour le genou ni pour le dos, si la technique est apprise sous supervision et la charge progressive.", "Hartmann et coll., 2013", "https://www.doi.org/10.1007/s40279-013-0073-6"],
 ["S'étirer évite les courbatures", "Faux. L'effet mesuré est d'environ 1 point sur 100 : on s'étire pour se détendre et entretenir sa souplesse.", "Revue Cochrane, 2011", "https://www.cochrane.org/CD004577/MUSCSK_stretching-to-prevent-or-reduce-muscle-soreness-after-exercise"],
 ["Les courbatures sont des nœuds dans le muscle", "Faux. C'est une douleur retardée après un effort inhabituel, maximale entre 24 et 72 h, qui disparaît en une semaine.", "Journal of Physiological Sciences, 2015", "https://pmc.ncbi.nlm.nih.gov/articles/PMC10716961"],
 ["Un Tabata, c'est n'importe quel 20 s / 10 s", "À nuancer. Le protocole d'origine se fait sur vélo, à une intensité qui épuise en 7 ou 8 répétitions. En EPS, on en reprend le format.", "Tabata, 2019", "https://pmc.ncbi.nlm.nih.gov/articles/pmid/31004287"],
 ["Le renforcement est dangereux à l'adolescence", "Faux s'il est encadré : charges légères d'abord, technique avant la charge, progression.", "NSCA, 2009", "https://dxpprod.nsca.com/globalassets/about/position-statements/position_stand_youth_resistance_training---2009.pdf"],
 ["Le travail intermittent intense n'est pas fait pour les lycéens", "Faux. Chez les 13-18 ans, l'effet est important sur l'endurance cardio-respiratoire.", "Costigan et coll., 2015", "https://ro.ecu.edu.au/ecuworkspost2013/6840/"]];
const SQUAT = ["Quatre profondeurs : partiel (genou à moins de 90°), demi-squat, profond (cuisses à l'horizontale), complet.", "La profondeur n'est pas dangereuse en soi sur une articulation saine : la limite est le moment où l'élève perd le contrôle du bassin ou des genoux.",
 "Repères à observer : talons au sol, genoux dans l'axe des pieds, dos neutre.", "Pour durcir sans charge : ralentir la descente (3 s) ou marquer 1 s en bas."];
const AFLMAP = [["Réaliser avec des gestes efficaces et une charge adaptée", "Part de ✓ REP validées par le juge, niveau choisi pour chaque exercice", "AFL1 · Produire"],
 ["Choisir des paramètres cohérents avec son mobile", "Mobile, forme, WOD conçu, durées et récupérations", "AFL1 · Produire"],
 ["Identifier ses ressentis et réguler", "Ressenti (échelle de Borg), FC, écart entre le score visé et le score réalisé, analyse « si… alors »", "AFL1 · Analyser"],
 ["S'entraîner dans la durée", "Carnet d'entraînement de la séquence, progrès entre les deux WOD tests", "AFL2"],
 ["Coopérer pour faire progresser", "Justesse du comptage (duel de juges), repères PASER du coach", "AFL3"]];
const PHRASES = ["Tu as fini ce que tu avais commencé.", "Un niveau bien fait vaut mieux qu'un niveau trop haut.", "Le progrès se voit dans ton carnet, pas dans celui du voisin.", "Chaque répétition valable compte.",
 "Aujourd'hui tu as fait mieux que si tu n'avais rien fait.", "La régularité bat l'exploit.", "Tu connais maintenant un peu mieux tes limites.", "Bien joué : note ce que tu changeras la prochaine fois."];
const QUALITES = ["force", "puissance", "vitesse", "endurance", "résistance", "agilité", "coordination", "équilibre", "précision", "souplesse"];
const Q = "squat:force,résistance;fente:force,équilibre;pompe:force,résistance;situp:résistance;planche:résistance,équilibre;hollow:force,équilibre;superman:résistance;pont:force;chaise:résistance;ours:coordination,agilité;shouldertap:équilibre,coordination;chenille:souplesse,coordination;russiantwist:résistance,coordination;jumpingjack:endurance,coordination;grimpeur:endurance,vitesse;burpee:endurance,puissance;montees:vitesse,endurance;navette:vitesse,agilité;patineur:agilité,équilibre;saut:puissance;wallball:puissance,précision;slam:puissance;mbclean:puissance,coordination;chestpass:puissance,précision;corde:coordination,endurance;cordecourse:coordination,endurance;doubleunder:coordination,vitesse;kbdeadlift:force;goblet:force;swing:puissance,endurance;kbclean:puissance,coordination;farmer:force,résistance;gainagelat:équilibre,résistance;birddog:équilibre,coordination;donkey:force;bicyclette:résistance,coordination;relevejambes:force;mollets:force;hrpu:force,résistance;pompedeclinee:force;fentemarchee:force,équilibre;talonsfesses:vitesse,endurance;sautgroupe:puissance;fentebulgare:force,équilibre;echelle:agilité,vitesse,coordination;boxjump:puissance,agilité;dips:force;tirageelas:force;ecarteelas:souplesse,résistance;thruster:puissance,endurance;pushpress:puissance;twistmb:résistance,coordination";
const QUAL = {}; Q.split(";").forEach(x => { const [k, v] = x.split(":"); QUAL[k] = v.split(","); });
const SPORTS = { "Volley-ball": ["puissance", "coordination"], "Badminton": ["agilité", "vitesse"], "Basket-ball": ["puissance", "agilité"], "Relais-vitesse": ["vitesse", "puissance"], "Escalade": ["force", "équilibre"], "Course d'orientation": ["endurance", "agilité"], "Danse": ["coordination", "équilibre"], "Acrosport": ["force", "équilibre"], "Step": ["endurance", "coordination"] };
const EXIGEANT = ["sautgroupe", "fentebulgare", "pompedeclinee", "doubleunder", "kbclean", "thruster", "boxjump", "hollow", "burpee", "hrpu"];
const DUREES = [15, 15, 35, 15, 10], TEMPS = ["Échauffement", "Skill du jour", "Mobile et WOD", "Défi ou jeu", "Retour au calme et carnet"];
const OPTS = [["charge", "Famille « H · charge »", "Filtre et pastille pour les exercices au kettlebell et au medicine ball"], ["diff", "Pastille de difficulté", "Point orange sur les exercices exigeants"],
 ["phrases", "Phrases de motivation", "Une phrase à la fin de chaque WOD"], ["plan", "Leçon en 5 temps", "Onglet « Leçon » de l'élève quand tu as rempli les temps de la leçon du jour"],
 ["reperes", "Repères chiffrés par niveau", "Sur la fiche de l'exercice ; quantité proposée quand l'élève ajoute l'exercice ou change de niveau"],
 ["remplacer", "⇄ Remplacer par…", "L'élève blessé ou en difficulté change un exercice de son WOD, même imposé : l'appli propose jusqu'à 4 exercices. La liste se corrige sur la fiche de l'exercice"]];
/* options à activer (2/12/2026, demande de l'enseignant : « en option ») : désactivées par défaut, liste cfg.on du magasin ct.v1 */
const OPTS_ON = [["qual", "Qualités physiques et « pour mon sport » (sans source)", "Étiquettes choisies à la main, sans base de données qui relie un exercice à une qualité physique ou à un sport : filtre de la bibliothèque, étiquettes des fiches, WOD pour mon sport. Coupé par défaut depuis le 08/12/2026"],
 ["wodtemps", "⏱ WOD selon le temps disponible", "Dans 📚 WOD types : tu donnes la durée et le mobile, l'appli propose un WOD qui tient dans ce temps"],
 ["genwod", "Générer un WOD (élèves)", "Dans « Mon WOD » : l'élève peut faire proposer des exercices pour son thème et sa forme de travail (toi, tu l'as toujours)"],
 ["exchrono", "⏱ Chrono depuis la fiche d'un exercice", "Sur la fiche d'un exercice : Tabata, 30/30, 40/20… sur cet exercice seul"],
 ["paserobs", "🔍 Fiche d'observation PASER (multicompteur)", "Une fiche de l'appli dans 📊 J'observe avec les compteurs : répétition juste, erreurs P, A, S, E, R ; le nombre de fiches remplies par le coach apparaît dans l'évaluation (AFL3)"]];
const optOn = k => { const o = cfg().on; return Array.isArray(o) && o.includes(k); };
/* 🔍 fiche PASER du multicompteur commun, rattachée à l'appli : élément « of|crosstraining|paser » de eps.console.v1 (comme une fiche de l'enseignant), masquée (off) quand l'option est coupée */
const KMOD = "eps.console.v1", PASER_OBS = { t: "🔍 PASER : ce que je vois", cons: "Observe ton partenaire à chaque répétition : « Répétition juste » si tout est bon, sinon touche la lettre de l'erreur vue.", disp: "grille",
  obs: [{ n: "Répétition juste", c: "#2E7D32" }, { n: "P · Placement", c: "#1565C0" }, { n: "A · Amplitude", c: "#6A1B9A" }, { n: "S · Sécurité", c: "#C62828" }, { n: "E · Expiration", c: "#00838F" }, { n: "R · Rythme", c: "#B8860B" }] };
function paserObs(on) { try { const id = "of|crosstraining|paser", V = JSON.parse(localStorage.getItem(KMOD) || "null") || { items: {}, pend: {}, since: 0 }; V.items = V.items || {}; V.pend = V.pend || {};
  const o = V.items[id], it = on ? Object.assign({ cr: Date.now() }, o && o.obs && !o.del ? o : PASER_OBS, { id, k: "of", app: "crosstraining" }) : Object.assign({}, o || PASER_OBS, { id, k: "of", app: "crosstraining", off: 1 });
  delete it.del; if (on) delete it.off; it.u = Math.max(Date.now(), ((o && o.u) || 0) + 1); V.items[id] = it; V.pend[id] = it.u; localStorage.setItem(KMOD, JSON.stringify(V)); if (window.EPSD && EPSD.syncOne) EPSD.syncOne(KMOD); } catch (e) {} }
/* fiches PASER remplies par l'élève en coach (multicompteur commun, eps.obsnum.crosstraining.v1) */
function paserFaites(E, cls) { if (!optOn("paserobs")) return 0; try { const V = JSON.parse(localStorage.getItem("eps.obsnum.crosstraining.v1") || "null"), k = nz(typeof E === "string" ? E : (E && (E.nom || E.n)) || "").split(" ").filter(Boolean);
  if (!V || !V.items || !k.length) return 0; return Object.values(V.items).filter(r => r && r.k === "on" && !r.del && /PASER/i.test(r.f || "") && (!cls || nz(r.cls) === nz(cls)) && String(r.by || "").split(",").some(b => { const w = nz(b); return k.every(x => w.includes(x)); })).length; } catch (e) { return 0; } }
/* repères chiffrés par niveau : « exercice : niveau 1 ; niveau 2 ; niveau 3 » (un seul texte = une remarque) ; texte réglable dans Réglages → Contenus (cfg.reperes) */
const REP0 = "Plank : 20 s ; 30 s ; 45 s\nBroad jump : 1 m ; 1,50 m ; 2 m\nWall ball shot : en évaluation, cible à 2,40 m ou 2,70 m";
const reperesTxt = () => { const t = cfg().reperes; return typeof t === "string" ? t : REP0; };
function repereDe(e) { if (!e || isOff("opt:reperes")) return null; const a = nz(e.en), b = nz(e.fr);
  for (const li of reperesTxt().split("\n")) { const i = li.indexOf(":"); if (i < 1) continue; const n = nz(li.slice(0, i)); if (n && (n === a || n === b)) { const v = li.slice(i + 1).split(";").map(x => x.trim()).filter(Boolean); return v.length ? v : null; } } return null; }
function repQte(e, niv) { const v = repereDe(e); if (!v || v.length < 2 || !v[niv - 1] || e.mesure === "distance") return null; const m = /^(\d+(?:[.,]\d+)?)\s*(s|rép|rep|x)?$/i.exec(v[niv - 1]); if (!m) return null;
  const u = (m[2] || "").toLowerCase(); if ((e.mesure === "temps") !== (u === "s")) return null; const q = Math.round(+m[1].replace(",", ".")); return q > 0 ? q : null; }
function repereHtml(e, niv) { const v = repereDe(e); if (!v) return ""; return `<div class="petit" style="padding:6px 14px 0">📏 ${v.length < 2 ? h(v[0].charAt(0).toUpperCase() + v[0].slice(1)) : `Repère du niveau ${niv} : <b>${h(v[niv - 1] || v[v.length - 1])}</b> <span class="doux">(${v.map((x, i) => "N" + (i + 1) + " " + x).join(" · ")})</span>`}</div>`; }
/* WOD « pour mon sport » : 5 exercices dont les qualités physiques (QUAL) sont celles du sport (SPORTS), d'abord ceux qui vont avec le thème ; au plus 2 par famille ; l'élève règle ensuite niveaux et quantités */
function sportHtml() { if (!optOn("qual")) return ""; return `<div class="ligne" style="margin-bottom:10px"><select data-cpsport aria-label="Proposer un WOD pour mon sport" style="flex:1"><option value="">🎯 Proposer des exercices pour mon sport…</option>${Object.keys(SPORTS).map(x => `<option>${h(x)}</option>`).join("")}</select></div>`; }
function sportWod(l, sport) { const Qs = SPORTS[sport]; if (!Qs) return 0; const mat = S.filtre && S.filtre.materiel;
  const C = S.fiches.exercices.filter(e => (QUAL[e.id] || []).some(q => Qs.includes(q)) && ((e.materiel || "PC") === "PC" || (e.materiel === mat))).map(e => ({ e, s: (QUAL[e.id] || []).filter(q => Qs.includes(q)).length * 2 + ((e.themes || []).includes(l.theme) ? 1 : 0) + Math.random() * .9 })).sort((a, b) => b.s - a.s);
  const fam = {}, P = []; for (const c of C) { const f = c.e.famille || "?"; if ((fam[f] || 0) >= 2) continue; fam[f] = (fam[f] || 0) + 1; P.push(c.e); if (P.length >= 5) break; }
  for (const c of C) { if (P.length >= 5) break; if (!P.includes(c.e)) P.push(c.e); } /* pas assez de familles différentes : on complète */
  if (P.length < 3) return 0;
  l.items = P.map(e => { const niv = EXIGEANT.includes(e.id) || e.niveaux.length < 2 ? 1 : 2; return { exId: e.id, niv, qte: repQte(e, niv) != null ? repQte(e, niv) : l.theme === "R" && e.mesure === "reps" ? Math.max(12, e.qte) : e.qte }; });
  if (!l.titre) l.titre = "WOD " + sport; return P.length; }

/* ======================= Trame de séquence (fiches de leçon communes, en brouillon, sans situations) ======================= */
const SI = (t, cons, crQ, crQl, crR, simp, comp, ap) => ({ t, cons, crQ, crQl, crR, simp, comp, ap });
const L = (num, titre, objM, objMe, objS, but, ech, rem, bilan, sits) => ({ num, titre, objM, objMe, objS, but, sits: sits || [], disp: "Par 2 ou 3 : un athlète, un juge (et un chronométreur). Chaque groupe a un téléphone ou une tablette avec l'appli.", mat: "Tapis, plots ; selon la leçon : bancs, élastiques, medicine balls, kettlebells, cordes.", ech, rem, bilan });
(window.EPS_TRAMES = window.EPS_TRAMES || []).push({ id: "ct-type-8s", nom: "Cross-training · 8 leçons de 1 h 30, avec leurs situations", voie: "gt", seq: "Cross-training terminale",
  sources: "ressource « Le crosstraining au lycée » (FPC académie de Lyon, 2019), adaptée ; référentiel national du CCF, champ d'apprentissage 5 (AFL1 Produire / Analyser, AFL2, AFL3) ; bases de l'appli Cross-training (échauffements, WOD, défis, retour au calme).",
  lecons: [
   L("1", "Découvrir les mouvements de base et le rôle de juge", "Réaliser 6 mouvements de base (squat, fente, pompe, gainage, burpee, jumping jack) à son niveau, avec amplitude.", "Lire une fiche d'exercice : niveaux, critères ✓ REP / ✗ NO REP.", "Tenir le rôle de juge : compter et annoncer les répétitions non valables.", "Vivre un premier WOD court (EMOM force, 8 min) en changeant de rôle.", "Mobilisation articulaire guidée (5 min), puis jeu de l'oie par équipes de 3.", "Défi chrono en trio sur un mini-WOD.", "Ce que j'ai appris sur mon niveau dans chaque mouvement.", [
     SI("Atelier des 6 mouvements", "Par 3, six ateliers de 3 min. À chaque atelier : ouvre la fiche de l'exercice, essaie les niveaux et garde celui où tu réussis 8 répétitions valables. Le juge compte à voix haute, le troisième lit les critères ✓ REP et ✗ NO REP.", "8 répétitions valables d'affilée au niveau choisi, sur les 6 mouvements.", "Même amplitude à la dernière répétition qu'à la première.", "Lire le critère ✓ REP avant de commencer ; ralentir ; descendre d'un niveau dès qu'une répétition est refusée.", "Niveau 1 partout, 5 répétitions.", "Niveau supérieur sur deux mouvements au choix.", "Réaliser les mouvements de base avec amplitude"),
     SI("Premier WOD : EMOM de 8 min", "EMOM de 8 min : squat à la minute impaire, pompe à la minute paire, 8 à 10 répétitions, repos jusqu'à la minute suivante. Un athlète, un juge qui compte dans l'appli ; puis on change de rôle.", "Finir chaque minute avec au moins 15 s de repos ; moins de 3 NO REP sur le WOD.", "Le juge annonce chaque répétition refusée et dit pourquoi.", "Choisir un nombre de répétitions que je tiens 8 fois ; souffler pendant l'effort ; regarder le chrono.", "6 répétitions, niveau 1.", "12 répétitions ou niveau supérieur.", "Tenir le rôle de juge")]),
   L("2", "Se situer : WOD test n° 1", "Réaliser le WOD test « 21-15-9 lycée » avec des répétitions valables du début à la fin.", "Noter son temps et son ressenti dans le carnet.", "Juger sans complaisance le WOD de son partenaire.", "Avoir un premier repère chiffré à comparer en leçon 7.", "Trois tours guidés (6 min), puis Roxanne en musique.", "Duel de juges.", "Mon temps, mon ressenti, ce qui m'a limité : le souffle, les muscles ou la technique.", [
     SI("Préparer le test", "Par 2 : répète 5 fois chaque mouvement du WOD test « 21-15-9 lycée » (burpee, fente, squat) au niveau que tu vas garder. Ton juge valide ou refuse chaque répétition.", "5 répétitions sur 5 validées par le juge, pour chaque mouvement.", "Même amplitude à la 5e répétition qu'à la 1re.", "Choisir le niveau que je tiendrai sur 45 répétitions, pas celui que je réussis une fois ; le régler dans l'appli.", "Niveau 1 sur les trois mouvements.", "", "Choisir son niveau"),
     SI("WOD test n° 1", "Réalise « 21-15-9 lycée » le plus vite possible : 21 répétitions de chaque mouvement, puis 15, puis 9. Ton juge compte dans l'appli (✓ REP, ✗ NO REP), puis on échange. Note ton temps, ton ressenti et ce qui t'a limité dans le carnet.", "Finir le test avec au moins 9 répétitions sur 10 validées.", "Gestes identiques du premier au dernier tour.", "Partir à une allure que je peux tenir ; couper les 21 en séries courtes ; souffler pendant l'effort.", "Échelle 15-12-9 ou niveau 1.", "Aucune pause de plus de 5 s.", "Se situer avec un test")]),
   L("3", "Mobile Renforcement : sentir le muscle", "Enchaîner 12 à 15 répétitions avec amplitude, à un rythme contrôlé.", "Relier un exercice aux muscles qu'il sollicite.", "Coacher avec les repères PASER.", "Réaliser le circuit « Circuit complet » en ressentant le travail musculaire visé.", "Échauffement à l'élastique (5 min), puis morpion-relais.", "WOD à 2 « Duo complice ».", "Quels muscles ai-je sentis ? Combien de répétitions en réserve ?", [
     SI("Sentir le muscle : trois exercices à rythme lent", "Par 2, trois exercices de renforcement choisis dans la bibliothèque : un pour les jambes, un pour le haut du corps, un gainage. 2 séries de 12 à 15 répétitions, descente en 3 s. Après chaque série, montre sur la fiche le muscle que tu as senti.", "12 à 15 répétitions valables par série, avec 2 répétitions en réserve.", "Le muscle senti est celui que la fiche indique.", "Descendre lentement, sans élan ; garder l'amplitude ; baisser d'un niveau si le rythme se casse.", "10 répétitions, niveau 1.", "Niveau supérieur, ou 2 s d'arrêt en bas.", "Relier un exercice aux muscles sollicités"),
     SI("« Circuit complet » en athlète / coach", "Lance le WOD « Circuit complet » en mode athlète / coach. Le coach compte et touche le repère PASER (placement, amplitude, sécurité, expiration, rythme) à chaque erreur qu'il voit ; à la fin, il donne un seul conseil. Puis on change de rôle.", "Finir le circuit avec au moins 9 répétitions sur 10 validées.", "Le conseil du coach porte sur le repère le plus touché.", "Athlète : garder un rythme contrôlé. Coach : se placer de profil à 2 m, regarder un seul repère à la fois.", "Un tour de moins.", "Niveau supérieur sur un exercice.", "Coacher avec les repères PASER")]),
   L("4", "Mobile Cardio : situer son effort avec la fréquence cardiaque", "Tenir des intervalles 30/30 puis 40/20 dans la zone visée.", "Prendre son pouls et situer sa zone d'effort.", "Chronométrer et relever la fréquence cardiaque de son partenaire.", "Rester dans la zone visée sur chaque bloc d'intervalles.", "Tabata d'échauffement (4 min), puis hippo glouton.", "Death by du jour.", "Mes fréquences cardiaques relevées et la zone où j'étais.", [
     SI("Trouver ma zone", "Calcule ta zone Cardio dans l'appli (❤️). Fais 4 min de 30/30 sur deux exercices dynamiques, puis prends ton pouls avec l'appli et compare avec ta zone.", "Fréquence cardiaque relevée dans la zone Cardio à la fin du bloc.", "Le pouls est pris dans les 10 s qui suivent l'arrêt.", "Repérer l'artère au cou ou au poignet avant de commencer ; accélérer ou ralentir au bloc suivant selon la mesure.", "Exercices sans saut.", "Intervalles 40/20.", "Situer son effort avec la fréquence cardiaque"),
     SI("Intervalles 40/20 dans la zone", "2 blocs de 6 min en 40/20, 3 min de récupération entre les deux. Ton partenaire chronomètre et relève ta fréquence cardiaque à la fin de chaque bloc ; note-la dans le carnet.", "Les deux relevés sont dans la zone visée.", "Même nombre de répétitions, à 2 près, au premier et au dernier intervalle.", "Régler l'allure dès le premier intervalle ; choisir des exercices que j'enchaîne sans m'arrêter ; respirer régulièrement.", "30/30, exercices sans impact.", "Un troisième bloc.", "Rester dans une zone d'effort")]),
   L("5", "Mobile Mental : tenir une allure fixée", "Tenir une allure régulière sur un AMRAP en échelle montante.", "Annoncer un score visé et comparer avec le score réalisé.", "Encourager et donner des repères de temps à son partenaire.", "Atteindre le palier annoncé avant de commencer.", "Mobilisation articulaire (5 min), puis Sally up en musique.", "Relais d'équipe.", "Écart entre le score visé et le score réalisé ; le mobile que je choisis pour la suite.", [
     SI("Annoncer son score", "AMRAP d'essai de 4 min sur 3 exercices : compte tes tours. Puis annonce à ton partenaire le score que tu vises sur 10 min et écris-le.", "Un score visé écrit avant de commencer, calculé à partir de l'essai.", "Allure de l'essai régulière : aucun arrêt de plus de 5 s.", "Compter mes tours par minute ; multiplier pour 10 min, puis retirer un peu pour la fatigue.", "Essai de 3 min sur 2 exercices.", "Annoncer aussi son score à mi-parcours.", "Se fixer un objectif chiffré"),
     SI("AMRAP en échelle montante", "Lance un WOD « Échelle montante » de 10 min : 2 répétitions de chaque exercice, puis 3, puis 4… Ton partenaire t'annonce le temps toutes les 2 min et t'encourage. Compare le palier atteint au palier annoncé.", "Atteindre le palier annoncé, à un palier près.", "Allure régulière, sans arrêt complet.", "Partir moins vite que j'en ai envie ; souffler à chaque répétition ; garder des pauses courtes et toujours les mêmes.", "8 min, niveau 1.", "12 min.", "Tenir une allure fixée")]),
   L("6", "Concevoir son WOD", "Réaliser le WOD que l'on a conçu, en gardant des répétitions valables.", "Choisir une forme, des exercices, des niveaux et des quantités cohérents avec son mobile.", "Conseiller son partenaire sur ses choix.", "Créer un WOD de 10 à 15 min dans la forme imposée par son mobile, le réaliser, l'ajuster.", "La ronde : chacun propose un exercice d'échauffement.", "Dé du WOD.", "Ce que je change dans mon WOD pour la prochaine fois, et pourquoi.", [
     SI("Construire mon WOD", "Dans « Mon WOD » : choisis ton mobile, une forme de travail conseillée (★), 4 à 6 exercices, tes niveaux et tes quantités, pour 10 à 15 min. Ton partenaire relit : le WOD correspond-il au mobile ?", "Un WOD de 10 à 15 min enregistré, avec 4 à 6 exercices.", "Forme, exercices et quantités vont avec le mobile choisi.", "Partir du mobile ; alterner les groupes musculaires ; choisir des niveaux que je tiens jusqu'au bout.", "Partir d'un WOD type et changer deux exercices.", "Prévoir une variante plus facile et une plus difficile.", "Concevoir son WOD"),
     SI("Réaliser et ajuster", "Réalise ton WOD avec un juge. À la fin : ressenti, fréquence cardiaque, puis une phrase « si… alors… » dans le carnet. Change une chose dans ton WOD pour la prochaine leçon.", "WOD terminé avec au moins 9 répétitions sur 10 validées ; une modification notée.", "La modification répond à ce que j'ai ressenti ou mesuré.", "Comparer mon ressenti à l'effet attendu du mobile ; changer un seul réglage à la fois : quantité, niveau ou récupération.", "Durée ramenée à 8 min.", "Expliquer sa modification à son partenaire.", "Réguler son WOD")]),
   L("7", "Mesurer ses progrès et répéter l'épreuve", "Refaire le WOD test dans les mêmes conditions, puis réaliser son WOD personnel.", "Comparer ses deux tests ; utiliser son carnet pour régler son WOD.", "Tenir le rôle de coach comme le jour de l'évaluation.", "Battre son temps de la leçon 2 avec des répétitions valables, puis répéter son épreuve.", "Échauffement conçu par l'élève (10 min).", "Record de classe : combien d'élèves progressent ?", "Mon progrès entre les deux tests ; mes derniers réglages avant l'évaluation.", [
     SI("WOD test n° 2", "Refais « 21-15-9 lycée » dans les mêmes conditions qu'à la leçon 2 : mêmes niveaux, même juge si possible. L'appli affiche ton progrès.", "Battre son temps de la leçon 2, avec au moins 9 répétitions sur 10 validées.", "Mêmes niveaux qu'au premier test.", "Relire dans mon carnet ce qui m'avait limité ; couper les séries dès le début ; garder l'amplitude quand la fatigue arrive.", "Mêmes aménagements qu'au premier test.", "", "Mesurer ses progrès"),
     SI("Répétition de l'épreuve", "Réalise ton WOD personnel comme le jour de l'évaluation : présentation à ton coach, réalisation, analyse dans le carnet. Puis tu coaches ton partenaire.", "Séance réalisée en entier ; carnet rempli : ressenti, fréquence cardiaque, analyse.", "Le coach compte juste et donne un conseil lié à un repère PASER.", "Annoncer mon mobile et mon objectif avant de commencer ; régler mon allure avec mes notes des leçons précédentes.", "", "", "Se préparer à l'épreuve")]),
   L("8", "Évaluation", "Réaliser son WOD personnel avec des gestes efficaces et une charge adaptée.", "Analyser sa séance : ressentis, fréquence cardiaque, régulations.", "Juger et conseiller son partenaire.", "Présenter et réaliser sa séance, puis coacher celle de son partenaire.", "Échauffement conçu par l'élève (10 min).", "", "Bilan de la séquence dans le carnet ; auto-positionnement.", [
     SI("Épreuve : mon WOD", "Présente ta séance (mobile, forme, exercices, objectif), réalise-la avec ton coach qui compte, puis remplis ton carnet : ressenti, fréquence cardiaque, analyse « si… alors… ».", "Séance réalisée en entier avec des répétitions valables ; carnet complet.", "Réglages cohérents avec le mobile ; engagement tenu jusqu'à la fin.", "S'échauffer comme prévu ; suivre son plan ; ajuster si l'effet ressenti n'est pas celui visé.", "", "", "Produire et analyser sa séance"),
     SI("Épreuve : coach", "Tu coaches la séance de ton partenaire : tu comptes, tu repères les erreurs (PASER), tu estimes son ressenti, tu donnes un conseil à la fin.", "Comptage complet ; ressenti estimé à 2 points près de celui de l'athlète.", "Conseil précis, lié à ce que tu as observé.", "Se placer de profil ; annoncer chaque répétition refusée ; observer la respiration et le visage pour estimer l'effort.", "", "", "Juger et conseiller")])
  ] });

/* ======================= CONTENUS DE L'ENSEIGNANT (Réglages → Contenus) =======================
   Éléments « x|<base>|<id> » du magasin ct.v1 : {id (le même), b: ech | def | cal | wod | reg | lex | phr, o: le contenu}.
   ech / def / cal : o = la carte entière ; même id qu'une carte d'origine = sa version modifiée (« ↺ Version d'origine » l'efface).
   wod : o = un WOD au format de WODS ; reg, phr : {t} ; lex : {a, b}. perso() refait les listes (mêmes tableaux, modifiés sur place) à chaque rendre(). */
const BASE0 = { ech: ECHAUF.slice(), def: DEFIS.slice(), cal: CALME.slice() }, TXT0 = { reg: REGLES.length, lex: LEXIQUE.length, phr: PHRASES.length };
const LISTE = { ech: ECHAUF, def: DEFIS, cal: CALME }, TXT = { reg: REGLES, lex: LEXIQUE, phr: PHRASES };
let ALLW = WODS, PSIG = "";
const xItems = b => { try { return stItems("x|" + b + "|").map(x => x[1]).filter(o => o && o.o).sort((a, c) => String(a.id).localeCompare(String(c.id))); } catch (e) { return []; } };
function perso(PW) { let X; try { X = stItems("x|"); } catch (e) { return; }
  const sig = X.length + ":" + X.reduce((m, x) => Math.max(m, x[1].u || 0), 0); if (PW) ALLW = PW; if (sig === PSIG && (!PW || PW._cp === sig)) return; PSIG = sig;
  ["ech", "def", "cal"].forEach(b => { const M = {}; xItems(b).forEach(o => { if (o.o.id) M[o.o.id] = o.o; }); const L = LISTE[b], D = BASE0[b];
    L.length = 0; D.forEach(d => L.push(M[d.id] ? Object.assign({}, M[d.id], { mod: 1 }) : d)); Object.values(M).filter(o => !D.some(d => d.id === o.id)).forEach(o => L.push(Object.assign({}, o, { perso: 1 }))); });
  ["reg", "lex", "phr"].forEach(b => { const L = TXT[b]; L.length = TXT0[b]; xItems(b).forEach(o => L.push(b === "lex" ? [String(o.o.a || ""), String(o.o.b || "")] : String(o.o.t || ""))); });
  /* WOD : même id qu'un WOD d'origine = sa version modifiée (mod, « ↺ Version d'origine » dans la bibliothèque, 1/12/2026) ; sinon WOD à soi (perso) */
  if (PW) { if (!PW._o) PW._o = PW.filter(w => !w.perso && !w.mod);
    const MW = {}; xItems("wod").forEach(o => { const w = o.o; if (w && w.id && Array.isArray(w.items) && FORMATS[w.format] && THEMES[w.theme]) MW[w.id] = w; });
    const O = PW._o.slice(); PW.length = 0;
    O.forEach(d => PW.push(MW[d.id] ? Object.assign({ mat: ["PC"], params: {}, note: "" }, MW[d.id], { mod: 1 }) : d));
    Object.values(MW).filter(w => !O.some(d => d.id === w.id)).forEach(w => PW.push(Object.assign({ mat: ["PC"], params: {}, note: "" }, w, { perso: 1 }))); PW._cp = sig; } }
const xKey = (b, id) => "x|" + b + "|" + id;
const xPut = (b, o) => stPut(xKey(b, o.id), { id: xKey(b, o.id), b, o });
function xDel(b, id, label) { const k = xKey(b, id); try { window.EPSD && EPSD.trash && EPSD.trash.keep({ type: "Contenu du cross-training", label: label || id, sub: NOMB[b] || b, items: [{ key: "ct.v1", id: k }] }); } catch (e) {} stPut(k, { id: k, del: 1 }); }
const NOMB = { chr: "minuteur", ech: "échauffement", def: "défi ou jeu", cal: "retour au calme", wod: "WOD", reg: "règle d'or", lex: "mot du lexique", phr: "phrase de motivation" };
const nbr = (v, def) => { const t = String(v == null ? "" : v).trim().replace(",", "."); if (t === "") return def; const n = +t; return isFinite(n) && n >= 0 ? n : NaN; };

/* ======================= OUTILS ======================= */
const cfg = () => { try { return stLd().items.cfg || {}; } catch (e) { return {}; } };
const offL = () => { const o = cfg().off; return Array.isArray(o) ? o : []; };
const isOff = k => offL().includes(k);
function setOff(k, v) { const c = Object.assign({}, cfg()), s = new Set(offL()); v ? s.add(k) : s.delete(k); c.off = [...s]; stPut("cfg", c); }
const opt = k => k === "qual" ? optOn(k) : !isOff("opt:" + k); /* « qual » : option à activer (08/12/2026) */
const durees = () => { const d = cfg().durees; return Array.isArray(d) && d.length === 5 && d.every(x => +x >= 0) ? d.map(Number) : DUREES; };
const actifs = (L, pre) => L.filter(x => !isOff(pre + ":" + x.id));
const src = s => !s ? "" : `<p class="petit doux" style="margin:6px 0 0">Source : ${s[1] ? `<a href="${h(s[1])}" target="_blank" rel="noopener">${h(s[0])}</a>` : h(s[0])}</p>`;
const regles = o => (o.regles ? `<ul class="petit" style="margin:6px 0 0;padding-left:18px">${o.regles.map(r => `<li>${h(r)}</li>`).join("")}</ul>` : "") + (o.variantes ? `<p class="petit" style="margin:6px 0 0"><b>Variantes :</b> ${h(o.variantes)}</p>` : "");
const dureeTxt = c => c ? mmss(gcTot(c)) : "";
const TYPES = { guide: "Guidé au chrono", spec: "Spécifique", musique: "En musique", jeu: "Jeu" };
const familleDe = e => opt("charge") && ["KB", "MB"].includes(e.materiel) ? "H" : e.famille;
const qualOk = (e, v) => { if (!v) return true; const q = QUAL[e.id] || []; return v[0] === "s" ? (SPORTS[v.slice(2)] || []).some(x => q.includes(x)) : q.includes(v.slice(2)); };
function styles() { if (document.getElementById("ctp-css")) return; const s = document.createElement("style"); s.id = "ctp-css";
  s.textContent = ".cp-nav{display:flex;gap:0;flex-wrap:wrap;margin:0 0 12px}.cp-nav .puce{border-radius:0;margin:0 -1.5px -1.5px 0;padding:10px 14px;flex:1 1 auto;text-align:center}.cp-nav .puce:first-child{border-radius:6px 0 0 6px}.cp-nav .puce:last-child{border-radius:0 6px 6px 0}.cp-row{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--ligne)}.cp-row:first-of-type{border-top:0}.cp-row>div{flex:1;min-width:0}.cp-row.off>div{opacity:.45;text-decoration:line-through}.cp-row button{flex:none}" +
    ".cp-det{background:var(--carte);border:1px solid var(--ligne);border-radius:6px;margin:0 0 10px;padding:0 12px}.cp-det>summary{cursor:pointer;padding:12px 0;font-weight:700;list-style:none;display:flex;gap:8px;align-items:center}.cp-det>summary::-webkit-details-marker{display:none}.cp-det>summary small{font-weight:400;color:var(--doux);margin-left:auto}" +
    ".cp-oie{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.cp-oie div{border:1px solid var(--ligne);border-radius:4px;padding:6px;font-size:12px;background:var(--carte);min-height:54px;position:relative}.cp-oie div b{display:block;color:var(--doux);font-size:11px}.cp-oie .ici{border-color:var(--ct);box-shadow:0 0 0 2px var(--ct) inset}.cp-pion{display:inline-block;width:16px;height:16px;border-radius:3px;color:#fff;font-size:10px;text-align:center;line-height:16px;margin-right:2px}" +
    ".cp-temps{display:flex;gap:10px;align-items:flex-start}.cp-temps>i{flex:none;width:34px;height:34px;border-radius:4px;background:var(--ct);color:#fff;display:grid;place-items:center;font-style:normal;font-weight:700}.cp-dot{position:absolute;right:0;bottom:0;width:0;height:0;border-style:solid;border-width:0 0 14px 14px;border-color:transparent transparent #E08A00 transparent}.cp-lex{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;font-size:14px}.cp-lex b{white-space:nowrap}" +
    ".cp-row .cp-bts{display:flex;gap:0;flex:none}.cp-row .cp-bts .btn{border-radius:0;margin-left:-1px}.cp-row .cp-bts .btn:first-child{border-radius:4px 0 0 4px;margin-left:0}.cp-row .cp-bts .btn:last-child{border-radius:0 4px 4px 0}.cp-row .cp-bts .btn:only-child{border-radius:4px}.cp-add{display:flex;gap:8px;flex-wrap:wrap;padding:10px 0 12px;border-top:1px solid var(--ligne)}.cp-add input[type=text]{flex:1;min-width:140px}.cp-tag{font-size:11px;font-weight:700;background:var(--ct);color:#fff;padding:1px 6px;border-radius:3px;margin-left:6px;vertical-align:middle}.cp-form label.champ{margin-top:10px}.cp-form textarea{width:100%}";
  document.head.appendChild(s); }

/* ======================= HUB « Avant · après » : échauffements, défis et jeux, retour au calme, savoir ======================= */
function hubNav() { const prof = S.prof, T = [["echauf", "Échauffements"]].concat(prof ? [["defis", "Défis et jeux"]] : []).concat([["calme", "Retour au calme"], ["savoir", "Savoir"]]);
  if (!T.some(x => x[0] === S.hub)) S.hub = "calme";
  return `<div class="cp-nav">${T.map(([k, t]) => `<button class="puce ${S.hub === k ? "on" : ""}" data-cp="hub:${k}">${t}</button>`).join("")}</div>`; }
function carteBase(o, pre) { const c = o.chrono, t = pre === "ech" ? TYPES[o.type] : "";
  return `<section class="bloc"><div class="bloc-t">${h(o.nom)}<small>${t ? h(t) + " · " : ""}${c ? dureeTxt(c) : String(o.duree).replace(".5", " min 30").replace(/^(\d+)$/, "$1 min")}</small></div>
    <p class="petit" style="margin:0">${h(o.texte)}</p>${regles(o)}${o.mat && o.mat !== "Aucun" ? `<p class="petit doux" style="margin:6px 0 0">Matériel : ${h(o.mat)}</p>` : ""}${S.prof ? src(o.src) : ""}
    <div class="ligne" style="margin-top:8px;flex-wrap:wrap">${c ? `<button class="btn ct" data-cp="gc:${pre}:${o.id}">▶ Lancer · ${dureeTxt(c)}</button>` : ""}${o.outil ? `<button class="btn ct" data-cp="outil:${o.outil}">${o.outil === "oie" ? "🎲 Ouvrir le plateau" : "🎲 Lancer le dé"}</button>` : ""}
    ${(o.wods || []).filter(id => !isOff("wod:" + id) && ALLW.some(w => w.id === id)).map(id => `<button class="btn clair petit" data-prendrew="${id}" style="padding:8px 10px">${h(ALLW.find(w => w.id === id).nom)}</button>`).join("")}</div></section>`; }
function vueHub() { styles(); if (S.cpOutil) return vueOutil(S.cpOutil); S.hub = S.hub || "calme"; const nav = hubNav(), v = $("#vue");
  if (S.hub === "calme") { vueEtir(); const R = actifs(CALME, "cal");
    v.insertAdjacentHTML("afterbegin", nav + `<h2>${gcAff() ? "" : "🌙 "}Retour au calme</h2><p class="petit doux">Pour se détendre et entretenir sa souplesse. Les étirements n'évitent pas les courbatures.</p>${R.map(o => carteBase(o, "cal")).join("")}`); return; }
  if (S.hub === "echauf") { const Ls = actifs(ECHAUF, "ech").filter(o => S.prof || o.eleve);
    v.innerHTML = nav + `<h2>${gcAff() ? "" : "🔥 "}Échauffements</h2><p class="petit doux">${S.prof ? "15 min : une forme guidée, puis un jeu. Les jeux ne s'affichent chez les élèves que dans la leçon du jour." : "Choisis une forme guidée : l'appli donne le rythme."}</p>` + (Ls.map(o => carteBase(o, "ech")).join("") || `<p class="doux">Aucun échauffement actif.</p>`) + (window.BIB ? BIB.hubMinuteurs() : ""); return; }
  if (S.hub === "defis") { v.innerHTML = nav + `<h2>🎯 Défis et jeux</h2><p class="petit doux">Le quatrième temps de la leçon : 15 min.</p>` + (actifs(DEFIS, "def").map(o => carteBase(o, "def")).join("") || `<p class="doux">Aucun défi actif.</p>`); return; }
  const lex = LEXIQUE.filter((x, i) => !isOff("lex:" + i)), reg = REGLES.filter((x, i) => !isOff("reg:" + i)), ide = IDEES.filter((x, i) => !isOff("ide:" + i));
  v.innerHTML = nav + `<h2>📖 Savoir</h2>
    ${reg.length ? `<section class="bloc"><div class="bloc-t"><span>!</span>Les règles d'or</div><ol class="petit" style="margin:0;padding-left:20px">${reg.map(r => `<li style="margin:4px 0">${h(r)}</li>`).join("")}</ol></section>` : ""}
    ${lex.length ? `<section class="bloc"><div class="bloc-t">Les mots du cross-training</div><div class="cp-lex">${lex.map(([a, b]) => `<b>${h(a)}</b><span>${h(b)}</span>`).join("")}</div></section>` : ""}
    <section class="bloc"><div class="bloc-t">Mobilité ou souplesse ?</div><p class="petit" style="margin:0">La <b>mobilité</b>, c'est l'amplitude d'une articulation ; la <b>souplesse</b>, c'est la capacité d'un muscle à s'allonger. On peut être souple et manquer de mobilité de cheville : le squat complet devient alors difficile.</p></section>
    ${S.prof ? `${ide.length ? `<section class="bloc"><div class="bloc-t">Idées reçues vérifiées <small>enseignant</small></div>${ide.map(x => `<p class="petit" style="margin:8px 0"><b>« ${h(x[0])} »</b><br>${h(x[1])} <a href="${h(x[3])}" target="_blank" rel="noopener">${h(x[2])}</a></p>`).join("")}</section>` : ""}
      ${opt("squat") ? `<section class="bloc"><div class="bloc-t">Le squat <small>enseignant</small></div><ul class="petit" style="margin:0;padding-left:18px">${SQUAT.map(x => `<li>${h(x)}</li>`).join("")}</ul></section>` : ""}
      ${opt("aflmap") ? `<section class="bloc"><div class="bloc-t">Évaluation : d'où viennent les données <small>enseignant</small></div><div style="overflow:auto"><table class="rapport"><tr><th>Ce qui est évalué</th><th>Donnée de l'appli</th><th>AFL</th></tr>${AFLMAP.map(x => `<tr><td>${h(x[0])}</td><td>${h(x[1])}</td><td>${h(x[2])}</td></tr>`).join("")}</table></div>
        <p class="petit doux" style="margin:6px 0 0">Référentiel national du CCF, champ d'apprentissage 5 : l'AFL1 s'évalue sur la séance conçue et régulée par le candidat (Produire, Analyser), sans barème de temps.</p></section>` : ""}` : ""}`;
}

/* ---------- outils : dé du WOD, jeu de l'oie ---------- */
const exJeu = () => S.fiches.exercices.filter(e => visibleEleve(e) && !e.materiel && e.mesure !== "distance");
const tirage = () => { const Ls = exJeu(), e = Ls[Math.floor(Math.random() * Ls.length)]; return e ? { id: e.id, q: e.mesure === "temps" ? e.qte : Math.max(4, Math.round(e.qte * [0.5, 0.75, 1][Math.floor(Math.random() * 3)])) } : null; };
const caseTxt = c => { const e = exParId(c.id); return e ? `${c.q} ${e.mesure === "temps" ? "s" : "×"} ${e.en || e.fr}` : ""; };
function vueOutil(k) { styles(); const v = $("#vue"), retour = `<button class="btn clair petit" data-cp="retour" style="margin-bottom:10px">← Retour</button>`;
  if (k === "de") { const d = S.cpDe = S.cpDe || { n: 0, c: null }; const e = d.c && exParId(d.c.id);
    v.innerHTML = retour + `<h2>🎲 Dé du WOD</h2><section class="bloc" style="text-align:center">${e ? `<div class="petit doux">Tirage ${d.n}</div><div style="font-size:26px;font-weight:800;margin:8px 0">${h(caseTxt(d.c))}</div><button class="btn clair petit" data-fiche="${e.id}">Voir les niveaux</button>` : `<p class="doux">Par 2 ou 3 : on lance, on fait l'exercice, on relance.</p>`}
      <button class="btn ct plein" data-cp="de:lancer" style="margin-top:12px;padding:16px;font-size:18px">🎲 ${e ? "Relancer" : "Lancer le dé"}</button></section>`; return; }
  const o = S.cpOie = S.cpOie || { cases: Array.from({ length: 20 }, tirage).filter(Boolean), pos: [0, 0, 0, 0], n: 3, tour: 0, de: 0 }, col = ["#2F6FDB", "#C2185B", "#E08A00", "#0F766E"], fin = o.cases.length;
  const gagnant = o.pos.findIndex(p => p >= fin);
  v.innerHTML = retour + `<h2>🎲 Jeu de l'oie</h2><div class="ligne" style="margin-bottom:8px;flex-wrap:wrap">${[2, 3, 4].map(n => `<button class="puce ${o.n === n ? "on" : ""}" data-cp="oie:n:${n}">${n} équipes</button>`).join("")}<button class="puce" data-cp="oie:neuf">↻ Nouveau plateau</button></div>
    <section class="bloc" style="text-align:center">${gagnant >= 0 ? `<div style="font-size:22px;font-weight:800">🏁 L'équipe ${gagnant + 1} est arrivée !</div>` : `<div class="petit doux">${o.de ? `Dé : <b>${o.de}</b> · ` : ""}à l'équipe <span class="cp-pion" style="background:${col[o.tour]}">${o.tour + 1}</span> de jouer</div>
      ${o.de && o.dern ? `<div style="font-size:20px;font-weight:800;margin:6px 0">${h(o.dern)}</div>` : ""}<button class="btn ct plein" data-cp="oie:lancer" style="margin-top:8px;padding:14px">🎲 Lancer le dé</button>`}</section>
    <div class="cp-oie">${o.cases.map((c, i) => `<div class="${o.pos.slice(0, o.n).includes(i + 1) ? "ici" : ""}"><b>${i + 1} ${o.pos.slice(0, o.n).map((p, j) => p === i + 1 ? `<span class="cp-pion" style="background:${col[j]}">${j + 1}</span>` : "").join("")}</b>${h(caseTxt(c))}</div>`).join("")}</div>`;
}

/* ======================= LEÇON EN 5 TEMPS ======================= */
const parId = (L, id) => L.find(x => x.id === id);
function jourBlocsHtml(f) { if (!opt("plan")) return ""; f.blocs = f.blocs || {}; f.adapt = f.adapt || {};
  const sel = (k, t, Ls) => `<div style="flex:1;min-width:150px"><label class="champ">${t}</label><select data-cpj="${k}"><option value="">—</option>${Ls.map(([v, n]) => `<option value="${h(v)}" ${f.blocs[k] === v ? "selected" : ""}>${h(n)}</option>`).join("")}</select></div>`;
  const ech = actifs(ECHAUF, "ech"), D = durees(), it = classesCT().find(c => c.nom === f.c); let P = []; try { P = it ? EPSL.people(it).map(p => p.full) : []; } catch (e) {}
  const WA = ALLW.filter(w => w.adapt && !isOff("wod:" + w.id));
  return `<details class="cp-det" ${Object.values(f.blocs).some(Boolean) || Object.keys(f.adapt).length ? "open" : ""} style="margin-top:12px"><summary>🧩 Les 5 temps de la leçon <small>facultatif · ${D.reduce((a, b) => a + b, 0)} min</small></summary>
    <p class="petit doux" style="margin:0 0 6px">L'élève voit un onglet « Leçon » avec ces temps : ${TEMPS.map((t, i) => `${t.toLowerCase()} ${D[i]} min`).join(", ")}. Le WOD se règle au-dessus.</p>
    <div class="ligne" style="flex-wrap:wrap">${sel("e1", "Échauffement · forme guidée", ech.filter(o => o.type === "guide" || o.type === "spec").map(o => [o.id, o.nom]))}${sel("e2", "Échauffement · jeu", ech.filter(o => o.type === "jeu" || o.type === "musique").map(o => [o.id, o.nom]))}</div>
    <div class="ligne" style="flex-wrap:wrap">${sel("skill", "Skill du jour", S.fiches.exercices.filter(visibleEleve).map(e => [e.id, e.en + " · " + e.fr]))}${sel("defi", "Défi ou jeu", actifs(DEFIS, "def").map(o => [o.id, o.nom]))}</div>
    <div class="ligne" style="flex-wrap:wrap">${sel("calme", "Retour au calme", [["etir", "Étirements · routine courte"]].concat(actifs(CALME, "cal").map(o => [o.id, o.nom])))}</div>
    ${WA.length ? `<label class="champ" style="margin-top:10px">♿ WOD adapté pour un élève (inaptitude partielle)</label>
      ${Object.entries(f.adapt).map(([n, id]) => `<div class="cp-row"><div class="petit"><b>${h(n)}</b> · ${h((ALLW.find(w => w.id === id) || {}).nom || "")}</div><button class="btn danger petit" data-cpadel="${h(n)}" style="padding:4px 8px">✕</button></div>`).join("")}
      <div class="ligne" style="flex-wrap:wrap"><select id="cpAdN" style="flex:1;min-width:140px"><option value="">Élève…</option>${P.map(n => `<option>${h(n)}</option>`).join("")}</select><select id="cpAdW" style="flex:1;min-width:140px">${WA.map(w => `<option value="${w.id}">${h(w.nom)}</option>`).join("")}</select><button class="btn clair" data-cp="adapt:add">Ajouter</button></div>` : ""}</details>`; }
function jourPoser(o, f) { const b = {}; Object.entries(f.blocs || {}).forEach(([k, v]) => { if (v) b[k] = v; }); if (Object.keys(b).length) o.blocs = b; if (f.adapt && Object.keys(f.adapt).length) o.adapt = Object.assign({}, f.adapt); }
function jourResume(o) { const b = o.blocs || {}, n = id => (parId(ECHAUF, id) || parId(DEFIS, id) || parId(CALME, id) || {}).nom || (id === "etir" ? "Étirements" : ""), sk = b.skill && exParId(b.skill);
  const Ls = [n(b.e1), n(b.e2), sk ? "skill " + sk.en : "", n(b.defi), n(b.calme)].filter(Boolean), A = Object.keys(o.adapt || {});
  return (Ls.length ? `<div class="petit doux">🧩 ${h(Ls.join(" · "))}</div>` : "") + (A.length ? `<div class="petit doux">♿ WOD adapté : ${h(A.join(", "))}</div>` : ""); }
const aPlan = () => { if (S.prof || !opt("plan")) return false; const J = leconDuJour(); return !!(J && J.blocs && Object.values(J.blocs).some(Boolean)); };
function adaptPour(J) { if (!J || !J.adapt || !S.groupe || !S.groupe.noms) return null; const n = S.groupe.noms.find(x => J.adapt[x]); const w = n && ALLW.find(x => x.id === J.adapt[n]); return w && !isOff("wod:" + w.id) ? w : null; }
function vuePlan() { styles(); const J = leconDuJour(), v = $("#vue"); if (!J || !J.blocs) { S.onglet = "lecon"; return rendre(); }
  const b = J.blocs, D = durees(), sk = b.skill && exParId(b.skill);
  const bloc = (o, pre) => !o ? "" : `<div style="margin-top:6px"><b>${h(o.nom)}</b><p class="petit" style="margin:2px 0 0">${h(o.texte)}</p>${regles(o)}<div class="ligne" style="margin-top:6px;flex-wrap:wrap">${o.chrono ? `<button class="btn ct" data-cp="gc:${pre}:${o.id}">▶ Lancer · ${dureeTxt(o.chrono)}</button>` : ""}${o.outil ? `<button class="btn ct" data-cp="outil:${o.outil}">🎲 ${o.outil === "oie" ? "Ouvrir le plateau" : "Lancer le dé"}</button>` : ""}
    ${(o.wods || []).filter(id => !isOff("wod:" + id) && ALLW.some(w => w.id === id)).map(id => `<button class="btn clair petit" data-prendrew="${id}" style="padding:8px 10px">${h(ALLW.find(w => w.id === id).nom)}</button>`).join("")}</div></div>`;
  const temps = (i, corps) => `<section class="bloc"><div class="cp-temps"><i>${i + 1}</i><div style="flex:1;min-width:0"><div class="bloc-t" style="margin:0">${TEMPS[i]}<small>${D[i]} min</small></div>${corps}</div></div></section>`;
  const cal = b.calme === "etir" ? `<div style="margin-top:6px"><b>Étirements · routine courte</b><div class="ligne" style="margin-top:6px"><button class="btn ct" data-act="etirCourt">▶ Lancer</button></div></div>` : bloc(parId(CALME, b.calme), "cal");
  v.innerHTML = `<h2>📌 ${h(J.titre || "Leçon du jour")}</h2>${J.consigne ? `<div class="alerte" style="margin-bottom:12px">${h(J.consigne)}</div>` : ""}
    ${temps(0, (bloc(parId(ECHAUF, b.e1), "ech") + bloc(parId(ECHAUF, b.e2), "ech")) || `<p class="petit doux">Suis ton enseignant.</p>`)}
    ${temps(1, sk ? `<div style="margin-top:6px"><b>${h(sk.en)}</b> <span class="petit doux">${h(sk.fr)}</span><p class="petit" style="margin:2px 0 0">Par 2 : un athlète, un juge avec les critères ✓ REP / ✗ NO REP, puis on change. Commence au niveau 1.</p><div class="ligne" style="margin-top:6px"><button class="btn ct" data-fiche="${sk.id}" data-n="1">Ouvrir la fiche</button></div></div>` : `<p class="petit doux">Suis ton enseignant.</p>`)}
    ${temps(2, `<p class="petit" style="margin:6px 0 0">${{ impose: "Réalise le WOD de ton enseignant : tu peux adapter le niveau.", forme: "Crée ton WOD dans la forme de travail imposée.", libre: "Crée le WOD de ton choix." }[modeJour(J)]}</p><div class="ligne" style="margin-top:6px"><button class="btn ct" data-onglet="lecon">⏱ Mon WOD</button></div>`)}
    ${temps(3, bloc(parId(DEFIS, b.defi), "def") || `<p class="petit doux">Suis ton enseignant.</p>`)}
    ${temps(4, (cal || "") + `<div class="ligne" style="margin-top:8px"><button class="btn clair" data-onglet="carnet">📒 Mon carnet</button></div>`)}`;
}

/* ======================= WOD test : progrès ======================= */
const estTest = o => o && o.wod && o.wod.test && o.res;
const scoreSec = o => +o.res.sec || (/^\d+:\d\d$/.test(o.res.score || "") ? (+o.res.score.split(":")[0]) * 60 + +o.res.score.split(":")[1] : 0);
function progres(Ls) { const T = Ls.filter(estTest).sort((a, b) => a.u - b.u); if (!T.length) return null; const a = T[0], z = T[T.length - 1], sa = scoreSec(a), sz = scoreSec(z);
  return { n: T.length, a, z, txt: T.length > 1 && sa && sz ? (sz < sa ? "− " + mmss(sa - sz) : sz > sa ? "+ " + mmss(sz - sa) : "=") : "", ok: T.length > 1 && sa && sz && sz < sa }; }
function testHtml(Wc, noms) { const par = {}; Wc.filter(estTest).forEach(o => (o.noms || []).forEach(n => (par[n] = par[n] || []).push(o))); if (!Object.keys(par).length) return "";
  return `<div class="carte" style="overflow:auto;margin-top:10px"><b>📈 WOD test</b> <span class="petit doux">premier et dernier essai</span><table class="rapport" style="margin-top:8px"><tr><th>Élève</th><th>Premier</th><th>Dernier</th><th class="c">Progrès</th></tr>
    ${noms.filter(n => par[n]).map(n => { const p = progres(par[n]); return `<tr><td>${h(n)}</td><td>${dateFR(p.a.date)} · ${h(p.a.res.score)}</td><td>${p.n > 1 ? dateFR(p.z.date) + " · " + h(p.z.res.score) : "—"}</td><td class="c ${p.ok ? "ok" : ""}">${h(p.txt || "—")}</td></tr>`; }).join("")}</table></div>`; }
function testEleve(mes) { const p = progres(mes); if (!p) return "";
  return `<div class="carte"><b>📈 Mon WOD test</b><div class="petit">Premier essai : ${dateFR(p.a.date)} · <b>${h(p.a.res.score)}</b>${p.n > 1 ? `<br>Dernier essai : ${dateFR(p.z.date)} · <b>${h(p.z.res.score)}</b>${p.txt ? ` · progrès : <b>${h(p.txt)}</b>` : ""}` : `<br><span class="doux">Refais-le en fin de séquence pour mesurer tes progrès.</span>`}</div></div>`; }
const phrase = () => { if (!opt("phrases")) return ""; const Ls = PHRASES.filter((x, i) => !isOff("phr:" + i)); return Ls.length ? `<p class="petit" style="margin:8px 0 0;font-style:italic">${h(Ls[Math.floor(Math.random() * Ls.length)])}</p>` : ""; };

/* ======================= À PLUSIEURS : compte de chaque partenaire (res.par) ======================= */
const pct = (a, b) => a + b ? Math.round(a / (a + b) * 100) + " %" : "—";
function parHtml(res) { const P = res && res.par; if (!Array.isArray(P) || !P.length) return "";
  return `<label class="champ">Chaque partenaire</label><table class="rapport"><tr><th>Partenaire</th><th class="c">Rep</th><th class="c">No rep</th><th class="c">Validité</th></tr>${P.map(x => `<tr><td>${h(x.nom)}</td><td class="c ok">${x.rep}</td><td class="c ko">${x.no}</td><td class="c">${pct(x.rep, x.no)}</td></tr>`).join("")}</table>`; }
function parTxt(res) { const P = res && res.par; return Array.isArray(P) && P.length ? `<div class="petit">Chaque partenaire : ${P.map(x => `${h(String(x.nom).split(" ")[0])} ${x.rep} ✓ / ${x.no} ✗`).join(" · ")}</div>` : ""; }

/* ======================= ÉVALUATION : les WOD du carnet → « 📊 Ses résultats » et proposition de positionnement =======================
   Données : résultats « w|… » de l'élève (classe, noms du groupe). Répétitions valables : son compte à lui (res.par) quand le WOD s'est fait à plusieurs,
   le compte de l'observateur quand il était l'athlète ; rien quand il était coach. Carnet : FC relevée, analyse « si… alors » écrite, progrès au WOD test.
   Coach : repères PASER notés, écart entre le ressenti qu'il a estimé et celui de l'athlète. Seuils réglables (🎛 Paramètres, section « Évaluation »).
   Toujours une proposition : rien n'est enregistré sans « ✓ Reprendre ces degrés ». Le choix des paramètres du WOD (critère « pro ») reste à l'appréciation de l'enseignant. */
const nz = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const cle = t => nz(t).split(" ").filter(Boolean).sort().join(" ");
const PRM = [["ct_ev_valid_bas", "Répétitions valables : % de ✓ REP en dessous duquel la proposition est au plus bas", 60, "En dessous : bas du degré 1."],
  ["ct_ev_valid_haut", "Répétitions valables : % de ✓ REP à partir duquel la proposition est au plus haut", 95, "À partir de ce pourcentage : haut du degré 4."],
  ["ct_ev_test", "Carnet : points ajoutés (sur 100) quand l'élève progresse au WOD test", 15, "0 = le WOD test ne compte pas dans la proposition."],
  ["ct_ev_zone", "Engagement : part (sur 100) de la fréquence cardiaque dans la zone du thème, à côté des répétitions valables", 30, "0 = seules les répétitions valables comptent. Zone voisine de celle visée : moitié des points."]];
/* zone de la FC relevée (res.zone) face au thème du WOD : 1 dans la zone, 0,5 dans la zone voisine, 0 plus loin ; null si l'élève n'a pas donné son âge ou pas relevé sa FC */
const ZO = ["bas", "R", "M", "C", "haut"];
const zonePart = o => { const a = ZO.indexOf(o.res.zone), b = ZO.indexOf(o.wod.theme); if (a < 0 || b < 0) return null; const d = Math.abs(a - b); return d === 0 ? 1 : d === 1 ? .5 : 0; };
/* 📍 ce que l'élève lit sous sa FC (écran de fin, carnet) : dans sa zone, au-dessus ou en dessous, avec ce qu'il peut régler */
function zoneMsg(z, th) { const T = THEMES[th]; if (!T) return ""; const a = ZO.indexOf(z), b = ZO.indexOf(th), box = (c, t) => `<div class="petit" style="margin-top:6px;padding:6px 10px;border-left:4px solid ${c};background:var(--carte);border-radius:0 4px 4px 0">${t}</div>`;
  if (!z) return FCT.age ? `<div class="petit doux" style="margin-top:6px">Ta zone ${h(T.nom)} : ${zoneTxt(th)}.</div>` : `<div class="petit doux" style="margin-top:6px">Donne ton âge dans ❤️ pour savoir si tu es dans ta zone.</div>`;
  if (a < 0 || b < 0) return ""; const cible = FCT.age ? " (" + zoneTxt(th) + ")" : "";
  return a === b ? box("#2E9E4F", `✓ <b>Dans ta zone ${h(T.nom)}</b>${cible} : garde ces réglages.`)
    : a > b ? box("#D9483B", `▲ <b>Au-dessus de ta zone ${h(T.nom)}</b>${cible} : ralentis, allonge les récupérations ou baisse d'un niveau.`)
    : box("#C98A00", `▼ <b>En dessous de ta zone ${h(T.nom)}</b>${cible} : accélère, raccourcis les récupérations ou monte d'un niveau.`); }
/* quiz de cross-training (eps.quiz.v1, lus sur la tablette) → critère de connaissances, seulement si l'enseignant l'active (cfg.evquiz, Réglages → Contenus → Options) */
function quizDe(E, cls) { let I = {}; try { I = (JSON.parse(localStorage.getItem("eps.quiz.v1") || "{}") || {}).items || {}; } catch (e) {} const k = cle((E.prenom || "") + " " + (E.nom || "")), c = nz(cls), B = {};
  Object.keys(I).forEach(id => { const r = I[id]; if (!r || r.del || r.k !== "res" || nz(r.cls) !== c || cle(r.nom) !== k || !(+r.n > 0)) return; const q = I[r.qz]; if (!q || q.del || nz(q.act) !== "cross training") return; const v = Math.max(0, Math.min(1, (+r.s || 0) / +r.n)); if (!(r.qz in B) || v > B[r.qz]) B[r.qz] = v; });
  const V = Object.values(B); return V.length ? { n: V.length, moy: V.reduce((a, b) => a + b, 0) / V.length } : null; }
const prm = i => { const d = PRM[i]; let v = d[2]; try { if (window.EPSP) v = EPSP.p({ id: d[0], sec: "Évaluation", label: d[1], type: "number", def: d[2], aide: d[3] }); } catch (e) {} v = +String(v).replace(",", "."); return isFinite(v) && v >= 0 ? v : d[2]; };
try { PRM.forEach((x, i) => prm(i)); } catch (e) {}
function wodsDe(E, cls) { const k = cle((E.prenom || "") + " " + (E.nom || "")), c = nz(cls); if (!k) return [];
  let L = []; try { L = stItems("w|").map(x => x[1]); } catch (e) {}
  return L.filter(o => o && o.res && o.wod && o.date && !o.res.report /* un report du carnet papier n'entre pas dans les propositions de l'évaluation (11/12/2026) */ && nz(o.c) === c && Array.isArray(o.noms) && o.noms.some(n => cle(n) === k)).map(o => [o, mesure(o, k)]).sort((a, b) => (a[0].u || 0) - (b[0].u || 0)); }
function mesure(o, k) { const r = o.res, d = r.duo, P = (Array.isArray(r.par) ? r.par : []).find(p => cle(p.nom) === k);
  const role = d ? (cle(d.ath) === k ? "ath" : cle(d.coach) === k ? "coach" : "autre") : "ath"; let rep = 0, no = 0;
  if (P) { rep = +P.rep || 0; no = +P.no || 0; } else if (role === "ath" && !r.par) (r.cpt || []).forEach(c => { rep += +c.rep || 0; no += +c.no || 0; });
  return { role, rep, no, val: role === "ath" && rep + no > 0 ? rep / (rep + no) : null, zone: role === "ath" ? zonePart(o) : null, fc: !!r.fc, comm: String(r.comm || "").trim().length >= 8 }; }
const valPart = v => { const a = prm(0), b = Math.max(a + 1, prm(1)); return Math.max(0, Math.min(1, (v * 100 - a) / (b - a))); };
function critQuoi(cr) { const id = String(cr.id || ""), afl = String(cr.afl || "").toUpperCase().replace(/\s/g, ""), t = nz((cr.nom || "") + " " + (cr.but || ""));
  if (id === "eng" || id === "pro-p1") return "valid"; if (id === "ent" || id === "pro-p2" || id === "pro-p3") return "carnet"; if (id === "coo") return "coach"; if (id === "pro-p6" || /connaissance/.test(t)) return cfg().evquiz ? "quiz" : ""; if (id === "pro") return "";
  if (afl === "AFL3" || /cooper|coach|conseill|observ/.test(t)) return "coach"; if (afl === "AFL2" || /carnet|regul|recueil|s entrainer/.test(t)) return "carnet";
  if (/no rep|repetition|valide|motricite|securit|amplitude|engage/.test(t)) return "valid"; return ""; }
function evResultat(cr, E, cls) { const q = critQuoi(cr); if (!q) return null; if (q === "quiz") { const z = quizDe(E, cls); return z ? z.moy : null; } const L = wodsDe(E, cls); if (!L.length) return null;
  let K = null; try { K = window.EVCT && EVCT.resCoef ? EVCT.resCoef(L.map(x => x[0].date), cls) : null; } catch (e) {}
  const moy = f => { let s2 = 0, w = 0; L.forEach(([o, m]) => { const k = K ? (K[o.date] || 0) : 1, v = f(m, o); if (k > 0 && v != null && isFinite(v)) { s2 += k * v; w += k; } }); return w ? s2 / w : null; };
  if (q === "valid") { const w = Math.min(1, prm(3) / 100); return moy(m => m.val == null ? (w > 0 ? m.zone : null) : m.zone == null || !w ? valPart(m.val) : (1 - w) * valPart(m.val) + w * m.zone); }
  if (q === "carnet") { let v = moy(m => m.role !== "ath" ? null : .3 + (m.fc ? .3 : 0) + (m.comm ? .4 : 0)); if (v == null) return null; const p = progres(L.filter(x => x[1].role === "ath").map(x => x[0])); if (p && p.ok) v += prm(2) / 100; return Math.max(0, Math.min(1, v)); }
  return moy((m, o) => { if (m.role !== "coach") return null; const d = o.res.duo || {}; return .4 + ((d.paser || []).length ? .3 : 0) + (d.rpeCoach == null || o.res.rpe == null ? 0 : .3) * Math.max(0, 1 - Math.abs((+d.rpeCoach || 0) - (+o.res.rpe || 0)) / (o.res.ech === "borg" ? 5.6 : 4)); }); }
function evResultats(E, cls) { const L = wodsDe(E, cls), R = { nom: "réalisation", noms: "réalisations", items: [], chips: [] };
  const pf = paserFaites(E, cls), pfChip = () => { if (pf) R.chips.push([String(pf), "fiche" + (pf > 1 ? "s" : "") + " PASER remplie" + (pf > 1 ? "s" : "") + " en coach"]); };
  if (!L.length) { if (cfg().evquiz) { const z = quizDe(E, cls); if (z) R.chips.push([Math.round(z.moy * 100) + " %", "aux quiz (" + z.n + " fait" + (z.n > 1 ? "s" : "") + ")"]); } pfChip(); return R; }
  let rep = 0, no = 0, coach = 0, ana = 0, ath = 0, zn = 0, zok = 0; const ZT = { 1: "FC dans la zone visée", 0.5: "FC dans la zone voisine", 0: "FC hors de la zone visée" };
  R.items = L.map(([o, m]) => { const w = o.texte || {}, r = o.res; if (m.role === "coach") coach++; if (m.role === "ath") { ath++; if (m.comm) ana++; } if (m.zone != null) { zn++; if (m.zone === 1) zok++; } rep += m.rep; no += m.no;
    return { day: String(o.date).slice(0, 10), ok: m.val == null ? null : valPart(m.val),
      txt: [(o.wod.titre || "WOD") + (o.wod.test ? " (WOD test)" : ""), w.tete || "", r.score || "", m.role === "coach" ? "coach de " + String((r.duo || {}).ath || "").split(" ")[0] + ((r.duo.paser || []).length ? ", repères PASER notés" : "") : m.rep + m.no ? m.rep + " ✓ / " + m.no + " ✗ (" + pct(m.rep, m.no) + " de répétitions valables)" : "",
        m.role === "coach" ? "" : (r.rpe != null ? "ressenti " + (window.rpeT ? rpeT(r.rpe, r.ech) : r.rpe + "/10") : "") + (r.fc ? ", FC " + r.fc : ""), m.zone != null ? ZT[m.zone] : "", m.role !== "coach" && m.comm ? "analyse écrite" : ""].filter(Boolean).join(" · ") }; });
  R.chips.push([String(L.length), "WOD dans son carnet"]); if (rep + no) R.chips.push([pct(rep, no), "de répétitions valables"]);
  if (ath) R.chips.push([ana + " / " + ath, "analyses « si… alors » écrites"]); if (zn) R.chips.push([zok + " / " + zn, "WOD dans la zone de FC visée"]); if (coach) R.chips.push([String(coach), "fois coach"]); pfChip();
  if (cfg().evquiz) { const z = quizDe(E, cls); if (z) R.chips.push([Math.round(z.moy * 100) + " %", "aux quiz (" + z.n + " fait" + (z.n > 1 ? "s" : "") + ")"]); }
  const p = progres(L.filter(x => x[1].role === "ath").map(x => x[0])); if (p && p.n > 1 && p.txt) R.chips.push([p.txt, "au WOD test (" + p.a.res.score + " → " + p.z.res.score + ")"]); else if (p) R.chips.push([String(p.a.res.score), "WOD test, premier essai"]);
  return R; }

/* ======================= ⚙ RÉGLAGES → 🗂 CONTENUS : ajouter les siens, modifier, supprimer / remettre ======================= */
const etapesTxt = c => c && c.type === "seq" && Array.isArray(c.etapes) ? c.etapes.map(e => [e.ex, e.travail, e.repos || 0].join(" ; ")).join("\n") : "";
function vueForm() { const { b, id } = S.cpEd, v = $("#vue"), sig = b + ":" + (id || ""); if (v.querySelector(`#cpForm[data-sig="${sig}"]`)) return; /* déjà affiché : on ne réécrit pas ce qui est en cours de saisie */
  const o = (id && parId(LISTE[b], id)) || {}, c = o.chrono, autre = c && c.type !== "seq";
  v.innerHTML = `<h2>${id ? "✎ Modifier" : "＋ Ajouter"} · ${NOMB[b]}</h2><div class="ligne" style="margin-bottom:12px"><button class="btn clair" data-cp="xfin">← Retour</button></div>
    <div class="carte cp-form" id="cpForm" data-sig="${sig}">
      <label class="champ" style="margin-top:0">Nom</label><input type="text" id="cpfNom" maxlength="60" value="${h(o.nom || "")}">
      ${b === "ech" ? `<div class="params"><div><label>Forme</label><select id="cpfType">${Object.entries(TYPES).map(([k, t]) => `<option value="${k}" ${(o.type || "jeu") === k ? "selected" : ""}>${t}</option>`).join("")}</select></div>
        <div><label>Onglet « Avant · après » des élèves</label><select id="cpfEl"><option value="">Non : seulement dans la leçon du jour</option><option value="1" ${o.eleve ? "selected" : ""}>Oui</option></select></div></div>` : ""}
      <div class="params"><div><label>Durée (min)</label><input type="text" inputmode="decimal" id="cpfDur" value="${o.duree != null ? String(o.duree).replace(".", ",") : "5"}"></div><div><label>Matériel</label><input type="text" id="cpfMat" value="${h(o.mat && o.mat !== "Aucun" ? o.mat : "")}" placeholder="Aucun"></div></div>
      <label class="champ">Déroulement (ce que lisent les élèves)</label><textarea id="cpfTxt" rows="3">${h(o.texte || "")}</textarea>
      <label class="champ">Règles, une par ligne (facultatif)</label><textarea id="cpfReg" rows="4">${h((o.regles || []).join("\n"))}</textarea>
      <label class="champ">Variantes (facultatif)</label><input type="text" id="cpfVar" value="${h(o.variantes || "")}">
      <label class="champ">Chrono guidé (facultatif) : une étape par ligne, « nom ; travail en secondes ; repos en secondes »</label>
      ${autre ? `<p class="petit doux" style="margin:0 0 4px">Cette forme a déjà un chrono (${h(dureeTxt(c))}) : il est gardé si tu n'écris aucune étape.</p>` : ""}
      <textarea id="cpfEt" rows="5" placeholder="10 squats ; 30 ; 10">${h(etapesTxt(c))}</textarea>
      <div class="params"><div><label>Tours</label><input type="text" inputmode="numeric" id="cpfTours" value="${c && c.type === "seq" ? c.tours || 1 : 1}"></div><div><label>Récupération entre les tours (s)</label><input type="text" inputmode="numeric" id="cpfRec" value="${c && c.type === "seq" ? c.recupTour || 0 : 0}"></div></div>
      <button class="btn ct plein" data-cp="xsave" style="margin-top:14px">Enregistrer</button></div>`; scrollTo(0, 0); }
function formLire() { const { b, id } = S.cpEd, o = (id && parId(LISTE[b], id)) || {}, g = i => ($("#" + i) || {}).value || "";
  const nom = g("cpfNom").trim(); if (!nom) return toast("Donne un nom"), null;
  const duree = nbr(g("cpfDur"), 5); if (isNaN(duree)) return toast("Durée : entre un nombre de minutes"), null;
  const tours = nbr(g("cpfTours"), 1), rec = nbr(g("cpfRec"), 0); if (isNaN(tours) || tours < 1 || isNaN(rec)) return toast("Tours et récupération : entre des nombres"), null;
  const et = []; for (const li of g("cpfEt").split("\n").map(x => x.trim()).filter(Boolean)) { const p = li.split(";").map(x => x.trim()), tr = nbr(p[1], 30), rp = nbr(p[2], 0);
    if (!p[0] || isNaN(tr) || tr < 1 || isNaN(rp)) return toast("Étape à revoir : « " + li.slice(0, 30) + " »"), null; et.push({ ex: p[0], travail: Math.round(tr), repos: Math.round(rp) }); }
  const n = { id: id || "x" + Date.now().toString(36), nom, duree, mat: g("cpfMat").trim() || "Aucun", texte: g("cpfTxt").trim() };
  ["src", "outil", "wods"].forEach(k => { if (o[k]) n[k] = o[k]; });
  if (b === "ech") { n.type = TYPES[g("cpfType")] ? g("cpfType") : "jeu"; if (g("cpfEl")) n.eleve = 1; }
  const rg = g("cpfReg").split("\n").map(x => x.trim()).filter(Boolean); if (rg.length) n.regles = rg; if (g("cpfVar").trim()) n.variantes = g("cpfVar").trim();
  if (et.length) n.chrono = Object.assign({ type: "seq", nom, tours: Math.round(tours), recupTour: Math.round(rec), ex: [], etapes: et }, b === "cal" ? { calme: 1 } : {});
  else if (o.chrono && o.chrono.type !== "seq") n.chrono = o.chrono;
  return n; }
function wodDeLecon(l, nom, adapt) { const mats = [...new Set(l.items.map(it => { const e = exParId(it.exId); return e ? (e.materiel || "PC") : null; }).filter(Boolean))].filter((m, i, T) => m !== "PC" || T.length === 1), p = {};
  FORMATS[l.format].p.forEach(([k, , d]) => { p[k] = (l.params || {})[k] != null ? l.params[k] : d; });
  return Object.assign({ id: "x" + Date.now().toString(36), nom, mat: mats.length ? mats : ["PC"], theme: l.theme, format: l.format, params: p, note: "",
    items: l.items.filter(it => exParId(it.exId)).map(it => [it.exId, it.niv, it.qte, Object.assign({}, it.g ? { g: it.g } : {}, it.fixe ? { fixe: 1 } : {})]) }, l.ech ? { ech: l.ech } : {}, l.rep ? { duo: l.rep } : {}, adapt ? { adapt: "perso" } : {}); }
function vueContenus() { styles(); if (S.cpEd) return vueForm(); S.cpOpen = S.cpOpen || {}; const v = $("#vue"), D = durees();
  const row = (k, nom, sub, plus, tag) => { const o = isOff(k); return `<div class="cp-row ${o ? "off" : ""}"><div><b>${h(nom)}</b>${tag ? `<span class="cp-tag">${tag}</span>` : ""}${sub ? `<div class="petit doux">${h(sub)}</div>` : ""}</div><span class="cp-bts">${plus || ""}<button class="btn ${o ? "clair" : "danger"} petit" data-cp="${o ? "on" : "off"}:${h(k)}" style="padding:6px 10px">${o ? "♻ Remettre" : "🗑 Supprimer"}</button></span></div>`; };
  /* contenu ajouté par l'enseignant : vraie suppression (copie gardée 30 jours dans la corbeille commune) */
  const rowX = (b, id, nom, sub, ed) => `<div class="cp-row"><div><b>${h(nom)}</b><span class="cp-tag">à moi</span>${sub ? `<div class="petit doux">${h(sub)}</div>` : ""}</div><span class="cp-bts">${ed ? `<button class="btn clair petit" data-cp="xed:${b}:${h(id)}" style="padding:6px 10px">✎ Modifier</button>` : ""}<button class="btn danger petit" data-cp="xdel:${b}:${h(id)}" style="padding:6px 10px">🗑 Supprimer</button></span></div>`;
  const carte = (b, o, sub) => o.perso ? rowX(b, o.id, o.nom, sub, 1) : row(b + ":" + o.id, o.nom, sub, `<button class="btn clair petit" data-cp="xed:${b}:${o.id}" style="padding:6px 10px">✎ Modifier</button>${o.mod ? `<button class="btn clair petit" data-cp="xraz:${b}:${o.id}" style="padding:6px 10px">↺ Version d'origine</button>` : ""}`, o.mod ? "modifié" : "");
  const plus = (b, t) => `<div class="cp-add"><button class="btn ct" data-cp="xnew:${b}">＋ Ajouter ${t}</button></div>`;
  const plusT = (b, ph, ph2) => `<div class="cp-add"><input type="text" id="cpx-${b}" maxlength="${b === "lex" ? 30 : 160}" placeholder="${ph}">${ph2 ? `<input type="text" id="cpx-${b}2" maxlength="120" placeholder="${ph2}">` : ""}<button class="btn ct" data-cp="xadd:${b}">＋ Ajouter</button></div>`;
  const det = (id, titre, rows, keys, n2) => { const n = keys.filter(k => !isOff(k)).length + (n2 || 0); return `<details class="cp-det" data-cpdet="${id}" ${S.cpOpen[id] ? "open" : ""}><summary>${titre}<small>${n} sur ${keys.length + (n2 || 0)}</small></summary>${rows}</details>`; };
  const exo = e => { const la = !!exParId(e.id); return `<div class="cp-row ${la ? "" : "off"}"><div><b>${h(e.en)}</b><div class="petit doux">${h(e.fr)} · ${h(MATERIELS[e.materiel || "PC"])}</div></div><button class="btn ${la ? "danger" : "clair"} petit" data-cp="${la ? "exoff" : "exon"}:${e.id}" style="padding:6px 10px">${la ? "🗑 Supprimer" : "♻ Remettre"}</button></div>`; };
  const fm = ["echelle", "montante", "deathby"], XW = xItems("wod"), XR = xItems("reg"), XL = xItems("lex"), XP = xItems("phr"), nx = b => LISTE[b].filter(o => o.perso).length;
  const wsub = w => (FORMATS[w.format] || {}).nom + " · " + (w.mat || []).map(m => MATERIELS[m]).filter(Boolean).join(", ") + (w.duo ? " · à 2" : "") + (w.adapt ? " · adapté" : "");
  const lw = S.lecon && S.lecon.items && S.lecon.items.length ? S.lecon : null;
  v.innerHTML = `<h2>${gcAff() ? "" : "🗂 "}Contenus du cross-training</h2><p class="petit doux">Ajoute tes échauffements, jeux, WOD, règles et mots ; modifie ou supprime ceux de l'appli, puis remets-les. Le choix est suivi par toutes les tablettes. Les exercices supprimés sont à publier (bandeau « Publier »).</p>
    <div class="ligne" style="margin-bottom:12px;flex-wrap:wrap"><button class="btn clair" data-onglet="param">← Réglages</button><button class="btn contour" data-cp="toutremettre">♻ Tout remettre</button></div>
    ${det("exo", "🏋️ Exercices ajoutés", EXOS.map(exo).join(""), []).replace(/<small>.*?<\/small>/, `<small>${EXOS.filter(e => exParId(e.id)).length} sur ${EXOS.length}</small>`)}
    ${det("wod", "📚 WOD", WODS.map(w => row("wod:" + w.id, w.nom, wsub(w))).join("") + XW.map(x => rowX("wod", x.o.id, x.o.nom, wsub(x.o))).join("") +
      `<div class="cp-add">${lw ? `<input type="text" id="cpx-wod" maxlength="40" placeholder="Nom du WOD" value="${h(lw.titre || "")}"><select id="cpx-wod2" style="flex:1;min-width:140px"><option value="">Visible des élèves</option><option value="1">WOD adapté (masqué aux élèves)</option></select><button class="btn ct" data-cp="xadd:wod">＋ Ajouter le WOD de l'onglet « WOD »</button>` : `<p class="petit doux" style="margin:0">Pour ajouter un WOD type : compose-le dans l'onglet « WOD », puis reviens ici.</p>`}</div>`, WODS.map(w => "wod:" + w.id), XW.length)}
    ${det("fmt", "⏱ Formes de travail ajoutées", fm.map(k => row("fmt:" + k, FORMATS[k].nom, FORMATS[k].fr)).join(""), fm.map(k => "fmt:" + k))}
    ${det("ech", "🔥 Échauffements", ECHAUF.map(o => carte("ech", o, TYPES[o.type])).join("") + plus("ech", "un échauffement ou un jeu"), BASE0.ech.map(o => "ech:" + o.id), nx("ech"))}
    ${det("def", "🎯 Défis et jeux", DEFIS.map(o => carte("def", o, o.texte)).join("") + plus("def", "un défi ou un jeu"), BASE0.def.map(o => "def:" + o.id), nx("def"))}
    ${det("cal", "🌙 Retour au calme", CALME.map(o => carte("cal", o, "")).join("") + plus("cal", "un retour au calme"), BASE0.cal.map(o => "cal:" + o.id), nx("cal"))}
    ${det("reg", "❗ Règles d'or", REGLES.slice(0, TXT0.reg).map((r, i) => row("reg:" + i, r, "")).join("") + XR.map(x => rowX("reg", x.o.id, x.o.t, "")).join("") + plusT("reg", "Nouvelle règle d'or"), REGLES.slice(0, TXT0.reg).map((r, i) => "reg:" + i), XR.length)}
    ${det("lex", "📖 Lexique", LEXIQUE.slice(0, TXT0.lex).map((x, i) => row("lex:" + i, x[0], x[1])).join("") + XL.map(x => rowX("lex", x.o.id, x.o.a, x.o.b)).join("") + plusT("lex", "Mot", "Ce que ça veut dire"), LEXIQUE.slice(0, TXT0.lex).map((x, i) => "lex:" + i), XL.length)}
    ${det("ide", "🔎 Idées reçues, squat, tableau des AFL (enseignant)", IDEES.map((x, i) => row("ide:" + i, x[0], x[2])).join("") + row("opt:squat", "Fiche « Le squat »", "") + row("opt:aflmap", "Tableau « d'où viennent les données »", ""), IDEES.map((x, i) => "ide:" + i).concat(["opt:squat", "opt:aflmap"]))}
    ${det("phr", "💬 Phrases de motivation", PHRASES.slice(0, TXT0.phr).map((x, i) => row("phr:" + i, x, "")).join("") + XP.map(x => rowX("phr", x.o.id, x.o.t, "")).join("") + plusT("phr", "Nouvelle phrase"), PHRASES.slice(0, TXT0.phr).map((x, i) => "phr:" + i), XP.length)}
    ${det("opt", "🎛 Options", OPTS.map(([k, n, s]) => row("opt:" + k, n, s)).join("") +
      `<div class="cp-row ${cfg().evquiz ? "" : "off"}"><div><b>Quiz dans l'évaluation</b><div class="petit doux">Les quiz de cross-training faits par l'élève proposent un degré pour le critère de connaissances. ${cfg().evquiz ? "Activé." : "Désactivé."}</div></div><span class="cp-bts"><button class="btn ${cfg().evquiz ? "danger" : "ct"} petit" data-cp="evquiz" style="padding:6px 10px">${cfg().evquiz ? "Désactiver" : "Activer"}</button></span></div>` +
      OPTS_ON.map(([k, n, d]) => `<div class="cp-row ${optOn(k) ? "" : "off"}"><div><b>${h(n)}</b><div class="petit doux">${h(d)}. ${optOn(k) ? "Activé." : "Désactivé."}</div></div><span class="cp-bts"><button class="btn ${optOn(k) ? "danger" : "ct"} petit" data-cp="opton:${k}" style="padding:6px 10px">${optOn(k) ? "Désactiver" : "Activer"}</button></span></div>`).join("") +
      (isOff("opt:reperes") ? "" : `<div class="cp-add" style="display:block"><label class="champ" style="margin-top:0">📏 Repères chiffrés : une ligne par exercice, « nom : niveau 1 ; niveau 2 ; niveau 3 »</label><textarea data-cprepere rows="4" style="width:100%">${h(reperesTxt())}</textarea></div>`), OPTS.map(x => "opt:" + x[0]))}
    <div class="carte"><b>⏲ Durée des 5 temps de la leçon</b><p class="petit doux">En minutes ; total : ${D.reduce((a, b) => a + b, 0)} min.</p><div class="params">${TEMPS.map((t, i) => `<div><label>${t}</label><input type="number" min="0" data-cpdur="${i}" value="${D[i]}"></div>`).join("")}</div></div>`;
  v.querySelectorAll("details[data-cpdet]").forEach(d => d.addEventListener("toggle", () => { S.cpOpen[d.dataset.cpdet] = d.open; }));
}
/* kettlebells de 6 kg au plus (demande de l'enseignant) : les deux niveaux d'origine qui dépassaient sont réécrits une seule fois, sauf s'ils ont été modifiés */
/* 11/12/2026 : sous-titres français qui décrivent le geste (« chenille, ça ne parle à personne ») : [ancien, nouveau] ; l'ancien nom reste reconnu pour les dossiers de vidéos */
const FR0 = {"chenille": ["Chenille", "Marche des mains jusqu'en planche"], "ours": ["Marche de l'ours", "Marche à quatre appuis, genoux décollés"], "patineur": ["Pas du patineur", "Bonds latéraux d'un pied sur l'autre"], "farmer": ["Marche du fermier", "Marche avec une charge dans chaque main"], "grimpeur": ["Grimpeur", "Montées de genoux en planche"], "russiantwist": ["Rotation russe", "Rotation du buste, assis"], "swing": ["Swing russe", "Balancé du kettlebell à hauteur d'épaules"], "hollow": ["Gainage creux", "Gainage sur le dos, épaules et jambes décollées"], "twistmb": ["Rotation russe avec ballon", "Rotation du buste, assis, avec ballon"]};
function migrer(F) { if (!F) return 0; let n = 0; const fix = (id, i, avant, apres, cons) => { const e = (F.exercices || []).find(x => x.id === id), N = e && e.niveaux && e.niveaux[i]; if (N && N.nom === avant) { N.nom = apres; if (cons) N.consigne = cons; n++; } };
  if (!F.kb6) { fix("kbdeadlift", 2, "Kettlebell 8 à 12 kg", "Kettlebell 6 kg, 2 s de pause en bas", "Kettlebell de 6 kg : marquer 2 s de pause en bas, dos plat, puis se relever."); fix("farmer", 1, "Deux kettlebells 8 kg", "Deux kettlebells 6 kg"); F.kb6 = 1; }
  /* 11/12/2026 : un banc ou une marche ne compte plus comme matériel ; burpee sans claquement des mains (critère réécrit une seule fois, sauf s'il a été modifié) */
  if (!F.m1211) { (F.exercices || []).forEach(e => { if (e && e.materiel === "BANC") { delete e.materiel; n++; } });
    const b = (F.exercices || []).find(x => x.id === "burpee"), N = b && b.niveaux && b.niveaux[1];
    if (N && N.rep === "Poitrine au sol ET saut avec claquement des mains au-dessus de la tête.") { N.rep = "Poitrine au sol ET saut bras tendus au-dessus de la tête."; n++; }
    F.m1211 = 1; }
  if (!F.fr1211) { (F.exercices || []).forEach(e => { const a = e && FR0[e.id]; if (a && e.fr === a[0]) { e.fr = a[1]; n++; } }); fix("chenille", 0, "Chenille genoux pliés", "Inchworm genoux pliés"); fix("patineur", 0, "Pas du patineur sans saut", "Skater sans saut"); F.fr1211 = 1; }
  /* 30/12/2026 (corrections de l'enseignant, réécrites une seule fois, sauf si la fiche a été modifiée) : rotation du buste sans ballon, toucher le sol
     n'est pas obligatoire (ça déséquilibre) ; avec ballon, on le claque au sol. Muscles accordés au mannequin 3D : omoplates serrées = trapèzes, pas dorsaux ; pas de dos sur la pompe mains relâchées */
  if (!F.m3012) { const E = id => (F.exercices || []).find(x => x && x.id === id), tx = (o, k, a, b) => { if (o && o[k] === a) { o[k] = b; n++; } }, mu = (id, k, a, b) => { const e = E(id); if (e && JSON.stringify(e[k]) === JSON.stringify(a)) { e[k] = b; n++; } };
    const r = E("russiantwist"), t = E("twistmb"), nv = (e, i) => e && e.niveaux && e.niveaux[i];
    tx(r && r.paser, "A", "Les mains touchent le sol de chaque côté.", "Les épaules tournent nettement de chaque côté.");
    tx(nv(r, 0), "rep", "Mains au sol de chaque côté.", "Épaules tournées de chaque côté (toucher le sol n'est pas obligatoire).");
    tx(nv(r, 1), "rep", "Pieds décollés + mains au sol de chaque côté.", "Pieds décollés + épaules tournées de chaque côté.");
    tx(nv(r, 2), "rep", "Jambes décollées et tendues + touches.", "Jambes décollées et tendues + épaules tournées de chaque côté.");
    tx(t && t.paser, "A", "Ballon posé au sol de chaque côté.", "Ballon claqué au sol de chaque côté.");
    tx(nv(t, 0), "consigne", "Talons posés, ballon au sol de chaque côté.", "Talons posés, claquer le ballon au sol de chaque côté.");
    mu("hrpu", "sec", ["Épaules", "Transverse", "Dorsaux"], ["Épaules", "Transverse", "Abdominaux"]);
    mu("tirageelas", "sec", ["Épaules", "Transverse"], ["Trapèzes", "Biceps", "Épaules", "Transverse"]);
    mu("ecarteelas", "prim", ["Épaules", "Dorsaux"], ["Épaules", "Trapèzes"]);
    mu("farmer", "sec", ["Épaules", "Fessiers", "Mollets"], ["Trapèzes", "Avant-bras", "Épaules", "Fessiers", "Mollets"]);
    F.m3012 = 1; }
  /* 01/01/2027 (relecture des contenus avec des sources) : phrases fausses ou contradictoires corrigées aussi dans les fiches déjà enregistrées, seulement si l'enseignant ne les a pas modifiées */
  if (!F.m0101) { const V = { "Air squat complet puis saut, réception amortie pieds à plat.": "Air squat complet puis saut, réception amortie : l'avant du pied, puis le talon.", "Réception genoux fléchis, pieds à plat, genoux dans l'axe.": "Réception genoux fléchis, l'avant du pied puis le talon, genoux dans l'axe.",
      "Sauter plus haut, pas tourner plus vite.": "Sauter un peu plus haut et accélérer la corde avec les poignets.", "Genou sous la hanche à chaque pas.": "Genou sous la poitrine à chaque pas.", "Burpee complet terminé par un saut genoux à la poitrine.": "Burpee complet terminé par un saut groupé, genoux à hauteur de hanches.",
      "Pas de rattrapage, pieds décalés.": "Un pas pour se rattraper, pieds décalés.", "Décollage et réception pieds joints, stable.": "Décollage et réception des deux pieds en même temps, stable.", "Décollage et réception pieds joints.": "Décollage et réception des deux pieds en même temps." },
      va = o => { for (const k in o) { if (typeof o[k] === "string") { if (V[o[k]]) { o[k] = V[o[k]]; n++; } } else if (o[k] && typeof o[k] === "object") va(o[k]); } }; va(F.exercices || []);
    const su = (F.exercices || []).find(x => x && x.id === "superman"); if (su && JSON.stringify(su.sec) === JSON.stringify(["Dorsaux", "Épaules", "Ischio-jambiers"])) { su.sec = ["Trapèzes", "Épaules", "Ischio-jambiers"]; n++; }
    F.m0101 = 1; }
  return n; }

/* ======================= ÉVÉNEMENTS ======================= */
document.addEventListener("click", ev => {
  const a = ev.target.closest("[data-cpadel]"); if (a) { delete S.formJour.adapt[a.dataset.cpadel]; return rendre(); }
  const t = ev.target.closest("[data-cp]"); if (!t) return; const p = t.dataset.cp.split(":"), k = p[0];
  if (k === "hub") { S.hub = p[1]; S.cpOutil = null; S.onglet = "etir"; rendre(); scrollTo(0, 0); return; }
  if (k === "retour") { S.cpOutil = null; S.onglet = aPlan() ? "plan" : "etir"; rendre(); scrollTo(0, 0); return; }
  if (k === "gc") { const o = parId(LISTE[p[1]] || CALME, p[2]); if (o && o.chrono) lancerGC(JSON.parse(JSON.stringify(o.chrono))); return; }
  if (k === "outil") { S.cpOutil = p[1]; S.onglet = "etir"; rendre(); scrollTo(0, 0); return; }
  if (k === "de") { const d = S.cpDe; d.c = tirage(); d.n++; return vueOutil("de"); }
  if (k === "oie") { const o = S.cpOie; if (p[1] === "n") { o.n = +p[2]; o.tour = 0; } else if (p[1] === "neuf") { S.cpOie = null; } else { o.de = 1 + Math.floor(Math.random() * 6); o.pos[o.tour] = Math.min(o.cases.length, o.pos[o.tour] + o.de); o.dern = "Équipe " + (o.tour + 1) + " : " + caseTxt(o.cases[o.pos[o.tour] - 1]); o.tour = (o.tour + 1) % o.n; } return vueOutil("oie"); }
  if (k === "adapt") { const n = $("#cpAdN").value, w = $("#cpAdW").value; if (!n) return toast("Choisis un élève"); S.formJour.adapt[n] = w; return rendre(); }
  if (k === "off" || k === "on") { setOff(p.slice(1).join(":"), k === "off"); toast(k === "off" ? "Supprimé (tu peux le remettre)" : "Remis"); return vueContenus(); }
  if (k === "xnew" || k === "xed") { S.cpEd = { b: p[1], id: p[2] || null }; S.onglet = "contenus"; return rendre(); }
  if (k === "xfin") { S.cpEd = null; rendre(); return scrollTo(0, 0); }
  if (k === "xsave") { const n = formLire(); if (!n) return; const b = S.cpEd.b; xPut(b, n); S.cpEd = null; S.cpOpen = S.cpOpen || {}; S.cpOpen[b] = true; toast("Enregistré ✓"); rendre(); return scrollTo(0, 0); }
  if (k === "xdel") { const b = p[1], id = p.slice(2).join(":"), o = b === "wod" ? ALLW.find(w => w.id === id) : LISTE[b] ? parId(LISTE[b], id) : (xItems(b).find(x => x.o.id === id) || {}).o, nom = o ? o.nom || o.t || o.a || "" : "";
    if (!confirm("Supprimer « " + nom + " » ? Une copie reste 30 jours dans la corbeille (Réglages communs).")) return; xDel(b, id, nom); toast("Supprimé"); return rendre(); }
  if (k === "xraz") { if (!confirm("Revenir à la version d'origine ?")) return; xDel(p[1], p[2], (parId(LISTE[p[1]], p[2]) || {}).nom); toast("Version d'origine remise"); return rendre(); }
  if (k === "xadd") { const b = p[1], a = (($("#cpx-" + b) || {}).value || "").trim(), a2 = (($("#cpx-" + b + "2") || {}).value || "").trim(), id = "x" + Date.now().toString(36);
    if (b === "wod") { const l = S.lecon; if (!l || !l.items.length) return toast("Compose d'abord un WOD dans l'onglet « WOD »"); if (!a) return toast("Donne un nom au WOD"); xPut("wod", wodDeLecon(l, a, !!a2)); }
    else { if (!a || (b === "lex" && !a2)) return toast(b === "lex" ? "Écris le mot et ce qu'il veut dire" : "Écris le texte"); xPut(b, b === "lex" ? { id, a, b: a2 } : { id, t: a }); }
    (S.cpOpen = S.cpOpen || {})[b] = true; toast("Ajouté ✓"); return rendre(); }
  if (k === "opton") { const c = Object.assign({}, cfg()), L = Array.isArray(c.on) ? c.on.slice() : [], o = p[1], on = !L.includes(o); c.on = on ? L.concat([o]) : L.filter(x => x !== o); stPut("cfg", c);
    if (o === "paserobs") paserObs(on); (S.cpOpen = S.cpOpen || {}).opt = true; toast((OPTS_ON.find(x => x[0] === o) || [, o])[1] + (on ? " : activé" : " : désactivé")); return rendre(); }
  if (k === "evquiz") { const c = Object.assign({}, cfg()); c.evquiz = !c.evquiz; stPut("cfg", c); (S.cpOpen = S.cpOpen || {}).opt = true; toast(c.evquiz ? "Les quiz comptent dans la proposition" : "Les quiz ne comptent plus"); return rendre(); }
  if (k === "exoff") { if (!confirm("Supprimer cette fiche d'exercice ? Tu pourras la remettre ici.")) return; S.fiches.exercices = S.fiches.exercices.filter(x => x.id !== p[1]); S.nonPublie = true; indexerDrive(); sauver(); return rendre(); }
  if (k === "exon") { const e = EXOS.find(x => x.id === p[1]); if (e && !exParId(e.id)) { S.fiches.exercices.push(JSON.parse(JSON.stringify(e))); S.nonPublie = true; indexerDrive(); sauver(); } return rendre(); }
  if (k === "toutremettre") { if (!confirm("Remettre tous les contenus supprimés ?")) return; const c = Object.assign({}, cfg()); c.off = []; stPut("cfg", c); let n = 0; EXOS.forEach(e => { if (!exParId(e.id)) { S.fiches.exercices.push(JSON.parse(JSON.stringify(e))); n++; } }); if (n) { S.nonPublie = true; indexerDrive(); sauver(); } toast("Tout est remis"); return rendre(); }
});
document.addEventListener("change", ev => { const t = ev.target;
  if (t.dataset.cpj) { S.formJour.blocs = S.formJour.blocs || {}; S.formJour.blocs[t.dataset.cpj] = t.value; return; }
  if (t.dataset.cpdur != null) { const v = +String(t.value).replace(",", "."); if (t.value === "" || isNaN(v) || v < 0) return toast("Entre un nombre de minutes"); const d = durees().slice(); d[+t.dataset.cpdur] = Math.round(v); const c = Object.assign({}, cfg()); c.durees = d; stPut("cfg", c); toast("Enregistré"); return vueContenus(); }
  if (t.dataset.cpqual != null) { S.filtre.qual = t.value; return vueBiblio(); }
  if (t.dataset.cprepere != null) { const c = Object.assign({}, cfg()); c.reperes = t.value.trim(); stPut("cfg", c); return toast("Repères enregistrés"); }
  if (t.dataset.cpsport != null) { const sp = t.value; if (!sp) return; const l = S.lecon; if (l.items.length && !confirm("Remplacer les exercices de ton WOD par une proposition pour « " + sp + " » ?")) { t.value = ""; return; }
    const n = sportWod(l, sp); if (!n) { t.value = ""; return toast("Pas assez d'exercices pour ce sport"); } sauver(); toast(n + " exercices pour " + sp + " (" + SPORTS[sp].join(", ") + ") : règle tes niveaux et tes quantités"); return rendre(); }
  if (t.dataset.cprep != null) { S.lecon.rep = t.value; sauver(); return rendre(); }
});
document.addEventListener("input", ev => { if (ev.target.dataset && ev.target.dataset.cpfc != null) { const z = $("#fcZone"); if (z) z.innerHTML = zoneMsg(zoneDeFC(+ev.target.value || 0), S.lecon.theme); return; } const t = ev.target; if (t.dataset.cpech != null) { S.lecon.ech = t.value; sauver(); const w = $("#wod"); if (w) w.innerHTML = tableauWod(S.lecon); } });

/* échelle d'un WOD : « 21-15-9 » → [{n:21},{n:15},{n:9}] ; « x1-x2-x3 » → [{m:1},{m:2},{m:3}] */
function echelle(l) { const E2 = String((l && l.ech) || "21-15-9").split(/[-\s,;/]+/).map(x => x.trim().toLowerCase()).filter(Boolean).map(x => /^x\d+([.,]\d+)?$/.test(x) ? { m: +x.slice(1).replace(",", ".") } : /^\d+$/.test(x) ? { n: +x } : null).filter(Boolean); return E2.length ? E2 : [{ n: 21 }, { n: 15 }, { n: 9 }]; }
const echTxt = l => echelle(l).map(v => v.m ? "×" + v.m : v.n).join("-");

window.CTP = { FR0, LEXIQUE, REGLES, optOn, paserObs, paserFaites, xItems, xPut, xDel, styles, EXOS, WODS, DUO, ECHAUF, DEFIS, CALME, QUAL, QUALITES, SPORTS, EXIGEANT, isOff, opt, familleDe, qualOk, vueHub, vueOutil, vuePlan, vueContenus, jourBlocsHtml, jourPoser, jourResume, aPlan, adaptPour, testHtml, testEleve, phrase, migrer, echelle, echTxt, perso, parHtml, parTxt, evResultats, evResultat, zoneMsg, repereHtml, repQte, sportHtml, sportWod, quizDe, fmtOn: k => !isOff("fmt:" + k), wodOn: w => !isOff("wod:" + w.id) };
})();
