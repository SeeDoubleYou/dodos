import * as THREE from 'three';
import { BREEDS, breedOf } from '../breeds.js';
import { PORTAL_TIME, TREBUCHET } from '../config.js';
import { clamp } from '../utils.js';
import { COLORS as C, FLOCK } from './palette.js';
import { Cutout, S, paper, sx, sy } from './paper.js';

/** Dodos are paper puppets: a few cut-out parts on pivots. Units are pixels, feet at 0, 0. */
const SCALE = 0.82;
const LANE = 0.12; // where in the depth of the ground they walk
const BASKET = -0.1; // and where they sit in a trebuchet, half hidden by the basket

const TONGUE = '#ef7f93';

/** Feathers, or what is left of them, on top of a head. `x, y` is the crown. */
function drawCrest(c, kind, p, x, y) {
  const at = (pts) => pts.map(([dx, dy]) => [x + dx, y + dy]);
  const feather = (dx, dy, color, z) =>
    c
      .strip(
        at([
          [0, 2],
          [dx * 0.6, dy * 0.7],
          [dx, dy],
        ]),
        3.5,
        p.tuft,
        z,
      )
      .oval(x + dx, y + dy, 5.5, 5.5, color, z + 2);
  const kinds = {
    sprigs: () =>
      [
        [-7, 0, -10, -12, -20, -12, p.tuft, 6],
        [-2, -2, -1, -16, -10, -22, p.tail[0], 9],
        [3, -2, 8, -14, 3, -22, p.wing, 5],
      ].forEach(([x1, y1, x2, y2, x3, y3, color, z]) =>
        c.strip(
          at([
            [x1, y1],
            [x2, y2],
            [x3, y3],
          ]),
          4.5,
          color,
          z,
        ),
      ),
    spring: () =>
      c
        .strip(
          at([
            [0, 2],
            [7, -5],
            [-6, -10],
            [7, -16],
            [-6, -21],
            [5, -27],
          ]),
          3.6,
          p.tuft,
          7,
        )
        .oval(x + 4, y - 32, 7, 7, p.tail[0], 9),
    mop: () =>
      [
        [-20, 13, 9],
        [-15, 3, 11],
        [-5, -5, 12],
        [7, -4, 11],
        [16, 3, 9],
        [2, 5, 9],
      ].forEach(([dx, dy, r], i) =>
        c.oval(x + dx, y + dy, r, r, i % 2 ? p.tuft : p.tail[0], 23 + i * 1.5),
      ),
    mohawk: () =>
      c.poly(
        at([
          [-21, 14],
          [-32, 2],
          [-19, 1],
          [-23, -14],
          [-9, -6],
          [-6, -25],
          [2, -8],
          [13, -23],
          [11, -4],
          [19, -7],
          [13, 6],
        ]),
        p.tuft,
        7,
      ),
    hair: () =>
      c.strip(
        at([
          [-2, 2],
          [-3, -14],
          [-10, -24],
          [-20, -25],
          [-25, -18],
        ]),
        2.6,
        C.dark,
        8,
      ),
    sprout: () =>
      c
        .strip(
          at([
            [0, 2],
            [1, -14],
          ]),
          3.4,
          p.tuft,
          6,
        )
        .path(`M${x + 1} ${y - 12}c-4 -14 -18 -14 -22 -8c4 8 14 12 22 8Z`, p.tuft, 8)
        .path(`M${x + 1} ${y - 12}c2 -14 16 -18 22 -12c-2 8 -12 14 -22 12Z`, p.tail[0], 7),
    fan: () =>
      [
        [-22, -10],
        [-13, -20],
        [0, -25],
        [13, -20],
      ].forEach(([dx, dy], i) => feather(dx, dy, i % 2 ? p.tail[0] : p.wing, 5 + i)),
  };
  kinds[kind]();
}

