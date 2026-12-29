# MakeHuman bodies (CC0) in numpy: shape, skeleton, weights, fitted hair, and swimwear made from the body's own offset layer
import numpy as np,gzip,json,os,math
from PIL import Image
AS='/home/claude/ppl/a/base/';R='/home/claude/repos2/';MP=R+'mpfb/src/mpfb/data/';HP=R+'mhpy3/base/'
def _obj(p):
    V=[];UV=[];F=[];FU=[];G=[];g='';
    for l in open(p):
        if l.startswith('v '): V.append(list(map(float,l.split()[1:4])))
        elif l.startswith('vt '): UV.append(list(map(float,l.split()[1:3])))
        elif l.startswith('g ') or l.startswith('usemtl') and False: g=l.split()[1]
        elif l.startswith('f '):
            a=[x.split('/') for x in l.split()[1:]];F.append([int(x[0])-1 for x in a]);FU.append([int(x[1])-1 if len(x)>1 and x[1] else 0 for x in a]);G.append(g)
    return np.array(V),np.array(UV) if UV else np.zeros((1,2)),F,FU,np.array(G)
BV,BUV,BF,BFU,BG=_obj(MP+'3dobjs/base.obj')
_T={}
def target(n):
    if n not in _T:
        p=MP+'targets/'+n+'.target.gz'
        if not os.path.exists(p): _T[n]=None;print('no target',n);return None
        i=[];d=[]
        for l in gzip.open(p,'rt'):
            if l[0]=='#' or not l.strip(): continue
            q=l.split();i.append(int(q[0]));d.append([float(x) for x in q[1:4]])
        _T[n]=(np.array(i,int),np.array(d).reshape(-1,3))
    return _T[n]
def shape(sex,race,age=.0,muscle=.5,weight=.5,height=.5,prop=.6,extra={}):
    """age 0 young .. 1 old; muscle, weight, height, prop 0..1 ; race dict of african asian caucasian"""
    v=BV.copy();W={}
    tri=lambda x,lo,mid,hi:{lo:max(0,1-2*x),mid:1-abs(2*x-1),hi:max(0,2*x-1)}
    A={'young':1-age,'old':age};M=tri(muscle,'minmuscle','averagemuscle','maxmuscle');K=tri(weight,'minweight','averageweight','maxweight')
    for a,wa in A.items():
        if wa<=0: continue
        for r,wr in race.items(): W[f'macrodetails/{r}-{sex}-{a}']=wa*wr
        for m,wm in M.items():
            for k,wk in K.items():
                w=wa*wm*wk
                if w<=0: continue
                W[f'macrodetails/universal-{sex}-{a}-{m}-{k}']=w
                if height!=.5: W[f'macrodetails/height/{sex}-{a}-{m}-{k}-{"max" if height>.5 else "min"}height']=w*abs(2*height-1)
                if prop!=.5: W[f'macrodetails/proportions/{sex}-{a}-{m}-{k}-{"ideal" if prop>.5 else "uncommon"}proportions']=w*abs(2*prop-1)
    W.update(extra)
    for n,w in W.items():
        t=target(n)
        if t: v[t[0]]+=t[1]*w
    return v
_rig=json.load(open(MP+'rigs/standard/rig.mixamo.json'))['bones'];_w=json.load(open(MP+'rigs/standard/weights.mixamo.json'))['weights']
CB=['pelvis','spine','spine1','spine2','neck','head','Lclav','Larm','Lfore','Lhand','Rclav','Rarm','Rfore','Rhand','Lthigh','Lcalf','Lfoot','Ltoe','Rthigh','Rcalf','Rfoot','Rtoe'];PAR=[-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,16,0,18,19,20]
MX=dict(Hips='pelvis',Spine='spine',Spine1='spine1',Spine2='spine2',Neck='neck',Head='head',LeftShoulder='Lclav',LeftArm='Larm',LeftForeArm='Lfore',LeftHand='Lhand',RightShoulder='Rclav',RightArm='Rarm',RightForeArm='Rfore',RightHand='Rhand',LeftUpLeg='Lthigh',LeftLeg='Lcalf',LeftFoot='Lfoot',LeftToeBase='Ltoe',RightUpLeg='Rthigh',RightLeg='Rcalf',RightFoot='Rfoot',RightToeBase='Rtoe')
_cb={}
def _CUBE(n):
    if n not in _cb: _cb[n]=sorted({k for i,g in enumerate(BG) if g==n for k in BF[i]})
    return _cb[n]
def joint(v,b,end='head'):
    q=_rig['mixamorig:'+b][end]
    if q.get('vertex_indices'): return v[q['vertex_indices']].mean(0)
    if q.get('vertex_index') is not None: return v[q['vertex_index']]
    return v[_CUBE(q['cube_name'])].mean(0)
