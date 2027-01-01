import * as THREE from 'three';
import { seeded } from '../utils.js';
import { COLORS as C } from './palette.js';
import { Cutout, S, ellipsePoints, pixelGroup, sx, sy } from './paper.js';

const DEEP = 9000; // a phone held upright shows a lot of sea below a whole level

/** Sun, hills and sea: large sheets at different depths, so that scrolling gives parallax. */
export class Backdrop {
  constructor(world) {
    this.group = new THREE.Group();
    const w = world.level.w,
      rnd = seeded(3 + w);
    this.sun = pixelGroup(0, 0, -7.5);
    this.sun.add(
      new Cutout(10)
        .poly(ellipsePoints(0, 0, 240, 240, 72, 0.006), C.halo, 0)
        .poly(ellipsePoints(0, 0, 168, 168, 60, 0.006), C.sun, 26)
        .mesh(),
    );
    this.group.add(this.sun);
    [
      [-6, 470, 120, 150, false],
      [-4.4, 600, 60, 330, true],
      [-2.9, 700, 34, 400, true],
    ].forEach(([z, y, amp, gap, round], i) => {
      const pts = [];
      for (let x = -900; x <= w + 900; x += gap)
        pts.push([x + (rnd() - 0.5) * gap * 0.3, y + (rnd() - 0.5) * 2 * amp]);
      const curve = round
        ? new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p)))
            .getPoints(pts.length * 8)
            .map((p) => [p.x, p.y])
        : pts;
      const g = pixelGroup(0, 0, z);
      g.add(new Cutout(12).poly([[-900, 1500], ...curve, [w + 900, 1500]], C.hills[i], 0).mesh());
      this.group.add(g);
    });
    this.waves = [0, 1, 2].map((i) => {
      const pts = [];
      for (let x = -400; x <= w + 400; x += 10) pts.push([x, Math.sin((x / 80) * Math.PI) * 7]);
      const g = pixelGroup(0, world.sea + 4 + i * 20, -0.5 + i * 0.62);
      g.add(new Cutout(8).poly([[-400, DEEP], ...pts, [w + 400, DEEP]], C.sea[i], 0).mesh());
      this.group.add(g);
      return g;
    });
  }
  update(t, viewX) {
    this.sun.position.x = sx(viewX * 0.86 + 330);
    this.sun.position.y = sy(230);
    this.waves.forEach((g, i) => {
      g.position.x = Math.sin(t * (0.5 + i * 0.15) + i * 2) * 40 * S;
      g.position.y += (sy(739 + i * 20) + Math.sin(t * 0.9 + i) * 0.03 - g.position.y) * 0.5;
    });
  }
}
