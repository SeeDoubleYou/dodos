import { TOOLS } from './config.js';
import { game } from './game/state.js';
import { ICONS } from './icons.js';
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
export function shout(text, x, y) {
  const [left, top] = toScreen(x, y),
    s = document.createElement('span');
  s.textContent = text;
  s.style.left = `${left}px`;
  s.style.top = `${top}px`;
  s.style.setProperty('--r', `${rand(-12, 8)}deg`);
  $('shouts').append(s);
  setTimeout(() => s.remove(), 1100);
}
export const SCREAMS = [
  'SKRAAAWK!',
  'BWAAAK!',
  'WAAAAH!',
  'NOT AGAIN!',
  'MUMMYYY!',
  'KRAAA!',
  'I REGRET THIS!',
];
export const scream = (x, y) => shout(pick(SCREAMS), x, y);

let hintTimer;
export function hint(text, seconds = 8) {
  clearTimeout(hintTimer);
  $('hint').textContent = text;
  $('hint').classList.toggle('on', !!text);
  if (text) hintTimer = setTimeout(() => $('hint').classList.remove('on'), seconds * 1000);
}

export function setState(state) {
  game.state = state;
  $('title').hidden = state !== 'title';
  $('hud').hidden = state === 'title';
  $('panel').hidden = state !== 'paused' && state !== 'done';
}

export function buildTools(onPick) {
  const { tools } = LEVELS[game.level];
  $('tools').replaceChildren(
    ...TOOLS.filter((t) => tools[t.id]).map((t) => {
      const b = document.createElement('button'),
        key = TOOLS.indexOf(t) + 1;
      b.dataset.tool = t.id;
      b.title = `${t.name} (${key})`;
      b.innerHTML = `${ICONS[t.id]}<kbd>${key}</kbd><span></span>`;
      b.addEventListener('click', () => onPick(t.id));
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
      b.children[1].textContent = l.name;
      b.children[2].textContent = saved
        ? `${saved} of ${l.count} home`
        : i > unlocked
          ? 'Locked'
          : '';
      b.addEventListener('click', () => onPick(i));
      return b;
    }),
  );
}

/** Line under the code field: the player's own code, or what went wrong. */
export const codeNote = (text) => ($('codeNote').textContent = text);

export function showPanel({ title, text, main, retry = true, code = '' }) {
  $('panelCode').hidden = !code;
  $('panelCode').lastElementChild.textContent = code;
  $('panelTitle').textContent = title;
  $('panelText').textContent = text;
  $('panelMain').textContent = main;
  $('panelRetry').hidden = !retry;
  $('panelMain').focus({ preventScroll: true });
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
  if (!world || game.state === 'title') return;
  put(
    'saved',
    `${world.home} home, ${world.level.need} needed`,
    (v) => ($('saved').textContent = v),
  );
  const s = Math.ceil(world.time),
    out = world.level.count - world.released;
  put(
    'clock',
    `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} left, ${out ? `${out} still in the egg` : 'egg is empty'}`,
    (v) => ($('clock').textContent = v),
  );
  put('nuke', world.nuked ? 'Oh dear' : game.nukeArmed ? 'Sure?' : 'Nuke', (v) => {
    $('nuke').textContent = v;
    $('nuke').setAttribute('aria-pressed', v === 'Sure?');
    $('nuke').disabled = world.nuked;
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
    b.setAttribute('aria-label', `${TOOLS.find((t) => t.id === id).name}, ${left} left`);
    // The block tool stays usable, because it also releases blockers
    b.disabled = !left && id !== 'block';
  }
}
