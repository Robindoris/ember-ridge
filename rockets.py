"""Eight projectile variants, pointing along +X. Four columns, two rows."""
from pathlib import Path
src=Path('forge.py').read_text()
exec(src[:src.index('for j,m in enumerate(paints):')])
def taper(x,length,start,end,mat):
 bm=bmesh.new()
 bmesh.ops.create_cone(bm,cap_ends=True,segments=48,radius1=start/2,radius2=end/2,depth=length,matrix=Matrix.Rotation(pi/2,4,'Y'))
 mesh=b.data.meshes.new('Fairing');bm.to_mesh(mesh);bm.free()
 mesh.materials.append(mat)
 obj=b.data.objects.new(group+' fairing',mesh);S.collection.objects.link(obj)
 obj.location=(X+x,0,Z)
 for f in mesh.polygons:f.use_smooth=len(f.vertices)==4
def fin(x,h,sign,mat):
 shape=[(0,.35),(-1.3,h),(-2.01,h),(-1.73,.35)]
 mesh=b.data.meshes.new('Swept stabilizer')
 mesh.from_pydata([(X+x+a,y,Z+sign*v) for y in (-.11,.11) for a,v in shape],[],[(0,1,2,3),(7,6,5,4)]+[(k,(k+1)%4,(k+1)%4+4,k+4) for k in range(4)])
 mesh.materials.append(mat)
 obj=b.data.objects.new(group+' fin',mesh);S.collection.objects.link(obj)
 mod=obj.modifiers.new('Edges','BEVEL');mod.width=.045;mod.segments=2
for j,name in enumerate('Shell Scatter Gyro Hammer Siphon Quake Comet Nova'.split()):
 X=j%4*10-15;Z=2.5-j//4*5;group=name
 d=[1.36,1.1,1.24,2.1,1.38,1.76,1,1.84][j]
 light=cores[j];accent=[amber,paints[1],paints[4],brass,paints[0],amber,paints[3],paints[5]][j]
 pipe(-.32,0,5.95,d,ivory if j%2==0 else steel)
 taper(3.55,1.82,d,.13 if j not in (3,5) else .83,accent)
 taper(-3.65,.85,d*.56,d,steel)
 taper(-4.18,.54,d*.94,d*.53,black)
 pipe(-4.46,0,.13,d*.82,light)
 for x,w,mat in [(-3.17,.23,brass),(-2.82,.18,black),(-2.51,.19,light),(1.72,.44,accent),(2.14,.18,black),(2.51,.25,light)]:
  pipe(x,0,w,d*1.1,mat)
 for n in range(4):pipe(-4.39+n*.092,0,.044,d*(.98-.07*n),brass)
 for n in range(3):pipe(2.75+n*.135,0,.048,d*(.96-.064*n),trim)
 for side in (-1,1):
  part(-1.69,-d*.4,side*d*.31,1.15,.095,.082,brass)
  fin(-1.66,1.44+.21*(j%4),side,accent)
  if j in (1,2,6,7):fin(1.43,1.07+.1*(j%3),side,trim)
 part(-.42,-d*.5,0,3.55,.14,d*.52,black)
 for k in range(3+j%4):
  part(-1.65+k*.45,-d*.5-.09,0,.28,.09,.38,light,rot=-.32)
 for k in range(7):disc(-1.68+k*.44,-d*.4,d*.33,.094,trim)
 if j in [3,5,7]:
  for k in range(3):pipe(.44+k*.4,0,.2,d*1.21,brass if k!=1 else light)
 if j==4:
  for x in [-1,0,1]:disc(x,-1,0,.55,light)
render('rockets',0,0,40,3072,768)
for key in 'Shell Scatter Gyro Hammer Siphon Quake Comet Nova'.split():
 col=b.data.collections.new(key);S.collection.children.link(col)
 for o in list(S.collection.objects):
  if o.name.startswith(key+' '):col.objects.link(o);S.collection.objects.unlink(o)
for area in b.context.screen.areas:
 if area.type=='VIEW_3D':area.spaces.active.region_3d.view_perspective='CAMERA'
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('Rockets.blend'),compress=True)
