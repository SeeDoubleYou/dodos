import { ROUGH_DEPTH } from '../config.js';

/** Diggable ground as a grid of densities. The surface is where the interpolated value crosses 0.5. */
export const CELL = 10;

function insidePolygon(points, x, y) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i],
      [bx, by] = points[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

/** Signed distance to a polygon edge, positive inside. */
function polygonDepth(points, x, y) {
  let best = Infinity;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[j],
      dx = points[i][0] - ax,
      dy = points[i][1] - ay,
      t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return insidePolygon(points, x, y) ? best : -best;
}
const toDensity = (depth) => Math.min(1, Math.max(0, 0.5 + depth / CELL / 2));

export class Terrain {
  constructor({ w, ground, steel = [], rough = [] }, h) {
    this.w = w;
    this.h = h;
    this.x0 = -6 * CELL; // a margin, so that ground runs off screen
    this.cols = Math.ceil(w / CELL) + 13;
    this.rows = Math.ceil(h / CELL) + 9;
    this.steel = steel;
    this.rough = rough;
    this.data = new Float32Array(this.cols * this.rows);
    this.changes = []; // carved areas the renderer has not seen yet
    for (let r = 0; r < this.rows; r++)
      for (let c = 0; c < this.cols; c++) {
        const x = this.x0 + c * CELL,
          y = r * CELL;
        let d = -Infinity;
        for (const p of ground) d = Math.max(d, polygonDepth(p, x, y));
        this.data[r * this.cols + c] = toDensity(d);
      }
    this.original = this.data.slice();
  }

  isSteel(x, y, pad = 0) {
    return this.steel.some(
      ([sx, sy, w, h]) => x >= sx - pad && x <= sx + w + pad && y >= sy - pad && y <= sy + h + pad,
    );
  }

  /** The kind of rough ground here, if any. */
  roughAt(x, y, pad = 0) {
    return this.rough.find(
      ([a, b, top]) => x > a - pad && x < b + pad && y > top - 20 && y < top + ROUGH_DEPTH,
    )?.[3];
  }

  sample(x, y, data = this.data) {
    const gx = (x - this.x0) / CELL,
      gy = y / CELL,
      c = Math.floor(gx),
      r = Math.floor(gy);
    if (c < 0 || r < 0 || c >= this.cols - 1 || r >= this.rows - 1) return 0;
    const fx = gx - c,
      fy = gy - r,
      i = r * this.cols + c,
      top = data[i] * (1 - fx) + data[i + 1] * fx,
      bottom = data[i + this.cols] * (1 - fx) + data[i + this.cols + 1] * fx;
    return top * (1 - fy) + bottom * fy;
  }
  solid(x, y) {
    return this.sample(x, y) > 0.5;
  }
  wasSolid(x, y) {
    return this.sample(x, y, this.original) > 0.5;
  }

  /** Remove a disc of ground, except steel. */
  carve(x, y, radius) {
    const reach = radius + CELL,
      c0 = Math.max(0, Math.floor((x - reach - this.x0) / CELL)),
      c1 = Math.min(this.cols - 1, Math.ceil((x + reach - this.x0) / CELL)),
      r0 = Math.max(0, Math.floor((y - reach) / CELL)),
      r1 = Math.min(this.rows - 1, Math.ceil((y + reach) / CELL));
    let changed = false;
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++) {
        const gx = this.x0 + c * CELL,
          gy = r * CELL,
          i = r * this.cols + c;
        if (this.isSteel(gx, gy, 2)) continue;
        const d = toDensity(Math.hypot(gx - x, gy - y) - radius);
        if (d < this.data[i]) {
          this.data[i] = d;
          changed = true;
        }
      }
    if (changed) this.changes.push([c0, r0, c1, r1]);
    return changed;
  }
}
