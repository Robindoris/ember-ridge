"""Orthographic scenery in game coordinates. Run after the atlas render."""
from math import exp
random.seed(907)
def color(hexcode):
 return tuple((int(hexcode[i:i+2],16)/255)**2.2 for i in (0,2,4))
def mix(a,c,t):
 t=max(0,min(1,t))
 return tuple(x+(y-x)*t for x,y in zip(a,c))
def point(x,y,c):
 verts.append(((x-480)/24,layer*1.6,(520-y)/24));colors.append((*c,1))
 return len(verts)-1
def strip(x,y,Y,top,base):
 i=point(x,y,top);point(x,Y,base)
 if x>0:faces.append((i-2,i-1,i+1,i))
def finish_layer(name):
 mesh=b.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
 attr=mesh.color_attributes.new(name='Dusk',type='FLOAT_COLOR',domain='POINT')
 attr.data.foreach_set('color',[v for c in colors for v in c])
 ob=b.data.objects.new(name,mesh);S.collection.objects.link(ob)
 mat=b.data.materials.new(name);mat.use_nodes=True
 tree=mat.node_tree
 a=tree.nodes.new('ShaderNodeVertexColor');a.layer_name='Dusk'
 em=tree.nodes.new('ShaderNodeEmission')
 tree.links.new(a.outputs[0],em.inputs[0]);tree.links.new(em.outputs[0],tree.nodes.get('Material Output').inputs[0])
 mesh.materials.append(mat)
 ridges.append(ob)
def rough(x,seed):
 return noise.fractal(Vector((x/32,seed,2.1)),.86,2.1,6)
def line(x,pts):
 x=min(x,960)
 for (a,y),(b,z) in zip(pts,pts[1:]):
  if x<=b:return y+(z-y)*(x-a)/(b-a)
profiles=[
 [(0,279),(74,298),(181,317),(230,306),(349,357),(500,378),(650,356),(765,335),(826,310),(924,301),(960,271)],
 [(0,259),(94,267),(199,302),(301,289),(412,337),(578,348),(740,302),(838,299),(960,244)],
 [(0,233),(72,202),(111,223),(155,194),(226,257),(271,235),(340,275),(440,305),(480,289),(562,306),(666,282),(727,259),(807,226),(850,240),(913,202),(960,216)],
 [(0,211),(97,233),(197,164),(218,180),(245,148),(265,173),(294,188),(318,211),(338,202),(413,256),(440,244),(501,270),(560,252),(620,271),(701,224),(741,236),(831,169),(847,187),(873,179),(960,241)],
 [(0,199),(60,161),(153,226),(273,202),(391,185),(460,223),(508,206),(590,248),(684,217),(796,174),(909,219),(960,167)]]
ridges=[]
for layer in reversed(range(5)):
 verts=[];colors=[];faces=[]
 base=color(['20243d','534960','987381','df9790','ffbd93'][layer])
 top=color(['252740','403b5a','6b5876','a17083','e29588'][layer])
 def height(x):return line(x,profiles[layer])+rough(x,layer+.32)*[3,5,7,9,7][layer]
 for k in range(1921):
  x=k*.5; y=height(x)
  haze=exp(-((x-592)/174)**2)
  tint=mix(top,color('ffc090'),haze*layer*.155)
  strip(x,y,415,tint,base)
 finish_layer(['Near ridge','Blue valley','Foothills','Granite spires','Horizon'][layer])
 if layer in (2,3,4):
  verts=[];colors=[];faces=[]
  # Connected irregular facets, fading into the lower slopes.
  x=0
  while True:
   y=height(x)
   lit=(height(min(960,x+9))-y)*(1 if x<590 else -1)
   reach=max(4,(284-y)*r(.36,.86))
   shade=mix(top,color('ffe4bc' if layer==3 else 'ffa77b'),min(.79,max(0,lit*.085))*(.48 if layer!=3 else 1))
   if y<192 and layer==3:shade=mix(shade,color('ffe3cf'),.47)
   i=point(x,y,shade)
   point(x+(1 if x<590 else -1)*reach*r(.18,.58), y+reach,mix(top,base,.14))
   if i:faces.extend([(i-2,i-1,i),(i,i-1,i+1)])
   if x==960:break
   x=min(960,x+r(3,14))
  finish_layer('Sunlit facets '+str(layer))
  for v in ridges[-1].data.vertices:v.co.y-=.03
 if layer<2:
  verts=[];colors=[];faces=[]
  for k in range(810):
   x=r(0,960); y=height(x)+2
   h=r(4,21 if layer==0 else 10)*(.62+.44*abs(sin(x*.044)))
   tint=mix(top,base,r(0,.35))
   for n in range(5):
    w=h*(.074+.028*n);z=y-h+n*h*.16
    i=point(x,z,tint);point(x-w,z+h*.38,tint);point(x+w,z+h*.38,tint)
    faces.append((i,i+1,i+2))
  finish_layer('Fir line '+str(layer))
  for v in ridges[-1].data.vertices:v.co.y-=.06
old=(S.view_settings.view_transform,S.view_settings.look,S.cycles.samples)
S.view_settings.view_transform='Standard';S.view_settings.look='None';S.cycles.samples=4
render('mesa',0,260/24,40,3072,1664)
S.view_settings.view_transform,S.view_settings.look,S.cycles.samples=old
for o in ridges:o.hide_render=True
