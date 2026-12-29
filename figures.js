// Illustrations animées, dessinées en SVG à partir de deux positions (départ, arrivée).
// Vue de profil, tournée vers la droite, ou de face. Repère 200 x 140, sol à y = 128.
//
// Position : p bassin, t inclinaison du buste (0 = droit, 90 = couché vers la droite),
//   m main (relative à l'épaule) ou M (absolue), a cheville ; m2, M2, a2 : bras et jambe du fond.
//   e, e2 coude et k, k2 genou imposés si besoin (sinon calculés). f pointe du pied (relative).
// Matériel : fixe = traits [x1,y1,x2,y2], blocs = [x,y,l,h], load = charge portée, cable / lever = point relié à la main.
const TORSO = 38, ARM = [19, 18], LEG = [27, 26], SHOULDER = 12, HIP = 5.5;

const stand = { p: [100, 72.4], t: 0, m: [2, 36], a: [100, 125] };
const seat = (x, y, back = true) => ({ blocs: [[x - 14, y + 7, 32, 6]], fixe: [[x + 2, y + 13, x + 2, 128]], dossier: back ? [[x - 12, y + 2, x - 14, y - 36]] : [] });
const bench = (x1, x2, y) => ({ blocs: [[x1, y, x2 - x1, 5]], fixe: [[x1 + 8, y + 5, x1 + 8, 128], [x2 - 8, y + 5, x2 - 8, 128]] });
const stack = (x) => ({ stack: x });
const plus = (...g) => g.reduce((o, x) => ({ ...o, ...x, fixe: [...(o.fixe || []), ...(x.fixe || [])], blocs: [...(o.blocs || []), ...(x.blocs || [])], dossier: [...(o.dossier || []), ...(x.dossier || [])] }), {});
const sit = { p: [84, 92], t: -6, a: [112, 125] };
const front = { face: true, p: [100, 72.4], t: 0, a: [92, 125], a2: [108, 125], m: [-6, 36], m2: [6, 36] };
const frontSit = { face: true, p: [100, 92], t: 0, k: [84, 98], a: [84, 125], k2: [116, 98], a2: [116, 125] };
const frontSeat = { blocs: [[84, 99, 32, 6]], fixe: [[100, 105, 100, 128]] };
const lie = { p: [112, 90], t: -90, a: [136, 125] };
const flat = bench(56, 120, 97);
const plank = { p: [81, 104], t: 69, M: [118, 126], a: [30, 121], f: [5, 6] };
const plankLow = { ...plank, p: [83, 118], t: 87 };
const kneePlank = { p: [69, 110], t: 58, M: [102, 126], k: [46, 124], a: [28, 114], f: [-7, -5] };
const kneeLow = { ...kneePlank, p: [73, 119], t: 82 };
const elbowPlank = { p: [82, 114], t: 81, e: [120, 126], M: [138, 126], a: [30, 121], f: [5, 6] };
const elbowKnee = { p: [76, 116], t: 76, e: [114, 126], M: [132, 126], k: [50, 124], a: [31, 114], f: [-7, -5] };
const supine = { p: [98, 121], t: -90, e: [78, 125], M: [96, 125], a: [122, 125] };
const bridge = { p: [94, 102], t: -118, e: [78, 125], M: [96, 125], a: [122, 125] };
const prone = { p: [86, 121], t: 90, a: [34, 123], f: [-8, 3] };
const hinge = { p: [84, 78], t: 78, a: [100, 125] };
const quad = { p: [76, 98], t: 82, M: [116, 126], k: [76, 124], a: [50, 125], f: [-8, 2] };
const lunge = { p: [90, 97], t: 0, a: [110, 125], k2: [84, 123], a2: [58, 122], f2: [5, 5] };
const mat = {};
const pullBar = { fixe: [[44, 128, 44, 2], [156, 128, 156, 2], [44, 2, 156, 2]] };
const pullLow = { face: true, p: [100, 77], t: 0, M: [74, 4], M2: [126, 4], a: [95, 119], a2: [105, 119], f: [-1, 6], f2: [1, 6] };
const pullHigh = { ...pullLow, p: [100, 56], e: [70, 26], e2: [130, 26], a: [95, 98], a2: [105, 98] };
const goblet = { coude: -1, m: [8, 15], m2: [-8, 15] }; // de face, les deux mains devant la poitrine
const side = { face: true, p: [84, 108], t: 70, a: [33, 118], a2: [33, 123], f: [3, -5], f2: [3, -5], e2: [125, 124], M2: [142, 125], m: [2, -36] };
const sideKnee = { ...side, k: [60, 115], k2: [60, 123], a: [40, 117], a2: [40, 124] };
// Cardio : n positions sur un tour complet.
const turn = (n, fn) => Array.from({ length: n }, (_, i) => fn((i / n) * 2 * Math.PI));
const walk = (g) => { const x = Math.cos(g) * 17, up = Math.max(0, -Math.sin(g)); return [[97 + x, 120.5 - up * 9 - (x < -12 ? (-x - 12) * 0.7 : 0)], [9.5 - up, x < -4 ? 2 + (-x - 4) * 0.3 : 1 - up * 3]]; };
const pedal = (g) => [106 + 11 * Math.cos(g), 104 + 11 * Math.sin(g)];
const glide = (g) => [100 + 17 * Math.cos(g), 113 + 5 * Math.sin(g)];

