// ===== datos: personajes, vehiculos, objetos, circuitos =====
// estadisticas 0..10: spd velocidad, acc aceleracion, wgt peso, han manejo, tra traccion, mt miniturbo
const CLS = {
  L: { name: 'Ligero', s: { spd: 2, acc: 8, wgt: 1, han: 8, tra: 6, mt: 7 } },
  M: { name: 'Medio', s: { spd: 5, acc: 5, wgt: 5, han: 5, tra: 5, mt: 5 } },
  H: { name: 'Pesado', s: { spd: 8, acc: 2, wgt: 9, han: 3, tra: 4, mt: 3 } }
};
const CHARS = [
  { id: 'pipo', name: 'Pipo', cls: 'L', kind: 'pollito', c1: 0xffd43a, c2: 0xff8a1e, kart: 0xffb81c, mod: { acc: 1 }, tag: 'Pollito con prisa' },
  { id: 'lulu', name: 'Lulú', cls: 'L', kind: 'conejita', c1: 0xfff4f8, c2: 0xff9cc8, kart: 0xff6fae, mod: { han: 1 }, tag: 'Conejita saltarina' },
  { id: 'kiko', name: 'Kiko', cls: 'L', kind: 'cangrejo', c1: 0xff5a3c, c2: 0xffd9b8, kart: 0xe8412a, mod: { tra: 1 }, tag: 'Cangrejo de playa' },
  { id: 'nube', name: 'Nube', cls: 'L', kind: 'nube', c1: 0xf2f8ff, c2: 0x7cc8ff, kart: 0x5ab4ff, mod: { mt: 2, wgt: -1 }, tag: 'Nubecita traviesa', lock: 'concha' },
  { id: 'rocco', name: 'Rocco', cls: 'M', kind: 'zorro', c1: 0xff8a2a, c2: 0xfff3e2, kart: 0xff6a1a, mod: { spd: 1 }, tag: 'Zorro piloto' },
  { id: 'mara', name: 'Mara', cls: 'M', kind: 'pinguina', c1: 0x263049, c2: 0xffffff, kart: 0x27c4b8, mod: { han: 1 }, tag: 'Pingüina del hielo' },
  { id: 'sol', name: 'Sol', cls: 'M', kind: 'chica', c1: 0xffd21a, c2: 0x8a4a28, kart: 0x2f8cff, mod: { acc: 1 }, tag: 'Farera valiente' },
  { id: 'tico', name: 'Tico', cls: 'M', kind: 'tucan', c1: 0x1e1f2a, c2: 0xff9a1a, kart: 0x2fd25a, mod: { mt: 1 }, tag: 'Tucán de la selva', lock: 'cometa' },
  { id: 'bruno', name: 'Bruno', cls: 'H', kind: 'oso', c1: 0x9a5f38, c2: 0xe8c49a, kart: 0xc8322a, mod: { acc: 1 }, tag: 'Oso grandullón' },
  { id: 'duna', name: 'Duna', cls: 'H', kind: 'morsa', c1: 0xa07e6c, c2: 0xfff6e6, kart: 0x3a6ad8, mod: { wgt: 1 }, tag: 'Morsa imparable', lock: 'dificil' },
  { id: 'rino', name: 'Rino', cls: 'H', kind: 'rino', c1: 0x8c96ab, c2: 0xd9dee8, kart: 0x6a4ad8, mod: { spd: 1 }, tag: 'Rinoceronte turbo' },
  { id: 'voltio', name: 'Voltio', cls: 'H', kind: 'robot', c1: 0xb8c4d2, c2: 0x3ae0ff, kart: 0x2a2f3a, mod: { han: 1, mt: 1 }, tag: 'Robot de carreras', lock: 'oro' }
];
const BODIES = [
  { id: 'clasico', name: 'Clásico', type: 'kart', mod: {} },
  { id: 'bolido', name: 'Bólido', type: 'kart', mod: { spd: 2, acc: -1, han: -1 } },
  { id: 'pulga', name: 'Pulga', type: 'kart', mod: { acc: 2, han: 1, spd: -2, wgt: -1 } },
  { id: 'tanque', name: 'Tanque', type: 'kart', mod: { wgt: 3, spd: 1, acc: -2, han: -1 }, lock: 'cometa' },
  { id: 'scooter', name: 'Scooter', type: 'moto', mod: { acc: 2, han: 1, spd: -1, wgt: -1, mt: 1 } },
  { id: 'rayo', name: 'Rayo', type: 'moto', mod: { spd: 2, han: 1, acc: -1, wgt: -1, tra: -1 }, lock: 'concha' },
  { id: 'trueno', name: 'Trueno', type: 'moto', mod: { wgt: 2, spd: 1, han: -1, acc: -1 } },
  { id: 'quad', name: 'Quad', type: 'quad', mod: { tra: 3, wgt: 1, spd: -1 } },
  { id: 'buggy', name: 'Buggy', type: 'quad', mod: { tra: 2, acc: 1, han: -1, mt: 1 }, lock: 'dificil' }
];
const WHEELS = [
  { id: 'normal', name: 'Normales', mod: {}, tire: 0x24242a, rim: 0xd8dde6, r: 0.36, w: 0.34 },
  { id: 'slick', name: 'Lisas', mod: { spd: 1, tra: -2 }, tire: 0x1c1c22, rim: 0xffcc22, r: 0.36, w: 0.42 },
  { id: 'tacos', name: 'Tacos', mod: { tra: 2, spd: -1 }, tire: 0x302a26, rim: 0x8a6a4a, r: 0.42, w: 0.40 },
  { id: 'mini', name: 'Mini', mod: { acc: 2, spd: -1, wgt: -1 }, tire: 0x24242a, rim: 0xff5a8a, r: 0.28, w: 0.28 },
  { id: 'gorda', name: 'Gordas', mod: { wgt: 1, tra: 1, acc: -1, mt: 1 }, tire: 0x222228, rim: 0x3ae0a0, r: 0.44, w: 0.52, lock: 'concha' }
];
const STAT_NAMES = [['spd', 'Velocidad'], ['acc', 'Aceleración'], ['wgt', 'Peso'], ['han', 'Manejo'], ['tra', 'Tracción'], ['mt', 'Miniturbo']];
function combStats(ch, bd, wh) {
  const s = Object.assign({}, CLS[ch.cls].s);
  for (const m of [ch.mod, bd.mod, wh.mod]) for (const k in m) s[k] += m[k];
  for (const k in s) s[k] = clamp(s[k], 0, 10);
  return s;
}

