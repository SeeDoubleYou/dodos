/** The running session. `world` is the live level, see world.js. */
export const game = {
  state: 'title', // title, play, paused or done
  level: 0,
  world: null,
  tool: null,
  fast: false,
  nukeArmed: false, // the first press arms, the second one fires
};