export const FIGURES = {
  // Cardio
  'c-tapis': [{}, null, { dur: 1.3, cycle: turn(12, (g) => { const [a, f] = walk(g), [a2, f2] = walk(g + Math.PI); return { p: [97, 69.5], t: 4, a, f, a2, f2, m: [4 - 15 * Math.cos(g), 27], m2: [4 + 15 * Math.cos(g), 27] }; }), blocs: [[44, 125, 112, 5]], fixe: [[148, 124, 154, 62], [154, 62, 138, 66]] }],
  'c-velo': [{}, null, { dur: 1.1, cycle: turn(12, (g) => ({ p: [80, 72], t: 24, a: pedal(g), f: [10, 2], a2: pedal(g + Math.PI), f2: [10, 2], M: [128, 56] })), manivelle: [111, 109], blocs: [[70, 78, 20, 5]], fixe: [[79, 83, 88, 122], [56, 126, 158, 126], [128, 58, 136, 122], [120, 58, 134, 56]], roues: [[140, 109, 15]] }],
  'c-rameur': [{ p: [100, 104], t: 20, a: [128, 110], f: [4, -9], M: [148, 78] }, { p: [77, 104], t: -20, a: [128, 110], f: [4, -9], M: [80, 82], e: [60, 88] }, { dur: 2.8, siege: true, cable: [172, 94], bar: true, fixe: [[52, 118, 166, 118], [56, 118, 56, 128], [160, 118, 160, 128], [126, 118, 134, 102]], roues: [[172, 104, 15]] }],
  'c-elliptique': [{}, null, { dur: 1.5, cycle: turn(12, (g) => ({ p: [98, 65], t: 4, a: glide(g), a2: glide(g + Math.PI), M: [124 - 9 * Math.cos(g), 44], M2: [124 + 9 * Math.cos(g), 44] })), pedales: [150, 112], lever: [132, 100], lever2: [132, 100], fixe: [[132, 100, 140, 127], [56, 127, 160, 127]], roues: [[150, 110, 14]] }],
  'c-genoux': [{ ...stand, k: [125, 80], a: [121, 106], f: [9, 4], a2: [100, 125], m: [-10, 24], m2: [18, 8] }, { ...stand, k: [101, 99], a: [100, 125], f: [10, 1], k2: [125, 80], a2: [121, 106], f2: [9, 4], m: [18, 8], m2: [-10, 24] }, { dur: 1.1 }],
  'c-jacks': [{}, null, { dur: 1.5, cycle: [front, { ...front, p: [100, 72], a: [84, 124], a2: [116, 124], m: [-36, 2], m2: [36, 2] }, { ...front, p: [100, 77], a: [76, 125], a2: [124, 125], m: [-14, -34], m2: [14, -34] }, { ...front, p: [100, 72], a: [84, 124], a2: [116, 124], m: [-36, 2], m2: [36, 2] }] }],

  // Cardio
  'ecarte-p': [{ ...front, e: [70, 34], e2: [130, 34], m: [-34, -4], m2: [34, -4] }, { ...front, e: [79, 50], e2: [121, 50], m: [9, 28], m2: [-9, 28] }, { stack: [20, 180], cable: [36, 12], cable2: [164, 12], fixe: [[20, 6, 180, 6]], coude: -1 }],
  'elev-lat-p': [{ ...front, m: [-2, 30], e: [79, 50], m2: [2, 36] }, { ...front, m: [-2, 30], e: [79, 50], m2: [36, 0] }, { stack: 24, cable: [40, 120], cableTo: 'm2', fixe: [[24, 120, 40, 120]] }],
  'rotation-p': [{ ...front, M: [79, 52], e: [80, 66], M2: [82, 53], e2: [100, 64] }, { ...front, M: [118, 52], e: [100, 64], M2: [121, 53], e2: [120, 66] }, { stack: 24, cable: [40, 50], fixe: [[24, 50, 40, 50]], note: 'Vu de face' }],
  'tirage-bras': [{ ...stand, p: [88, 73.5], t: 14, m: [30, -19], e: [113, 26], a: [92, 125] }, { ...stand, p: [88, 73.5], t: 14, m: [6, 36], a: [92, 125] }, { stack: 176, cable: [152, 8], bar: true, fixe: [[152, 8, 176, 8]] }],
  'face-pull': [{ ...stand, p: [80, 72.4], a: [80, 125], m: [36, -5] }, { ...stand, p: [80, 72.4], t: -3, a: [80, 125], m: [17, -11], e: [64, 36] }, { stack: 176, cable: [160, 24], bar: true, fixe: [[160, 24, 176, 24]] }],
  'kickback-p': [{ ...stand, p: [104, 73.5], t: 16, M: [147, 52], a: [112, 114], f: [9, 3], a2: [104, 125] }, { ...stand, p: [104, 73.5], t: 22, M: [147, 52], a: [66, 107], f: [7, 8], a2: [104, 125] }, { stack: 176, cable: [160, 121], cableTo: 'a', fixe: [[160, 121, 176, 121], [150, 36, 150, 70], [150, 52, 164, 52]] }],
  'rdl-b': [{ ...stand, m: [6, 35] }, { ...hinge, m: [-2, 36] }, { load: 'plate' }],
  sdt: [{ p: [78, 97], t: 60, a: [100, 125], m: [2, 36] }, { ...stand, m: [6, 35] }, { load: 'plate' }],
  'dev-mil': [{ ...stand, m: [10, 0] }, { ...stand, m: [3, -36] }, { load: 'plate' }],
  'curl-b': [{ ...stand, m: [6, 35] }, { ...stand, m: [16, 4] }, { load: 'plate' }],
  'dev-serre': [{ ...lie, m: [17, -11], e: [88, 103] }, { ...lie, m: [2, -36] }, { ...plus(flat, { fixe: [[54, 128, 54, 52], [54, 52, 60, 48]] }), load: 'plate' }],
  tractions: [pullLow, pullHigh, { ...pullBar, note: 'Vu de dos' }],
  'tractions-e': [pullLow, pullHigh, { ...pullBar, elastique: [100, 4], note: 'Vu de dos, genoux sur l’élastique' }],
  dips: [{ p: [94, 60], t: 9, M: [101, 58], k: [97, 87], a: [75, 99], f: [-8, 5] }, { p: [88, 77], t: 24, M: [101, 58], e: [84, 47], k: [94, 103], a: [71, 113], f: [-8, 4] }, { behind: [[66, 61, 66, 3]], fixe: [[70, 64, 70, 128], [128, 64, 128, 128]] }],
  'releve-genoux': [{ p: [100, 78], t: 0, M: [101, 4], a: [97, 123], f: [6, 7] }, { p: [101, 77], t: -8, M: [101, 4], k: [126, 71], a: [121, 97], f: [8, 5] }, { fixe: [[60, 1, 146, 1], [146, 1, 146, 128]] }],

  // Machines et poulies
  presse: [{ p: [68, 106], t: -38, m: [22, 26], a: [94, 88], f: [5, -9] }, { p: [68, 106], t: -38, m: [22, 26], a: [116, 82], f: [5, -9] }, { blocs: [[58, 114, 28, 6]], dossier: [[56, 112, 32, 80]], fixe: [[70, 120, 70, 126], [70, 126, 176, 126], [100, 114, 176, 72], [176, 72, 176, 126]], platform: true }],
  'leg-ext': [{ ...sit, m: [4, 36], a: [106, 116] }, { ...sit, m: [4, 36], a: [135, 86], f: [2, -9] }, plus(seat(84, 92), stack(40), { pad: 'a' })],
  'leg-curl': [{ ...sit, m: [16, 30], a: [135, 88], f: [2, -9] }, { ...sit, m: [16, 30], a: [96, 112], f: [8, 4] }, plus(seat(84, 92), stack(40), { pad: 'a', padUnder: true, dossier: [[100, 82, 112, 82]] })],
  'hip-thrust': [{ p: [98, 112], t: -62, m: [26, 14], a: [134, 125] }, { p: [102, 92], t: -90, m: [32, 2], a: [134, 125] }, { blocs: [[48, 97, 22, 31]], fixe: [[176, 128, 176, 70]], belt: true, lever: [176, 78], leverTo: 'p' }],
  abducteurs: [{ ...frontSit, k: [93, 98], k2: [107, 98], a: [90, 124], a2: [110, 124], m: [-6, 34], m2: [6, 34] }, { ...frontSit, k: [73, 96], k2: [127, 96], a: [70, 121], a2: [130, 121], m: [-6, 34], m2: [6, 34] }, plus(frontSeat, stack(176), { pad: 'k', padSide: 6, muscles: ['fessier'] })],
  adducteurs: [{ ...frontSit, k: [73, 96], k2: [127, 96], a: [70, 121], a2: [130, 121], m: [-6, 34], m2: [6, 34] }, { ...frontSit, k: [90, 98], k2: [110, 98], a: [88, 124], a2: [112, 124], m: [-6, 34], m2: [6, 34] }, plus(frontSeat, stack(176), { pad: 'k', padSide: -6 })],
  mollets: [{ p: [100, 66], t: 0, m: [16, 2], a: [98, 118], f: [11, -4] }, { p: [101, 56], t: 0, m: [16, 2], a: [100, 107], f: [9, 7] }, plus(stack(160), { blocs: [[104, 116, 26, 12]], lever: [146, 40], shoulderPad: true })],
  'chest-press': [{ ...sit, m: [16, 10] }, { ...sit, m: [37, 6] }, plus(seat(84, 92), stack(40), { lever: [112, 14], fixe: [[40, 14, 112, 14]] })],
  'pec-deck': [{ ...frontSit, e: [70, 58], e2: [130, 58], m: [-34, 6], m2: [34, 6] }, { ...frontSit, e: [82, 68], e2: [118, 68], m: [7, 10], m2: [-7, 10] }, plus(frontSeat, stack(176), { lever: [84, 14], lever2: [116, 14], fixe: [[84, 14, 164, 14]] , coude: -1 })],
  oiseau: [{ ...frontSit, e: [82, 68], e2: [118, 68], m: [7, 10], m2: [-7, 10] }, { ...frontSit, e: [70, 58], e2: [130, 58], m: [-34, 6], m2: [34, 6] }, plus(frontSeat, stack(176), { lever: [84, 14], lever2: [116, 14], fixe: [[84, 14, 164, 14]] , coude: -1 })],
  'tirage-v': [{ ...sit, m: [12, -34] }, { ...sit, t: -14, m: [16, 4] }, plus(seat(84, 92, false), stack(168), { cable: [98, 6], bar: true, fixe: [[98, 6, 168, 6], [98, 83, 114, 83]] })],
  'rowing-p': [{ p: [66, 106], t: 14, m: [35, 10], a: [116, 116], f: [3, -10] }, { p: [66, 106], t: -4, m: [14, 24], a: [116, 116], f: [3, -10] }, plus(stack(170), { cable: [160, 88], bar: true, blocs: [[48, 113, 40, 5]], fixe: [[56, 118, 56, 128], [122, 104, 122, 128], [160, 88, 170, 88]] })],
  'rowing-m': [{ ...sit, t: 4, m: [35, 10] }, { ...sit, t: 4, m: [12, 20] }, plus(seat(84, 92, false), stack(168), { lever: [140, 126], blocs: [[100, 58, 6, 22]], fixe: [[103, 80, 103, 128]] })],
  'dev-epaules': [{ ...sit, t: -3, m: [12, -2] }, { ...sit, t: -3, m: [8, -36] }, plus(seat(84, 92), stack(40), { lever: [40, 34] })],
  'elev-lat-m': [{ ...frontSit, m: [-6, 22], m2: [6, 22], e: [84, 73], e2: [116, 73] }, { ...frontSit, m: [-30, 6], m2: [30, 6], e: [69, 52], e2: [131, 52] }, plus(frontSeat, stack(176), { lever: [84, 14], lever2: [116, 14], fixe: [[84, 14, 164, 14]] })],
  'curl-poulie': [{ ...stand, m: [10, 34] }, { ...stand, m: [17, 6] }, plus(stack(168), { cable: [152, 122], bar: true, fixe: [[152, 122, 168, 122]] })],
  'triceps-poulie': [{ ...stand, m: [18, 10] }, { ...stand, m: [9, 35] }, plus(stack(168), { cable: [122, 8], bar: true, fixe: [[122, 8, 168, 8]] })],
  'triceps-nuque': [{ ...stand, t: 14, m: [-13, -10], e: [120, 24] }, { ...stand, t: 14, m: [20, -30] }, plus(stack(30), { cable: [46, 20], bar: true, fixe: [[30, 20, 46, 20]] })],
  'crunch-m': [{ ...sit, t: -6, m: [16, 8] }, { ...sit, t: 40, c: 5, m: [14, 12] }, plus(seat(84, 92), stack(40), { chestPad: true })],
  'crunch-p': [{ p: [84, 98], t: 8, k: [92, 124], a: [66, 125], f: [-8, 2], m: [12, -10] }, { p: [82, 100], t: 74, c: 6, k: [92, 124], a: [66, 125], f: [-8, 2], m: [12, 4] }, plus(stack(168), { cable: [138, 8], bar: true, fixe: [[138, 8, 168, 8]] })],

  // Poids libres
  goblet: [{ ...stand, m: [12, 14] }, { p: [82, 102], t: 24, a: [100, 125], m: [12, 14] }, { load: 'dbv' }],
  squat: [{ ...stand, m: [-5, 2], e: [90, 53] }, { p: [80, 101], t: 32, a: [100, 125], m: [-5, 0], e: [92, 88] }, { load: 'plate', fixe: [[146, 36, 146, 128], [134, 128, 158, 128], [146, 104, 134, 104]] }],
  fentes: [{ ...stand, a: [103, 125], a2: [97, 125], m: [1, 36] }, { ...lunge, m: [0, 37] }, { load: 'db' }],
  'fentes-lat': [{ ...front, ...goblet }, { face: true, p: [80, 97], t: -8, k: [58, 100], a: [62, 125], a2: [126, 125], ...goblet }, { load: 'db1v' }],
  'squat-sumo': [{ ...front, p: [100, 77], a: [76, 125], a2: [124, 125], m: [9, 36], m2: [-9, 36] }, { face: true, p: [100, 97], t: 0, k: [73, 100], a: [74, 125], k2: [127, 100], a2: [126, 125], m: [9, 36], m2: [-9, 36] }, { load: 'db1v' }],
  rdl: [{ ...stand, m: [5, 36] }, { ...hinge, m: [0, 36] }, { load: 'db' }],
  'hip-thrust-b': [{ p: [98, 112], t: -62, m: [27, 12], a: [134, 125] }, { p: [102, 92], t: -90, m: [34, -4], a: [134, 125] }, { blocs: [[48, 97, 22, 31]], load: 'plate' }],
  'leg-curl-h': [{ p: [96, 90], t: 90, k: [69, 91], a: [43, 92], f: [-8, 2], M: [134, 118], e: [138, 104] }, { p: [96, 90], t: 90, k: [69, 91], a: [66, 65], f: [-2, -8], M: [134, 118], e: [138, 104] }, { ...bench(64, 148, 97), footLoad: true }],
  'mollets-h': [{ p: [100, 66], t: 0, m: [1, 37], a: [98, 118], f: [11, -4] }, { p: [101, 56], t: 0, m: [1, 37], a: [100, 107], f: [9, 7] }, { blocs: [[104, 116, 34, 12]], load: 'db' }],
  'dev-couche-h': [{ ...lie, m: [12, -9], e: [84, 108] }, { ...lie, m: [2, -36] }, { ...flat, load: 'db' }],
  'dev-couche': [{ ...lie, m: [12, -12], e: [84, 106] }, { ...lie, m: [2, -36] }, { ...plus(flat, { fixe: [[54, 128, 54, 52], [54, 52, 60, 48]] }), load: 'plate' }],
  'dev-incline': [{ p: [104, 101], t: -55, m: [14, -8], a: [130, 125], e: [80, 96] }, { p: [104, 101], t: -55, m: [6, -36], a: [130, 125] }, { blocs: [[92, 108, 28, 5]], fixe: [[92, 110, 58, 84], [106, 113, 106, 128], [72, 96, 72, 128]], load: 'db' }],
  'ecarte-h': [{ face: true, p: [100, 84], t: 0, k: [87, 108], a: [84, 126], k2: [113, 108], a2: [116, 126], e: [70, 50], e2: [130, 50], m: [-33, 4], m2: [33, 4] }, { face: true, p: [100, 84], t: 0, k: [87, 108], a: [84, 126], k2: [113, 108], a2: [116, 126], e: [82, 60], e2: [118, 60], m: [5, 12], m2: [-5, 12] }, { blocs: [[84, 16, 32, 80]], load: 'dbv', sol: false, note: 'Vu de dessus, allongé sur le banc', coude: -1 }],
  pullover: [{ ...lie, m: [2, -36] }, { ...lie, m: [-34, 2] }, { ...flat, load: 'dbv', seul: true }],
  'rowing-h': [{ p: [78, 76], t: 82, a: [84, 125], k2: [92, 98], a2: [68, 98], f2: [-8, 1], M2: [122, 100], m: [-4, 36] }, { p: [78, 76], t: 82, a: [84, 125], k2: [92, 98], a2: [68, 98], f2: [-8, 1], M2: [122, 100], m: [-14, 12] }, { ...bench(58, 134, 101), load: 'db' }],
  'rowing-b': [{ ...hinge, t: 62, m: [2, 36] }, { ...hinge, t: 62, m: [-10, 14] }, { load: 'plate' }],
  'dev-epaules-h': [{ ...sit, t: -3, m: [12, -4] }, { ...sit, t: -3, m: [4, -37] }, { ...seat(84, 92), load: 'db' }],
  'elev-lat': [front, { ...front, m: [-36, 2], m2: [36, 2] }, { load: 'db' }],
  'oiseau-h': [{ ...front, p: [100, 70], s: [100, 57], h: [100, 60], m: [-2, 36], m2: [2, 36] }, { ...front, p: [100, 70], s: [100, 57], h: [100, 60], m: [-36, 0], m2: [36, 0] }, { load: 'db', note: 'Vu de face, buste penché en avant' }],
  curl: [stand, { ...stand, m: [16, 6] }, { load: 'db' }],
  'curl-marteau': [stand, { ...stand, m: [16, 6] }, { load: 'dbv' }],
  'triceps-h': [{ ...sit, t: 0, m: [-13, -8], e: [87, 36] }, { ...sit, t: 0, m: [2, -37] }, { ...seat(84, 92), load: 'dbv', seul: true }],
  'triceps-front': [{ ...lie, m: [-14, -12], e: [77, 71] }, { ...lie, m: [2, -36] }, { ...flat, load: 'db' }],
  'crunch-h': [{ ...supine, M: undefined, e: undefined, m: [14, -8] }, { ...supine, M: undefined, e: undefined, t: -58, c: 4, m: [14, 0] }, { load: 'db', seul: true }],
  'twist-h': [{ p: [92, 116], t: -28, a: [128, 122], m: [28, 8] }, { p: [92, 116], t: -28, a: [128, 122], m: [10, 30] }, { load: 'db', seul: true }],

  // Tapis
  'm-squat': [stand, { p: [80, 101], t: 28, a: [100, 125], m: [35, 4] }, mat],
  'm-squat-cosaque': [{ face: true, p: [100, 84], t: 0, a: [66, 125], a2: [134, 125], ...goblet }, { face: true, p: [80, 103], t: 5, k: [56, 100], a: [66, 125], a2: [134, 125], f2: [3, -4], ...goblet }, mat],
  'm-fentes': [{ ...stand, a: [103, 125], a2: [97, 125], m: [6, 30] }, { ...lunge, m: [6, 30] }, mat],
  'm-pont': [supine, bridge, mat],
  'm-pont-1': [{ ...supine, a2: [146, 100], f2: [5, -8] }, { ...bridge, a2: [140, 76], f2: [6, -7] }, mat],
  'm-ischios': [{ ...supine, a: [142, 125] }, { ...bridge, a: [140, 125] }, mat],
  'm-ischios-marche': [bridge, { p: [96, 108], t: -110, M: [94, 126], a: [147, 125] }, mat],
  'm-mollets': [stand, { ...stand, p: [101, 64], a: [101, 116], f: [8, 9] }, mat],
  'm-mollets-1': [{ ...stand, M: [134, 46], a2: [82, 104], f2: [-4, 8] }, { ...stand, p: [101, 65], a: [101, 116], f: [8, 9], M: [134, 40], a2: [83, 95], f2: [-4, 8] }, { fixe: [[136, 20, 136, 128]] }],
  'm-pompes-g': [kneePlank, kneeLow, mat],
  'm-pompes': [plank, plankLow, mat],
  'm-pompes-archer': [{ face: true, s: [100, 97], p: [100, 105], h: [100, 86], hide: true, M: [66, 125], M2: [134, 125] }, { face: true, s: [87, 113], p: [89, 118], h: [86, 102], hide: true, M: [66, 125], e: [59, 108], M2: [134, 125] }, { note: 'Vu de face' }],
  'm-epaules-tap': [{ ...plank, M2: [118, 126] }, { ...plank, M2: [118, 126], M: [112, 96] }, mat],
  'm-piquees': [{ p: [84, 73], t: 132, M: [136, 126], a: [62, 121], f: [6, 6] }, { p: [86, 78], t: 140, M: [136, 126], a: [62, 121], f: [6, 6] }, mat],
  'm-superman': [{ ...prone, m: [36, 2] }, { ...prone, t: 78, m: [36, -6], a: [35, 110], f: [-8, 0] }, mat],
  'm-anges': [{ ...prone, t: 82, m: [-34, -4] }, { ...prone, t: 82, m: [36, -4] }, mat],
  'm-triceps-g': [{ ...kneePlank, M: [98, 126] }, { ...kneeLow, M: [98, 126] }, mat],
  'm-triceps': [{ ...plank, M: [112, 126] }, { ...plankLow, M: [106, 126] }, mat],
  'm-deadbug': [{ p: [104, 121], t: -90, m: [0, -37], m2: [4, -37], k: [106, 94], a: [132, 92], k2: [108, 94], a2: [134, 92], f: [2, -8], f2: [2, -8] }, { p: [104, 121], t: -90, m: [0, -37], m2: [-34, -12], k: [130, 114], a: [155, 112], k2: [108, 94], a2: [134, 92], f: [2, -8], f2: [2, -8] }, mat],
  'm-crunch-inv': [{ p: [104, 121], t: -90, M: [104, 125], e: [86, 125], k: [108, 94], a: [134, 94], f: [2, -8] }, { p: [100, 112], t: -104, M: [104, 125], e: [84, 125], k: [84, 90], a: [103, 72], f: [4, -7] }, mat],
  'm-planche-g': [elbowKnee, { ...elbowKnee, p: [76, 115] }, mat],
  'm-planche': [elbowPlank, { ...elbowPlank, p: [82, 113] }, mat],
  'm-planche-longue': [{ ...elbowPlank, e: [130, 126], M: [148, 126] }, { ...elbowPlank, e: [130, 126], M: [148, 126], p: [82, 113] }, mat],
  'm-lateral-g': [{ ...sideKnee, p: [85, 116], t: 62 }, sideKnee, mat],
  'm-lateral': [{ ...side, p: [85, 116], t: 62 }, side, mat],

  // Mobilité
  'chat-vache': [{ ...quad, c: 9 }, { ...quad, c: -11 }, mat],
  'cercles-bras': [{}, null, { cycle: turn(12, (g) => ({ ...stand, m: [36 * Math.sin(g), 36 * Math.cos(g)] })), dur: 3, muscles: ['epaule'] }],
  'balance-jambe': [{ ...stand, M: [132, 52], a: [72, 112], f: [6, 8], a2: [100, 125] }, { ...stand, M: [132, 52], a: [138, 104], f: [6, -7], a2: [100, 125] }, { fixe: [[136, 20, 136, 128]], muscles: ['quadri', 'ischio'], dur: 2.4 }],
  'rotation-buste': [{ ...quad, M: undefined, m: [8, 4], e: [104, 108], M2: [116, 126] }, { ...quad, M: undefined, m: [8, -4], e: [106, 74], M2: [116, 126] }, mat],
  'fente-rotation': [{ ...lunge, m: [35, 6] }, { ...lunge, m: [35, 6], m2: [-35, 4] }, mat],
  'pompe-omoplates': [{ ...plank, p: [81, 107], t: 72 }, plank, mat],

  // Étirements : une position tenue
  'e-quadri': [{ p: [92, 121], t: -90, k: [118, 123], a: [98, 107], f: [-7, 3], M: [90, 107], a2: [144, 125] }, null, { note: 'Vu de dessus, allongé sur le côté', sol: false }],
  'e-pecs': [{ face: true, p: [100, 76.5], t: 0, a: [94, 129], a2: [106, 129], m: [-36, 1], M2: [120, 62], e2: [127, 45], f: [0, 3], f2: [0, 3] }, null, { note: 'Vu de dessus, sur le ventre', sol: false }],
  'e-dos': [{ p: [78, 110], t: 96, k: [98, 123], a: [72, 125], f: [-8, 2], M: [152, 125] }],
  'e-ischios': [{ p: [92, 121], t: -90, a: [102, 69], f: [6, -5], M: [96, 96], a2: [116, 125] }],
  'e-fessiers': [{ p: [92, 121], t: -90, k: [90, 95], a: [114, 98], f: [3, -8], k2: [108, 100], a2: [92, 88], f2: [-4, -7], M: [88, 104] }],
  'e-triceps': [{ ...front, M: [101, 42], e: [86, 17], M2: [90, 18], e2: [112, 14] }, null, { note: 'Vu de dos' }],
  'e-mollets': [{ p: [88, 76], t: 128, M: [148, 126], a: [60, 121], f: [8, 5] }],
  'e-epaule': [{ ...front, M: [122, 44], e: [106, 42], M2: [108, 42], e2: [122, 54] }, null, { note: 'Vu de face' }],
  'e-hanche': [{ p: [96, 96], t: -3, a: [122, 125], k2: [82, 123], a2: [56, 124], f2: [-8, 1], m: [20, 34] }],
  'e-papillon': [{ face: true, p: [100, 114], t: 0, k: [70, 118], a: [96, 126], k2: [130, 118], a2: [104, 126], M: [95, 121], e: [82, 100], M2: [105, 121], e2: [118, 100], f: [2, 0], f2: [-2, 0] }, null, { note: 'Vu de face' }],
  'e-abdos': [{ ...prone, p: [84, 121], t: 55, e: [116, 126], M: [134, 126] }],
  'e-avantbras': [{ ...stand, m: [37, 2], m2: [34, 10] }],
  'e-torsion': [{ face: true, p: [100, 80], t: 0, k: [126, 84], a: [121, 109], k2: [127, 92], a2: [123, 117], m: [-36, 0], m2: [36, 0], f: [7, 2], f2: [7, 2] }, null, { note: 'Vu de dessus, sur le dos', sol: false }],

  // Yoga
  'y-assise': [{ face: true, p: [100, 114], t: 0, k: [74, 119], a: [106, 125], k2: [126, 119], a2: [94, 125], M: [76, 110], M2: [124, 110], f: [4, 1], f2: [-4, 1] }],
  'y-chien': [{ p: [88, 76], t: 128, M: [148, 126], a: [60, 121], f: [8, 5] }],
  'y-montagne': [{ ...stand, m: [14, 34] }, { ...stand, m: [3, -37] }, { dur: 10 }],
  'y-pince': [{ p: [92, 74], t: 130, a: [100, 125], M: [122, 126] }],
  'y-guerrier': [{ face: true, p: [100, 90], t: 0, k: [70, 99], a: [70, 125], a2: [144, 124], m: [-36, 0], m2: [36, 0], f: [-9, 2], f2: [6, 3] }],
  'y-arbre': [{ ...front, a2: [105, 125], k: [72, 82], a: [96, 87], f: [3, 7], M: [99, 50], e: [80, 51], M2: [101, 50], e2: [120, 51] }],
  'y-pont': [bridge],
  'y-pince-assise': [{ p: [70, 118], t: 48, a: [121, 122], f: [2, -9], M: [112, 113] }],
  'y-genoux': [{ p: [96, 121], t: -90, k: [82, 98], a: [106, 103], f: [6, -6], M: [88, 104] }],
  'y-repos': [{ p: [98, 121], t: -90, a: [150, 124], f: [4, -8], e: [78, 125], M: [96, 125] }],
};
const ALIAS = { 'm-squat-pause': 'm-squat', 'squat-leger': 'm-squat', 'm-fentes-lentes': 'm-fentes', 'm-pont-1-pause': 'm-pont-1', 'm-pompes-lentes': 'm-pompes', 'm-piquees-lentes': 'm-piquees', 'm-nageur': 'm-anges' };
export const figureOf = (id) => FIGURES[ALIAS[id] || id];

