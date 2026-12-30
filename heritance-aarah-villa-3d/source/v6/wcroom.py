# daylight / sunset light in the toilet room once more, now that its tiled wall is free
import bpy,bmesh,sys,time,math,json
import numpy as np
from mathutils import Vector
sys.path.insert(0,'/home/claude')
from parts4 import *
WEST='west' in sys.argv;S=1.33;A=sys.argv[sys.argv.index('--')+1:];DUSK=A[0]=='dusk';SIZE=int(A[1]);SPP=int(A[2])
bpy.ops.wm.open_mainfile(filepath='/home/claude/build/villa.blend');exec(open('/home/claude/v4add.py').read());exec(open('/home/claude/open4.py').read())
opened(bpy.data.objects,True);exec(open('/home/claude/old5.py').read());without_old(bpy.data.objects)
for o_ in v4add('*',DUSK).values(): pass
from slab import slab;slab(bpy.data.objects['bed'])
OLD6=[('bath',(1.13,1.57,-.06,.28,-.01,.67),('ceramic',),None),('bath',(1.135,1.151,.04,.18,.69,.79),('white',),None),('bath',(1.55,1.81,.28,.405,.55,.78),('paper','chrome'),None)]
for a_,b_,m_,f_ in OLD6: i_=faces(bpy.data.objects[a_],b_,m_,f_);print('old',a_,m_,len(i_));drop(bpy.data.objects[a_],i_)
with bpy.data.libraries.load('/home/claude/build/v6.blend') as (a_,b_): b_.objects=[n for n in a_.objects if n.startswith('n_')]
N={}
for o_ in b_.objects:
    bpy.context.scene.collection.objects.link(o_);N[o_.name[2:]]=o_
    for s_ in o_.material_slots: v4mat(s_.material,DUSK)
sc=bpy.context.scene;sc.render.engine='CYCLES';c=sc.cycles;c.max_bounces=7;c.diffuse_bounces=6;c.use_adaptive_sampling=False;c.caustics_reflective=False;c.caustics_refractive=False;c.sample_clamp_indirect=6
DK=json.load(open('/home/claude/b2/dusk.json'))
for o in bpy.data.objects:
    if o.name.startswith('G_'): o.hide_render=True
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;nt=w.node_tree;bg=nt.nodes['Background'];et=nt.nodes.new('ShaderNodeTexEnvironment');et.image=bpy.data.images.load('/home/claude/b2/env2.hdr' if DUSK else '/home/claude/b2/env.hdr');nt.links.new(et.outputs[0],bg.inputs[0]);WK=1.0 if DUSK else 1.55
l=bpy.data.lights.new('s','SUN');l.energy=5.5;l.color=(1,.95,.87);l.angle=.009;so=bpy.data.objects.new('s',l);sc.collection.objects.link(so);so.rotation_euler=Vector((-.36,.80,-.969)).to_track_quat('-Z','Y').to_euler()
if DUSK:
    s_=DK['sun'];so.rotation_euler=Vector((-s_[0],s_[2],-s_[1])).to_track_quat('-Z','Y').to_euler();l.energy=1.5;l.color=(1,.50,.21);l.angle=.02
    for m in bpy.data.materials:
        d=MD_.get(m.name.split('.')[0],{})
        if d.get('d') and m.node_tree: v4mat(m,True)
    for m in bpy.data.materials:
        if m.name.split('.')[0]=='warmlight' and m.node_tree:
            for n_ in m.node_tree.nodes:
                if n_.type=='EMISSION': n_.inputs[1].default_value=4.5
bpy.ops.mesh.primitive_plane_add(size=300,location=(0,0,-1.75*S));SEA=bpy.context.object;m=bpy.data.materials.new('sea');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.17,.36,.36,1);SEA.data.materials.append(m)
EM=[(n_,n_.inputs[1].default_value) for m in bpy.data.materials if m.node_tree for n_ in m.node_tree.nodes if n_.type=='EMISSION']
def emis(on):
    for n_,v in EM: n_.inputs[1].default_value=v if on else 0
