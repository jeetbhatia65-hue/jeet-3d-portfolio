# all motions as world rotations of 22 bones against one common rest pose (arms sideways, legs down; left +x, up +y, front +z)
import numpy as np,sys,math,json
sys.path.insert(0,'/home/claude/ppl')
CB=['pelvis','spine','spine1','spine2','neck','head','Lclav','Larm','Lfore','Lhand','Rclav','Rarm','Rfore','Rhand','Lthigh','Lcalf','Lfoot','Ltoe','Rthigh','Rcalf','Rfoot','Rtoe'];PAR=[-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,16,0,18,19,20]
CAN={7:(1,0,0),8:(1,0,0),9:(1,0,0),11:(-1,0,0),12:(-1,0,0),13:(-1,0,0),14:(0,-1,0),15:(0,-1,0),18:(0,-1,0),19:(0,-1,0)}   # limbs that get lined up; the rest keep their own rest direction
CH={7:8,8:9,11:12,12:13,14:15,15:16,18:19,19:20}
def rot(a,b): # shortest turn from a to b
    a=np.asarray(a,float);b=np.asarray(b,float);a/=np.linalg.norm(a);b/=np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c) if c>-.999 else np.diag([1,-1,-1.])
def align(J,Tl): # rest joints -> 22 rotations that bring the limbs into the common pose
    A=np.tile(np.eye(3),(22,1,1))
    for b,d in CAN.items():
        e=J[CH[b]]-J[b] if b in CH else Tl[b]-J[b]
        if b in(9,13): e=J[b]-J[b-1]        # hands follow the forearm
        A[b]=rot(e,d)
    return A
def quat(R):
    R=np.asarray(R);q=np.empty(R.shape[:-2]+(4,));m=R.reshape(-1,3,3);o=q.reshape(-1,4)
    for i,r in enumerate(m):
        t=np.trace(r)
        if t>0: s=math.sqrt(t+1)*2;o[i]=((r[2,1]-r[1,2])/s,(r[0,2]-r[2,0])/s,(r[1,0]-r[0,1])/s,s/4)
        else:
            k=int(np.argmax(np.diag(r)));a,b=(k+1)%3,(k+2)%3;s=math.sqrt(max(1e-12,1+r[k,k]-r[a,a]-r[b,b]))*2;v=np.zeros(4);v[k]=s/4;v[a]=(r[a,k]+r[k,a])/s;v[b]=(r[b,k]+r[k,b])/s;v[3]=(r[b,a]-r[a,b])/s;o[i]=v
    return o.reshape(q.shape)
def mat(q):
    q=np.asarray(q,float);q=q/np.linalg.norm(q,axis=-1,keepdims=True);x,y,z,w=np.moveaxis(q,-1,0);return np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],-1).reshape(q.shape[:-1]+(3,3))
def smoothq(Q): # same sign along time
    Q=Q.copy()
    for t in range(1,len(Q)): s=(Q[t]*Q[t-1]).sum(-1)<0;Q[t][s]*=-1
    return Q
def looped(Q,P,n): # cross-fade the last n frames into the first
    Q=smoothq(Q);P=P.copy();L=len(Q)-n
    for i in range(n):
        k=(i+.5)/n;a,b=Q[L+i],Q[i];s=np.where((a*b).sum(-1,keepdims=True)<0,-1,1);q=a*s*(1-k)+b*k;Q[i]=q/np.linalg.norm(q,axis=-1,keepdims=True);P[i]=P[L+i]*(1-k)+P[i]*k
    return smoothq(Q[:L]),P[:L]
