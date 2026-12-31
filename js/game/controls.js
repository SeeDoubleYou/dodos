import { audio } from '../audio.js';
import { TOOLS } from '../config.js';
import { mascotLook, pokeMascot } from '../render/mascot.js';
import { scrollBy, toLevel, view } from '../render/stage.js';
import { hint, inMenu, scream, showCodeForm } from '../ui.js';
import { $ } from '../utils.js';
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
import { aim, place, spot } from './gadgets.js';
import { game } from './state.js';
import { isActive } from './world.js';

const REACH = 62; // how close to a dodo a click has to be
const pointer = { x: 0, y: 0, over: false, down: null, panning: false };
const held = new Set();
let pokes = 0;

const onGround = () => TOOLS.find((t) => t.id === game.tool)?.on === 'ground';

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

/** Trebuchet: the press sets the spot, the drag sets the target. */
function trebuchetPlan(at) {
  const from = pointer.down ?? at,
    s = spot(game.world, 'treb', ...from),
    dragged = pointer.down && Math.hypot(at[0] - from[0], at[1] - from[1]) > 40,
    target = dragged ? at : [s.x + 420, s.y];
  return { tool: 'treb', spot: s, target, shot: aim(s.x, s.y, ...target) };
}

/** What the renderer should show around the pointer. */
export function pointerView() {
  if (game.state !== 'play' || !pointer.over || pointer.panning) return { tool: game.tool };
  const at = toLevel(pointer.x, pointer.y);
  if (onGround()) {
    const { ports, tools } = game.world;
    if (!tools[game.tool] && !(game.tool === 'port' && ports.some((p) => !p.pair)))
      return { tool: game.tool };
    if (game.tool === 'treb') return { tool: 'treb', preview: trebuchetPlan(at) };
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
    const plan = trebuchetPlan(at);
    if (place(world, 'treb', ...pointer.down, plan.target)) game.tool = null;
    else
      hint(
        plan.spot.ok
          ? 'Too far, or too close. Drag to a spot within reach.'
          : 'A trebuchet needs flat, free ground.',
        4,
      );
  } else if (onGround()) {
    if (!place(world, tool, ...at))
      hint(
        tool === 'port'
          ? 'Teleporters only work on flat ground inside a dashed area.'
          : 'That needs flat, free ground.',
        4,
      );
    else if (tool === 'port' && world.ports.some((p) => !p.pair))
      hint('That is the way in. Now place the way out.', 5);
    else game.tool = null;
  } else {
    const d = dodoAt(at);
    if (!d) return;
    if (!tool) return hint('Pick a tool below first, then click a dodo.', 4);
    if (!assign(world, d, tool) && tool === 'bash')
      hint('Nothing to bash here. Wait until the dodo stands next to the wall.', 4);
  }
}

const canvas = $('view');
canvas.addEventListener('pointerdown', (e) => {
  audio.start();
  Object.assign(pointer, { x: e.clientX, y: e.clientY, over: true });
  if (game.state === 'title' && pokeMascot(e.clientX, e.clientY)) {
    audio.play({ type: 'launch', id: pokes++ }); // it does impressions of the others
    scream(...toLevel(e.clientX, e.clientY));
  }
  if (game.state !== 'play') return;
  canvas.setPointerCapture(e.pointerId);
  const at = toLevel(e.clientX, e.clientY);
  // Dragging empty space, or any other button, looks around
  pointer.panning = e.button !== 0 || (!onGround() && !dodoAt(at));
  pointer.down = at;
});
canvas.addEventListener('pointermove', (e) => {
  if (pointer.panning && pointer.down)
    scrollBy(((pointer.x - e.clientX) / innerWidth) * view.width);
  Object.assign(pointer, { x: e.clientX, y: e.clientY, over: true });
});
canvas.addEventListener('pointerup', (e) => {
  if (pointer.down && !pointer.panning && game.state === 'play')
    useTool(toLevel(e.clientX, e.clientY));
  pointer.down = null;
  pointer.panning = false;
  if (e.pointerType !== 'mouse') pointer.over = false;
});
canvas.addEventListener('pointercancel', () =>
  Object.assign(pointer, { down: null, panning: false }),
);
canvas.addEventListener('pointerleave', () => (pointer.over = false));
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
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
  if (key === 'm') return audio.toggleMute();
  if (key === 'n') return audio.toggleMusic();
  if (key === 'escape' && game.state === 'levels') return openTitle();
  if (inMenu() || e.repeat) return;
  held.add(key);
  if (key === 'p' || key === 'escape' || game.state === 'play') KEYS[key]?.();
  const tool = TOOLS[key - 1];
  if (tool && game.state === 'play') pickTool(tool.id);
});
addEventListener('keyup', (e) => held.delete(e.key.toLowerCase()));
addEventListener('blur', () => {
  held.clear();
  if (game.state === 'play') togglePause();
});

/** Scroll while an arrow key is down. */
export function scrollKeys(dt) {
  const dir = (held.has('arrowright') || held.has('d')) - (held.has('arrowleft') || held.has('a'));
  if (dir && game.state === 'play') scrollBy(dir * dt * 1100);
}

const click = (id, f) =>
  $(id).addEventListener('click', (e) => {
    if (e.detail) e.currentTarget.blur(); // keep Space and Enter free after a mouse click
    f();
  });
click('pause', togglePause);
click('fast', toggleFast);
click('nuke', pressNuke);
click('restart', restart);
click('panelMain', panelMain);
click('panelRetry', restart);
click('panelMenu', openLevels);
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
