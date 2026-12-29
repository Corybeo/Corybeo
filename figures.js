// Illustrations animées, dessinées en SVG à partir de deux positions (départ, arrivée).
// Vue de profil, tournée vers la droite, ou de face. Repère 200 x 140, sol à y = 128.
//
// Position : p bassin, t inclinaison du buste (0 = droit, 90 = couché vers la droite),
//   m main (relative à l'épaule) ou M (absolue), a cheville ; m2, M2, a2 : bras et jambe du fond.
//   e, e2 coude et k, k2 genou imposés si besoin (sinon calculés). f pointe du pied (relative).
// Matériel : fixe = traits [x1,y1,x2,y2], blocs = [x,y,l,h], load = charge portée, cable / lever = point relié à la main.
const TORSO = 38, ARM = [19, 18], LEG = [27, 26];

const stand = { p: [100, 74], t: 0, m: [2, 36], a: [100, 125] };
const seat = (x, y, back = true) => ({ blocs: [[x - 14, y + 7, 32, 6]], fixe: [[x + 2, y + 13, x + 2, 128], ...(back ? [[x - 13, y + 4, x - 17, y - 42]] : [])] });
const bench = (x1, x2, y) => ({ blocs: [[x1, y, x2 - x1, 5]], fixe: [[x1 + 8, y + 5, x1 + 8, 128], [x2 - 8, y + 5, x2 - 8, 128]] });
const stack = (x) => ({ stack: x });
const plus = (...g) => g.reduce((o, x) => ({ ...o, ...x, fixe: [...(o.fixe || []), ...(x.fixe || [])], blocs: [...(o.blocs || []), ...(x.blocs || [])] }), {});
const sit = { p: [84, 92], t: -6, a: [112, 125] };
const front = { p: [100, 74], t: 0, a: [90, 125], a2: [110, 125], m: [-8, 36], m2: [8, 36] };
const frontSit = { p: [100, 92], t: 0, k: [84, 98], a: [84, 125], k2: [116, 98], a2: [116, 125] };
const frontSeat = { blocs: [[84, 99, 32, 6]], fixe: [[100, 105, 100, 128]] };
const lie = { p: [112, 90], t: -90, a: [136, 125] };
const flat = bench(56, 120, 97);
const plank = { p: [81, 104], t: 69, M: [118, 126], a: [30, 121], f: [5, 6] };
const plankLow = { ...plank, p: [83, 118], t: 87 };
const kneePlank = { p: [69, 110], t: 58, M: [102, 126], k: [46, 124], a: [28, 114], f: [-7, -5] };
const kneeLow = { ...kneePlank, p: [73, 119], t: 82 };
const elbowPlank = { p: [82, 114], t: 81, e: [120, 126], M: [138, 126], a: [30, 121], f: [5, 6] };
const elbowKnee = { p: [76, 116], t: 76, e: [114, 126], M: [132, 126], k: [50, 124], a: [31, 114], f: [-7, -5] };
const supine = { p: [98, 121], t: -90, M: [90, 126], a: [122, 125] };
const bridge = { p: [94, 102], t: -118, M: [94, 126], a: [122, 125] };
const prone = { p: [86, 121], t: 90, a: [34, 123], f: [-8, 3] };
const hinge = { p: [84, 78], t: 78, a: [100, 125] };
const quad = { p: [76, 98], t: 82, M: [116, 126], k: [76, 124], a: [50, 125], f: [-8, 2] };
const lunge = { p: [90, 97], t: 0, a: [110, 125], k2: [84, 123], a2: [58, 122], f2: [5, 5] };
const mat = {};

