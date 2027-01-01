/** Game rules in one place. Distances are world pixels, y grows downward, times are seconds. */
export const STEP = 1 / 60;
export const GRAVITY = 900;
export const WALK_SPEED = 62;
export const CLIMB = 18; // highest step a dodo walks up
export const STEP_DOWN = 14; // lowest step a dodo walks down without falling
export const SAFE_FALL = 190; // a longer drop flattens a dodo
export const FLOAT_SPEED = 95;
export const DODO_HEIGHT = 84;
export const DIG_SPEED = 34;
export const BASH_SPEED = 44;
export const TUNNEL_RADIUS = 44;
export const MINE_SPEED = 26; // both sideways and down
export const CLIMB_SPEED = 48; // of a climber on a wall
export const BOMB = { fuse: 3, crater: 72 };
export const BRICK = { w: 44, h: 12, run: 22, count: 12, time: 0.5 };
export const BOUNCE_HEIGHT = 260;
export const BOUNCE_SPEED = 150;
export const TRAMPOLINE = { half: 48, h: 44 };
export const TREBUCHET = {
  pivot: 116, // height of the axle
  arm: 121, // from the axle to the middle of the basket
  rest: 0.86, // arm angle with the basket down, in radians
  thrown: -1.82,
  lift: 200,
  hop: 0.4, // the jump into the basket, which starts `reach` pixels away from it
  reach: 46,
  load: 0.65, // the hop and a moment to sit down
  swing: 0.2,
  reload: 0.5,
  near: 160,
  range: 950,
  arc: 130,
};
export const NUKE = { fuse: 1.6, apart: 0.12, crater: 40 };
export const PORTAL_TIME = 0.35;
export const ROUGH_DEPTH = 60; // how deep below the surface rough ground still counts
export const REJECT_TIME = 1.3; // how long rough ground takes to get rid of a teleporter
export const RELEASE_EVERY = 1.5;

export const TARGET = 42; // radius of the disc that marks where they land

/** The start of a level: the whole level on screen, then the camera moves in. The dodos wait. */
export const INTRO = { hold: 1.5, zoom: 0.9 };

/** Toolbar order. `key` is its key on the keyboard. Names and descriptions are in lang/. `on` says whether the tool is given to a dodo or placed on the ground. */
export const TOOLS = [
  { id: 'dig', on: 'dodo' },
  { id: 'bash', on: 'dodo' },
  { id: 'build', on: 'dodo' },
  { id: 'block', on: 'dodo' },
  { id: 'float', on: 'dodo' },
  { id: 'port', on: 'ground' },
  { id: 'treb', on: 'ground' },
  { id: 'tramp', on: 'ground' },
  { id: 'climb', on: 'dodo' },
  { id: 'bomb', on: 'dodo' },
  { id: 'mine', on: 'dodo' },
].map((tool, i) => ({ ...tool, key: '1234567890-'[i] }));