// Muscles colorés en jaune, d'après la zone de l'exercice.
const MUSCLES = {
  Cuisses: ['quadri'], 'Ischios et fessiers': ['ischio', 'fessier'], Adducteurs: ['adducteur'], Mollets: ['mollet'], Pectoraux: ['pec'],
  Dos: ['dos'], Épaules: ['epaule'], Biceps: ['biceps'], Triceps: ['triceps'], Abdos: ['abdos'], Cardio: ['quadri', 'ischio', 'mollet'],
};

const lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const off = (p, u, a, v = [0, 0], b = 0) => [p[0] + u[0] * a + v[0] * b, p[1] + u[1] * a + v[1] * b];
function joint(a, b, [l1, l2], side) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 0.01;
  if (d >= l1 + l2) return lerp(a, b, l1 / (l1 + l2));
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * side;
  return [a[0] + (dx * along) / d + (dy * h) / d, a[1] + (dy * along) / d - (dx * h) / d];
}

// Points du corps. De profil, 1 = côté proche et 2 = côté éloigné. De face, 1 = à gauche de l'image et 2 = à droite.
function solve(q) {
  const r = ((q.t || 0) * Math.PI) / 180, up = [Math.sin(r), -Math.cos(r)], fwd = [Math.cos(r), Math.sin(r)];
  const p = q.p, s = q.s || off(p, up, TORSO), face = Boolean(q.face);
  const s1 = face ? off(s, fwd, -SHOULDER) : s, s2 = face ? off(s, fwd, SHOULDER) : s, p1 = off(p, fwd, -HIP), p2 = off(p, fwd, HIP);
  const m = q.M || (q.m && [s1[0] + q.m[0], s1[1] + q.m[1]]), m2 = q.M2 || (q.m2 && [s2[0] + q.m2[0], s2[1] + q.m2[1]]);
  const foot = (a, f, d) => a && [a[0] + (f || d)[0], a[1] + (f || d)[1]];
  // De profil, le bras et la jambe du fond suivent ceux de devant, un peu décalés.
  if (!face) {
    const far = (v) => v && [v[0] + 3.5, v[1] - 1.2];
    const e = m && (q.e || joint(s, m, ARM, -1)), k = q.a && (q.k || joint(p, q.a, LEG, 1));
    const arm = m2 ? { m2, e2: q.e2 || joint(s, m2, ARM, -1), s2: s } : { m2: far(m), e2: far(e), s2: far(s) };
    const leg = q.a2 ? { a2: q.a2, k2: q.k2 || joint(p, q.a2, LEG, 1), f2: foot(q.a2, q.f2, [10, 1]), p2: p } : { a2: far(q.a), k2: far(k), f2: far(foot(q.a, q.f, [10, 1])), p2: far(p) };
    return { face, up, fwd, p, s, s1: s, p1: p, m, e, a: q.a, k, f: foot(q.a, q.f, [10, 1]), ...arm, ...leg,
      mid: off(lerp(p, s, 0.5), fwd, -(q.c || 0)), h: q.h || off(s, up, 15.5, fwd, 1.5 + (q.n || 0)) };
  }
  return {
    face, up, fwd, p, s, s1, s2, p1, p2, m, m2, a: q.a, a2: q.a2,
    mid: lerp(p, s, 0.5),
    e: m && (q.e || joint(s1, m, ARM, q.coude || 1)), e2: m2 && (q.e2 || joint(s2, m2, ARM, -(q.coude || 1))),
    k: q.a && (q.k || joint(p1, q.a, LEG, -1)), k2: q.a2 && (q.k2 || joint(p2, q.a2, LEG, 1)),
    f: foot(q.a, q.f, [-4, 2]), f2: foot(q.a2, q.f2, [4, 2]),
    h: q.h || off(s, up, 15.5),
  };
}