OUT={}
def store(name,Q,P,fps,loop=True,speed=0,**k): OUT[name]=dict(q=Q.astype(np.float32),p=P.astype(np.float32),fps=fps,loop=loop,speed=speed,**k);print(name,Q.shape,'fps',fps,'len',round(len(Q)/fps,2),'s speed',round(float(speed),3),flush=True)
# ---------------------------------------------------------------- swimming (CMU motion library)
import cmu
MC=dict(Hips=0,LowerBack=1,Spine=2,Spine1=3,Neck=4,Head=5,LeftShoulder=6,LeftArm=7,LeftForeArm=8,LeftHand=9,RightShoulder=10,RightArm=11,RightForeArm=12,RightHand=13,LeftUpLeg=14,LeftLeg=15,LeftFoot=16,LeftToeBase=17,RightUpLeg=18,RightLeg=19,RightFoot=20,RightToeBase=21)
def swim(f,name,t0,t1,step=5,per=(1.6,3.4)):
    J,dt,M=cmu.bvh(f'/home/claude/repos2/cmu/data/{f[:3]}/{f}.bvh');M=M[1:][int(t0/dt):int(t1/dt):step];dt*=step;R,P=cmu.fk(J,M);R0,P0=cmu.fk(J,np.zeros((1,M.shape[1])));ix=[[j['n'] for j in J].index(n) for n in MC];Jr=P0[0,ix]-P0[0,ix[0]];Tl=np.array([P0[0,[k for k,j in enumerate(J) if j['p']==i][0]]-P0[0,ix[0]] if any(j['p']==i for j in J) else Jr[k] for k,i in enumerate(ix)])
    A=align(Jr,Tl);C=np.einsum('tbij,bkj->tbik',R[:,ix],A);Q=smoothq(quat(C));hip=Jr[0,1]-Jr[[16,20],1].mean();p=(P[:,ix[0]]-P[0,ix[0]])/hip
    # best loop
    n=len(Q);best=(9e9,0,0);F=Q[:,[7,8,11,12,14,15,18,19,0]].reshape(n,-1);nb=6
    for a in range(0,n-int(per[0]/dt)-nb):
        for b in range(a+int(per[0]/dt),min(n-nb,a+int(per[1]/dt))):
            d=((F[a:a+nb]-F[b:b+nb])**2).sum()
            if d<best[0]: best=(d,a,b)
    d,a,b=best;Q,p=Q[a:b+nb],p[a:b+nb];p=p-p.mean(0);p[:,[0,2]]*=.25;Q,p=looped(Q,p,nb);fd=mat(Q[:,3]).mean(0)@np.array([0,1,0]);store(name,Q,p,round(1/dt,3),speed=.0,fwd=fd.round(3).tolist());print('  loop err',round(d,3),'frames',a,b,'head points to',fd.round(2))
if 'swim' in sys.argv or 'all' in sys.argv:
    swim('126_11','crawl',4,14);swim('125_03','breast',8,30,per=(1.2,3.2))
