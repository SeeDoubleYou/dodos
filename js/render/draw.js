import * as THREE from 'three';
import {
  BOUNCE_HEIGHT,
  BOUNCE_SPEED,
  GRAVITY,
  REJECT_TIME,
  TARGET,
  TRAMPOLINE,
  TREBUCHET,
} from '../config.js';
import { trebuchetPose } from '../game/gadgets.js';
import { Backdrop } from './backdrop.js';
import { DodoView } from './dodo.js';
import {
  buildEgg,
  buildHome,
  buildPort,
  buildTarget,
  buildTramp,
  buildTreb,
  ghosts,
  poseTreb,
} from './gadgets.js';
import { COLORS, THEMES } from './palette.js';
import { Cutout, S, pixelGroup, sx, sy } from './paper.js';
import { scraps, updateScraps } from './particles.js';
import { camera, moveCamera, renderer, scene, scrollTo, setTheme, view } from './stage.js';
import { TerrainView } from './terrain.js';

let current = null; // scene objects of the level on screen
let clock = 0;
scene.add(scraps);

const DOTS = 26;
const dots = new THREE.InstancedMesh(
  new THREE.CircleGeometry(0.045, 12),
  new THREE.MeshBasicMaterial({ color: COLORS.cream }),
  DOTS,
);
dots.frustumCulled = false;
dots.visible = false;
const marker = pixelGroup(0, 0, 0.8);
marker.add(
  new Cutout(5)
    .path('M-15 -22L15 -22L0 0Z', COLORS.red, 0)
    .path('M-9 -19L9 -19L0 -7Z', COLORS.gold, 5, 2)
    .mesh(),
);
const target = buildTarget();
target.visible = marker.visible = false;
scene.add(dots, marker, target);

function dispose(root) {
  root.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    if (o.isMesh && !o.userData.shared) o.geometry.dispose();
    o.material?.map?.isCanvasTexture &&
      o.material.map.image.width > 256 &&
      o.material.map.dispose();
  });
}

/** Build the scene for a new world and drop the previous one. */
export function showWorld(world) {
  if (current) {
    scene.remove(current.root);
    current.dodos.forEach((v) => v.root.removeFromParent());
    dispose(current.root);
  }
  const theme = THEMES[world.level.theme],
    root = new THREE.Group(),
    terrain = new TerrainView(world),
    backdrop = new Backdrop(world, theme),
    home = buildHome(world.level.home, !!theme.moon);
  root.add(backdrop.group, terrain.group, buildEgg(world.level.start), home);
  setTheme(theme);
  scene.add(root);
  current = {
    world,
    root,
    terrain,
    backdrop,
    home,
    dodos: new Map(),
    gadgets: new Map(),
    ghost: {},
  };
  view.levelWidth = world.level.w;
  scrollTo(world.level.start[0] + view.width * 0.3, true);
}

function gadget(item, build) {
  let v = current.gadgets.get(item);
  if (!v) {
    v = build();
    v.position.set(sx(item.x), sy(item.y), 0);
    current.gadgets.set(item, v);
    current.root.add(v);
  }
  return v;
}
/** How each kind of rough ground gets rid of a teleporter, for k from 0 to 1. */
const REJECT = {
  // It shrinks on the way, or it would come out below thin ground
  mud: (k) => ({ dy: 70 * k * k, turn: Math.sin(k * 9) * 0.12 + k * 0.3, size: 1 - 0.5 * k * k }),
  ice: (k) => ({ dx: 420 * k * k, turn: -1.25 * Math.min(1, k * 2.2), size: 1 - k ** 5 }),
  // A puncture: it zigzags away like a balloon
  brambles: (k) => ({
    dx: Math.sin(k * 15) * 90 * k,
    dy: -260 * k ** 1.5,
    turn: Math.sin(k * 21) * 1.2 * k,
    size: 1 - 0.85 * k,
  }),
  mushrooms: (k) => ({
    dx: -190 * k,
    dy: -150 * Math.abs(Math.sin(k * 3 * Math.PI)) * (1 - k * 0.6),
    turn: k * 7,
    size: 1 - k ** 4,
  }),
};
function drawGadgets(world, dt) {
  for (const p of world.ports) {
    const v = gadget(p, () => buildPort(undefined, p.exit)),
      live = p.exit || (p.pair && p.uses > 0);
    v.position.z = -0.3;
    v.swirl.rotation.z += dt * (live ? 3 : 0);
    v.scale.setScalar(S * (live || !p.pair ? 1 : 0.85));
  }
  for (const p of world.rejects) {
    const v = gadget(p, () => buildPort(undefined, p.exit)),
      k = Math.min(1, p.t / REJECT_TIME),
      { dx = 0, dy = 0, turn = 0, size = 1 } = REJECT[p.kind](k);
    v.visible = k < 1;
    v.scale.setScalar(S * size);
    v.position.set(sx(p.x + dx), sy(p.y + dy), -0.3);
    v.rotation.z = turn;
  }
  for (const t of world.tramps) {
    const v = gadget(t, () => buildTramp());
    v.position.z = 0.1;
    v.bed.position.y = 38.6 - Math.sin(t.squash * 9) * t.squash * 14;
  }
  for (const t of world.trebs) {
    const v = gadget(t, () => buildTreb(t.shot.dir));
    v.position.z = -0.1;
    poseTreb(v, trebuchetPose(t));
  }
}

