// Exercices, séances, mobilité et étirements. Tout est modifiable ici.

// ---------- Salle ----------
// step = palier de charge (kg). ratio = charge de départ d'un débutant, en part du poids du corps.
// floor = charge minimale possible (barre vide). « Charge par haltère » dans le conseil => each.
const ex = (id, name, group, min, max, step, ratio, tip, floor = step) =>
  ({ id, name, group, min, max, step, ratio, floor, tip, mode: 'charge', compound: min === 8, each: tip.match(/^Charge (par (haltère|côté))/)?.[1] });
// ---------- Maison ---------- mode « corps » : répétitions ; mode « temps » : secondes.
const body = (id, name, group, min, max, tip, mode = 'corps') => ({ id, name, group, min, max, tip, mode, home: true });
// Barre fixe et barres parallèles : poids du corps, mais seulement en salle.
const station = (...args) => ({ ...body(...args), station: true });

export const EXERCISES = [
  ex('presse', 'Presse à cuisses', 'Cuisses', 8, 12, 5, 0.6, 'Pieds largeur d’épaules. Descends tant que le bas du dos reste collé au dossier.'),
  ex('goblet', 'Goblet squat', 'Cuisses', 8, 12, 2, 0.14, 'Haltère contre la poitrine, buste droit, talons au sol.'),
  ex('squat', 'Squat à la barre', 'Cuisses', 8, 12, 2.5, 0.3, 'Barre comprise dans la charge. Règle les sécurités du rack avant de commencer.', 20),
  ex('fentes', 'Fentes arrière, haltères', 'Cuisses', 8, 12, 2, 0.06, 'Charge par haltère. Grand pas en arrière, buste droit. Répétitions pour chaque jambe.'),
  ex('leg-ext', 'Leg extension', 'Cuisses', 10, 15, 2.5, 0.22, 'Genoux alignés avec l’axe de la machine. Redescends lentement.'),
  ex('leg-curl', 'Leg curl', 'Ischios et fessiers', 10, 15, 2.5, 0.2, 'Garde les hanches collées à la machine. Redescends lentement.'),
  ex('rdl', 'Soulevé de terre roumain, haltères', 'Ischios et fessiers', 8, 12, 2, 0.12, 'Charge par haltère. Recule les hanches, dos plat, genoux à peine fléchis.'),
  ex('hip-thrust', 'Hip thrust à la machine', 'Ischios et fessiers', 8, 12, 5, 0.3, 'Monte jusqu’à aligner buste et cuisses, sans cambrer. Serre les fessiers en haut.'),
  ex('abducteurs', 'Abducteurs à la machine', 'Ischios et fessiers', 12, 15, 2.5, 0.25, 'Ouvre les genoux sans élan, reviens lentement.'),
  ex('adducteurs', 'Adducteurs à la machine', 'Adducteurs', 12, 15, 2.5, 0.25, 'Règle une ouverture confortable. Referme sans à-coup.'),
  ex('mollets', 'Mollets à la machine', 'Mollets', 10, 15, 5, 0.3, 'Amplitude complète, une seconde de pause en haut et en bas.'),
  ex('dev-couche-h', 'Développé couché, haltères', 'Pectoraux', 8, 12, 2, 0.1, 'Charge par haltère. Omoplates serrées, coudes à environ 45° du buste.'),
  ex('dev-couche', 'Développé couché, barre', 'Pectoraux', 8, 12, 2.5, 0.3, 'Barre comprise dans la charge. Demande une parade ou utilise les sécurités.', 20),
  ex('chest-press', 'Développé à la machine', 'Pectoraux', 8, 12, 2.5, 0.2, 'Poignées à hauteur de poitrine, omoplates contre le dossier.'),
  ex('dev-incline', 'Développé incliné, haltères', 'Pectoraux', 8, 12, 2, 0.09, 'Charge par haltère. Banc incliné à environ 30°.'),
  ex('pec-deck', 'Écarté à la machine', 'Pectoraux', 12, 15, 2.5, 0.18, 'Coudes légèrement fléchis. Ouvre sans forcer sur les épaules.'),
  ex('tirage-v', 'Tirage vertical', 'Dos', 8, 12, 2.5, 0.33, 'Tire la barre vers le haut de la poitrine, coudes vers le bas, sans te balancer.'),
  ex('rowing-p', 'Rowing assis à la poulie', 'Dos', 8, 12, 2.5, 0.33, 'Buste fixe. Tire vers le nombril et serre les omoplates.'),
  ex('rowing-m', 'Rowing à la machine', 'Dos', 8, 12, 2.5, 0.28, 'Poitrine contre l’appui. Ramène les coudes vers l’arrière.'),
  ex('rowing-h', 'Rowing à un bras, haltère', 'Dos', 8, 12, 2, 0.13, 'Une main sur le banc, dos plat. Répétitions pour chaque bras.'),
  ex('dev-epaules', 'Développé épaules à la machine', 'Épaules', 8, 12, 2.5, 0.14, 'Dos contre le dossier. Pousse sans hausser les épaules.'),
  ex('dev-epaules-h', 'Développé épaules, haltères', 'Épaules', 8, 12, 2, 0.07, 'Charge par haltère. Assis, abdos serrés, sans cambrer.'),
  ex('elev-lat', 'Élévations latérales, haltères', 'Épaules', 12, 15, 1, 0.045, 'Charge par haltère. Monte à hauteur d’épaules, sans élan.'),
  ex('elev-lat-m', 'Élévations latérales à la machine', 'Épaules', 12, 15, 2.5, 0.12, 'Pousse avec les coudes jusqu’à hauteur d’épaules.'),
  ex('oiseau', 'Arrière d’épaules à la machine', 'Épaules', 12, 15, 2.5, 0.12, 'Ouvre les bras vers l’arrière sans bouger le buste.'),
  ex('curl', 'Curl, haltères', 'Biceps', 10, 15, 1, 0.07, 'Charge par haltère. Coudes le long du corps, sans balancer le buste.'),
  ex('curl-marteau', 'Curl marteau, haltères', 'Biceps', 10, 15, 1, 0.07, 'Charge par haltère. Paumes face à face, coudes fixes.'),
  ex('curl-poulie', 'Curl à la poulie', 'Biceps', 10, 15, 2.5, 0.13, 'Coudes fixes, redescends lentement jusqu’à tendre les bras.'),
  ex('triceps-poulie', 'Extension triceps à la poulie', 'Triceps', 10, 15, 2.5, 0.14, 'Coudes collés au corps, tends complètement les bras.'),
  ex('triceps-nuque', 'Extension triceps au-dessus de la tête, poulie', 'Triceps', 10, 15, 2.5, 0.1, 'Dos à la poulie. Coudes vers l’avant, buste stable.'),
  ex('crunch-m', 'Crunch à la machine', 'Abdos', 10, 15, 2.5, 0.2, 'Enroule le buste en soufflant. Ne tire pas avec les bras.'),
  ex('crunch-p', 'Crunch à la poulie', 'Abdos', 10, 15, 2.5, 0.2, 'À genoux. Enroule la colonne, hanches immobiles.'),

  ex('squat-sumo', 'Squat sumo, haltère', 'Adducteurs', 10, 15, 2, 0.16, 'Pieds très écartés, pointes vers l’extérieur. Un haltère tenu entre les jambes.'),
  ex('fentes-lat', 'Fentes latérales, haltère', 'Ischios et fessiers', 8, 12, 2, 0.08, 'Haltère contre la poitrine. Grand pas de côté, hanches en arrière. Répétitions par jambe.'),
  ex('hip-thrust-b', 'Hip thrust à la barre', 'Ischios et fessiers', 8, 12, 2.5, 0.35, 'Barre comprise dans la charge, avec une protection sur les hanches. Haut du dos sur le banc.', 20),
  ex('leg-curl-h', 'Leg curl allongé, haltère', 'Ischios et fessiers', 10, 15, 1, 0.05, 'Sur le ventre, haltère coincé entre les pieds. Mouvement lent, commence très léger.'),
  ex('mollets-h', 'Mollets debout, haltères', 'Mollets', 10, 15, 2, 0.12, 'Charge par haltère. Avant des pieds sur une marche stable, amplitude complète.'),
  ex('ecarte-h', 'Écarté couché, haltères', 'Pectoraux', 12, 15, 1, 0.055, 'Charge par haltère. Coudes légèrement fléchis, descends jusqu’à hauteur d’épaules.'),
  ex('pullover', 'Pull-over, haltère', 'Dos', 8, 12, 2, 0.13, 'Allongé sur le banc, haltère tenu à deux mains. Descends derrière la tête sans cambrer.'),
  ex('rowing-b', 'Rowing buste penché, barre', 'Dos', 8, 12, 2.5, 0.3, 'Barre comprise dans la charge. Dos plat, buste incliné, tire vers le nombril.', 20),
  ex('oiseau-h', 'Oiseau, haltères', 'Épaules', 12, 15, 1, 0.035, 'Charge par haltère. Buste penché, dos plat, ouvre les bras sans élan.'),
  ex('triceps-h', 'Extension au-dessus de la tête, haltère', 'Triceps', 10, 15, 2, 0.09, 'Un haltère tenu à deux mains. Coudes vers l’avant, sans cambrer.'),
  ex('triceps-front', 'Extension couchée, haltères', 'Triceps', 10, 15, 1, 0.05, 'Charge par haltère. Sur le banc, coudes fixes, descends vers les tempes.'),
  ex('crunch-h', 'Crunch lesté, haltère', 'Abdos', 10, 15, 1, 0.05, 'Haltère contre la poitrine. Décolle les omoplates en soufflant.'),
  ex('twist-h', 'Rotations assises, haltère', 'Abdos', 10, 15, 1, 0.05, 'Buste incliné, dos long. Tourne les épaules. Répétitions par côté.'),

  // Station de câbles (« cable jungle »)
  ex('ecarte-p', 'Écarté aux deux poulies, debout', 'Pectoraux', 12, 15, 2.5, 0.08, 'Charge par côté. Poulies hautes, un pas en avant. Referme les bras devant toi, coudes à peine fléchis.'),
  ex('tirage-bras', 'Tirage bras tendus à la poulie haute', 'Dos', 10, 15, 2.5, 0.15, 'Buste légèrement penché, bras presque tendus. Ramène la barre vers les cuisses en serrant le dos.'),
  ex('face-pull', 'Tirage vers le visage, corde', 'Épaules', 12, 15, 2.5, 0.13, 'Poulie à hauteur des yeux. Tire la corde vers le visage, coudes hauts et ouverts.'),
  ex('elev-lat-p', 'Élévation latérale à la poulie basse', 'Épaules', 12, 15, 1.25, 0.04, 'Le câble passe devant toi. Monte à hauteur d’épaule, sans élan. Répétitions pour chaque bras.'),
  ex('kickback-p', 'Extension de hanche à la poulie basse', 'Ischios et fessiers', 12, 15, 2.5, 0.08, 'Sangle à la cheville, mains en appui. Pousse la jambe en arrière sans cambrer. Répétitions pour chaque jambe.'),
  ex('rotation-p', 'Rotation du buste à la poulie', 'Abdos', 10, 15, 2.5, 0.1, 'Poulie à hauteur de poitrine, de côté. Tourne les épaules, bassin stable. Répétitions pour chaque côté.'),
  // Barre
  ex('rdl-b', 'Soulevé de terre roumain, barre', 'Ischios et fessiers', 8, 12, 2.5, 0.35, 'Barre comprise dans la charge. Elle glisse le long des cuisses, hanches en arrière, dos plat.', 20),
  ex('sdt', 'Soulevé de terre, barre', 'Ischios et fessiers', 8, 12, 5, 0.45, 'Barre comprise dans la charge. Barre contre les tibias, dos plat, pousse dans le sol. Demande qu’on vérifie ton geste au début.', 20),
  ex('dev-mil', 'Développé militaire, barre', 'Épaules', 8, 12, 2.5, 0.22, 'Barre comprise dans la charge. Debout, fessiers et abdos serrés, pousse sans cambrer.', 20),
  ex('curl-b', 'Curl, barre EZ', 'Biceps', 10, 15, 2.5, 0.17, 'Barre comprise dans la charge. Coudes fixes le long du corps, sans balancer le buste.', 10),
  ex('dev-serre', 'Développé couché prise serrée, barre', 'Triceps', 8, 12, 2.5, 0.27, 'Barre comprise dans la charge. Mains à largeur d’épaules, coudes près du corps. Utilise les sécurités.', 20),

  body('m-squat', 'Squat', 'Cuisses', 12, 20, 'Pieds largeur d’épaules, talons au sol, buste droit.'),
  body('m-squat-pause', 'Squat lent avec pause', 'Cuisses', 10, 15, 'Descends en 3 secondes, tiens 2 secondes en bas, remonte.'),
  body('m-squat-cosaque', 'Squat cosaque', 'Cuisses', 6, 12, 'Jambes très écartées, descends sur une jambe, l’autre reste tendue. Répétitions par jambe.'),
  body('m-fentes', 'Fentes arrière', 'Cuisses', 8, 15, 'Grand pas en arrière, buste droit. Répétitions par jambe.'),
  body('m-fentes-lentes', 'Fentes arrière lentes', 'Cuisses', 8, 15, 'Descends en 3 secondes, pause d’une seconde en bas. Répétitions par jambe.'),
  body('m-pont', 'Pont fessier', 'Ischios et fessiers', 12, 20, 'Sur le dos, talons près des fesses. Monte le bassin sans cambrer.'),
  body('m-pont-1', 'Pont fessier sur une jambe', 'Ischios et fessiers', 8, 15, 'Bassin horizontal du début à la fin. Répétitions par jambe.'),
  body('m-pont-1-pause', 'Pont sur une jambe avec pause', 'Ischios et fessiers', 8, 15, 'Tiens 3 secondes en haut. Répétitions par jambe.'),
  body('m-ischios', 'Pont talons éloignés', 'Ischios et fessiers', 10, 15, 'Comme le pont, pieds plus loin des fesses. Tu dois sentir l’arrière des cuisses.'),
  body('m-ischios-marche', 'Pont avec marche', 'Ischios et fessiers', 6, 12, 'En position de pont, éloigne les pieds à petits pas puis reviens : une répétition.'),
  body('m-mollets', 'Mollets debout', 'Mollets', 15, 25, 'Monte sur la pointe des pieds, une seconde de pause en haut.'),
  body('m-mollets-1', 'Mollets sur une jambe', 'Mollets', 10, 20, 'Une main au mur pour l’équilibre. Répétitions par jambe.'),
  body('m-pompes-g', 'Pompes sur les genoux', 'Pectoraux', 8, 15, 'Corps aligné des genoux aux épaules, coudes à environ 45°.'),
  body('m-pompes', 'Pompes', 'Pectoraux', 6, 15, 'Corps gainé, poitrine près du sol, coudes à environ 45°.'),
  body('m-pompes-lentes', 'Pompes lentes', 'Pectoraux', 6, 12, 'Descends en 3 secondes, pause d’une seconde en bas.'),
  body('m-pompes-archer', 'Pompes archer', 'Pectoraux', 4, 10, 'Mains très écartées, descends vers une main, l’autre bras se tend. Répétitions par côté.'),
  body('m-epaules-tap', 'Touches d’épaules en planche', 'Épaules', 8, 15, 'En planche bras tendus, touche l’épaule opposée sans bouger le bassin. Répétitions par côté.'),
  body('m-piquees', 'Pompes piquées', 'Épaules', 6, 12, 'Fesses hautes, corps en V inversé. Descends le haut du crâne vers le sol, avec contrôle.'),
  body('m-piquees-lentes', 'Pompes piquées lentes', 'Épaules', 6, 12, 'Descends en 3 secondes, avance un peu la tête devant les mains.'),
  body('m-superman', 'Superman', 'Dos', 10, 15, 'Sur le ventre, décolle bras et jambes, tiens 2 secondes. Regarde le sol.'),
  body('m-anges', 'Anges au sol', 'Dos', 8, 15, 'Sur le ventre, bras décollés : passe-les des hanches au-dessus de la tête en serrant les omoplates.'),
  body('m-nageur', 'Nageur avec pause', 'Dos', 8, 12, 'Comme l’ange au sol, avec 2 secondes de pause bras en haut et en bas.'),
  body('m-triceps-g', 'Pompes serrées sur les genoux', 'Triceps', 8, 15, 'Mains sous les épaules, coudes le long du corps.'),
  body('m-triceps', 'Pompes serrées', 'Triceps', 6, 15, 'Mains sous les épaules, coudes le long du corps, corps gainé.'),
  body('m-deadbug', 'Dead bug', 'Abdos', 8, 12, 'Sur le dos, allonge bras et jambe opposés, bas du dos collé au sol. Répétitions par côté.'),
  body('m-crunch-inv', 'Crunch inversé', 'Abdos', 10, 15, 'Sur le dos, ramène les genoux vers la poitrine en décollant le bassin, sans élan.'),
  body('m-planche-g', 'Planche sur les genoux', 'Abdos', 20, 45, 'Coudes sous les épaules, corps aligné des genoux à la tête.', 'temps'),
  body('m-planche', 'Planche', 'Abdos', 20, 60, 'Coudes sous les épaules, fessiers et abdos serrés.', 'temps'),
  body('m-planche-longue', 'Planche bras avancés', 'Abdos', 15, 40, 'Comme la planche, coudes avancés devant les épaules.', 'temps'),
  body('m-lateral-g', 'Planche latérale sur les genoux', 'Abdos', 15, 40, 'Coude sous l’épaule, bassin haut. Durée par côté.', 'temps'),
  body('m-lateral', 'Planche latérale', 'Abdos', 15, 45, 'Coude sous l’épaule, corps aligné. Durée par côté.', 'temps'),

  station('tractions-e', 'Tractions avec élastique', 'Dos', 5, 12, 'Genoux dans l’élastique accroché à la barre. Plus il est épais, plus il aide. Tire les coudes vers le bas.'),
  station('tractions', 'Tractions à la barre fixe', 'Dos', 3, 12, 'Mains un peu plus larges que les épaules. Monte le menton à la barre, redescends lentement.'),
  station('dips', 'Dips aux barres parallèles', 'Triceps', 4, 12, 'Descends jusqu’à avoir les bras à l’horizontale, pas plus bas. Épaules basses.'),
  station('releve-genoux', 'Relevé de genoux suspendu', 'Abdos', 6, 15, 'Suspendu à la barre. Monte les genoux en enroulant le bassin, sans te balancer.'),
];

