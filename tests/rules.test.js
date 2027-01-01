import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assign, nuke } from '../js/game/dodo.js';
import { aim, landing, place, spot } from '../js/game/gadgets.js';
import { createWorld, onlyBlockers, outcome, stepWorld } from '../js/game/world.js';
import { LEVELS, levelByCode } from '../js/levels.js';

const run = (world, seconds, each = () => {}) => {
  for (let i = 0; i < seconds * 60 && !outcome(world); i++) {
    stepWorld(world);
    each(world);
  }
  return world;
};

test('dodos walk off open ends, also at the edge of the level', () => {
  const level = {
    w: 900,
    start: [330, 300],
    home: [5000, 0],
    ground: [
      [
        [-60, 300],
        [960, 300],
        [960, 380],
        [-60, 380],
      ],
    ],
    tools: {},
    count: 2,
    need: 1,
    time: 60,
  };
  const world = run(createWorld(level), 60, (w) => w.dodos.forEach((d) => assert.equal(d.dir, 1)));
  assert.equal(world.lost, 2);
});

test('level 1 cannot go wrong, wherever and whenever the hole is dug', () => {
  for (const dir of [1, -1])
    for (let x = 80; x < 800; x += 40) {
      const world = run(createWorld(LEVELS[0]), 150, (w) => {
        const d = w.dodos.find(
          (o) => o.state === 'walk' && o.y < 340 && o.dir === dir && Math.abs(o.x - x) < 3,
        );
        if (d && w.tools.dig) assign(w, d, 'dig');
      });
      if (dir > 0 && x < 210) continue; // reached only after a turn, or not at all
      assert.equal(world.home, LEVELS[0].count, `dug at ${x} heading ${dir}: ${world.lost} lost`);
    }
});

test('the nuke ends a level that waits for blockers', () => {
  const world = createWorld(LEVELS[4]);
  run(world, 60, (w) => {
    const d = w.dodos.find((o) => o.state === 'walk' && o.x > 500);
    if (d && w.tools.block) assign(w, d, 'block');
  });
  nuke(world);
  const before = world.lost + world.home;
  run(world, 6);
  assert.equal(outcome(world), 'lost');
  assert.ok(world.lost > before);
  assert.equal(world.dodos.filter((d) => d.state === 'pop').length, world.lost - before);
});

test('a won level stays won when the last blocker is nuked', () => {
  const world = createWorld({ ...LEVELS[1], count: 3, need: 0, tools: { block: 3 } });
  run(world, 30, (w) => {
    const d = w.dodos.find((o) => o.state === 'walk');
    if (d) assign(w, d, 'block');
  });
  assert.ok(onlyBlockers(world));
  assert.equal(outcome(world), null);
  nuke(world);
  run(world, 5);
  assert.equal(outcome(world), 'won');
});

test('every level after the first has its own code', () => {
  LEVELS.slice(1).forEach((l, i) => {
    assert.match(l.code, /^[A-Z]{4,}$/);
    assert.equal(levelByCode(` ${l.code.toLowerCase()} `), i + 1);
  });
  for (const wrong of ['', '  ', '123', 'LEMMING']) assert.equal(levelByCode(wrong), -1);
});

test('a trebuchet always gets a target on the ground and within reach', () => {
  const world = createWorld(LEVELS[4]);
  for (const [tx, ty] of [
    [1400, 100],
    [1400, 700],
    [5000, 300],
    [481, 590],
    [-900, 200],
    [760, 900],
  ]) {
    const [x, y] = landing(world, 480, tx, ty);
    assert.ok(aim(480, 600, x, y), `no shot for ${tx}, ${ty}`);
    assert.ok(y <= world.sea);
  }
  assert.deepEqual(landing(world, 480, 1400, 100), landing(world, 480, 1400, 700));
});

test('dodos hop into the basket, one at a time, and fly out of it', () => {
  const world = createWorld(LEVELS[4]);
  assert.ok(place(world, 'treb', 480, 590, [1400, 420]));
  const seen = new Set();
  let highest = 600;
  run(world, 30, () => {
    const riders = world.dodos.filter((d) => d.state === 'load');
    assert.ok(riders.length <= 1);
    for (const d of riders) {
      seen.add(d.id);
      highest = Math.min(highest, d.y);
    }
  });
  assert.ok(seen.size > 10);
  assert.ok(highest < 450, 'the basket lifts them');
});

