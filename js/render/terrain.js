import * as THREE from 'three';
import { BRICK } from '../config.js';
import { CELL } from '../game/terrain.js';
import { seeded } from '../utils.js';
import { COLORS } from './palette.js';
import { Cutout, S, paper, sx, sy, tint } from './paper.js';

const FRONT = 0.72,
  BACK = -0.72,
  CHUNK = 16; // cells per side of one rebuildable piece

/** Paint the front of all ground once: stacked paper strata, pebbles and steel plates. */
function paintFront(level, terrain) {
  const c = document.createElement('canvas'),
    rnd = seeded(23);
  c.width = (terrain.cols - 1) * CELL;
  c.height = (terrain.rows - 1) * CELL;
  const g = c.getContext('2d');
  g.translate(-terrain.x0, 0);
  g.fillStyle = COLORS.soil;
  g.fillRect(terrain.x0, 0, c.width, c.height);
  const trace = (points, dy = 0, wobble = 0) => {
    g.beginPath();
    points.forEach(([x, y], i) => {
      const [bx, by] = points[(i + 1) % points.length],
        n = Math.max(1, Math.round(Math.hypot(bx - x, by - y) / 60));
      for (let k = 0; k < n; k++) {
        const j = (rnd() - 0.5) * wobble;
        g.lineTo(x + ((bx - x) * k) / n, y + ((by - y) * k) / n + dy + j);
      }
    });
    g.closePath();
  };
  for (const poly of level.ground) {
    g.save();
    trace(poly);
    g.clip();
    g.fillStyle = COLORS.soil;
    g.fill();
    // Each lower layer is a darker sheet that throws a soft shadow on the one before
    [
      [58, COLORS.soil2],
      [132, COLORS.soil3],
    ].forEach(([dy, color]) => {
      g.save();
      Object.assign(g, { shadowColor: 'rgba(45,18,26,.5)', shadowBlur: 9, shadowOffsetY: -3 });
      g.fillStyle = color;
      trace(poly, dy, 26);
      g.fill();
      g.restore();
    });
    const xs = poly.map((p) => p[0]),
      ys = poly.map((p) => p[1]),
      x0 = Math.min(...xs),
      y0 = Math.min(...ys),
      w = Math.max(...xs) - x0,
      h = Math.max(...ys) - y0;
    Object.assign(g, {
      shadowColor: 'rgba(45,18,26,.45)',
      shadowBlur: 3,
      shadowOffsetX: 1,
      shadowOffsetY: 3,
    });
    g.fillStyle = COLORS.pebble;
    for (let i = 0; i < (w * h) / 5200; i++) {
      g.beginPath();
      g.ellipse(x0 + rnd() * w, y0 + 34 + rnd() * h, 5 + rnd() * 8, 4 + rnd() * 4, rnd(), 0, 7);
      g.fill();
    }
    g.restore();
  }
  for (const [x, y, w, h] of level.steel ?? []) {
    g.fillStyle = COLORS.steel;
    g.fillRect(x - 6, y - 6, w + 12, h + 12);
    g.save();
    Object.assign(g, { shadowColor: 'rgba(30,20,40,.5)', shadowBlur: 5, shadowOffsetY: 3 });
    for (let yy = y + 8; yy < y + h - 20; yy += 62) {
      g.fillStyle = COLORS.steel2;
      g.fillRect(x + 8, yy, w - 16, Math.min(52, y + h - yy - 8));
      g.fillStyle = COLORS.cream;
      for (const bx of [x + 18, x + w - 18]) {
        g.beginPath();
        g.arc(bx, yy + 10, 3.5, 0, 7);
        g.fill();
      }
    }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Marching squares over a block of cells: front faces, plus walls along the cut edge. */
function march(terrain, data, c0, r0, c1, r1, onPolygon, onWall) {
  const v = (c, r) => data[r * terrain.cols + c];
  for (let r = r0; r < r1; r++)
    for (let c = c0; c < c1; c++) {
      const corners = [
          [c, r],
          [c + 1, r],
          [c + 1, r + 1],
          [c, r + 1],
        ],
        values = corners.map(([a, b]) => v(a, b)),
        solid = values.map((d) => d > 0.5);
      if (!solid.includes(true)) continue;
      const pts = [];
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4,
          [ax, ay] = corners[i],
          [bx, by] = corners[j];
        if (solid[i]) pts.push([ax, ay, 0]);
        if (solid[i] !== solid[j]) {
          const k = (0.5 - values[i]) / (values[j] - values[i]);
          pts.push([ax + (bx - ax) * k, ay + (by - ay) * k, solid[i] ? 1 : 2]);
        }
      }
      const px = pts.map(([a, b, kind]) => [terrain.x0 + a * CELL, b * CELL, kind]);
      onPolygon(px);
      if (onWall)
        px.forEach((p, i) => {
          const q = px[(i + 1) % px.length];
          if (p[2] === 1 && q[2] === 2) onWall(p, q);
        });
    }
}

const color = new THREE.Color();
class Geometry {
  constructor() {
    this.position = [];
    this.normal = [];
    this.uv = [];
    this.color = [];
  }
  vertex(x, y, z, nx, ny, nz, u, v, col) {
    this.position.push(x, y, z);
    this.normal.push(nx, ny, nz);
    this.uv.push(u, v);
    if (col) this.color.push(col.r, col.g, col.b);
  }
  build() {
    const g = new THREE.BufferGeometry();
    for (const [k, n] of [
      ['position', 3],
      ['normal', 3],
      ['uv', 2],
      ['color', 3],
    ])
      if (this[k].length) g.setAttribute(k, new THREE.Float32BufferAttribute(this[k], n));
    return g;
  }
}
const linear = (hex) => new THREE.Color(hex);
const WALL = {
  grass: linear(COLORS.grassTop),
  mud: linear(COLORS.mudTop),
  soil: linear(COLORS.soil2),
  steel: linear(COLORS.steel2),
};

export class TerrainView {
  constructor(world) {
    this.world = world;
    this.terrain = world.terrain;
    this.group = new THREE.Group();
    const texture = paintFront(world.level, this.terrain);
    this.face = new THREE.MeshLambertMaterial({ map: texture });
    this.wall = paper;
    this.width = (this.terrain.cols - 1) * CELL;
    this.height = (this.terrain.rows - 1) * CELL;
    this.chunks = [];
    for (let r = 0; r < this.terrain.rows - 1; r += CHUNK)
      for (let c = 0; c < this.terrain.cols - 1; c += CHUNK) this.addChunk(c, r);
    this.addCavity();
    this.addFringe();
    this.addBubbles();
    this.bricks = new THREE.InstancedMesh(
      tint(new THREE.BoxGeometry(BRICK.w * S, BRICK.h * S, 0.8), '#ffffff'),
      paper,
      400,
    );
    this.bricks.castShadow = this.bricks.receiveShadow = true;
    this.bricks.frustumCulled = false;
    this.bricks.count = 0;
    this.group.add(this.bricks);
  }

  addChunk(c, r) {
    const chunk = {
      c0: c,
      r0: r,
      c1: Math.min(c + CHUNK, this.terrain.cols - 1),
      r1: Math.min(r + CHUNK, this.terrain.rows - 1),
      front: new THREE.Mesh(new THREE.BufferGeometry(), this.face),
      walls: new THREE.Mesh(new THREE.BufferGeometry(), this.wall),
    };
    for (const m of [chunk.front, chunk.walls]) {
      m.castShadow = m.receiveShadow = true;
      this.group.add(m);
    }
    this.chunks.push(chunk);
    this.rebuild(chunk);
  }

  rebuild({ c0, r0, c1, r1, front, walls }) {
    const f = new Geometry(),
      w = new Geometry(),
      t = this.terrain;
    march(
      t,
      t.data,
      c0,
      r0,
      c1,
      r1,
      (p) => {
        for (let i = 1; i < p.length - 1; i++)
          for (const [x, y] of [p[0], p[i + 1], p[i]])
            f.vertex(sx(x), sy(y), FRONT, 0, 0, 1, (x - t.x0) / this.width, 1 - y / this.height);
      },
      (p, q) => {
        const dx = q[0] - p[0],
          dy = q[1] - p[1],
          l = Math.hypot(dx, dy) || 1;
        let nx = -dy / l,
          ny = -dx / l;
        const mx = (p[0] + q[0]) / 2,
          my = (p[1] + q[1]) / 2;
        // Point the normal away from the ground
        if (t.solid(mx + nx * 4, my - ny * 4)) [nx, ny] = [-nx, -ny];
        const col = t.isSteel(mx, my, 6)
          ? WALL.steel
          : ny > 0.45 && !t.wasSolid(mx, my - 9)
            ? t.isMud(mx, my)
              ? WALL.mud
              : WALL.grass
            : WALL.soil;
        for (const [a, z] of [
          [p, FRONT],
          [p, BACK],
          [q, BACK],
          [p, FRONT],
          [q, BACK],
          [q, FRONT],
        ])
          w.vertex(sx(a[0]), sy(a[1]), z, nx, ny, 0, a[0], z * 100, col);
      },
    );
    for (const [mesh, g] of [
      [front, f],
      [walls, w],
    ]) {
      mesh.geometry.dispose();
      mesh.geometry = g.build();
      mesh.visible = g.position.length > 0;
    }
  }

  /** A dark sheet behind the ground, so that tunnels look dug out. */
  addCavity() {
    const g = new Geometry(),
      col = linear(COLORS.cavity),
      t = this.terrain;
    march(t, t.original, 0, 0, t.cols - 1, t.rows - 1, (p) => {
      for (let i = 1; i < p.length - 1; i++)
        for (const [x, y] of [p[0], p[i + 1], p[i]])
          g.vertex(sx(x), sy(y), BACK - 0.02, 0, 0, 1, x, y, col);
    });
    const m = new THREE.Mesh(g.build(), paper);
    m.receiveShadow = true;
    this.group.add(m);
  }

  /** Zigzag grass cards hanging over the front edge. */
  addFringe() {
    const t = this.terrain,
      rnd = seeded(31),
      width = 15;
    this.teeth = [];
    for (let x = t.x0 + 8; x < t.x0 + this.width - 8; x += width)
      for (let y = 4; y < this.height - 12; y += 2)
        if (!t.wasSolid(x, y) && t.wasSolid(x, y + 2)) {
          const slope = (surface(t, x + width / 2, y) - surface(t, x - width / 2, y)) / width;
          if (!t.isSteel(x, y + 6, 4) && Math.abs(slope) < 1.4) {
            const mud = t.isMud(x, y);
            this.teeth.push({
              x,
              y: y + 1,
              h: mud ? 20 + rnd() ** 2 * 44 : 17 + rnd() * 12,
              slope,
              mud,
            });
          }
        }
    const shape = new THREE.Shape(
      [
        [-0.56, 0.12],
        [0.56, 0.12],
        [0.56, -0.3],
        [0, -1],
        [-0.56, -0.3],
      ].map(([a, b]) => new THREE.Vector2(a, b)),
    );
    const g = tint(
      new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }),
      '#ffffff',
    );
    this.fringe = new THREE.InstancedMesh(g, paper, this.teeth.length);
    this.fringe.castShadow = this.fringe.receiveShadow = true;
    this.fringe.frustumCulled = false;
    this.group.add(this.fringe);
    this.teeth.forEach(({ mud }, i) =>
      this.fringe.setColorAt(i, color.set(mud ? COLORS.mud : COLORS.grass)),
    );
    this.placeTeeth(this.teeth.keys());
  }

  /** Bubbles that swell on the mud and pop, so that nobody takes it for a path. */
  addBubbles() {
    const rnd = seeded(47);
    this.bubbles = [];
    for (const [a, b, y] of this.terrain.mud)
      for (let x = a + 26; x < b - 20; x += 38 + rnd() * 46)
        this.bubbles.push({
          x,
          y,
          z: rnd() < 0.5 ? 0.35 + rnd() * 0.3 : -0.3 - rnd() * 0.3,
          size: 9 + rnd() * 9,
          speed: 0.18 + rnd() * 0.22,
          start: rnd(),
        });
    const g = new Cutout(0.3)
      .oval(0, 0, 1, 1, COLORS.bubble, 0)
      .oval(-0.35, -0.5, 0.22, 0.22, COLORS.cream, 0.3, 0.1)
      .geometry();
    this.bubbleMesh = new THREE.InstancedMesh(g, paper, this.bubbles.length);
    this.bubbleMesh.castShadow = true;
    this.bubbleMesh.frustumCulled = false;
    this.group.add(this.bubbleMesh);
  }
  moveBubbles(clock) {
    const m = new THREE.Matrix4();
    this.bubbles.forEach((b, i) => {
      const k = (b.start + clock * b.speed) % 1,
        swell = this.terrain.solid(b.x, b.y + 8) ? Math.sin(Math.min(1, k / 0.9) * 1.57) : 0,
        r = k > 0.9 ? 0 : b.size * swell * S;
      m.makeScale(r, r, b.size * S).setPosition(sx(b.x), sy(b.y) + r * 0.3, b.z);
      this.bubbleMesh.setMatrixAt(i, m);
    });
    this.bubbleMesh.instanceMatrix.needsUpdate = true;
  }

  placeTeeth(indexes) {
    const m = new THREE.Matrix4();
    for (const i of indexes) {
      const { x, y, h, slope } = this.teeth[i],
        on = this.terrain.solid(x, y + 5);
      // Shear the card along the slope, so that the fringe follows the hill
      m.set(
        15 * S,
        0,
        0,
        sx(x),
        -slope * 15 * S,
        h * S,
        0,
        sy(y),
        0,
        0,
        1,
        FRONT + 0.03,
        0,
        0,
        0,
        1,
      );
      if (!on) m.makeScale(0, 0, 0);
      this.fringe.setMatrixAt(i, m);
    }
    this.fringe.instanceMatrix.needsUpdate = true;
  }

  update(clock) {
    this.moveBubbles(clock);
    const changes = this.terrain.changes.splice(0);
    if (changes.length) {
      for (const chunk of this.chunks)
        if (
          changes.some(
            ([a, b, c, d]) => a <= chunk.c1 && c >= chunk.c0 && b <= chunk.r1 && d >= chunk.r0,
          )
        )
          this.rebuild(chunk);
      this.placeTeeth(this.teeth.keys());
    }
    const { bricks } = this.world;
    if (this.bricks.count !== bricks.length) {
      const m = new THREE.Matrix4();
      this.bricks.count = Math.min(400, bricks.length);
      bricks.slice(0, 400).forEach((b, i) => {
        m.makeTranslation(sx(b.x + b.w / 2), sy(b.y + b.h / 2), 0.05);
        this.bricks.setMatrixAt(i, m);
        this.bricks.setColorAt(i, color.set(i % 2 ? COLORS.wood : '#c99762'));
      });
      this.bricks.instanceMatrix.needsUpdate = true;
      if (this.bricks.instanceColor) this.bricks.instanceColor.needsUpdate = true;
    }
  }
}
function surface(t, x, y) {
  for (let d = -26; d <= 26; d += 2) if (t.solid(x, y + d)) return y + d;
  return y;
}
