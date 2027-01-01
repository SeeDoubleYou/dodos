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
      coast(130, 1840, 540),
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
    tools: { bash: 2, block: 1 },
    count: 14,
    need: 10,
    time: 180,
  },
  {
    code: 'BONKERS',
    w: 2100,
    start: [230, 590],
    home: [1900, 370],
    ground: [wall(590), coast(-60, 800, 590), coast(1010, 1300, 480), coast(1510, 2160, 370)],
    tools: { build: 3, block: 1 },
    count: 16,
    need: 13,
    time: 200,
  },
  {
    code: 'WOBBLE',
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
];
export const LEVEL_HEIGHT = 800;
export const SEA = 735;

/** Index of the level that belongs to a typed code, or -1. */
export function levelByCode(text) {
  const code = text.toUpperCase().replace(/[^A-Z]/g, '');
  return code ? LEVELS.findIndex((l) => l.code === code) : -1;
}
