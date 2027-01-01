import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TOOLS } from '../js/config.js';
import { assign } from '../js/game/dodo.js';
import { place, spot } from '../js/game/gadgets.js';
import { createWorld, outcome, stepWorld } from '../js/game/world.js';
import en from '../js/lang/en.js';
import { LEVELS } from '../js/levels.js';
import { ROUGH, THEMES } from '../js/render/palette.js';
import { SOLUTIONS } from './solutions.js';

/** Play a level. Each step waits for a dodo that matches `when`, or acts at once without it. */
export function play(level, steps = [], seconds = Infinity) {
  const world = createWorld(level),
    todo = [...steps];
  while (!outcome(world) && world.clock < seconds) {
    stepWorld(world);
    while (todo.length) {
      const s = todo[0];
      if (s.place) assert.ok(place(world, ...s.place), `cannot place ${s.place}`);
      else {
        const dodo = world.dodos.find((d) => s.when(d, world));
        if (!dodo) break;
        assert.ok(assign(world, dodo, s.tool), `cannot assign ${s.tool} at ${dodo.x}, ${dodo.y}`);
      }
      todo.shift();
    }
    world.events.length = 0;
  }
  return { world, todo };
}

test('the levels with a lesson need every tool', () => {
  const used = SOLUTIONS.slice(0, en.lessons.length).flatMap((steps) =>
    steps.map((s) => s.tool ?? s.place[0]),
  );
  assert.deepEqual(
    [...new Set(used)].sort(),
    TOOLS.slice(0, 8)
      .map(({ id }) => id)
      .sort(),
  );
});

// The climber, the bomber and the miner arrive in level 19, which starts a new climb in difficulty
for (const [from, to] of [
  [en.lessons.length, 18],
  [18, LEVELS.length],
])
  test(`levels ${from + 1} to ${to} need ever more kinds of tools`, () => {
    let before = 3;
    for (let i = from; i < to; i++) {
      const name = (s) => s.tool ?? s.place[0],
        kinds = [...new Set(SOLUTIONS[i].map(name))];
      assert.ok(kinds.length >= before, `level ${i + 1} needs only ${kinds}`);
      before = kinds.length;
      for (const kind of kinds) {
        const steps = SOLUTIONS[i].filter((s) => name(s) !== kind),
          { world } = play(LEVELS[i], steps, 130);
        assert.ok(world.home < LEVELS[i].need, `level ${i + 1} is won without ${kind}`);
      }
    }
  });

/** Every place where a teleporter holds before anybody has touched the ground. */
function dry(world) {
  const found = [];
  for (let x = 40; x < world.level.w; x += 20)
    for (let y = 30; y < world.sea; y += 20) {
      const s = spot(world, 'port', x, y);
      if (s.ok && !found.some((o) => o.x === s.x && o.y === s.y)) found.push(s);
    }
  return found;
}
LEVELS.forEach((level, i) => {
  if (!level.tools.port) return;
  test(`level ${i + 1}: no teleporter leads straight home`, () => {
    for (const { x, y } of dry(createWorld(level)))
      for (const dir of [-1, 1]) {
        const world = createWorld({ ...level, count: 1, start: [x, y] });
        while (!world.dodos.length) stepWorld(world);
        Object.assign(world.dodos[0], { y, dir });
        while (!outcome(world) && world.clock < 90) stepWorld(world);
        assert.equal(world.home, 0, `walks home from ${x}, ${y}`);
      }
  });
});

LEVELS.forEach((level, i) => {
  test(`level ${i + 1} "${en.levels[i]}" can be finished`, () => {
    const { world, todo } = play(level, SOLUTIONS[i]);
    assert.equal(todo.length, 0, `${todo.length} solution steps never happened`);
    assert.ok(world.home >= level.need, `${world.home} of ${level.need} home, ${world.lost} lost`);
  });
  test(`level ${i + 1} "${en.levels[i]}" is not won by doing nothing`, () => {
    assert.equal(outcome(play(level).world), 'lost');
  });
});

test('every level has a background and known ground, and neighbors look different', () => {
  LEVELS.forEach(({ theme, rough = [] }, i) => {
    assert.ok(THEMES[theme], `level ${i + 1} has theme ${theme}`);
    assert.notEqual(theme, LEVELS[i + 1]?.theme, `levels ${i + 1} and ${i + 2} look the same`);
    for (const [, , , kind] of rough) assert.ok(ROUGH[kind] && en.hints.rough[kind], kind);
  });
});
