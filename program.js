// Bibliothèque d'exercices et programme. Tout est modifiable ici.
// step = plus petit palier de charge (kg). start = charge affichée la toute première fois.
const ex = (id, name, group, min, max, step, start, tip) => ({ id, name, group, min, max, step, start, tip });

export const EXERCISES = [
  ex('presse', 'Presse à cuisses', 'Cuisses', 8, 12, 5, 40, 'Pieds largeur d’épaules. Descends tant que le bas du dos reste collé au dossier.'),
  ex('goblet', 'Goblet squat', 'Cuisses', 8, 12, 2, 10, 'Haltère contre la poitrine, buste droit, talons au sol.'),
  ex('squat', 'Squat à la barre', 'Cuisses', 8, 12, 2.5, 20, 'Barre comprise dans la charge. Règle les sécurités du rack avant de commencer.'),
  ex('leg-ext', 'Leg extension', 'Cuisses', 10, 15, 2.5, 15, 'Genoux alignés avec l’axe de la machine. Redescends lentement.'),
  ex('leg-curl', 'Leg curl', 'Ischios et fessiers', 10, 15, 2.5, 15, 'Garde les hanches collées à la machine. Redescends lentement.'),
  ex('rdl', 'Soulevé de terre roumain, haltères', 'Ischios et fessiers', 8, 12, 2, 10, 'Charge par haltère. Recule les hanches, dos plat, genoux à peine fléchis.'),
  ex('hip-thrust', 'Hip thrust à la machine', 'Ischios et fessiers', 8, 12, 5, 20, 'Monte jusqu’à aligner buste et cuisses, sans cambrer. Serre les fessiers en haut.'),
  ex('mollets', 'Mollets à la machine', 'Mollets', 10, 15, 5, 20, 'Amplitude complète, une seconde de pause en haut et en bas.'),
  ex('dev-couche-h', 'Développé couché, haltères', 'Pectoraux', 8, 12, 2, 8, 'Charge par haltère. Omoplates serrées, coudes à environ 45° du buste.'),
  ex('dev-couche', 'Développé couché, barre', 'Pectoraux', 8, 12, 2.5, 20, 'Barre comprise dans la charge. Demande une parade ou utilise les sécurités.'),
  ex('chest-press', 'Développé à la machine', 'Pectoraux', 8, 12, 2.5, 15, 'Poignées à hauteur de poitrine, omoplates contre le dossier.'),
  ex('dev-incline', 'Développé incliné, haltères', 'Pectoraux', 8, 12, 2, 8, 'Charge par haltère. Banc incliné à environ 30°.'),
  ex('pec-deck', 'Écarté à la machine', 'Pectoraux', 12, 15, 2.5, 15, 'Coudes légèrement fléchis. Ouvre sans forcer sur les épaules.'),
  ex('tirage-v', 'Tirage vertical', 'Dos', 8, 12, 2.5, 25, 'Tire la barre vers le haut de la poitrine, coudes vers le bas, sans te balancer.'),
  ex('rowing-p', 'Rowing assis à la poulie', 'Dos', 8, 12, 2.5, 25, 'Buste fixe. Tire vers le nombril et serre les omoplates.'),
  ex('rowing-m', 'Rowing à la machine', 'Dos', 8, 12, 2.5, 20, 'Poitrine contre l’appui. Ramène les coudes vers l’arrière.'),
  ex('rowing-h', 'Rowing à un bras, haltère', 'Dos', 8, 12, 2, 10, 'Une main sur le banc, dos plat. Les répétitions comptent pour chaque bras.'),
  ex('dev-epaules', 'Développé épaules à la machine', 'Épaules', 8, 12, 2.5, 10, 'Dos contre le dossier. Pousse sans hausser les épaules.'),
  ex('dev-epaules-h', 'Développé épaules, haltères', 'Épaules', 8, 12, 2, 6, 'Charge par haltère. Assis, abdos serrés, sans cambrer.'),
  ex('elev-lat', 'Élévations latérales, haltères', 'Épaules', 12, 15, 1, 4, 'Charge par haltère. Monte à hauteur d’épaules, sans élan.'),
  ex('elev-lat-m', 'Élévations latérales à la machine', 'Épaules', 12, 15, 2.5, 10, 'Pousse avec les coudes jusqu’à hauteur d’épaules.'),
  ex('oiseau', 'Arrière d’épaules à la machine', 'Épaules', 12, 15, 2.5, 10, 'Ouvre les bras vers l’arrière sans bouger le buste.'),
  ex('curl', 'Curl, haltères', 'Biceps', 10, 15, 1, 6, 'Charge par haltère. Coudes le long du corps, sans balancer le buste.'),
  ex('curl-marteau', 'Curl marteau, haltères', 'Biceps', 10, 15, 1, 6, 'Charge par haltère. Paumes face à face, coudes fixes.'),
  ex('curl-poulie', 'Curl à la poulie', 'Biceps', 10, 15, 2.5, 10, 'Coudes fixes, redescends lentement jusqu’à tendre les bras.'),
  ex('triceps-poulie', 'Extension triceps à la poulie', 'Triceps', 10, 15, 2.5, 10, 'Coudes collés au corps, tends complètement les bras.'),
  ex('triceps-nuque', 'Extension triceps au-dessus de la tête, poulie', 'Triceps', 10, 15, 2.5, 7.5, 'Dos à la poulie. Coudes vers l’avant, buste stable.'),
  ex('crunch-m', 'Crunch à la machine', 'Abdos', 10, 15, 2.5, 15, 'Enroule le buste en soufflant. Ne tire pas avec les bras.'),
  ex('crunch-p', 'Crunch à la poulie', 'Abdos', 10, 15, 2.5, 15, 'À genoux. Enroule la colonne, hanches immobiles.'),
];

// Corps entier. L'ordre compte : une séance courte garde les premiers exercices.
export const WORKOUTS = {
  A: ['presse', 'dev-couche-h', 'tirage-v', 'leg-curl', 'elev-lat', 'crunch-m', 'curl', 'triceps-poulie'],
  B: ['rdl', 'dev-epaules', 'rowing-p', 'leg-ext', 'pec-deck', 'mollets', 'curl-marteau', 'crunch-p'],
  C: ['goblet', 'dev-incline', 'rowing-m', 'hip-thrust', 'elev-lat-m', 'triceps-nuque', 'curl-poulie', 'crunch-m'],
};

// Nombre de séries de chaque exercice selon le temps disponible (minutes).
export const DURATIONS = {
  30: [2, 2, 2, 2],
  45: [3, 3, 3, 2, 2],
  60: [3, 3, 3, 3, 3, 3],
  75: [3, 3, 3, 3, 3, 3, 3, 3],
};
