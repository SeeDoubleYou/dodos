# AGENTS.md

Guidance for coding agents working on Dodos, a 2.5D browser puzzle game and
homage to Lemmings (1991). Player-facing information is in `README.md`.

## Ground rules

- Write code, identifiers and comments in English.
- Keep the game original. Do not copy Lemmings' name, characters, levels, art,
  sprites, sounds or music, or code from other Lemmings projects.
- Keep it free of a build step: plain HTML, CSS and ES modules.
- Draw all art in code and synthesize music and effects. The only asset files are
  the dodo voices in `sounds/`: short, trimmed mono MP3s of equal loudness,
  generated with ElevenLabs. Every voice in `VOICES` in `audio.js` has every word in `WORDS`.
- Dodo sounds stay under a second and dry: no echo, no slowed playback, at most two at once.
- A computer with a mouse is the primary target. Touch is secondary.
- Style: matte cut paper with real depth, colorful dodos, no gloss. Keep it goofy,
  in the texts too.

## Layout

- `index.html`: markup and the import map
- `css/style.css`: all styles
- `js/`: the game, see the code map
- `sounds/`: the dodo voices
- `tests/`: Node tests, including a known solution for every level
- `.prettierrc.json`: formatting; run `npx prettier --write .` before committing
- `.github/workflows/pages.yml`: tests, then deploys to GitHub Pages
- Runtime dependencies: three.js 0.180.0 from jsDelivr, pinned in the import map
  (keep both entries on the same version), and Google Fonts

## Run and deploy

- Local: `python3 -m http.server 8000`, then open <http://localhost:8000>
- Every push to `main` deploys, once GitHub Pages is set to "GitHub Actions" in
  the repository settings. The workflow copies `index.html`, `css`, `js` and `sounds` into
  `_site`, so extend its "Assemble site" step for any new top-level path.
- The site is served from `/dodos/`, so use relative URLs for local files.

## Code map

`js/main.js` starts everything and owns the loop.

| File                                             | Contents                                                                   |
| ------------------------------------------------ | -------------------------------------------------------------------------- |
| `config.js`                                      | All rule constants and the tool list                                       |
| `levels.js`                                      | `LEVELS`, level height and sea level                                       |
| `breeds.js`                                      | `BREEDS`: body, face, gait and voice of each kind of dodo                  |
| `utils.js`                                       | Helpers, `store` (localStorage)                                            |
| `audio.js`                                       | Dodo voices (recordings), synthesized effects, music                       |
| `i18n.js`, `lang/`                               | `t(key)`, language choice; all texts per language, `en` is the fallback    |
| `ui.js`, `icons.js`                              | HUD, panels, hints, shouted words, tool icons                              |
| `debug.js`                                       | The `window.DODOS` test hook                                               |
| `game/world.js`                                  | A running level: creation, one fixed step, outcome                         |
| `game/dodo.js`                                   | Dodo states and who may get which tool                                     |
| `game/gadgets.js`                                | Teleporters, trebuchets, trampolines                                       |
| `game/terrain.js`                                | Diggable ground                                                            |
| `game/flow.js`                                   | Title, level list, starting and ending levels, pause                       |
| `game/controls.js`                               | Mouse, touch and keyboard                                                  |
| `game/state.js`                                  | `game`: the session state                                                  |
| `render/stage.js`                                | Renderer, camera, light, screen and level coordinates                      |
| `render/paper.js`                                | Paper material and `Cutout`, which extrudes shapes into cards              |
| `render/palette.js`                              | Scene colors, plumages in `FLOCK`, `ROUGH` ground, backgrounds in `THEMES` |
| `render/dodo.js`                                 | The paper puppet and its poses                                             |
| `render/terrain.js`, `backdrop.js`, `gadgets.js` | The rest of the scenery                                                    |
| `render/rough.js`                                | What grows on mud, ice, brambles and mushrooms                             |
| `render/particles.js`, `effects.js`              | Paper scraps; events to sound and effects                                  |
| `render/mascot.js`                               | The enormous dodo on the title screen                                      |
| `render/draw.js`                                 | Draws the current world                                                    |

## Core concepts

- `config.js`, `levels.js` and `game/world.js`, `dodo.js`, `gadgets.js` and
  `terrain.js` must not touch the DOM or three.js, and must not use
  `Math.random`. The tests run them in Node and rely on repeatable results.
- Positions are pixels with y growing downward; feet are at `dodo.y`. The scene
  is 100 times smaller with y growing upward: use `sx`, `sy` and `S`.
- `stepWorld` runs at a fixed 60 Hz, `draw` once per frame. Rules report what
  happened through `world.events`; `effects.js` turns those into sound and scraps.
- The ground is a grid of densities, solid above 0.5. `carve` lowers them and
  records the area in `changes`, which the renderer uses to rebuild chunks.
- Dodo states: `walk`, `air`, `dig`, `bash`, `build`, `block`, `load`, `port`, `arrive`, `mine`, `climb`, and
  the final `home`, `splat`, `drown` and `pop` (nuked). In `air`, `from` is the height a fall is
  measured from. After a bounce that is the top of the bounce, so landing back at
  the trampoline's own level is deadly on purpose. After a launch it is the
  trebuchet's ground.
- A teleporter pair costs one tool and two placements. It is one-way, and stops
  after `portUses` dodos. On `rough` ground (mud, ice, brambles, mushrooms; same rule,
  different look) it gets rejected (`world.rejects`, for show) and costs nothing.
  It does not hold on ground that somebody made either (`loose`: tunnels, craters, stairs), or a dug
  hole would be a way around the rough ground.
  Cover the easy spots of a level with rough ground, and leave some grass that is a trap.
- `umbrella`, `climber` and `bomber` are traits a dodo keeps while it does something else. `fuse`
  counts down to a `pop`, for a bomber and for the nuke.
- A level opens with `game.intro`: the camera shows all of it (`view.overview`), and the world
  stands still until it has moved in. A restart skips that.
- localStorage keys start with `dodos.`: `unlocked`, `best`, `music`, `sounds`, `language`.

## Adding or changing levels

Add an entry to `LEVELS` with a unique `code` of letters only, and a solution at the same index in
`tests/solutions.js`. Its name goes in every file in `lang/`. The first levels are a tutorial: one
`lessons` text each, shown at the start and in the pause menu, and together they need every tool.
Later levels get no hints, and
need at least three kinds of tools, never fewer than the level before. Look for shortcuts: a
teleporter entrance too early or a long throw can skip most of a level. Classic puzzle ideas from Lemmings are welcome, its layouts are not.
The goal is about 100 levels of increasing difficulty. The tests check that the solution wins and that doing
nothing loses. Falls over 190 pixels are deadly, steps up to 18 are walkable, and
a trebuchet reaches 950.

## Testing

Run `npm test`. For anything visual, also load the page, check the console, and
play what you changed. Opening `/#debug` exposes `window.DODOS` and stops the
automatic loop: step with `DODOS.tick(1 / 60)`. Software WebGL, common in headless
browsers, is very slow.

Known gaps: audio balance, touch, and frame rate on a range of real graphics
cards have not been checked.
