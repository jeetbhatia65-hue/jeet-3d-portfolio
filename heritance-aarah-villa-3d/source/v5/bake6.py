# light again, only for the pieces of wall, floor and shelf that the new front door and the new bottles change
import bpy,bmesh,sys,time,math,json,os
import numpy as np
from mathutils import Vector
sys.path.insert(0,'/home/claude')
S=1.33;A=sys.argv[sys.argv.index('--')+1:];at=A[0];spp=int(A[1]);SIZE=int(A[2]);DUSK='dusk' in A;OUT='/home/claude/build/part/'
REG=dict(bed=[(-.45,.50,.28,1.03,-.1,1.75),(-1.19,-.45,.42,.99,.60,1.40)],ext=[(-.82,.98,-1.45,.46,-.1,2.2)],furn=[(-1.20,-.44,.42,.99,.60,1.40)])[at]
bpy.ops.wm.open_mainfile(filepath='/home/claude/build/villa.blend');exec(open('/home/claude/v4add.py').read());exec(open('/home/claude/open4.py').read());exec(open('/home/claude/old5.py').read());O=bpy.data.objects;without_old(O)
sc=bpy.context.scene;sc.render.engine='CYCLES';c=sc.cycles;c.samples=spp;c.max_bounces=6;c.diffuse_bounces=5;c.use_adaptive_sampling=False;c.caustics_reflective=False;c.caustics_refractive=False;c.sample_clamp_indirect=6
for o in O:
    if o.name.startswith('G_') and o.name not in('G_mirror',): o.hide_render=True
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;nt=w.node_tree;bg=nt.nodes['Background'];et=nt.nodes.new('ShaderNodeTexEnvironment');et.image=bpy.data.images.load('/home/claude/b2/env2.hdr' if DUSK else '/home/claude/b2/env.hdr');nt.links.new(et.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=1.0 if DUSK else 1.55
l=bpy.data.lights.new('s','SUN');l.energy=5.5;l.color=(1,.95,.87);l.angle=.009;so=O.new('s',l);sc.collection.objects.link(so);so.rotation_euler=Vector((-.36,.80,-.969)).to_track_quat('-Z','Y').to_euler()
if DUSK:
    DK=json.load(open('/home/claude/b2/dusk.json'));s_=DK['sun'];so.rotation_euler=Vector((-s_[0],s_[2],-s_[1])).to_track_quat('-Z','Y').to_euler();l.energy=1.5;l.color=(1,.50,.21);l.angle=.02
    for n_,d_ in MD_.items():
        if d_.get('d') and n_ in bpy.data.materials: nt_=bpy.data.materials[n_].node_tree;nt_.nodes.clear();o_=nt_.nodes.new('ShaderNodeOutputMaterial');e_=nt_.nodes.new('ShaderNodeEmission');e_.inputs[0].default_value=(1,.64,.32,1);e_.inputs[1].default_value=d_['d'];nt_.links.new(e_.outputs[0],o_.inputs[0])
    for n_ in bpy.data.materials['warmlight'].node_tree.nodes:
        if n_.type=='EMISSION': n_.inputs[1].default_value=4.5
bpy.ops.mesh.primitive_plane_add(size=300,location=(0,0,-1.75*S));p=bpy.context.object;m=bpy.data.materials.new('sea');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.17,.36,.36,1);m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.25;p.data.materials.append(m)
def portal(cx,cy,cz,w,h,d):
    L=bpy.data.lights.new('p','AREA');L.shape='RECTANGLE';L.size=w*S;L.size_y=h*S;L.cycles.is_portal=True;q=O.new('p',L);sc.collection.objects.link(q);q.location=(cx*S,cy*S,cz*S);q.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler()
if at in('bed','furn'):
    portal(.08,5.22,1.02,2.5,2.04,(0,-1,0));portal(2.18,3.15,1.02,1.5,2.04,(-1,0,0));portal(3.76,1.38,1.2,1.4,1.45,(-1,0,0));portal(2.85,2.48,1.0,1.42,2.0,(0,-1,0));portal(.1,.28,.83,.65,1.65,(0,1,0));portal(3.06,-1.38,1.84,.48,.4,(0,1,0));portal(1.53,-1.38,1.84,.48,.4,(0,1,0));portal(-1.97,4.16,.95,.45,1.0,(0,-1,0))
v4add(('bar5','entry'),DUSK)
# split the object: only the faces that touch the regions are lit again
o=O[at];me=o.data;n=len(me.vertices);co=np.empty(n*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3)/S;sel=[]
for p_ in me.polygons:
    v=co[list(p_.vertices)];lo,hi=v.min(0),v.max(0)
    if any(lo[0]<r[1] and hi[0]>r[0] and lo[1]<r[3] and hi[1]>r[2] and lo[2]<r[5] and hi[2]>r[4] for r in REG): 
        if at!='bed' or (hi[0]-lo[0]<1.2 and o.material_slots[p_.material_index].material.name.split('.')[0]!='floor'): sel.append(p_.index)
sel=set(sel);sub=o.copy();sub.data=me.copy();sub.name='sub';sc.collection.objects.link(sub)
def keep(ob,fn):
    bm=bmesh.new();bm.from_mesh(ob.data);bm.faces.ensure_lookup_table();bmesh.ops.delete(bm,geom=[f for f in bm.faces if not fn(f.index)],context='FACES');bm.to_mesh(ob.data);bm.free()
keep(sub,lambda i:i in sel);keep(o,lambda i:i not in sel);print(at,'faces',len(sel),flush=True)
bpy.ops.object.select_all(action='DESELECT');sub.select_set(True);bpy.context.view_layer.objects.active=sub;sub.data.uv_layers.active=sub.data.uv_layers['LM']
def bake(direct,indirect,tag):
    im=bpy.data.images.new(tag,SIZE,SIZE,float_buffer=True,alpha=False);im.colorspace_settings.name='Non-Color'
    for ms in sub.material_slots:
        t=ms.material.node_tree;n=t.nodes.get('BK') or t.nodes.new('ShaderNodeTexImage');n.name='BK';n.image=im;t.nodes.active=n
    t0=time.time();bpy.ops.object.bake(type='DIFFUSE',pass_filter=set((['DIRECT'] if direct else [])+(['INDIRECT'] if indirect else [])),margin=3,margin_type='EXTEND',use_clear=True,uv_layer='LM')
    a=np.empty(SIZE*SIZE*4,np.float32);im.pixels.foreach_get(a);print(at,tag,round(time.time()-t0),'s',flush=True);return a.reshape(SIZE,SIZE,4)[::-1,:,:3].copy()
so.hide_render=True;sky=bake(True,True,'sky');c.samples=max(8,int(spp*.4));so.hide_render=False;bg.inputs[1].default_value=0;sun=bake(False,True,'sun')
for m_ in bpy.data.materials:
    if m_.node_tree:
        for n_ in m_.node_tree.nodes:
            if n_.type=='EMISSION': n_.inputs[1].default_value=0
c.samples=16;l.color=(1,1,1);l.energy=5.5;dr=bake(True,False,'dir')
np.savez_compressed(f'{OUT}{at}{"_dusk" if DUSK else ""}.npz',sky=sky.astype(np.float16),sun=sun.astype(np.float16),dir=dr[...,0].astype(np.float16));print('PARTDONE',at)
