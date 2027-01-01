import * as THREE from 'three';
import { seeded } from '../utils.js';
import { COLORS } from './palette.js';
import { Cutout, S, paper, sx, sy } from './paper.js';

/** What grows, bubbles and glitters on rough ground, so that nobody takes it for grass. */
const THORN = '#3f2a3d',
  STEM = '#6b4038';

/** A bent branch with thorns on both sides. */
function branch(cut, points, z, color) {
  cut.strip(points, 7, color, z);
  points.slice(1).forEach(([x, y], i) => {
    const [px, py] = points[i],
      l = Math.hypot(x - px, y - py),
      [ux, uy] = [(x - px) / l, (y - py) / l],
      side = i % 2 ? 1 : -1,
      [mx, my] = [px + (x - px) * 0.6, py + (y - py) * 0.6];
    cut.poly(
      [
        [mx - ux * 5, my - uy * 5],
        [mx - uy * 15 * side + ux * 4, my + ux * 15 * side + uy * 4],
        [mx + ux * 5, my + uy * 5],
      ],
      THORN,
      z + 1,
    );
  });
  return cut;
}
const berry = (cut, x, y) =>
  cut.oval(x, y, 7, 7, COLORS.red, 9).oval(x - 2, y - 3, 2, 2, COLORS.cream, 13, 1);

const arch = new Cutout(4);
branch(arch, [[-34, 6], [-28, -22], [-10, -42], [14, -36], [30, -14], [36, 6]], 0, STEM); // prettier-ignore
branch(
  arch,
  [
    [-6, 6],
    [-14, -18],
    [-32, -34],
    [-48, -30],
  ],
  4,
  THORN,
);
berry(berry(arch, -10, -40), 22, -24);
const sprig = new Cutout(4);
branch(sprig, [[0, 6], [4, -20], [-8, -40], [-4, -62]], 0, THORN); // prettier-ignore
branch(
  sprig,
  [
    [2, -10],
    [20, -26],
    [36, -24],
  ],
  4,
  STEM,
);
branch(
  sprig,
  [
    [0, 0],
    [-20, -14],
    [-34, -30],
  ],
  4,
  STEM,
);
berry(sprig, -6, -38);

const mushroom = (x, h, r, cap, z) => (cut) => {
  cut
    .poly(
      [
        [x - r * 0.28, 6],
        [x - r * 0.2, -h],
        [x + r * 0.2, -h],
        [x + r * 0.3, 6],
      ],
      '#f1dfc6',
      z,
    ) // prettier-ignore
    .path(
      `M${x - r} ${-h}C${x - r} ${-h - r * 1.25} ${x + r} ${-h - r * 1.25} ${x + r} ${-h}Q${x} ${-h + r * 0.3} ${x - r} ${-h}Z`,
      cap,
      z + 4,
    );
  for (const [dx, dy, s] of [
    [-0.45, 0.32, 0.15],
    [0.1, 0.62, 0.19],
    [0.52, 0.28, 0.13],
  ])
    // prettier-ignore
    cut.oval(x + dx * r, -h - dy * r, s * r, s * r, COLORS.cream, z + 8, 1);
  return cut;
};
const trio = new Cutout(4),
  pair = new Cutout(4);
mushroom(0, 34, 27, COLORS.red, 0)(trio);
mushroom(-27, 14, 15, '#d98a3d', 8)(trio);
mushroom(25, 11, 12, COLORS.red, 8)(trio);
mushroom(-8, 20, 20, '#d98a3d', 0)(pair);
mushroom(16, 9, 11, COLORS.red, 8)(pair);

const crystal = (cut, x, h, w, lean, z) =>
  cut
    .poly([[x - w, 6], [x - w * 0.7 + lean, -h * 0.7], [x + lean, -h], [x + w * 0.7 + lean, -h * 0.65], [x + w, 6]], '#9fd0e0', z) // prettier-ignore
    .poly([[x - w * 0.5, 6], [x - w * 0.4 + lean, -h * 0.66], [x + lean, -h], [x, 6]], '#eefafa', z + 4, 1); // prettier-ignore
