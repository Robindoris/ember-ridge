# Ember Ridge art notes

Generate the editable projects using the [build guide](docs/guide.md#hd-artwork-and-fullscreen), then open EmberRidge.blend in Blender 4.3. The default camera shows the four-by-four sprite sheet. Each tank and cannon has its own collection. The circular breech is the rotation pivot in the game. With a tank selected, use Numpad . to frame it. Repeated hardware shares mesh data, so use Make Single User before changing the shape of one linked part.

## Design and references

- [Blender bevel modifier](https://docs.blender.org/manual/en/4.3/modeling/modifiers/generate/bevel.html) informed the armor edges. Small bevels catch highlights while weighted normals keep the plate faces looking flat. The broad outlines of the radar, dome, rack and exhaust pipes distinguish vehicles when the wheel bolts are too small to see.
- [Blender bump node](https://docs.blender.org/manual/en/4.3/render/shader_nodes/displacement/bump.html) explains how a height input changes the surface normal. Metal grain uses shader noise for roughness and fine relief. The wheel rings, rivets, cooling fins and guard rails are actual geometry.
- [Blender displacement](https://docs.blender.org/manual/en/5.0/modeling/modifiers/deform/displace.html) informed the approach to changing silhouettes. The generator offsets the smoke vertices directly with fractal noise. Animated lobes rise and expand over 12 rendered frames.
- [Blender Voronoi texture](https://docs.blender.org/manual/en/5.3/render/shader_nodes/textures/voronoi.html) describes distance to cell edges. The sandstone material uses that distance to cut dark seams through layered sediment and grain.

## Scale and integration

The atlas contains six hulls, eight weapons, smoke and fire in row-major order. Each tile covers ten Blender units. Tank and gun sprites are composited independently so elevation and direction remain adjustable. The gameplay surface still comes from Blood. The browser clips the sandstone render to the current terrain after every hit.

The Blender source is editable. The build scripts regenerate from Python, so save manual Blender edits separately before regenerating. See README.md for commands.

## 2.5D rendering and track contact

[Epic's side-scroller variant](https://dev.epicgames.com/documentation/en-us/unreal-engine/variants-in-game-templates) illustrates a locked side camera and constrained movement. [Blender's orthographic projection guide](https://docs.blender.org/manual/en/4.3/editors/3dview/navigate/projections.html) explains why object size stays consistent at different depths. Ember Ridge uses a fixed projection for the dynamic meshes. The alpine skyline and sandstone are separate 2D layers. Their camera never orbits.

[Unity's WheelCollider notes](https://docs.unity3d.com/jp/current/ScriptReference/WheelCollider.html) describe sampling ground beneath a wheel and allowing suspension travel. [Godot Raycast Vehicles](https://github.com/lucasw/godot_raycast_vehicles) demonstrates distributing contacts across tracks. Ember Ridge uses its existing height map directly. Blood estimates grade from nine pairs of samples and checks 45 columns against the tread's straight lower run and rounded ends. The simulation solves a resting pose, with bounded visual suspension travel in chassis.js. It does not simulate a separate rigid body for each track link.

The mesh exporter packs local hub centers as vertex attributes for spinning wheels. The visual mesh follows Blood's grade independently of gun direction. The generated editable assets are EmberRidge.blend and Rockets.blend. The 2D fallback also uses the refreshed Blender renders.

## Advanced arsenal

Run `blender -b --factory-startup --python-exit-code 1 -P arsenal.py` from the project directory. This writes the local editable Arsenal.blend inspection scene and portable arsenal.gz. The generator shares the triangle packing code in export3d.py. Meshes 24–27 are launchers, 28–31 are rounds and 32 is the case. Each model is exported at the origin before arranging the inspection scene. Runtime animation is driven by the shot clock in combat.js and arsenal.js. Run `sh build.sh --reuse-wasm` to embed the new pack in index.html.
