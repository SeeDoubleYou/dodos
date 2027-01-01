import * as THREE from 'three';
import { LEVEL_HEIGHT } from '../levels.js';
import { $, clamp, lerp } from '../utils.js';
import { S, sy } from './paper.js';

export const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

export const scene = new THREE.Scene();
scene.background = new THREE.Color();

const VIEW_HEIGHT = LEVEL_HEIGHT * 1.09, // pixels of the level that fit on screen
  TILT = 0.17; // a gentle look from above, so that thickness is visible
export const camera = new THREE.PerspectiveCamera(17, 1, 2, 900);
const distance = (VIEW_HEIGHT * S) / 2 / Math.tan((camera.fov * Math.PI) / 360);

const ambient = new THREE.AmbientLight(),
  sun = new THREE.DirectionalLight();
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.normalBias = 0.012;
sun.shadow.radius = 2.5;
scene.add(ambient, sun, sun.target);

export function setTheme({ sky, light: [shade, low, shine, high] }) {
  scene.background.set(sky);
  ambient.color.set(shade);
  ambient.intensity = low;
  sun.color.set(shine);
  sun.intensity = high;
}

/** `overview` goes from 0, the normal view, to 1, the whole level. */
export const view = { x: 800, target: 800, width: 1600, levelWidth: 1600, overview: 0 };

export function resize() {
  const w = innerWidth,
    h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * quality.scale);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  view.width = VIEW_HEIGHT * camera.aspect;
  fitShadow(1);
}
let shadowZoom = 0;
function fitShadow(zoom) {
  shadowZoom = zoom;
  const half = Math.max(6, (view.width * zoom * S) / 2 + 1.5);
  Object.assign(sun.shadow.camera, {
    left: -half,
    right: half,
    top: 7,
    bottom: -7,
    near: 1,
    far: 40,
  });
  sun.shadow.camera.updateProjectionMatrix();
}
/** Part of the screen height that the toolbar covers. On a phone that is a lot. */
let toolbar = 0;
new ResizeObserver(() => (toolbar = $('hud').offsetHeight / innerHeight)).observe($('hud'));

export const quality = { scale: 1 };

const limit = (x) =>
  view.width >= view.levelWidth
    ? view.levelWidth / 2
    : clamp(x, view.width / 2, view.levelWidth - view.width / 2);
export function scrollTo(x, now = false) {
  view.target = limit(x);
  if (now) view.x = view.target;
}
export const scrollBy = (dx) => scrollTo(view.target + dx);

export function moveCamera(dt) {
  view.target = limit(view.target);
  view.x = lerp(view.x, view.target, 1 - Math.exp(-dt * 9));
  const full = Math.max(1, (view.levelWidth + 100) / view.width),
    zoom = full ** view.overview,
    k = full > 1 ? (zoom - 1) / (full - 1) : 0,
    far = LEVEL_HEIGHT / 2 + (toolbar / 2) * VIEW_HEIGHT * full, // in the middle of what is left above the toolbar
    near = LEVEL_HEIGHT * 0.535 + Math.max(0, toolbar - 0.15) * VIEW_HEIGHT, // or the ground hides
    x = lerp(view.x, view.levelWidth / 2, k) * S,
    y = sy(lerp(near, far, k)),
    away = distance * zoom;
  if (zoom !== shadowZoom) fitShadow(zoom);
  camera.position.set(x, y + Math.sin(TILT) * away, Math.cos(TILT) * away);
  camera.lookAt(x, y, 0);
  sun.position.set(x - 4.5, y + 9, 13);
  sun.target.position.set(x, y, 0);
}

/** The part of the plane at depth `z` that fits on screen, in scene units. */
export function visibleArea(z) {
  const k = 1 - z / (Math.cos(TILT) * distance),
    height = VIEW_HEIGHT * S * k,
    centre = sy(LEVEL_HEIGHT * 0.535) + Math.tan(TILT) * z;
  return { x: view.x * S, bottom: centre - height / 2, width: height * camera.aspect, height };
}

const ray = new THREE.Raycaster(),
  plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
  hit = new THREE.Vector3();
/** Screen position to level pixels, on the plane where the dodos walk. */
export function toLevel(clientX, clientY) {
  ray.setFromCamera(
    new THREE.Vector2((clientX / innerWidth) * 2 - 1, 1 - (clientY / innerHeight) * 2),
    camera,
  );
  ray.ray.intersectPlane(plane, hit);
  return [hit.x / S, -hit.y / S];
}
export function toScreen(x, y) {
  hit.set(x * S, -y * S, 0).project(camera);
  return [((hit.x + 1) / 2) * innerWidth, ((1 - hit.y) / 2) * innerHeight];
}