// À la maison la charge ne change pas : on passe à la variante suivante, plus difficile.
export const CHAINS = {
  squat: ['m-squat', 'm-squat-pause', 'm-squat-cosaque'],
  fentes: ['m-fentes', 'm-fentes-lentes'],
  pont: ['m-pont', 'm-pont-1', 'm-pont-1-pause'],
  ischios: ['m-ischios', 'm-ischios-marche'],
  mollets: ['m-mollets', 'm-mollets-1'],
  pompes: ['m-pompes-g', 'm-pompes', 'm-pompes-lentes', 'm-pompes-archer'],
  epaules: ['m-epaules-tap', 'm-piquees', 'm-piquees-lentes'],
  dos: ['m-superman', 'm-anges', 'm-nageur'],
  triceps: ['m-triceps-g', 'm-triceps'],
  abdos: ['m-deadbug', 'm-crunch-inv'],
  planche: ['m-planche-g', 'm-planche', 'm-planche-longue'],
  lateral: ['m-lateral-g', 'm-lateral'],
};

// Chaque séance en salle mélange poids libres et machines (moitié de poids libres au moins).
// L'ordre compte : une séance courte garde les premiers exercices.
// Les petits exercices (à partir du 5e) sont les mêmes d'une séance à l'autre : on les apprend vite et on y progresse.
// La variété vient du cycle suivant, avec VARIATIONS.
// maison = suites de variantes (CHAINS) qui travaillent les mêmes zones.
export const WORKOUTS = {
  A: { name: 'Corps entier A', zone: 'tout',
    salle: ['goblet', 'dev-couche-h', 'tirage-v', 'leg-curl', 'elev-lat', 'crunch-m', 'curl', 'triceps-poulie'],
    maison: ['squat', 'pompes', 'dos', 'pont', 'abdos', 'epaules', 'mollets', 'planche'] },
  B: { name: 'Corps entier B', zone: 'tout',
    salle: ['rdl', 'dev-epaules-h', 'rowing-p', 'leg-ext', 'mollets-h', 'curl', 'triceps-poulie', 'crunch-m'],
    maison: ['fentes', 'epaules', 'dos', 'ischios', 'pompes', 'lateral', 'mollets', 'triceps'] },
  C: { name: 'Corps entier C', zone: 'tout',
    salle: ['presse', 'dev-incline', 'rowing-h', 'hip-thrust', 'elev-lat', 'triceps-poulie', 'curl', 'crunch-m'],
    maison: ['squat', 'pompes', 'dos', 'pont', 'lateral', 'triceps', 'fentes', 'planche'] },
  H1: { name: 'Haut du corps 1', zone: 'haut',
    salle: ['dev-couche-h', 'tirage-v', 'dev-epaules-h', 'rowing-h', 'elev-lat', 'curl', 'triceps-poulie', 'face-pull'],
    maison: ['pompes', 'dos', 'epaules', 'planche', 'triceps', 'abdos'] },
  B1: { name: 'Bas du corps 1', zone: 'bas',
    salle: ['goblet', 'rdl', 'leg-ext', 'leg-curl', 'mollets-h', 'crunch-m', 'fentes-lat', 'adducteurs'],
    maison: ['squat', 'pont', 'fentes', 'mollets', 'abdos', 'ischios', 'lateral'] },
  H2: { name: 'Haut du corps 2', zone: 'haut',
    salle: ['dev-incline', 'rowing-b', 'chest-press', 'rowing-p', 'elev-lat', 'curl', 'triceps-poulie', 'face-pull'],
    maison: ['epaules', 'dos', 'pompes', 'lateral', 'triceps', 'planche'] },
  B2: { name: 'Bas du corps 2', zone: 'bas',
    salle: ['presse', 'hip-thrust-b', 'fentes', 'leg-curl', 'mollets-h', 'crunch-m', 'fentes-lat', 'adducteurs'],
    maison: ['fentes', 'ischios', 'squat', 'mollets', 'planche', 'pont', 'abdos'] },
};