function drawTail(c, kind, p) {
  const kinds = {
    pom: () =>
      c
        .oval(-39, -60, 12, 11, p.tail[0], -7)
        .oval(-49, -48, 11, 10, p.tail[1], -4)
        .oval(-37, -43, 10, 10, p.tail[2], -1),
    button: () => c.oval(-39, -50, 9, 9, p.tail[1], -5),
    plume: () =>
      c
        .strip(
          [
            [-28, -44],
            [-46, -54],
            [-58, -74],
            [-50, -90],
            [-38, -84],
          ],
          8,
          p.tail[0],
          -7,
        )
        .strip(
          [
            [-28, -40],
            [-48, -44],
            [-62, -56],
            [-60, -68],
          ],
          7,
          p.tail[1],
          -3,
        ),
    fan: () =>
      [
        [-42, -80],
        [-56, -68],
        [-61, -51],
        [-55, -35],
      ].forEach(([x, y], i) =>
        c
          .strip(
            [
              [-28, -48],
              [x, y],
            ],
            8,
            p.tail[i % 3],
            -8 + i * 1.5,
          )
          .oval(x, y, 7, 7, p.tail[(i + 1) % 3], -6 + i * 1.5),
      ),
  };
  kinds[kind]();
}

/** Upper half, darker tip, length of the lower half. */
const BEAKS = {
  hook: [
    'M27 -106C46 -118 70 -108 70 -86C70 -77 62 -74 58 -78C59 -87 48 -90 30 -87Z',
    'M59 -106C67 -102 70 -94 70 -86C70 -77 62 -74 58 -78C61 -87 60 -97 53 -108Z',
    27,
  ],
  stub: [
    'M26 -109C42 -120 62 -109 61 -95C60 -83 44 -84 28 -87Z',
    'M50 -112C58 -109 62 -101 61 -95C60 -89 55 -87 49 -86C53 -94 53 -103 46 -112Z',
    20,
  ],
  droop: [
    'M27 -107C48 -116 74 -104 80 -72C81 -62 72 -60 69 -68C62 -84 48 -89 29 -87Z',
    'M72 -90C77 -84 79 -78 80 -72C81 -62 72 -60 69 -68C68 -72 66 -76 63 -79Z',
    18,
  ],
  spoon: [
    'M27 -107C42 -107 52 -97 64 -103C76 -111 90 -106 89 -96C87 -85 68 -85 56 -87C46 -88 38 -87 28 -86Z',
    'M72 -107C81 -109 90 -105 89 -96C88 -88 78 -86 68 -86C76 -92 78 -100 72 -107Z',
    44,
  ],
  huge: [
    'M25 -113C50 -132 94 -118 96 -84C96 -74 86 -72 82 -79C74 -90 52 -88 28 -84Z',
    'M80 -111C90 -105 96 -96 96 -84C96 -74 86 -72 82 -79C82 -92 80 -102 73 -114Z',
    44,
  ],
};
const lowBeak = (l) =>
  `M26 -92C${26 + l * 0.4} -93 ${26 + l * 0.8} -92 ${26 + l} -87C${26 + l * 0.8} -76 ${26 + l * 0.3} -75 25 -82Z`;
const ring = (x, y, r) =>
  [...Array(21)].map((_, i) => {
    const a = (i / 20) * Math.PI * 1.98;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });

function buildParts(p, breed) {
  const parts = {};
  // Feet stay on the ground while the body stretches from the hips up
  const { wide, tall, neck, legs } = breed,
    hips = 26,
    lift = (y) => -(legs + (-y - hips) * tall);
  const part = (name, px, py, draw, torso = false) => {
    const c = new Cutout(3);
    draw(c);
    const geometry = c.geometry();
    geometry.translate(-px, py, 0);
    if (torso) geometry.scale(wide, tall, 1);
    parts[name] = torso ? { geometry, px: px * wide, py: lift(py) } : { geometry, px, py };
  };
  const leg = (c, z, sock) => {
    c.strip(
      [
        [0, -legs],
        [0, -4],
      ],
      6,
      p.leg,
      z,
    ).path('M-7 0L0 -9L18 -4L12 -1L17 2L2 3Z', p.leg, z + 3);
    if (sock)
      c.rect(-6, -26, 12, 18, p.tail[2], z + 1, 4)
        .rect(-6, -23, 12, 4, p.wing, z + 2, 4)
        .rect(-6, -15, 12, 4, p.wing, z + 2, 4);
  };
  part('tail', -28, -48, (c) => drawTail(c, breed.tail, p), true);
  part('legBack', 0, -legs, (c) => leg(c, -10));
  part('legFront', 0, -legs, (c) => leg(c, 1, breed.sock));
  part(
    'body',
    0,
    -hips,
    (c) => {
      c.path(
        `M-36 -44C-36 -68 -12 -66 -1 -72C6 -78 4 ${-90 - neck} 8 ${-98 - neck}L32 ${-92 - neck}C30 ${-76 - neck / 2} 33 -66 33 -48C33 -10 -36 -6 -36 -44Z`,
        p.body,
        5,
      );
      c.path('M31 -54C33 -20 4 -10 -14 -19C4 -26 14 -40 16 -60Z', p.belly, 8);
      if (p.mark === 'spots')
        [
          [-24, -52, 4],
          [-15, -60, 3],
          [-27, -40, 3],
          [10, -78, 3],
          [18, -70, 3.5],
        ].forEach(([x, y, r]) => c.oval(x, y, r, r, p.mark2, 8, 1.5));
      else
        [
          'M-34 -52L-22 -66L-16 -66L-33 -44Z',
          'M-34 -36L-30 -30L-14 -64L-20 -64Z',
          'M4 -84L30 -80L31 -74L4 -78Z',
        ].forEach((d) => c.path(d, p.mark2, 8, 1.5));
      if (breed.bow)
        c.path('M26 -76L10 -86L10 -66Z', p.wing, 13)
          .path('M24 -76L40 -87L41 -66Z', p.wing, 12)
          .oval(25, -76, 4.5, 4.5, p.tail[0], 16);
    },
    true,
  );
  part(
    'wing',
    -4,
    -54,
    (c) =>
      c
        .path(
          'M-10 -58C4 -66 16 -58 15 -46C6 -30 -14 -26 -28 -30C-23 -35 -28 -37 -24 -40C-28 -44 -22 -47 -20 -52Z',
          p.wing,
          14,
        )
        .path(
          'M-8 -50C0 -56 8 -52 8 -46C2 -38 -8 -36 -16 -37Z',
          p.tuft === p.wing ? p.mark2 : p.tuft,
          17,
          1.5,
        ),
    true,
  );
  const [near, far] = breed.eyes,
    [beak, tip, low] = BEAKS[breed.beak];
  part('head', 18, -90, (c) => {
    drawCrest(c, breed.crest, p, 17, -114);
    c.oval(19, -98, 20, 19, p.body, 12).oval(25, -93, 13, 13, p.face, 15);
    if (breed.brow)
      c.strip(
        [
          [6, -113 - near],
          [17, -118 - near],
          [28, -118 - near],
        ],
        4.5,
        p.wing,
        14,
      );
  });
  part('beakLow', 28, -88, (c) => {
    c.path(lowBeak(low), p.beak2, 13);
    if (breed.tongue)
      c.path(
        `M30 -91C42 -93 ${22 + low} -92 ${26 + low} -80C${29 + low} -64 ${15 + low} -62 ${13 + low} -72C${10 + low} -80 40 -82 30 -84Z`,
        TONGUE,
        16,
      );
    else c.path('M28 -92C38 -92 42 -90 45 -87C40 -84 34 -84 28 -86Z', C.red, 16, 1);
  });
  part('beakTop', 28, -96, (c) => {
    c.path(beak, p.beak, 17).path(tip, p.beak2, 18.5, 2.2).oval(44, -102, 2.4, 2, p.beak2, 20, 1);
    if (breed.teeth) c.rect(41, -91, 8, 12, C.white, 16, 3).rect(50, -91, 7, 11, C.cream, 16, 3);
  });
  part('eyeFar', 33, -112, (c) => {
    c.oval(33, -112, far, far, C.white, 7);
    if (breed.glasses) c.strip(ring(33, -112, far + 2), 3.4, C.dark, 9);
  });
  part('pupilFar', 33, -112, (c) =>
    c.oval(33, -112, breed.pupils[1], breed.pupils[1], C.dark, 10, 1),
  );
  part('eye', 18, -106, (c) => {
    c.oval(18, -106, near, near, C.white, 18);
    if (breed.glasses) c.strip(ring(18, -106, near + 2), 4, C.dark, 23);
  });
  part('pupil', 18, -106, (c) =>
    c.oval(18, -106, breed.pupils[0], breed.pupils[0], C.dark, 21.5, 1),
  );
  part('blink', 18, -106, (c) => c.oval(18, -106, near + 0.6, near + 0.6, p.mark2, 22.6, 1));
  // A sleepy lid hangs toward the back. Hanging toward the beak would make it a frown.
  part('lid', 18, -106, (c) =>
    c.poly(
      [...Array(13)].map((_, i) => {
        const a = Math.PI + (i / 12) * Math.PI - 0.32;
        return [18 + Math.cos(a) * (near + 0.8), -106 + Math.sin(a) * (near + 0.8)];
      }),
      p.mark2,
      22.6,
      1.5,
    ),
  );
  // Props
  part('helmet', 18, -106, (c) =>
    c
      .path('M-4 -112C-3 -136 38 -138 41 -112L48 -109L-8 -109Z', C.gold, 16, 9)
      .oval(26, -122, 5.5, 5.5, C.cream, 25),
  );
  part('shovel', 8, -56, (c) =>
    c
      .strip(
        [
          [2, -74],
          [40, -20],
        ],
        6,
        C.wood,
        20,
      )
      .path('M32 -26L47 -35L60 -8C53 1 44 0 39 -8Z', C.metal, 21),
  );
  part('plank', 0, -58, (c) => c.rect(-24, -66, 78, 13, C.wood, 19, 9));
  part('umbrella', 0, -60, (c) => {
    c.strip(
      [
        [4, -56],
        [4, -166],
      ],
      5,
      C.wood2,
      1,
    ).path(
      'M-56 -150C-50 -206 58 -206 64 -150C50 -160 36 -160 24 -150C12 -160 -4 -160 -16 -150C-28 -160 -44 -160 -56 -150Z',
      p.wing,
      5,
    );
    c.path(
      'M-16 -150C-12 -180 0 -194 4 -194C10 -192 22 -176 24 -150C12 -160 -4 -160 -16 -150Z',
      p.belly,
      9,
    );
  });
  // The blocker looks straight at you, as far as it can
  part('frontLegs', 0, 0, (c) => {
    for (const s of [-1, 1])
      c.strip(
        [
          [13 * s, -legs - 2],
          [15 * s, -4],
        ],
        6,
        p.leg,
        -4,
      ).poly(
        [
          [8, 0],
          [15, -9],
          [30, -2],
          [24, 0],
          [27, 4],
          [12, 4],
        ].map(([x, y]) => [x * s, y]),
        p.leg,
        -1,
      );
  });
  part(
    'front',
    0,
    -hips,
    (c) => {
      c.path(
        `M-33 -38C-35 -68 -16 -72 -14 ${-90 - neck}L14 ${-90 - neck}C16 -72 35 -68 33 -38C31 -6 -31 -6 -33 -38Z`,
        p.body,
        5,
      ).oval(0, -36, 20, 19, p.belly, 8);
      [
        [-24, -48],
        [25, -46],
        [-22, -60],
        [21, -61],
      ].forEach(([x, y]) => c.oval(x, y, 3.5, 3.5, p.mark2, 8, 1.5));
      if (breed.bow)
        c.path('M0 -70L-17 -80L-17 -60Z', p.wing, 11)
          .path('M0 -70L17 -80L17 -60Z', p.wing, 11)
          .oval(0, -70, 4.5, 4.5, p.tail[0], 14);
    },
    true,
  );
  part('frontHead', 0, -88, (c) => {
    drawCrest(c, breed.crest, p, 0, -112);
    c.oval(0, -95, 24, 21, p.body, 12).oval(0, -88, 17, 13, p.face, 15);
    if (breed.tongue) c.path('M-6 -72C-7 -56 -4 -46 2 -46C8 -46 8 -58 6 -72Z', TONGUE, 17);
    if (breed.teeth) c.rect(-8, -68, 7, 10, C.white, 17, 2).rect(1, -68, 7, 9, C.cream, 17, 2);
    c.path(
      'M-12 -92C-9 -101 9 -101 12 -92C15 -78 8 -66 0 -63C-8 -66 -15 -78 -12 -92Z',
      p.beak,
      20,
    ).path('M-6 -72C-3 -68 3 -68 6 -72C4 -66 2 -64 0 -63C-2 -64 -4 -66 -6 -72Z', p.beak2, 23.5, 1);
    [
      [-1, near, breed.pupils[0], breed.gaze[0]],
      [1, far, breed.pupils[1], breed.gaze[1]],
    ].forEach(([s, r, pupil, [gx, gy]], i) => {
      const x = 13 * s,
        z = 18 + i;
      c.oval(x, -106, r, r, C.white, z).oval(x + gx, -106 - gy, pupil, pupil, C.dark, z + 3.5, 1);
      if (breed.glasses) c.strip(ring(x, -106, r + 2), 4, C.dark, z + 4);
    });
  });
  for (const [name, s] of [
    ['frontWingL', -1],
    ['frontWingR', 1],
  ])
    part(
      name,
      22 * s,
      -54,
      (c) =>
        c.poly(
          [
            [20, -50],
            [38, -66],
            [60, -70],
            [76, -64],
            [68, -60],
            [74, -54],
            [64, -52],
            [66, -45],
            [54, -44],
            [38, -38],
            [22, -40],
          ].map(([x, y]) => [x * s, y]),
          p.wing,
          3,
        ),
      true,
    );
  return parts;
}
const cache = new Map();
/** Parts are shared between dodos of the same breed and plumage. */
function partsFor(id) {
  const plumage = FLOCK[id % FLOCK.length],
    breed = breedOf(id),
    key = `${id % FLOCK.length}|${id % BREEDS.length}`;
  if (!cache.has(key)) cache.set(key, buildParts(plumage, breed));
  return cache.get(key);
}

