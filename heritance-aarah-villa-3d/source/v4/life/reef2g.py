# meshes of the coral garden (see reef2.py for the pictures): places every coral on its rock, soft shade from traced rays, dark halo on the sand
import numpy as np,math,bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from reef2 import *
rng=np.random.default_rng(21);PV=[];PN=[];PU=[];PT=[];PS=[];PX=[];n0=0
U=lambda a,b:float(rng.uniform(a,b));nz=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
def vn(p,t):
    n=np.zeros_like(p);f=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);[np.add.at(n,t[:,k],f) for k in range(3)];return nz(n)
def add(p,t,uv,sw=0.,n=None,tint=1.,out=True):
    global n0;p=np.asarray(p,float);t=np.asarray(t,int)
    if n is None: n=vn(p,t)
    PV.append(p);PN.append(n);PU.append(np.asarray(uv,float)/[W,H]);PT.append(t+n0);PS.append(np.broadcast_to(np.asarray(sw,float),(len(p),)).copy());PX.append(np.broadcast_to(np.asarray(tint,float),(len(p),3)).copy());n0+=len(p)
def ico(l):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=l,radius=1);o=bpy.context.object;m=o.data;p=nz(np.array([v.co for v in m.vertices]))[:,[0,2,1]];t=np.array([list(f.vertices) for f in m.polygons]);bpy.data.objects.remove(o);c=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);f=(c*p[t].mean(1)).sum(1)<0;t[f]=t[f][:,::-1];return p,t
IC={l:ico(l) for l in(3,4,5)}
def cap(l,f,k,tile,at,rot=0,s=1.,sy=None,ymin=-.05):
    p,t=IC[l];q=f(p,k);uv=dir_uv(p)*tile[2]+tile[:2];c,d=math.cos(rot),math.sin(rot);q=q*[s,sy or s,s];q=np.c_[q[:,0]*c-q[:,2]*d,q[:,1],q[:,0]*d+q[:,2]*c]+at;ok=(p[:,1]>YM+.01);keep=ok[t].all(1)&(q[t][:,:,1].max(1)>ymin);t=t[keep];ix=np.unique(t);m=np.zeros(len(p),int);m[ix]=np.arange(len(ix));q_,t_=q[ix],m[t];n_=vn(q,t)[ix];uv_=uv[ix];E={}
    for f in t_:
        for i in range(3): e=(int(f[i]),int(f[(i+1)%3]));E[e]=1
    B=[e for e in E if (e[1],e[0]) not in E];vs=sorted({v for e in B for v in e});lo={v:len(q_)+i for i,v in enumerate(vs)}
    if ymin>-.5: q2=q_[vs]-[0,.20,0];q2[:,[0,2]]+=(q_[vs]-at)[:,[0,2]]*.06;q_=np.vstack([q_,q2]);n_=np.vstack([n_,n_[vs]]);uv_=np.vstack([uv_,uv_[vs]+(uv_[vs]-np.array(tile[:2])-tile[2]/2)*(-.10)]);t_=np.vstack([t_]+[[(a,lo[a],b),(b,lo[a],lo[b])] for a,b in B])
    add(q_,t_,uv_,n=n_);return q_,t_
SOL=[]
ROCK=dict(R0=(.36,.24,.95,1.),R1=(.37,.27,1.05,2.),R2=(.42,.23,.90,3.),R3=(.30,.17,1.05,4.));T=dict(R0=(0,0,512),R1=(512,0,512),R2=(1024,0,512),R3=(1536,0,512),POR=(0,512,384),BRA=(384,512,384),TA=(768,512,512),TB=(1280,512,320),SB=(1600,512,96,384),SP=(1696,512,96,384),SG=(1792,512,96,384),AN=(1888,512,96,384),CL=(1280,832,288,176),LI=(1568,896,128))
def rock(n,x,z,rot=0,s=1.,l=5,sy=None,y=0.): SOL.append(cap(l,rockpos,ROCK[n],T[n],[x,y-ROCK[n][1]*.12*s,z],rot,s,sy))
rock('R0',-.62,.10);rock('R1',.74,-.18,.4);rock('R2',.12,.66,2.2);rock('R3',-.20,-.64,1.,1.,5);rock('R3',.03,-.36,2.6,.60,4,.62)
rock('R0',1.36,.60,2.3,1.15,4);rock('R1',-1.44,-.46,3.6,1.2,4);rock('R3',-1.24,.84,1.2,1.1,4);rock('R2',1.58,-.70,1.7,.85,4);rock('R1',-.72,-1.12,5.0,.8,4)
def tree(): 
    P=[];F=[];k=0
    for p,t in SOL: P+=[Vector(v) for v in p];F+=[tuple(int(i)+k for i in f) for f in t];k+=len(p)
    return BVHTree.FromPolygons(P,F)