// Push Pull Legs. partie = muscles vraiment sollicités : pousser le lendemain de tirer ne gêne pas la récupération.
Object.assign(WORKOUTS, {
  P: { name: 'Push, pousser', zone: 'haut', partie: 'push',
    salle: ['dev-couche-h', 'dev-epaules-h', 'chest-press', 'elev-lat', 'triceps-poulie', 'ecarte-p', 'triceps-front', 'elev-lat-p'],
    maison: ['pompes', 'epaules', 'triceps', 'planche', 'abdos', 'lateral'] },
  T: { name: 'Pull, tirer', zone: 'haut', partie: 'pull',
    salle: ['tirage-v', 'rowing-b', 'rowing-p', 'curl-marteau', 'face-pull', 'curl-poulie', 'pullover', 'curl-b'],
    maison: ['dos', 'pont', 'planche', 'lateral', 'ischios', 'abdos'] },
  J: { name: 'Legs, jambes', zone: 'bas', partie: 'legs',
    salle: ['goblet', 'rdl', 'presse', 'leg-curl', 'mollets-h', 'crunch-m', 'leg-ext', 'hip-thrust-b'],
    maison: ['squat', 'pont', 'fentes', 'mollets', 'abdos', 'ischios', 'lateral'] },
});
// Au choix dans les réglages. Les trois séances tournent, quel que soit le nombre de jours.
export const PPL = ['P', 'T', 'J'];
// Arrière d'épaule : les seuls exercices d'épaules qui vont avec une séance où l'on tire.
export const REAR = ['face-pull', 'oiseau', 'oiseau-h'];

