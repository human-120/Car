// Все настраиваемые числа игры собраны здесь.

export const STORAGE_KEY = 'gruenring.v1';

export const DEFAULT_SETTINGS = {
  lang: 'en',           // en | ru
  engineVolume: 0.7,
  musicVolume: 0.35,
  musicOn: true,
  quality: 'medium',
  sensitivity: 1,
  telemetry: false,
  autoGear: false,
  dash: 'strip',        // вид приборов: strip | arc | neon | retro | corner
  drawDistance: 2200,   // м
};

export const DEFAULT_GARAGE = {
  color: '#c4261d',
  rimStyle: 0,
  rimColor: '#b9bec4',
  clearance: 0,     // мм относительно заводского
  stiffness: 1,     // множитель
  damping: 1,       // множитель
  camber: -1.5,     // градусы
  trackWidth: 0,    // мм на сторону
  rearGrip: 1,      // сцепление задних шин, множитель
  steerLock: 1,     // выворот руля, множитель
  tread: 0,         // протектор: 0 — дорожный, 1 — грязевой
};

export const PAINTS = [
  ['#c4261d', 'Red'], ['#e8e6df', 'White'], ['#14171b', 'Black'], ['#f2b705', 'Yellow'],
  ['#1f5fbf', 'Blue'], ['#1e6b46', 'Green'], ['#e5641c', 'Orange'], ['#7d8790', 'Silver'],
  ['#5b2a86', 'Purple'], ['#7fb8c9', 'Light blue'],
];

export const RIM_PAINTS = [
  ['#b9bec4', 'Silver'], ['#1b1d20', 'Black'], ['#b08a45', 'Bronze'], ['#e9e9e6', 'White'],
];

export const RIM_STYLES = ['5 spokes', '10 spokes', 'Turbo disc'];

// reflect — размер отражённого кадра относительно экрана, props — дальность мелочей на улицах
export const QUALITY = {
  low:    { pixelRatio: 1,   bloom: false, reflect: 0,    props: 0.55, particles: 90,  shadows: false, shadowMap: 512,  trees: 0.35, crowd: 0 },
  medium: { pixelRatio: 1.5, bloom: true,  reflect: 0.4,  props: 0.85, particles: 260, shadows: true,  shadowMap: 1024, trees: 0.7,  crowd: 0.6 },
  high:   { pixelRatio: 2,   bloom: true,  reflect: 0.55, props: 1.2,  particles: 600, shadows: true,  shadowMap: 2048, trees: 1,    crowd: 1 },
};

export const CAR = {
  name: 'GR Coupe', note: 'Petrol, rear-wheel drive, 6 gears',
  cg: 0.48,             // высота центра масс, м
  mass: 1350,
  inertia: 1950,
  frontAxle: 1.35,      // от центра масс, м
  rearAxle: 1.25,
  halfTrack: 0.8,
  wheelRadius: 0.34,
  halfWidth: 0.95,
  halfLength: 2.25,
  dragArea: 0.5,
  downforce: 0.95,
  brakeForce: 19500,
  gripAsphalt: 1.34,
  gripCurb: 1.22,
  gripGrass: 0.6,
  maxSteer: 0.6,
  // Трансмиссия
  gears: [0, 3.4, 2.25, 1.65, 1.28, 1.03, 0.85],
  reverse: 3.3,
  finalDrive: 3.7,
  torque: 440,
  idle: 950,
  redline: 7600,
  limiter: 8000,
  maxRpm: 8500,
  shiftTime: 0.16,
};