BV=tree()
def top(x,z,B=None):
    h=(B or BV).ray_cast(Vector((x,2,z)),Vector((0,-1,0)));return (h[0].y,np.array(h[1])) if h[0] is not None else (0.,np.array([0,1.,0]))
def seat(x,z,r): return float(np.mean([top(x+r*math.cos(a),z+r*math.sin(a))[0] for a in np.arange(0,6.2,.8)]+[top(x,z)[0]]))
# ---- boulders
def boulder(f,k,tile,x,z,rot,s,l=4): y=seat(x,z,k[0]*s*.45);SOL.append(cap(l,f,k,tile,[x,y+k[1]*s*.22,z],rot,s,ymin=-1))
boulder(brapos,(.165,.125,2.),T['BRA'],-.64,.06,.6,1.02);boulder(porpos,(.175,.140,1.),T['POR'],1.24,.50,0,1.15);boulder(porpos,(.175,.140,1.),T['POR'],-1.52,-.56,2.1,1.05);boulder(brapos,(.165,.125,2.),T['BRA'],1.02,-.42,2.4,.66);boulder(porpos,(.175,.140,1.),T['POR'],-.34,.86,1.3,.60)
BV=tree()
# ---- tables
def table(x,z,R,tile,y,rot=0,tilt=(0,0),nr=5,ns=44):
    p=[];uv=[];t=[];nn=[]
    for i in range(nr+1):
        for j in range(ns if i else 1):
            a=j/ns*6.2832+.07*i;q=i/nr;ry=R*(.055*q*q+.035*math.sin(a*5+i*1.1+rot)*q+.022*math.sin(a*11+i*2)*q*q);X=R*q*1.036*math.cos(a);Z=R*q*1.036*math.sin(a);p.append((X,ry+X*tilt[0]+Z*tilt[1],Z));uv.append((tile[0]+tile[2]*(.5+.5*q*math.cos(a)),tile[1]+tile[2]*(.5+.5*q*math.sin(a))))
    t=[(0,1+(j+1)%ns,1+j) for j in range(ns)]
    for i in range(nr-1):
        for j in range(ns): a,b=1+i*ns+j,1+i*ns+(j+1)%ns;t+=[(a,b,a+ns),(b,b+ns,a+ns)]
    p=np.array(p);t=np.array(t);c,s=math.cos(rot),math.sin(rot);p=np.c_[p[:,0]*c-p[:,2]*s,p[:,1],p[:,0]*s+p[:,2]*c]+[x,y,z];f=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);t[f[:,1]<0]=t[f[:,1]<0][:,::-1];add(p,t,uv);SOL.append((p,t))
    q=p.copy();q[:,1]-=.020*R/.3*(1.15-np.hypot(p[:,0]-x,p[:,2]-z)/R);add(q,t[:,::-1],uv,tint=.30);g=seat(x,z,.05);tube([(x,g-.04,z),(x,(g+y)*.5,z),(x,y-.004,z)],[.30*R,.17*R,.30*R],T['SB'],8,v=(.02,.35),tint=.6,cap_=False)
def tube(P,R,tile,n=5,sw=None,v=(0,1),tint=1.,cap_=True):
    P=np.asarray(P,float);k=len(P);V=[];N=[];UVs=[];S_=[];Tt=[];up=np.array([.31,.2,.93])
    for i in range(k):
        d=nz(P[min(i+1,k-1)]-P[max(i-1,0)]);a=nz(np.cross(d,up));b=np.cross(d,a);w0=i/(k-1)
        for j in range(n+1): w=j/n*6.2832;q=a*math.cos(w)+b*math.sin(w);V.append(P[i]+q*R[i]);N.append(nz(q+d*(.45 if i==k-1 else .1)));UVs.append((tile[0]+tile[2]*(.03+.94*j/n),tile[1]+tile[3]*(v[0]+(v[1]-v[0])*w0*.985)));S_.append(0 if sw is None else sw[i])
    for i in range(k-1):
        for j in range(n): a,b=i*(n+1)+j,i*(n+1)+j+1;Tt+=[(a,b,a+n+1),(b,b+n+1,a+n+1)]
    if cap_: d=nz(P[-1]-P[-2]);V.append(P[-1]+d*R[-1]*.9);N.append(d);UVs.append((tile[0]+tile[2]*.5,tile[1]+tile[3]*(v[1]*.985)));S_.append(0 if sw is None else sw[-1]);Tt+=[((k-1)*(n+1)+j,(k-1)*(n+1)+j+1,len(V)-1) for j in range(n)]
    V=np.array(V);Tt=np.array(Tt);N=np.array(N);f=np.cross(V[Tt[:,1]]-V[Tt[:,0]],V[Tt[:,2]]-V[Tt[:,0]]);bad=(f*N[Tt].sum(1)).sum(1)<0;Tt[bad]=Tt[bad][:,::-1];add(V,Tt,UVs,0. if sw is None else S_,N,tint);SOL.append((V,Tt))
