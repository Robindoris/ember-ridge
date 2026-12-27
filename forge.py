"""Generate Ember Ridge's orthographic game art in Blender 4.3."""
import bpy as b, math, random, os
from mathutils import Vector,noise
from math import sin,cos,pi
random.seed(31)
r=random.uniform
b.ops.wm.read_factory_settings(use_empty=True)
S=b.context.scene
S.render.engine='CYCLES'
S.cycles.samples=9
S.cycles.use_auto_tile=False
S.cycles.use_denoising=False
S.cycles.max_bounces=2
S.render.film_transparent=True
S.render.resolution_percentage=100
S.view_settings.view_transform='AgX'
S.view_settings.look='AgX - Medium High Contrast'
S.world=b.data.worlds.new('Alpine dusk')
S.world.color=(.48,.54,.75)
b.ops.object.camera_add(location=(0,-55,0),rotation=(pi/2,0,0))
cam=S.camera=b.context.object
cam.data.type='ORTHO'
for rot,col,pow in [((.8,0,.7),(1,.79,.55),5),((-.85,0,1.3),(1,.45,.17),7),((1.7,0,-1),(.48,.71,1),2)]:
 b.ops.object.light_add(type='SUN',rotation=rot)
 light=b.context.object.data
 light.energy=pow;light.color=col;light.angle=.15
def material(name,color,metal=0,glow=0):
 m=b.data.materials.new(name);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF').inputs
 p['Base Color'].default_value=(*color,1)
 p['Metallic'].default_value=metal
 p['Roughness'].default_value=.38
 p['Emission Color'].default_value=(*color,1)
 p['Emission Strength'].default_value=glow
 return m
def render(name,x,z,width,w,h):
 cam.location.x=x;cam.location.z=z;cam.data.ortho_scale=width
 S.render.resolution_x=w;S.render.resolution_y=h
 S.render.filepath=os.path.abspath(name+'.png')
 b.ops.render.render(write_still=True)
steel=material('Gunmetal',(.09,.12,.17),.7)
black=material('Treads',(.014,.019,.027),.2)
trim=material('Brushed alloy',(.46,.51,.58),.8)
amber=material('Safety stripe',(1,.35,.025),.3)
paints=[material('Livery '+str(i),c,.32,.15) for i,c in enumerate([(.02,.85,.66),(1,.14,.03),(1,.67,.02),(.5,.2,1),(.04,.44,1),(1,.07,.45)])]
cores=[material('Reactor '+str(i),c,.1,3) for i,c in enumerate([(1,.65,.1),(1,.15,.02),(.1,.8,1),(.95,.06,.02),(.2,1,.4),(.8,.33,.06),(.3,.3,1),(.9,.1,1)])]
import bmesh
from mathutils import Matrix
from pathlib import Path
# Linked stock for repeated hardware, with bevels in model units.
stock={}
def part(x,y,z,w,d,h,m,kind='box',rot=0):
 key=(kind,w,d,h,m) if kind!="ball" else (kind,m,random.randrange(10))
 if key not in stock:
  bm=bmesh.new()
  if kind=='box':bmesh.ops.create_cube(bm,size=1)
  elif kind=='ball':bmesh.ops.create_icosphere(bm,subdivisions=4,radius=.5)
  else:
   axis='X' if kind=='wheel' else 'Y'
   bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=48 if w>.25 else 12,radius1=.5,radius2=.5,depth=1,matrix=Matrix.Rotation(pi/2,4,axis))
  if kind=='ball':
   offset=Vector((key[2]*2,1.2,0))
   for vert in bm.verts:
    vert.co*=1+.34*noise.fractal(vert.co*5+offset,.64,2,4)
  if kind!='ball':bmesh.ops.scale(bm,vec=Vector((w,d,h)),verts=list(bm.verts))
  mesh=b.data.meshes.new(m.name+' '+kind);bm.to_mesh(mesh);bm.free()
  mesh.materials.append(m)
  for face in mesh.polygons:face.use_smooth=True
  stock[key]=mesh
 o=b.data.objects.new(group+' • '+m.name,stock[key]);S.collection.objects.link(o)
 o.location=(X+x,y,Z+z);o.rotation_euler.y=rot
 if kind=='ball':o.scale=(w,d,h)
 elif min(w,d,h)>.065:
  mod=o.modifiers.new('Edge highlights','BEVEL')
  mod.width=min(.105,min(w,d,h)*.17);mod.segments=3;mod.harden_normals=True
  o.modifiers.new('Flat armor faces','WEIGHTED_NORMAL').keep_sharp=True
 return o
