/** One known way to finish every level. Order matters: each step waits for the one before it. */
const walking = (d) => d.state === 'walk';
const reaches = (id, x) => (d) => d.id === id && walking(d) && d.x >= x;
const anyReaches = (x, y) => (d) => walking(d) && d.dir > 0 && d.x >= x && Math.abs(d.y - y) < 40;

export const SOLUTIONS = [
  [{ tool: 'dig', when: reaches(0, 550) }],
  [
    { tool: 'bash', when: reaches(0, 762) },
    { tool: 'block', when: (d) => walking(d) && d.dir < 0 && d.x < 330 },
  ],
  [
    { tool: 'block', when: reaches(1, 480) },
    { tool: 'build', when: reaches(0, 788) },
    { tool: 'build', when: reaches(0, 1288) },
    { tool: 'block', when: (d, w) => d.state === 'block' && w.dodos[0].x > 1530 },
  ],
  [{ place: ['tramp', 702, 630] }],
  [{ place: ['treb', 480, 590, [1400, 420]] }],
  [
    { place: ['port', 600, 550] },
    { place: ['port', 1400, 360] },
    { tool: 'dig', when: anyReaches(1500, 370) },
  ],
  [
    { place: ['tramp', 604, 640] },
    { place: ['treb', 1090, 480, [1850, 360]] },
    { tool: 'bash', when: anyReaches(1972, 360) },
  ],
  [
    { place: ['port', 750, 450] },
    { place: ['port', 1540, 440] },
    { tool: 'dig', when: reaches(0, 500) },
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
];
