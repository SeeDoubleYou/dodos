/**
 * Levels, in the order of their names in lang/. Ground is a list of polygons, `steel` a list of [x, y, w, h] boxes nobody can dig.
 * `code` lets players start there on another device, so never change one that is live.
 * `mud` are [x0, x1, y] stretches of the surface where a teleporter sinks. Unlisted tools are unavailable.
 */
const box = (x0, y0, x1, y1) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
/** A floating island with a ragged underside. */
const island = (x0, x1, y, depth = 90) => {
  const w = x1 - x0;
  return [
    [x0, y],
    [x1, y],
    [x1 - 14, y + depth * 0.5],
    [x1 - w * 0.2, y + depth * 0.85],
    [x0 + w * 0.55, y + depth * 0.75],
    [x0 + w * 0.3, y + depth],
    [x0 + 16, y + depth * 0.5],
  ];
};
/** A wall at the left end, for levels where nobody should wander off there. */
const wall = (y, height = 150) => box(-60, y - height, 48, y + 10);
/** Ground that continues into the sea. */
const coast = (x0, x1, y) => [
  [x0, y],
  [x1, y],
  [x1 - 16, y + 70],
  [x1 + 8, 900],
  [x0 - 8, 900],
  [x0 + 16, y + 70],
];

export const LEVELS = [
  {
    w: 1700,
    start: [200, 330],
    home: [1420, 510],
    // Closed on all sides, and a single dig: whatever the player does, everybody gets home
    ground: [
      box(-60, 330, 900, 412),
      box(820, 190, 900, 340),
      coast(-60, 1760, 510),
      box(-60, 170, 48, 520),
      box(1590, 350, 1760, 520),
    ],
    tools: { dig: 1 },
    count: 10,
    need: 8,
    time: 150,
  },
  {
    code: 'WADDLE',
    w: 1900,
    start: [430, 540],
    home: [1640, 540],
    ground: [
      wall(540),
      coast(-60, 1840, 540),
      [
        [800, 560],
        [815, 300],
        [900, 240],
        [1060, 215],
        [1190, 260],
        [1270, 310],
        [1290, 560],
      ],
    ],
    tools: { bash: 2 },
    count: 14,
    need: 10,
    time: 180,
  },
  {
    code: 'BONKERS',
    w: 1500,
    start: [760, 500],
    home: [150, 400],
    // Nothing but sea to the right, so somebody has to turn them around
    ground: [coast(-60, 380, 400), coast(560, 1300, 500)],
    tools: { build: 2, block: 1 },
    count: 16,
    need: 11,
    time: 160,
  },
  {
    code: 'WOBBLE',
    w: 1700,
    start: [200, 200],
    home: [1420, 560],
    ground: [island(44, 720, 200, 110), coast(560, 1760, 560)],
    tools: { float: 8 },
    count: 8,
    need: 5,
    time: 120,
  },
  {
    code: 'FLAPJACK',
    w: 1900,
    start: [180, 600],
    home: [1700, 420],
    ground: [coast(44, 640, 600), island(860, 1040, 610, 90), coast(1290, 1960, 420)],
    tools: { treb: 1, block: 1 },
    count: 18,
    need: 14,
    time: 160,
  },
  {
    code: 'SKRAAWK',
    w: 2200,
    start: [260, 560],
    home: [1980, 560],
    ground: [
      wall(560),
      coast(-60, 2260, 560),
      box(760, 180, 900, 580),
      island(1240, 1700, 370, 84),
      box(1240, 240, 1300, 380),
      box(1640, 240, 1700, 380),
      island(985, 1135, 190, 60), // dry, but a deadly drop
    ],
    steel: [[760, 180, 140, 400]],
    mud: [
      [610, 760, 560],
      [900, 2070, 560],
    ],
    portUses: 18,
    tools: { port: 1, dig: 2, bash: 1 },
    count: 18,
    need: 14,
    time: 200,
  },
  {
    code: 'PUDDING',
    w: 2500,
    start: [180, 260],
    home: [2360, 360],
    ground: [
      island(44, 600, 260, 120),
      coast(480, 740, 650),
      coast(780, 1270, 490),
      coast(1700, 2560, 360),
      box(2010, 130, 2130, 380),
    ],
    tools: { tramp: 1, treb: 1, bash: 1, block: 1 },
    count: 20,
    need: 14,
    time: 200,
  },
  {
    code: 'FEATHERS',
    w: 2800,
    start: [200, 280],
    home: [2620, 340],
    ground: [
      box(-60, 130, 48, 470),
      box(-60, 280, 960, 360),
      coast(-60, 960, 460),
      box(900, 140, 960, 480),
      coast(1440, 1900, 450),
      coast(2110, 2860, 340),
      island(2260, 2420, 130, 60), // dry, but a deadly drop
    ],
    steel: [[900, 140, 60, 340]],
    mud: [
      [48, 900, 280],
      [48, 330, 460],
      [620, 900, 460],
      [1660, 1780, 450],
      [2110, 2860, 340],
    ],
    portUses: 24,
    tools: { dig: 2, bash: 1, build: 3, block: 2, float: 2, port: 1 },
    count: 24,
    need: 18,
    time: 260,
  },
  {
    code: 'PANCAKE',
    w: 1800,
    start: [200, 240],
    home: [1560, 480],
    ground: [island(44, 700, 240, 120), coast(560, 840, 640), coast(870, 1860, 480)],
    tools: { tramp: 1, block: 1, float: 1 },
    count: 16,
    need: 12,
    time: 160,
  },
  {
    // Home is the other way: dig a pit, and bash out of it once somebody faces left
    code: 'WHOOPS',
    w: 1500,
    start: [620, 240],
    home: [120, 480],
    ground: [coast(-60, 420, 480), coast(360, 1080, 240)],
    steel: [
      [360, 240, 110, 100],
      [470, 424, 610, 60],
    ],
    tools: { dig: 1, bash: 2 },
    count: 18,
    need: 15,
    time: 160,
  },
  {
    code: 'KERPLUNK',
    w: 2000,
    start: [180, 200],
    home: [1760, 500],
    ground: [
      island(44, 420, 200, 100),
      coast(300, 1460, 650),
      island(560, 900, 490, 70),
      island(1010, 1300, 400, 80),
      coast(1440, 2060, 500),
    ],
    tools: { tramp: 3, block: 1 },
    count: 16,
    need: 13,
    time: 180,
  },
  {
    // The second hole has to be left of the first, or they come out walking into the sea
    code: 'SHOVEL',
    w: 1700,
    start: [180, 200],
    home: [220, 560],
    ground: [
      box(-60, 40, 48, 430),
      box(1600, 40, 1760, 430),
      box(-60, 200, 1760, 250),
      box(700, 240, 760, 430),
      box(700, 380, 1760, 430),
      coast(-60, 980, 560),
    ],
    steel: [[420, 200, 460, 50]],
    tools: { dig: 3 },
    count: 16,
    need: 13,
    time: 200,
  },
  {
    code: 'MAYDAY',
    w: 2900,
    start: [180, 260],
    home: [2640, 300],
    ground: [
      coast(-60, 540, 260),
      coast(860, 1080, 620), // tempting, but a deadly drop
      island(1180, 1420, 420, 100),
      coast(1760, 1940, 650),
      coast(2140, 2960, 300),
    ],
    tools: { treb: 2, block: 1 },
    count: 18,
    need: 15,
    time: 200,
  },
  {
    // Steel at the foot of the mountain, so the tunnel has to start from the top of the stairs
    code: 'NOGGIN',
    w: 2200,
    start: [240, 560],
    home: [1900, 560],
    ground: [
      wall(560),
      coast(-60, 2260, 560),
      [
        [900, 580],
        [900, 250],
        [980, 190],
        [1120, 150],
        [1250, 200],
        [1320, 270],
        [1320, 580],
      ],
    ],
    steel: [[900, 450, 420, 130]],
    tools: { build: 2, bash: 1, block: 1 },
    count: 18,
    need: 15,
    time: 220,
  },
  {
    // Whoever walks into a teleporter to the right comes out walking to the right
    code: 'GLUGGLUG',
    w: 2500,
    start: [680, 500],
    home: [1760, 500],
    ground: [wall(500), coast(-60, 1180, 500), coast(1500, 2300, 500)],
    mud: [
      [48, 400, 500],
      [560, 1180, 500],
      [1500, 1960, 500],
    ],
    portUses: 20,
    tools: { port: 1, block: 1 },
    count: 20,
    need: 17,
    time: 200,
  },
  {
    // One scout floats down, turns at the wall and builds the others a landing
    code: 'GERONIMO',
    w: 1900,
    start: [200, 220],
    home: [1640, 530],
    ground: [
      box(-60, 60, 48, 230),
      coast(-60, 640, 220),
      coast(560, 1960, 530),
      box(1120, 300, 1200, 550),
    ],
    tools: { float: 1, block: 1, build: 1, bash: 1 },
    count: 16,
    need: 14,
    time: 220,
  },
  {
    // A single pair is worn out halfway
    code: 'BAMBOOZLE',
    w: 3000,
    start: [240, 560],
    home: [2760, 400],
    ground: [
      wall(560),
      coast(-60, 960, 560),
      box(860, 180, 960, 580),
      island(1180, 1640, 330, 90),
      box(1180, 200, 1240, 340),
      box(1580, 200, 1640, 340),
      coast(1560, 2040, 500),
      coast(2500, 3060, 400),
    ],
    steel: [[860, 180, 100, 400]],
    mud: [
      [600, 860, 560],
      [1460, 1580, 330],
      [1560, 2040, 500],
      [2500, 3060, 400],
    ],
    portUses: 10,
    tools: { port: 2, bash: 1, treb: 1, block: 1 },
    count: 20,
    need: 17,
    time: 260,
  },
  {
    code: 'DODOCALYPSE',
    w: 3700,
    start: [200, 220],
    home: [3460, 380],
    ground: [
      box(-60, 60, 48, 230),
      coast(-60, 640, 220),
      coast(560, 2420, 530),
      box(1120, 300, 1200, 550),
      [
        [1640, 550],
        [1640, 230],
        [1720, 170],
        [1860, 130],
        [1960, 180],
        [2020, 240],
        [2020, 550],
      ],
      coast(3000, 3760, 380),
    ],
    steel: [[1640, 420, 380, 130]],
    tools: { float: 1, block: 1, build: 2, bash: 2, treb: 1 },
    count: 24,
    need: 20,
    time: 300,
  },
];
export const LEVEL_HEIGHT = 800;
export const SEA = 735;

/** Index of the level that belongs to a typed code, or -1. */
export function levelByCode(text) {
  const code = text.toUpperCase().replace(/[^A-Z]/g, '');
  return code ? LEVELS.findIndex((l) => l.code === code) : -1;
}
