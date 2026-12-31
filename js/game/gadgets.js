import * as C from '../config.js';
import { setState, startAir } from './dodo.js';
import { emit, groundBelow } from './world.js';

/** Speed needed to fly from a trebuchet to a target, or null when it is out of range. */
export function aim(x, y, tx, ty) {
  const dir = tx < x ? -1 : 1,
    ox = x + dir * 30,
    oy = y - C.TREBUCHET.lift,
    dx = tx - ox;
  if (Math.abs(tx - x) < 160 || Math.abs(tx - x) > C.TREBUCHET.range) return null;
  const top = Math.min(oy, ty) - C.TREBUCHET.arc,
    vy = -Math.sqrt(2 * C.GRAVITY * (oy - top)),
    time = -vy / C.GRAVITY + Math.sqrt((2 * (ty - top)) / C.GRAVITY);
  return { dir, ox, oy, vx: dx / time, vy, time };
}

const level = (world, x, y, half) =>
  [-half, half].every((o) => {
    const g = groundBelow(world, x + o, y - 14, 28);
    return g !== null;
  });

/** Where a gadget would stand for a pointer position. `ok` is false where it does not fit. */
export function spot(world, tool, x, y) {
  const g = groundBelow(world, x, y - 30, 260);
  if (g === null) return { x, y, ok: false };
  const half = { port: 34, treb: 70, tramp: 44 }[tool],
    gadgets = [...world.ports, ...world.trebs, ...world.tramps],
    crowded = gadgets.some((o) => Math.abs(o.x - x) < 80 && Math.abs(o.y - g) < 60);
  let ok = g < world.sea && level(world, x, g, half) && !crowded;
  if (tool === 'port')
    ok &&= (world.level.zones ?? []).some(
      ([a, b, zy]) => x >= a + 30 && x <= b - 30 && Math.abs(zy - g) < 20,
    );
  return { x, y: g, ok };
}

/** Place a gadget. The trebuchet also needs a landing target. */
export function place(world, tool, x, y, target) {
  const s = spot(world, tool, x, y),
    waitingPort = world.ports.find((p) => !p.pair),
    available = world.tools[tool] > 0 || (tool === 'port' && waitingPort),
    shot = tool === 'treb' && target ? aim(s.x, s.y, target[0], target[1]) : null;
  if (!s.ok || !available || (tool === 'treb' && !shot)) {
    emit(world, 'nope', x, y);
    return false;
  }
  if (tool === 'tramp') world.tramps.push({ x, y: s.y, squash: 0 });
  if (tool === 'treb') world.trebs.push({ x, y: s.y, shot, state: 'ready', t: 0, rider: null });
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

export const basketX = (t) => t.x - t.shot.dir * C.TREBUCHET.basket;

export function boardTrebuchet(world, dodo) {
  const t = world.trebs.find(
    (o) => o.state === 'ready' && Math.abs(basketX(o) - dodo.x) < 5 && Math.abs(o.y - dodo.y) < 30,
  );
  if (!t) return false;
  t.state = 'load';
  t.t = 0;
  t.rider = dodo;
  dodo.x = basketX(t);
  dodo.dir = t.shot.dir;
  setState(dodo, 'load');
  emit(world, 'creak', dodo.x, dodo.y);
  return true;
}

function stepTrebuchet(world, t, dt) {
  t.t += dt;
  if (t.state === 'load' && t.t >= C.TREBUCHET.load) [t.state, t.t] = ['swing', 0];
  else if (t.state === 'swing' && t.t >= C.TREBUCHET.swing) {
    const { ox, oy, vx, vy } = t.shot;
    [t.rider.x, t.rider.y] = [ox, oy];
    // Launched dodos count their fall from the trebuchet's own ground
    startAir(t.rider, 'launch', vx, vy, t.y);
    emit(world, 'launch', ox, oy, { id: t.rider.id });
    t.rider = null;
    [t.state, t.t] = ['reload', 0];
  } else if (t.state === 'reload' && t.t >= C.TREBUCHET.reload) [t.state, t.t] = ['ready', 0];
}

export function stepGadgets(world, dt) {
  for (const t of world.tramps) t.squash = Math.max(0, t.squash - dt * 3);
  for (const t of world.trebs) stepTrebuchet(world, t, dt);
  for (const d of world.dodos) {
    if (d.state === 'port' && d.timer >= C.PORTAL_TIME) {
      [d.x, d.y] = [d.portal.x, d.portal.y];
      setState(d, 'walk');
      d.cooldown = 0.5;
      emit(world, 'portOut', d.x, d.y);
    }
    // Walkers queue politely while somebody else is in the basket
    d.waiting =
      d.state === 'walk' &&
      world.trebs.some((t) => {
        const ahead = (basketX(t) - d.x) * d.dir;
        return t.state !== 'ready' && Math.abs(t.y - d.y) < 30 && ahead > -4 && ahead < 34;
      });
  }
}