// Bras tendu au début et à la fin : la main suit un arc de cercle autour de l'épaule.
function swing(a, b, k) {
  const ra = Math.hypot(...a), rb = Math.hypot(...b);
  if (ra < 30 || rb < 30) return lerp(a, b, k);
  const from = Math.atan2(a[1], a[0]), turn = Math.atan2(b[1], b[0]) - from, short = Math.atan2(Math.sin(turn), Math.cos(turn));
  const g = from + short * k, d = ra + (rb - ra) * k;
  return [d * Math.cos(g), d * Math.sin(g)];
}

const KEYS = ['p', 's', 'm', 'm2', 'a', 'a2', 'e', 'e2', 'k', 'k2', 'f', 'f2', 'h'];
function between(A, B, k) {
  const num = (key) => (A[key] || 0) + ((B[key] || 0) - (A[key] || 0)) * k;
  const q = { ...A, t: num('t'), c: num('c'), n: num('n') };
  // Un membre imposé dans une seule des deux positions : on part de sa valeur calculée dans l'autre.
  const a = solve(A), b = solve(B);
  for (const key of KEYS) {
    if (key === 'm' || key === 'm2') {
      const M = key.toUpperCase(), from = A[M] || a[key], to = B[M] || b[key];
      if (!from && !to) continue;
      if (A[key] && B[key] && !A[M] && !B[M]) q[key] = swing(A[key], B[key], k);
      else q[M] = lerp(from || to, to || from, k);
    } else if (key === 'f' || key === 'f2') {
      const d = A.face ? [key === 'f' ? -4 : 4, 2] : [10, 1];
      if (A[key] || B[key]) q[key] = lerp(A[key] || d, B[key] || d, k);
    } else if (A[key] || B[key]) q[key] = lerp(A[key] || a[key] || B[key], B[key] || b[key] || A[key], k);
  }
  return solve(q);
}