// Séances selon le nombre de jours par semaine.
export const SPLITS = {
  2: { keys: ['A', 'B'], days: 'par exemple lundi et jeudi' },
  3: { keys: ['A', 'B', 'C'], days: 'par exemple lundi, mercredi et vendredi' },
  4: { keys: ['H1', 'B1', 'H2', 'B2'], days: 'par exemple lundi, mardi, jeudi et vendredi' },
};

export const LEVELS = [
  { name: 'Débutant', hint: '0 à 6 mois', factor: 1 },
  { name: 'Intermédiaire', hint: '6 mois à 3 ans', factor: 1.35 },
  { name: 'Avancé', hint: 'plus de 3 ans', factor: 1.7 },
];
// À partir du niveau intermédiaire, ces exercices passent à la barre.
export const BARBELL = { goblet: 'squat', 'dev-couche-h': 'dev-couche', rdl: 'rdl-b', 'dev-epaules-h': 'dev-mil' };
// Exercices aux câbles : ils se font à la station de poulies.
export const CABLES = ['tirage-v', 'rowing-p', 'curl-poulie', 'triceps-poulie', 'triceps-nuque', 'crunch-p', 'ecarte-p', 'tirage-bras', 'face-pull', 'elev-lat-p', 'kickback-p', 'rotation-p'];

