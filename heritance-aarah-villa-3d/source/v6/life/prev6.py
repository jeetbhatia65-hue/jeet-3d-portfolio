# pictures of the version 6 animals: prev6.py names out [size]
import bpy,sys,math,numpy as np
from mathutils import Vector
names=sys.argv[1].split(',');SP=np.load('/home/claude/life/sp6.npy',allow_pickle=True).item();bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=14;sc.cycles.use_denoising=True;X,Y=560,400;sc.render.resolution_x=X;sc.render.resolution_y=Y;sc.view_settings.view_transform='Standard'
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.30,.62,.66,1);w.node_tree.nodes['Background'].inputs[1].default_value=.75
l=bpy.data.lights.new('s','SUN');l.energy=2.6;o=bpy.data.objects.new('s',l);sc.collection.objects.link(o);o.rotation_euler=(.45,.35,0)
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);sc.camera=co;c.type='ORTHO'
m=bpy.data.materials.new('a');m.use_nodes=True;nt=m.node_tree;i=nt.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load('/home/claude/work/life6_atlas.png');b=nt.nodes['Principled BSDF'];nt.links.new(i.outputs[0],b.inputs['Base Color']);nt.links.new(i.outputs[1],b.inputs['Alpha']);b.inputs['Roughness'].default_value=.45
from PIL import Image,ImageDraw
V=[(0,1,.02),(.75,.62,.55),(.25,.18,1),(-.8,.5,-.6)];S=Image.new('RGB',(X*4,(Y+12)*len(names)));d=ImageDraw.Draw(S)
for k,n in enumerate(names):
    s=SP[n];p=s['p'];me=bpy.data.meshes.new(n);me.from_pydata([(a[0],-a[2],a[1]) for a in p.tolist()],[],s['t'].tolist());uv=me.uv_layers.new();a=s['uv'][s['t'].ravel()].copy();a[:,1]=1-a[:,1];uv.data.foreach_set('uv',a.ravel());me.materials.append(m);me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.normals_split_custom_set_from_vertices([(a[0],-a[2],a[1]) for a in s['n'].tolist()]);o=bpy.data.objects.new(n,me);sc.collection.objects.link(o)
    lo,hi=p.min(0),p.max(0);cen=(lo+hi)/2;L=max(hi-lo)
    for j,v in enumerate(V):
        dv=Vector((v[0],-v[2],v[1])).normalized();cc=Vector((cen[0],-cen[2],cen[1]));co.location=cc+dv*L*3;co.rotation_euler=(-dv).to_track_quat('-Z','Y').to_euler();c.ortho_scale=L*1.25;c.clip_start=.001;sc.render.filepath='/tmp/q6.png';bpy.ops.render.render(write_still=True);S.paste(Image.open('/tmp/q6.png').convert('RGB'),(j*X,k*(Y+12)))
    d.text((3,k*(Y+12)+Y),n,fill=(255,255,255));bpy.data.objects.remove(o)
S.save(sys.argv[2],quality=90);print(S.size)
