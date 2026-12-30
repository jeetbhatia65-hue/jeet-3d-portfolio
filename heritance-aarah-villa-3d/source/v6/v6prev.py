# quick look at the new objects in a bright neutral room
import bpy,math,sys;sys.path.insert(0,'/home/claude')
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath='/home/claude/build/v6.blend');exec(open('/home/claude/matdef.py').read());S=1.33
lin=lambda c:[(v/255)**2.2 for v in c]
for mt in bpy.data.materials:
    d=MD_.get(mt.name.split('.')[0],dict(c=(128,128,128)));mt.use_nodes=True;b=mt.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*[min(1,v) for v in lin(d.get('c',(200,200,200)))],1);b.inputs['Roughness'].default_value=d.get('r',.5) if not d.get('tex') else .5;b.inputs['Metallic'].default_value=d.get('metal',0)
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=40;sc.cycles.use_denoising=True;sc.render.resolution_x=560;sc.render.resolution_y=560
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;nt=w.node_tree;et=nt.nodes.new('ShaderNodeTexEnvironment');et.image=bpy.data.images.load('/home/claude/b2/env2.hdr');nt.links.new(et.outputs[0],nt.nodes['Background'].inputs[0]);nt.nodes['Background'].inputs[1].default_value=1.2
def bx(x0,x1,y0,y1,z0,z1,c):
    bpy.ops.mesh.primitive_cube_add(size=1,location=((x0+x1)/2*S,(y0+y1)/2*S,(z0+z1)/2*S));o=bpy.context.object;o.scale=((x1-x0)*S,(y1-y0)*S,(z1-z0)*S);m=bpy.data.materials.new('q');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*c,1);o.data.materials.append(m)
bx(.9,1.14,-.5,.6,0,2.2,(.55,.5,.42));bx(.9,2.3,.4,.5,0,2.2,(.6,.6,.6));bx(.9,2.3,-.5,.5,-.1,0,(.5,.47,.42))
l=bpy.data.lights.new('a','AREA');l.energy=30;l.size=.6;o=bpy.data.objects.new('a',l);o.location=(2.2*S,-.6*S,2.0*S);o.rotation_euler=(Vector((1.3,.1,.3))*S-o.location).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o)
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);sc.camera=co
def shot(p,t,fl,out):
    co.location=Vector(p)*S;co.rotation_euler=(Vector(t)*S-co.location).to_track_quat('-Z','Y').to_euler();c.lens=fl;sc.render.filepath=out;bpy.ops.render.render(write_still=True)
A=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['wc','roll','st']
if 'wc' in A: shot((2.25,-.18,1.05),(1.32,.12,.40),38,'/tmp/v6a.png');shot((1.72,.05,.95),(1.36,.11,.33),36,'/tmp/v6b.png')
if 'roll' in A: shot((1.9,-.15,.72),(1.64,.36,.52),60,'/tmp/v6c.png')
if 'st' in A: shot((.72,3.74,.72),(1.44,4.30,.36),62,'/tmp/v6d.png')
