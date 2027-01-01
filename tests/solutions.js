/** One known way to finish every level. Order matters: each step waits for the one before it. */
const walking = (d) => d.state === 'walk';
const reaches = (id, x) => (d) => d.id === id && walking(d) && d.x >= x;
const anyReaches = (x, y) => (d) => walking(d) && d.dir > 0 && d.x >= x && Math.abs(d.y - y) < 40;

/** One dodo floats down and builds a landing for the others, who wait behind a blocker. */
const scout = (x = 0, chosen = (d) => d.id === 0) => {
  let hero;
  return [
    { tool: 'float', when: (d) => walking(d) && d.x >= x + 500 && chosen(d) && (hero = d) },
    { tool: 'block', when: (d) => walking(d) && d !== hero && d.dir > 0 && d.x >= x + 560 },
    {
      tool: 'build',
      when: (d) => d === hero && walking(d) && d.dir < 0 && d.y > 500 && d.x < x + 915,
    },
    {
      tool: 'block',
      when: (d) =>
        d.state === 'block' && walking(hero) && hero.dir > 0 && hero.y > 400 && hero.x < x + 1000,
    },
  ];
};
/** One dodo climbs out of the pit, turns at the wall, mines back in, and lets the others bash on. */
const escape = [
  { tool: 'climb', when: reaches(0, 400) },
  { tool: 'mine', when: (d) => walking(d) && d.dir < 0 && d.y < 340 && d.x < 880 },
  { tool: 'bash', when: (d) => anyReaches(1060, 330)(d) },
];

