import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { seeded } from '../utils.js';

/** World pixels to scene units. Pixels grow downward, the scene grows upward. */
export const S = 0.01;
export const sx = (x) => x * S,
  sy = (y) => -y * S;

function grainTexture() {
  const size = 256,
    c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d'),
    img = g.createImageData(size, size),
    rnd = seeded(11);
  for (let i = 0; i < size * size; i++) {
    const v = 255 - rnd() ** 2 * 26;
    img.data.set([v, v, v, 255], i * 4);
  }
  g.putImageData(img, 0, 0);
  // A few fibers, as in real craft paper
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = `rgba(${i % 2 ? '255,255,255' : '120,90,80'},.16)`;
    g.beginPath();
    const x = rnd() * size,
      y = rnd() * size;
    g.moveTo(x, y);
    g.lineTo(x + rnd() * 14 - 7, y + rnd() * 14 - 7);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(1 / 256, 1 / 256); // geometry UVs are in pixels
  return t;
}
const grain = grainTexture();
/** One matte material for all cards. Colors live in the vertices. */
export const paper = new THREE.MeshLambertMaterial({
  vertexColors: true,
  map: grain,
  side: THREE.DoubleSide,
});
/** Paper that shines by itself: stars, the moon and lit doors. */
export const glowing = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
export const ghostPaper = paper.clone();
Object.assign(ghostPaper, { transparent: true, opacity: 0.6 });

export function tint(geometry, color) {
  const c = new THREE.Color(color),
    n = geometry.attributes.position.count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geometry;
}

const loader = new SVGLoader();
function pathShapes(d) {
  const { paths } = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`);
  return paths.flatMap((p) =>
    SVGLoader.createShapes(p).map(
      (s) => new THREE.Shape(s.getPoints(10).map((v) => new THREE.Vector2(v.x, -v.y))),
    ),
  );
}
const polygon = (points) => [new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, -y)))];

/** Points around a slightly irregular, hand-cut ellipse. */
export function ellipsePoints(
  x,
  y,
  rx,
  ry,
  n = 28,
  wobble = 0.018,
  rnd = seeded(5 + Math.round(rx)),
) {
  return [...Array(n)].map((_, i) => {
    const a = (i / n) * Math.PI * 2,
      k = 1 + (rnd() - 0.5) * wobble * 2;
    return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k];
  });
}

/** A strip of even width along points, with rounded ends. */
export function stripPoints(points, width) {
  const r = width / 2,
    left = [],
    right = [];
  points.forEach(([x, y], i) => {
    const a = points[Math.max(0, i - 1)],
      b = points[Math.min(points.length - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      nx = (-(b[1] - a[1]) / l) * r,
      ny = ((b[0] - a[0]) / l) * r;
    left.push([x + nx, y + ny]);
    right.unshift([x - nx, y - ny]);
  });
  const cap = ([x, y], from) =>
    [1, 2, 3, 4].map((k) => [
      x + Math.cos(from - (k * Math.PI) / 5) * r,
      y + Math.sin(from - (k * Math.PI) / 5) * r,
    ]);
  const end = points.at(-1),
    start = points[0],
    angle = ([x, y], [cx, cy]) => Math.atan2(y - cy, x - cx);
  return [
    ...left,
    ...cap(end, angle(left.at(-1), end)),
    ...right,
    ...cap(start, angle(right.at(-1), start)),
  ];
}

/** Collects cut-out shapes in pixel units and glues them into one mesh. */
export class Cutout {
  constructor(thickness = 3.5) {
    this.thickness = thickness;
    this.parts = [];
  }
  add(shapes, color, z, thickness = this.thickness) {
    const g = new THREE.ExtrudeGeometry(shapes, {
      depth: thickness,
      bevelEnabled: false,
      curveSegments: 8,
    });
    g.translate(0, 0, z);
    this.parts.push(tint(g, color));
    return this;
  }
  path(d, color, z, t) {
    return this.add(pathShapes(d), color, z, t);
  }
  poly(points, color, z, t) {
    return this.add(polygon(points), color, z, t);
  }
  oval(x, y, rx, ry, color, z, t) {
    return this.poly(ellipsePoints(x, y, rx, ry), color, z, t);
  }
  strip(points, width, color, z, t) {
    return this.poly(stripPoints(points, width), color, z, t);
  }
  rect(x, y, w, h, color, z, t) {
    return this.poly(
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ],
      color,
      z,
      t,
    );
  }
  geometry() {
    return mergeGeometries(this.parts);
  }
  mesh(material = paper) {
    const m = new THREE.Mesh(this.geometry(), material);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}
/** A group that works in pixel units at a pixel position. */
export function pixelGroup(x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.scale.setScalar(S);
  g.position.set(sx(x), sy(y), z);
  return g;
}
