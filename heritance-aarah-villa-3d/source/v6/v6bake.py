# light per point for the version 4 parts, each in the position in which it is seen
import bpy,bmesh,sys,time,math,json
import numpy as np
from mathutils import Vector
sys.path.insert(0,'/home/claude')
from parts4 import *
S=1.33;A=sys.argv[sys.argv.index('--')+1:];DUSK=A[0]=='dusk';Q=float(A[1]);ONLY=A[2].split(',') if len(A)>2 else None
bpy.ops.wm.open_mainfile(filepath='/home/claude/build/villa.blend');exec(open('/home/claude/v4add.py').read());exec(open('/home/claude/open4.py').read())
opened(bpy.data.objects,True);exec(open('/home/claude/old5.py').read());without_old(bpy.data.objects)
for o_ in v4add('*',DUSK).values(): pass
from slab import slab;slab(bpy.data.objects['bed'])
OLD6=[('bath',(1.13,1.57,-.06,.28,-.01,.67),('ceramic',),None),('bath',(1.135,1.151,.04,.18,.69,.79),('white',),None),('bath',(1.55,1.81,.28,.405,.55,.78),('paper','chrome'),None),('furn',(1.28,1.58,4.12,4.42,.29,.41),('speaker','gold'),None)]
for a_,b_,m_,f_ in OLD6: i_=faces(bpy.data.objects[a_],b_,m_,f_);print('old',a_,m_,len(i_));drop(bpy.data.objects[a_],i_)
with bpy.data.libraries.load('/home/claude/build/v6.blend') as (a_,b_): b_.objects=[n for n in a_.objects if n.startswith('n_')]
N={}
for o_ in b_.objects:
    bpy.context.scene.collection.objects.link(o_);N[o_.name[2:]]=o_
    for s_ in o_.material_slots: v4mat(s_.material,DUSK)
J=json.load(open('/home/claude/build/v6.json'))
sc=bpy.context.scene;sc.render.engine='CYCLES';c=sc.cycles;c.max_bounces=6;c.diffuse_bounces=5;c.use_adaptive_sampling=False;c.caustics_reflective=False;c.caustics_refractive=False;c.sample_clamp_indirect=6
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
if ONLY==['wc6']:      # light reaches the toilet through the bathroom's windows: look there first
    for cx,cy,cz,w_,h_,d_ in ((3.76,1.38,1.2,1.4,1.45,(-1,0,0)),(2.85,2.48,1.0,1.42,2.0,(0,-1,0)),(3.06,-1.38,1.84,.48,.4,(0,1,0)),(1.53,-1.38,1.84,.48,.4,(0,1,0)),(2.18,3.15,1.02,1.5,2.04,(-1,0,0))):
        L_=bpy.data.lights.new('p','AREA');L_.shape='RECTANGLE';L_.size=w_*S;L_.size_y=h_*S;L_.cycles.is_portal=True;q_=bpy.data.objects.new('p',L_);sc.collection.objects.link(q_);q_.location=(cx*S,cy*S,cz*S);q_.rotation_euler=Vector(d_).to_track_quat('-Z','Y').to_euler()
RES={};POSE={k:v['pose'] for k,v in J.items()};c.bake_type='DIFFUSE'
for o in N.values(): at=o.data.color_attributes.new('BK','FLOAT_COLOR','POINT');o.data.color_attributes.active_color=at
for pose in (0,1,2,3,4,5,9):
    L=[k for k in N if (POSE[k]==pose if pose!=9 else k=='sea') and not (pose==0 and k=='sea') and (ONLY is None or k in ONLY)]
    if not L: continue
    SEA.hide_render=pose==9
    for k,o in N.items(): o.hide_render=False
    bpy.context.view_layer.update();bpy.ops.object.select_all(action='DESELECT')
    for k in L: N[k].select_set(True)
    bpy.context.view_layer.objects.active=N[L[0]]
    def vb(tag,spp,direct,indirect):
        c.samples=max(4,int(spp*Q));t0=time.time();bpy.ops.object.bake(type='DIFFUSE',pass_filter=set((['DIRECT'] if direct else [])+(['INDIRECT'] if indirect else [])),target='VERTEX_COLORS',use_clear=True)
        for k in L: a=np.empty(len(N[k].data.vertices)*4,np.float32);N[k].data.color_attributes['BK'].data.foreach_get('color',a);RES[k+':'+tag]=a.reshape(-1,4)[:,:3].astype(np.float16)
        print(A[0],pose,tag,round(time.time()-t0),'s',len(L),flush=True)
    e0,c0=l.energy,l.color[:]
    so.hide_render=True;bg.inputs[1].default_value=WK;emis(True);vb('sky',288,True,True)
    so.hide_render=False;bg.inputs[1].default_value=0;emis(False);vb('sun',128,False,True)
    l.energy=5.5;l.color=(1,1,1);vb('dir',48,True,False);l.energy=e0;l.color=c0
f=f'/home/claude/build/v6v_{A[0]}.npz'
if ONLY: z=dict(np.load(f));z.update(RES);RES=z
np.savez_compressed(f,**RES);print('V6DONE',A[0])
