import { RELEASE_EVERY, STEP } from '../config.js';
import { LEVEL_HEIGHT, SEA } from '../levels.js';
import { stepDodo } from './dodo.js';
import { stepGadgets } from './gadgets.js';
import { Terrain } from './terrain.js';

/** Everything about one running level. Plain data without DOM or graphics, so tests can run it. */
export function createWorld(level) {
  return {
    level,
    terrain: new Terrain(level, LEVEL_HEIGHT),
    sea: SEA,
    dodos: [],
    bricks: [],
    ports: [], // { x, y, pair, exit, uses }
    rejects: [], // teleporters that rough ground is getting rid of
    trebs: [],
    tramps: [],
    tools: { ...level.tools },
    time: level.time,
    clock: 0,
    nextRelease: 1.2,
    released: 0,
    home: 0,
    lost: 0,
    nuked: false,
    events: [], // things that happened, for sound and effects
  };
}

export const emit = (world, type, x, y, extra) => world.events.push({ type, x, y, ...extra });

export function solid(world, x, y) {
  return (
    world.terrain.solid(x, y) ||
    world.bricks.some((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)
  );
}

/** Highest standing place at or below y, or null. */
export function groundBelow(world, x, y, reach = 200) {
  for (let d = 0; d <= reach; d++)
    if (solid(world, x, y + d) && !solid(world, x, y + d - 2)) return y + d;
  return null;
}

export const isActive = (d) => !['home', 'splat', 'drown', 'pop'].includes(d.state);

function release(world) {
  const [x, y] = world.level.start;
  const dodo = {
    id: world.released++,
    x,
    y: y - 150,
    dir: 1,
    state: 'air',
    mode: 'fall',
    vx: 0,
    vy: 0,
    from: y, // the drop out of the egg itself never hurts
    umbrella: false,
    timer: 0,
    cooldown: 0,
  };
  world.dodos.push(dodo);
  emit(world, 'spawn', dodo.x, dodo.y, { id: dodo.id });
}

export function stepWorld(world, dt = STEP) {
  world.clock += dt;
  world.time = Math.max(0, world.time - dt);
  if (
    !world.nuked &&
    world.released < world.level.count &&
    world.clock >= world.nextRelease &&
    world.time > 0
  ) {
    release(world);
    world.nextRelease = world.clock + (world.level.every ?? RELEASE_EVERY);
  }
  stepGadgets(world, dt);
  for (const dodo of world.dodos) stepDodo(world, dodo, dt);
}

/** Nobody walks any more: only blockers are left, and they will wait forever. */
export const onlyBlockers = (world) => {
  const left = world.dodos.filter(isActive);
  return (
    world.released === world.level.count &&
    left.length > 0 &&
    left.every((d) => d.state === 'block')
  );
};

/** 'won', 'lost' or null while dodos are still on their way. */
export function outcome(world) {
  const { count, need } = world.level,
    allOut = (world.nuked || world.released === count) && !world.dodos.some(isActive);
  if (!allOut && world.time > 0) return null;
  return world.home >= need ? 'won' : 'lost';
}