// Équivalent en poids libres de chaque machine ou poulie. Sert aussi à reconnaître les machines.
export const FREE = {
  presse: 'goblet', 'leg-ext': 'fentes', 'leg-curl': 'leg-curl-h', 'hip-thrust': 'hip-thrust-b',
  abducteurs: 'fentes-lat', adducteurs: 'squat-sumo', mollets: 'mollets-h', 'chest-press': 'dev-couche-h',
  'pec-deck': 'ecarte-h', 'tirage-v': 'pullover', 'rowing-p': 'rowing-h', 'rowing-m': 'rowing-b',
  'dev-epaules': 'dev-epaules-h', 'elev-lat-m': 'elev-lat', oiseau: 'oiseau-h', 'curl-poulie': 'curl',
  'triceps-poulie': 'triceps-h', 'triceps-nuque': 'triceps-front', 'crunch-m': 'crunch-h', 'crunch-p': 'twist-h',
  'ecarte-p': 'ecarte-h', 'tirage-bras': 'pullover', 'face-pull': 'oiseau-h', 'elev-lat-p': 'elev-lat', 'kickback-p': 'hip-thrust-b', 'rotation-p': 'twist-h',
};

// ---------- Évolution : un cycle = 3 phases de 4 semaines, puis 1 semaine légère ----------
// time = minutes par série, repos compris [grands exercices, autres, maison].
// La phase Volume raccourcit les repos : plus de séries tiennent dans le même temps.
export const PHASES = [
  { name: 'Bases', weeks: 4, goal: 'apprendre les gestes, séries longues', rest: 'environ 2 min de repos', time: [2.5, 2, 2], extraSet: false },
  { name: 'Volume', weeks: 4, goal: 'plus de séries, repos plus courts', rest: 'environ 1 min 15 de repos', time: [1.9, 1.6, 1.6], extraSet: true },
  { name: 'Force', weeks: 4, goal: 'moins de répétitions, plus lourd', rest: 'environ 2 min de repos', time: [2.5, 2, 2], extraSet: true },
  { name: 'Récupération', weeks: 1, goal: 'charges et séries réduites pour récupérer', rest: 'environ 2 min de repos', time: [2.5, 2, 2], extraSet: false },
];
export const RECOVERY = 3; // indice de la semaine légère

