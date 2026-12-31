import * as THREE from 'three';
import { calm, clamp, lerp } from '../utils.js';
import { DodoView } from './dodo.js';
import { COLORS } from './palette.js';
import { Cutout, ellipsePoints, pixelGroup } from './paper.js';
import { camera, scene, visibleArea } from './stage.js';

/** The enormous dodo on the title screen. It watches the pointer, and squawks when poked. */
const DEPTH = 2.6,
  SIZE = 1.08, // width and height of a dodo in scene units
  HEIGHT = 1.12,
  SQUAWK = 1.3;
const root = new THREE.Group(),
  dodo = new DodoView(0),
  mound = pixelGroup(0, 0, -0.1);
mound.add(
  new Cutout(12)
    .poly(ellipsePoints(0, 74, 150, 80, 60, 0.012), COLORS.grassTop, -14)
    .poly(ellipsePoints(0, 84, 156, 80, 60, 0.012), COLORS.grass, 0)
    .mesh(),
);
root.add(mound, dodo.root);
root.visible = false;
scene.add(root);

const look = { x: -1, y: 0 }, // where the pointer is, seen from the dodo, -1 to 1
  ray = new THREE.Raycaster();
let pointer = null,
  clock = 0,
  squawking = 0;

const toClip = (x, y) => new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2);

export const mascotLook = (clientX, clientY) => (pointer = toClip(clientX, clientY));

function followPointer() {
  if (!pointer) return;
  const head = root.localToWorld(new THREE.Vector3(0, HEIGHT * 0.75, 0)).project(camera);
  look.x = clamp((pointer.x - head.x) * 1.6, -1, 1);
  look.y = clamp((pointer.y - head.y) * 1.6, -1, 1);
}

/** Poke the dodo. Returns whether the pointer hit it. */
export function pokeMascot(clientX, clientY) {
  if (!root.visible) return false;
  ray.setFromCamera(toClip(clientX, clientY), camera);
  if (!ray.intersectObject(dodo.root, true).length) return false;
  squawking = SQUAWK;
  return true;
}

/** Beside the menu on wide screens, below it on tall ones. */
function layout() {
  const { x, bottom, width, height } = visibleArea(DEPTH),
    tall = width < height * 0.95,
    size = tall
      ? Math.min((width * 0.8) / SIZE, (height * 0.4) / HEIGHT)
      : Math.min((width * 0.46) / SIZE, (height * 0.84) / HEIGHT);
  root.position.set(x + (tall ? 0 : width * 0.25), bottom + height * 0.07, DEPTH);
  root.scale.setScalar(size);
}

export function updateMascot(visible, dt) {
  root.visible = visible;
  if (!visible) return void (squawking = 0);
  clock += dt;
  squawking = Math.max(0, squawking - dt);
  layout();
  const { p, headPivot, turn } = dodo,
    loud = squawking > 0;
  dodo.pose(
    { id: 0, x: 0, y: 0, dir: -1, state: 'walk', waiting: true, fuse: loud ? 1 : undefined },
    clock,
    dt,
  );
  if (loud) {
    dodo.root.position.y += Math.abs(Math.sin(squawking * 9)) * (calm ? 0 : 0.07);
    return;
  }
  followPointer();
  // It faces left, so left on screen is forward for the puppet
  const ahead = -look.x * 5,
    up = look.y * (look.y > 0 ? 3 : 5),
    blink = clock % 4.3 < 0.14;
  p.pupil.position.x = p.eye.position.x + ahead;
  p.pupil.position.y = p.eye.position.y + up;
  // The far eye has plans of its own
  p.eyeFar.rotation.z = calm ? 0.6 : clock * 0.9;
  p.lid.scale.y = lerp(p.lid.scale.y, blink ? 1.7 : 0.75, 0.5);
  p.lid.position.y = p.eye.position.y + (blink ? 0 : Math.max(0, look.y) * 6);
  if (calm) return;
  const breath = Math.sin(clock * 2.1);
  headPivot.rotation.z = Math.sin(clock * 0.8) * 0.09 + look.y * 0.08;
  headPivot.position.y += breath * 1.4;
  p.beakLow.rotation.z = -0.12 - Math.max(0, Math.sin(clock * 1.3)) * 0.22;
  p.wing.rotation.z = breath * 0.06;
  turn.rotation.z = Math.sin(clock * 1.05) * 0.025;
}