function drawDots(path) {
  dots.visible = !!path;
  if (!path) return;
  const m = new THREE.Matrix4();
  for (let i = 0; i < DOTS; i++) {
    const t = ((i + 0.5) / DOTS) * path.time;
    m.makeTranslation(
      sx(path.ox + path.vx * t),
      sy(path.oy + path.vy * t + (GRAVITY * t * t) / 2),
      0.5,
    );
    dots.setMatrixAt(i, m);
  }
  dots.instanceMatrix.needsUpdate = true;
}

/** The see-through gadget under the pointer, and the path dodos would take. */
function drawPreview(preview) {
  for (const k in current.ghost) current.ghost[k].visible = false;
  target.visible = !!preview?.target;
  if (target.visible)
    target.position.set(sx(preview.target[0]), sy(preview.target[1] - TARGET), 0.7);
  if (!preview || !ghosts[preview.tool]) return drawDots(null);
  const { tool, spot, shot } = preview,
    g = (current.ghost[tool] ??= ghosts[tool]());
  if (!g.parent) current.root.add(g);
  g.visible = true;
  g.position.set(sx(spot.x), sy(spot.y), 0);
  g.scale.setScalar(S * (spot.ok ? 1 : 0.7));
  if (tool === 'treb') {
    g.children[0].scale.x = shot?.dir ?? 1;
    poseTreb(g, { angle: TREBUCHET.rest, tilt: 0 });
  }
  if (tool === 'tramp' && spot.ok) {
    const vy = -Math.sqrt(2 * GRAVITY * BOUNCE_HEIGHT);
    return drawDots({ ox: spot.x, oy: spot.y - TRAMPOLINE.h, vx: BOUNCE_SPEED, vy, time: 1.45 });
  }
  drawDots(spot.ok ? shot : null);
}

/** Draw one frame. `ui` tells what the pointer is doing: { tool, hover, preview }. */
export function draw(dt, ui = {}) {
  if (!current) return;
  const { world } = current;
  clock += dt;
  moveCamera(dt || 0.016);
  current.terrain.update(clock);
  current.backdrop.update(clock, view.x);
  current.home.flag.rotation.y = Math.sin(clock * 3) * 0.35;
  for (const d of world.dodos) {
    let v = current.dodos.get(d.id);
    if (!v) {
      v = new DodoView(d.id);
      v.root.traverse((o) => (o.userData.shared = true));
      current.dodos.set(d.id, v);
      scene.add(v.root);
    }
    v.pose(d, clock, dt);
  }
  drawGadgets(world, dt);
  drawPreview(ui.preview);
  marker.visible = !!ui.hover;
  if (ui.hover)
    marker.position.set(
      sx(ui.hover.x),
      sy(
        ui.hover.y -
          (current.dodos.get(ui.hover.id)?.height ?? 100) -
          22 -
          Math.abs(Math.sin(clock * 6)) * 8,
      ),
      0.8,
    );
  updateScraps(dt);
  renderer.render(scene, camera);
}