// ---------- Objectifs ----------
// reps = répétitions par phase, [grands exercices, autres]. cardio = minutes en début de séance (5 au maximum pour une séance de 45 min, 3 pour les objectifs qui demandent plus de repos ou d’étirements).
const CLASSIC = [[[10, 15], [12, 15]], [[8, 12], [10, 15]], [[6, 10], [10, 12]]];
const GENTLE = [[[12, 15], [12, 15]], [[10, 15], [10, 15]], [[8, 12], [10, 12]]];
export const GOALS = {
  muscle: { name: 'Prise de muscle', hint: 'plus de volume, poids qui monte doucement', reps: CLASSIC, cardio: 5,
    advice: 'Vise une hausse lente du poids. Mange assez, avec des protéines à chaque repas.' },
  perte: { name: 'Perte de poids', hint: 'garder le muscle, ajouter du cardio', reps: CLASSIC, cardio: 10,
    advice: 'La muscu aide à garder ton muscle, la perte vient surtout de l’alimentation. Marche aussi les jours sans séance.' },
  force: { name: 'Force', hint: 'charges lourdes, repos longs', reps: [[[8, 12], [10, 15]], [[6, 10], [8, 12]], [[5, 8], [8, 12]]], cardio: 3, extraRest: 0.5,
    advice: 'Prends tout ton repos entre les séries et garde un geste propre avant d’ajouter du poids.' },
  forme: { name: 'Remise en forme', hint: 'séances simples et cardio', reps: GENTLE, cardio: 10,
    advice: 'Repère de l’OMS : 150 min d’activité modérée par semaine, la marche rapide compte.' },
  souplesse: { name: 'Souplesse', hint: 'étirements plus longs', reps: GENTLE, cardio: 3, stretch: 2,
    advice: 'La régularité compte plus que l’intensité : ajoute des étirements seuls les jours de repos.' },
};
// Un cycle sur deux, ces exercices changent pour continuer à progresser.
export const VARIATIONS = {
  presse: 'squat', goblet: 'fentes', fentes: 'goblet', 'leg-ext': 'fentes', 'dev-couche-h': 'dev-incline', 'dev-couche': 'dev-incline', 'dev-incline': 'dev-couche',
  'rowing-p': 'rowing-b', 'rowing-m': 'rowing-b', 'rowing-h': 'rowing-m', 'dev-epaules': 'dev-epaules-h', 'hip-thrust': 'hip-thrust-b',
  curl: 'curl-poulie', 'curl-poulie': 'curl', 'triceps-poulie': 'triceps-h', 'triceps-front': 'triceps-nuque',
  'crunch-m': 'crunch-p', 'crunch-p': 'crunch-m', 'pec-deck': 'ecarte-h', 'ecarte-h': 'pec-deck', oiseau: 'oiseau-h',
  'ecarte-p': 'ecarte-h', 'face-pull': 'oiseau-h', 'elev-lat-p': 'elev-lat', 'curl-b': 'curl-marteau', 'rotation-p': 'crunch-h', 'kickback-p': 'fentes-lat',
};

export const DURATIONS = [45, 60, 90];
export const STRETCH_MINUTES = { 45: 5, 60: 7, 90: 10 };

// ---------- Cardio (en premier) ----------
// Dépense, en multiples de la dépense au repos (MET), pour l'estimation des calories. Repos entre les séries compris.
// Source : 2024 Adult Compendium of Physical Activities, effort modéré (codes 02054, 02056, 02101, 17358, 01218, 02048, 02071, 02022).
export const METS = { salle: 3.5, maison: 3, souple: 2.3 };
export const CARDIO_MAX = 60;
export const CARDIO = [
  { id: 'c-tapis', name: 'Marche rapide sur tapis', met: 4.8, place: 'salle', tip: 'Ajoute un peu de pente plutôt que de courir. Sans te tenir aux barres.' },
  { id: 'c-velo', name: 'Vélo', met: 5.8, place: 'salle', tip: 'Selle réglée pour garder le genou à peine fléchi en bas.' },
  { id: 'c-elliptique', name: 'Vélo elliptique', met: 5, place: 'salle', tip: 'Buste droit, pousse avec les jambes et accompagne avec les bras.' },
  { id: 'c-rameur', name: 'Rameur', met: 5, place: 'salle', tip: 'Pousse avec les jambes, puis tire les bras. Dos long.' },
  { id: 'c-genoux', name: 'Montées de genoux', met: 3.8, place: 'maison', tip: 'Sur place, à ton rythme. En version douce, marche en levant les genoux.' },
  { id: 'c-jacks', name: 'Jumping jacks', met: 3.8, place: 'maison', tip: 'Réceptions souples. En version douce, écarte un pied après l’autre, sans sauter.' },
];

// ---------- Mobilité (avant) : mouvements dynamiques, environ 45 s chacun ----------
export const MOBILITY = [
  { id: 'chat-vache', name: 'Dos rond, dos creux', zone: 'tout', dose: '8 répétitions', tip: 'À quatre pattes, bouge lentement au rythme de ta respiration.' },
  { id: 'cercles-bras', name: 'Grands cercles de bras', zone: 'haut', dose: '10 dans chaque sens', tip: 'Amplitude progressive, sans hausser les épaules.' },
  { id: 'balance-jambe', name: 'Balancés de jambe', zone: 'bas', dose: '10 par jambe', tip: 'Une main en appui, d’avant en arrière, buste droit.' },
  { id: 'rotation-buste', name: 'Rotations du buste à quatre pattes', zone: 'haut', dose: '6 par côté', tip: 'Une main derrière la tête, ouvre le coude vers le plafond.' },
  { id: 'fente-rotation', name: 'Fente avec rotation', zone: 'bas', dose: '5 par côté', tip: 'En grande fente, tourne le buste vers la jambe avant.' },
  { id: 'pompe-omoplates', name: 'Pompes d’omoplates', zone: 'haut', dose: '10 répétitions', tip: 'Bras tendus en planche ou au mur, rapproche puis écarte les omoplates.' },
  { id: 'squat-leger', name: 'Squats sans charge', zone: 'bas', dose: '10 répétitions', tip: 'Descends un peu plus bas à chaque répétition.' },
];

