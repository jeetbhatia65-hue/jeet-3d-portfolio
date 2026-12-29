# poses made to measure: cycling, driving, sitting in the cart, standing in water, and the paddling dog
import numpy as np,math,os,sys
sys.path.insert(0,'/home/claude/ppl')
sys.argv=sys.argv[:1]
from clips import CB,PAR,align,quat,mat,smoothq,rot
O='/home/claude/build/ppl/';CL=np.load('/home/claude/ppl/clips.npy',allow_pickle=True).item()
B={n:i for i,n in enumerate(CB)}
def char(n):
    d=np.load(O+n+'.npz',allow_pickle=True);J=d['J'];A=align(J,d['T']) if 'par' not in d else np.tile(np.eye(3),(22,1,1));return dict(J=J,A=A,par=d['par'] if 'par' in d else np.array(PAR),hip=float(J[0,1]-J[[16,20],1].mean()) if 'par' not in d else 1.)
def fk(c,C,root): # world joints of a character, for one frame of common rotations
    R=np.einsum('bij,bjk->bik',C,c['A']);P=np.zeros((22,3));P[0]=root
    for b in range(1,22): p=c['par'][b];P[b]=P[p]+R[p]@(c['J'][b]-c['J'][p])
    return P,R
rx=lambda a:np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]]);ry=lambda a:np.array([[math.cos(a),0,math.sin(a)],[0,1,0],[-math.sin(a),0,math.cos(a)]]);rz=lambda a:np.array([[math.cos(a),-math.sin(a),0],[math.sin(a),math.cos(a),0],[0,0,1]])
D=math.pi/180
def frame_for(rest,axis,d,up): # rotation that turns the rest direction to d and keeps the hinge axis as close as it can to up
    d=d/np.linalg.norm(d);u=up-d*(up@d);u/=np.linalg.norm(u)+1e-9;r=np.asarray(rest,float);a=np.asarray(axis,float);M1=np.stack([r,a,np.cross(r,a)],1);M2=np.stack([d,u,np.cross(d,u)],1);return M2@M1.T
def ik2(a,t,l1,l2,pole): # two-bone chain from a to t, bent towards the pole
    v=t-a;L=np.linalg.norm(v);L=min(L,(l1+l2)*.999);d=v/np.linalg.norm(v);x=(l1*l1-l2*l2+L*L)/(2*L);h=math.sqrt(max(l1*l1-x*x,0));p=pole-d*(pole@d);p/=np.linalg.norm(p);k=a+d*x+p*h;return k,a+d*L
def legs(c,C,P,side,foot,pole,pitch=0.,yaw=0.): # hip already placed; put the ankle at 'foot'
    s=1 if side=='L' else -1;t,k,f,o=[B[side+n] for n in('thigh','calf','foot','toe')];l1=np.linalg.norm(c['J'][k]-c['J'][t]);l2=np.linalg.norm(c['J'][f]-c['J'][k]);kn,an=ik2(P[t],foot,l1,l2,pole);ax=np.cross(kn-P[t],an-kn);n=np.linalg.norm(ax);ax=ax/n if n>1e-6 else np.array([1.,0,0]);ax=ax if ax[0]>0 else -ax   # hinge points to the left
    C[t]=frame_for((0,-1,0),(1,0,0),kn-P[t],ax);C[k]=frame_for((0,-1,0),(1,0,0),an-kn,ax);C[f]=C[o]=ry(yaw)@rx(pitch);return an
def arms(c,C,P,side,hand,pole,grip=None):
    a,f,h=[B[side+n] for n in('arm','fore','hand')];s=1 if side=='L' else -1;l1=np.linalg.norm(c['J'][f]-c['J'][a]);l2=np.linalg.norm(c['J'][h]-c['J'][f]);el,wr=ik2(P[a],hand,l1,l2,pole);ax=np.cross(el-P[a],wr-el);n=np.linalg.norm(ax);ax=ax/n if n>1e-6 else np.array([0,1.,0]);ax=ax if ax[1]*s>0 or abs(ax[1])<.2 else ax
    # elbow hinge of the rest pose: arm sideways, fore arm bends forward about the up axis
    up=ax*(-s) if (ax*(-s))[1]>0 else ax*s;C[a]=frame_for((s,0,0),(0,1,0),el-P[a],up);C[f]=frame_for((s,0,0),(0,1,0),wr-el,up);C[h]=grip if grip is not None else C[f];return wr
