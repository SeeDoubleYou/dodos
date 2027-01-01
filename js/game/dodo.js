import * as C from '../config.js';
import { boardTrebuchet, bounceOn, enterPortal } from './gadgets.js';
import { emit, isActive, solid } from './world.js';

const GROUND_JOBS = ['walk', 'dig', 'bash', 'build', 'block', 'mine'];

export function setState(dodo, state) {
  dodo.state = state;
  dodo.timer = 0;
}

export function startAir(dodo, mode, vx, vy, from) {
  setState(dodo, 'air');
  Object.assign(dodo, { mode, vx, vy, from });
}

const bashable = (world, dodo) => {
  for (let d = 10; d <= 70; d += 6)
    if ([8, 34, 60].some((h) => world.terrain.solid(dodo.x + dodo.dir * d, dodo.y - h)))
      return !steelAhead(world, dodo);
  return false;
};
const steelAhead = (world, dodo) =>
  world.terrain.isSteel(dodo.x + dodo.dir * C.TUNNEL_RADIUS, dodo.y - 34, 2) &&
  world.terrain.solid(dodo.x + dodo.dir * C.TUNNEL_RADIUS, dodo.y - 34);

const steelBelow = (world, dodo) =>
  world.terrain.isSteel(dodo.x, dodo.y + 6, 2) ||
  (world.terrain.isSteel(dodo.x + dodo.dir * C.TUNNEL_RADIUS, dodo.y - 20, 2) &&
    world.terrain.solid(dodo.x + dodo.dir * C.TUNNEL_RADIUS, dodo.y - 20));

/** Whether a tool would do something for this dodo right now. */
export function canAssign(world, dodo, tool) {
  if (dodo.state === 'block' && tool === 'block') return true; // lets the crowd go again
  if (!world.tools[tool]) return false;
  if (['float', 'climb', 'bomb'].includes(tool)) {
    if (!isActive(dodo) || ['port', 'arrive'].includes(dodo.state)) return false;
    return { float: !dodo.umbrella, climb: !dodo.climber, bomb: dodo.fuse === undefined }[tool];
  }
  if (!GROUND_JOBS.includes(dodo.state) || dodo.state === tool) return false;
  if (tool === 'bash') return bashable(world, dodo);
  if (tool === 'mine') return !steelBelow(world, dodo);
  if (tool === 'dig') return !world.terrain.isSteel(dodo.x, dodo.y + 6, 2);
  return ['build', 'block'].includes(tool);
}

/** Everybody still around goes out with a bang, one after the other. */
export function nuke(world) {
  if (world.nuked) return;
  world.nuked = true;
  world.dodos
    .filter(isActive)
    .forEach((d, i) => (d.fuse = Math.min(d.fuse ?? Infinity, C.NUKE.fuse + i * C.NUKE.apart)));
  emit(world, 'nuke', 0, 0);
}

function pop(world, dodo) {
  lose(world, dodo, 'pop');
  if (!dodo.bomber) return world.terrain.carve(dodo.x, dodo.y - 24, C.NUKE.crater);
  const { crater } = C.BOMB;
  // Mostly upward, so that the others can walk through what is left
  world.terrain.carve(dodo.x, dodo.y - 44, crater);
  world.bricks = world.bricks.filter(
    (b) => Math.hypot(b.x + b.w / 2 - dodo.x, b.y - dodo.y + 44) > crater,
  );
}

export function assign(world, dodo, tool) {
  if (!canAssign(world, dodo, tool)) {
    emit(world, 'nope', dodo.x, dodo.y);
    return false;
  }
  if (dodo.state === 'block' && tool === 'block') {
    setState(dodo, 'walk');
    emit(world, 'release', dodo.x, dodo.y, { id: dodo.id });
    return true;
  }
  world.tools[tool]--;
  if (tool === 'float') dodo.umbrella = true;
  else if (tool === 'climb') dodo.climber = true;
  else if (tool === 'bomb') Object.assign(dodo, { bomber: true, fuse: C.BOMB.fuse });
  else {
    setState(dodo, tool);
    dodo.bricks = 0;
  }
  emit(world, 'assign', dodo.x, dodo.y, { tool, id: dodo.id });
  return true;
}

function lose(world, dodo, how) {
  setState(dodo, how);
  world.lost++;
  emit(world, how, dodo.x, dodo.y, { id: dodo.id });
}

function fallOff(dodo) {
  startAir(dodo, 'fall', 0, 0, dodo.y);
}