// ---------- Étirements (après ou seuls) : 30 s par côté, sur un tapis ----------
export const STRETCHES = [
  { id: 'e-quadri', name: 'Avant de la cuisse', groups: ['Cuisses'], sides: true, tip: 'Allongé sur le côté, ramène le talon vers la fesse, genoux proches.' },
  { id: 'e-pecs', name: 'Poitrine au sol', groups: ['Pectoraux', 'Épaules', 'Biceps'], sides: true, tip: 'Sur le ventre, un bras tendu sur le côté. Roule doucement vers ce bras.' },
  { id: 'e-dos', name: 'Posture de l’enfant', groups: ['Dos', 'Épaules'], sides: false, tip: 'Fesses vers les talons, bras loin devant, front au sol.' },
  { id: 'e-ischios', name: 'Arrière de la cuisse', groups: ['Ischios et fessiers'], sides: true, tip: 'Sur le dos, une jambe levée, mains derrière la cuisse. Genou à peine fléchi.' },
  { id: 'e-fessiers', name: 'Fessiers, jambe croisée', groups: ['Ischios et fessiers', 'Cuisses'], sides: true, tip: 'Sur le dos, cheville sur le genou opposé, tire la cuisse vers toi.' },
  { id: 'e-triceps', name: 'Triceps derrière la tête', groups: ['Triceps', 'Dos'], sides: true, tip: 'Main entre les omoplates, l’autre main guide le coude.' },
  { id: 'e-mollets', name: 'Mollets en V inversé', groups: ['Mollets'], sides: true, tip: 'Mains au sol, fesses hautes, pousse un talon vers le sol.' },
  { id: 'e-epaule', name: 'Bras croisé devant', groups: ['Épaules'], sides: true, tip: 'Ramène le bras tendu contre la poitrine, épaule basse.' },
  { id: 'e-hanche', name: 'Avant de la hanche', groups: ['Cuisses', 'Abdos'], sides: true, tip: 'Un genou au sol, serre la fesse et avance le bassin sans cambrer.' },
  { id: 'e-papillon', name: 'Papillon', groups: ['Adducteurs', 'Cuisses'], sides: false, tip: 'Assis, plantes de pieds jointes, dos long, laisse descendre les genoux.' },
  { id: 'e-abdos', name: 'Sphinx', groups: ['Abdos'], sides: false, tip: 'Sur le ventre, en appui sur les avant-bras, épaules basses. Arrête si le bas du dos pince.' },
  { id: 'e-avantbras', name: 'Avant-bras et biceps', groups: ['Biceps'], sides: true, tip: 'Bras tendu devant toi, paume vers le haut, tire les doigts vers le bas.' },
  { id: 'e-torsion', name: 'Torsion allongée', groups: ['Dos'], sides: true, tip: 'Sur le dos, genoux d’un côté, épaules au sol, regard de l’autre côté.' },
];

// ---------- Douleurs : exercices, mobilité et étirements écartés ----------
export const PAINS = {
  dos: { name: 'Dos', avoid: ['squat', 'rdl', 'rowing-b', 'hip-thrust-b', 'oiseau-h', 'squat-sumo', 'pullover', 'crunch-m', 'crunch-p', 'crunch-h', 'twist-h',
    'rdl-b', 'sdt', 'dev-mil', 'rotation-p', 'releve-genoux', 'c-rameur', 'm-superman', 'm-crunch-inv', 'fente-rotation', 'e-torsion', 'e-abdos', 'y-pince', 'y-pince-assise'] },
  epaules: { name: 'Épaules', avoid: ['dev-couche', 'dev-incline', 'dev-epaules', 'dev-epaules-h', 'elev-lat', 'elev-lat-m', 'ecarte-h', 'pec-deck', 'pullover',
    'triceps-h', 'triceps-nuque', 'ecarte-p', 'tirage-bras', 'elev-lat-p', 'dev-mil', 'dev-serre', 'tractions', 'tractions-e', 'dips', 'releve-genoux', 'c-jacks', 'm-piquees', 'm-piquees-lentes', 'm-pompes-archer', 'm-anges', 'm-nageur', 'cercles-bras', 'e-pecs', 'e-triceps', 'y-chien', 'y-montagne', 'y-guerrier'] },
  genoux: { name: 'Genoux', avoid: ['squat', 'goblet', 'fentes', 'fentes-lat', 'squat-sumo', 'leg-ext', 'm-squat-pause', 'm-squat-cosaque', 'm-fentes', 'm-fentes-lentes',
    'c-jacks', 'squat-leger', 'fente-rotation', 'e-quadri', 'e-hanche', 'e-dos', 'y-guerrier', 'y-arbre'] },
};

// ---------- Zone prioritaire ----------
export const FOCUS = {
  pecs: { name: 'Pectoraux', groups: ['Pectoraux'] },
  dos: { name: 'Dos', groups: ['Dos'] },
  epaules: { name: 'Épaules', groups: ['Épaules'] },
  bras: { name: 'Bras', groups: ['Biceps', 'Triceps'] },
  cuisses: { name: 'Cuisses', groups: ['Cuisses'] },
  fessiers: { name: 'Fessiers', groups: ['Ischios et fessiers'] },
  abdos: { name: 'Abdos', groups: ['Abdos'] },
};