export const FIGURES = {
  // Machines et poulies
  presse: [{ p: [68, 106], t: -38, m: [22, 26], a: [94, 88], f: [5, -9] }, { p: [68, 106], t: -38, m: [22, 26], a: [116, 82], f: [5, -9] }, { blocs: [[58, 113, 26, 6]], fixe: [[62, 116, 32, 76], [70, 119, 70, 128], [70, 126, 176, 126], [96, 116, 174, 74]], platform: true }],
  'leg-ext': [{ ...sit, m: [4, 36], a: [106, 116] }, { ...sit, m: [4, 36], a: [135, 86], f: [2, -9] }, plus(seat(84, 92), stack(40), { pad: 'a' })],
  'leg-curl': [{ ...sit, m: [16, 30], a: [135, 88], f: [2, -9] }, { ...sit, m: [16, 30], a: [94, 112] }, plus(seat(84, 92), stack(40), { pad: 'a', fixe: [[98, 82, 112, 82]] })],
  'hip-thrust': [{ p: [98, 112], t: -62, m: [26, 14], a: [134, 125] }, { p: [102, 92], t: -90, m: [32, 2], a: [134, 125] }, { blocs: [[48, 97, 22, 31]], fixe: [[176, 128, 176, 70]], belt: true, lever: [176, 78], leverTo: 'p' }],
  abducteurs: [{ ...frontSit, k: [93, 98], k2: [107, 98], a: [90, 124], a2: [110, 124], m: [-14, 34], m2: [14, 34] }, { ...frontSit, k: [73, 96], k2: [127, 96], a: [68, 121], a2: [132, 121], m: [-14, 34], m2: [14, 34] }, plus(frontSeat, stack(168), { pad: 'k', padSide: 7 })],
  adducteurs: [{ ...frontSit, k: [73, 96], k2: [127, 96], a: [68, 121], a2: [132, 121], m: [-14, 34], m2: [14, 34] }, { ...frontSit, k: [90, 98], k2: [110, 98], a: [88, 124], a2: [112, 124], m: [-14, 34], m2: [14, 34] }, plus(frontSeat, stack(168), { pad: 'k', padSide: -6 })],
  mollets: [{ p: [100, 66], t: 0, m: [16, 2], a: [98, 118], f: [11, -4] }, { p: [101, 56], t: 0, m: [16, 2], a: [100, 107], f: [9, 7] }, plus(stack(160), { blocs: [[104, 116, 26, 12]], lever: [146, 40], shoulderPad: true })],
  'chest-press': [{ ...sit, m: [16, 10] }, { ...sit, m: [37, 6] }, plus(seat(84, 92), stack(40), { lever: [112, 14], fixe: [[40, 14, 112, 14]] })],
  'pec-deck': [{ ...frontSit, m: [-34, 6], m2: [34, 6] }, { ...frontSit, m: [-5, 14], m2: [5, 14] }, plus(frontSeat, { lever: [70, 14], lever2: [130, 14], fixe: [[70, 14, 130, 14]] })],
  oiseau: [{ ...frontSit, m: [-5, 14], m2: [5, 14] }, { ...frontSit, m: [-34, 6], m2: [34, 6] }, plus(frontSeat, { lever: [70, 14], lever2: [130, 14], fixe: [[70, 14, 130, 14]] })],
  'tirage-v': [{ ...sit, m: [12, -34] }, { ...sit, t: -14, m: [16, 4] }, plus(seat(84, 92, false), stack(168), { cable: [98, 6], bar: true, fixe: [[98, 6, 168, 6], [98, 83, 114, 83]] })],
  'rowing-p': [{ p: [66, 106], t: 14, m: [35, 10], a: [116, 116], f: [3, -10] }, { p: [66, 106], t: -4, m: [14, 24], a: [116, 116], f: [3, -10] }, plus(stack(170), { cable: [160, 88], bar: true, blocs: [[48, 113, 40, 5]], fixe: [[56, 118, 56, 128], [122, 104, 122, 128], [160, 88, 170, 88]] })],
  'rowing-m': [{ ...sit, t: 4, m: [35, 10] }, { ...sit, t: 4, m: [12, 20] }, plus(seat(84, 92, false), stack(168), { lever: [140, 126], blocs: [[100, 58, 6, 22]], fixe: [[103, 80, 103, 128]] })],
  'dev-epaules': [{ ...sit, t: -3, m: [12, -2] }, { ...sit, t: -3, m: [8, -36] }, plus(seat(84, 92), stack(40), { lever: [40, 34] })],
  'elev-lat-m': [{ ...frontSit, m: [-14, 32], m2: [14, 32] }, { ...frontSit, m: [-36, 2], m2: [36, 2] }, plus(frontSeat, { lever: [84, 14], lever2: [116, 14], fixe: [[84, 14, 116, 14]] })],
  'curl-poulie': [{ ...stand, m: [10, 34] }, { ...stand, m: [17, 6] }, plus(stack(168), { cable: [152, 122], bar: true, fixe: [[152, 122, 168, 122]] })],
  'triceps-poulie': [{ ...stand, m: [18, 10] }, { ...stand, m: [9, 35] }, plus(stack(168), { cable: [122, 8], bar: true, fixe: [[122, 8, 168, 8]] })],
  'triceps-nuque': [{ ...stand, t: 14, m: [-13, -10], e: [120, 24] }, { ...stand, t: 14, m: [20, -30] }, plus(stack(30), { cable: [46, 20], bar: true, fixe: [[30, 20, 46, 20]] })],
  'crunch-m': [{ ...sit, t: -8, m: [10, -12] }, { ...sit, t: 42, m: [14, -8] }, plus(seat(84, 92), stack(40), { lever: [84, 88], pad: 'm' })],
  'crunch-p': [{ p: [84, 98], t: 8, k: [92, 124], a: [66, 125], f: [-8, 2], m: [12, -10] }, { p: [82, 100], t: 82, k: [92, 124], a: [66, 125], f: [-8, 2], m: [12, 6] }, plus(stack(168), { cable: [138, 8], bar: true, fixe: [[138, 8, 168, 8]] })],

  // Poids libres
  goblet: [{ ...stand, m: [12, 14] }, { p: [82, 102], t: 24, a: [100, 125], m: [12, 14] }, { load: 'dbv' }],
  squat: [{ ...stand, m: [-5, 2], e: [90, 54] }, { p: [80, 101], t: 32, a: [100, 125], m: [-5, 0], e: [92, 88] }, { load: 'plate', fixe: [[140, 40, 140, 128], [140, 104, 152, 104]] }],
  fentes: [{ ...stand, a: [108, 125], a2: [94, 125] }, { ...lunge, m: [0, 37] }, { load: 'db' }],
  'fentes-lat': [{ ...front, m: [-3, 14], m2: [3, 14] }, { p: [78, 98], t: -8, a: [62, 125], a2: [122, 125], m: [-1, 14], m2: [5, 14] }, { load: 'db1' }],
  'squat-sumo': [{ ...front, a: [76, 125], a2: [124, 125], p: [100, 80], m: [-3, 36], m2: [3, 36] }, { p: [100, 100], t: 0, k: [72, 100], a: [72, 125], k2: [128, 100], a2: [128, 125], m: [-3, 37], m2: [3, 37] }, { load: 'db1' }],
  rdl: [{ ...stand, m: [5, 36] }, { ...hinge, m: [0, 36] }, { load: 'db' }],
  'hip-thrust-b': [{ p: [98, 112], t: -62, m: [27, 12], a: [134, 125] }, { p: [102, 92], t: -90, m: [34, -4], a: [134, 125] }, { blocs: [[48, 97, 22, 31]], load: 'plate' }],
  'leg-curl-h': [{ p: [104, 89], t: -90, k: [130, 92], a: [155, 94], f: [8, 1], m: [2, 18] }, { p: [104, 89], t: -90, k: [130, 92], a: [134, 67], f: [1, -8], m: [2, 18] }, { ...bench(50, 134, 97), footLoad: true }],
  'mollets-h': [{ p: [100, 66], t: 0, m: [1, 37], a: [98, 118], f: [11, -4] }, { p: [101, 56], t: 0, m: [1, 37], a: [100, 107], f: [9, 7] }, { blocs: [[104, 116, 34, 12]], load: 'db' }],
  'dev-couche-h': [{ ...lie, m: [12, -9], e: [84, 108] }, { ...lie, m: [2, -36] }, { ...flat, load: 'db' }],
  'dev-couche': [{ ...lie, m: [12, -12], e: [84, 106] }, { ...lie, m: [2, -36] }, { ...plus(flat, { fixe: [[54, 128, 54, 52], [54, 52, 60, 48]] }), load: 'plate' }],
  'dev-incline': [{ p: [104, 101], t: -55, m: [14, -8], a: [130, 125], e: [80, 96] }, { p: [104, 101], t: -55, m: [6, -36], a: [130, 125] }, { blocs: [[92, 108, 28, 5]], fixe: [[92, 110, 58, 84], [106, 113, 106, 128], [72, 96, 72, 128]], load: 'db' }],
  'ecarte-h': [{ p: [100, 104], s: [100, 90], hide: true, m: [-36, 2], m2: [36, 2], h: [100, 80] }, { p: [100, 104], s: [100, 90], hide: true, m: [-5, -36], m2: [5, -36], h: [100, 80] }, { blocs: [[86, 98, 28, 6]], fixe: [[100, 104, 100, 128]], load: 'db', note: 'Vu depuis les pieds' }],
  pullover: [{ ...lie, m: [2, -36] }, { ...lie, m: [-34, 2] }, { ...flat, load: 'db' }],
  'rowing-h': [{ p: [78, 76], t: 82, a: [84, 125], k2: [92, 98], a2: [68, 98], f2: [-8, 1], M2: [122, 100], m: [-4, 36] }, { p: [78, 76], t: 82, a: [84, 125], k2: [92, 98], a2: [68, 98], f2: [-8, 1], M2: [122, 100], m: [-14, 12] }, { ...bench(58, 134, 101), load: 'db' }],
  'rowing-b': [{ ...hinge, t: 62, m: [2, 36] }, { ...hinge, t: 62, m: [-10, 14] }, { load: 'plate' }],
  'dev-epaules-h': [{ ...sit, t: -3, m: [12, -4] }, { ...sit, t: -3, m: [4, -37] }, { ...seat(84, 92), load: 'db' }],
  'elev-lat': [front, { ...front, m: [-36, 2], m2: [36, 2] }, { load: 'db' }],
  'oiseau-h': [{ ...front, s: [100, 56], h: [100, 60], p: [100, 74], m: [-6, 36], m2: [6, 36] }, { ...front, s: [100, 56], h: [100, 60], p: [100, 74], m: [-36, 0], m2: [36, 0] }, { load: 'db', note: 'Vu de face, buste penché en avant' }],
  curl: [stand, { ...stand, m: [16, 6] }, { load: 'db' }],
  'curl-marteau': [stand, { ...stand, m: [16, 6] }, { load: 'dbv' }],
  'triceps-h': [{ ...stand, m: [-12, -10], e: [103, 18] }, { ...stand, m: [2, -37] }, { load: 'db' }],
  'triceps-front': [{ ...lie, m: [-14, -12], e: [77, 71] }, { ...lie, m: [2, -36] }, { ...flat, load: 'db' }],
  'crunch-h': [{ ...supine, M: undefined, m: [14, -8] }, { ...supine, t: -58, M: undefined, m: [14, 0] }, { load: 'db' }],
  'twist-h': [{ p: [92, 116], t: -28, a: [128, 122], m: [28, 8] }, { p: [92, 116], t: -28, a: [128, 122], m: [10, 30] }, { load: 'db' }],

  // Tapis
  'm-squat': [stand, { p: [80, 101], t: 28, a: [100, 125], m: [35, 4] }, mat],
  'm-squat-cosaque': [{ p: [100, 86], t: 0, a: [66, 125], a2: [134, 125], m: [-6, 16], m2: [6, 16] }, { p: [80, 104], t: 6, a: [66, 125], a2: [134, 125], m: [-2, 16], m2: [10, 16] }, mat],
  'm-fentes': [{ ...stand, a: [108, 125], a2: [94, 125], m: [6, 30] }, { ...lunge, m: [6, 30] }, mat],
  'm-pont': [supine, bridge, mat],
  'm-pont-1': [{ ...supine, a2: [146, 100], f2: [5, -8] }, { ...bridge, a2: [140, 76], f2: [6, -7] }, mat],
  'm-ischios': [{ ...supine, a: [142, 125] }, { ...bridge, a: [140, 125] }, mat],
  'm-ischios-marche': [bridge, { p: [96, 108], t: -110, M: [94, 126], a: [147, 125] }, mat],
  'm-mollets': [stand, { ...stand, p: [101, 65], a: [101, 116], f: [8, 9] }, mat],
  'm-mollets-1': [{ ...stand, M: [134, 46], a2: [82, 104], f2: [-4, 8] }, { ...stand, p: [101, 65], a: [101, 116], f: [8, 9], M: [134, 40], a2: [83, 95], f2: [-4, 8] }, { fixe: [[136, 20, 136, 128]] }],
  'm-pompes-g': [kneePlank, kneeLow, mat],
  'm-pompes': [plank, plankLow, mat],
  'm-pompes-archer': [{ s: [100, 96], p: [100, 108], hide: true, M: [72, 126], M2: [128, 126] }, { s: [84, 113], p: [92, 116], hide: true, M: [72, 126], M2: [128, 126] }, { note: 'Vu de face' }],
  'm-epaules-tap': [{ ...plank, M2: [118, 126] }, { ...plank, M2: [118, 126], M: [112, 96] }, mat],
  'm-piquees': [{ p: [88, 74], t: 135, M: [136, 126], a: [62, 121], f: [6, 6] }, { p: [92, 84], t: 146, M: [136, 126], a: [62, 121], f: [6, 6] }, mat],
  'm-superman': [{ ...prone, m: [36, 2] }, { ...prone, t: 78, m: [36, -6], a: [35, 110], f: [-8, 0] }, mat],
  'm-anges': [{ ...prone, t: 82, m: [-34, -4] }, { ...prone, t: 82, m: [36, -4] }, mat],
  'm-triceps-g': [{ ...kneePlank, M: [98, 126] }, { ...kneeLow, M: [98, 126] }, mat],
  'm-triceps': [{ ...plank, M: [112, 126] }, { ...plankLow, M: [106, 126] }, mat],
  'm-deadbug': [{ p: [104, 121], t: -90, m: [0, -37], m2: [4, -37], k: [106, 94], a: [132, 92], k2: [108, 94], a2: [134, 92], f: [2, -8], f2: [2, -8] }, { p: [104, 121], t: -90, m: [0, -37], m2: [-34, -12], k: [130, 114], a: [155, 112], k2: [108, 94], a2: [134, 92], f: [2, -8], f2: [2, -8] }, mat],
  'm-crunch-inv': [{ p: [104, 121], t: -90, M: [102, 126], k: [108, 94], a: [134, 94], f: [2, -8] }, { p: [102, 110], t: -107, M: [102, 126], k: [86, 88], a: [104, 70], f: [4, -7] }, mat],
  'm-planche-g': [elbowKnee, { ...elbowKnee, p: [76, 115] }, mat],
  'm-planche': [elbowPlank, { ...elbowPlank, p: [82, 113] }, mat],
  'm-planche-longue': [{ ...elbowPlank, e: [130, 126], M: [148, 126] }, { ...elbowPlank, e: [130, 126], M: [148, 126], p: [82, 113] }, mat],
  'm-lateral-g': [{ ...elbowKnee, p: [76, 122], t: 68, m2: [0, -36] }, { ...elbowKnee, m2: [0, -36] }, mat],
  'm-lateral': [{ ...elbowPlank, p: [82, 121], t: 70, m2: [0, -36] }, { ...elbowPlank, m2: [0, -36] }, mat],

  // Mobilité
  'chat-vache': [{ ...quad, c: 9 }, { ...quad, c: -11 }, mat],
  'cercles-bras': [stand, { ...stand, m: [-6, -36] }, mat],
  'balance-jambe': [{ ...stand, M: [134, 52], a: [72, 112], a2: [100, 125] }, { ...stand, M: [134, 52], a: [136, 104], f: [6, -7], a2: [100, 125] }, { fixe: [[136, 20, 136, 128]] }],
  'rotation-buste': [{ ...quad, M: undefined, m: [8, 4], e: [104, 108], M2: [116, 126] }, { ...quad, M: undefined, m: [8, -4], e: [106, 74], M2: [116, 126] }, mat],
  'fente-rotation': [{ ...lunge, m: [35, 6] }, { ...lunge, m: [35, 6], m2: [-35, 4] }, mat],
  'pompe-omoplates': [{ ...plank, p: [81, 107], t: 72 }, plank, mat],

  // Étirements : une position tenue
  'e-quadri': [{ p: [92, 121], t: -90, k: [118, 123], a: [98, 107], f: [-7, 3], M: [90, 107], a2: [144, 125] }, null, { note: 'Vu de dessus, allongé sur le côté', sol: false }],
  'e-pecs': [{ s: [100, 58], h: [100, 44], p: [104, 92], a: [96, 134], k: [98, 114], a2: [116, 134], k2: [112, 114], m: [-37, 0], m2: [22, 18], e2: [118, 58], f: [0, 3], f2: [0, 3] }, null, { note: 'Vu de dessus', sol: false }],
  'e-dos': [{ p: [78, 110], t: 96, k: [98, 123], a: [72, 125], f: [-8, 2], M: [152, 125] }],
  'e-ischios': [{ p: [92, 121], t: -90, a: [102, 69], f: [6, -5], M: [96, 96], a2: [116, 125] }],
  'e-fessiers': [{ p: [92, 121], t: -90, k: [90, 95], a: [114, 98], f: [3, -8], k2: [108, 100], a2: [92, 88], f2: [-4, -7], M: [88, 104] }],
  'e-triceps': [{ ...stand, m: [-7, 14], e: [101, 18], m2: [3, -18], e2: [114, 26] }],
  'e-mollets': [{ p: [88, 76], t: 128, M: [148, 126], a: [60, 121], f: [8, 5] }],
  'e-epaule': [{ ...front, m: [30, 6], e: [100, 42], m2: [12, 8], e2: [116, 48] }, null, { note: 'Vu de face' }],
  'e-hanche': [{ p: [96, 96], t: -3, a: [122, 125], k2: [82, 123], a2: [56, 124], f2: [-8, 1], m: [20, 34] }],
  'e-papillon': [{ p: [100, 112], t: 0, k: [70, 116], a: [97, 125], k2: [130, 116], a2: [103, 125], m: [-4, 48], e: [90, 94], m2: [4, 48], e2: [110, 94], f: [0, 0], f2: [0, 0] }, null, { note: 'Vu de face' }],
  'e-abdos': [{ ...prone, p: [84, 121], t: 55, e: [116, 126], M: [134, 126] }],
  'e-avantbras': [{ ...stand, m: [37, 2], m2: [34, 10] }],
  'e-torsion': [{ s: [100, 44], h: [100, 30], p: [100, 82], k: [126, 88], a: [120, 113], k2: [126, 94], a2: [122, 119], m: [-37, 0], m2: [37, 0], f: [7, 2], f2: [7, 2] }, null, { note: 'Vu de dessus', sol: false }],
};
const ALIAS = { 'm-squat-pause': 'm-squat', 'squat-leger': 'm-squat', 'm-fentes-lentes': 'm-fentes', 'm-pont-1-pause': 'm-pont-1', 'm-pompes-lentes': 'm-pompes', 'm-piquees-lentes': 'm-piquees', 'm-nageur': 'm-anges' };
export const figureOf = (id) => FIGURES[ALIAS[id] || id];

const lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
function joint(a, b, [l1, l2], side) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 0.01;
  if (d >= l1 + l2) return lerp(a, b, l1 / (l1 + l2));
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * side;
  return [a[0] + (dx * along) / d + (dy * h) / d, a[1] + (dy * along) / d - (dx * h) / d];
}

function solve(q) {
  const r = ((q.t || 0) * Math.PI) / 180, up = [Math.sin(r), -Math.cos(r)];
  const p = q.p, s = q.s || [p[0] + TORSO * up[0], p[1] + TORSO * up[1]];
  const rel = (v) => v && [s[0] + v[0], s[1] + v[1]];
  const m = q.M || rel(q.m), m2 = q.M2 || rel(q.m2);
  const isFront = Boolean(q.m2 && q.a2 && !q.k2 === !q.k && Math.abs(q.t || 0) < 20 && Math.abs(q.a[0] + q.a2[0] - 2 * p[0]) < 45);
  const foot = (a, f, d) => a && [a[0] + (f || d)[0], a[1] + (f || d)[1]];
  const mid = [(p[0] + s[0]) / 2 + up[1] * -(q.c || 0) * 2, (p[1] + s[1]) / 2 + up[0] * (q.c || 0) * 2];
  return {
    p, s, m, m2, mid, a: q.a, a2: q.a2,
    e: m && (q.e || joint(s, m, ARM, isFront ? 1 : -1)), e2: m2 && (q.e2 || joint(s, m2, ARM, -1)),
    k: q.a && (q.k || joint(p, q.a, LEG, isFront ? -1 : 1)), k2: q.a2 && (q.k2 || joint(p, q.a2, LEG, 1)),
    f: foot(q.a, q.f, isFront ? [-7, 2] : [9, 2]), f2: foot(q.a2, q.f2, isFront ? [7, 2] : [9, 2]),
    h: q.h || [s[0] + 14 * up[0], s[1] + 14 * up[1]],
  };
}

