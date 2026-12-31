import { audio } from '../audio.js';
import { LEVELS } from '../levels.js';
import { showWorld } from '../render/draw.js';
import { buildLevels, buildTools, hint, setState, showPanel } from '../ui.js';
import { store } from '../utils.js';
import { game } from './state.js';
import { createWorld, outcome } from './world.js';

const WINS = [
  'Not extinct today',
  'Against all odds',
  'Evolution takes the credit',
  'A proud day for flightless birds',
];
const LOSSES = [
  'Slightly more extinct',
  'Natural selection was here',
  'The dodos blame you',
  'Well, that is history repeating',
];

export function openTitle() {
  game.world = createWorld(LEVELS[game.level]);
  showWorld(game.world);
  buildLevels(store.get('unlocked', 0), store.get('best', {}), startLevel);
  hint('');
  setState('title');
}

export function startLevel(i) {
  audio.start();
  game.level = i;
  game.world = createWorld(LEVELS[i]);
  game.fast = false;
  showWorld(game.world);
  game.tool = null;
  buildTools(pickTool);
  setState('play');
  hint(`${LEVELS[i].name}. ${LEVELS[i].hint}`, 11);
}
export const restart = () => startLevel(game.level);

export function pickTool(id) {
  if (id in game.world.level.tools) game.tool = game.tool === id ? null : id;
}

export function togglePause() {
  if (game.state === 'play') {
    setState('paused');
    showPanel({
      title: 'Paused',
      text: 'The dodos have already forgotten what they were doing.',
      main: 'Carry on',
    });
  } else if (game.state === 'paused') setState('play');
}

/** End the level once every dodo has met its fate. */
export function checkEnd() {
  const { world, level } = game,
    result = outcome(world);
  if (!result) return;
  const { count, need } = world.level,
    won = result === 'won',
    last = level === LEVELS.length - 1,
    best = store.get('best', {});
  if (won) {
    store.set(
      'unlocked',
      Math.max(store.get('unlocked', 0), Math.min(level + 1, LEVELS.length - 1)),
    );
    best[level] = Math.max(best[level] ?? 0, world.home);
    store.set('best', best);
  }
  audio.play({ type: result });
  hint('');
  setState('done');
  const titles = won ? WINS : LOSSES;
  showPanel({
    title: world.home === count ? 'Every single one!' : titles[level % titles.length],
    text: won
      ? `${world.home} of ${count} dodos made it home.${last ? ' That was the last level. The species is safe with you.' : ''}`
      : `${world.home} of ${count} dodos made it home. You needed ${need}.`,
    main: won ? (last ? 'All levels' : 'Next level') : 'Try again',
    retry: won,
  });
}

/** The large button of the panel means something else each time. */
export function panelMain() {
  if (game.state === 'paused') return setState('play');
  if (outcome(game.world) !== 'won') return restart();
  if (game.level === LEVELS.length - 1) return openTitle();
  startLevel(game.level + 1);
}
