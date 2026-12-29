import bpy,sys,math,numpy as np
from mathutils import Vector
def show(L,out,views=((0,.02,1),(.9,.05,.35),(0,.05,-1)),W=300,H=620,crop=None):
    from PIL import Image
    bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=14;sc.cycles.use_denoising=True;sc.render.resolution_x=W;sc.render.resolution_y=H;sc.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.62,.74,.86,1);w.node_tree.nodes['Background'].inputs[1].default_value=.75
    l=bpy.data.lights.new('s','SUN');l.energy=2.6;l.angle=.02;o=bpy.data.objects.new('s',l);sc.collection.objects.link(o);o.rotation_euler=(.75,.35,.4);c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);sc.camera=co;c.type='ORTHO'
    S=Image.new('RGB',(W*len(views)*min(4,len(L)),H*((len(L)+3)//4)))
    for i,d in enumerate(L):
        a=d['atlas'][::-1].copy();im=bpy.data.images.new('a',a.shape[1],a.shape[0],alpha=True);im.pixels.foreach_set(a.astype(np.float32).ravel());m=bpy.data.materials.new('m');m.use_nodes=True;nt=m.node_tree;t=nt.nodes.new('ShaderNodeTexImage');t.image=im;b=nt.nodes['Principled BSDF'];nt.links.new(t.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.55;mt=nt.nodes.new('ShaderNodeMath');mt.operation='GREATER_THAN';mt.inputs[1].default_value=.42;nt.links.new(t.outputs[1],mt.inputs[0]);nt.links.new(mt.outputs[0],b.inputs['Alpha'])
        p=d['p'];me=bpy.data.meshes.new('p');me.from_pydata([(q[0],-q[2],q[1]) for q in p.tolist()],[],d['t'].tolist());uv=me.uv_layers.new();q=d['uv'][d['t'].ravel()].copy();q[:,1]=1-q[:,1];uv.data.foreach_set('uv',q.ravel());me.materials.append(m);me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));o=bpy.data.objects.new('p',me);sc.collection.objects.link(o)
        lo,hi=p.min(0),p.max(0);cen=(lo+hi)/2;ht=hi[1]-lo[1]
        for k,v in enumerate(views):
            dv=Vector((v[0],-v[2],v[1])).normalized();cc=Vector((cen[0],-cen[2],cen[1]));sz=ht*1.05
            if crop: cc.z=lo[1]+ht*crop[0];sz=ht*crop[1]
            co.location=cc+dv*8;co.rotation_euler=(-dv).to_track_quat('-Z','Y').to_euler();c.ortho_scale=sz;sc.render.filepath='/tmp/pp.png';bpy.ops.render.render(write_still=True);S.paste(Image.open('/tmp/pp.png').convert('RGB'),(((i%4)*len(views)+k)*W,(i//4)*H))
        bpy.data.objects.remove(o)
    S.save(out,quality=88);print(S.size)
