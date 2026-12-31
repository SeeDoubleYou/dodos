import * as THREE from 'three';
import { calm, rand } from '../utils.js';
import { paper, S, sx, sy, tint } from './paper.js';

/** Paper scraps: feathers, crumbs and confetti. */
const MAX = 500;
const shape = new THREE.Shape(
  [
    [-0.5, 0],
    [-0.1, 0.24],
    [0.5, 0.06],
    [0.1, -0.22],
  ].map((p) => new THREE.Vector2(...p)),
);
export const scraps = new THREE.InstancedMesh(
  tint(new THREE.ShapeGeometry(shape), '#ffffff'),
  paper,
  MAX,
);
scraps.frustumCulled = false;
scraps.castShadow = true;
const list = [...Array(MAX)].map(() => ({ life: 0 })),
  matrix = new THREE.Matrix4(),
  turn = new THREE.Quaternion(),
  euler = new THREE.Euler(),
  at = new THREE.Vector3(),
  size = new THREE.Vector3(),
  color = new THREE.Color();
let next = 0;

export function burst(
  x,
  y,
  colors,
  { n = 14, speed = 220, up = 160, life = 1.1, size: s = 15, gravity = 500 } = {},
) {
  if (calm) n = Math.ceil(n / 3);
  for (let i = 0; i < n; i++) {
    const p = list[next],
      a = rand(Math.PI * 2),
      v = rand(speed);
    Object.assign(p, {
      x,
      y,
      z: rand(0.1, 0.9),
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - up,
      spin: rand(-9, 9),
      angle: rand(6),
      life: life * rand(0.6, 1.2),
      size: s * rand(0.6, 1.3),
      gravity,
    });
    scraps.setColorAt(next, color.set(colors[i % colors.length]));
    next = (next + 1) % MAX;
  }
  scraps.instanceColor.needsUpdate = true;
}
for (let i = 0; i < MAX; i++) scraps.setColorAt(i, color.set('#fff'));

export function updateScraps(dt) {
  list.forEach((p, i) => {
    p.life -= dt;
    if (p.life > 0) {
      p.vy += p.gravity * dt;
      p.vx *= 1 - dt * 1.5;
      p.vy *= 1 - dt * 1.5;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      size.setScalar(p.size * S * Math.min(1, p.life * 4));
    } else size.setScalar(0);
    turn.setFromEuler(euler.set(p.angle * 0.7 || 0, p.angle || 0, p.angle * 1.3 || 0));
    matrix.compose(at.set(sx(p.x ?? 0), sy(p.y ?? 0), p.z ?? 0), turn, size);
    scraps.setMatrixAt(i, matrix);
  });
  scraps.instanceMatrix.needsUpdate = true;
}
