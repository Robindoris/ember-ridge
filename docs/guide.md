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
Open **Crew & scores** to edit callsigns (12 characters), change hulls and team colors, or swap two local profiles using the first dropdown. Profile changes save locally. Swaps and ammo rule changes start a new map. Solo has separate careers for the player and CPU.

Earn 10 XP for a completed shot, 15 per enemy damaged per turn, 5 for a direct enemy hit once per volley, 20 per enemy eliminated and 25 for winning. Burning ground credits its owner. Accuracy counts shots that damaged an enemy during the volley. Rank XP pays damage penalties. Lifetime XP counts only positive awards.

| Key | Rank | Weapon | XP | First grant / refill / cap | Effect |
|---|---|---|---:|---|---|
| 1 | Recruit | Shell | 0 | Unlimited | Standard shell, up to 65 damage |
| 2 | Private | Scatter | 20 | 8 / 5 / 25 | Five rockets, up to 24 each |
| 3 | Corporal | Gyro | 55 | 7 / 4 / 20 | Ignores wind, up to 65 |
| 4 | Sergeant | Hammer | 100 | 6 / 3 / 15 | Narrow blast, up to 95 |
| 5 | Lieutenant | Siphon | 140 | 5 / 3 / 15 | Heals half the enemy HP removed, up to 50 damage |
| 6 | Captain | Quake | 190 | 4 / 2 / 12 | Ground wave reaches 200 pixels, up to 40 |
| 7 | Major | Comet | 250 | 4 / 2 / 10 | Lower gravity, up to 75 |
| 8 | Commander | Nova | 320 | 3 / 2 / 8 | Large crater, up to 85 |
| 9 | Colonel | Inferno | 400 | 3 / 2 / 8 | Up to 50 plus 12 on each of the next two turns within 62 pixels |
| Z | General | Thunderbolt | 500 | 3 / 1 / 6 | Chains up to three tanks for 70, 40 and 22 |
| X | Warlord | Cluster Storm | 650 | 2 / 1 / 5 | Six bomblets at the apex, up to 21 each |
| C | Legend | Blackstar | 800 | 2 / 1 / 4 | Pulls tanks within 165 pixels up to 24 pixels and blasts for up to 88 |

One trigger pull costs one round. The first grant is paid only once per career. Re-earning a rank restores access to the balance left in storage. Old saves start with their current XP as lifetime XP and first grants for unlocked weapons.

- **Progression** refills all unlocked weapons every 100 lifetime XP. Every fifth package gives twice the usual refill, subject to caps. The supply animation is cosmetic.
- **Limited** keeps rank unlocks, first grants and battlefield pickups. Automatic refills are off.
- **Unlimited** leaves reserves untouched and removes pickups. Rank locks still apply.

Drive within 21 pixels of a crate to collect one refill. A star adds a rare round that automatically deals 8 extra splash damage within 75 pixels of the next impact, including friendly fire. Blast an opponent's cache within 42 pixels to steal one round for each unlocked weapon. A destroyed tank leaves salvage worth one round per unlocked weapon. A consumed personal cache becomes available again in the next 100 lifetime XP band. Starting a new map alone cannot refresh it.

Armor markings change every 1,000 earned XP, camouflage every 2,500 and prestige every 5,000. These affect appearance only. First blood requires one elimination, Veteran requires ten wins and Sharpshooter requires 70% accuracy over at least ten shots.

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
    blender -b --factory-startup --python-exit-code 1 -P arsenal.py
    sh art.sh
    sh build.sh

## Driving, camera and audio

Hold A or D to drive the active tank left or right before firing. Each turn
starts with 90 fuel. Tanks stop at live tanks and map boundaries. F changes
the direction of fire independently of travel.

Zoom with the mouse wheel, + and − keys or header buttons. Press 0 or click
the percentage to restore the full map. At higher magnification the camera
follows the tank and its projectile. The Sound button mutes all effects.

Press a key or click to enable browser audio. **Crew & scores** has separate sliders for battle sounds and interface cues. The Sound button mutes both. These settings persist in the browser independently of player profiles and score resets.

The offline build embeds [Tone.js](https://tonejs.github.io/) 15.1.22, engine.mp3, cannon.mp3 and impact.mp3. The mixer combines those recordings with synthesized effects, stereo positioning, a short echo and a limiter. The engine responds to slope and the flight whistle follows the projectile. Volleys use overlapping voices. The sound code uses its own random sequence so effects never alter aim or terrain.

The forge.py script runs strata.py to build the sandstone material.


## XP loss

An enemy hit costs 1 XP per 5 HP actually removed, rounded up. For example,
65 damage costs 13 XP, but finishing a tank with 6 HP costs only 2 XP.
Each splash target pays separately. Self-damage costs 1 XP per 10 HP, rounded up. Misses have no penalty.
XP cannot fall below zero. Dropping below a weapon's threshold locks it
again. If equipped, the highest unlocked weapon with ammo replaces it. The scoreboard shows the
deduction in red until the next shot. Damage penalties persist across maps.

## Direction and scores

Q or the Left button aims left. E or the Right button aims right. F toggles direction. Click
either side of the tank to face that way. Clicking above the turret also
sets elevation. Adjust power separately and use Space to fire.

Crew & scores tracks careers, ammunition, XP and equipped weapons. Progress autosaves locally.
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
for their flight visuals and effects.js for trails and weapon-specific blasts. Arsenal.blend contains the four advanced launchers, their rounds and the supply case. The browser builds 2D previews from arsenal.gz.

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
