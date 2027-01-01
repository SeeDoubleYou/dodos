import * as THREE from 'three';
import { seeded } from '../utils.js';
import { Cutout, S, ellipsePoints, glowing, pixelGroup, sx, sy } from './paper.js';

const DEEP = 9000; // a phone held upright shows a lot of sea below a whole level
const EDGE = 900; // how far the scenery goes on beyond the level

/** Three ranges of hills per shape: [depth, height, roughness, distance between points, round]. */
const HILLS = {
  desert: [
    [-6, 470, 120, 150, false],
    [-4.4, 600, 60, 330, true],
    [-2.9, 700, 34, 400, true],
  ],
  forest: [
    [-6, 500, 60, 420, true],
    [-4.4, 590, 50, 300, true],
    [-2.9, 690, 34, 360, true],
  ],
  alps: [
    [-6, 430, 170, 190, false],
    [-4.4, 610, 70, 230, false],
    [-2.9, 700, 34, 400, true],
  ],
};

/** The height of a range at x. */
function heightAt(curve, x) {
  const i = Math.max(
    1,
    curve.findIndex((p) => p[0] >= x),
  );
  const [a, b] = [curve[i - 1], curve[i]];
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1);
}

const PLANTS = {
  desert(cut, x, y, k, color) {
    cut
      .strip([[x, y + 20], [x, y - 74 * k]], 17 * k, color, 0) // prettier-ignore
      .strip([[x, y - 24 * k], [x - 25 * k, y - 26 * k], [x - 26 * k, y - 52 * k]], 11 * k, color, 0) // prettier-ignore
      .strip([[x, y - 36 * k], [x + 23 * k, y - 38 * k], [x + 24 * k, y - 60 * k]], 11 * k, color, 0); // prettier-ignore
  },
  forest(cut, x, y, k, color) {
    cut.poly([[x - 5 * k, y + 20], [x - 5 * k, y - 30 * k], [x + 5 * k, y - 30 * k], [x + 5 * k, y + 20]], color, 0); // prettier-ignore
    for (const [low, high, half] of [[-14, -66, 34], [-44, -94, 27], [-74, -122, 19]]) // prettier-ignore
      cut.poly([[x - half * k, y + low * k], [x, y + high * k], [x + half * k, y + low * k]], color, 0); // prettier-ignore
  },
};
PLANTS.alps = PLANTS.forest;

/** Snow on every peak of a jagged range. */
function snowcaps(cut, pts, color) {
  for (let i = 1; i < pts.length - 1; i++) {
    const [[ax, ay], [x, y], [bx, by]] = [pts[i - 1], pts[i], pts[i + 1]];
    if (ay < y + 40 || by < y + 40) continue;
    const along = (ex, ey, drop) => [x + ((ex - x) * drop) / (ey - y), y + drop],
      depth = Math.min(70, (ay - y) * 0.6, (by - y) * 0.6),
      left = along(ax, ay, depth),
      right = along(bx, by, depth),
      w = right[0] - left[0];
    cut.poly(
      [
        [x, y],
        right,
        [left[0] + w * 0.72, y + depth * 0.7],
        [left[0] + w * 0.5, y + depth * 1.15],
        [left[0] + w * 0.27, y + depth * 0.72],
        left,
      ],
      color,
      12,
      4,
    );
  }
}

const star = (x, y, r) =>
  [...Array(8)].map((_, i) => {
    const a = (i * Math.PI) / 4,
      k = i % 2 ? r * 0.36 : r;
    return [x + Math.cos(a) * k, y + Math.sin(a) * k];
  });

function buildSun({ halo, sun }) {
  return new Cutout(10)
    .poly(ellipsePoints(0, 0, 240, 240, 72, 0.006), halo, 0)
    .poly(ellipsePoints(0, 0, 168, 168, 60, 0.006), sun, 26)
    .mesh();
}
/** Fast asleep, nightcap and all. */
function buildMoon({ halo, moon }) {
  const ink = '#8a7a86',
    cap = '#4f9f95';
  return new Cutout(4)
    .poly(ellipsePoints(0, 0, 176, 176, 72, 0.006), halo, 0)
    .poly(ellipsePoints(0, 0, 118, 118, 60, 0.006), moon, 20)
    .oval(66, 44, 17, 15, '#dcd0b4', 25)
    .oval(-78, 26, 12, 11, '#dcd0b4', 25)
    .oval(20, 84, 11, 9, '#dcd0b4', 25)
    .strip(
      [
        [-58, -14],
        [-46, -3],
        [-30, -3],
        [-18, -14],
      ],
      7,
      ink,
      26,
    ) // prettier-ignore
    .strip(
      [
        [12, -14],
        [24, -3],
        [40, -3],
        [52, -14],
      ],
      7,
      ink,
      26,
    ) // prettier-ignore
    .oval(-3, 36, 11, 14, ink, 26)
    .path('M-104 -50C-70 -150 40 -190 142 -112L150 -84C110 -110 96 -96 98 -58Z', cap, 30)
    .path('M-116 -44C-50 -86 50 -92 112 -62L108 -36C50 -62 -50 -58 -106 -20Z', '#f8efdd', 36)
    .oval(150, -76, 19, 19, '#f8efdd', 36)
    .mesh(glowing);
}

