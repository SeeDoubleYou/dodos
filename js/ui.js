import { audio } from './audio.js';
import { TOOLS } from './config.js';
import { game } from './game/state.js';
import { onLanguage, t } from './i18n.js';
import { ICONS, SOUND_ICONS } from './icons.js';
import { LEVELS } from './levels.js';
import { toScreen } from './render/stage.js';
import { $, pick, rand } from './utils.js';

const CARD_COLORS = [
  '#f0bd3e',
  '#7cc4b8',
  '#ee9a86',
  '#c3a3d3',
  '#9cc98d',
  '#f2a65e',
  '#8fc0d8',
  '#f0a3b4',
];

/** Big paper letters at a place in the level. */
function shout(text, x, y) {
  const [left, top] = toScreen(x, y),
    s = document.createElement('span');
  s.textContent = text;
  s.style.left = `${left}px`;
  s.style.top = `${top}px`;
  s.style.setProperty('--r', `${rand(-12, 8)}deg`);
  $('shouts').append(s);
  setTimeout(() => s.remove(), 1100);
}
export const shoutText = shout;
/** A random shout of a kind from `shouts` in lang/. */
export const shoutOut = (kind, x, y) => shout(pick(t(`shouts.${kind}`)), x, y);

let hintTimer;
export function hint(text, seconds = 8) {
  clearTimeout(hintTimer);
  $('hint').textContent = text;
  $('hint').classList.toggle('on', !!text);
  if (text) hintTimer = setTimeout(() => $('hint').classList.remove('on'), seconds * 1000);
}

/** On the title or the level screen, with only a flock wandering in the background. */
export const inMenu = () => game.state === 'title' || game.state === 'levels';

export function setState(state) {
  game.state = state;
  $('title').hidden = state !== 'title';
  $('levelScreen').hidden = state !== 'levels';
  $('hud').hidden = inMenu();
  $('panel').hidden = state !== 'paused' && state !== 'done';
  $('toolHelp').hidden = true;
  $('options').hidden = state !== 'title' && state !== 'paused';
  $('soundOptions').hidden = state === 'paused'; // the pause menu has its own
}

export function buildTools(onPick) {
  const { tools } = LEVELS[game.level];
  $('hud').classList.toggle('many', Object.keys(tools).length > 7);
  $('tools').replaceChildren(
    ...TOOLS.filter(({ id }) => tools[id]).map((tool) => {
      const b = document.createElement('button'),
        { key } = tool;
      b.dataset.tool = tool.id;
      b.title = `${t(`tools.${tool.id}.name`)} (${key})`;
      b.innerHTML = `${ICONS[tool.id]}<kbd>${key}</kbd><span></span>`;
      b.addEventListener('click', () => onPick(tool.id));
      return b;
    }),
  );
}

export function buildLevels(unlocked, best, onPick) {
  $('levels').replaceChildren(
    ...LEVELS.map((l, i) => {
      const b = document.createElement('button'),
        saved = best[i];
      b.disabled = i > unlocked;
      b.style.setProperty('--c', CARD_COLORS[i % CARD_COLORS.length]);
      b.innerHTML = '<b></b><span></span><small></small>';
      b.children[0].textContent = i + 1;
      b.children[1].textContent = t('levels')[i];
      b.children[2].textContent = saved
        ? t('levelList.best', { home: Math.min(saved, l.count), count: l.count })
        : i > unlocked
          ? t('levelList.locked')
          : '';
      b.addEventListener('click', () => onPick(i));
      return b;
    }),
  );
}

export const levelTitle = (i) => t('level', { n: i + 1, name: t('levels')[i] });

/** The title menu. Continue and the level list appear once there is progress. */
export function buildMenu(unlocked) {
  $('continue').hidden = $('openLevels').hidden = !unlocked;
  $('continue').lastElementChild.textContent = levelTitle(unlocked);
  $('ownCode').textContent = t('levelList.ownCode', {
    code: LEVELS[unlocked].code,
    n: unlocked + 1,
  });
  showCodeForm(false);
}
export function showCodeForm(open) {
  $('codeForm').hidden = !open;
  $('openCode').setAttribute('aria-expanded', open);
  codeNote('');
  if (open) $('code').focus();
}
export const codeNote = (text) => ($('codeNote').textContent = text);

/**
 * The panel of the pause menu and the end of a level. They share only the large button.
 * `codeFor` is the index of the level to show the code of.
 */
