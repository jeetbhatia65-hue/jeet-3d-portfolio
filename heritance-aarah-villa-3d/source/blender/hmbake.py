# light for the honeymoon props (per vertex, day + dusk + candles) and their contact shade / glow on the villa (hx_* maps)
import bpy,bmesh,sys,time,math,json,os
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree
S=1.33;A=sys.argv[sys.argv.index('--')+1:];MODE=A[0];DUSK=MODE=='dusk';Q=float(A[1]) if len(A)>1 else 1.
DK=json.load(open('/home/claude/b2/dusk.json'));exec(open('/home/claude/matdef.py').read());HJ=json.load(open('/home/claude/build/hm.json'))
bpy.ops.wm.open_mainfile(filepath='/home/claude/build/villa.blend')
with bpy.data.libraries.load('/home/claude/build/hm.blend') as (a,b): b.objects=[n for n in a.objects if n=='hm' or n.startswith('H_')]
sc=bpy.context.scene
for o in b.objects:
    sc.collection.objects.link(o)
    if o.name.startswith('H_'): o.hide_render=True
hm=[o for o in b.objects if o.name=='hm'][0]
def lin(*c): return [((v/255+.055)/1.055)**2.4 for v in c]
AV=dict(petal=(.42,.04,.06),leaf=(.16,.24,.06),rleaf=(.05,.10,.03),lantern=(.16,.09,.05),terry=(.82,.82,.82))
for s in hm.material_slots:
    m=s.material;n=m.name.split('.')[0];c=AV.get(n) or [min(.9,v) for v in lin(*MD_[n]['c'])];m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();o_=nt.nodes.new('ShaderNodeOutputMaterial');p=nt.nodes.new('ShaderNodeBsdfDiffuse');p.inputs[0].default_value=(*c,1);last=p
    if n in('petal','leaf','rleaf','lpane','wax','bulb'):
        t=nt.nodes.new('ShaderNodeBsdfTranslucent');t.inputs[0].default_value=(*c,1);mx=nt.nodes.new('ShaderNodeMixShader');mx.inputs[0].default_value=.35;nt.links.new(p.outputs[0],mx.inputs[1]);nt.links.new(t.outputs[0],mx.inputs[2]);last=mx
    nt.links.new(last.outputs[0],o_.inputs[0])
sc.render.engine='CYCLES';c=sc.cycles;c.max_bounces=6;c.diffuse_bounces=5;c.use_adaptive_sampling=False;c.caustics_reflective=False;c.caustics_refractive=False;c.sample_clamp_indirect=6;LAMP,STRIP=1.0,.9
for o in bpy.data.objects:
    if o.name.startswith('G_') and o.name!='G_mirror': o.hide_render=True
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;nt=w.node_tree;bg=nt.nodes['Background'];et=nt.nodes.new('ShaderNodeTexEnvironment');et.image=bpy.data.images.load('/home/claude/b2/env2.hdr' if DUSK else '/home/claude/b2/env.hdr');nt.links.new(et.outputs[0],bg.inputs[0]);WK=1.0 if DUSK else 1.55;bg.inputs[1].default_value=WK
l=bpy.data.lights.new('s','SUN');l.energy=5.5;l.color=(1,.95,.87);l.angle=.009;so=bpy.data.objects.new('s',l);sc.collection.objects.link(so);so.rotation_euler=Vector((-.36,.80,-.969)).to_track_quat('-Z','Y').to_euler()
EM=[]
if DUSK:
    s_=DK['sun'];so.rotation_euler=Vector((-s_[0],s_[2],-s_[1])).to_track_quat('-Z','Y').to_euler();l.energy=1.5;l.color=(1,.50,.21);l.angle=.02
    for n_,d_ in MD_.items():
        if d_.get('d') and n_ in bpy.data.materials:
            nt_=bpy.data.materials[n_].node_tree;nt_.nodes.clear();o_=nt_.nodes.new('ShaderNodeOutputMaterial');e_=nt_.nodes.new('ShaderNodeEmission');e_.inputs[0].default_value=(1,.64,.32,1);e_.inputs[1].default_value=d_['d']*LAMP;nt_.links.new(e_.outputs[0],o_.inputs[0])
    for n_ in bpy.data.materials['warmlight'].node_tree.nodes:
        if n_.type=='EMISSION': n_.inputs[1].default_value=5*STRIP
for m in bpy.data.materials:
    if m.node_tree:
        for n_ in m.node_tree.nodes:
            if n_.type=='EMISSION': EM.append((n_,n_.inputs[1].default_value))
bpy.ops.mesh.primitive_plane_add(size=300,location=(0,0,-1.75*S));p=bpy.context.object;m=bpy.data.materials.new('sea');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.17,.36,.36,1);m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.25;p.data.materials.append(m)
CA=[];BU=[]
for x,y,z,s in HJ['flames']:
    L=bpy.data.lights.new('c','POINT');L.energy=.20*s*(2.4 if y>5.1*S and s>1 else 1);L.color=(1,.50,.18);L.shadow_soft_size=.010;q=bpy.data.objects.new('c',L);sc.collection.objects.link(q);q.location=(x,y,z+.022);CA.append(q);q.hide_render=True