// Séance de yoga pour débutant, dans l'ordre de passage. Durées en dizaines de secondes, une respiration complète chacune.
// base = durée normale, max = limite, rang = priorité quand la séance est courte. sides = à faire de chaque côté.
export const YOGA = [
  { id: 'y-assise', name: 'Assise, respiration', groups: [], base: 5, max: 18, rang: 1, tip: 'Assis jambes croisées, sur un coussin si besoin. Dos long, épaules basses, yeux fermés si tu veux.' },
  { id: 'chat-vache', name: 'Chat-vache', groups: ['Dos'], base: 5, max: 12, rang: 2, tip: 'À quatre pattes. Creuse le dos en inspirant, arrondis-le en expirant.' },
  { id: 'e-dos', name: 'Posture de l’enfant', groups: ['Dos', 'Épaules'], base: 5, max: 9, rang: 3, tip: 'Fesses vers les talons, bras loin devant, front au sol.' },
  { id: 'y-chien', name: 'Chien tête en bas', groups: ['Mollets', 'Ischios et fessiers'], base: 4, max: 6, rang: 4, tip: 'Mains et pieds au sol, bassin vers le haut. Garde les genoux pliés si l’arrière des cuisses tire.' },
  { id: 'y-montagne', name: 'Montagne, bras levés', groups: ['Épaules'], base: 4, max: 6, rang: 9, tip: 'Debout. Lève les bras en inspirant, redescends-les en expirant.' },
  { id: 'y-pince', name: 'Pince debout', groups: ['Ischios et fessiers'], base: 4, max: 6, rang: 10, tip: 'Genoux pliés, laisse pendre la tête et les bras. Remonte lentement.' },
  { id: 'e-hanche', name: 'Fente basse', groups: ['Cuisses'], sides: true, base: 4, max: 7, rang: 6, tip: 'Un genou au sol, l’autre pied devant. Avance doucement le bassin.' },
  { id: 'y-guerrier', name: 'Guerrier 2', groups: ['Cuisses', 'Épaules'], sides: true, base: 4, max: 5, rang: 8, tip: 'Pieds très écartés, genou avant plié au-dessus de la cheville, bras tendus. Regarde ta main avant.' },
  { id: 'y-arbre', name: 'Arbre', groups: ['Cuisses'], sides: true, base: 4, max: 5, rang: 13, tip: 'Pied contre le mollet ou la cuisse, jamais contre le genou. Reste près d’un mur pour l’équilibre.' },
  { id: 'e-abdos', name: 'Sphinx', groups: ['Abdos'], base: 4, max: 7, rang: 7, tip: 'Sur le ventre, avant-bras au sol, poitrine ouverte. Garde les fesses souples.' },
  { id: 'y-pont', name: 'Pont', groups: ['Ischios et fessiers'], base: 4, max: 6, rang: 5, tip: 'Sur le dos, pieds à plat. Pousse dans les pieds et lève le bassin, nuque relâchée.' },
  { id: 'e-papillon', name: 'Papillon', groups: ['Adducteurs'], base: 5, max: 9, rang: 12, tip: 'Assis, plantes de pied collées, dos droit. Laisse descendre les genoux sans appuyer.' },
  { id: 'y-pince-assise', name: 'Pince assise', groups: ['Ischios et fessiers'], base: 5, max: 8, rang: 11, tip: 'Assis, jambes devant, genoux un peu pliés. Penche-toi depuis les hanches, dos long.' },
  { id: 'e-ischios', name: 'Jambe levée, sur le dos', groups: ['Ischios et fessiers'], sides: true, base: 4, max: 9, rang: 15, tip: 'Une jambe levée, mains derrière la cuisse. Genou à peine fléchi.' },
  { id: 'e-fessiers', name: 'Jambe croisée, sur le dos', groups: ['Ischios et fessiers', 'Cuisses'], sides: true, base: 5, max: 9, rang: 14, tip: 'Cheville sur le genou opposé, tire la cuisse vers toi.' },
  { id: 'e-torsion', name: 'Torsion allongée', groups: ['Dos', 'Abdos'], sides: true, base: 5, max: 9, rang: 4, tip: 'Bras en croix, laisse tomber les genoux d’un côté. Garde les deux épaules au sol.' },
  { id: 'y-genoux', name: 'Genoux sur la poitrine', groups: ['Dos'], base: 4, max: 9, rang: 16, tip: 'Sur le dos, attrape l’arrière des cuisses et ramène les genoux vers toi.' },
  { id: 'y-repos', name: 'Repos allongé', groups: [], base: 9, max: 36, rang: 0, tip: 'Sur le dos, bras et jambes relâchés. Ne fais plus rien, laisse la respiration revenir.' },
];
export const YOGA_MINUTES = [10, 15, 20];

// Une phrase par jour sur l'accueil, dans l'ordre, puis on recommence. Formulations neutres, sans pression ni culpabilité.
export const PHRASES = [
  'Une séance à la fois, c’est comme ça qu’on avance.',
  'Le plus dur, c’est de commencer. Le reste suit.',
  'Fais-le pour toi, à ton rythme.',
  'Un petit progrès reste un progrès.',
  'La régularité compte plus que la perfection.',
  'Ton corps apprend à chaque répétition.',
  'Aujourd’hui, vise juste un peu mieux qu’hier.',
  'Même une séance courte compte.',
  'Respire, pose tes appuis, et c’est parti.',
  'Ta seule comparaison utile, c’est toi il y a un mois.',
  'Bien faire le geste, c’est déjà gagner.',
  'La force se construit doucement, mais elle reste.',
  'Le repos fait aussi partie du programme.',
  'Tu n’as pas besoin d’être en forme pour commencer.',
  'Chaque série validée est une bonne chose de faite.',
  'Avance doucement, mais avance.',
  'Une bonne séance commence par un bon échauffement.',
  'Ce qui te semble lourd aujourd’hui sera ton échauffement demain.',
  'Pas besoin d’en faire trop, il suffit de revenir.',
  'Tu te sentiras mieux après qu’avant.',
  'La motivation va et vient, l’habitude reste.',
  'Prends le temps, les résultats arrivent.',
  'Écoute ton corps, il te guide bien.',
  'Un jour sans envie compte double quand tu viens.',
  'Commence léger, finis avec le sourire.',
  'Les grands changements tiennent à de petites habitudes.',
  'Ce moment est à toi, profites-en.',
  'Concentre-toi sur la prochaine répétition, pas sur la dernière.',
  'Tu construis quelque chose de solide.',
  'Chaque semaine régulière vaut un record.',
  'La patience est aussi un muscle.',
  'Fais simple, fais bien, recommence.',
  'Ton énergie de demain se prépare aujourd’hui.',
  'Manquer une séance n’efface pas les autres.',
  'Garde une ou deux répétitions en réserve, c’est malin.',
  'Un verre d’eau, une bonne chanson, et on y va.',
  'Tu as plus de force que tu ne le penses.',
  'Le progrès n’est pas toujours visible, mais il est là.',
  'Le chemin compte autant que le but.',
  'Bouger un peu vaut toujours mieux que rien.',
  'La technique d’abord, la charge ensuite.',
  'Chaque séance est une promesse tenue envers toi.',
  'On ne regrette presque jamais une séance faite.',
  'Tout le monde a débuté un jour. Continue.',
  'Redresse les épaules, souffle, et lance-toi.',
];