function walk(world, dodo, dt) {
  if (dodo.waiting) return;
  const nx = dodo.x + dodo.dir * C.WALK_SPEED * dt;
  const blocked = world.dodos.some(
    (b) =>
      b.state === 'block' &&
      b !== dodo &&
      Math.abs(b.y - dodo.y) < 50 &&
      (b.x - nx) * dodo.dir > 0 &&
      Math.abs(b.x - nx) < 40,
  );
  let climb = 0;
  while (climb <= C.CLIMB && solid(world, nx, dodo.y - climb - 1)) climb++;
  const cliff = world.terrain.solid(nx + dodo.dir * 10, dodo.y - C.CLIMB - 8);
  if (blocked || cliff || climb > C.CLIMB) {
    if (!blocked && dodo.climber) {
      dodo.over = 0;
      return setState(dodo, 'climb');
    }
    dodo.dir *= -1;
    return;
  }
  dodo.x = nx;
  dodo.y -= climb;
  if (!climb) {
    let drop = 0;
    while (drop <= C.STEP_DOWN && !solid(world, nx, dodo.y + drop)) drop++;
    if (drop > C.STEP_DOWN) return fallOff(dodo);
    dodo.y += drop;
  }
  const [hx, hy] = world.level.home;
  if (Math.abs(dodo.x - hx) < 10 && Math.abs(dodo.y - hy) < 30) {
    setState(dodo, 'home');
    world.home++;
    emit(world, 'home', dodo.x, dodo.y, { id: dodo.id });
    return;
  }
  if (dodo.cooldown <= 0) enterPortal(world, dodo) || boardTrebuchet(world, dodo);
}

function land(world, dodo) {
  const drop = dodo.y - dodo.from;
  if (drop > C.SAFE_FALL && !dodo.floating) return lose(world, dodo, 'splat');
  emit(world, dodo.mode === 'fall' && drop < 60 ? 'step' : 'land', dodo.x, dodo.y);
  dodo.floating = false;
  setState(dodo, 'walk');
}

function fly(world, dodo, dt) {
  dodo.vy += C.GRAVITY * dt;
  dodo.floating = dodo.umbrella && dodo.vy > C.FLOAT_SPEED && (dodo.floating || dodo.timer > 0.25);
  if (dodo.floating) {
    dodo.vy = C.FLOAT_SPEED;
    dodo.vx *= 1 - dt;
  }
  // Small steps, so that nobody falls through thin ground
  const steps = Math.ceil((Math.hypot(dodo.vx, dodo.vy) * dt) / 4) || 1;
  for (let i = 0; i < steps; i++) {
    const nx = dodo.x + (dodo.vx * dt) / steps,
      ny = dodo.y + (dodo.vy * dt) / steps;
    const wall = dodo.vx && solid(world, nx + Math.sign(dodo.vx) * 8, dodo.y - 30);
    if (wall) {
      dodo.vx *= -0.3;
      dodo.dir = Math.sign(dodo.vx) || dodo.dir;
      emit(world, 'bonk', dodo.x, dodo.y);
    } else dodo.x = nx;
    if (dodo.vy < 0 && dodo.mode !== 'fall' && world.terrain.solid(dodo.x, ny - 70)) {
      dodo.vy = 0;
      emit(world, 'bonk', dodo.x, dodo.y);
      break;
    }
    if (dodo.vy > 0) {
      if (bounceOn(world, dodo, ny)) return;
      if (ny > world.sea) return lose(world, dodo, 'drown');
      if (solid(world, dodo.x, ny)) {
        // Rise out of the ground when landing on a slope
        let up = 0;
        while (up < 40 && solid(world, dodo.x, ny - up - 1)) up++;
        dodo.y = ny - up;
        return land(world, dodo);
      }
    }
    dodo.y = ny;
  }
}

function dig(world, dodo, dt) {
  if (world.terrain.isSteel(dodo.x, dodo.y + 6, 2)) return setState(dodo, 'walk');
  dodo.y += C.DIG_SPEED * dt;
  world.terrain.carve(dodo.x, dodo.y - C.TUNNEL_RADIUS + 8, C.TUNNEL_RADIUS);
  world.bricks = world.bricks.filter(
    (b) => !(b.x < dodo.x + 30 && b.x + b.w > dodo.x - 30 && Math.abs(b.y - dodo.y) < 12),
  );
  if (beat(dodo, dt, 0.32)) emit(world, 'dig', dodo.x, dodo.y);
  if (!solid(world, dodo.x, dodo.y + 14) && !solid(world, dodo.x, dodo.y + 22)) {
    // Knock out the last thin crust, so that nobody gets stuck on it
    world.terrain.carve(dodo.x, dodo.y - C.TUNNEL_RADIUS + 26, C.TUNNEL_RADIUS);
    fallOff(dodo);
  }
}