const KEYS = ['p', 's', 'm', 'M', 'm2', 'M2', 'a', 'a2', 'e', 'e2', 'k', 'k2', 'f', 'f2', 'h'];
function between(A, B, k) {
  const q = { ...A, t: (A.t ?? 0) + ((B.t ?? 0) - (A.t ?? 0)) * k, c: (A.c || 0) + ((B.c || 0) - (A.c || 0)) * k };
  // Un membre imposé dans une seule des deux positions : on part de sa valeur calculée dans l'autre.
  const a = solve(A), b = solve(B);
  for (const key of KEYS) {
    if (key === 'm' || key === 'm2') {
      const M = key.toUpperCase(), from = A[M] || a[key], to = B[M] || b[key];
      if (!from && !to) continue;
      if (A[key] && B[key] && !A[M] && !B[M]) q[key] = lerp(A[key], B[key], k);
      else q[M] = lerp(from || to, to || from, k);
    } else if (key === 'M' || key === 'M2') continue;
    else if (A[key] || B[key]) q[key] = lerp(A[key] || a[key] || B[key], B[key] || b[key] || A[key], k);
  }
  return solve(q);
}

const n1 = (v) => Math.round(v * 10) / 10;
const pts = (...list) => list.map((p) => `${n1(p[0])},${n1(p[1])}`).join(' ');

