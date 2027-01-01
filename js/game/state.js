/** The running session. `world` is the live level, see world.js. */
export const game = {
  state: 'title', // title, play, paused or done
  level: 0,
  world: null,
  tool: null,
  draft: null, // touch: the trebuchet being aimed, { x, y, target: [x, y] }; time stands still
  fast: false,
  nukeArmed: false, // the first press arms, the second one fires
};
