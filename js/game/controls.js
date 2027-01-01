import { audio } from '../audio.js';
import { INTRO, TARGET, TOOLS, TREBUCHET } from '../config.js';
import { t } from '../i18n.js';
import { mascotLook, pokeMascot } from '../render/mascot.js';
import { scrollBy, scrollTo, toLevel, toScreen, view } from '../render/stage.js';
import { hint, inMenu, shoutOut, showCodeForm, showToolHelp, switchSound } from '../ui.js';
import { $, clamp } from '../utils.js';
import { assign, canAssign } from './dodo.js';
import {
  continueGame,
  enterCode,
  openLevels,
  openTitle,
  panelMain,
  pickTool,
  pressNuke,
  restart,
  startLevel,
  togglePause,
} from './flow.js';
import { aim, landing, place, spot } from './gadgets.js';
import { game } from './state.js';
import { isActive } from './world.js';

const REACH = 62; // how close to a dodo a click has to be
const FINGER = 56; // how close to a part of the draft a finger has to be, in screen pixels
const pointer = { x: 0, y: 0, over: false, down: null, start: null, panning: false, grab: null };
const held = new Set();
let pokes = 0;

const onGround = () => TOOLS.find(({ id }) => id === game.tool)?.on === 'ground';

/** The dodo under the pointer, preferring one the tool can help. */
function dodoAt([x, y]) {
  let best = null,
    score = Infinity;
  for (const d of game.world.dodos) {
    if (!isActive(d)) continue;
    const distance = Math.hypot(d.x - x, d.y - 40 - y);
    if (distance > REACH) continue;
    const s = distance + (game.tool && canAssign(game.world, d, game.tool) ? 0 : 1000);
    if (s < score) [best, score] = [d, s];
  }
  return best;
}

const trebuchetPlan = (from, to) => {
  const s = spot(game.world, 'treb', ...from),
    target = landing(game.world, s.x, ...to);
  return { tool: 'treb', spot: s, target, shot: aim(s.x, s.y, ...target) };
};
/** Mouse: the press sets the spot, the drag sets the target. */
function mousePlan(at) {
  const from = pointer.down ?? at,
    dragged = pointer.down && Math.hypot(at[0] - from[0], at[1] - from[1]) > 40;
  return trebuchetPlan(from, dragged ? at : [from[0] + 420, from[1]]);
}

/*
 * Touch: a finger hides what it points at, so the trebuchet starts as a draft. Its parts can be
 * dragged, or a tap moves the target, until Build is pressed.
 */
const draftPlan = () => trebuchetPlan([game.draft.x, game.draft.y], game.draft.target);
function startDraft([x, y]) {
  const right = view.target + view.width / 2 - 60,
    distance = clamp(right - x, TREBUCHET.near + 20, 420);
  game.draft = { x, y, target: [x + distance, y] };
  if (x + distance > right) scrollTo(x + distance / 2);
  hint(t('hints.trebAim'), 6);
}
/** The part of the draft under a finger, with its offset from that finger. */
function grabDraft(clientX, clientY) {
  const { spot: s, target } = draftPlan(),
    [x, y] = toLevel(clientX, clientY);
  return [
    { part: 'target', at: target, middle: [target[0], target[1] - TARGET] },
    { part: 'treb', at: [s.x, s.y], middle: [s.x, s.y - 60] },
  ]
    .map(({ part, at, middle }) => {
      const [left, top] = toScreen(...middle);
      return {
        part,
        far: Math.hypot(left - clientX, top - clientY),
        dx: at[0] - x,
        dy: at[1] - y,
      };
    })
    .filter((g) => g.far < FINGER)
    .sort((a, b) => a.far - b.far)[0];
}
/** Keep the part under the finger, and look further when it gets to the edge of the screen. */
function dragDraft(dt) {
  const { grab } = pointer;
  if (!grab || !game.draft || game.state !== 'play') return;
  const edge = (pointer.x > innerWidth - 50) - (pointer.x < 50);
  if (edge) scrollBy(edge * dt * 600);
  const [x, y] = toLevel(pointer.x, pointer.y),
    at = [x + grab.dx, y + grab.dy];
  if (grab.part === 'target') game.draft.target = at;
  else [game.draft.x, game.draft.y] = at;
}
function build() {
  const { spot: s, target } = draftPlan();
  if (!place(game.world, 'treb', s.x, s.y, target)) return hint(t('hints.trebGround'), 4);
  game.draft = game.tool = null;
  hint('');
}

/** What the renderer should show around the pointer. */
export function pointerView() {
  if (game.state === 'play' && game.draft) return { tool: 'treb', preview: draftPlan() };
  if (game.state !== 'play' || game.intro > 0 || !pointer.over || pointer.panning)
    return { tool: game.tool };
  const at = toLevel(pointer.x, pointer.y);
  if (onGround()) {
    const { ports, tools } = game.world;
    if (!tools[game.tool] && !(game.tool === 'port' && ports.some((p) => !p.pair)))
      return { tool: game.tool };
    if (game.tool === 'treb') return { tool: 'treb', preview: mousePlan(at) };
    return {
      tool: game.tool,
      preview: { tool: game.tool, spot: spot(game.world, game.tool, ...at) },
    };
  }
  return { tool: game.tool, hover: dodoAt(at) };
}