export const SOLUTIONS = [
  [{ tool: 'dig', when: reaches(0, 550) }],
  [{ tool: 'bash', when: reaches(0, 762) }],
  [
    { tool: 'block', when: reaches(0, 1150) },
    { tool: 'build', when: (d) => walking(d) && d.dir < 0 && d.x < 576 },
  ],
  Array.from({ length: 8 }, (_, id) => ({ tool: 'float', when: (d) => d.id === id })),
  [{ place: ['treb', 480, 590, [1400, 420]] }],
  [
    { place: ['port', 540, 550] },
    { place: ['port', 1400, 360] },
    { tool: 'dig', when: anyReaches(1500, 370) },
  ],
  [
    { place: ['tramp', 604, 640] },
    { place: ['treb', 1090, 480, [1850, 360]] },
    { tool: 'bash', when: anyReaches(1972, 360) },
  ],
  [
    { place: ['port', 500, 450] },
    { place: ['port', 1540, 440] },
    { tool: 'dig', when: reaches(0, 330) },
    {
      tool: 'block',
      when: (d, w) => walking(d) && d.x > 1700 && w.dodos.some((o) => o.x > d.x + 40),
    },
    { tool: 'build', when: anyReaches(1888, 450) },
    { tool: 'block', when: (d) => walking(d) && d.dir < 0 && d.x > 1440 && d.x < 1500 },
    {
      tool: 'block',
      when: (d, w) => d.state === 'block' && d.x > 1600 && w.dodos.some((o) => o.x > 2130),
    },
  ],
  [
    { place: ['tramp', 421, 640] },
    { place: ['tramp', 901, 640] },
    { place: ['tramp', 1320, 640] },
    { tool: 'bash', when: anyReaches(1200, 400) },
    { tool: 'dig', when: anyReaches(1700, 500) },
  ],
  [
    { place: ['treb', 1400, 470, [640, 360]] },
    { tool: 'dig', when: reaches(0, 2040) },
    { tool: 'bash', when: (d, w) => walking(d) && d.dir < 0 && d.y > 400 && walking(w.dodos[0]) },
    { tool: 'bash', when: (d) => walking(d) && d.dir < 0 && d.x < 410 },
  ],
  [
    { tool: 'dig', when: reaches(0, 2000) },
    { tool: 'dig', when: (d) => walking(d) && d.dir < 0 && d.y > 370 && d.x < 1580 },
    { tool: 'bash', when: (d) => walking(d) && d.dir < 0 && d.y > 540 && d.x < 1100 },
    { tool: 'build', when: (d) => walking(d) && d.dir < 0 && d.y > 540 && d.x < 776 },
  ],
  [
    { place: ['treb', 400, 250, [1215, 420]] },
    { place: ['treb', 1345, 410, [2200, 300]] },
    { place: ['port', 2380, 290] },
    { place: ['port', 2860, 290] },
    { tool: 'dig', when: anyReaches(2960, 300) },
  ],
  [
    { place: ['tramp', 1367, 630] },
    { tool: 'build', when: reaches(0, 622) },
    { tool: 'bash', when: (d) => walking(d) && d.y < 430 && d.x > 870 },
    { tool: 'build', when: anyReaches(1885, 480) },
  ],
  [
    { place: ['port', 480, 490] },
    { place: ['port', 3840, 490] },
    { place: ['treb', 3230, 490, [2540, 400]] },
    { tool: 'block', when: reaches(0, 1080) },
    { tool: 'bash', when: (d) => walking(d) && d.dir < 0 && d.x > 3000 && d.x < 3530 },
  ],
  [
    { place: ['port', 420, 550] },
    { place: ['port', 1300, 320] },
    { place: ['port', 540, 550] },
    { place: ['port', 1400, 320] },
    { place: ['treb', 1900, 490, [2600, 400]] },
    { tool: 'bash', when: anyReaches(1545, 330) },
    { tool: 'dig', when: anyReaches(2800, 400) },
  ],
  [
    { place: ['tramp', 2701, 550] },
    { place: ['treb', 1440, 550, [700, 420]] },
    { tool: 'build', when: (d) => walking(d) && d.dir < 0 && d.y > 540 && d.x < 2678 },
    { tool: 'bash', when: (d) => walking(d) && d.dir < 0 && d.y < 430 && d.y > 380 && d.x < 2430 },
  ],
  [
    ...scout(),
    { place: ['port', 1340, 520] },
    { place: ['port', 2180, 340] },
    { tool: 'bash', when: anyReaches(1080, 530) },
    { tool: 'bash', when: anyReaches(2400, 350) },
  ],
  [
    ...scout(),
    { place: ['tramp', 2067, 600] },
    { place: ['treb', 2440, 440, [3150, 380]] },
    { place: ['port', 3320, 370] },
    { place: ['port', 3780, 330] },
    { tool: 'bash', when: anyReaches(1080, 530) },
    { tool: 'build', when: anyReaches(1362, 530) },
    { tool: 'bash', when: (d) => walking(d) && d.y < 400 && d.x > 1610 },
    { tool: 'dig', when: anyReaches(3900, 340) },
  ],
  [
    { place: ['port', 1280, 520] },
    { place: ['port', 1980, 310] },
    { place: ['treb', 2600, 520, [3300, 420]] },
    { tool: 'mine', when: reaches(0, 680) },
    { tool: 'mine', when: anyReaches(2040, 320) },
  ],
  [...escape, { place: ['treb', 1380, 320, [2150, 380]] }],
  [
    { place: ['treb', 1600, 320, [2350, 380]] },
    { tool: 'block', when: reaches(0, 684) },
    { tool: 'bomb', when: (d) => d.state === 'block' },
    { tool: 'bomb', when: anyReaches(820, 250) },
    { tool: 'build', when: anyReaches(1200, 430) },
  ],
  [
    { tool: 'climb', when: reaches(0, 300) },
    ...[1, 2, 3, 4].map((id) => ({ tool: 'climb', when: (d) => d.id === id })),
    { tool: 'bomb', when: (d) => d.id === 0 && d.state === 'climb' && d.y < 446 },
    ...[5, 6, 7, 8, 9, 10, 11].map((id) => ({ tool: 'climb', when: (d) => d.id === id })),
    { tool: 'mine', when: (d) => walking(d) && d.dir > 0 && d.y < 380 && d.x > 1000 },
    { tool: 'build', when: anyReaches(1480, 640) },
  ],
  [
    ...escape,
    { place: ['treb', 2110, 400, [2860, 440]] },
    { tool: 'bomb', when: anyReaches(1280, 330) },
    { tool: 'build', when: anyReaches(1700, 510) },
  ],
  [
    ...escape,
    { place: ['treb', 1440, 320, [2150, 220]] },
    ...scout(2000, () => true),
    { place: ['port', 3340, 520] },
    { place: ['port', 4200, 340] },
    { tool: 'bash', when: anyReaches(3080, 530) },
    { tool: 'dig', when: anyReaches(4300, 350) },
    { tool: 'bomb', when: anyReaches(4660, 530) },
  ],
];
