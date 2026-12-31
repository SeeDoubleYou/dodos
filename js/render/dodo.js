import * as THREE from 'three';
import { COLORS as C, FLOCK } from './palette.js';
import { Cutout, S, paper, sx, sy } from './paper.js';

/** Dodos are paper puppets: a few cut-out parts on pivots. Units are pixels, feet at 0, 0. */
const SCALE = 0.82;
const LANE = 0.12; // where in the depth of the ground they walk

function buildParts(p) {
  const parts = {};
  const part = (name, px, py, draw) => {
    const c = new Cutout(3);
    draw(c);
    const geometry = c.geometry();
    geometry.translate(-px, py, 0);
    parts[name] = { geometry, px, py };
  };
  const leg = (c, z) =>
    c
      .strip(
        [
          [0, -26],
          [0, -4],
        ],
        6,
        p.leg,
        z,
      )
      .path('M-7 0L0 -9L18 -4L12 -1L17 2L2 3Z', p.leg, z + 3);
  part('tail', -28, -48, (c) =>
    c
      .oval(-39, -60, 12, 11, p.tail[0], -7)
      .oval(-49, -48, 11, 10, p.tail[1], -4)
      .oval(-37, -43, 10, 10, p.tail[2], -1),
  );
  part('legBack', 0, -26, (c) => leg(c, -10));
  part('legFront', 0, -26, (c) => leg(c, 1));
  part('body', 0, 0, (c) => {
    c.path(
      'M-36 -44C-36 -68 -12 -66 -1 -72C6 -78 4 -90 8 -98L32 -92C30 -76 33 -66 33 -48C33 -10 -36 -6 -36 -44Z',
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
  });
  part('wing', -4, -54, (c) =>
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
  );
  part('head', 18, -90, (c) => {
    c.strip(
      [
        [10, -112],
        [7, -124],
        [-3, -124],
      ],
      4.5,
      p.tuft,
      6,
    )
      .strip(
        [
          [15, -114],
          [16, -128],
          [7, -134],
        ],
        4.5,
        p.tail[0],
        9,
      )
      .strip(
        [
          [20, -114],
          [25, -126],
          [20, -134],
        ],
        4,
        p.wing,
        5,
      );
    c.oval(19, -98, 20, 19, p.body, 12).oval(25, -93, 13, 13, p.face, 15);
  });
  part('beakLow', 28, -90, (c) =>
    c
      .path('M26 -92C40 -92 50 -89 55 -82C46 -76 34 -78 26 -83Z', p.beak2, 13)
      .path('M28 -92C38 -92 46 -90 50 -86C42 -84 34 -84 28 -86Z', C.red, 16, 1),
  );
  part('beakTop', 28, -96, (c) =>
    c
      .path(
        'M27 -105C46 -115 69 -106 69 -84C69 -76 62 -72 58 -75C60 -86 48 -89 30 -87Z',
        p.beak,
        17,
      )
      .oval(49, -99, 2.4, 2, p.beak2, 20, 1)
      .path(
        'M58 -104C66 -100 69 -92 69 -84C69 -76 62 -72 58 -75C61 -84 60 -94 52 -106Z',
        p.beak2,
        18.5,
        2.2,
      ),
  );
  part('eyeFar', 33, -110, (c) =>
    c.oval(33, -112, 8, 9, C.white, 7).oval(36, -113, 3, 3, C.dark, 10, 1),
  );
  part('eye', 18, -106, (c) => c.oval(18, -106, 11, 11.5, C.white, 18));
  part('pupil', 18, -106, (c) => c.oval(18, -106, 4.2, 4.2, C.dark, 21.5, 1));
  part('lid', 18, -106, (c) =>
    c.path('M5.5 -106C6 -123 30 -123 30.5 -106C24 -110 12 -110 5.5 -106Z', p.wing, 20.5, 3),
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
  // The blocker looks straight at you
  part('front', 0, 0, (c) => {
    for (const s of [-1, 1]) {
      const m = (pts) => pts.map(([x, y]) => [x * s, y]);
      c.strip(
        m([
          [13, -24],
          [15, -4],
        ]),
        6,
        p.leg,
        -4,
      ).poly(
        m([
          [8, 0],
          [15, -9],
          [30, -2],
          [24, 0],
          [27, 4],
          [12, 4],
        ]),
        p.leg,
        -1,
      );
    }
    c.path(
      'M-33 -38C-35 -68 -16 -72 -14 -90L14 -90C16 -72 35 -68 33 -38C31 -6 -31 -6 -33 -38Z',
      p.body,
      5,
    ).oval(0, -36, 20, 19, p.belly, 8);
    [
      [-24, -48],
      [25, -46],
      [-22, -60],
      [21, -61],
    ].forEach(([x, y]) => c.oval(x, y, 3.5, 3.5, p.mark2, 8, 1.5));
    c.strip(
      [
        [-3, -110],
        [-5, -126],
        [-13, -128],
      ],
      4.5,
      p.tuft,
      6,
    )
      .strip(
        [
          [2, -110],
          [3, -130],
          [-3, -136],
        ],
        4.5,
        p.tail[0],
        9,
      )
      .strip(
        [
          [6, -110],
          [12, -124],
          [18, -126],
        ],
        4.5,
        p.wing,
        5,
      );
    c.oval(0, -95, 24, 21, p.body, 12).oval(0, -88, 17, 13, p.face, 15);
    c.path(
      'M-11 -92C-8 -101 8 -101 11 -92C14 -78 8 -66 0 -62C-8 -66 -14 -78 -11 -92Z',
      p.beak,
      19,
    ).path('M-6 -72C-3 -68 3 -68 6 -72C4 -66 2 -63 0 -62C-2 -63 -4 -66 -6 -72Z', p.beak2, 22.5, 1);
    for (const s of [-1, 1])
      c.oval(13 * s, -103, 10, 10, C.white, 18)
        .oval(10 * s, -102, 3.8, 3.8, C.dark, 21.5, 1)
        .strip(
          [
            [4 * s, -110],
            [24 * s, -117],
          ],
          5,
          p.wing,
          23,
        );
  });
  for (const [name, s] of [
    ['frontWingL', -1],
    ['frontWingR', 1],
  ])
    part(name, 22 * s, -54, (c) =>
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
    );
  return parts;
}
const cache = new Map();
const partsFor = (i) => {
  const k = i % FLOCK.length;
  if (!cache.has(k)) cache.set(k, buildParts(FLOCK[k]));
  return cache.get(k);
};

const SIDE = ['tail', 'legBack', 'legFront', 'body', 'wing'],
  HEAD = ['head', 'beakLow', 'beakTop', 'eyeFar', 'eye', 'pupil', 'lid', 'helmet'],
  HELD = ['shovel', 'plank', 'umbrella'],
  FRONT = ['front', 'frontWingL', 'frontWingR'];

export class DodoView {
  constructor(index) {
    const parts = partsFor(index);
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
    this.side = new THREE.Group();
    this.front = new THREE.Group();
    this.headPivot = new THREE.Group();
    this.headPivot.position.set(18, 88, 0);
    SIDE.forEach((n) => add(this.side, n));
    HEAD.forEach((n) => add(this.headPivot, n, 18, 88));
    this.side.add(this.headPivot);
    FRONT.forEach((n) => add(this.front, n));
    HELD.forEach((n) => add(this.turn, n));
    this.turn.add(this.side, this.front);
    this.p.legBack.position.x = -10;
    this.p.legFront.position.x = 9;
    this.flip = 1;
    this.phase = index * 1.7;
  }

  /** Pose the puppet for its state. `t` is animation time, `dt` the time since the last frame. */
  pose(d, t, dt) {
    const fused = d.fuse !== undefined; // the nuke is ticking
    const { p, root } = this,
      a = t + this.phase,
      air = d.state === 'air',
      panic = air || d.state === 'load' || d.state === 'drown' || d.state === 'port' || fused,
      job = d.state;
    root.visible =
      d.state !== 'pop' &&
      !(d.state === 'home' && d.timer > 0.5) &&
      !(d.state === 'splat' && d.timer > 1.6) &&
      !(d.state === 'drown' && d.timer > 1.2);
    root.position.set(sx(d.x), sy(d.y), LANE + (d.id % 5) * 0.035);
    root.rotation.set(0, 0, fused ? Math.sin(t * 60) * 0.09 : 0);
    root.scale.setScalar(S * SCALE);
    // Turning around flips the card over
    this.flip += (d.dir - this.flip) * Math.min(1, dt * 14);
    this.turn.scale.x = Math.abs(this.flip) < 0.08 ? 0.08 : this.flip;
    this.front.visible = job === 'block';
    this.side.visible = job !== 'block';
    p.helmet.visible = job === 'dig' || job === 'bash';
    p.shovel.visible = job === 'dig';
    p.plank.visible = job === 'build';
    p.umbrella.visible =
      !!d.umbrella && (d.floating || !air) && !['splat', 'home', 'dig', 'bash'].includes(job);
    p.umbrella.scale.setScalar(d.floating ? 1 : 0.55);
    p.umbrella.rotation.z = d.floating ? Math.sin(a * 3) * 0.08 : 0.5;
    p.lid.visible = !panic && job !== 'dig';
    p.eye.scale.set(panic ? 1.35 : 1, panic ? 1.35 : 1, 1);
    p.eyeFar.scale.set(panic ? 1.35 : 1, panic ? 1.35 : 1, 1);
    p.pupil.position.x = p.eye.position.x + (panic ? 0 : 3);
    p.pupil.scale.setScalar(panic ? 0.75 : 1);
    p.pupil.position.z = panic ? 9 : 0;
    p.beakLow.rotation.z = panic ? -0.75 - Math.sin(a * 40) * 0.12 : -0.04;
    p.beakTop.rotation.z = panic ? 0.16 : 0;
    this.headPivot.rotation.z = 0;
    this.headPivot.position.set(18, 88, 0);
    p.wing.rotation.z = 0;
    p.tail.rotation.z = Math.sin(a * 9) * 0.1;

    if (job === 'walk' && !d.waiting) {
      const w = a * 9;
      p.legFront.rotation.z = Math.sin(w) * 0.55;
      p.legBack.rotation.z = -Math.sin(w) * 0.55;
      root.position.y += Math.abs(Math.cos(w)) * 0.035;
      this.turn.rotation.z = Math.sin(w) * 0.055;
      this.headPivot.position.x = 18 + Math.sin(w * 2) * 3.5;
      this.headPivot.rotation.z = Math.sin(w * 2 + 1) * 0.07;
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
    } else if (job === 'bash') {
      // No tool needed when you have a head
      const k = Math.max(0, Math.sin((d.timer / 0.32) * Math.PI * 2));
      this.headPivot.position.x = 14 + k * 16;
      this.headPivot.rotation.z = -0.35 * k;
      this.turn.rotation.z = -0.12 * k * Math.sign(this.flip);
    } else if (job === 'build') {
      const k = (d.timer % 0.5) / 0.5;
      p.plank.position.y = 58 - Math.max(0, k - 0.6) * 90;
      p.wing.rotation.z = -0.5;
      this.headPivot.rotation.z = -0.1;
    } else if (job === 'block') {
      const k = Math.sin(a * 6) * 0.14;
      p.frontWingL.rotation.z = k;
      p.frontWingR.rotation.z = -k;
    } else if (job === 'splat') {
      root.scale.set(S * SCALE * 1.35, S * SCALE * 0.12, S * SCALE);
    } else if (job === 'drown') {
      root.position.y -= d.timer * 0.9;
    } else if (job === 'home') {
      root.scale.multiplyScalar(Math.max(0.05, 1 - d.timer * 1.6));
      root.position.z -= d.timer * 0.5;
    } else if (job === 'port') {
      const k = Math.max(0.05, 1 - d.timer / 0.35);
      root.scale.multiplyScalar(k);
      root.rotation.z = d.timer * 14;
      root.position.y += 0.5 * (1 - k);
    } else if (job === 'load') {
      root.position.y += 0.1;
      root.scale.y *= 0.8;
    }
  }
}
