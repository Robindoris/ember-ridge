"""Pack Blender geometry for Ember Ridge's offline WebGL renderer."""
import bpy as b, os, gzip, json, math
from mathutils import Vector
from pathlib import Path
weapons='Shell Scatter Gyro Hammer Siphon Quake Comet Nova'.split()
models=[]
def group(objects,origin):
    points=[];triangles=[];lookup={}
    for o in objects:
        mesh=o.data
        # Identify linked discs, lug bolts and hub stripes for rigid wheel motion.
        pivot=-10
        if len(models)<6:
            local=o.location-Vector(origin)
            if abs(local.z+.83)<.001 or abs(local.y+1.54)<.001:
                wheels=[7,6,5,8,6,7][len(models)]
                pivot=min([6.75*(i/(wheels-1)-.5) for i in range(wheels)],key=lambda x:abs(x-local.x))
        # Keep chamfers on visible armor. Cylindrical hardware uses its base mesh.
        if len(mesh.vertices)<12 and min(o.dimensions)>.16 and o.modifiers:
            o.modifiers[0].segments=2
            o=o.evaluated_get(b.context.evaluated_depsgraph_get())
            mesh=o.data
        mat=o.active_material
        m=mat.node_tree.nodes.get('Principled BSDF')
        if m:
            rgb=m.inputs['Base Color'].default_value[:3]
            glow=m.inputs['Emission Strength'].default_value
            metal=m.inputs['Metallic'].default_value
        else: glow=metal=0
        matrix=o.matrix_world
        normal=matrix.to_3x3().inverted_safe().transposed()
        mesh.calc_loop_triangles()
        verts=[matrix@v.co-Vector(origin) for v in mesh.vertices]
        tint=mesh.color_attributes.get('Dusk')
        for face in mesh.loop_triangles:
            n=normal@face.normal
            n.normalize()
            sn=tuple(round(c*127) for c in n)
            for i in face.vertices:
                if tint:rgb=tint.data[i].color[:3]
                key=(*[round(v,4) for v in verts[i]],*sn,*[round(max(0,c)**.45*255) for c in rgb],round(metal*255),round(glow*20),round(pivot,4))
                if key not in lookup:
                    lookup[key]=len(lookup)
                    points.extend(key)
                triangles.append(lookup[key])
    print('model',len(models),len(lookup),len(triangles)//3,flush=True)
    models.append([points,triangles])
def load(file):
    b.ops.wm.open_mainfile(filepath=os.path.abspath(file))
load('EmberRidge.blend')
for j,label in enumerate(['Tank • '+x for x in 'Jade Rust Gold Iris Azure Rose'.split()]+['Weapon • '+x for x in weapons]):
    group(b.data.collections[label].objects,(j%4*10-15,0,15-j//4*10))
# Extract the original keyed smoke and fire cell positions.
puffs=[]
b.data.collections["Animated blast"].hide_viewport=False
for frame in range(1,13):
    b.context.scene.frame_set(frame)
    puffs.append([[round(v,3) for v in (*o.location,o.scale.x)]+[int('Burn' in o.name)] for o in b.data.collections['Animated blast'].objects][::3])
for label in ['Trail smoke','Muzzle flash']:
    o=b.data.collections[label].objects[0]
    group([o],o.location)
load('Rockets.blend')
for j,name in enumerate(weapons):
    group(b.data.collections[name].objects,(j%4*10-15,0,2.5-j//4*5))
with gzip.open('models.gz','wt',compresslevel=6) as out:
    json.dump([models,puffs],out,separators=(',',':'))