def base(lean,head=0.,twist=0.):
    C=np.tile(np.eye(3),(22,1,1));C[0]=rx(lean*.5)
    for i,k in((1,.7),(2,.9),(3,1.)): C[i]=ry(twist*k)@rx(lean*k)
    C[4]=rx(lean*.5);C[5]=rx(head);C[6]=C[10]=C[3];return C
def cycle(n,seat=(.0,.965,-.27),crank=.165,bb=(0,.29,0),grip=(.300,1.055,.165),N=24,sway=.012):
    c=char(n);Q=[];Rt=[];th0=c['J'][B['Lthigh']]-c['J'][0]
    for i in range(N):
        f=i/N*2*math.pi;C=base(11*D,-3*D,3*D*math.sin(f));C[0]=rz(2.0*D*math.sin(f))@C[0];root=np.array(seat)+[sway*math.sin(f)*.5,.004*math.cos(2*f),0]-np.array([0,(c['J'][B['Lthigh']][1]-c['J'][0][1]),0]);P,_=fk(c,C,root)
        for sd,s,ph in(('L',1,0),('R',-1,math.pi)):
            a=f+ph;pd=np.array([s*.125,bb[1]+crank*math.cos(a),bb[2]+crank*math.sin(a)]);pit=(-4+16*math.cos(a+.5)*.5)*D;ank=c['J'][B[sd+'foot']]-c['J'][B[sd+'toe']];sole=c['J'][B[sd+'toe']][1];off=rx(pit)@(ank+[0,sole,0]);off[0]=0;legs(c,C,P,sd,pd+off+[0,.012,0],np.array([s*.16,.15,1.]),pit)
        C[6]=C[3]@rz(-4*D);C[10]=C[3]@rz(4*D);P,_=fk(c,C,root)
        for sd,s in(('L',1),('R',-1)):
            g=np.array([s*grip[0],grip[1]+.030,grip[2]-.055]);arms(c,C,P,sd,g,np.array([s*.75,-.55,-.35]),grip=ry(-s*78*D)@rx(18*D)@rz(-s*8*D))
        Q.append(C);Rt.append(root)
    return smoothq(quat(np.array(Q))),np.array(Rt)/c['hip'],c
def seated(n,clip,hipy,foot=(.10,.0,.38),hands=None,T=None,pole=None,lean=0):
    """a sitting clip with the hips at the height of the bench, feet flat on the floor board, hands free or on something"""
    c=char(n);q=mat(CL[clip]['q']);Q=[];Rt=[]
    for C in q:
        C=C.copy();
        if lean:
            for b in range(0,6): C[b]=rx(lean)@C[b]
            C[4]=rx(-lean*.5)@C[4];C[5]=rx(-lean)@C[5]
        root=np.array([0,hipy,0.]);P,_=fk(c,C,root)
        for sd,s in(('L',1),('R',-1)):
            an=c['J'][B[sd+'foot']][1];legs(c,C,P,sd,np.array([s*foot[0],foot[1]+an,foot[2]]),np.array([s*.14,1.,.35]),0.)
        if hands is not None:
            for sd,s in(('L',1),('R',-1)):
                if hands[0 if s>0 else 1] is None: continue
                h=np.array(hands[0 if s>0 else 1],float);d=np.array([-s*.18,.06,1.]);d/=np.linalg.norm(d);z=np.array([0,math.cos(.7),math.sin(.7)*.55]);z-=d*(z@d);z/=np.linalg.norm(z);x=d*s;arms(c,C,P,sd,h-d*.070,np.array([s*.8,-.7,-.2]) if pole is None else pole,grip=np.stack([x,np.cross(z,x),z],1))
        Q.append(C);Rt.append(root)
    return smoothq(quat(np.array(Q))),np.array(Rt)/c['hip'],c