// Электромобиль: передач нет (только D и R), тяга с места, полный привод, рекуперация при отпущенном газе
export const TAYCAN = {
  name: 'Porsche Taycan', note: 'Electric, all-wheel drive, no gears and no engine sound',
  electric: true,
  mass: 2250,
  inertia: 3500,
  cg: 0.41,
  frontAxle: 1.48,
  rearAxle: 1.42,
  halfTrack: 0.845,
  wheelRadius: 0.355,
  halfWidth: 0.99,
  halfLength: 2.48,
  dragArea: 0.34,
  downforce: 0.6,
  brakeForce: 33000,
  maxSteer: 0.6,
  power: 560000,        // Вт
  maxForce: 25500,      // Н на колёсах
  awd: 0.42,            // доля тяги на передней оси
  topSpeed: 72.2,       // м/с, 260 км/ч
  reverseSpeed: 12,
  idle: 0,
  maxRpm: 1, redline: 9, limiter: 9,
};
// Пикап: рамный внедорожник с большим клиренсом, длинными ходами подвески и полным приводом
export const PICKUP = {
  name: '4×4 Pickup', note: 'Petrol, all-wheel drive, high ground clearance',
  mass: 2150,
  inertia: 4300,
  cg: 0.7,
  frontAxle: 1.62,
  rearAxle: 1.58,
  halfTrack: 0.86,
  wheelRadius: 0.42,
  halfWidth: 1.03,
  halfLength: 2.72,
  dragArea: 0.95,
  downforce: 0.15,
  brakeForce: 29000,
  maxSteer: 0.62,
  awd: 0.45,            // доля тяги на передней оси
  travel: 0.08,         // добавка к ходу подвески, м
  ground: 0.42,         // просвет под днищем, м
  clearance: [-60, 90], // пределы настройки, мм
  gears: [0, 4.1, 2.55, 1.75, 1.3, 1.02, 0.82],
  reverse: 3.8,
  finalDrive: 3.9,
  torque: 640,
  idle: 750,
  redline: 5700,
  limiter: 6000,
  maxRpm: 6500,
  shiftTime: 0.22,
  voice: 0.8,           // мотор звучит ниже
  hoodCam: [1.62, 0.55], lampY: 0.98, view: { dist: 1.2, up: 0.5, span: 6.3, mid: 0.85 },
};
export const CARS = { coupe: CAR, taycan: TAYCAN, pickup: PICKUP };
export const DEFAULT_GARAGES = {
  coupe: DEFAULT_GARAGE,
  taycan: { ...DEFAULT_GARAGE, color: '#e8e6df', rimStyle: 2 },
  pickup: { ...DEFAULT_GARAGE, color: '#e5641c', rimStyle: 1, rimColor: '#1b1d20', tread: 0.5 },
};

// Готовые настройки гаража. Цвет и диски они не трогают
export const TUNING = ['clearance', 'stiffness', 'damping', 'camber', 'trackWidth', 'rearGrip', 'steerLock', 'tread'];
export const PRESETS = {
  stock: { name: 'Factory', note: 'Factory setup: steady behaviour on the road.' },
  drift: {
    name: 'Drift', note: 'Slippery rear, big steering lock and stiff suspension: the car breaks into a slide easily and holds it on the throttle.',
    set: { stiffness: 1.35, damping: 1.25, camber: -3.25, trackWidth: 25, rearGrip: 0.8, steerLock: 1.35, tread: 0 }, clearance: (lo) => lo * 0.6,
  },
  offroad: {
    name: 'Off-road', note: 'Maximum ride height, soft springs and knobby tyres: the car soaks up bumps and grips on grass. Less grip on asphalt.',
    set: { stiffness: 0.65, damping: 1.4, camber: -0.5, trackWidth: 30, rearGrip: 1, steerLock: 1.1, tread: 1 }, clearance: (lo, hi) => hi,
  },
};
export const clearanceRange = (id) => CARS[id].clearance || [-35, 50];
export function presetValues(preset, id) {
  const p = PRESETS[preset], d = DEFAULT_GARAGES[id];
  if (!p.set) return Object.fromEntries(TUNING.map((k) => [k, d[k]]));
  const v = { ...p.set, clearance: Math.round(p.clearance(...clearanceRange(id)) / 5) * 5 };
  if (preset === 'drift' && CARS[id].awd) v.rearGrip = 0.7;      // полный привод сорвать труднее
  return v;
}

// Кольцо по городу. Точки — координаты Blender [x, y, радиус скругления], движение правостороннее.
// Высоту маршрут берёт с полотна сам, поэтому съезды и эстакаду отдельно описывать не нужно.
export const ROUTE = {
  step: 2.5,
  checkpoints: 8,
  points: [
    [76, -52], [76, 42.5, 15], [-372.5, 42.5, 13], [-372.5, -122.65, 15],
    [-74, -122.65, 90], [-30, -116.4, 90], [496.4, -116.4, 66.4], [496.4, 476.4, 66.4],
    [-32, 476.4, 90], [-76, 482.65, 90], [-505.4, 482.65, 16], [-505.4, -256, 16], [76, -256, 14],
  ],
  sections: [
    [76, -50, 'Tower Avenue'], [40, 42.5, 'Lantern Market'], [-372.5, 20, 'Red Gate'], [-330, -122.65, 'South Avenue'],
    [-120, -122.65, 'Overpass'], [496.4, 60, 'Pyramid'], [400, 476.4, 'North Overpass'], [-200, 482.65, 'Residential Blocks'],
    [-505.4, 330, 'Arena'], [-480, -256, 'Riverfront'],
  ],
};

