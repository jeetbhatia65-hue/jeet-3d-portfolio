import sys;sys.path.insert(0,'/home/claude/ppl')
from export import finish
from rbp import *
from rig import DPAR
SL=[('Pelvis','Spine'),('Spine1',),('Spine2',),('Neck','Neck1'),('Neck2',),('Head','Xtra Mouth','Xtra Eye L','Xtra Eye R'),('Ear L',),('EarR',),('L UpperArm','L Clavicle'),('L Forearm',),('L Hand','L Finger0'),('R UpperArm','R Clavicle'),('R Forearm',),('R Hand','R Finger0'),('L Thigh',),('L Calf',),('L Foot','L Toe0'),('R Thigh',),('R Calf',),('R Foot','R Toe0'),('Tail','Tail1'),('Tail2','Tail3')]
def dog():
    f='/home/claude/repos2/rb/Assets/Animals/Dog_Beagle_01/';bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.fbx(filepath=f+'Export/Dog_Beagle_01.fbx');a=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];Ma=np.array(a.matrix_world);J=np.array([(Ma@np.array(a.data.bones['beagle '+s[0]].matrix_local))[:3,3] for s in SL])@FR.T;ix={'beagle '+n:i for i,s in enumerate(SL) for n in s}
    o=[o for o in bpy.data.objects if o.type=='MESH'][0];me=o.data;me.calc_loop_triangles();Mw=np.array(o.matrix_world);V=np.array([v.co for v in me.vertices]);V=(np.c_[V,np.ones(len(V))]@Mw.T)[:,:3]@FR.T;W=np.zeros((len(V),22));gs=[ix.get(g.name,0) for g in o.vertex_groups]
    for v in me.vertices:
        for g in v.groups: W[v.index,gs[g.group]]+=g.weight
    W/=np.maximum(W.sum(1,keepdims=True),1e-9);uv=np.array([l.uv for l in me.uv_layers[0].data]);uv[:,1]=1-uv[:,1];T=np.array([t.vertices for t in me.loop_triangles]);L=np.array([t.loops for t in me.loop_triangles]);P=V[T].reshape(-1,3);u=uv[L].reshape(-1,2);w=W[T].reshape(-1,22);key=np.round(np.column_stack([P,u]),5);_,fi,inv=np.unique(key,axis=0,return_index=True,return_inverse=True)
    im=np.asarray(Image.open(f+'Textures/beagle_color.tga').convert('RGB').resize((1024,1024),Image.LANCZOS)).astype(np.float32)/255;A=np.ones((1024,1024,4),np.float32);A[...,:3]=im;print('dog uv',uv.min(0),uv.max(0))
    return dict(name='dog',p=P[fi],uv=u[fi]%1.0,w=w[fi],m=np.full(len(fi),5),t=inv.reshape(-1,3),J=J,T=J.copy(),atlas=A,sex='d',par=DPAR)
if __name__=='__main__': finish(dog())
