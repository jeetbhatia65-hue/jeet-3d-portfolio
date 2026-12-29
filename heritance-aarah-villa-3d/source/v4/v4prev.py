# quick look at the new parts with simple materials
import bpy,sys,math,json
from mathutils import Vector
S=1.33;bpy.ops.wm.open_mainfile(filepath='/home/claude/build/v4.blend');exec(open('/home/claude/matdef.py').read())
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=int(sys.argv[3]) if len(sys.argv)>3 else 20;sc.view_settings.view_transform='Standard';sc.cycles.use_denoising=True
lin=lambda c:[((v/255+.055)/1.055)**2.4 for v in c]
import os
for m in bpy.data.materials:
    n=m.name.split('.')[0];d=MD_.get(n,dict(c=(128,128,128)));m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF')
    if not b: continue
    b.inputs['Base Color'].default_value=(*[min(v,1) for v in lin(d.get('c',(255,255,255)))],1);b.inputs['Roughness'].default_value=min(1,d.get('r',.6));b.inputs['Metallic'].default_value=1 if d.get('metal') else 0
    f=f"/home/claude/b2/tex/{d.get('tex')}_c.webp"
    if d.get('tex') and os.path.exists(f):
        i=m.node_tree.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(f,check_existing=True);mp=m.node_tree.nodes.new('ShaderNodeMapping');uv=m.node_tree.nodes.new('ShaderNodeUVMap');sx,sy=d.get('s',(1,1));mp.inputs['Scale'].default_value=(1/sx,1/sy,1);L=m.node_tree.links;L.new(uv.outputs[0],mp.inputs[0]);L.new(mp.outputs[0],i.inputs[0]);mx=m.node_tree.nodes.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1;L.new(i.outputs[0],mx.inputs[6]);mx.inputs[7].default_value=(*[min(v,3) for v in lin(d.get('c',(255,255,255)))],1);L.new(mx.outputs[2],b.inputs['Base Color'])
    if d.get('e') or d.get('d'): b.inputs['Emission Color'].default_value=(1,.8,.5,1);b.inputs['Emission Strength'].default_value=3
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;nt=w.node_tree;et=nt.nodes.new('ShaderNodeTexEnvironment');et.image=bpy.data.images.load('/home/claude/b2/env.hdr');nt.links.new(et.outputs[0],nt.nodes['Background'].inputs[0]);nt.nodes['Background'].inputs[1].default_value=.35
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);sc.camera=co;c.lens_unit='FOV'
SH=json.loads(sys.argv[1])   # list of [name, nodes, cam xyz, target xyz, fov, w, h]
for nm,nodes,p,t,fov,W,H in SH:
    for o in bpy.data.objects:
        if o.name.startswith('n_'): o.hide_render=nodes!='*' and o.name[2:] not in nodes
    p=Vector(p)*S;t=Vector(t)*S;co.location=p;co.rotation_euler=(t-p).to_track_quat('-Z','Y').to_euler();c.angle=math.radians(fov);sc.render.resolution_x=W;sc.render.resolution_y=H;sc.render.filepath=f'/home/claude/work/{sys.argv[2]}_{nm}.png';bpy.ops.render.render(write_still=True)