// ---------- objetos (hacen lo mismo que los clasicos del genero, con nombre y forma propios) ----------
const ITEMS = {
  guindilla: { name: 'Guindilla turbo', icon: '🌶️' },
  guindilla3: { name: 'Triple guindilla', icon: '🌶️', n: 3 },
  oro: { name: 'Guindilla de oro', icon: '🔥' },
  bola: { name: 'Bola de hielo', icon: '🧊' },
  bola3: { name: 'Tres bolas de hielo', icon: '🧊', n: 3 },
  misil: { name: 'Misil buscador', icon: '🎯' },
  misil3: { name: 'Tres misiles', icon: '🎯', n: 3 },
  avispon: { name: 'Avispón', icon: '🐝' },
  medusa: { name: 'Medusa', icon: '🪼' },
  medusa3: { name: 'Tres medusas', icon: '🪼', n: 3 },
  falso: { name: 'Orbe trampa', icon: '🔮' },
  bomba: { name: 'Petardo', icon: '🧨' },
  tinta: { name: 'Calamar de tinta', icon: '🦑' },
  rayo: { name: 'Rayo encogedor', icon: '⚡' },
  supernova: { name: 'Supernova', icon: '🌟' },
  torpedo: { name: 'Torpedo piloto', icon: '🚀' },
  gigante: { name: 'Pócima gigante', icon: '🧪' },
  caracola: { name: 'Caracola', icon: '🐚' },
  tuercas: { name: 'Saco de tuercas', icon: '🔩' }
};
// pesos por posicion: columnas = primero, 25%, mitad, 75%, ultimo (como en el clasico: delante objetos flojos, detras los buenos)
const ITEM_TABLE = {
  medusa: [30, 12, 4, 0, 0], medusa3: [5, 10, 6, 2, 0], bola: [24, 16, 8, 3, 0], bola3: [0, 6, 10, 6, 1],
  misil: [2, 16, 14, 8, 2], misil3: [0, 2, 10, 12, 6], falso: [12, 4, 0, 0, 0], tuercas: [16, 6, 2, 0, 0],
  caracola: [5, 3, 2, 1, 0], guindilla: [4, 12, 12, 8, 4], guindilla3: [0, 4, 10, 14, 12], oro: [0, 0, 3, 8, 10],
  bomba: [0, 5, 8, 6, 2], tinta: [0, 4, 6, 4, 0], avispon: [0, 1, 4, 5, 4], rayo: [0, 0, 1, 4, 9],
  supernova: [0, 0, 3, 10, 14], torpedo: [0, 0, 1, 6, 14], gigante: [0, 1, 4, 6, 6]
};
// modo objetos locos: solo los buenos
const ITEM_CRAZY = ['guindilla3', 'oro', 'misil3', 'bola3', 'supernova', 'torpedo', 'gigante', 'rayo', 'bomba', 'avispon', 'tinta', 'caracola'];

