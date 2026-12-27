m=rock.data.materials[0]
nodes=m.node_tree.nodes
link=m.node_tree.links.new
def node(t):return nodes.new('ShaderNode'+t)
coord=node('TexCoord').outputs['Generated']
def grit(scale,dist):
 n=node('TexNoise')
 link(coord,n.inputs['Vector'])
 for name,val in [('Scale',scale),('Detail',6),('Distortion',dist),('Roughness',.69)]:n.inputs[name].default_value=val
 return n.outputs[0]
wave=node('TexWave');wave.bands_direction='Z'
link(coord,wave.inputs['Vector'])
wave.inputs['Scale'].default_value=4
wave.inputs['Distortion'].default_value=6
wave.inputs['Detail'].default_value=5
def mix(a,b,f):
 n=node('MixRGB');n.inputs[0].default_value=f
 link(a,n.inputs[1]);link(b,n.inputs[2])
 return n.outputs[0]
field=mix(mix(grit(10,.5),wave.outputs[0],.14),grit(170,.25),.28)
fracture=node('TexVoronoi');fracture.feature='DISTANCE_TO_EDGE'
fracture.inputs['Scale'].default_value=17
link(coord,fracture.inputs[0])
seam=node('Math');seam.operation='LESS_THAN';seam.inputs[1].default_value=.018
link(fracture.outputs[0],seam.inputs[0])
cut=node('Math');cut.operation='MULTIPLY';cut.inputs[1].default_value=.147
link(seam.outputs[0],cut.inputs[0])
strata=node('Math');strata.operation='SUBTRACT'
link(field,strata.inputs[0]);link(cut.outputs[0],strata.inputs[1]);field=strata.outputs[0]
ramp=node('ValToRGB')
ramp.color_ramp.elements[0].color=(.012,.006,.02,1)
for v,col in [(.37,(.036,.013,.024)),(.47,(.103,.032,.025)),(.56,(.27,.082,.043)),(.63,(.52,.23,.09)),(.73,(.83,.48,.21))]:
 ramp.color_ramp.elements.new(v).color=(*col,1)
link(field,ramp.inputs[0])
p=nodes.get('Principled BSDF')
link(ramp.outputs[0],p.inputs['Base Color'])
bump=node('Bump')
bump.inputs['Strength'].default_value=.55
bump.inputs['Distance'].default_value=.12
link(field,bump.inputs['Height']);link(bump.outputs[0],p.inputs['Normal'])
S.cycles.samples=4
render('rock',0,6,40,3072,922)
