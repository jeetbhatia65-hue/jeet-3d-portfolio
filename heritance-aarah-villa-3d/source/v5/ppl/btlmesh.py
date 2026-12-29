# the butler: Rocketbox Business_Male_06 (MIT), skeleton of 52 joints, face shapes -> build/btl_raw.npz
import bpy,sys,math,numpy as np
sys.path.insert(0,'/home/claude/ppl')
from btlclips import BN,FR
AV='/home/claude/repos2/rb/Assets/Avatars/Professions/Business_Male_06/Export/Business_Male_06_facial.fbx'
SH=dict(PP=['AA_VI_01_PP'],FF=['AA_VI_02_FF'],TH=['AA_VI_03_TH'],DD=['AA_VI_04_DD'],KK=['AA_VI_05_KK'],CH=['AA_VI_06_CH'],SS=['AA_VI_07_SS'],NN=['AA_VI_08_nn'],RR=['AA_VI_09_RR'],AA=['AA_VI_10_aa'],E=['AA_VI_11_E'],I=['AA_VI_12_I'],O=['AA_VI_13_O'],U=['AA_VI_14_U'],
 blink=['AK_09_EyeBlinkLeft','AK_10_EyeBlinkRight'],browIn=['AK_03_BrowInnerUp'],browOut=['AK_04_BrowOuterUpLeft','AK_05_BrowOuterUpRight'],smile=['AK_44_MouthSmileLeft','AK_45_MouthSmileRight'],cheek=['AK_07_CheekSquintLeft','AK_08_CheekSquintRight'],
 lookL=['AK_15_EyeLookOutLeft','AK_14_EyeLookInRight'],lookR=['AK_13_EyeLookInLeft','AK_16_EyeLookOutRight'],lookU=['AK_17_EyeLookUpLeft','AK_18_EyeLookUpRight'],lookD=['AK_11_EyeLookDownLeft','AK_12_EyeLookDownRight'])
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.fbx(filepath=AV);a=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];o=max([o for o in bpy.data.objects if o.type=='MESH'],key=lambda o:len(o.data.vertices));pre=a.data.bones[0].name.split(' ')[0]
Ma=np.array(a.matrix_world);J=np.array([(Ma@np.array(a.data.bones[f'{pre} {b}'].matrix_local))[:3,3] for b in BN])@FR.T;ix={f'{pre} {b}':i for i,b in enumerate(BN)};par={b.name:(b.parent.name if b.parent else None) for b in a.data.bones}
def slot(g):
    while g is not None and g not in ix: g=par.get(g)
    return ix.get(g,0)
PR=[]
for b in BN: q=par[f'{pre} {b}'];PR.append(slot(q) if q and q in par and any(True for _ in [0]) and q!=None and b!='Pelvis' else -1)
me=o.data;Mw=np.array(o.matrix_world);X=lambda c:(np.c_[c,np.ones(len(c))]@Mw.T)[:,:3]@FR.T
K=me.shape_keys.key_blocks;n=len(me.vertices)
def co(k): c=np.empty(n*3,np.float32);k.data.foreach_get('co',c);return X(c.reshape(-1,3).astype(float))
B=co(K['Basis']);D={k:sum(co(K[q])-B for q in v) for k,v in SH.items()}
W=np.zeros((n,len(BN)));gs=[slot(g.name) for g in o.vertex_groups]
for v in me.vertices:
    for g in v.groups: W[v.index,gs[g.group]]+=g.weight
W/=np.maximum(W.sum(1,keepdims=True),1e-9)
me.calc_loop_triangles();T=np.array([t.vertices for t in me.loop_triangles]);L=np.array([t.loops for t in me.loop_triangles]);mi=np.array([t.material_index for t in me.loop_triangles]);uv=np.array([l.uv for l in me.uv_layers[0].data]);uv[:,1]=1-uv[:,1];cn=np.empty(len(me.loops)*3,np.float32);me.corner_normals.foreach_get('vector',cn);R3=Mw[:3,:3]/np.linalg.norm(Mw[:3,:3],axis=0);cn=cn.reshape(-1,3)@R3.T@FR.T
gy=B[:,1].min();cx=J[0,0];cz=J[0,2];off=np.array([cx,gy,cz]);B-=off;J-=off
print('verts',n,'tris',len(T),'height',B[:,1].max().round(3),'hip',J[0].round(3),'mats',[m.name for m in me.materials],[int((mi==i).sum()) for i in range(len(me.materials))]);print('parents',PR);print({k:(round(float(np.abs(v).max()),4),int((np.abs(v).max(1)>2e-4).sum())) for k,v in D.items()})
np.savez_compressed('/home/claude/build/btl_raw.npz',B=B,W=W,T=T,uv=uv[L],n=cn[L],mi=mi,J=J,par=np.array(PR),**{'d_'+k:v for k,v in D.items()})
