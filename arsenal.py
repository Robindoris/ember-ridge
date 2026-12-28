"""Run in Blender with the shared mesh packer from export3d.py."""
import bpy as b, bmesh, math, gzip, json
from mathutils import Matrix
from pathlib import Path

def build_arsenal(folder, packer):
    env={}
    exec(packer.split('def load(file):')[0],env)
    env['models']=[None]*24
    groups=[]
    materials=[]
    def alloy(name,rgb,glow=0):
        m=b.data.materials.new(name)
        materials.append(m)
        m.use_nodes=True
        node=m.node_tree.nodes['Principled BSDF']
        for k,v in [('Base Color',(*rgb,1)),('Emission Color',(*rgb,1)),('Emission Strength',glow),('Metallic',.65)]:
            node.inputs[k].default_value=v
        m.diffuse_color=(*rgb,1)
        return m
    dark=alloy('Graphite',(.045,.065,.09))
    steel=alloy('Titanium',(.37,.45,.5))
    def part(label,x,z,length,r,mat,end=None,y=0,box=False):
        bm=bmesh.new()
        if box:
            bmesh.ops.create_cube(bm,size=1)
            bm.transform(Matrix.Diagonal((length,2*r,2*r,1)))
        else:
            bmesh.ops.create_cone(bm,cap_ends=True,segments=16,radius1=r,radius2=r if end is None else end,depth=length)
            bm.transform(Matrix.Rotation(math.pi/2,4,'Y'))
        bm.transform(Matrix.Translation((x,y,z)))
        mesh=b.data.meshes.new(label)
        bm.to_mesh(mesh)
        bm.free()
        mesh.materials.append(mat)
        obj=b.data.objects.new(label,mesh)
        col.objects.link(obj)
    names=['Inferno','Thunderbolt','Cluster Storm','Blackstar']
    lights=[alloy(n,c,2) for n,c in zip(names,[(1,.16,.01),(.12,.75,1),(1,.65,.05),(.64,.12,1)])]
    for i in range(9):
        j=i%4
        light=lights[j]
        col=b.data.collections.new(('Launcher ' if i<4 else 'Round ')+names[j] if i<8 else 'Supply')
        groups.append(col)
        if i==8:
            part('Case',0,0,8,2.65,dark,box=True)
            part('Lid',0,2.8,8.5,.45,steel,box=True)
            for x in [-2.7,2.7]:
                part('Clamp',x,0,.7,2.8,lights[2],box=True)
            for w,h in [(2.8,.36),(.7,1.4)]:
                part('Cross',0,0,w,h,lights[1],y=-2.7,box=True)
        else:
            gun=i<4
            if gun:
                part('Breech',-2.8,0,3.8,1.35,dark,box=True)
                part('Trunnion',-3.5,0,.65,1.5,steel)
            else:
                part('Nose',3.3,0,2.6,1.18,light,.06)
                for side in (-1,1):
                    part('Fin',-3.4,side*1,1.9,.45,steel,box=True)
            part('Chamber',0,0,8 if gun else 5,.85,dark)
            if j==0:
                part('Flare',2.8,0,3,.8,steel,1.65)
                for k in range(5):part('Heat vent',k*.53-1.6,0,.24,1.18,light)
            elif j==1:
                for k in range(7):part('Coil',k*.72-2.2,0,.33,1.5-.09*k,light if k%2 else steel)
                for side in (-1,1):part('Fork',3,side*.88,3.3,.22,light,box=True)
            elif j==2:
                for k in range(6):
                    a=k*math.pi/3
                    part('Pod',.65,1.24*math.cos(a),6.4,.58,steel if k%2 else light,y=1.24*math.sin(a))
                part('Band',-.7,0,.7,1.9,dark)
            else:
                for k in range(-5,6):
                    part('Core',1+k*.34,0,.35,math.sqrt(3.9-(k*.34)**2),light if abs(k)==4 else dark)
                part('Lens',3.25,0,.46,1.54,light)
        env['group'](col.objects,(0,0,0))
    path=Path(folder)
    scene=b.data.scenes.new('Arsenal inspection')
    for n,collection in enumerate(groups):
        scene.collection.children.link(collection)
        for obj in collection.objects:
            obj.location=((n%4-1.5)*12,0,6-(n//4)*7)
    b.data.libraries.write(str(path/'Arsenal.blend'),{scene},compress=True)
    b.data.scenes.remove(scene)
    with gzip.GzipFile(str(path/'arsenal.gz'),'wb',mtime=0) as out:
        out.write(json.dumps(env['models'][24:],separators=(',',':')).encode())
    meshes=[o.data for col in groups for o in col.objects]
    b.data.batch_remove(ids=groups+materials+meshes+[o for col in groups for o in col.objects])

if __name__=='__main__' and 'MCP_FOLDER' not in globals():
    build_arsenal('.',Path('export3d.py').read_text())
