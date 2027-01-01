import { audio } from '../audio.js';
import { INTRO } from '../config.js';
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

/** Index of the furthest open level. A won last level opens new ones once they are added. */
function furthest() {
  const best = store.get('best', {});
  let i = Math.min(store.get('unlocked', 0), LEVELS.length - 1);
  while (i in best && i < LEVELS.length - 1) i++;
  return i;
}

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
  buildMenu(furthest());
  openMenu('title');
}
export function openLevels() {
  const unlocked = furthest();
  buildMenu(unlocked);
  buildLevels(unlocked, store.get('best', {}), startLevel);
  openMenu('levels');
}
export const continueGame = () => startLevel(furthest());

const unlock = (i) => store.set('unlocked', Math.max(furthest(), i));

/** Continue with a code from another device. */
export function enterCode(text) {
  const i = levelByCode(text);
  if (i < 0) return codeNote(t('title.badCode'));
  unlock(i);
  startLevel(i);
}

/** What is new in a level: a lesson in the first ones, later only what a new tool does. */
function news(i) {
  const before = LEVELS.slice(0, i).flatMap((l) => Object.keys(l.tools)),
    fresh = Object.keys(LEVELS[i].tools).filter((id) => !before.includes(id));
  return (
    t('lessons')[i] ??
    fresh.map((id) => `${t(`tools.${id}.name`)}: ${t(`tools.${id}.text`)}`).join('\n')
  );
}

export function startLevel(i, intro = true) {
  audio.start();
  game.level = i;
  game.world = createWorld(LEVELS[i]);
  game.fast = false;
  game.intro = intro ? INTRO.hold + INTRO.zoom : 0;
  disarm();
  showWorld(game.world);
  game.tool = game.draft = null;
  buildTools(pickTool);
  setState('play');
  const lesson = news(i);
  hint(lesson ? `${levelTitle(i)}\n${lesson}` : levelTitle(i), lesson ? 20 : 4);
}
/** Another try starts at once, without the look at the whole level. */
export const restart = () => startLevel(game.level, false);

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
  showPanel({
    title: t('pause.title'),
    text: news(game.level) || t('pause.text'),
    main: t('pause.continue'),
  });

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
    graduated = won && level === t('lessons').length - 1,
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
    note = won
      ? (last && t('end.last')) || (graduated && t('end.graduated')) || ''
      : t('end.needed', { need });
  showPanel({
    title: graduated
      ? t('end.graduate')
      : world.home === count
        ? t('end.all')
        : titles[level % titles.length],
    text: `${t('end.home', { home: world.home, count })} ${note}`,
    main: t(won ? (last ? 'title.levels' : 'end.next') : 'end.retry'),
    retry: won,
    codeFor: won && !last ? level + 1 : 0,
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
  if (game.state === 'title') return buildMenu(furthest());
  hint('');
  buildTools(pickTool);
  if (game.state === 'paused') showPauseMenu();
});