for x,y,z in HJ['bulbs']:
    L=bpy.data.lights.new('b','POINT');L.energy=.075;L.color=(1,.56,.24);L.shadow_soft_size=.016;q=bpy.data.objects.new('b',L);sc.collection.objects.link(q);q.location=(x,y,z);BU.append(q);q.hide_render=True
# bulbs and wax must not swallow their own light
def world(k,em=True):
    bg.inputs[1].default_value=k
    for n_,v in EM: n_.inputs[1].default_value=v if em else 0
def show(L,v):
    for q in L: q.hide_render=not v
vl=bpy.context.view_layer
def sel(o): bpy.ops.object.select_all(action='DESELECT');o.select_set(True);vl.objects.active=o
RES={}
# ------------------------------------------------- light per vertex
sel(hm);me=hm.data;at=me.color_attributes.new('BK','FLOAT_COLOR','POINT');me.color_attributes.active_color=at;c.bake_type='DIFFUSE'
def vb(tag,spp,direct=True,indirect=True):
    c.samples=max(4,int(spp*Q));t0=time.time();bpy.ops.object.bake(type='DIFFUSE',pass_filter=set((['DIRECT'] if direct else [])+(['INDIRECT'] if indirect else [])),target='VERTEX_COLORS',use_clear=True)
    a=np.empty(len(me.vertices)*4,np.float32);me.color_attributes['BK'].data.foreach_get('color',a);RES[tag]=a.reshape(-1,4)[:,:3].copy();print(MODE,tag,round(time.time()-t0),'s',RES[tag].mean(0).round(4),RES[tag].max(0).round(3),flush=True)
so.hide_render=True;vb('sky',288)
so.hide_render=False;world(0,False);vb('sun',128,False,True)
l.energy=5.5;l.color=(1,1,1);vb('dir',48,True,False);so.hide_render=True
if DUSK:
    show(CA,True);vb('candle',96);show(CA,False);show(BU,True);vb('bulb',96);show(BU,False)
np.savez_compressed(f'/home/claude/build/hmv_{MODE}.npz',**{k:v.astype(np.float16) for k,v in RES.items()})
if not DUSK or 'vonly' in A: sys.exit()
# ------------------------------------------------- what the props do to the villa: contact shade (ratio) and warm glow
co=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);kd=KDTree(len(co[::3]))
for i,v in enumerate(co[::3]): kd.insert(v,i)
kd.balance();lights=np.array([f[:3] for f in HJ['flames']]+HJ['bulbs'])
sc.world.light_settings.distance=.30
for at,SZ,glow in(('furn',2048,0),('bed',2048,0),('bath',1024,1),('extf',1024,1),('ext',1024,1)):
    o=bpy.data.objects[at];me_=o.data;n=len(me_.polygons);cn=np.empty(n*3,np.float32);me_.polygons.foreach_get('center',cn);cn=cn.reshape(-1,3);V=np.empty(len(me_.vertices)*3,np.float32);me_.vertices.foreach_get('co',V);V=V.reshape(-1,3)
    near=np.zeros(n,bool);warm=np.zeros(n,bool)
    for i in range(n):
        vs=V[list(me_.polygons[i].vertices)];lo,hi=vs.min(0),vs.max(0);R=np.linalg.norm(hi-lo)/2;f=kd.find((lo+hi)/2)
        near[i]=f[2]<R+.16;warm[i]=glow and np.linalg.norm(lights-np.clip(lights,lo,hi),axis=1).min()<3.2
    def split(mask,name):
        sel(o);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_mode(type='FACE');bpy.ops.mesh.select_all(action='DESELECT');bpy.ops.object.mode_set(mode='OBJECT');me_.polygons.foreach_set('select',mask);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.separate(type='SELECTED');bpy.ops.object.mode_set(mode='OBJECT');r=[q for q in bpy.context.selected_objects if q!=o][0];r.name=name;return r
    r=split((near|warm),'r_'+at);sel(r);r.data.uv_layers.active=r.data.uv_layers['LM']
    def tb(tag,kind,spp):
        im=bpy.data.images.new(tag,SZ,SZ,float_buffer=True,alpha=False);im.colorspace_settings.name='Non-Color'
        for ms in r.material_slots:
            t=ms.material.node_tree;nn=t.nodes.get('BK') or t.nodes.new('ShaderNodeTexImage');nn.name='BK';nn.image=im;t.nodes.active=nn
        c.samples=max(4,int(spp*Q));t0=time.time();kw=dict(pass_filter={'DIRECT','INDIRECT'}) if kind=='DIFFUSE' else {};bpy.ops.object.bake(type=kind,margin=4,use_clear=True,uv_layer='LM',**kw);a=np.empty(SZ*SZ*4,np.float32);im.pixels.foreach_get(a);print(at,tag,round(time.time()-t0),'s',flush=True);return a.reshape(SZ,SZ,4)[::-1,:,:3].copy()
    out={};world(0,False)
    out['ao1']=tb('ao1','AO',64)[...,0];hm.hide_render=True;out['ao0']=tb('ao0','AO',64)[...,0];hm.hide_render=False
    if glow: show(CA+BU,True);out['glow']=tb('glow','DIFFUSE',72);show(CA+BU,False)
    np.savez_compressed(f'/home/claude/build/hx_{at}.npz',**{k:v.astype(np.float16) for k,v in out.items()})
print('HMDONE')
