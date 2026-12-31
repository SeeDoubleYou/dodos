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
export const BRICK = { w: 44, h: 12, run: 22, count: 12, time: 0.5 };
export const BOUNCE_HEIGHT = 260;
export const BOUNCE_SPEED = 150;
export const TRAMPOLINE = { half: 48, h: 44 };
export const TREBUCHET = {
  basket: 74,
  lift: 200,
  load: 0.45,
  swing: 0.2,
  reload: 0.5,
  range: 950,
  arc: 130,
};
export const NUKE = { fuse: 1.6, apart: 0.12, crater: 40 };
export const PORTAL_TIME = 0.35;
export const RELEASE_EVERY = 1.5;

/** Toolbar order. `on` says whether the tool is given to a dodo or placed on the ground. */
export const TOOLS = [
  { id: 'dig', name: 'Dig down', on: 'dodo' },
  { id: 'bash', name: 'Bash sideways', on: 'dodo' },
  { id: 'build', name: 'Build stairs', on: 'dodo' },
  { id: 'block', name: 'Block', on: 'dodo' },
  { id: 'float', name: 'Umbrella', on: 'dodo' },
  { id: 'port', name: 'Teleporter pair', on: 'ground' },
  { id: 'treb', name: 'Trebuchet', on: 'ground' },
  { id: 'tramp', name: 'Trampoline', on: 'ground' },
];