def cell(i):
 global X,Z,group
 X=i%4*10-15;Z=15-i//4*10;group='Cell %02d'%i
def disc(x,y,z,size,m,depth=.09):
 return part(x,y,z,size,depth,size,m,'wheel')
def bolts(x,y,z,rad,n,size=.065,mat=trim):
 for i in range(n):
  a=i*2*pi/n
  disc(x+rad*cos(a),y,z+rad*sin(a),size,mat,.05)
def pipe(x,z,length,width,m):part(x,0,z,length,width,width,m,'pipe')
def finish(m):
 tree=m.node_tree;link=tree.links.new
 n=tree.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=38;n.inputs['Detail'].default_value=5
 link(tree.nodes.new('ShaderNodeTexCoord').outputs['Object'],n.inputs[0])
 bump=tree.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.28;bump.inputs['Distance'].default_value=.016
 p=tree.nodes.get('Principled BSDF')
 link(n.outputs[0],bump.inputs['Height']);link(bump.outputs[0],p.inputs['Normal']);link(n.outputs[0],p.inputs['Roughness'])
for mat in paints+[trim,steel,black,amber]:finish(mat)
brass=material('Heat-treated bronze',(.49,.21,.057),.72)
ivory=material('Stencils',(.94,.89,.73),.15)
for j,m in enumerate(paints):
 cell(j)
 part(0,0,-.8,7.4,2.1,1.64,black)
 for side in (-1,1):
  disc(side*3.48,-.77,-.8,1.64,black,.97)
  for i in range(8):
   a=pi*(i+.5)/8
   part(side*(3.46+.84*sin(a)),-1.14,-.8+.84*cos(a),.3,.52,.15,steel,rot=side*a)
 for i in range(-10,11):
  part(i*.335,-1.15,-1.64,.302,.52,.16,steel)
  disc(i*.335,-1.434,-1.63,.081,trim)
 wheels=[7,6,5,8,6,7][j]
 for i in range(wheels):
  x=6.75*(i/(wheels-1)-.5)
  radius=min(1.38,6.65/(wheels-1))
  # Index bolts and a rotating indicator on each hub.
  part(x+.119*radius,-1.585,-.83,.146*radius,.045,.064,ivory)
  for k,(ratio,mat) in enumerate([(1,black),(.88,trim),(.78,steel),(.59,black),(.42,m),(.24,steel),(.13,brass)]):
   disc(x,-1.1-k*.061,-.83,ratio*radius,mat,.14)
  bolts(x,-1.54,-.83,radius*.32,8)
 part(0,0,.2,8.35,2.74,.81,steel)
 for side in [-1,1]:
  part(side*4.08,0,.09,.75,2.78,.42,m,rot=.72*side)
  part(side*3.91,-1.5,.18,.39,.2,.26,cores[0 if side>0 else 3])
 for i in range(-2,3):
  x=i*1.52
  part(x,-1.46,.12,1.44,.27,.76,m,rot=.05*i)
  part(x,-1.62,.28,1.18,.06,.12,steel)
  for dx in [-.49,.49]:disc(x+dx,-1.68,.27,.095,trim)
  for stripe in range(3):part(x-.2+stripe*.18,-1.62,-.04,.08,.04,.22,ivory if i==0 else black,rot=.42)
 part(-.32,0,.88,5.25,2.3,.79,black)
 part(-.23,0,.82,5.74,2.58,.22,trim)
 roof=[2.19,2.48,2.05,2.32,2.22,2.58][j]
 part(-.34,0,1.53,4.59,2.44,roof-1,m)
 for sign in (-1,1):
  part(-.34+sign*2.15,0,1.52,.83,2.52,1.25,m,rot=sign*.54)
 part(-.35,0,roof,3.98,2.3,.22,steel)
 part(-1.28,0,roof+.21,1.2,1.46,.27,m)
 part(-1.47,-1.25,1.58,1.72,.24,.8,steel)
 for i in range(7):part(-2.11+i*.211,-1.4,1.58,.113,.11,.58,black,rot=.18)
 part(.74,-1.28,1.55,1.27,.25,.56,black)
 part(.74,-1.45,1.55,.97,.12,.19,cores[2])
 for n in range(4):disc(.23+n*.34,-1.31,1.1,.084,trim)
 for n in range(1+j%3):
  part(-2.44+n*.3,0,2.62,.055,.09,2.45-n*.39,steel,rot=-.14)
  disc(-2.61+n*.33,0,3.83-n*.19,.112,cores[j])
 # Upper track guides, bumper hinges and identification panels.
 for side in (-1,1):
  part(side*3.14,-.47,.72,1.1,1.78,.26,black)
  for n in range(5):part(side*(2.76+n*.19),-1.37,.72,.10,.08,.23,trim,rot=-.32)
  part(side*3.23,-1.67,.04,.69,.08,.32,steel)
  for n in range(3):part(side*(3.04+n*.19),-1.74,.04,.11,.08,.24,amber,rot=-.32)
  part(side*1.93,-1.21,roof-.13,.36,.19,.15,brass)
 for k in range(9):part(-1.6+k*.39,-1.28,.77,.23,.17,.13,brass if k%4==0 else steel)
 part(-1.46,-1.44,1.11,1.72,.13,.075,brass)
 for i in range(3):disc(-2.01+i*.49,-1.49,1.98,.089,ivory)
 # Rangefinder, exhaust stacks, radar, drone rack, sensor dome, rocket pod.
 if j==0:
  part(.44,0,2.52,1.15,.85,.58,m);part(.61,-.48,2.55,.59,.13,.21,cores[2])
 elif j==1:
  for i in range(2):
   part(-3.45+i*.58,0,1.39,.42,1.3,1.58,steel,rot=-.22)
   part(-3.62+i*.58,0,2.1,.5,1.31,.27,brass,rot=-.22)
 elif j==2:
  part(-.3,0,2.75,.31,.52,1.26,steel)
  part(-.36,0,3.29,2.15,.7,.41,m,rot=.24)
  for i in range(6):part(-1.08+i*.28,-.38,3.47-i*.068,.14,.08,.23,black,rot=.24)
 elif j==3:
  for i in range(3):
   part(-3.55+i*.4,-.14,1.68,.33,1.58,1.75,steel,rot=.44)
   part(-3.22+i*.4,-.14,2.36,.33,1.64,.21,m,rot=.44)
 elif j==4:
  part(.23,0,2.38,1.83,1.67,1.46,steel,'ball')
  disc(.25,-.84,2.59,.48,cores[2])
 else:
  part(-.16,0,3.02,2.57,1.6,.89,steel)
  for i in range(4):
   disc(-1+i*.56,-.83,3,.48,black);disc(-1+i*.56,-.91,3,.28,amber)
