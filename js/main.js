import { INTRO, STEP } from './config.js';
import { pointerView, holdInput } from './game/controls.js';
import { checkEnd, openTitle, restartBackground } from './game/flow.js';
import { game } from './game/state.js';
import { outcome, stepWorld } from './game/world.js';
import { draw } from './render/draw.js';
import { playEvents } from './render/effects.js';
import { updateMascot } from './render/mascot.js';
import { quality, resize, view } from './render/stage.js';
import { hud, inMenu } from './ui.js';
import { clamp, lerp } from './utils.js';

const SLOW_FRAME = 1 / 40; // average frame time that triggers a lower resolution
let last = 0,
  pending = 0,
  average = 0,
  frames = 0;

function adjustQuality(elapsed) {
  if (elapsed > 0.5) return;
  average = lerp(average, elapsed, 0.03);
  if (++frames < 120 || average < SLOW_FRAME || quality.scale < 0.6) return;
  quality.scale *= 0.8;
  frames = average = 0;
  resize();
}

/** Behind the menus a flock wanders about, unsupervised and silent. */
function idle(dt) {
  for (pending += dt; pending >= STEP; pending -= STEP) stepWorld(game.world);
  game.world.events.length = 0;
  if (outcome(game.world)) restartBackground();
}

const smooth = (k) => k * k * (3 - 2 * k);

/** Advance the game and draw it. */
function tick(dt) {
  holdInput(dt);
  if (game.state === 'play') {
    if (game.intro > 0) game.intro -= dt;
    else if (!game.draft) pending += dt * (game.fast ? 3 : 1);
    while (pending >= STEP && game.state === 'play') {
      pending -= STEP;
      stepWorld(game.world);
      checkEnd();
    }
    playEvents(game.world.events);
  }
  if (inMenu()) idle(dt);
  view.overview = inMenu() ? 0 : smooth(clamp(game.intro / INTRO.zoom, 0, 1));
  updateMascot(game.state === 'title', dt);
  draw(game.state === 'paused' || game.draft ? 0 : dt, pointerView());
  hud();
}

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = (now - last) / 1000;
  last = now;
  adjustQuality(elapsed);
  tick(Math.min(elapsed, 0.1));
}

addEventListener('resize', resize);
resize();
openTitle();

if (location.hash === '#debug') {
  // Tests step the game by hand, so the loop stays off
  window.DODOS = { ...(await import('./debug.js')).debug, tick };
} else
  requestAnimationFrame((now) => {
    last = now;
    frame(now);
  });