function useTool(at) {
  const { world, tool } = game;
  if (tool === 'treb') {
    const { target } = mousePlan(at);
    if (place(world, 'treb', ...pointer.down, target)) game.tool = null;
    else hint(t('hints.trebGround'), 4);
  } else if (onGround()) {
    const { rough, loose } = spot(world, tool, ...at),
      why = rough
        ? `rough.${rough}`
        : loose
          ? 'portLoose'
          : tool === 'port'
            ? 'portGround'
            : 'ground';
    if (!place(world, tool, ...at)) hint(t(`hints.${why}`), 4);
    else if (tool === 'port' && world.ports.some((p) => !p.pair)) hint(t('hints.portOut'), 5);
    else game.tool = null;
  } else {
    const d = dodoAt(at);
    if (!d) return;
    if (!tool) return hint(t('hints.pickTool'), 4);
    if (!assign(world, d, tool) && tool === 'bash') hint(t('hints.bash'), 4);
  }
}

const canvas = $('view');
canvas.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary) return; // one finger at a time
  audio.start();
  Object.assign(pointer, { x: e.clientX, y: e.clientY, over: true });
  if (game.state === 'title' && pokeMascot(e.clientX, e.clientY)) {
    audio.play({ type: 'launch', id: pokes++ }); // it does impressions of the others
    shoutOut('scream', ...toLevel(e.clientX, e.clientY));
  }
  if (game.state !== 'play') return;
  if (game.intro > 0) {
    game.intro = Math.min(game.intro, INTRO.zoom); // seen enough
    return;
  }
  canvas.setPointerCapture(e.pointerId);
  const at = toLevel(e.clientX, e.clientY);
  pointer.down = at;
  pointer.start = [e.clientX, e.clientY];
  pointer.grab = game.draft ? grabDraft(e.clientX, e.clientY) : null;
  // Dragging empty space, or any other button, looks around
  pointer.panning = e.button !== 0 || (!onGround() && !dodoAt(at));
});
canvas.addEventListener('pointermove', (e) => {
  if (!e.isPrimary) return;
  // A finger places things with a tap, so that a longer move can look around
  if (e.pointerType !== 'mouse' && pointer.down && onGround() && !pointer.grab)
    pointer.panning ||= Math.hypot(e.clientX - pointer.start[0], e.clientY - pointer.start[1]) > 10;
  if (pointer.panning && pointer.down)
    scrollBy(((pointer.x - e.clientX) / innerWidth) * view.width);
  Object.assign(pointer, { x: e.clientX, y: e.clientY, over: true });
});
canvas.addEventListener('pointerup', (e) => {
  if (!e.isPrimary) return;
  if (pointer.down && !pointer.panning && !pointer.grab && game.state === 'play') {
    const at = toLevel(e.clientX, e.clientY);
    if (game.draft) game.draft.target = at;
    else if (game.tool === 'treb' && e.pointerType !== 'mouse') startDraft(at);
    else useTool(at);
  }
  pointer.down = pointer.grab = null;
  pointer.panning = false;
  if (e.pointerType !== 'mouse') pointer.over = false;
});
canvas.addEventListener('pointercancel', () =>
  Object.assign(pointer, { down: null, grab: null, panning: false }),
);
canvas.addEventListener('pointerleave', () => (pointer.over = false));
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
// Without this, a button ignores the first tap after a quick drag over the canvas
canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    if (game.state === 'play') scrollBy(e.deltaX + e.deltaY);
  },
  { passive: false },
);

const toggleFast = () => (game.fast = !game.fast);
const KEYS = { p: togglePause, escape: togglePause, f: toggleFast, r: restart, x: pressNuke };
addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.id === 'code') return;
  if (key === 'm') return switchSound('sounds');
  if (key === 'n') return switchSound('music');
  if (key === 'escape' && game.state === 'levels') return openTitle();
  if (key === 'escape' && !$('toolHelp').hidden) return showToolHelp(false);
  if (inMenu() || e.repeat) return;
  held.add(key);
  if (key === 'p' || key === 'escape' || game.state === 'play') KEYS[key]?.();
  const tool = TOOLS.find((o) => o.key === key);
  if (tool && game.state === 'play') pickTool(tool.id);
});
addEventListener('keyup', (e) => held.delete(e.key.toLowerCase()));
addEventListener('blur', () => {
  held.clear();
  if (game.state === 'play') togglePause();
});

/** What goes on while a key or finger is held: looking around, and aiming. */
export function holdInput(dt) {
  dragDraft(dt);
  const dir = (held.has('arrowright') || held.has('d')) - (held.has('arrowleft') || held.has('a'));
  if (dir && game.state === 'play') scrollBy(dir * dt * 1100);
}

const click = (id, f) =>
  $(id).addEventListener('click', (e) => {
    if (e.detail) e.currentTarget.blur(); // keep Space and Enter free after a mouse click
    f();
  });
for (const b of document.querySelectorAll('[data-sound]'))
  b.addEventListener('click', () => switchSound(b.dataset.sound));
click('pause', togglePause);
click('fast', toggleFast);
click('nuke', pressNuke);
click('restart', restart);
click('aimBuild', build);
click('aimCancel', () => {
  pickTool('treb');
  hint('');
});
click('panelMain', panelMain);
click('panelRetry', restart);
click('panelMenu', openLevels);
click('panelTools', () => showToolHelp(true));
click('panelQuit', openTitle);
click('toolHelpBack', () => showToolHelp(false));
click('continue', continueGame);
click('start', () => startLevel(0));
click('openCode', () => showCodeForm($('codeForm').hidden));
click('openLevels', openLevels);
click('levelsBack', openTitle);
addEventListener('pointermove', (e) => game.state === 'title' && mascotLook(e.clientX, e.clientY));
$('code').addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  showCodeForm(false);
  $('openCode').focus();
});

$('codeForm').addEventListener('submit', (e) => {
  e.preventDefault();
  $('code').blur(); // hands the keyboard back to the game
  enterCode($('code').value);
  $('code').value = '';
});