# ---------------------------------------------------------------- walking, talking, sitting (Rocketbox)
if 'rb' in sys.argv or 'all' in sys.argv:
    import bpy
    RB='/home/claude/repos2/rb/Assets/';BN=['Pelvis','Spine','Spine1','Spine2','Neck','Head','L Clavicle','L UpperArm','L Forearm','L Hand','R Clavicle','R UpperArm','R Forearm','R Hand','L Thigh','L Calf','L Foot','L Toe0','R Thigh','R Calf','R Foot','R Toe0']
    F=np.array([[1,0,0],[0,0,1],[0,-1,0]],float)         # Blender world -> left, up, front (set from the bind pose below)
    def arm(): return [o for o in bpy.data.objects if o.type=='ARMATURE'][0]
    def bind(av):
        bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.fbx(filepath=RB+av);a=arm();pre=a.data.bones[0].name.split(' ')[0];M=np.array(a.matrix_world);R=[];P=[]
        for n in BN: m=M@np.array(a.data.bones[f'{pre} {n}'].matrix_local);R.append(m[:3,:3]/np.linalg.norm(m[:3,0]));P.append(m[:3,3])
        return np.array(R),np.array(P)
    BD={}
    for s,av in(('m','Avatars/Adults/Male_Adult_01/Export/Male_Adult_01.fbx'),('f','Avatars/Adults/Female_Party_02/Export/Female_Party_02.fbx')):
        R,P=bind(av);left=P[14]-P[18];left[2]=0;left/=np.linalg.norm(left);up=np.array([0,0,1.]);fr=np.cross(left,up)*1.0;toe=P[17]-P[16];fr=fr if fr@toe>0 else -fr;Fm=np.stack([left,up,fr]);print(s,'frame',Fm.round(2).tolist(),'det',round(np.linalg.det(Fm),2))
        Jr=(P-P[0])@Fm.T;Tl=Jr.copy();BD[s]=(Fm,R,Jr,align(Jr,Tl))
    def rb(f,name,sub='static',step=2,cut=None,nb=5,loop=True,trav=False):
        s=f[0];Fm,Rb,Jr,A=BD[s];bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.fbx(filepath=RB+f'Animations/all_animations_max_motextr_{sub}/{f}.max.fbx');a=arm();sc=bpy.context.scene;act=[x for x in bpy.data.actions if 'Footsteps' not in x.name and 'Helper' not in x.name][0];f0,f1=map(int,act.frame_range);pre=a.data.bones[0].name.split(' ')[0];Cs=[];Ps=[];H=[];hp=[o for o in bpy.data.objects if 'MotionExtraction' in o.name]
        fr=list(range(f0,f1+1,step));fr=fr[:cut] if cut else fr
        for t in fr:
            sc.frame_set(t);M=np.array(a.matrix_world);c=[]
            for k,n in enumerate(BN):
                m=M@np.array(a.pose.bones[f'{pre} {n}'].matrix);r=m[:3,:3]/np.linalg.norm(m[:3,0]);W=Fm@r@Rb[k].T@Fm.T;c.append(W@A[k].T)
                if k==0: Ps.append(Fm@m[:3,3])
            Cs.append(c);H.append(np.array(hp[0].matrix_world)[:3,3] if hp else np.zeros(3))
        Q=smoothq(quat(np.array(Cs)));P=np.array(Ps);hip=-Jr[[16,20],1].mean();base=P[:,1].copy();P=(P-[P[:,0].mean(),0,P[:,2].mean()])/hip;fps=30/step
        sp=np.linalg.norm(H[-1]-H[0])/((len(fr)-1)/fps)/hip if hp else 0
        # turn so that the walk goes straight ahead
        ax=mat(Q[:,0]).mean(0)@np.array([0,0,1.]);yaw=math.atan2(ax[0],ax[2]);Y=np.array([[math.cos(-yaw),0,math.sin(-yaw)],[0,1,0],[-math.sin(-yaw),0,math.cos(-yaw)]]);Q=smoothq(quat(np.einsum('ij,tbjk->tbik',Y,mat(Q))));P=P@Y.T
        if loop and nb: Q,P=looped(Q,P,nb)
        elif loop: Q,P=Q[:-1],P[:-1]
        store(name,Q,P,fps,speed=sp,yaw0=round(yaw,3))
    rb('m_walk_stroll_01','mw1','xy',nb=0);rb('m_walk_stroll_02','mw2','xy',nb=0);rb('m_walk_neutral_01','mw3','xy',nb=0);rb('f_walk_stroll_01','fw1','xy',nb=0);rb('f_walk_stroll_02','fw2','xy',nb=0);rb('f_walk_neutral_01','fw3','xy',nb=0)
    rb('m_idle_look_around_01','mlook',step=4,cut=70);rb('f_idle_look_around_01','flook',step=4,cut=70);rb('m_gestic_talk_relaxed_01','mtalk',step=3,cut=90);rb('f_gestic_talk_relaxed_01','ftalk',step=3,cut=90);rb('f_gestic_laugh_low','flaugh',step=3,cut=70);rb('m_gestic_laugh_low','mlaugh',step=3,cut=70);rb('f_wave_01','fwave',step=3,cut=60);rb('m_wave_01','mwave',step=3,cut=60);rb('f_take_picture','fpic',step=3,cut=80);rb('m_sit_chair_idle_relaxed_01','msit',step=4,cut=60);rb('f_sit_chair_idle_relaxed_01','fsit',step=4,cut=60);rb('m_idle_neutral_01','midle',step=4,cut=60);rb('f_idle_neutral_01','fidle',step=4,cut=60)
old=np.load('/home/claude/ppl/clips.npy',allow_pickle=True).item() if __import__('os').path.exists('/home/claude/ppl/clips.npy') else {}
old.update(OUT);np.save('/home/claude/ppl/clips.npy',old,allow_pickle=True);print('clips',len(old))