table(.24,.78,.35,T['TA'],.375,.3,(.05,-.03));table(-.20,.58,.205,T['TB'],.255,1.,(-.06,.04),4,34);table(1.60,-.66,.27,T['TA'],.30,2.,(-.08,.05),4,38);table(-1.50,.02,.24,T['TB'],.24,.4,(.06,.02),4,34)
# ---- branching corals
def staghorn(x,z,s,tile,nb=15,rad=.031): # open thicket: round, blunt branches that fork again and again
    for i in range(nb):
        a=i*2.4+U(-.5,.5);q0=.30*s*math.sqrt((i+.5)/nb);bx,bz=x+q0*math.cos(a),z+q0*math.sin(a);y=min(top(bx,bz)[0],top(x,z)[0]+.02)-.03;el=(.15+.95*math.sqrt((i+.5)/nb))*U(.75,1.15);v=np.array([math.cos(a)*math.sin(el),math.cos(el),math.sin(a)*math.sin(el)]);L=s*U(.62,.98);P=[np.array([bx,y,bz])]
        for k in range(5): v=nz(v+np.array([U(-.34,.34),U(-.02,.34),U(-.34,.34)]));P.append(P[-1]+v*L/5)
        R=[s*rad*(1-.30*k/5) for k in range(6)];tube(P,R,tile,6)
        for q in(1,2,3,4):
            if U(0,1)<.86:
                d=nz(np.array(P[q+1])-P[q]);a2=U(0,6.28);w=nz(np.cross(d,[math.cos(a2),.2,math.sin(a2)]));w=nz(d*.62+w*.85+[0,.12,0]);l=L*U(.22,.44)*(1.1-.12*q);r0=R[q]*.92;m=P[q]+w*l*.5;e=nz(w+np.array([U(-.2,.2),.45,U(-.2,.2)]));t2=m+e*l*.5;tube([P[q],m,t2],[r0,r0*.90,r0*.72],tile,5,v=(.40,1.))
                if U(0,1)<.5: w2=nz(np.cross(e,[math.cos(a2+1),.3,math.sin(a2+1)]));w2=nz(e*.6+w2*.8+[0,.2,0]);tube([m,m+w2*l*.38],[r0*.8,r0*.6],tile,5,v=(.66,1.))
def bush(x,z,s,tile,nb=44): # short, dense twigs
    y,_=top(x,z);y-=.03
    for i in range(nb):
        a=i*2.39996;q=math.sqrt((i+.5)/nb);el=q*1.15;d=np.array([math.cos(a)*math.sin(el),math.cos(el),math.sin(a)*math.sin(el)]);o=np.array([x,y,z])+np.array([math.cos(a),0,math.sin(a)])*q*s*.42;L=s*U(.55,.78)*(1-.18*q);m=o+d*L*.55+[U(-.006,.006),0,U(-.006,.006)];tube([o,m,o+d*L+[0,L*.10*q,0]],[s*.052,s*.050,s*.036],tile,5,v=(.12,1.))