const n1 = (v) => Math.round(v * 10) / 10;
const xy = (p) => `${n1(p[0])} ${n1(p[1])}`;
// Membre arrondi de a à b : demi-largeurs au début, au milieu et à la fin.
function limb(a, b, w1, w2, w3) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.01, u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], v = [-u[1], u[0]];
  const wide = 2 * w2 - (w1 + w3) / 2, m = lerp(a, b, 0.5);
  return `M${xy(off(a, v, w1))}Q${xy(off(m, v, wide))} ${xy(off(b, v, w3))}C${xy(off(b, v, w3, u, w3 * 1.33))} ${xy(off(b, v, -w3, u, w3 * 1.33))} ${xy(off(b, v, -w3))}Q${xy(off(m, v, -wide))} ${xy(off(a, v, -w1))}C${xy(off(a, v, -w1, u, -w1 * 1.33))} ${xy(off(a, v, w1, u, -w1 * 1.33))} ${xy(off(a, v, w1))}Z`;
}
// Muscle : fuseau posé sur un membre, décalé de side (positif = devant pour un corps debout tourné vers la droite).
function belly(a, b, from, to, side, w) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.01, v = [(b[1] - a[1]) / d, -(b[0] - a[0]) / d];
  return limb(off(lerp(a, b, from), v, side), off(lerp(a, b, to), v, side), w * 0.55, w, w * 0.5);
}
function torso(q) {
  const { p, s, up, fwd, mid } = q, z = q.face ? Math.hypot(s[0] - p[0], s[1] - p[1]) / TORSO : 1; // z : buste vu en raccourci
  if (q.face) {
    const P = (h, x) => xy(off(off(p, up, h * z), fwd, x));
    return `M${P(-7, -7)}C${P(-2, -11)} ${P(6, -10)} ${P(14, -8.5)}C${P(22, -9)} ${P(28, -13)} ${P(TORSO, -12.5)}C${P(TORSO + 4, -10)} ${P(TORSO + 5, -5)} ${P(TORSO + 7, 0)}C${P(TORSO + 5, 5)} ${P(TORSO + 4, 10)} ${P(TORSO, 12.5)}C${P(28, 13)} ${P(22, 9)} ${P(14, 8.5)}C${P(6, 10)} ${P(-2, 11)} ${P(-7, 7)}C${P(-9, 3)} ${P(-9, -3)} ${P(-7, -7)}Z`;
  }
  const F = (o, x) => xy(off(o, fwd, x)), low = off(p, up, -5), chest = off(lerp(mid, s, 0.55), fwd, 0), top = off(s, up, 4);
  return `M${F(low, -5)}C${F(p, -9.5)} ${F(lerp(p, mid, 0.5), -7)} ${F(mid, -5.8)}C${F(chest, -8)} ${F(s, -7.5)} ${F(top, -3.5)}C${F(off(s, up, 6), 0)} ${F(off(s, up, 5), 2)} ${F(s, 5.5)}C${F(chest, 9.5)} ${F(lerp(mid, chest, 0.4), 7)} ${F(mid, 6)}C${F(lerp(p, mid, 0.5), 6)} ${F(p, 7)} ${F(low, 5)}C${F(off(p, up, -8), 3)} ${F(off(p, up, -8), -3)} ${F(low, -5)}Z`;
}
function head(q) {
  const { h, up, fwd } = q, P = (y, x) => xy(off(h, up, y, fwd, x));
  return q.face
    ? `M${P(8, 0)}C${P(8, 5.2)} ${P(3, 6.4)} ${P(-1, 5.8)}C${P(-5, 5)} ${P(-8, 2.6)} ${P(-8, 0)}C${P(-8, -2.6)} ${P(-5, -5)} ${P(-1, -5.8)}C${P(3, -6.4)} ${P(8, -5.2)} ${P(8, 0)}Z`
    : `M${P(8, 0)}C${P(8, 4.5)} ${P(5, 6.4)} ${P(1.5, 6.4)}C${P(0.5, 6.8)} ${P(-0.8, 8.4)} ${P(-1.6, 7.8)}C${P(-2.4, 7)} ${P(-5, 7)} ${P(-6.6, 5.4)}C${P(-8, 3.4)} ${P(-6.4, -1)} ${P(-5, -4)}C${P(-1, -8)} ${P(8, -7.6)} ${P(8, 0)}Z`;
}