const shards = new Cutout(4),
  glint = new Cutout(1).strip([[-11, 6], [11, -6]], 4, COLORS.white, 0); // prettier-ignore
crystal(crystal(crystal(shards, 0, 38, 10, 3, 0), -15, 21, 8, -7, 5), 15, 25, 8, 8, 5);

const bubble = new Cutout(0.3)
  .oval(0, 0, 1, 1, COLORS.bubble, 0)
  .oval(-0.35, -0.5, 0.22, 0.22, COLORS.cream, 0.3, 0.1);

/**
 * `gap` is the distance to the next one, and `size` the scale; both with some chance.
 * Tall things stand behind the dodos, and only small ones in front of their feet.
 */
const KINDS = {
  mud: [{ cut: bubble, gap: [38, 46], size: [9, 9], front: [9, 9], bubbles: true }],
  ice: [
    { cut: shards, gap: [90, 150], size: [0.8, 0.6], front: [0.35, 0.15] },
    { cut: glint, gap: [60, 70], size: [0.8, 0.5], face: 14 },
  ],
  brambles: [
    { cut: arch, gap: [74, 50], size: [0.9, 0.5], front: [0.35, 0.15] },
    { cut: sprig, gap: [84, 70], size: [0.9, 0.4], front: [0.35, 0.1] },
  ],
  mushrooms: [
    { cut: trio, gap: [110, 90], size: [0.9, 0.6], front: [0.35, 0.15] },
    { cut: pair, gap: [90, 90], size: [0.8, 0.5], front: [0.4, 0.2] },
  ],
};

export class RoughView {
  constructor({ terrain, level }) {
    this.terrain = terrain;
    this.group = new THREE.Group();
    this.sets = [];
    const rnd = seeded(47);
    for (const [kind, things] of Object.entries(KINDS))
      for (const thing of things) {
        const items = [];
        for (const [a, b, y, k] of terrain.rough)
          if (k === kind)
            for (let x = a + 26; x < b - 20; x += thing.gap[0] + rnd() * thing.gap[1])
              this.add(items, thing, x, y, rnd, level.home);
        if (!items.length) continue;
        const mesh = new THREE.InstancedMesh((thing.geometry ??= thing.cut.geometry()), paper, items.length); // prettier-ignore
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        this.group.add(mesh);
        this.sets.push({ mesh, items, bubbles: thing.bubbles });
      }
    this.place(0, true);
  }

  add(items, { size, front, face, bubbles }, x, y, rnd, home) {
    const near = front && rnd() < 0.4,
      [least, more] = near ? front : size,
      atDoor = Math.abs(x - home[0]) < 110 && Math.abs(y - home[1]) < 60;
    if (this.terrain.wasSolid(x, y - 20) || (atDoor && !bubbles)) return;
    items.push({
      x,
      y: y + (face ?? 0),
      z: face ? 0.79 : near ? 0.35 + rnd() * 0.25 : -0.35 - rnd() * 0.25,
      size: least + rnd() * more,
      flip: !bubbles && !face && rnd() < 0.5 ? -1 : 1,
      speed: 0.18 + rnd() * 0.22,
      start: rnd(),
    });
  }

  /** Bubbles always move. The rest only changes when the ground below it goes. */
  place(clock, changed) {
    const m = new THREE.Matrix4();
    for (const { mesh, items, bubbles } of this.sets) {
      if (!bubbles && !changed) continue;
      items.forEach((o, i) => {
        const on = this.terrain.solid(o.x, o.y + 8),
          k = (o.start + clock * o.speed) % 1,
          swell = !bubbles ? 1 : k > 0.9 ? 0 : Math.sin((k / 0.9) * 1.57),
          r = on ? o.size * swell * S : 0;
        m.makeScale(r * o.flip, r, on ? o.size * S : 0).setPosition(
          sx(o.x),
          sy(o.y) + (bubbles ? r * 0.3 : 0),
          o.z,
        );
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