export function figure(id, label, animated = true) {
  const def = figureOf(id);
  if (!def) return '';
  const [A, B0, gear = {}] = def, B = B0 || A;
  const move = animated && Boolean(B0);
  const N = 10, frames = move ? Array.from({ length: N + 1 }, (_, i) => between(A, B, (1 - Math.cos((Math.PI * i) / N)) / 2)) : [solve(A)];
  // Aller, pause, retour, pause.
  const loop = move ? [...frames, frames.at(-1), frames.at(-1), ...[...frames].reverse(), frames[0], frames[0]] : frames;
  const anim = (attr, fn) => (move ? `<animate attributeName="${attr}" dur="3.6s" repeatCount="indefinite" values="${loop.map(fn).join(';')}"/>` : '');
  const poly = (cls, fn) => `<polyline class="${cls}" points="${fn(frames[0])}">${anim('points', fn)}</polyline>`;
  const dot = (cls, r, key, dx = 0, dy = 0) => {
    const x = (q) => n1(q[key][0] + dx), y = (q) => n1(q[key][1] + dy);
    return `<circle class="${cls}" r="${r}" cx="${x(frames[0])}" cy="${y(frames[0])}">${anim('cx', x)}${anim('cy', y)}</circle>`;
  };
  const f0 = frames[0], out = [];
  for (const [x1, y1, x2, y2] of gear.fixe || []) out.push(`<line class="eq" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`);
  for (const [x, y, w, h] of gear.blocs || []) out.push(`<rect class="pad" x="${x}" y="${y}" width="${w}" height="${h}" rx="2"/>`);
  if (gear.stack) {
    const x = gear.stack, top = (i) => n1(96 - 26 * i);
    const ks = move ? Array.from({ length: N + 1 }, (_, i) => (1 - Math.cos((Math.PI * i) / N)) / 2) : [0];
    const kl = move ? [...ks, 1, 1, ...[...ks].reverse(), 0, 0] : ks;
    out.push(`<path class="eq" d="M${x - 11} 128V10H${x + 11}V128"/><rect class="pad" x="${x - 8}" y="112" width="16" height="14"/>
      <rect class="load" x="${x - 8}" y="96" width="16" height="13" rx="1">${move ? `<animate attributeName="y" dur="3.6s" repeatCount="indefinite" values="${kl.map(top).join(';')}"/>` : ''}</rect>`);
  }
  if (gear.sol !== false) out.push('<line class="floor" x1="10" x2="190" y1="128.5" y2="128.5"/>');
  // Côté éloigné, puis corps, puis charge, puis bras proche.
  if (f0.a2 && !A.hide) out.push(poly('far', (q) => pts(q.p, q.k2, q.a2, q.f2)));
  if (f0.m2) out.push(poly('far', (q) => pts(q.s, q.e2, q.m2)));
  if (gear.lever) out.push(poly('eq', (q) => pts(gear.lever, gear.shoulderPad ? q.s : q[gear.leverTo || 'm'])));
  if (gear.lever2) out.push(poly('eq', (q) => pts(gear.lever2, q.m2)));
  if (gear.cable) out.push(poly('cable', (q) => pts(gear.cable, q.m)), `<circle class="pulley" cx="${gear.cable[0]}" cy="${gear.cable[1]}" r="4"/>`);
  if (!A.hide) {
    const d = (q) => `M${pts(q.p)}Q${pts(q.mid)} ${pts(q.s)}`;
    out.push(`<path class="body torso" d="${d(f0)}">${anim('d', d)}</path>`, poly('body', (q) => pts(q.p, q.k, q.a, q.f)));
  }
  out.push(dot('head', 8, 'h'));
  if (gear.platform) out.push(poly('load-line', (q) => pts([q.a[0] - 1, q.a[1] + 12], [q.a[0] + 11, q.a[1] - 16])));
  if (gear.pad === 'a') out.push(dot('load', 5, 'a', 2, -4));
  if (gear.pad === 'm') out.push(dot('load', 5, 'm'));
  if (gear.pad === 'k') out.push(dot('load', 5, 'k', -gear.padSide), dot('load', 5, 'k2', gear.padSide));
  if (gear.belt) out.push(dot('load', 5, 'p', 0, -7));
  if (gear.shoulderPad) out.push(dot('load', 5, 's', 2, -3));
  if (gear.footLoad) out.push(dot('load', 6, 'f'));
  const arm = poly('body arm', (q) => pts(q.s, q.e, q.m));
  const bell = (key, v) => poly('load-line', (q) => (v ? pts([q[key][0], q[key][1] - 7], [q[key][0], q[key][1] + 7]) : pts([q[key][0] - 7, q[key][1]], [q[key][0] + 7, q[key][1]])));
  if (gear.load === 'plate') out.push(dot('plate-disc', 13, 'm'), arm, dot('load', 3, 'm'));
  else out.push(arm);
  if (gear.load === 'db' || gear.load === 'dbv') { out.push(bell('m', gear.load === 'dbv')); if (f0.m2 && !A.M2) out.push(bell('m2')); }
  if (gear.load === 'db1') out.push(dot('load', 7, 'm', 3));
  if (gear.bar) out.push(dot('load', 4, 'm'));
  return `<figure class="figure-ex"><svg viewBox="0 -12 200 146" role="img" aria-label="Illustration : ${label}">${out.join('')}</svg>${gear.note ? `<figcaption>${gear.note}</figcaption>` : ''}</figure>`;
}