const PARTS = {
  arm: (s, e, m) => [limb(s, e, 4.1, 3.9, 2.9), limb(e, m, 3, 3.1, 2), limb(m, off(m, dir(e, m), 2.5), 2.3, 2.5, 2)],
  leg: (p, k, a, f) => [limb(p, k, 6.8, 6.1, 4.2), limb(k, a, 4.2, 4.3, 2.4), limb(off(a, dir(a, f), -2.5), f, 2.9, 2.8, 1.7)],
};
function dir(a, b) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.01; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; }

const smooth = (k) => (1 - Math.cos(Math.PI * k)) / 2;
export function figure(id, label, animated = true, group = '') {
  const def = figureOf(id);
  if (!def) return '';
  const [A0, B0, gear = {}] = def, A = gear.coude ? { ...A0, coude: gear.coude } : A0, B = B0 || A, N = 10;
  const works = gear.muscles || MUSCLES[group] || [], on = (m) => works.includes(m);
  // Aller, pause, retour, pause ; ou boucle continue pour le cardio.
  let loop, amount;
  if (gear.cycle) { loop = [...gear.cycle, gear.cycle[0]].map(solve); amount = loop.map(() => 0); }
  else {
    const ks = Array.from({ length: N + 1 }, (_, i) => smooth(i / N)), pause = gear.dur ? [] : [0, 0];
    amount = [...ks, ...pause.map(() => 1), ...[...ks].reverse(), ...pause];
    const poses = new Map([...new Set(amount)].map((k) => [k, between(A, B, k)]));
    loop = amount.map((k) => poses.get(k));
  }
  const move = animated && Boolean(B0 || gear.cycle), dur = gear.dur || 4;
  const anim = (attr, fn) => (move ? `<animate attributeName="${attr}" dur="${dur}s" repeatCount="indefinite" values="${loop.map(fn).join(';')}"/>` : '');
  const f0 = loop[0], out = [], face = f0.face;
  const path = (cls, fn) => out.push(`<path class="${cls}" d="${fn(f0)}">${anim('d', fn)}</path>`);
  const line = (cls, fn) => path(cls, (q) => `M${fn(q).map(xy).join('L')}`);
  const dot = (cls, r, at) => out.push(`<circle class="${cls}" r="${r}" cx="${n1(at(f0)[0])}" cy="${n1(at(f0)[1])}">${anim('cx', (q) => n1(at(q)[0]))}${anim('cy', (q) => n1(at(q)[1]))}</circle>`);

  // ---- Décor et machine
  if (gear.sol !== false) out.push('<ellipse class="shade" cx="100" cy="129" rx="80" ry="4"/><line class="floor" x1="8" x2="192" y1="129" y2="129"/>');
  for (const [x1, y1, x2, y2] of gear.fixe || []) out.push(`<line class="eq" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`);
  for (const x of [gear.stack || []].flat()) {
    const top = (k) => n1(-24 * k);
    out.push(`<rect class="frame" x="${x - 12}" y="8" width="24" height="120" rx="3"/><path class="rail" d="M${x - 5} 12V126M${x + 5} 12V126"/>
      ${[114, 119, 124].map((y) => `<rect class="slab" x="${x - 9}" y="${y}" width="18" height="4" rx="1"/>`).join('')}
      <g>${[99, 104, 109].map((y) => `<rect class="slab lifted" x="${x - 9}" y="${y}" width="18" height="4" rx="1"/>`).join('')}${move ? `<animateTransform attributeName="transform" type="translate" dur="${dur}s" repeatCount="indefinite" values="${amount.map((k) => `0 ${top(k)}`).join(';')}"/>` : ''}</g>`);
  }
  for (const [x, y, w, h, turn] of gear.blocs || []) out.push(`<rect class="pad" x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(3, w / 2, h / 2)}"${turn ? ` transform="rotate(${turn} ${x + w / 2} ${y + h / 2})"` : ''}/>`);
  for (const [x1, y1, x2, y2] of gear.dossier || []) out.push(`<path class="pad" d="${limb([x1, y1], [x2, y2], 2.6, 2.6, 2.6)}"/>`);
  for (const [cx, cy, r] of gear.roues || []) out.push(`<circle class="wheel" cx="${cx}" cy="${cy}" r="${r}"/>`);

  // ---- Corps
  const legParts = (n, cls) => {
    const g = (q) => PARTS.leg(q[`p${n}`], q[n === 1 ? 'k' : 'k2'], q[n === 1 ? 'a' : 'a2'], q[n === 1 ? 'f' : 'f2']), K = n === 1 ? 'k' : 'k2', An = n === 1 ? 'a' : 'a2', P = `p${n}`;
    const out1 = n === 1 ? 1 : -1; // de face : côté extérieur de la jambe
    path(`${cls} shoe`, (q) => g(q)[2]); path(cls, (q) => g(q)[1]);
    if (on('mollet')) path('muscle', (q) => belly(q[K], q[An], 0.12, 0.55, face ? 0 : -1.4, 2.5));
    path(cls, (q) => g(q)[0]);
    if (on('quadri')) path('muscle', (q) => belly(q[P], q[K], 0.18, 0.88, face ? 0 : 2.1, 3.2));
    if (on('ischio') && !face) path('muscle', (q) => belly(q[P], q[K], 0.22, 0.88, -2.4, 2.7));
    if (on('adducteur')) path('muscle', (q) => belly(q[P], q[K], 0.1, 0.72, face ? -2.6 * out1 : 0, 2.6));
    if (on('abducteur') || (face && on('fessier'))) path('muscle', (q) => belly(q[P], q[K], -0.12, 0.42, face ? 3 * out1 : 0, 2.8));
  };
  const armParts = (n, cls) => {
    const S = `s${n}`, E = n === 1 ? 'e' : 'e2', M = n === 1 ? 'm' : 'm2', g = (q) => PARTS.arm(q[S], q[E], q[M]);
    path(cls, (q) => g(q)[0]);
    if (on('biceps')) path('muscle', (q) => belly(q[S], q[E], 0.25, 0.85, face ? 0 : 1.2, 2.3));
    if (on('triceps')) path('muscle', (q) => belly(q[S], q[E], 0.2, 0.85, face ? 0 : -1.3, 2.3));
    if (on('epaule')) path('muscle', (q) => limb(off(q[S], dir(q[S], q[E]), -1), lerp(q[S], q[E], 0.36), 3.4, 3.6, 1.6));
    path(cls, (q) => g(q)[1]); path(cls, (q) => g(q)[2]);
  };
  const trunk = () => {
    {
      path('body', torso);
      const T = (q, h, x) => off(off(q.p, q.up, (h * Math.hypot(q.s[0] - q.p[0], q.s[1] - q.p[1])) / TORSO), q.fwd, x), along = (q, k) => (k < 0.5 ? lerp(q.p, q.mid, k * 2) : lerp(q.mid, q.s, k * 2 - 1));
      if (face) {
        if (on('pec')) for (const x of [-1, 1]) path('muscle', (q) => limb(T(q, 30, x * 2.6), T(q, 32, x * 9), 3.4, 4, 2.8));
        if (on('dos')) for (const x of [-1, 1]) path('muscle', (q) => limb(T(q, 32, x * 6.5), T(q, 15, x * 4), 4, 3.8, 1.8));
        if (on('abdos')) path('muscle', (q) => limb(T(q, 4, 0), T(q, 23, 0), 3, 4.2, 4));
      } else {
        if (on('pec')) path('muscle', (q) => limb(off(along(q, 0.7), q.fwd, 4), off(along(q, 0.93), q.fwd, 2.6), 2.4, 3.3, 2.2));
        if (on('dos')) path('muscle', (q) => limb(off(along(q, 0.42), q.fwd, -3.6), off(along(q, 0.92), q.fwd, -3.4), 1.6, 3.1, 2.4));
        if (on('abdos')) path('muscle', (q) => limb(off(along(q, 0.14), q.fwd, 3.6), off(along(q, 0.62), q.fwd, 4), 1.7, 2.2, 1.8));
        if (on('fessier')) path('muscle', (q) => limb(off(q.p, q.fwd, -3.6, q.up, 3), off(q.p, q.fwd, -3.2, q.up, -4), 3, 3.7, 2.8));
      }
    }
  };
  const skull = () => { path('body', (q) => limb(off(q.s, q.up, 1), lerp(q.s, q.h, 0.7), 3.6, 3, 3)); path('body', head); };

  // ---- Charges
  const bell = (key, v) => {
    const u = v ? [0, 1] : [1, 0];
    line('grip', (q) => [off(q[key], u, -6), off(q[key], u, 6)]);
    for (const x of [-6.5, 6.5]) path('iron', (q) => limb(off(q[key], u, x - 1.3), off(q[key], u, x + 1.3), 4, 4, 4));
  };
  const disc = (at) => { dot('iron', 12.5, at); dot('iron-ring', 8, at); dot('hub', 2.6, at); };

  // Côté éloigné, corps, charge, puis bras proche.
  if (gear.behind) for (const [x, y, w, h] of gear.behind) out.push(`<rect class="pad" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>`);
  if (gear.lever) line('eq', (q) => [gear.lever, q[gear.leverTo || 'm']]);
  if (gear.lever2) line('eq', (q) => [gear.lever2, q[gear.leverTo2 || 'm2']]);
  if (gear.elastique) line('band', (q) => [gear.elastique, off(q.k2, [0, 1], 3)]);
  if (gear.cable2) line('cable', (q) => [gear.cable2, q.m2]);
  if (gear.cable) line('cable', (q) => [gear.cable, q[gear.cableTo || 'm']]);
  const crank = (key) => {
    const sole = (q) => off(q[key], [0, 1], 4.5, [1, 0], 5), at = gear.manivelle || gear.pedales;
    line('eq', (q) => [at, sole(q)]);
    line('grip', (q) => [off(sole(q), [1, 0], -6), off(sole(q), [1, 0], 6)]);
  };
  if (gear.manivelle || gear.pedales) crank('a2');
  if (!A.hide && f0.a2) legParts(2, face ? 'body' : 'far');
  if (!face && f0.m2) { if ((gear.load === 'db' || gear.load === 'dbv') && !A.M2 && !gear.seul) bell('m2', gear.load === 'dbv'); armParts(2, 'far'); }
  if (gear.manivelle || gear.pedales) crank('a');
  if (!face) skull();
  if (face) { if (!A.hide) legParts(1, 'body'); trunk(); skull(); } else { if (!A.hide && !A.jambeDevant) legParts(1, 'body'); trunk(); if (!A.hide && A.jambeDevant) legParts(1, 'body'); }
  for (const [cx, cy] of [gear.cable, gear.cable2].filter(Boolean)) out.push(`<circle class="pulley" cx="${cx}" cy="${cy}" r="4.5"/><circle class="hub" cx="${cx}" cy="${cy}" r="1.4"/>`);
  if (gear.platform) line('plate-line', (q) => [off(q.a, [0, 1], 11, [1, 0], 3), off(q.a, [0, 1], -15, [1, 0], 13)]);
  if (gear.pad === 'a') dot('roller', 4.5, (q) => off(q.a, [0, 1], gear.padUnder ? 6 : -6, [1, 0], gear.padUnder ? -2 : 3));
  if (gear.pad === 'k') { dot('roller', 5, (q) => off(q.k, [1, 0], -gear.padSide)); dot('roller', 5, (q) => off(q.k2, [1, 0], gear.padSide)); }
  if (gear.belt) dot('roller', 5, (q) => off(q.p, q.fwd, 10));
  if (gear.siege) path('pad', (q) => limb(off(q.p, [0, 1], 9, [1, 0], -8), off(q.p, [0, 1], 9, [1, 0], 8), 2.5, 2.5, 2.5));
  if (gear.shoulderPad) path('pad', (q) => limb(off(q.s, [0, 1], -7, [1, 0], -8), off(q.s, [0, 1], -7, [1, 0], 4), 2.5, 2.5, 2.5));
  if (gear.chestPad) path('pad', (q) => limb(off(q.s, q.fwd, 9, q.up, 3), off(q.s, q.fwd, 9, q.up, -10), 2.5, 2.5, 2.5));
  if (gear.footLoad) { path('iron', (q) => limb(off(q.f, dir(q.a, q.f), 1), off(q.f, dir(q.a, q.f), 3), 4.5, 4.5, 4.5)); }
  if (gear.load === 'barre-hanche') disc((q) => off(q.p, q.fwd, 11));
  if (gear.load === 'plate') disc((q) => q.m);
  const bar = () => { if (gear.bar) { if (face) line('grip', (q) => [q.m, q.m2]); else dot('hub', 2.8, (q) => q.m); } };
  if (gear.load === 'db1' || gear.load === 'db1v') bellAt(gear.load === 'db1v');
  function bellAt(v) { const at = (q) => (q.m2 ? lerp(q.m, q.m2, 0.5) : q.m), u = v ? [0, 1] : [1, 0]; const y = v ? 6 : 0;
    line('grip', (q) => [off(at(q), u, -5 + y), off(at(q), u, 5 + y)]); for (const x of [-6.5 + y, 6.5 + y]) path('iron', (q) => limb(off(at(q), u, x - 1.4), off(at(q), u, x + 1.4), 4.8, 4.8, 4.8)); }
  if (face && (gear.load === 'db' || gear.load === 'dbv')) { bell('m', gear.load === 'dbv'); bell('m2', gear.load === 'dbv'); }
  if (!face && (gear.load === 'db' || gear.load === 'dbv')) bell('m', gear.load === 'dbv');
  if (face && f0.m2) armParts(2, 'body');
  if (f0.m) armParts(1, 'body');
  bar();
  for (const [x1, y1, x2, y2] of gear.devant || []) out.push(`<line class="eq" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`);
  return `<figure class="figure-ex"><svg viewBox="0 -18 200 152" role="img" aria-label="Illustration : ${label}">${out.join('')}</svg>${gear.note ? `<figcaption>${gear.note}</figcaption>` : ''}</figure>`;
}