function bash(world, dodo, dt) {
  if (steelAhead(world, dodo)) return setState(dodo, 'walk');
  world.terrain.carve(dodo.x + dodo.dir * 18, dodo.y - C.TUNNEL_RADIUS - 1, C.TUNNEL_RADIUS);
  const nx = dodo.x + dodo.dir * C.BASH_SPEED * dt;
  if (!solid(world, nx, dodo.y + 8)) return fallOff(dodo);
  dodo.x = nx;
  if (beat(dodo, dt, 0.32)) emit(world, 'dig', dodo.x + dodo.dir * 40, dodo.y - 30);
  // Done when there is nothing left within reach
  if (dodo.timer > 0.5 && !bashable(world, dodo)) setState(dodo, 'walk');
}

/** Down a slope that the others can walk, both ways. */
function mine(world, dodo, dt) {
  if (steelBelow(world, dodo)) return setState(dodo, 'walk');
  dodo.x += dodo.dir * C.MINE_SPEED * dt;
  dodo.y += C.MINE_SPEED * dt;
  world.terrain.carve(dodo.x + dodo.dir * 12, dodo.y - 50, C.TUNNEL_RADIUS);
  if (beat(dodo, dt, 0.32)) emit(world, 'dig', dodo.x + dodo.dir * 20, dodo.y - 10);
  if (!solid(world, dodo.x, dodo.y + 14) && !solid(world, dodo.x, dodo.y + 22)) {
    world.terrain.carve(dodo.x + dodo.dir * 12, dodo.y - 32, C.TUNNEL_RADIUS);
    fallOff(dodo);
  }
}

/** Straight up a wall, over the edge, or back down from an overhang. */
function climbWall(world, dodo, dt) {
  const { dir } = dodo,
    wall = (ahead, height) => world.terrain.solid(dodo.x + dir * ahead, dodo.y - height);
  if (!wall(10, 2) && !wall(10, 30)) {
    // At the top: a few steps forward, until there is ground underfoot
    dodo.over += C.WALK_SPEED * dt;
    dodo.x += dir * C.WALK_SPEED * dt;
    if (solid(world, dodo.x, dodo.y + 6)) setState(dodo, 'walk');
    else if (dodo.over > 50) fallOff(dodo);
    return;
  }
  dodo.over = 0;
  if (solid(world, dodo.x - dir * 6, dodo.y - 76)) {
    dodo.dir = -dir;
    dodo.x -= dir * 4;
    emit(world, 'bonk', dodo.x, dodo.y);
    return fallOff(dodo);
  }
  dodo.y -= C.CLIMB_SPEED * dt;
  if (wall(3, 30)) dodo.x -= dir; // lean back where the wall does
  if (beat(dodo, dt, 0.4)) emit(world, 'step', dodo.x, dodo.y);
}

function build(world, dodo, dt) {
  if (!beat(dodo, dt, C.BRICK.time)) return;
  const { w, h, run, count } = C.BRICK;
  if (dodo.bricks >= count || world.terrain.solid(dodo.x + dodo.dir * 26, dodo.y - 40)) {
    emit(world, 'shrug', dodo.x, dodo.y, { id: dodo.id });
    return setState(dodo, 'walk');
  }
  world.bricks.push({ x: dodo.dir > 0 ? dodo.x - 6 : dodo.x + 6 - w, y: dodo.y - h, w, h });
  dodo.x += dodo.dir * run;
  dodo.y -= h;
  dodo.bricks++;
  emit(world, 'brick', dodo.x, dodo.y, { step: dodo.bricks });
}

/** True once every `period` seconds spent in the current state. */
function beat(dodo, dt, period) {
  return Math.floor(dodo.timer / period) !== Math.floor((dodo.timer - dt) / period);
}

export function stepDodo(world, dodo, dt) {
  dodo.timer += dt;
  dodo.cooldown -= dt;
  if (dodo.fuse !== undefined && isActive(dodo)) {
    dodo.fuse -= dt;
    const count = Math.ceil(dodo.fuse);
    if (dodo.bomber && count > 0 && count !== Math.ceil(dodo.fuse + dt))
      emit(world, 'tick', dodo.x, dodo.y, { count });
    if (dodo.fuse <= 0) return pop(world, dodo);
  }
  switch (dodo.state) {
    case 'walk':
      return walk(world, dodo, dt);
    case 'air':
      return fly(world, dodo, dt);
    case 'dig':
      return dig(world, dodo, dt);
    case 'bash':
      return bash(world, dodo, dt);
    case 'mine':
      return mine(world, dodo, dt);
    case 'climb':
      return climbWall(world, dodo, dt);
    case 'build':
      return build(world, dodo, dt);
    case 'block':
      if (!solid(world, dodo.x, dodo.y + 6)) fallOff(dodo);
  }
}
