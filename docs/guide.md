# Ember Ridge player and build guide

Open index.html in a browser. Choose solo or two to six players on one keyboard.
Aim up or down, adjust power with left or right, and press Space to fire.
Press F to reverse the gun. Follow the wind arrow and your previous shot's
dotted path. Splash damage can hit your own tank. R generates a new map.

Blood 0.0.25 handles terrain, shots, wind, hits, craters, turns, victory
and computer aiming in game.blood. display.js hosts the WebAssembly module,
draws the scene and handles browser input, timing and random seeds.

To rebuild on Linux, put blood, clang and wasm-ld on PATH and run
`sh build.sh`. Run `node test.cjs` for battles, driving, terrain contact and weapon tests.
The generated index.html embeds game.wasm and needs no server.

## Local multiplayer and progression

Local multiplayer is the default. After each shot, pass the keyboard and
press Space or Ready to start the next turn. Replay rotates the starting seat. Changing the player count starts a new map. Eliminated players are skipped until one tank remains.
Each seat earns 10 XP per completed shot, 15 extra per enemy damaged,
and 25 for winning. Progress and weapon choices are saved in browser local
storage when available, separately for solo and multiplayer.

Select a weapon with the armory buttons or number keys.

| Key | Weapon | XP | Effect |
|---|---|---|---|
| 1 | Shell | 0 | Standard shot, up to 65 damage |
| 2 | Scatter | 20 | Five rockets in a fan, up to 24 damage each |
| 3 | Gyro | 55 | Ignores wind, up to 65 damage |
| 4 | Hammer | 100 | Narrow damage radius, up to 95 damage |
| 5 | Siphon | 140 | Heals half the enemy HP removed, up to 50 damage |
| 6 | Quake | 190 | Ground wave reaches 200 pixels horizontally, up to 40 damage |
| 7 | Comet | 250 | Lower gravity for longer shots, up to 75 damage |
| 8 | Nova | 320 | Large crater and blast, up to 85 damage |

Local player slots retain XP across changes in player count. The first two
slots also import prior local saves when available.

## HD artwork and fullscreen

Click Fullscreen to enter browser fullscreen and Escape to leave. Landscape
works best. The battlefield preserves its aspect ratio at 2880 × 1560.
All five WebP sheets are embedded in index.html for offline play.

The source scripts generate EmberRidge.blend and Rockets.blend locally.
EmberRidge.blend opens on the tank and weapon atlas. The Terrain and
Animated blast collections are hidden by default. Toggle them in the Outliner
and hide the atlas collections to inspect them. The blast uses frames 1–12.
The 3072 × 3072 atlas contains 768-pixel cells. Each blast frame is 512 × 512.
The 2D fallback layers pre-rendered assets over Blood’s collision surface.

To regenerate from scratch in this directory (overwrites the Blender project
and artwork), use Blender 4.3 and ImageMagick 7, then rebuild the game.

    blender -b --factory-startup --python-exit-code 1 -P forge.py
    blender -b --factory-startup EmberRidge.blend --python-exit-code 1 -P organize.py
    blender -b --factory-startup --python-exit-code 1 -P rockets.py
    blender -b --factory-startup --python-exit-code 1 -P export3d.py
    sh art.sh
    sh build.sh

## Driving, camera and audio

Hold A or D to drive the active tank left or right before firing. Each turn
starts with 90 fuel. Tanks stop at live tanks and map boundaries. F changes
the direction of fire independently of travel.

Zoom with the mouse wheel, + and − keys or header buttons. Press 0 or click
the percentage to restore the full map. At higher magnification the camera
follows the tank and its projectile. The Sound button mutes all effects.

The forge.py script runs strata.py to build the sandstone material. The build embeds engine.mp3, cannon.mp3 and impact.mp3.


## XP loss

An enemy hit costs 1 XP per 5 HP actually removed, rounded up. For example,
65 damage costs 13 XP, but finishing a tank with 6 HP costs only 2 XP.
Each splash target pays separately. Self-damage and misses cost no XP.
XP cannot fall below zero. Dropping below a weapon's threshold locks it
again. If equipped, it is replaced by Shell. The scoreboard shows the
deduction in red until the next shot. Damage penalties persist across maps.

## Direction and scores

Q or the Left button aims left. E or the Right button aims right. F toggles direction. Click
either side of the tank to face that way. Clicking above the turret also
sets elevation. Adjust power separately and use Space to fire.

Scores tracks wins, XP and equipped weapons. Progress autosaves locally.
Save scores stores one separate checkpoint per mode and player count.
Reset scores clears the current seats and starts a fresh map after
confirmation. Restore starts a new map with the checkpoint. Local seats
share progress across player counts, while solo scores are independent.
A new map or R leaves scores alone.

## Rockets and blast effects

Unlock Scatter at 20 XP and press 2. Five rockets fly at different angles
and speeds, with separate terrain and tank collisions. The turn ends after
all five have landed or left the battlefield. The 10 XP shot reward is
paid once. Each enemy hit grants 15 XP once, and damage penalties use the
total HP removed from each target during the volley.

Rockets.blend holds eight projectile models. The game uses rockets.webp
for the flight visuals and effects.js for trails and weapon-specific blasts.

## Hit reactions

The simulation records damage and the blast offset for each tank and rocket
before excavating the crater. Direct hits show turret, hull or track feedback.
Splash marks face the blast. Pitted armor and scorch marks follow a tank for
the round. Smoke starts at 65 HP and fire at 30 HP. Knocked-out tanks leave
a cosmetic wreck. Fragments, rocking and flames do not inflict extra damage
or change aiming, movement or collision rules.

## Fixed 2.5D view

The default 2.5D mode places live Blender meshes over a 2D battlefield.
The camera stays side-on while zooming and following a shot. The model
button switches to pre-rendered sprites without changing the map or turn.
Sprites also work while the 3D assets load and in browsers that lack
WebGL 2 or gzip DecompressionStream.

Blood calculates track support from the ground across the width of the
tank. Terrain edits settle before it recomputes the track height and grade.
The hit center and muzzle use this same pose. The graphics layer animates
rotation of the wheels, belt flex, recoil and the drop after a crater forms.
The terrain is a height map, so tanks can bridge small holes and the ground
cannot form overhangs. Q, E and F traverse the gun independently of the hull.
See [MODELING.md](../MODELING.md) for design references and export notes.
