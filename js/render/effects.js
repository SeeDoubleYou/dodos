import { audio } from '../audio.js';
import { scream, shout } from '../ui.js';
import { pick } from '../utils.js';
import { COLORS, FLOCK } from './palette.js';
import { burst } from './particles.js';

const SOIL = [COLORS.soil, COLORS.soil2, COLORS.pebble],
  WATER = [...COLORS.sea, '#d6efe9'],
  PARTY = ['#f0bd3e', '#e8604c', '#4fae8d', '#8d5fa8', '#f28fa0', '#2f8f9d'];
const feathers = (id) => {
  const p = FLOCK[id % FLOCK.length];
  return [p.body, p.wing, ...p.tail];
};

const EFFECTS = {
  launch: ({ x, y }) => {
    scream(x + 60, y - 40);
    burst(x, y, PARTY, { n: 12 });
  },
  splat: ({ x, y, id }) => {
    shout(pick(['SPLAT!', 'FLOP!', 'OOF!', 'PANCAKE!']), x, y - 70);
    burst(x, y - 20, feathers(id), { n: 34, speed: 330, gravity: 160, life: 1.8 });
  },
  drown: ({ x, y }) => {
    shout(pick(['BLUB!', 'PLOP!', 'GLUG!']), x, y - 60);
    burst(x, y - 10, WATER, { n: 26, up: 330, speed: 170 });
  },
  pop: ({ x, y, id }) => {
    shout(pick(['POP!', 'POOF!', 'KABLAM!', 'BYE!']), x, y - 70);
    burst(x, y - 36, [...feathers(id), ...PARTY], { n: 30, speed: 420, gravity: 260, life: 1.6 });
  },
  home: ({ x, y }) => burst(x, y - 60, PARTY, { n: 16, gravity: 300 }),
  bounce: ({ x, y }) => shout('BOING!', x, y - 70),
  bonk: ({ x, y }) => shout('BONK!', x, y - 80),
  dig: ({ x, y }) => burst(x, y - 8, SOIL, { n: 7, speed: 130, size: 11, life: 0.8 }),
  shrug: ({ x, y }) => shout('MEH.', x, y - 100),
  port: ({ x, y }) => burst(x, y - 60, ['#8e5a9b', '#c79bcb'], { n: 12, gravity: -100 }),
  portOut: ({ x, y }) => burst(x, y - 60, ['#2f8f9d', '#a5dcd6'], { n: 12, gravity: -100 }),
  place: ({ x, y }) => burst(x, y - 8, SOIL, { n: 12, speed: 180 }),
};

/** Turn what happened in the rules into sound, scraps and shouting. */
export function playEvents(events) {
  for (const e of events.splice(0)) {
    audio.play(e);
    EFFECTS[e.type]?.(e);
  }
}