export function showPanel({ title, text, main, retry = true, codeFor }) {
  const paused = game.state === 'paused';
  $('panel').classList.toggle('paused', paused);
  $('panelCode').hidden = !codeFor;
  if (codeFor) {
    const [label, code] = $('panelCode').children;
    label.textContent = t('end.code', { n: codeFor + 1 });
    code.textContent = LEVELS[codeFor].code;
  }
  $('panelTools').hidden = $('panelQuit').hidden = $('panelSound').hidden = !paused;
  $('panelMenu').hidden = paused;
  $('panelTitle').textContent = title;
  $('panelText').textContent = text;
  $('panelMain').textContent = main;
  $('panelRetry').hidden = paused || !retry;
  $('panelMain').focus({ preventScroll: true });
}

/** The music and sound switches, on the title screen and in the pause menu. */
function showSound() {
  for (const b of document.querySelectorAll('[data-sound]')) {
    const part = b.dataset.sound,
      on = audio.on[part],
      text = document.createElement('span');
    text.textContent = t(`sound.${part}${on ? 'On' : 'Off'}`);
    b.innerHTML = SOUND_ICONS[part];
    b.append(text);
    b.title = text.textContent;
    b.setAttribute('aria-pressed', on);
  }
}
export function switchSound(part) {
  audio.toggle(part);
  showSound();
}
showSound();
onLanguage(showSound);

const KEY_HELP = [
  ['1-0, -', 'tool'],
  ['← →', 'look'],
  ['P', 'pause'],
  ['F', 'fast'],
  ['X X', 'nuke'],
  ['R', 'restart'],
  ['M', 'mute'],
  ['N', 'music'],
];
/** What every tool and key does, on top of the pause menu. */
export function showToolHelp(open) {
  $('panel').hidden = $('options').hidden = open;
  $('toolHelp').hidden = !open;
  if (!open) return $('panelTools').focus({ preventScroll: true });
  $('toolList').replaceChildren(
    ...TOOLS.map(({ id, key }) => {
      const li = document.createElement('li');
      li.innerHTML = `${ICONS[id]}<div><b></b> <kbd>${key}</kbd><p></p></div>`;
      li.querySelector('b').textContent = t(`tools.${id}.name`);
      li.querySelector('p').textContent = t(`tools.${id}.text`);
      return li;
    }),
  );
  $('keys').replaceChildren(
    ...KEY_HELP.map(([keys, id]) => {
      const s = document.createElement('span'),
        k = document.createElement('kbd');
      k.textContent = keys;
      s.append(k, t(`keys.${id}`));
      return s;
    }),
  );
  $('toolHelp').scrollTop = 0;
  $('toolHelpBack').focus({ preventScroll: true });
}

const seen = {};
/** Touch the page only when a value has changed. */
function put(key, value, apply) {
  if (seen[key] === value) return;
  seen[key] = value;
  apply(value);
}
export function hud() {
  const { world } = game;
  if (!world || inMenu()) return;
  put(
    'saved',
    t('hud.saved', { home: world.home, need: world.level.need }),
    (v) => ($('saved').textContent = v),
  );
  const s = Math.ceil(world.time),
    out = world.level.count - world.released;
  put(
    'clock',
    t('hud.clock', {
      time: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`,
      egg: out ? t('hud.inEgg', { n: out }) : t('hud.eggEmpty'),
    }),
    (v) => ($('clock').textContent = v),
  );
  put('nuke', t(world.nuked ? 'hud.nuked' : game.nukeArmed ? 'hud.nukeSure' : 'hud.nuke'), (v) => {
    $('nuke').textContent = v;
    $('nuke').setAttribute('aria-pressed', game.nukeArmed);
    $('nuke').disabled = world.nuked;
  });
  put('draft', !!game.draft, (v) => {
    $('aim').hidden = !v;
    $('tools').hidden = v;
  });
  put('fast', game.fast, (v) => $('fast').setAttribute('aria-pressed', v));
  const halfPair = world.ports.some((p) => !p.pair);
  for (const b of $('tools').children) {
    const id = b.dataset.tool,
      left = world.tools[id] + (id === 'port' && halfPair ? 1 : 0),
      state = `${left}|${game.tool === id}`;
    if (b.dataset.state === state) continue;
    b.dataset.state = state;
    b.lastChild.textContent = left;
    b.setAttribute('aria-pressed', game.tool === id);
    b.setAttribute('aria-label', t('hud.toolLeft', { name: t(`tools.${id}.name`), n: left }));
    // The block tool stays usable, because it also releases blockers
    b.disabled = !left && id !== 'block';
  }
}
