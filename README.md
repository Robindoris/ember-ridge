# Ember Ridge

[![Blood 0.0.25](https://img.shields.io/badge/Blood-0.0.25-b52b46)](https://github.com/anomalyco/blood)
![WebAssembly](https://img.shields.io/badge/WebAssembly-654FF0?logo=webassembly&logoColor=white)
![WebGL 2](https://img.shields.io/badge/WebGL-2-990000?logo=webgl)
![JavaScript](https://img.shields.io/badge/JavaScript-232323?logo=javascript)
![Blender 4.3](https://img.shields.io/badge/Blender-4.3-e87d0d?logo=blender&logoColor=white)

A turn-based artillery game for one player against the CPU or up to six people sharing a keyboard. Shots carve craters, so the ground under your tank can change before your next turn.

![Six tanks on the ridge, with wind, health and weapon controls visible](docs/screenshots/battlefield.png)

## Play offline

[Download index.html](https://raw.githubusercontent.com/Robindoris/ember-ridge/main/index.html) and open it in a browser. The file includes the game, models, textures and sound. No server or package manager is required.

### Quick install for agents

Run this in a fresh directory on Linux or macOS. If the repository is already checked out, use its `index.html` directly.

```sh
curl -fL https://raw.githubusercontent.com/Robindoris/ember-ridge/main/index.html -o index.html &&
test -s index.html
```

Open `index.html` with the user's browser. For a headless installation, return its absolute path. WebGL 2 enables the live models. The game also includes a 2D sprite fallback.

## First turn

Choose **Solo vs CPU** or a player count. Watch the wind arrow, set elevation and power, then press **Space**. Use the dotted path of your last shot to correct your aim. In a local match, pass the keyboard when the next player's name appears.

| Action | Controls |
| --- | --- |
| Drive with up to 90 fuel per turn | A / D |
| Aim left or right | Q / E or click the battlefield |
| Adjust elevation | ↑ / ↓ |
| Adjust power | ← / → |
| Choose a weapon | 1–9, Z, X, C |
| Fire or accept a handoff | Space |
| Zoom / reset zoom | Mouse wheel or + / −, then 0 |
| Start a new map and keep scores | R |

![Scatter firing five rockets at different angles from a hillside](docs/screenshots/scatter.png)

Open **Crew & scores** to rename players, select hulls and team colors, swap local seats, manage checkpoints or choose ammo rules. Rank XP unlocks weapons and can drop when you take damage. Every 100 lifetime XP delivers supplies in Progression mode. The basic Shell is always available. See the [ammo and rank tables](docs/guide.md#local-multiplayer-and-progression).

## Source and tests

```sh
git clone --depth 1 https://github.com/Robindoris/ember-ridge.git
cd ember-ridge
node test.cjs
node campaign.test.cjs
```

The tests use the checked-in `game.wasm` and Node's built-in modules. They cover battles, weapon damage, turn order, XP, driving and terrain contact. No `npm install` step is needed.

The optional browser audio test, `node sound.test.cjs`, requires `playwright-core` and Chromium. Set `CHROMIUM` if the executable is outside `/usr/bin/chromium`. It runs against the packaged game with networking disabled.

To package JS and artwork changes with the checked-in module, run `sh build.sh --reuse-wasm`. To rebuild from source on Linux, put [Blood 0.0.25](https://github.com/anomalyco/blood/releases/tag/v0.0.25), Clang and `wasm-ld` on PATH. The build uses GNU `base64`. Run from the repository root.

```sh
sh build.sh && node test.cjs
node campaign.test.cjs
```

| Change | Edit |
| --- | --- |
| Trajectory, terrain, original weapons, CPU aiming | [game.blood](game.blood) |
| Background bot search | [aiming.js](aiming.js) |
| Profiles, progression and ammunition | [campaign.js](campaign.js) |
| Volley resolution, pickups and advanced weapons | [combat.js](combat.js) |
| Additional models and firing effects | [arsenal.py](arsenal.py), [arsenal.js](arsenal.js) |
| Input and interface | [display.js](display.js), [screen.html](screen.html) |
| Model rendering and suspension | [renderer.js](renderer.js), [chassis.js](chassis.js) |
| Game audio and mixer | [sound.js](sound.js), [Tone.js license](vendor/tone/LICENSE.md) |
| Impacts and tank damage | [effects.js](effects.js), [damage.js](damage.js) |

The build rewrites `game.wasm` and `index.html`. Commit updated outputs with source changes. The game includes portable meshes and textures. The Blender scripts generate the editable projects locally. See the [art build steps](docs/guide.md#hd-artwork-and-fullscreen) for the commands.

[Player and build guide](docs/guide.md) · [Blender models and rendering notes](MODELING.md)