def tread(clip,arms_w=1.,N=None): # upright in the water: legs slowly kick, arms scull just below the surface
    q=mat(CL[clip]['q']).copy();T=len(q);Q=[]
    for i,C in enumerate(q):
        C=C.copy();f=i/T*2*math.pi*max(1,round(T/CL[clip]['fps']/1.9))
        for sd,s,ph in(('L',1,0),('R',-1,math.pi)):
            a=22*D*math.sin(f+ph)+16*D;C[B[sd+'thigh']]=ry(s*.12)@rz(s*9*D)@rx(-a);C[B[sd+'calf']]=ry(s*.12)@rz(s*4*D)@rx(-a+(34+22*math.cos(f+ph))*D);C[B[sd+'foot']]=C[B[sd+'toe']]=C[B[sd+'calf']]@rx(38*D)
            if arms_w>0:
                g=f*1.0+(0 if s>0 else .5);el=rz(-s*(38+7*math.sin(g))*D);C1=ry(-s*(30+14*math.sin(g))*D)@el;C2=ry(-s*(66+20*math.sin(g-.5))*D)@rz(-s*(10+6*math.cos(g))*D);w=arms_w
                C[B[sd+'arm']]=mixr(C[B[sd+'arm']],C1,w);C[B[sd+'fore']]=mixr(C[B[sd+'fore']],C2,w);C[B[sd+'hand']]=mixr(C[B[sd+'hand']],C2@rx(-10*D),w)
        Q.append(C)
    return smoothq(quat(np.array(Q))),np.zeros((T,3))+[0,1,0]
def mixr(a,b,w): qa,qb=quat(a),quat(b);qb=qb if qa@qb>0 else -qb;return mat(qa*(1-w)+qb*w)
DPAR=np.array([-1,0,1,2,3,4,5,5,2,8,9,2,11,12,0,14,15,0,17,18,0,20])
def dogpad(N=18):
    Q=[];P=[]
    for i in range(N):
        f=i/N*2*math.pi;C=np.tile(np.eye(3),(22,1,1));b=-20*D;C[0]=rz(3*D*math.sin(f))@rx(b);C[1]=rx(b*.95);C[2]=rx(b*.85);C[3]=rx(-24*D+1.5*D*math.sin(2*f));C[4]=rx(-14*D);C[5]=ry(5*D*math.sin(f*1.0))@rx(-4*D+1.5*D*math.sin(2*f));C[6]=C[5]@rz(16*D+4*D*math.sin(2*f));C[7]=C[5]@rz(-16*D-4*D*math.sin(2*f))
        for u,l,h,ph in((8,9,10,0),(11,12,13,math.pi)):
            a=f+ph;C[u]=C[2]@rx((-26-34*math.sin(a))*D);C[l]=C[u]@rx((-46-36*math.cos(a))*D);C[h]=C[l]@rx((30+34*math.sin(a-.6))*D)
        for u,l,h,ph in((14,15,16,math.pi*.9),(17,18,19,-.1*math.pi)):
            a=f+ph;C[u]=C[0]@rx((18-28*math.sin(a))*D);C[l]=C[u]@rx((-8+30*math.cos(a))*D);C[h]=C[l]@rx((34+26*math.sin(a))*D)
        C[20]=ry(16*D*math.sin(f*2))@rx(-58*D);C[21]=ry(26*D*math.sin(f*2-.6))@rx(-66*D);Q.append(C);P.append([.006*math.sin(f),.010*math.sin(2*f),0])
    return smoothq(quat(np.array(Q))),np.array(P)
def foot_shift(c,q,p): # how far the soles are from the ground
    C=mat(q);o=[]
    for i in range(len(C)):
        P,R=fk(c,C[i],p[i]*c['hip']);m=9
        for s in('L','R'):
            for b in('foot','toe'): m=min(m,P[B[s+b]][1]-c['J'][B[s+b]][1])
        o.append(m)
    return -float(np.mean(o))
