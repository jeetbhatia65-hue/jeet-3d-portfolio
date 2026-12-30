# light of the downlight above the toilet: on the toilet (per point) and on the walls, floor and ceiling around it (bath light map)
import bpy,bmesh,sys,time,math,json
import numpy as np
from mathutils import Vector
sys.path.insert(0,'/home/claude')
from parts4 import *
WEST='west' in sys.argv;S=1.33;A=sys.argv[sys.argv.index('--')+1:];SIZE=int(A[0]);SPP=int(A[1]);DUSK=False
bpy.ops.wm.open_mainfile(filepath='/home/claude/build/villa.blend');exec(open('/home/claude/v4add.py').read());exec(open('/home/claude/open4.py').read())
opened(bpy.data.objects,True);exec(open('/home/claude/old5.py').read());without_old(bpy.data.objects)
for o_ in v4add('*',False).values(): pass
from slab import slab;slab(bpy.data.objects['bed'])
OLD6=[('bath',(1.13,1.57,-.06,.28,-.01,.67),('ceramic',),None),('bath',(1.135,1.151,.04,.18,.69,.79),('white',),None),('bath',(1.55,1.81,.28,.405,.55,.78),('paper','chrome'),None)]
for a_,b_,m_,f_ in OLD6: i_=faces(bpy.data.objects[a_],b_,m_,f_);print('old',a_,m_,len(i_));drop(bpy.data.objects[a_],i_)
with bpy.data.libraries.load('/home/claude/build/v6.blend') as (a_,b_): b_.objects=[n for n in a_.objects if n.startswith('n_')]
N={}
for o_ in b_.objects:
    bpy.context.scene.collection.objects.link(o_);N[o_.name[2:]]=o_
    for s_ in o_.material_slots: v4mat(s_.material,False)
sc=bpy.context.scene;sc.render.engine='CYCLES';c=sc.cycles;c.max_bounces=7;c.diffuse_bounces=6;c.use_adaptive_sampling=False;c.caustics_reflective=False;c.caustics_refractive=False;c.sample_clamp_indirect=0
for o in bpy.data.objects:
    if o.name.startswith('G_'): o.hide_render=True
    if o.type=='LIGHT': o.hide_render=True
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[1].default_value=0
for m in bpy.data.materials:
    if m.node_tree:
        for n_ in m.node_tree.nodes:
            if n_.type=='EMISSION': n_.inputs[1].default_value=0
N['wclamp'].hide_render=True
L=bpy.data.lights.new('d','SPOT');L.energy=20;L.color=(1,1,1);L.spot_size=math.radians(118);L.spot_blend=1.;L.shadow_soft_size=.034;q=bpy.data.objects.new('d',L);sc.collection.objects.link(q);q.location=(1.55*S,.05*S,2.22*S-.012)
bpy.context.view_layer.update();RES={}
# toilet, per point
o=N['wc6'];at=o.data.color_attributes.new('BK','FLOAT_COLOR','POINT');o.data.color_attributes.active_color=at;c.bake_type='DIFFUSE';bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
c.samples=SPP*3 if not WEST else 1;t0=time.time();bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},target='VERTEX_COLORS',use_clear=True);a=np.empty(len(o.data.vertices)*4,np.float32);o.data.color_attributes['BK'].data.foreach_get('color',a);RES['wc6']=a.reshape(-1,4)[:,:3].copy();print('toilet',round(time.time()-t0),'s mean',RES['wc6'].mean(0),flush=True)
WEST or np.savez_compressed('/home/claude/build/wclamp_v.npz',**RES)
# the room around it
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
c.samples=SPP;t0=time.time();bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=3,margin_type='EXTEND',use_clear=True,uv_layer='LM')
a=np.empty(SIZE*SIZE*4,np.float32);im.pixels.foreach_get(a);a=a.reshape(SIZE,SIZE,4)[::-1,:,:3];print('room',round(time.time()-t0),'s mean',a[a.sum(-1)>0].mean(0),flush=True)
np.savez_compressed('/home/claude/build/wclamp_lm%s.npz'%('_w' if WEST else ''),lm=a.astype(np.float32));print('LAMPDONE')