staghorn(.68,-.20,.36,T['SP'],15);staghorn(-1.26,-.34,.34,T['SB'],13);staghorn(-.72,-1.06,.30,T['SG'],10);staghorn(1.50,.74,.30,T['SB'],10)
bush(-.30,-.66,.17,T['SP'],40);bush(.98,.06,.15,T['SG'],36);bush(-.05,-.78,.13,T['SB'],30);bush(-1.16,.80,.18,T['SG'],40);bush(-.44,.30,.11,T['SB'],26)
# ---- sea anemone
def anemone(x,z,r):
    y=seat(x,z,r*.4)+.012;tube([(x,y-.06,z),(x,y+.004,z)],[r*.46,r*.62],T['AN'],14,v=(0,.12),cap_=False,tint=.7);n=104
    for i in range(n):
        a=i*2.39996;q=r*.62*math.sqrt((i+.5)/n);o=np.array([x+q*math.cos(a),y+.004,z+q*math.sin(a)]);d=nz(np.array([math.cos(a)*q/r*1.25+U(-.18,.18),1,math.sin(a)*q/r*1.25+U(-.18,.18)]));L=r*U(.58,.86);tube([o,o+d*L*.45,o+d*L*.8+[math.cos(a)*L*.06,-L*.02,math.sin(a)*L*.06],o+d*L+[math.cos(a)*L*.14,-L*.06,math.sin(a)*L*.14]],[.0062,.0055,.0050,.0062],T['AN'],4,[0,.35,.75,1])
anemone(.02,-.36,.165)
# ---- giant clams
def clam(x,z,s,rot,y=None,tilt=.12):
    nx,nz_=22,14;tl=T['CL'];p=[];uv=[];y=top(x,z)[0] if y is None else y
    for j in range(nz_+1):
        for i in range(nx+1):
            X=i/nx*2-1;Z=j/nz_*2-1;sl=.16*math.sin(X*9.5)*(1 if abs(X)<.7 else max(0,(1-abs(X))/.3));e=min(1.,math.sqrt(X*X/.90+(Z/.92)**2));h=(1-e**2.4)*.50-.16*math.exp(-((Z-sl)/.13)**2)*(1-e)+.045*math.sin(math.atan2(Z*.6,X)*11)*e*e*(1-e)*4;p.append((X*.95,h-.12,Z*.60+X*tilt*0));uv.append((tl[0]+tl[2]*(X*.5+.5),tl[1]+tl[3]*(Z*.5+.5)))
    t=[]
    for j in range(nz_):
        for i in range(nx): a=j*(nx+1)+i;t+=[(a,a+1,a+nx+1),(a+1,a+nx+2,a+nx+1)]
    p=np.array(p)*s;t=np.array(t);c,d=math.cos(rot),math.sin(rot);p=np.c_[p[:,0]*c-p[:,2]*d,p[:,1]+y,p[:,0]*d+p[:,2]*c]+[x,0,z];f=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);t[f[:,1]<0]=t[f[:,1]<0][:,::-1];add(p,t,uv);SOL.append((p,t))
clam(.30,.02,.125,.5,.030);clam(.44,-.02+.30,.075,-.7,.018);clam(-1.02,.30,.10,1.2,.026)
# ---- broken coral on the sand
BV=tree()
for i in range(120):
    a=U(0,6.28);k=int(rng.integers(0,10));cx,cz,r=[(-.62,.10,.44),(.74,-.18,.46),(.12,.66,.50),(-.20,-.64,.38),(.30,.02,.16),(1.36,.60,.5),(-1.44,-.46,.55),(-1.24,.84,.42),(1.58,-.70,.44),(0,0,1.2)][k];q=r*(U(.92,1.35) if k<9 else math.sqrt(U(0,1)));x,z=cx+q*math.cos(a),cz+q*math.sin(a)
    if top(x,z)[0]>.012: continue
    tl=T['LI'];g=U(.75,1.05)
    if U(0,1)<.6: # a twig
        L=U(.018,.050);b=U(0,6.28);d=np.array([math.cos(b),U(-.05,.25),math.sin(b)])*L;r0=U(.0028,.0058);o=np.array([x,r0*.7,z]);tube([o,o+d*.55+[U(-.004,.004),0,U(-.004,.004)],o+d],[r0,r0*.9,r0*.6],(*tl[:2],128,128),5,v=(.1,.7),tint=g)
    else:
        p,t=IC[3] if False else (np.array([(1,0,0),(-1,0,0),(0,1,0),(0,0,1),(0,0,-1),(.6,.55,.6),(-.6,.55,.6),(.6,.55,-.6),(-.6,.55,-.6)],float),np.array([(2,6,5),(2,5,7),(2,7,8),(2,8,6),(5,6,3),(0,7,5),(0,5,3),(7,4,8),(0,4,7),(1,6,8),(1,3,6),(1,8,4)]));r0=U(.006,.017);p=p*[U(.8,1.3),U(.45,.8),U(.8,1.2)]*(1+.18*rng.normal(size=(len(p),1)))*r0;b=U(0,6.28);p=np.c_[p[:,0]*math.cos(b)-p[:,2]*math.sin(b),p[:,1],p[:,0]*math.sin(b)+p[:,2]*math.cos(b)]+[x,0,z];f=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);c=p[t].mean(1)-[x,0,z];t=t.copy();bad=(f*c).sum(1)<0;t[bad]=t[bad][:,::-1];add(p,t,np.c_[tl[0]+8+rng.random(len(p))*112,tl[1]+8+rng.random(len(p))*112],tint=g)
