import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assign, nuke } from '../js/game/dodo.js';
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
    start: [200, 300],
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