const SIDE = ['tail', 'legBack', 'legFront', 'body', 'wing'],
  HEAD = [
    'head',
    'beakLow',
    'beakTop',
    'eyeFar',
    'pupilFar',
    'eye',
    'pupil',
    'blink',
    'lid',
    'helmet',
  ],
  HELD = ['shovel', 'plank', 'umbrella'],
  FRONT = ['frontLegs', 'front', 'frontWingL', 'frontWingR', 'frontHead'];

export class DodoView {
  constructor(id) {
    const parts = partsFor(id),
      breed = (this.breed = breedOf(id));
    this.root = new THREE.Group();
    this.turn = new THREE.Group();
    this.root.add(this.turn);
    this.p = {};
    const add = (parent, name, ox = 0, oy = 0) => {
      const { geometry, px, py } = parts[name],
        m = new THREE.Mesh(geometry, paper);
      m.position.set(px - ox, -py - oy, 0);
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
      this.p[name] = m;
      return m;
    };
    // Where the head sits on this body
    this.hx = 18 * breed.wide;
    this.hy = breed.legs + (62 + breed.neck) * breed.tall;
    this.scale = SCALE * breed.size;
    this.height = (this.hy + 40 * breed.head) * this.scale; // in level pixels
    this.side = new THREE.Group();
    this.front = new THREE.Group();
    this.headPivot = new THREE.Group();
    this.headPivot.scale.set(breed.head, breed.head, 1);
    SIDE.forEach((n) => add(this.side, n));
    HEAD.forEach((n) => add(this.headPivot, n, 18, 88));
    this.side.add(this.headPivot);
    FRONT.forEach((n) => add(this.front, n));
    this.p.frontHead.position.y = this.hy;
    this.p.frontHead.scale.set(breed.head, breed.head, 1);
    HELD.forEach((n) => add(this.turn, n));
    this.turn.add(this.side, this.front);
    this.p.legBack.position.x = -10 * breed.wide;
    this.p.legFront.position.x = 9 * breed.wide;
    this.p.umbrella.position.y += this.hy - 88;
    this.p.lid.visible = !!breed.lid;
    this.flip = 1;
    this.phase = id * 1.7;
  }

