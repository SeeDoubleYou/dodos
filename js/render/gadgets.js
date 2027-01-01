import * as THREE from 'three';
import { TREBUCHET } from '../config.js';
import { COLORS as C } from './palette.js';
import { Cutout, ghostPaper, paper, pixelGroup } from './paper.js';

const ZIG = [
  [92, 0],
  [70, -20],
  [50, 4],
  [26, -18],
  [2, 8],
  [-22, -18],
  [-46, 6],
  [-68, -16],
  [-92, 2],
];

/** The cracked egg every flock drops out of. */
export function buildEgg([x, y]) {
  const g = pixelGroup(x, y - 196, -0.1),
    dome = [...Array(21)].map((_, i) => {
      const a = Math.PI + (i / 20) * Math.PI;
      return [Math.cos(a) * 92, Math.sin(a) * 104];
    });
  const back = dome.map(([a, b]) => [a * 0.93, b * 0.93]);
  g.add(
    new Cutout(8)
      .strip(
        [
          [0, -100],
          [0, -420],
        ],
        7,
        C.wood2,
        0,
      )
      .poly([...back, [80, 12], [40, -2], [0, 14], [-40, -2], [-80, 12]], '#dcc9ae', -34)
      .poly([...dome, ...ZIG], C.cream, 26)
      .oval(-34, -46, 13, 11, C.red, 34, 3)
      .oval(28, -66, 16, 13, C.gold, 34, 3)
      .oval(50, -28, 10, 9, '#4fae8d', 34, 3)
      .oval(-8, -84, 8, 7, '#8d5fa8', 34, 3)
      .mesh(),
  );
  return g;
}

export function buildHome([x, y]) {
  const g = pixelGroup(x, y, -0.25),
    egg = (k, dx = 0) =>
      `M${-84 * k + dx} 4C${-84 * k + dx} ${-100 * k} ${-44 * k + dx} ${-176 * k} ${dx} ${-176 * k}S${84 * k + dx} ${-100 * k} ${84 * k + dx} 4Z`;
  const c = new Cutout(9)
    .path(egg(1), '#dcc9ae', -34, 10)
    .path(egg(1), C.cream, -10, 26)
    .path('M-34 4V-44C-34 -82 34 -82 34 -44V4Z', C.wood2, 17, 6)
    .path('M-25 4V-42C-25 -70 25 -70 25 -42V4Z', C.gold, 23, 3)
    .oval(0, -118, 17, 17, C.wood2, 17, 5)
    .oval(0, -118, 12, 12, '#8fc7cf', 22, 2)
    .oval(-44, -70, 10, 9, C.red, 17, 3)
    .oval(42, -92, 9, 8, '#4fae8d', 17, 3)
    .oval(-24, -146, 8, 7, C.port, 17, 3)
    .oval(56, -36, 9, 8, C.gold, 17, 3)
    .strip(
      [
        [0, -172],
        [0, -232],
      ],
      6,
      C.wood2,
      0,
    );
  g.add(c.mesh());
  g.flag = new Cutout(4).path('M2 -230L54 -214L2 -196Z', C.red, 2).mesh();
  g.add(g.flag);
  return g;
}

/** Dashed frame around a stretch where teleporters may stand. */
export function buildZone([a, b, y]) {
  const g = pixelGroup(a, y, -0.55),
    w = b - a,
    c = new Cutout(3),
    dash = 20,
    top = -126;
  for (let x = 4; x < w - 12; x += dash * 1.6) c.rect(x, top, dash, 5, C.port, 0);
  for (let yy = top; yy < -20; yy += dash * 1.6)
    for (const x of [0, w - 5]) c.rect(x, yy, 5, dash, C.port, 0);
  g.add(c.mesh());
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(w, -top),
    new THREE.MeshBasicMaterial({
      color: C.port2,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    }),
  );
  sheet.position.set(w / 2, -top / 2, -3);
  g.add(sheet);
  g.sheet = sheet;
  return g;
}

const spiral = (r, turns) =>
  [...Array(44)].map((_, i) => {
    const k = i / 43,
      a = k * turns * Math.PI * 2;
    return [Math.cos(a) * r * k, Math.sin(a) * r * k * 1.3];
  });
