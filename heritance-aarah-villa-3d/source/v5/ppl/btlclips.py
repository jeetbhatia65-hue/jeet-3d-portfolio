# movements for the butler: Rocketbox clips (MIT) -> turns of 52 joints from the rest pose, 20 pictures a second
import bpy,sys,os,math,numpy as np
RB='/home/claude/repos2/rb/Assets/Animations/all_animations_max_motextr_'
FR=np.array([[1,0,0],[0,0,1],[0,-1,0]],float)
BN=['Pelvis','Spine','Spine1','Spine2','Neck','Head','L Clavicle','L UpperArm','L Forearm','L Hand','R Clavicle','R UpperArm','R Forearm','R Hand','L Thigh','L Calf','L Foot','L Toe0','R Thigh','R Calf','R Foot','R Toe0']+[f'{s} Finger{f}{k}' for s in 'LR' for f in range(5) for k in('','1','2')]
def quat(R): # (...,3,3) -> xyzw
    m=R;o=np.empty(m.shape[:-2]+(4,));t=np.trace(m,axis1=-2,axis2=-1)
    for i in np.ndindex(m.shape[:-2]):
        r=m[i];s=t[i]
        if s>0: q=math.sqrt(s+1)*2;v=[(r[2,1]-r[1,2])/q,(r[0,2]-r[2,0])/q,(r[1,0]-r[0,1])/q,q/4]
        else:
            k=int(np.argmax(np.diag(r)));a,b=(k+1)%3,(k+2)%3;q=math.sqrt(max(1e-12,1+r[k,k]-r[a,a]-r[b,b]))*2;v=[0]*4;v[k]=q/4;v[a]=(r[a,k]+r[k,a])/q;v[b]=(r[b,k]+r[k,b])/q;v[3]=(r[b,a]-r[a,b])/q
        o[i]=v
    return o
def bind():
    """how the butler's own bones stand in his rest pose"""
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.fbx(filepath='/home/claude/repos2/rb/Assets/Avatars/Professions/Business_Male_06/Export/Business_Male_06_facial.fbx');a=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];pre=a.data.bones[0].name.split(' ')[0];Mw=np.array(a.matrix_world);R=np.stack([(Mw@np.array(a.data.bones[f'{pre} {b}'].matrix_local))[:3,:3] for b in BN]);return R/np.linalg.norm(R,axis=1,keepdims=True)
def read(name,sub,fps=20):
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.fbx(filepath=f'{RB}{sub}/{name}.max.fbx');a=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];pre=a.data.bones[0].name.split(' ')[0];sc=bpy.context.scene
    ac=a.animation_data.action;f0,f1=ac.frame_range;src=sc.render.fps/sc.render.fps_base;n=int((f1-f0)/src*fps)+1;Mw=np.array(a.matrix_world);have=[f'{pre} {b}' in a.data.bones for b in BN]
    R0=np.stack([(Mw@np.array(a.data.bones[f'{pre} {b}'].matrix_local))[:3,:3] if h else np.eye(3) for b,h in zip(BN,have)]);R0=BIND
    Q=np.zeros((n,52,3,3));P=np.zeros((n,3))
    for i in range(n):
        f=f0+i*src/fps;sc.frame_set(int(f),subframe=f-int(f));M=np.array(a.matrix_world)
        for j,b in enumerate(BN):
            if not have[j]: Q[i,j]=np.eye(3);continue
            X=(M@np.array(a.pose.bones[f'{pre} {b}'].matrix));r=X[:3,:3];r=r/np.linalg.norm(r,axis=0,keepdims=True);Q[i,j]=FR@(r@R0[j].T)@FR.T
            if j==0: P[i]=FR@X[:3,3]
    hip=(FR@(Mw@np.array(a.data.bones[f'{pre} Pelvis'].matrix_local))[:3,3])[1]
    return quat(Q),P/hip,fps,sum(have),hip
if __name__=='__main__':
    O={};BIND=bind()
    for sub in('static','xy'):
        for f in sorted(os.listdir(RB+sub)):
            n=f.split('.')[0]
            if not n.startswith('m_') or n.startswith(('m_sit','m_wave','m_gestic_laugh','m_idle_look')): continue
            try: q,p,fps,h,hip=read(n,sub)
            except Exception as e: print(n,'ERR',e);continue
            O[n+':q']=q.astype(np.float32);O[n+':p']=p.astype(np.float32);d=q[1:]*np.sign((q[1:]*q[:-1]).sum(-1,keepdims=True));fing=np.abs(q[:,22:]-q[:1,22:]).max();print(n,'frames',len(q),'sec',round(len(q)/fps,1),'joints',h,'hip',round(hip,3),'travel',(p[-1]-p[0]).round(2),'finger movement',round(float(fing),2),flush=True)
    np.savez_compressed('/home/claude/build/btl_anim.npz',**O)
