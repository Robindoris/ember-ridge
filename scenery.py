from pathlib import Path
src=Path('forge.py').read_text()
exec(src[:src.index('steel=')])
exec(Path('alpine.py').read_text())
# Refresh only the backdrop collections in the existing editable project.
destination=os.path.abspath('EmberRidge.blend')
if os.path.exists(destination):
 temp='/tmp/ember-alpine.blend'
 b.data.libraries.write(temp,set(ridges))
 b.ops.wm.open_mainfile(filepath=destination)
 terrain=b.data.collections['Terrain']
 for obj in list(terrain.objects):
  if obj.name!='Basalt':b.data.objects.remove(obj,do_unlink=True)
 with b.data.libraries.load(temp) as (src,dst):
  dst.objects=src.objects
 for obj in dst.objects:
  terrain.objects.link(obj)
  obj.hide_render=False
 b.context.preferences.filepaths.save_version=0
 b.ops.wm.save_as_mainfile(filepath=destination,compress=True)
