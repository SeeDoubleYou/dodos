import { audio } from '../audio.js';
import { LEVELS, levelByCode } from '../levels.js';
import { showWorld } from '../render/draw.js';
import { buildLevels, buildMenu, buildTools, codeNote, hint, setState, showPanel } from '../ui.js';
import { store } from '../utils.js';
import { nuke } from './dodo.js';
import { game } from './state.js';
import { createWorld, onlyBlockers, outcome } from './world.js';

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

/** A fresh flock wanders about behind the menus. */
export function restartBackground() {
  game.world = createWorld(LEVELS[game.level]);
  showWorld(game.world);
}

function openMenu(state) {
  restartBackground();
  hint('');
  setState(state);
}
export function openTitle() {
  buildMenu(store.get('unlocked', 0));
  openMenu('title');
}
export function openLevels() {
  const unlocked = store.get('unlocked', 0);
  buildMenu(unlocked);
  buildLevels(unlocked, store.get('best', {}), startLevel);
  openMenu('levels');
}
export const continueGame = () => startLevel(store.get('unlocked', 0));

const unlock = (i) => store.set('unlocked', Math.max(store.get('unlocked', 0), i));

/** Continue with a code from another device. */
export function enterCode(text) {
  const i = levelByCode(text);
  if (i < 0) return codeNote('No dodo has ever heard of that code.');
  unlock(i);
  startLevel(i);
}

export function startLevel(i) {
  audio.start();
  game.level = i;
  game.world = createWorld(LEVELS[i]);
  game.fast = false;
  disarm();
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

let armTimer;
const disarm = () => {
  clearTimeout(armTimer);
  game.nukeArmed = false;
};
/** Ask once by arming the button, so that a stray click does not cost a flock. */
export function pressNuke() {
  if (game.state !== 'play' || game.world.nuked) return;
  if (game.nukeArmed) {
    disarm();
    hint('');
    return nuke(game.world);
  }
  game.nukeArmed = true;
  armTimer = setTimeout(disarm, 3000);
}

let hintedWorld = null;
/** Say once that blockers will not go home by themselves. */
function hintBlockers() {
  if (hintedWorld === game.world || !onlyBlockers(game.world)) return;
  hintedWorld = game.world;
  hint('Only blockers are left. Release them with the Block tool, or press Nuke twice.', 10);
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
  if (!result) return hintBlockers();
  const { count, need } = world.level,
    won = result === 'won',
    last = level === LEVELS.length - 1,
    best = store.get('best', {});
  if (won) {
    unlock(Math.min(level + 1, LEVELS.length - 1));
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
    code: won && !last ? LEVELS[level + 1].code : '',
  });
}

/** The large button of the panel means something else each time. */
export function panelMain() {
  if (game.state === 'paused') return setState('play');
  if (outcome(game.world) !== 'won') return restart();
  if (game.level === LEVELS.length - 1) return openLevels();
  startLevel(game.level + 1);
}