// ---------- temas visuales ----------
const THEMES = {
  playa: {
    skyTop: 0x3f8fe0, skyHor: 0xbfe6ff, fog: 0xbfe2f7, fogD: 0.0022, sun: [0.45, 0.75, 0.35], sunC: 0xfff1d6, amb: 0x9cc4e8, gnd: 0xc8b890,
    grass: [0x7cc95a, 0x63b548], off: 0xe8d7a0, road: 0x6a6f7a, curb: [0xff3b3b, 0xffffff], wall: 'valla', wallC: [0xffffff, 0x2a8cff],
    water: { y: -1.2, c: 0x1cc6d8 }, sand: 0xf2e2b0, ground: 'playa', props: [['palmera', 5], ['arbusto', 3], ['roca', 1], ['sombrilla', 2], ['flores', 2]],
    music: { bpm: 132, root: 62, mode: 'major', seed: 11 }
  },
  campo: {
    skyTop: 0x4aa2f0, skyHor: 0xd8f0ff, fog: 0xd0ebfa, fogD: 0.0020, sun: [0.5, 0.8, 0.2], sunC: 0xfff4de, amb: 0xa8cce8, gnd: 0x8aa870,
    grass: [0x86d05a, 0x5fb642], off: 0x6fbf4a, road: 0x70747e, curb: [0xff4a3a, 0xffffff], wall: 'seto', wallC: [0x3f9a3a, 0x2f7e2e],
    water: null, ground: 'colinas', props: [['arbol', 6], ['girasol', 4], ['flores', 4], ['molino', 0.6], ['fardo', 2], ['valla', 2]],
    music: { bpm: 128, root: 67, mode: 'mixo', seed: 23 }
  },
  desierto: {
    skyTop: 0x3c8ae0, skyHor: 0xffe2b0, fog: 0xf6d9a8, fogD: 0.0024, sun: [0.3, 0.7, 0.5], sunC: 0xffe6b8, amb: 0xd8b890, gnd: 0xc8905a,
    grass: [0xe8b870, 0xd89c58], off: 0xdcae6c, road: 0x8a7866, curb: [0xff7a1a, 0xffffff], wall: 'roca', wallC: [0xc8743a, 0xa85a2a],
    water: null, ground: 'meseta', props: [['cactus', 5], ['roca', 4], ['mesa', 0.7], ['calavera', 0.5], ['arbusto_seco', 3]],
    music: { bpm: 124, root: 62, mode: 'dorian', seed: 37 }
  },
  puerto: {
    skyTop: 0x5a4aa8, skyHor: 0xffb07a, fog: 0xf0a888, fogD: 0.0026, sun: [-0.55, 0.35, 0.4], sunC: 0xffc48a, amb: 0x9a8ac8, gnd: 0x8a6a5a,
    grass: [0xb8a890, 0xa89880], off: 0xb0a088, road: 0x6a6470, curb: [0xffd23a, 0x3a3a48], wall: 'casas', wallC: [0xf3e3c3, 0xe8b89a],
    water: { y: -1.5, c: 0x2a7ab8 }, sand: 0xd8c8a0, ground: 'plano', props: [['farola', 4], ['barril', 2], ['caja', 2], ['barca', 1]],
    music: { bpm: 118, root: 65, mode: 'major', seed: 41 }, lamps: true
  },
  nieve: {
    skyTop: 0x5a8ed8, skyHor: 0xe8f4ff, fog: 0xe6f0fa, fogD: 0.0030, sun: [0.4, 0.6, 0.3], sunC: 0xfff8f0, amb: 0xb8d0f0, gnd: 0xc8d4e4,
    grass: [0xf4f8ff, 0xdce8f6], off: 0xe8f0fa, road: 0x8a94a8, curb: [0x2a7aff, 0xffffff], wall: 'nieve', wallC: [0xffffff, 0xe0ecf8],
    water: null, ground: 'montes', props: [['pino', 7], ['muñeco', 1], ['roca_nieve', 2], ['cabaña', 0.4]],
    music: { bpm: 126, root: 64, mode: 'minor', seed: 53 }
  },
  selva: {
    skyTop: 0x3a9ad8, skyHor: 0xc8f0d8, fog: 0xa8dcc0, fogD: 0.0030, sun: [0.35, 0.8, 0.3], sunC: 0xfff0c8, amb: 0x88c0a0, gnd: 0x5a7a3a,
    grass: [0x3aa040, 0x2a8a34], off: 0x5a8a34, road: 0x9a7650, curb: [0xffd23a, 0x3a8a2a], wall: 'troncos', wallC: [0x8a5a34, 0x6a4424],
    water: { y: -1.4, c: 0x2ab8a0 }, sand: 0xc8b070, ground: 'colinas', props: [['palmera', 3], ['helecho', 5], ['arbol_selva', 5], ['flores', 3], ['roca', 1]],
    music: { bpm: 136, root: 60, mode: 'dorian', seed: 67 }
  },
  volcan: {
    skyTop: 0x2a1020, skyHor: 0xc0402a, fog: 0x6a2420, fogD: 0.0034, sun: [0.2, 0.6, -0.5], sunC: 0xffa070, amb: 0x8a4038, gnd: 0x3a1c18,
    grass: [0x3a2a28, 0x2a1e1c], off: 0x4a3430, road: 0x4a4048, curb: [0xff4a1a, 0x2a2228], wall: 'roca', wallC: [0x4a3430, 0x3a2624],
    water: { y: -6, c: 0xff5a10, lava: true }, ground: 'volcan', props: [['roca_volc', 5], ['pincho', 3], ['humo', 1]],
    music: { bpm: 140, root: 57, mode: 'phryg', seed: 79 }, voidFall: true
  },
  estelar: {
    skyTop: 0x05020f, skyHor: 0x2a1a5a, fog: 0x140a30, fogD: 0.0016, sun: [0.3, 0.7, 0.4], sunC: 0xd8d0ff, amb: 0x6a5ab8, gnd: 0x1a1040,
    grass: [0x1a1a3a, 0x12122a], off: 0x2a2250, road: 0x1c1a3a, curb: [0x2af0ff, 0xff3af0], wall: 'neon', wallC: [0x2af0ff, 0xff3af0],
    water: null, ground: 'vacio', props: [['asteroide', 3], ['anillo', 1]],
    music: { bpm: 144, root: 62, mode: 'minor', seed: 97 }, voidFall: true, stars: true
  }
};