test('a dodo that pops in the basket is gone for good', () => {
  const world = createWorld(LEVELS[4]);
  place(world, 'treb', 480, 590, [1400, 420]);
  run(world, 30, () => {
    if (!world.nuked && world.dodos[0]?.state === 'load') {
      nuke(world);
      world.dodos[0].fuse = 0.1;
    }
  });
  assert.ok(world.nuked);
  assert.equal(world.home + world.lost, world.dodos.length);
});

test('a teleporter is rejected by rough ground for free, and stands on grass', () => {
  const world = createWorld(LEVELS[5]);
  assert.equal(place(world, 'port', 680, 550), false);
  assert.equal(world.rejects[0].kind, 'mud');
  assert.equal(world.tools.port, 1);
  assert.ok(place(world, 'port', 540, 550));
  assert.equal(place(world, 'port', 1500, 550), false);
  assert.ok(place(world, 'port', 1060, 180));
  assert.equal(world.ports[0].pair, world.ports[1]);
});

test('level 6 has a dry spot that is a trap', () => {
  const world = createWorld(LEVELS[5]);
  assert.ok(place(world, 'port', 540, 550) && place(world, 'port', 1060, 180));
  run(world, 120);
  assert.equal(world.home, 0); // too high
});

test('a teleporter does not hold in a tunnel or on stairs', () => {
  const world = createWorld({ ...flat, ground: [box(-60, 500, 960, 700)], tools: { port: 1 } });
  assert.ok(spot(world, 'port', 300, 490).ok);
  world.terrain.carve(300, 556, 44);
  for (const x of [280, 320, 340]) world.terrain.carve(x, 556, 44);
  assert.ok(spot(world, 'port', 310, 590).loose);
  assert.equal(place(world, 'port', 310, 590), false);
  assert.equal(world.tools.port, 1);
  world.bricks.push({ x: 600, y: 450, w: 120, h: 12 });
  assert.ok(spot(world, 'port', 660, 440).loose);
});

const flat = {
  w: 900,
  start: [200, 500],
  home: [880, 100],
  count: 1,
  need: 1,
  time: 99,
};
const box = (x0, y0, x1, y1) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
/** One dodo that gets a tool as soon as it walks. */
function single(level, tool, seconds) {
  const world = createWorld({ ...flat, tools: { [tool]: 1 }, ...level });
  let given = false;
  run(world, seconds, () => {
    const d = world.dodos[0];
    if (!given && d?.state === 'walk') given = assign(world, d, tool);
  });
  return { world, dodo: world.dodos[0] };
}

test('a climber goes up steel, and turns back at an overhang', () => {
  const wall = { ground: [box(-60, 500, 960, 790), box(400, 250, 960, 510)] },
    over = single({ ...wall, steel: [[400, 250, 560, 260]] }, 'climb', 14);
  assert.ok(Math.abs(over.dodo.y - 250) < 3 && over.dodo.x > 400);
  const back = single({ ground: [...wall.ground, box(330, 250, 410, 280)] }, 'climb', 12);
  assert.ok(back.dodo.y > 490 && back.dodo.state === 'walk' && back.dodo.dir === -1);
});

test('a bomber takes the ground along, but not steel', () => {
  const ground = [box(-60, 500, 960, 790)],
    hole = single({ ground }, 'bomb', 7);
  assert.equal(hole.dodo.state, 'pop');
  assert.ok(!hole.world.terrain.solid(hole.dodo.x, 515));
  const steel = single({ ground, steel: [[-60, 500, 1020, 290]] }, 'bomb', 7);
  assert.ok(steel.world.terrain.solid(steel.dodo.x, 505));
});

test('a miner leaves a slope that others can walk', () => {
  const { dodo } = single(
    { ground: [box(-60, 300, 500, 790), box(400, 500, 960, 790)], start: [330, 300] },
    'mine',
    14,
  );
  assert.equal(dodo.state, 'walk');
  assert.ok(dodo.x > 500 && Math.abs(dodo.y - 500) < 3);
});