for m in bpy.data.materials:      # the new lamp has a calculation of its own
    if m.name.split('.')[0]=='lamp6' and m.node_tree:
        for n_ in m.node_tree.nodes:
            if n_.type=='EMISSION': n_.inputs[1].default_value=0
EM=[(n_,v) for n_,v in EM if n_.inputs[1].default_value>0]
def portal(cx,cy,cz,w,h,d):
    L=bpy.data.lights.new('p','AREA');L.shape='RECTANGLE';L.size=w*S;L.size_y=h*S;L.cycles.is_portal=True;q=bpy.data.objects.new('p',L);sc.collection.objects.link(q);q.location=(cx*S,cy*S,cz*S);q.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler()
portal(3.76,1.38,1.2,1.4,1.45,(-1,0,0));portal(2.85,2.48,1.0,1.42,2.0,(0,-1,0));portal(3.06,-1.38,1.84,.48,.4,(0,1,0));portal(1.53,-1.38,1.84,.48,.4,(0,1,0));portal(2.18,3.15,1.02,1.5,2.04,(-1,0,0))
c.bake_type='DIFFUSE'
o=bpy.data.objects['bath'];me=o.data;n=len(me.vertices);co=np.empty(n*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3)/S;sel=set()
for p_ in me.polygons:
    v=co[list(p_.vertices)];lo,hi=v.min(0),v.max(0);c_=v.mean(0)+np.array(p_.normal)*.02
    if WEST and not(p_.normal.x>.9 and abs(v[:,0].mean()-1.0)<.02 and hi[2]>1.2): continue
    if lo[0]<2.12 and hi[0]>.985 and lo[1]<.402 and hi[1]>-.302 and hi[2]>-.02 and lo[2]<2.23:
        # only the sides that look into the little room
        if p_.normal.y>.5 and v[:,1].mean()>.41 or p_.normal.y<-.5 and v[:,1].mean()<-.32: continue
        sel.add(p_.index)
sub=o.copy();sub.data=me.copy();sub.name='sub';sc.collection.objects.link(sub)
def keep(ob,fn):
    bm=bmesh.new();bm.from_mesh(ob.data);bm.faces.ensure_lookup_table();bmesh.ops.delete(bm,geom=[f for f in bm.faces if not fn(f.index)],context='FACES');bm.to_mesh(ob.data);bm.free()
keep(sub,lambda i:i in sel);keep(o,lambda i:i not in sel);print('faces',len(sel),flush=True)
bpy.ops.object.select_all(action='DESELECT');sub.select_set(True);bpy.context.view_layer.objects.active=sub;sub.data.uv_layers.active=sub.data.uv_layers['LM']
im=bpy.data.images.new('L',SIZE,SIZE,float_buffer=True,alpha=False);im.colorspace_settings.name='Non-Color'
for ms in sub.material_slots:
    t=ms.material.node_tree;n=t.nodes.get('BK') or t.nodes.new('ShaderNodeTexImage');n.name='BK';n.image=im;t.nodes.active=n
def bake(tag,spp,kind='DIFFUSE',pf={'DIRECT','INDIRECT'}):
    c.samples=spp;c.bake_type=kind;t0=time.time();bpy.ops.object.bake(type=kind,pass_filter=pf if kind=='DIFFUSE' else set(),margin=3,margin_type='EXTEND',use_clear=True,uv_layer='LM')
    a=np.empty(SIZE*SIZE*4,np.float32);im.pixels.foreach_get(a);a=a.reshape(SIZE,SIZE,4)[::-1,:,:3].copy();print(A[0],tag,round(time.time()-t0),'s mean',a[np.abs(a).sum(-1)>0].mean(0),flush=True);return a
R={}
so.hide_render=True;bg.inputs[1].default_value=WK;emis(True);R['sky']=bake('sky',SPP)
so.hide_render=False;bg.inputs[1].default_value=0;emis(False);R['sun']=bake('sun',max(16,SPP//2),pf={'INDIRECT'})
so.hide_render=True;R['pos']=bake('pos',1,'POSITION')
np.savez_compressed(f'/home/claude/build/wcroom_{A[0]}{"_w" if WEST else ""}.npz',**R);print('ROOMDONE',A[0])