export function buildPort(material = paper, exit = false) {
  const g = pixelGroup();
  g.add(
    new Cutout(7)
      .rect(-46, -12, 92, 13, C.wood2, -26, 60)
      .oval(0, -66, 43, 56, exit ? '#2f8f9d' : C.port, -8, 9)
      .oval(0, -66, 31, 43, exit ? '#a5dcd6' : C.port2, 1, 3)
      .mesh(material),
  );
  g.swirl = new Cutout(2).strip(spiral(27, 2.4), 5, exit ? '#2f8f9d' : C.port, 4).mesh(material);
  g.swirl.position.y = 66;
  g.add(g.swirl);
  return g;
}
export function buildTramp(material = paper) {
  const g = pixelGroup();
  g.add(
    new Cutout(6)
      .strip(
        [
          [-38, -34],
          [-46, 0],
        ],
        8,
        C.wood2,
        16,
      )
      .strip(
        [
          [38, -34],
          [46, 0],
        ],
        8,
        C.wood2,
        16,
      )
      .strip(
        [
          [-34, -34],
          [-38, -6],
        ],
        7,
        C.wood2,
        -34,
      )
      .strip(
        [
          [34, -34],
          [38, -6],
        ],
        7,
        C.wood2,
        -34,
      )
      .mesh(material),
  );
  // The bed lies flat, so it is the one part with real depth
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(52, 52, 9, 36), material),
    bed = new THREE.Mesh(new THREE.CylinderGeometry(43, 43, 10, 36), material);
  for (const [m, col] of [
    [ring, C.red],
    [bed, C.cream],
  ]) {
    const c = new THREE.Color(col),
      n = m.geometry.attributes.position.count,
      a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    m.geometry.setAttribute('color', new THREE.BufferAttribute(a, 3));
    m.position.y = 38;
    m.castShadow = m.receiveShadow = true;
    m.scale.z = 0.8;
    g.add(m);
  }
  bed.position.y = 38.6;
  g.bed = bed;
  return g;
}
export function buildTreb(dir, material = paper) {
  const g = pixelGroup(),
    turn = new THREE.Group();
  turn.scale.x = dir;
  g.add(turn);
  const frame = new Cutout(8);
  for (const z of [-38, 30])
    frame
      .strip(
        [
          [-56, -8],
          [0, -116],
        ],
        13,
        C.wood2,
        z,
      )
      .strip(
        [
          [56, -8],
          [0, -116],
        ],
        13,
        C.wood2,
        z,
      )
      .rect(-84, -13, 168, 14, C.wood, z - 2, 12);
  frame.oval(0, -116, 11, 11, C.gold, 39, 4);
  turn.add(frame.mesh(material));
  g.arm = new THREE.Group();
  g.arm.position.y = 116;
  // Long end with the basket, short end with the weight
  g.arm.add(
    new Cutout(9)
      .strip(
        [
          [46, 0],
          [-TREBUCHET.arm, 0],
        ],
        12,
        C.wood,
        -5,
      )
      .rect(28, -8, 52, 50, C.red, -22, 44)
      .strip(
        [
          [30, 17],
          [78, 17],
        ],
        5,
        C.gold,
        22,
        2,
      )
      .mesh(material),
  );
  // The basket hangs from the arm, so that it stays level while somebody climbs in
  g.basket = new THREE.Group();
  g.basket.position.x = -TREBUCHET.arm;
  g.basket.add(
    new Cutout(5)
      .path('M-34 -18L34 -18L25 12C14 21 -14 21 -25 12Z', C.wood2, -20, 40)
      .rect(-36, -21, 72, 8, C.gold, -22, 44)
      .mesh(material),
  );
  g.arm.add(g.basket);
  turn.add(g.arm);
  return g;
}
export function poseTreb(g, { angle, tilt }) {
  g.arm.rotation.z = angle;
  g.basket.rotation.z = tilt - angle;
}
/** Shows where the dodos of a trebuchet will land. */
export function buildTarget() {
  const g = pixelGroup(0, 0, 0.7);
  g.add(
    new Cutout(4)
      .oval(0, 0, 40, 40, C.cream, 0, 4)
      .oval(0, 0, 33, 33, C.red, 4, 2)
      .oval(0, 0, 21, 21, C.cream, 6, 2)
      .oval(0, 0, 10, 10, C.red, 8, 2)
      .mesh(),
  );
  return g;
}
export const ghosts = {
  port: () => buildPort(ghostPaper),
  tramp: () => buildTramp(ghostPaper),
  treb: () => buildTreb(1, ghostPaper),
};
