import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TOOLS } from '../js/config.js';
import { assign } from '../js/game/dodo.js';
import { place } from '../js/game/gadgets.js';
import { createWorld, outcome, stepWorld } from '../js/game/world.js';
import en from '../js/lang/en.js';
import { LEVELS } from '../js/levels.js';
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
  assert.deepEqual([...new Set(used)].sort(), TOOLS.map(({ id }) => id).sort());
});

test('levels without a lesson need ever more kinds of tools', () => {
  let before = 3;
  for (let i = en.lessons.length; i < LEVELS.length; i++) {
    const name = (s) => s.tool ?? s.place[0],
      kinds = [...new Set(SOLUTIONS[i].map(name))];
    assert.ok(kinds.length >= before, `level ${i + 1} needs only ${kinds}`);
    before = kinds.length;
    for (const kind of kinds) {
      const { world } = play(
        LEVELS[i],
        SOLUTIONS[i].filter((s) => name(s) !== kind),
        130,
      );
      assert.ok(world.home < LEVELS[i].need, `level ${i + 1} is won without ${kind}`);
    }
  }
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
