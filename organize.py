import bpy as b, os
scene=b.context.scene
groups={}
labels=['Tank • '+x for x in 'Jade Rust Gold Iris Azure Rose'.split()]+['Weapon • '+x for x in 'Shell Scatter Gyro Hammer Siphon Quake Comet Nova'.split()]+['Trail smoke','Muzzle flash']
for o in list(scene.objects):
 if o.type!='MESH':continue
 key=labels[int(o.name[5:7])] if o.name.startswith('Cell') else 'Animated blast' if o.name.startswith('Detonation') else 'Terrain'
 if key not in groups:
  col=groups[key]=b.data.collections.new(key)
  scene.collection.children.link(col)
  col.hide_viewport=col.hide_render=key in ('Terrain','Animated blast')
 o.hide_set(False);o.hide_render=False
 for col in list(o.users_collection):col.objects.unlink(o)
 groups[key].objects.link(o)
for area in b.context.screen.areas:
 if area.type=='VIEW_3D':area.spaces.active.region_3d.view_perspective='CAMERA'
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('EmberRidge.blend'),compress=True)