/** Sun or moon, hills and sea: large sheets at different depths, so that scrolling gives parallax. */
export class Backdrop {
  constructor(world, theme) {
    this.group = new THREE.Group();
    this.theme = theme;
    const w = world.level.w,
      rnd = seeded(3 + w);
    this.sun = pixelGroup(0, 0, -7.5);
    this.sun.add(theme.moon ? buildMoon(theme) : buildSun(theme));
    this.group.add(this.sun);
    if (theme.stars) this.addStars(w, rnd);
    HILLS[theme.shape].forEach((range, i) => this.addHills(w, rnd, range, i));
    this.addClouds(w, rnd);
    this.waves = [0, 1, 2].map((i) => {
      const pts = [];
      for (let x = -400; x <= w + 400; x += 10) pts.push([x, Math.sin((x / 80) * Math.PI) * 7]);
      const g = pixelGroup(0, world.sea + 4 + i * 20, -0.5 + i * 0.62);
      g.add(new Cutout(8).poly([[-400, DEEP], ...pts, [w + 400, DEEP]], theme.sea[i], 0).mesh());
      this.group.add(g);
      return g;
    });
  }

  addHills(w, rnd, [z, y, amp, gap, round], i) {
    const pts = [];
    for (let x = -EDGE; x <= w + EDGE; x += gap)
      pts.push([x + (rnd() - 0.5) * gap * 0.3, y + (rnd() - 0.5) * 2 * amp]);
    const curve = round
      ? new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p)))
          .getPoints(pts.length * 8)
          .map((p) => [p.x, p.y])
      : pts;
    const { hills, shape, stars } = this.theme,
      cut = new Cutout(12).poly([[-EDGE, 1500], ...curve, [w + EDGE, 1500]], hills[i], 0);
    if (shape === 'alps' && i === 0) snowcaps(cut, pts, stars ? '#8f9fcb' : '#f5f8fa');
    // Plants grow in clumps, on the middle range and a few up front
    if (i > 0)
      for (
        let x = -EDGE + 60;
        x < w + EDGE - 300;
        x += (shape === 'desert' ? 420 : 250) * (0.5 + rnd())
      )
        // prettier-ignore
        for (let n = shape === 'desert' ? 1 : 1 + rnd() * 3; n > 0; n--) {
          const at = x + n * 46;
          PLANTS[shape](cut, at, heightAt(curve, at), 0.6 + rnd() * 0.5, hills[i]);
        }
    const g = pixelGroup(0, 0, z);
    g.add(cut.mesh());
    this.group.add(g);
  }

  addStars(w, rnd) {
    const cut = new Cutout(1);
    for (let x = -EDGE; x < w + EDGE; x += 46 / this.theme.stars)
      cut.poly(star(x + rnd() * 40, 420 - rnd() ** 1.6 * 1500, 5 + rnd() ** 3 * 12), '#f6ecc8', 0);
    const g = pixelGroup(0, 0, -7.9);
    g.add(cut.mesh(glowing));
    this.group.add(g);
  }

  addClouds(w, rnd) {
    this.clouds = [];
    if (!this.theme.clouds) return;
    const color = new THREE.Color(this.theme.sky).lerp(new THREE.Color('#ffffff'), 0.45);
    for (let x = -300; x < w + 300; x += (620 / this.theme.clouds) * (0.6 + rnd() * 0.8)) {
      const g = pixelGroup(x, 60 + rnd() * 210, -5.4 - rnd()),
        k = 0.7 + rnd() * 0.6;
      g.add(
        new Cutout(8)
          .oval(-62 * k, 4, 52 * k, 30 * k, color, 0)
          .oval(58 * k, 6, 60 * k, 27 * k, color, 4)
          .oval(-4 * k, -16 * k, 62 * k, 44 * k, color, 8)
          .mesh(),
      );
      this.clouds.push({ g, x, speed: 5 + rnd() * 6 });
      this.group.add(g);
    }
    this.cloudSpan = w + 1400;
  }

  update(t, viewX) {
    const [x, y] = this.theme.lamp;
    this.sun.position.x = sx(viewX * 0.86 + x);
    this.sun.position.y = sy(y);
    for (const c of this.clouds)
      c.g.position.x = sx(((c.x + 700 + t * c.speed) % this.cloudSpan) - 700);
    this.waves.forEach((g, i) => {
      g.position.x = Math.sin(t * (0.5 + i * 0.15) + i * 2) * 40 * S;
      g.position.y += (sy(739 + i * 20) + Math.sin(t * 0.9 + i) * 0.03 - g.position.y) * 0.5;
    });
  }
}