// ---------- circuitos ----------
// pts: [x, z, y]; t = fraccion de vuelta (0..1); d = desplazamiento lateral (+ izquierda)
const TRACKS = [
  { id: 'bahia', name: 'Bahía Turquesa', cup: 0, theme: 'playa', w: 17, scale: 1,
    pts: [[0, 0, 0], [80, 0, 0], [150, 8, 0], [205, 45, 0.5], [215, 110, 1.5], [185, 165, 2], [125, 175, 1.5], [85, 140, 0.5], [40, 150, 0.5], [0, 195, 1.5], [-60, 205, 2.5], [-125, 175, 2], [-155, 110, 1], [-145, 45, 0.5], [-95, 8, 0], [-45, 0, 0]],
    items: [0.17, 0.46, 0.74], boosts: [[0.40, 0], [0.88, 3]], ramps: [[0.62, -5, 5]], coins: [[0.09, 4, 5], [0.3, -4, 5], [0.55, 0, 5], [0.8, -3, 5]],
    hazard: { type: 'cangrejo', t: [0.33, 0.93] } },
  { id: 'valle', name: 'Valle Girasol', cup: 0, theme: 'campo', w: 16, scale: 1,
    pts: [[0, 0, 0], [90, 0, 0], [160, -15, 2], [220, 15, 6], [240, 85, 10], [200, 135, 12], [130, 125, 10], [90, 165, 8], [110, 225, 6], [60, 265, 4], [-20, 255, 3], [-75, 205, 2], [-60, 145, 4], [-110, 100, 6], [-130, 40, 3], [-80, 0, 0]],
    items: [0.15, 0.43, 0.7], boosts: [[0.3, -3], [0.58, 3], [0.9, 0]], ramps: [[0.51, -4, 4]], coins: [[0.08, 0, 5], [0.25, 4, 5], [0.62, -4, 5], [0.82, 0, 5]],
    hazard: { type: 'oveja', t: [0.36, 0.77] } },
  { id: 'canon', name: 'Cañón Dorado', cup: 0, theme: 'desierto', w: 16, scale: 0.88,
    pts: [[0, 0, 0], [100, 0, 0], [170, 20, 1], [200, 85, 3], [165, 145, 5], [100, 150, 6], [55, 115, 6], [5, 145, 7], [0, 215, 7], [55, 265, 6], [140, 270, 4], [215, 235, 2], [255, 170, 1], [250, 100, 0], [265, 30, 0], [220, -40, 0], [140, -72, 0], [50, -78, 0], [-25, -66, 0], [-62, -36, 0], [-48, -6, 0]],
    items: [0.12, 0.38, 0.62, 0.84], boosts: [[0.27, 0], [0.55, -4], [0.75, 4]], ramps: [[0.47, -5, 5], [0.92, -4, 4]], coins: [[0.06, 0, 5], [0.2, 3, 5], [0.5, -3, 5], [0.7, 0, 5]],
    hazard: { type: 'rodadora', t: [0.33, 0.66] } },
  { id: 'puerto', name: 'Puerto Farol', cup: 0, theme: 'puerto', w: 15, scale: 1.05,
    pts: [[0, 0, 0], [70, 0, 0], [112, 12, 0], [122, 55, 0], [122, 100, 0], [150, 132, 0], [200, 132, 0], [232, 162, 0], [232, 212, 0], [200, 242, 0], [140, 242, 0], [100, 212, 0], [60, 220, 0], [20, 250, 0], [-32, 240, 0], [-52, 198, 0], [-40, 150, 0], [-72, 110, 0], [-72, 58, 0], [-42, 14, 0]],
    items: [0.14, 0.42, 0.69, 0.9], boosts: [[0.22, 0], [0.56, 3], [0.8, -3]], ramps: [[0.33, -4, 4]], coins: [[0.07, 0, 5], [0.28, -3, 5], [0.5, 3, 5], [0.75, 0, 5]],
    hazard: { type: 'carrito', t: [0.47, 0.86] } },
  { id: 'nevado', name: 'Pico Nevado', cup: 1, theme: 'nieve', w: 16, scale: 0.9,
    pts: [[0, 0, 0], [90, 0, 2], [160, 20, 6], [200, 75, 11], [190, 140, 16], [140, 175, 20], [80, 160, 22], [50, 110, 22], [0, 95, 20], [-50, 130, 17], [-60, 195, 14], [-20, 245, 11], [50, 260, 9], [100, 300, 7], [70, 350, 5], [-10, 355, 4], [-90, 320, 3], [-130, 250, 2], [-150, 170, 1], [-140, 90, 0], [-100, 25, 0], [-50, 0, 0]],
    items: [0.13, 0.36, 0.6, 0.83], boosts: [[0.3, 0], [0.7, 0]], ramps: [[0.44, -5, 5], [0.93, -4, 4]], coins: [[0.06, 0, 5], [0.24, 3, 5], [0.52, -3, 5], [0.76, 0, 5]],
    ice: [[0.47, 0.56], [0.77, 0.82]], hazard: { type: 'bola_nieve', t: [0.2, 0.66] } },
  { id: 'selva', name: 'Selva Tucán', cup: 1, theme: 'selva', w: 16, scale: 1,
    pts: [[0, 0, 0], [80, 0, 0], [150, -20, 1], [200, 20, 2], [190, 90, 3], [230, 150, 4], [200, 215, 4], [130, 220, 3], [95, 175, 2], [40, 190, 2], [10, 250, 3], [-55, 265, 4], [-110, 225, 3], [-100, 160, 2], [-140, 110, 1], [-130, 45, 0], [-70, 5, 0]],
    items: [0.14, 0.41, 0.66, 0.88], boosts: [[0.26, 3], [0.53, -3], [0.78, 0]], ramps: [[0.35, -5, 5], [0.72, -4, 4]], coins: [[0.07, 0, 5], [0.22, -3, 5], [0.48, 3, 5], [0.83, 0, 5]],
    bridge: [[0.58, 0.64]], hazard: { type: 'tronco', t: [0.3, 0.92] } },
  { id: 'volcan', name: 'Volcán Brasa', cup: 1, theme: 'volcan', w: 16, scale: 0.9,
    pts: [[0, 0, 0], [90, 0, 2], [150, 30, 5], [160, 95, 8], [110, 130, 10], [50, 110, 12], [10, 150, 14], [40, 210, 16], [110, 225, 18], [170, 200, 20], [230, 230, 20], [250, 300, 18], [190, 350, 15], [110, 340, 12], [40, 310, 10], [-30, 330, 8], [-90, 290, 6], [-100, 220, 5], [-70, 160, 4], [-110, 100, 3], [-100, 35, 1], [-50, 5, 0]],
    items: [0.12, 0.35, 0.58, 0.82], boosts: [[0.24, 0], [0.5, 3], [0.74, -3]], ramps: [[0.42, -5, 5], [0.66, -5, 5]], coins: [[0.06, 0, 5], [0.2, 3, 5], [0.46, -3, 5], [0.7, 0, 5]],
    open: [[0.3, 0.4, 'B'], [0.55, 0.64, 'B'], [0.86, 0.94, 'L']], hazard: { type: 'lava', t: [0.27, 0.78] } },
  { id: 'estelar', name: 'Anillo Estelar', cup: 1, theme: 'estelar', w: 17, scale: 0.85,
    pts: [[0, 0, 0], [100, 0, 0], [180, -25, 3], [250, 10, 7], [270, 90, 10], [230, 160, 12], [160, 175, 12], [110, 140, 10], [60, 160, 8], [40, 230, 9], [90, 290, 12], [170, 300, 14], [230, 340, 15], [200, 410, 14], [110, 420, 12], [20, 390, 10], [-50, 340, 8], [-80, 260, 6], [-140, 220, 4], [-170, 140, 3], [-150, 60, 2], [-90, 10, 1]],
    items: [0.11, 0.33, 0.55, 0.78], boosts: [[0.2, 0], [0.27, 0], [0.47, 4], [0.64, -4], [0.9, 0]], ramps: [[0.39, -5, 5], [0.71, -5, 5]], coins: [[0.05, 0, 5], [0.17, 3, 5], [0.43, -3, 5], [0.6, 0, 5], [0.84, 3, 5]],
    open: [[0.08, 0.31, 'B'], [0.39, 0.5, 'B'], [0.6, 0.76, 'B'], [0.84, 0.98, 'B']], hazard: { type: 'meteoro', t: [0.36, 0.8] } }
];
const CUPS = [
  { id: 'concha', name: 'Copa Concha', icon: '🐚', tracks: [0, 1, 2, 3] },
  { id: 'cometa', name: 'Copa Cometa', icon: '☄️', tracks: [4, 5, 6, 7] }
];
const CLASSES = [
  { id: 'facil', name: 'Fácil', cc: '50 cc', vmax: 22, ai: 0.82 },
  { id: 'normal', name: 'Normal', cc: '100 cc', vmax: 26, ai: 0.92 },
  { id: 'dificil', name: 'Difícil', cc: '150 cc', vmax: 30, ai: 1.0 },
  { id: 'espejo', name: 'Espejo', cc: '150 cc ↔', vmax: 30, ai: 1.0, mirror: true, lock: 'dificil' }
];
const POINTS = [15, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