  /** Point the pupils, in pixels from where this dodo usually stares. */
  gaze(nearX, nearY, farX, farY) {
    const { p, breed } = this,
      [[x, y], [fx, fy]] = breed.gaze;
    p.pupil.position.x = p.eye.position.x + x + nearX;
    p.pupil.position.y = p.eye.position.y + y + nearY;
    p.pupilFar.position.x = p.eyeFar.position.x + fx + farX;
    p.pupilFar.position.y = p.eyeFar.position.y + fy + farY;
  }

  /** Pose the puppet for its state. `t` is animation time, `dt` the time since the last frame. */
  pose(d, t, dt) {
    const fused = d.fuse !== undefined; // the nuke is ticking
    const { p, root, breed, hx, hy } = this,
      a = t + this.phase,
      air = d.state === 'air',
      panic =
        air ||
        (d.state === 'load' && d.tilt !== 0) ||
        d.state === 'drown' ||
        d.state === 'port' ||
        d.state === 'arrive' ||
        fused,
      job = d.state;
    root.visible =
      d.state !== 'pop' &&
      !(d.state === 'home' && d.timer > 0.5) &&
      !(d.state === 'splat' && d.timer > 1.6) &&
      !(d.state === 'drown' && d.timer > 1.2);
    root.position.set(sx(d.x), sy(d.y), LANE + (d.id % 5) * 0.035);
    root.rotation.set(0, 0, fused ? Math.sin(t * 60) * 0.09 : 0);
    root.scale.setScalar(S * this.scale);
    // Turning around flips the card over
    this.flip += (d.dir - this.flip) * Math.min(1, dt * 14);
    this.turn.scale.x = Math.abs(this.flip) < 0.08 ? 0.08 : this.flip;
    this.front.visible = job === 'block';
    this.side.visible = job !== 'block';
    p.helmet.visible = !!d.climber || ['dig', 'bash', 'mine'].includes(job);
    p.shovel.visible = job === 'dig' || job === 'mine';
    p.shovel.rotation.z = 0;
    p.plank.visible = job === 'build';
    p.umbrella.visible =
      !!d.umbrella &&
      (d.floating || !air) &&
      !['splat', 'home', 'dig', 'bash', 'mine', 'climb'].includes(job);
    p.umbrella.scale.setScalar(d.floating ? 1 : 0.55);
    p.umbrella.rotation.z = d.floating ? Math.sin(a * 3) * 0.08 : 0.5;
    const wide = panic ? 1.3 : 1,
      pin = panic ? 0.7 : 1;
    p.lid.visible = !!breed.lid && !panic;
    p.blink.visible = !panic && a % 3.7 < 0.13;
    p.eye.scale.set(wide, wide, 1);
    p.eyeFar.scale.set(wide, wide, 1);
    p.pupil.scale.set(pin, pin, 1);
    p.pupilFar.scale.set(pin, pin, 1);
    // Loose pupils: they roll around whenever the dodo moves
    const roll = panic ? a * 17 : a * 9 * breed.step,
      r = panic ? 3 : job === 'walk' && !d.waiting ? 1.6 : 0;
    this.gaze(Math.cos(roll) * r, Math.sin(roll) * r, Math.sin(roll) * r, Math.cos(roll) * r);
    p.beakLow.rotation.z = panic ? -0.75 - Math.sin(a * 40) * 0.12 : -0.14;
    p.beakTop.rotation.z = panic ? 0.16 : 0;
    this.headPivot.rotation.z = 0;
    this.headPivot.position.set(hx, hy, 0);
    p.wing.rotation.z = 0;
    p.tail.rotation.z = Math.sin(a * 9) * 0.1;

    if (job === 'walk' && !d.waiting) {
      const w = a * 9 * breed.step,
        b = breed.bounce;
      p.legFront.rotation.z = Math.sin(w) * 0.55;
      p.legBack.rotation.z = -Math.sin(w) * 0.55;
      root.position.y += Math.abs(Math.cos(w)) * 0.035 * b;
      this.turn.rotation.z = Math.sin(w) * 0.06 * b;
      this.headPivot.position.x = hx + Math.sin(w * 2) * 3.5;
      this.headPivot.rotation.z = Math.sin(w * 2 + 1) * 0.08 * b;
      p.wing.rotation.z = Math.sin(w * 2) * 0.12;
    } else if (panic) {
      const flap = Math.sin(a * 34);
      p.wing.rotation.z = -1.5 + flap * 0.7;
      p.legFront.rotation.z = Math.sin(a * 23) * 0.8;
      p.legBack.rotation.z = Math.cos(a * 21) * 0.8;
      this.turn.rotation.z =
        air && d.mode !== 'fall' && !d.floating
          ? Math.atan2(-d.vy, Math.abs(d.vx) + 150) * 0.7 * Math.sign(this.flip)
          : Math.sin(a * 15) * 0.08;
    } else {
      p.legFront.rotation.z = p.legBack.rotation.z = 0;
      this.turn.rotation.z = 0;
    }
    if (job === 'dig') {
      const k = Math.sin((d.timer / 0.32) * Math.PI * 2);
      p.shovel.rotation.z = k * 0.35;
      p.shovel.position.y = 56 + k * 6;
      p.wing.rotation.z = -0.3 + k * 0.3;
      this.headPivot.rotation.z = -0.15 + k * 0.08;
    } else if (job === 'mine') {
      const k = Math.sin((d.timer / 0.32) * Math.PI * 2);
      p.shovel.rotation.z = 0.7 + k * 0.4;
      p.shovel.position.y = 52 + k * 5;
      p.wing.rotation.z = -0.4 + k * 0.3;
      this.turn.rotation.z = -0.35 * d.dir;
    } else if (job === 'climb') {
      // Flat against the wall, beak up, paddling with everything it has
      const k = Math.sin(a * 16);
      root.rotation.z += 1.15 * d.dir;
      root.position.x += 0.05 * d.dir;
      p.legFront.rotation.z = k * 0.9;
      p.legBack.rotation.z = -k * 0.9;
      p.wing.rotation.z = -0.9 + k * 0.6;
    } else if (job === 'bash') {
      // No tool needed when you have a head
      const k = Math.max(0, Math.sin((d.timer / 0.32) * Math.PI * 2));
      this.headPivot.position.x = hx - 4 + k * 16;
      this.headPivot.rotation.z = -0.35 * k;
      this.turn.rotation.z = -0.12 * k * Math.sign(this.flip);
    } else if (job === 'build') {
      const k = (d.timer % 0.5) / 0.5;
      p.plank.position.y = 58 - Math.max(0, k - 0.6) * 90;
      p.wing.rotation.z = -0.5;
      this.headPivot.rotation.z = -0.1;
    } else if (job === 'block') {
      const k = Math.sin(a * 6) * 0.14;
      p.frontHead.rotation.z = Math.sin(a * 2.3) * 0.16;
      p.frontWingL.rotation.z = k;
      p.frontWingR.rotation.z = -k;
    } else if (job === 'splat') {
      root.scale.set(S * this.scale * 1.35, S * this.scale * 0.12, S * this.scale);
    } else if (job === 'drown') {
      root.position.y -= d.timer * 0.9;
    } else if (job === 'home') {
      root.scale.multiplyScalar(Math.max(0.05, 1 - d.timer * 1.6));
      root.position.z -= d.timer * 0.5;
    } else if (job === 'port' || job === 'arrive') {
      // Spin away into the teleporter, and out of the other one in the same way
      const gone = Math.min(1, d.timer / PORTAL_TIME),
        k = Math.max(0.05, job === 'port' ? 1 - gone : gone);
      root.scale.multiplyScalar(k);
      root.rotation.z = (job === 'port' ? 1 - k : k - 1) * 4.9;
      root.position.y += 0.5 * (1 - k);
    } else if (job === 'load') {
      // A happy little hop, and then a seat behind the front of the basket
      const k = Math.min(1, d.timer / TREBUCHET.hop),
        sat = d.timer - TREBUCHET.hop;
      root.rotation.z += d.tilt;
      root.position.z += (BASKET - root.position.z) * clamp(k * 3 - 2, 0, 1);
      if (k < 1) {
        p.legFront.rotation.z = Math.sin(k * Math.PI) * 1.1;
        p.legBack.rotation.z = -Math.sin(k * Math.PI) * 0.9;
        p.wing.rotation.z = -1.2 + Math.sin(a * 30) * 0.5;
        this.turn.rotation.z = Math.sin(k * Math.PI * 2) * 0.25 * d.dir;
      } else root.scale.y *= 1 - 0.28 * Math.exp(-sat * 12) * Math.cos(sat * 30);
    }
  }
}
