import bpy,sys,time,math
import numpy as np
from mathutils import Vector
S=1.33;A=sys.argv[sys.argv.index('--')+1:]
at=A[0];spp=int(A[1]);SIZE=int(A[2])
bpy.ops.wm.open_mainfile(filepath='/home/claude/build/villa.blend')
sc=bpy.context.scene;sc.render.engine='CYCLES';c=sc.cycles;c.samples=spp;c.max_bounces=6;c.diffuse_bounces=5;c.use_adaptive_sampling=False;c.caustics_reflective=False;c.caustics_refractive=False;c.sample_clamp_indirect=6
sc.render.threads_mode='AUTO'
for o in bpy.data.objects:
    if o.name.startswith('G_') and o.name not in('G_mirror',): o.hide_render=True
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;nt=w.node_tree;bg=nt.nodes['Background'];et=nt.nodes.new('ShaderNodeTexEnvironment');et.image=bpy.data.images.load('/home/claude/b2/env.hdr');nt.links.new(et.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=1.55
l=bpy.data.lights.new('s','SUN');l.energy=5.5;l.color=(1,.95,.87);l.angle=.009;so=bpy.data.objects.new('s',l);sc.collection.objects.link(so);so.rotation_euler=Vector((-.36,.80,-.969)).to_track_quat('-Z','Y').to_euler()
bpy.ops.mesh.primitive_plane_add(size=300,location=(0,0,-1.75*S));p=bpy.context.object;m=bpy.data.materials.new('sea');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.17,.36,.36,1);m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.25;p.data.materials.append(m)
def portal(cx,cy,cz,w,h,d):
    L=bpy.data.lights.new('p','AREA');L.shape='RECTANGLE';L.size=w*S;L.size_y=h*S;L.cycles.is_portal=True;q=bpy.data.objects.new('p',L);sc.collection.objects.link(q);q.location=(cx*S,cy*S,cz*S);q.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler()
if at in('bed','furn','bath'):
    portal(.08,5.22,1.02,2.5,2.04,(0,-1,0));portal(2.18,3.15,1.02,1.5,2.04,(-1,0,0));portal(3.76,1.38,1.2,1.4,1.45,(-1,0,0));portal(2.85,2.48,1.0,1.42,2.0,(0,-1,0));portal(.1,.28,.83,.65,1.65,(0,1,0));portal(3.06,-1.38,1.84,.48,.4,(0,1,0));portal(1.53,-1.38,1.84,.48,.4,(0,1,0));portal(-1.97,4.16,.95,.45,1.0,(0,-1,0))
o=bpy.data.objects[at];bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;o.data.uv_layers.active=o.data.uv_layers['LM']
def bake(direct,indirect,tag):
    im=bpy.data.images.new(tag,SIZE,SIZE,float_buffer=True,alpha=False);im.colorspace_settings.name='Non-Color' if 'Non-Color' in [i.name for i in im.colorspace_settings.bl_rna.properties['name'].enum_items] else im.colorspace_settings.name
    for ms in o.material_slots:
        t=ms.material.node_tree;n=t.nodes.get('BK') or t.nodes.new('ShaderNodeTexImage');n.name='BK';n.image=im;t.nodes.active=n
    t0=time.time();bpy.ops.object.bake(type='DIFFUSE',pass_filter=set((['DIRECT'] if direct else [])+(['INDIRECT'] if indirect else [])),margin=6,use_clear=True,uv_layer='LM')
    a=np.empty(SIZE*SIZE*4,np.float32);im.pixels.foreach_get(a);print(at,tag,round(time.time()-t0),'s',flush=True);return a.reshape(SIZE,SIZE,4)[::-1,:,:3].copy()
import os
OLD=f'/home/claude/build/lm_{at}.npz';z=np.load(OLD) if os.path.exists(OLD) else {}
have='dir' in z
so.hide_render=True;sky=bake(True,True,'sky')
if have and z['dir'].shape[0]==SIZE: sun,drr=z['sun'],z['dir']
else:
  c.samples=max(8,int(spp*.4));so.hide_render=False;bg.inputs[1].default_value=0;sun=bake(False,True,'sun')
  for m_ in bpy.data.materials:
    if m_.node_tree:
      for n_ in m_.node_tree.nodes:
        if n_.type=='EMISSION': n_.inputs[1].default_value=0
  c.samples=16;l.color=(1,1,1);dr=bake(True,False,'dir')
  drr=dr[...,0]
np.savez_compressed(f'/home/claude/build/lm_{at}.npz',sky=sky.astype(np.float16),sun=sun.astype(np.float16),dir=drr.astype(np.float16))