// Carte du corps, de face et de dos. levels = { groupe : 0 à 3 }. Coordonnées depuis l'axe du corps, l'autre moitié est en miroir.
const BODY = [
  'M0 1C7 1 9 6 9 12C9 19 5 26 0 26Z', 'M0 22H5V31C11 34 18 34 23 37C25 46 21 54 19 62C17 72 16 80 17 88C19 95 20 102 19 109H0Z',
  limb([25, 43], [31, 75], 6.5, 6, 4.5), limb([31, 75], [35, 103], 4.8, 4.8, 3), limb([35, 105], [36, 113], 3, 3.6, 2.4),
  limb([10.5, 106], [12, 151], 9.5, 9, 6), limb([12, 151], [12, 192], 6, 6.4, 3.4), limb([12, 195], [15, 199], 3.6, 3.8, 3),
];
const AREAS = [
  { Pectoraux: ['M1 38C8 35 16 37 19 42C20 50 14 56 1 54Z'], Épaules: [limb([22.5, 40], [28, 52], 4.5, 5.6, 3)], Biceps: [limb([28, 57], [31, 71], 3, 4.6, 3)],
    Abdos: ['M1 58H8V67H1Z', 'M1 69H8V78H1Z', 'M1 80H8C8 88 5 95 1 98Z', 'M10.5 58L17.5 56C15.5 68 14.5 78 15.5 88L10.5 84Z'],
    Cuisses: [limb([13.5, 108], [13.5, 145], 4, 7.4, 3.6)], Adducteurs: [limb([4, 110], [6.5, 130], 2, 3.4, 1.4)] },
  { Dos: ['M0 28C4 32 9 35 16 37C10 44 5 54 0 66Z', 'M18.5 43C19 53 18 63 13 74L2 88V68C8 58 12 50 18.5 43Z'], Épaules: [limb([22.5, 40], [28, 52], 4.5, 5.6, 3)], Triceps: [limb([28, 56], [31, 72], 3, 4.8, 2.6)],
    'Ischios et fessiers': ['M1 92C8 88 17 91 18.5 99C19.5 108 13 114 1 112Z', limb([11, 119], [12, 147], 5.5, 7, 3.6)], Mollets: [limb([12, 155], [12, 177], 3.6, 6.6, 2.4)] },
];
export function bodyMap(levels, label) {
  const half = (areas) => BODY.map((d) => `<path class="skin" d="${d}"/>`).join('')
    + Object.entries(areas).map(([g, ds]) => ds.map((d) => `<path class="l${levels[g] || 0}" data-group="${g}" d="${d}"/>`).join('')).join('');
  return `<svg class="body-map" viewBox="0 0 200 218" role="img" aria-label="${label}">${AREAS.map((areas, i) =>
    `<g transform="translate(${50 + i * 100} 0)"><g>${half(areas)}</g><g transform="scale(-1 1)">${half(areas)}</g><text y="214" text-anchor="middle">${i ? 'De dos' : 'De face'}</text></g>`).join('')}</svg>`;
}