for j,m in enumerate(cores):
 cell(j+6)
 thick=[.78,.5,.68,1.56,.86,1.18,.56,1.31][j]
 for z in ([-.58,.58] if j==1 else [0]):
  for sign in (-1,1):
   part(-1.22,-thick*.92,z+sign*thick*.57,2.44,.14,.12,brass)
   part(-.12,-thick*.92,z+sign*thick*.57,1.02,.16,.09,trim)
  for n in range(4):pipe(2.91+n*.335,z,.06,thick*1.47,brass)
  pipe(0,z,8,thick,steel)
  pipe(-1.47,z,3.39,thick*1.52,trim)
  for k in range(6):
   pipe(-2.81+k*.49,z,.24,thick*1.85,m if k in [1,4] else black)
  pipe(3.55,z,1.55,thick*1.39,black)
  for x in [2.83,4.24]:pipe(x,z,.15,thick*1.65,trim)
  for i in range(3):part(3.16+.34*i,-thick*.69,z,.16,.09,thick*.66,m,rot=-.19)
  for sign in (-1,1):
   if j in [2,6,7]:
    offset=[0,0,.94,0,0,0,.72,1.24][j]
    part(1.7,0,sign*offset,4.7,1,.29,trim,rot=-sign*.09)
    part(1.7,-.53,sign*offset,4.5,.1,.13,m,rot=-sign*.09)
   if j in [3,5]:
    part(.72,0,sign*thick*.82,3.58,1.32,.48,brass if j==3 else steel)
    for k in range(6):part(-.6+k*.48,-.68,sign*thick*.82,.23,.09,.28,black,rot=-.4)
   if j==6:
    part(-1.39,0,sign*.91,2.4,.74,.38,steel,rot=sign*.39)
  if j==0:
   pipe(1.2,z,1.73,1.07,brass)
   for k in range(5):pipe(.6+k*.3,z,.12,1.14,steel)
  if j in [2,4,7]:
   for k in range(5):
    x=.34+k*.51
    pipe(x,z,.21,thick*(1.55+(.96 if j==4 else .48)*sin(pi*k/4)),m if k%2 else brass)
  if j==5:
   for k in range(3):pipe(1.47+k*.47,z,.26,2.75,steel)
  if j==7:
   for sign in (-1,1):
    for k in range(4):part(-1.21+k*.61,0,sign*(1.43-k*.14),.41,1.14,1.45-k*.18,brass,rot=sign*-.37)
 for k,(w,mat) in enumerate([(2.27,steel),(1.96,trim),(1.7,black),(1.37,brass),(1.11,steel),(.81,m),(.52,trim),(.31,black)]):
  disc(-3.64,-1.32-k*.074,0,w,mat,.14)
 bolts(-3.64,-1.63,0,.8,10,.126)