def skeleton(v): # joint positions (22) + tails
    J=np.zeros((22,3));T=np.zeros((22,3))
    for m,c in MX.items(): J[CB.index(c)]=joint(v,m);T[CB.index(c)]=joint(v,m,'tail')
    return J,T
FN=[b for b in _rig if 'Hand' in b and b.split(':')[1] not in('LeftHand','RightHand')]
def weights():
    W=np.zeros((len(BV),22+len(FN)));
    for b,l in _w.items():
        n=b.split(':')[1];k=CB.index(MX[n]) if n in MX else 22+FN.index(b)
        for i,x in l: W[i,k]+=x
    return W/np.maximum(W.sum(1,keepdims=True),1e-9)
WB=weights()
def curl(v,deg=(18,26,22),thumb=10): # relaxed hands: bend the fingers in the rest shape
    import itertools
    v=v.copy()
    for S_ in('Left','Right'):
        for fg in('Index','Middle','Ring','Pinky','Thumb'):
            ch=[f'mixamorig:{S_}Hand{fg}{k}' for k in(1,2,3)];
            if ch[0] not in _rig: continue
            P=[joint(v,c.split(':')[1]) for c in ch]+[joint(v,ch[2].split(':')[1],'tail')]
            hd=joint(v,f'{S_}Hand');idx=joint(v,f'{S_}HandIndex1');pk=joint(v,f'{S_}HandPinky1');ax=(pk-idx);ax/=np.linalg.norm(ax)
            if fg=='Thumb': d=P[1]-P[0];up=np.cross(P[0]-hd,ax);ax=np.cross(d/np.linalg.norm(d),up/np.linalg.norm(up));ax/=np.linalg.norm(ax)
            sg=1 if S_=='Left' else -1;D=np.zeros_like(v);acc=np.eye(4)
            Ms=[];cur=np.eye(4)
            for k in range(3):
                a=math.radians((deg[k] if fg!='Thumb' else thumb)*(1+.12*(('Index','Middle','Ring','Pinky','Thumb').index(fg)%4)))*sg;K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);Rk=np.eye(3)+math.sin(a)*K+(1-math.cos(a))*K@K;M=np.eye(4);M[:3,:3]=Rk;M[:3,3]=P[k]-Rk@P[k];cur=cur@M;Ms.append(cur.copy())
            for k in range(3):
                j=22+FN.index(ch[k]);w=WB[:,j:j+1]
                D+=w*((v@Ms[k][:3,:3].T+Ms[k][:3,3])-v)
            v=v+D
    return v
def fit(path,v):
    """clothes / hair / eyes fitted to the body v : returns vertices, uv, faces, face-uv"""
    d=os.path.dirname(path);sc={};vs=[];on=False;obj=None;zd=None
    for l in open(path):
        q=l.split()
        if not q or l[0]=='#': continue
        if q[0]=='obj_file': obj=q[1]
        elif q[0] in('x_scale','y_scale','z_scale'): sc[q[0][0]]=(int(q[1]),int(q[2]),float(q[3]))
        elif q[0]=='verts': on=True
        elif on:
            if not(q[0].lstrip('-').isdigit()): on=not vs;continue
            vs.append([float(x) for x in q])
    S=np.array([abs(v[sc[a][0]][i]-v[sc[a][1]][i])/sc[a][2] if a in sc else 1 for i,a in enumerate('xyz')]);out=[];B=[]
    for q in vs:
        if len(q)==1: out.append(v[int(q[0])]);B.append([(int(q[0]),1.)])
        else: i=[int(x) for x in q[:3]];w=q[3:6];o=np.array(q[6:9]) if len(q)>=9 else np.zeros(3);out.append(v[i[0]]*w[0]+v[i[1]]*w[1]+v[i[2]]*w[2]+o*S);B.append(list(zip(i,w)))
    V,UV,F,FU,G=_obj(os.path.join(d,obj));W=np.array([sum(WB[i]*w for i,w in b) for b in B]);return np.array(out),UV,F,FU,W
if __name__=='__main__':
    v=shape('male',dict(caucasian=1.));J,T=skeleton(v);print({c:J[i].round(2).tolist() for i,c in enumerate(CB)});b=[i for i,g in enumerate(BG) if g=='body'];vb=sorted({k for i in b for k in BF[i]});print('height',np.ptp(v[vb][:,1]),'ground',v[vb][:,1].min())
    t=sorted({k for i,g in enumerate(BG) if g=='helper-tights' for k in BF[i]});s_=sorted({k for i,g in enumerate(BG) if g=='helper-skirt' for k in BF[i]});print('skirt',BV[s_].min(0),BV[s_].max(0));print({q.get('strategy') for x in _rig.values() for q in(x['head'],x['tail'])})