# ---- soft shade from traced rays
V=np.vstack(PV);N=np.vstack(PN);UV=np.vstack(PU);TT=np.vstack(PT);SW=np.concatenate(PS);TI=np.vstack(PX);print('mesh',len(V),'points',len(TT),'triangles',flush=True)
ALLB=BVHTree.FromPolygons([Vector(v) for v in V],[tuple(int(i) for i in f) for f in TT])
def rays(n,g): # cosine-weighted directions round +y
    i=np.arange(n)+.5;r=np.sqrt(i/n);a=i*2.39996+g;return np.c_[r*np.cos(a),np.sqrt(1-r*r),r*np.sin(a)]
def occ(P,N,n,far,sand=True):
    o=np.zeros(len(P))
    for k,(p,m) in enumerate(zip(P,N)):
        up=np.array([1.,0,0]) if abs(m[1])>.9 else np.array([0,1.,0]);a=nz(np.cross(up,m));b=np.cross(m,a);d=rays(n,k*.7);D=d[:,:1]*a+d[:,1:2]*m+d[:,2:]*b;q=Vector(p+m*.004);s=0.;w=0.
        for e in D:
            g=.35+.65*max(e[1],0.);w+=g                       # most light comes from above
            if sand and e[1]<0 and -p[1]/min(e[1],-1e-6)<far: s+=g*.45;continue      # bright sand sends some light back
            h=ALLB.ray_cast(q,Vector(e),far)
            if h[0] is None: s+=g
            else: s+=g*.10
        o[k]=s/w
    return o
AO=occ(V,N,40,.6);print('shade',AO.min().round(2),AO.mean().round(2),flush=True);C=TI*np.clip(AO,.05,1)[:,None]**1.15*1.12
# ---- dark halo on the sand : a flat sheet whose picture is only transparency
gw,gh=256,176;X0,X1,Z0,Z1=-2.3,2.3,-1.65,1.55;xs=X0+(np.arange(gw)+.5)/gw*(X1-X0);zs=Z0+(np.arange(gh)+.5)/gh*(Z1-Z0);gx,gz=np.meshgrid(xs,zs);Q=np.c_[gx.ravel(),np.full(gx.size,.001),gz.ravel()];up=np.tile([0,1.,0],(len(Q),1));a=occ(Q,up,28,.6,False).reshape(gh,gw);b=occ(Q,up,28,.13,False).reshape(gh,gw);a=nd.gaussian_filter(a,.7)*nd.gaussian_filter(b,.6)**.9;al=np.clip((1-a)*1.10,0,.86);e=np.minimum.reduce([np.arange(gw)[None,:].repeat(gh,0),np.arange(gw)[::-1][None,:].repeat(gh,0),np.arange(gh)[:,None].repeat(gw,1),np.arange(gh)[::-1][:,None].repeat(gw,1)]);al*=np.clip(e/14,0,1);print('halo',al.max().round(2),al.mean().round(3),flush=True)
m=12;hx,hy=1696,896+0;hx,hy=1280-0,0  # place in the picture, set below
np.save('/tmp/halo.npy',al)
np.savez_compressed('/home/claude/life/reef2_mesh.npz',v=V.astype(np.float32),n=N.astype(np.float32),uv=UV.astype(np.float32),t=TT.astype(np.int32),c=np.clip(C,0,1.2).astype(np.float32),sw=SW.astype(np.float32),halo=al.astype(np.float32),hb=np.array([X0,X1,Z0,Z1]))
# heights under the starfish and sea horses (viewer scale 1.12)
for n_,x,z in [('horse',-.36,-.10),('horse',-.16,-.17),('horse',.40,.20),('horse',.05,.33),('star',.36,-.52),('star',-.62,.52),('star',.62,.55),('star',-.05,.18)]:
    h=ALLB.ray_cast(Vector((x/1.12,2,z/1.12)),Vector((0,-1,0)));print(n_,x,z,'height',round(h[0].y*1.12,3) if h[0] is not None else 0,'normal',[round(float(q),2) for q in h[1]] if h[1] is not None else '')
