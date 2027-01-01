import { audio } from '../audio.js';
import { onLanguage, t } from '../i18n.js';
import { LEVELS, levelByCode } from '../levels.js';
import { showWorld } from '../render/draw.js';
import {
  buildLevels,
  buildMenu,
  buildTools,
  codeNote,
  hint,
  levelTitle,
  setState,
  showPanel,
} from '../ui.js';
import { store } from '../utils.js';
import { nuke } from './dodo.js';
import { game } from './state.js';
import { createWorld, onlyBlockers, outcome } from './world.js';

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
  if (i < 0) return codeNote(t('title.badCode'));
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
  game.tool = game.draft = null;
  buildTools(pickTool);
  setState('play');
  hint(levelTitle(i), 4);
}
export const restart = () => startLevel(game.level);

export function pickTool(id) {
  game.draft = null;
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
  game.draft = null;
  game.nukeArmed = true;
  armTimer = setTimeout(disarm, 3000);
}

let hintedWorld = null;
/** Say once that blockers will not go home by themselves. */
function hintBlockers() {
  if (hintedWorld === game.world || !onlyBlockers(game.world)) return;
  hintedWorld = game.world;
  hint(t('hints.blockers'), 10);
}

const showPauseMenu = () =>
  showPanel({ title: t('pause.title'), text: t('pause.text'), main: t('pause.continue') });

export function togglePause() {
  if (game.state === 'play') {
    hint('');
    setState('paused');
    showPauseMenu();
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
  const titles = t(won ? 'end.wins' : 'end.losses'),
    note = won ? (last ? t('end.last') : '') : t('end.needed', { need });
  showPanel({
    title: world.home === count ? t('end.all') : titles[level % titles.length],
    text: `${t('end.home', { home: world.home, count })} ${note}`,
    main: t(won ? (last ? 'title.levels' : 'end.next') : 'end.retry'),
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

/** Texts that were put on the page by hand have to be put there again. */
onLanguage(() => {
  if (game.state === 'title') return buildMenu(store.get('unlocked', 0));
  hint('');
  buildTools(pickTool);
  if (game.state === 'paused') showPauseMenu();
});