# Distort each fire and smoke lobe at several scales.
smoke=[material('Ash',c) for c in [(.09,.077,.08),(.19,.17,.16),(.32,.3,.29)]]
fire=[material('Burn',c,0,g) for c,g in [((1,.036,.001),2),((1,.22,.006),5),((1,.72,.07),10)]]
for j in range(2):
 cell(14+j)
 for k in range(116):
  a=k*2.4;rad=3.25*(k/116)**.5;size=r(1.24,2.96)-.14*rad
  part(rad*cos(a),rad+r(-1,1),rad*sin(a),size,size,size,fire[int(2.98-rad*.86)] if j else random.choice(smoke),'ball')
for mat in smoke+fire:finish(mat)
render('atlas',0,0,40,3072,3072)
# Animate individual combustion cells and ash rising in the updraft.
for o in list(S.objects):
 if o.type!='MESH':continue
 o.hide_render=True
 if not o.name.startswith(('Cell 14','Cell 15')):continue
 puff=o.copy();S.collection.objects.link(puff);puff.hide_render=False
 puff.name='Detonation '+o.name
 ash=o.name.startswith('Cell 14')
 delta=o.location-Vector((5 if ash else 15,0,-15))
 lift=r(2,5);speed=r(.8,1.3)
 for frame in range(1,14):
  t=frame/13
  f=min(1,t*3) if ash else sin(pi*min(1,t*1.25))**.55
  puff.scale=o.scale*f*speed
  puff.location=delta*(t**.5)*1.24+Vector((t*t*1.6,2 if ash else -2,t*lift-1))
  puff.keyframe_insert(data_path='scale',frame=frame)
  puff.keyframe_insert(data_path='location',frame=frame)
S.frame_end=13
for i in range(1,13):
 S.frame_set(i)
 render('fx%02d'%i,0,1.5,17,512,512)
for o in S.objects:
 if o.type=='MESH':o.hide_render=True
def terrain(name,z,base,layer):
 verts=[];faces=[]
 nx=560;ny=132
 for j in range(ny+1):
  v=j/ny
  for i in range(nx+1):
   x=(i/nx-.5)*40
   u=x+layer*7
   n=noise.fractal(Vector((u*.3,v*2,layer+.37)),.8,2,6)
   if layer==3:
    verts.append((x,0.55*n+.07*sin(v*64+x*.43+2*n),z+v*12))
   else:
    height=base+2*sin(.42*u)+1.2*sin(1.19*u)+3*n+.22*sin(14*u+4*n)
    verts.append((x,layer*10+v*7,z+v*height))
   k=len(verts)-1
   if i*j:faces.extend([(k-nx-2,k-nx-1,k),(k-nx-2,k,k-1)])
 mesh=b.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
 ob=b.data.objects.new(name,mesh);S.collection.objects.link(ob)
 mesh.materials.append(material(name,[(.088,.043,.09),(.22,.072,.089),(.48,.16,.12),(.15,.06,.05)][layer]))
 return ob
exec(Path("alpine.py").read_text())
rock=terrain('Basalt',0,0,3)
exec(Path('strata.py').read_text())
rock.hide_render=True
for o in S.objects:
 if o.name.startswith('Cell'):o.hide_render=False
 if o.name.startswith('Detonation'):o.hide_set(True)
cam.location.z=0;cam.data.ortho_scale=40
S.render.resolution_x=S.render.resolution_y=3072
S.render.filepath='//atlas.png'
S.frame_set(5)
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('EmberRidge.blend'),compress=True)
