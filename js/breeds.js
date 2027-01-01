/**
 * The breeds of dodo. Together with the plumages in FLOCK they make every bird in a level
 * look different. None of them looks clever.
 *
 * `size` scales the whole bird. `wide` and `tall` stretch the body, `neck` and `legs` are
 * lengths in pixels, `head` scales the head. `eyes` and `pupils` are the radii of the near
 * and the far one, `gaze` is where the pupils rest, as [x, y] from the middle with y up.
 * `voice` picks the recordings, see VOICES in audio.js, and `pitch` how high it sounds.
 * `step` is how fast the feet go and `bounce` how much the bird waddles.
 */
const BASE = {
  size: 1,
  wide: 1,
  tall: 1,
  neck: 0,
  legs: 26,
  head: 1,
  beak: 'hook',
  crest: 'sprigs',
  tail: 'pom',
  eyes: [14, 12],
  pupils: [4.5, 4],
  gaze: [
    [4, -3],
    [-2, 4],
  ],
  step: 1,
  bounce: 1,
  voice: 'dopey',
  pitch: 1.1,
};

export const BREEDS = [
  // The original: tongue out, eyes on two different things
  { tongue: true, brow: true },
  // The dumpling: nearly all belly
  {
    voice: 'dopey',
    pitch: 0.95,
    size: 0.98,
    wide: 1.34,
    tall: 0.86,
    legs: 15,
    beak: 'stub',
    crest: 'spring',
    tail: 'button',
    eyes: [10, 15],
    pupils: [3.5, 6],
    gaze: [
      [3, 2],
      [2, -4],
    ],
    step: 1.5,
    bounce: 1.7,
  },
  // The beanpole: mostly neck and knees
  {
    voice: 'squeaky',
    pitch: 1.0,
    size: 0.88,
    wide: 0.74,
    tall: 0.92,
    neck: 34,
    legs: 42,
    beak: 'droop',
    crest: 'sprout',
    tail: 'plume',
    eyes: [15, 10],
    pupils: [4, 3],
    gaze: [
      [6, 5],
      [3, -3],
    ],
    step: 0.7,
    bounce: 1.3,
    sock: true,
  },
  // The chick: a head on feet
  {
    voice: 'squeaky',
    pitch: 1.45,
    size: 0.84,
    wide: 0.86,
    tall: 0.62,
    legs: 18,
    head: 1.36,
    beak: 'stub',
    crest: 'mohawk',
    tail: 'button',
    eyes: [17, 14],
    pupils: [3, 2.6],
    gaze: [
      [7, 0],
      [-5, 0],
    ],
    step: 1.7,
    bounce: 1.2,
    teeth: true,
  },
  // The toucan: tips over any moment
  {
    voice: 'dopey',
    pitch: 1.4,
    size: 0.95,
    wide: 0.92,
    tall: 0.92,
    beak: 'huge',
    crest: 'hair',
    tail: 'fan',
    eyes: [12, 11],
    pupils: [6, 5],
    gaze: [
      [2, -2],
      [1, 3],
    ],
    glasses: true,
  },
  // The mop: has not seen anything for years
  {
    voice: 'dopey',
    pitch: 1.0,
    wide: 1.1,
    tall: 0.95,
    legs: 20,
    head: 1.1,
    beak: 'spoon',
    crest: 'mop',
    tail: 'plume',
    eyes: [13, 11],
    pupils: [5, 4.5],
    gaze: [
      [4, -5],
      [3, -4],
    ],
    lid: true,
    tongue: true,
    step: 0.85,
    bounce: 1.4,
  },
  // The gentleman: dressed for the occasion, whatever it is
  {
    voice: 'squeaky',
    pitch: 1.15,
    size: 0.94,
    wide: 1.16,
    tall: 1.02,
    legs: 34,
    head: 0.9,
    crest: 'fan',
    tail: 'fan',
    eyes: [12, 16],
    pupils: [3.4, 5],
    gaze: [
      [-5, 3],
      [6, 2],
    ],
    teeth: true,
    bow: true,
    brow: true,
  },
  // The ostrich, according to its mother
  {
    voice: 'squeaky',
    pitch: 1.3,
    size: 0.82,
    wide: 1.28,
    tall: 0.72,
    neck: 58,
    legs: 38,
    beak: 'spoon',
    crest: 'spring',
    tail: 'pom',
    eyes: [16, 16],
    pupils: [4, 4],
    gaze: [
      [8, -1],
      [-6, 1],
    ],
    step: 0.8,
    bounce: 1.5,
  },
].map((b) => ({ ...BASE, ...b }));

export const breedOf = (id) => BREEDS[id % BREEDS.length];
