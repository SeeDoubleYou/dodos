import * as C from '../config.js';
import { setState, startAir } from './dodo.js';
import { emit, groundBelow, solid } from './world.js';

/** Speed needed to fly from a trebuchet to a target, or null when it is out of range. */
export function aim(x, y, tx, ty) {
  const dir = tx < x ? -1 : 1,
    ox = x + dir * 30,
    oy = y - C.TREBUCHET.lift,
    dx = tx - ox;
  const far = Math.abs(tx - x); // with a pixel to spare for rounding
  if (far < C.TREBUCHET.near - 1 || far > C.TREBUCHET.range + 1) return null;
  const top = Math.min(oy, ty) - C.TREBUCHET.arc,
    vy = -Math.sqrt(2 * C.GRAVITY * (oy - top)),
    time = -vy / C.GRAVITY + Math.sqrt((2 * (ty - top)) / C.GRAVITY);
  return { dir, ox, oy, vx: dx / time, vy, time };
}

/** Where a trebuchet at x can throw dodos for a pointer at tx, ty: in range and on the ground. */
export function landing(world, x, tx, ty) {
  const { near, range } = C.TREBUCHET,
    dir = tx < x ? -1 : 1,
    lx = x + dir * Math.min(range, Math.max(near, Math.abs(tx - x)));
  let y = Math.min(ty, world.sea);
  while (y > 0 && solid(world, lx, y)) y--;
  return [lx, groundBelow(world, lx, y, world.sea - y) ?? world.sea - 45]; // or just above the waves
}

const level = (world, x, y, half) =>
  [-half, half].every((o) => groundBelow(world, x + o, y - 14, 28) !== null);

/** Whether somebody made this floor: a tunnel, a crater or stairs. Only the ground itself holds a teleporter. */
const isLoose = ({ terrain }, x, y, half) =>
  !terrain.wasSolid(x, y + 6) || [-half, 0, half].some((o) => terrain.wasSolid(x + o, y - 20));

/** Where a gadget would stand for a pointer position. `ok` is false where it does not fit, is `rough` (of that kind), or is `loose`. */
export function spot(world, tool, x, y) {
  const g = groundBelow(world, x, y - 30, 260);
  if (g === null) return { x, y, ok: false };
  const half = { port: 34, treb: 70, tramp: 44 }[tool],
    gadgets = [...world.ports, ...world.trebs, ...world.tramps],
    crowded = gadgets.some((o) => Math.abs(o.x - x) < 80 && Math.abs(o.y - g) < 60);
  const fits = g < world.sea && level(world, x, g, half) && !crowded,
    rough = fits && tool === 'port' ? world.terrain.roughAt(x, g, half) : undefined,
    loose = fits && tool === 'port' && !rough && isLoose(world, x, g, half);
  return { x, y: g, ok: fits && !rough && !loose, rough, loose };
}

/** Place a gadget. The trebuchet also needs a landing target. */
export function place(world, tool, x, y, target) {
  const s = spot(world, tool, x, y),
    waitingPort = world.ports.find((p) => !p.pair),
    available = world.tools[tool] > 0 || (tool === 'port' && waitingPort),
    shot = tool === 'treb' && target ? aim(s.x, s.y, target[0], target[1]) : null;
  if (s.rough && available) {
    // Costs nothing but dignity
    world.rejects.push({ x, y: s.y, exit: !!waitingPort, kind: s.rough, t: 0 });
    emit(world, 'reject', x, s.y, { kind: s.rough });
    return false;
  }
  if (!s.ok || !available || (tool === 'treb' && !shot)) {
    emit(world, 'nope', x, y);
    return false;
  }
  if (tool === 'tramp') world.tramps.push({ x, y: s.y, squash: 0 });
  if (tool === 'treb')
    world.trebs.push({ x, y: s.y, shot, state: 'ready', t: 0, rider: null, from: 0 });
  if (tool === 'port') {
    const port = { x, y: s.y, pair: null, exit: !!waitingPort, uses: world.level.portUses ?? 20 };
    if (waitingPort) {
      port.pair = waitingPort;
      waitingPort.pair = port;
    }
    world.ports.push(port);
    if (!waitingPort) world.tools.port--;
  } else world.tools[tool]--;
  emit(world, 'place', x, s.y, { tool });
  return true;
}

export function bounceOn(world, dodo, ny) {
  const t = world.tramps.find(
    (o) =>
      Math.abs(o.x - dodo.x) < C.TRAMPOLINE.half &&
      dodo.y <= o.y - C.TRAMPOLINE.h + 1 &&
      ny >= o.y - C.TRAMPOLINE.h,
  );
  if (!t) return false;
  t.squash = 1;
  dodo.y = t.y - C.TRAMPOLINE.h;
  dodo.floating = false;
  // The fall is counted from the top of the bounce, so only a higher ledge is a safe landing
  startAir(
    dodo,
    'bounce',
    dodo.dir * C.BOUNCE_SPEED,
    -Math.sqrt(2 * C.GRAVITY * C.BOUNCE_HEIGHT),
    dodo.y - C.BOUNCE_HEIGHT,
  );
  emit(world, 'bounce', dodo.x, dodo.y, { id: dodo.id });
  return true;
}

