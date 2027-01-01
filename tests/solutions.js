/** One known way to finish every level. Order matters: each step waits for the one before it. */
const walking = (d) => d.state === 'walk';
const reaches = (id, x) => (d) => d.id === id && walking(d) && d.x >= x;
const anyReaches = (x, y) => (d) => walking(d) && d.dir > 0 && d.x >= x && Math.abs(d.y - y) < 40;

/** One dodo floats down and builds a landing for the others, who wait behind a blocker. */
const scout = [
  { tool: 'float', when: reaches(0, 500) },
  { tool: 'block', when: reaches(1, 560) },
  { tool: 'build', when: (d) => d.id === 0 && walking(d) && d.dir < 0 && d.y > 500 && d.x < 915 },
  {
    tool: 'block',
    when: (d, w) =>
      d.state === 'block' &&
      walking(w.dodos[0]) &&
      w.dodos[0].dir > 0 &&
      w.dodos[0].y > 400 &&
      w.dodos[0].x < 1000,
  },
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
  [{ place: ['tramp', 702, 630] }],
  [
    { tool: 'dig', when: reaches(0, 760) },
    { tool: 'bash', when: (d, w) => walking(d) && d.dir < 0 && d.y > 400 && walking(w.dodos[0]) },
  ],
  [{ place: ['tramp', 421, 640] }, { place: ['tramp', 901, 640] }, { place: ['tramp', 1301, 640] }],
  [
    { tool: 'dig', when: reaches(0, 1300) },
    { tool: 'dig', when: (d) => walking(d) && d.dir < 0 && d.y > 370 && d.x < 880 },
  ],
  [{ place: ['treb', 400, 250, [1215, 420]] }, { place: ['treb', 1345, 410, [2200, 300]] }],
  [
    { tool: 'build', when: reaches(0, 622) },
    { tool: 'bash', when: (d) => walking(d) && d.y < 430 && d.x > 870 },
  ],
  [
    { place: ['port', 480, 490] },
    { place: ['port', 2140, 490] },
    { tool: 'block', when: reaches(0, 1080) },
  ],
  [...scout, { tool: 'bash', when: (d) => walking(d) && d.dir > 0 && d.x > 1080 }],
  [
    { place: ['port', 420, 550] },
    { place: ['port', 1300, 320] },
    { place: ['port', 540, 550] },
    { place: ['port', 1400, 320] },
    { place: ['treb', 1900, 490, [2600, 400]] },
    { tool: 'bash', when: (d) => walking(d) && d.dir > 0 && d.y < 350 && d.x > 1545 },
  ],
  [
    ...scout,
    { place: ['treb', 2300, 520, [3100, 380]] },
    { tool: 'bash', when: (d) => walking(d) && d.dir > 0 && d.x > 1080 },
    { tool: 'build', when: (d) => walking(d) && d.dir > 0 && d.x > 1362 },
    { tool: 'bash', when: (d) => walking(d) && d.y < 400 && d.x > 1610 },
  ],
];
