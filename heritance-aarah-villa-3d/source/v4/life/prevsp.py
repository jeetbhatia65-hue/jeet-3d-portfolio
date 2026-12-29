import bpy,sys,math,numpy as np
from mathutils import Vector
SP=np.load('/home/claude/life/sp.npy',allow_pickle=True).item();bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=16;sc.cycles.use_denoising=True;sc.render.resolution_x=420;sc.render.resolution_y=280;sc.view_settings.view_transform='Standard'
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.62,.66,1);w.node_tree.nodes['Background'].inputs[1].default_value=.8
l=bpy.data.lights.new('s','SUN');l.energy=2.4;o=bpy.data.objects.new('s',l);sc.collection.objects.link(o);o.rotation_euler=(.4,.3,0)
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);sc.camera=co;c.type='ORTHO'
m=bpy.data.materials.new('a');m.use_nodes=True;nt=m.node_tree;i=nt.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load('/home/claude/work/life_atlas.png');b=nt.nodes['Principled BSDF'];nt.links.new(i.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.45
names=sys.argv[1].split(',');V=[('a',(0,0,1)),('b',(.55,.75,.45))]
from PIL import Image,ImageDraw
S=Image.new('RGB',(420*4,(280+12)*((len(names)*2+3)//4)));d=ImageDraw.Draw(S);k=0
for n in names:
    s=SP[n];p=s['p'];me=bpy.data.meshes.new(n);me.from_pydata([(a[0],-a[2],a[1]) for a in p.tolist()],[],s['t'].tolist());uv=me.uv_layers.new();a=s['uv'][s['t'].ravel()].copy();a[:,1]=1-a[:,1];uv.data.foreach_set('uv',a.ravel());me.materials.append(m);me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));o=bpy.data.objects.new(n,me);sc.collection.objects.link(o)
    lo,hi=p.min(0),p.max(0);cen=(lo+hi)/2;L=max(hi-lo)
    for t,v in V:
        if n in('ray','eagle','starb','starr') : v=(0,1,.02) if t=='a' else (.5,.6,.7)
        dv=Vector((v[0],-v[2],v[1])).normalized();cc=Vector((cen[0],-cen[2],cen[1]));co.location=cc+dv*L*3;co.rotation_euler=(-dv).to_track_quat('-Z','Y').to_euler();c.ortho_scale=L*1.12;c.clip_start=.001;sc.render.filepath='/tmp/q.png';bpy.ops.render.render(write_still=True);S.paste(Image.open('/tmp/q.png').convert('RGB'),((k%4)*420,(k//4)*292));d.text(((k%4)*420+3,(k//4)*292+280),n,fill=(255,255,255));k+=1
    bpy.data.objects.remove(o)
S.save(sys.argv[2],quality=88);print(S.size)