export function enterPortal(world, dodo) {
  const p = world.ports.find(
    (o) =>
      !o.exit && o.pair && o.uses > 0 && Math.abs(o.x - dodo.x) < 6 && Math.abs(o.y - dodo.y) < 30,
  );
  if (!p) return false;
  p.uses--;
  setState(dodo, 'port');
  dodo.portal = p.pair;
  emit(world, 'port', p.x, p.y);
  return true;
}

/**
 * Where the moving parts of a trebuchet are: the arm angle, the basket's own tilt and the
 * seat in it. Angles are for a throw to the right; the seat is in level pixels.
 */
export function trebuchetPose(t) {
  const { rest, thrown, hop, swing, reload, arm, pivot } = C.TREBUCHET;
  let k = 0, // how far thrown, 0 to 1
    dip = 0;
  if (t.state === 'swing') k = Math.min(1, t.t / swing) ** 2;
  else if (t.state === 'reload') k = 1 - Math.min(1, t.t / reload);
  else if (t.state === 'load' && t.t > hop)
    dip = 0.07 * Math.sin((t.t - hop) * 24) * Math.exp(-(t.t - hop) * 9);
  const angle = rest + (thrown - rest) * k + dip,
    tilt = -1.3 * k,
    x = -arm * Math.cos(angle) + 10 * Math.sin(tilt),
    y = pivot - arm * Math.sin(angle) - 10 * Math.cos(tilt);
  return { angle, tilt, x: t.x + t.shot.dir * x, y: t.y - y };
}

const basketX = (t) => t.x - t.shot.dir * C.TREBUCHET.arm * Math.cos(C.TREBUCHET.rest);
/** Distance a dodo still has to walk to the basket, or null when it is somewhere else. */
function toBasket(t, dodo) {
  const ahead = (basketX(t) - dodo.x) * dodo.dir;
  return Math.abs(t.y - dodo.y) < 30 && ahead > -5 && ahead <= C.TREBUCHET.reach ? ahead : null;
}

export function boardTrebuchet(world, dodo) {
  const t = world.trebs.find((o) => o.state === 'ready' && toBasket(o, dodo) !== null);
  if (!t) return false;
  Object.assign(t, { state: 'load', t: 0, rider: dodo, from: [dodo.x, dodo.y] });
  dodo.dir = t.shot.dir;
  dodo.tilt = 0;
  setState(dodo, 'load');
  emit(world, 'hop', dodo.x, dodo.y);
  return true;
}

/** Hop into the basket, sit, and go up with it until the arm lets go. */
function moveRider(world, t, dt) {
  const { hop, swing } = C.TREBUCHET,
    { rider, from, shot } = t,
    seat = trebuchetPose(t),
    mix = (a, b, k) => a + (b - a) * k;
  rider.tilt = seat.tilt * shot.dir;
  if (t.state === 'load') {
    const k = Math.min(1, t.t / hop);
    rider.x = mix(from[0], seat.x, k);
    rider.y = mix(from[1], seat.y, k) - 4 * 52 * k * (1 - k);
    if (k === 1 && t.t - dt < hop) emit(world, 'creak', rider.x, rider.y);
  } else {
    const k = Math.min(1, t.t / swing) ** 12; // lets go at the very end
    rider.x = mix(seat.x, shot.ox, k);
    rider.y = mix(seat.y, shot.oy, k);
  }
}

function stepTrebuchet(world, t, dt) {
  const { load, swing, reload } = C.TREBUCHET;
  t.t += dt;
  // A nuked rider leaves an empty basket behind
  if (t.rider && t.rider.state !== 'load') Object.assign(t, { rider: null, state: 'reload', t: 0 });
  if (t.state === 'load' && t.t >= load) [t.state, t.t] = ['swing', 0];
  if (t.rider) moveRider(world, t, dt);
  if (t.state === 'swing' && t.t >= swing) {
    const { ox, oy, vx, vy } = t.shot;
    [t.rider.x, t.rider.y] = [ox, oy];
    // Launched dodos count their fall from the trebuchet's own ground
    startAir(t.rider, 'launch', vx, vy, t.y);
    emit(world, 'launch', ox, oy, { id: t.rider.id });
    t.rider = null;
    [t.state, t.t] = ['reload', 0];
  } else if (t.state === 'reload' && t.t >= reload) [t.state, t.t] = ['ready', 0];
}

export function stepGadgets(world, dt) {
  for (const t of world.tramps) t.squash = Math.max(0, t.squash - dt * 3);
  for (const p of world.rejects) p.t += dt;
  for (const t of world.trebs) stepTrebuchet(world, t, dt);
  for (const d of world.dodos) {
    if (d.state === 'port' && d.timer >= C.PORTAL_TIME) {
      [d.x, d.y] = [d.portal.x, d.portal.y];
      setState(d, 'arrive');
      emit(world, 'portOut', d.x, d.y);
    } else if (d.state === 'arrive' && d.timer >= C.PORTAL_TIME) {
      setState(d, 'walk');
      d.cooldown = 0.5;
    }
    // Walkers queue politely while somebody else is in the basket
    d.waiting =
      d.state === 'walk' && world.trebs.some((t) => t.state !== 'ready' && toBasket(t, d) !== null);
  }
}