// Сетка улиц для навигатора: осевые линии в координатах Blender. Участки без асфальта отбрасываются сами
export const STREETS = {
  xs: [-800, -640, -500, -370, -230, -90, 70, 210, 340, 490, 640, 800],
  ys: [-800, -660, -520, -390, -250, -110, 40, 180, 320, 470, 630, 800],
  corner: 712, cornerR: 88,                                    // скругление внешнего кольца
  highway: { x0: -500, x1: 490, y0: -110, y1: 470, r: 60 },    // осевая эстакады
  // Съезды: [низ x, y, верх x, y, точка слияния x, y, вверх?]
  ramps: [
    [-205, -122.65, -75, -122.65, -30, -110, true], [328, -122.65, 198, -122.65, 150, -110, false],
    [325, 482.65, 195, 482.65, 150, 470, true], [-211, 482.65, -81, 482.65, -35, 470, false],
    [502.65, 54, 502.65, 184, 490, 230, true], [-512.65, 54, -512.65, 184, -500, 230, false],
  ],
};
export const PLACES = [
  [70, 180, 'Main Tower'], [650, 180, 'Pyramid'], [-598, 251, 'Arena'], [-732, 251, 'Drift'], [-300, -30, 'Market'],
  [275, -205, 'Ferris Wheel'], [-230, -730, 'Harbour'], [380, -600, 'Factories'], [-300, 640, 'Residential Blocks'], [640, 560, 'Business District'],
  [0, -320, 'River'], [-570, -320, 'River'], [570, -320, 'River'],
];

// ---------- Гоночный трек (лесное кольцо) ----------
export const TRACK = {
  step: 2.5,
  halfWidth: 6,
  checkpoints: 8,
};

// Осевая линия: [x, z, высота, название участка]. Первая точка — линия старта/финиша, движение на запад.
export const TRACK_POINTS = [
  [0, 500, 62, 'Start Straight'], [-200, 535, 62], [-380, 560, 60],
  [-520, 530, 56, 'Walnut Esses'], [-600, 440, 50], [-690, 400, 46], [-740, 320, 41], [-830, 285, 37], [-870, 200, 34],
  [-960, 150, 32, 'Tall Oaks'], [-1000, 40, 36],
  [-960, -100, 46, 'Airfield'], [-940, -240, 54], [-860, -340, 50], [-730, -400, 50],
  [-600, -470, 56, 'Swedish Cross'], [-540, -600, 58], [-480, -700, 54, 'Aremberg'], [-380, -690, 48],
  [-310, -600, 38, 'Fox Descent'], [-230, -530, 28], [-130, -510, 22], [-60, -560, 26],
  [-30, -640, 32, 'Forester Lodge'], [40, -690, 36], [70, -770, 36], [30, -880, 30],
  [60, -990, 20, 'Mill Bridge'], [150, -1050, 12], [225, -1058, 9], [262, -1032, 8], [262, -990, 9], [290, -945, 12], [350, -925, 15],
  [430, -900, 20, 'The Mine'], [520, -960, 24], [640, -970, 28],
  [760, -900, 36, 'Long Climb'], [860, -800, 46], [960, -740, 55], [1080, -730, 62], [1155, -665, 69],
  [1180, -570, 75, 'Carousel'], [1194, -500, 78], [1208, -466, 79.5], [1232, -452, 80.5], [1256, -466, 81.5], [1268, -502, 83], [1288, -580, 88],
  [1330, -670, 94, 'High Point'], [1400, -735, 99], [1490, -740, 102], [1560, -670, 100],
  [1560, -570, 93, 'Seesaw'], [1620, -480, 86], [1600, -380, 79],
  [1530, -310, 72, 'The Spring'], [1540, -210, 74], [1470, -130, 70, 'Nursery'], [1350, -110, 64], [1240, -155, 67],
  [1120, -168, 64, 'Swallowtail'], [1040, -148, 61], [1006, -122, 60], [1003, -90, 59.5], [1032, -66, 60], [1110, -46, 62], [1200, 0, 65],
  [1290, 38, 66], [1390, 50, 65, 'Gallows Hill'], [1450, 140, 64], [1400, 230, 64],
  [1280, 265, 65, 'Long Straight'], [1000, 310, 63], [700, 355, 66], [400, 415, 60], [150, 470, 62],
];

export const BANKED_SECTION = 'Carousel'; // участок с сильным профилем и бетонным покрытием
