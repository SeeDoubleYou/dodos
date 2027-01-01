# Dodos

A comedic paper-craft puzzle game for the browser in 2.5D, and a homage to the
classic **Lemmings** (DMA Design, 1991).

They cannot fly. They cannot think. They can only walk. Hand out jobs, place
questionable machinery, and bring enough of the flock home before the species
goes extinct again.

**[Play it now](https://seedoubleyou.github.io/dodos/)**

## Features

- Twenty-four handmade levels in a world of cut paper: eight lessons, and sixteen where you are on your own
- Desert, forest and snow, by day, at sunset and at night, with a moon that sleeps through all of it
- Ground you can dig and bash through, in any direction the dodos happen to face
- A code for every level you reach, to continue on another device
- Eight breeds of paper dodo in six loud plumages, none of them bright
- Dodos that talk, with a vocabulary of seven words
- English and Dutch. The browser picks, and the title screen and pause menu can switch

## Tools

| Key | Tool            | What it does                                                                                         |
| --- | --------------- | ---------------------------------------------------------------------------------------------------- |
| 1   | Dig down        | Digs a shaft until there is air below                                                                |
| 2   | Bash sideways   | Goes through a wall, head first                                                                      |
| 3   | Build stairs    | Lays twelve steps upward                                                                             |
| 4   | Block           | Turns everybody around. Click the blocker again to release it                                        |
| 5   | Umbrella        | Makes any fall safe                                                                                  |
| 6   | Teleporter pair | Stands only on flat grass, not on mud, ice, brambles or mushrooms. Wears out after a number of dodos |
| 7   | Trebuchet       | Press where it stands, drag to where the dodos should land. On touch: tap, drag the target, Build    |
| 8   | Trampoline      | Softens a deadly fall and throws the dodo up again, so it only helps if the next ledge is higher     |
| 9   | Climb walls     | Goes up any wall, steel too. An overhang sends the dodo back down                                    |
| 0   | Go boom         | Three seconds later the dodo and the ground around it are gone                                       |
| -   | Dig diagonally  | Digs a slope that the others can walk both ways                                                      |

Dodos turn around at walls and blockers, never at a ledge. Steel cannot be dug. The sea cannot be swum.

## Controls

| Input                                                    | Action                                                    |
| -------------------------------------------------------- | --------------------------------------------------------- |
| Click a dodo on the title screen                         | It has opinions about that                                |
| Click                                                    | Give the chosen tool to a dodo, or place it               |
| Arrow keys, A and D, mouse wheel, or drag the background | Look around                                               |
| P or Escape                                              | Pause menu, with a description of every tool              |
| F                                                        | Three times faster                                        |
| X, twice                                                 | Nuke everybody who is left, for when only blockers remain |
| R                                                        | Restart the level                                         |
| M / N                                                    | Dodo sounds / music on or off, also in the pause menu     |

The game is made for a computer. Touch works too, best with the phone sideways,
but it has not been tuned on real devices.

## Run it locally

There is no build step. Serve the folder with any static server:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>. You need WebGL 2 and an internet connection,
because three.js loads from jsDelivr and the font from Google Fonts. The tests
need only Node.js 22 or newer: `npm test`.

## The original Lemmings

Dodos is a tribute, not a port. It has its own name, characters, levels, art,
music and code, and is not affiliated with the owners of Lemmings or with the
projects below. To read about or play the classic:

- [Lemmings on Wikipedia](<https://en.wikipedia.org/wiki/Lemmings_(video_game)>):
  history of the 1991 game
- [Lemmings.ts](https://github.com/tomsoftware/Lemmings.ts): a browser remake of
  the original by tomsoftware

## License

[MIT](LICENSE), except for the dodo voices in `sounds/`. Those were generated with
[ElevenLabs](https://elevenlabs.io) and fall under its terms. [three.js](https://threejs.org) (MIT) and the font Baloo 2 (SIL
Open Font License) are loaded at runtime under their own licenses.
