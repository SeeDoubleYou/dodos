import { assign } from './game/dodo.js';
import * as flow from './game/flow.js';
import { place } from './game/gadgets.js';
import { game } from './game/state.js';
import { stepWorld } from './game/world.js';
import { LEVELS } from './levels.js';
import { scrollTo, toScreen } from './render/stage.js';

/** Exposed as window.DODOS when the page is opened with #debug. */
export const debug = { LEVELS, assign, flow, game, place, scrollTo, stepWorld, toScreen };
