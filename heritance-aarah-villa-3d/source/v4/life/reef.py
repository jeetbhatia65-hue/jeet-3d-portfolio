# a small coral garden for the place under the glass floor, with sand-coloured rock, corals, an anemone and sea grass. Vertex colour, sway weight in alpha
import numpy as np,math
rng=np.random.default_rng(21);PV=[];PC=[];PT=[];b0=0
U=lambda a,b:float(rng.uniform(a,b))
def add(p,t,c,sw=None):
    global b0;p=np.asarray(p,float);PV.append(p);c=np.broadcast_to(np.asarray(c,float),(len(p),3)).copy();PC.append(np.c_[c,np.zeros(len(p)) if sw is None else sw]);PT.append(np.asarray(t)+b0);b0+=len(p)
G=rng.normal(0,1,(24,24,24))
def noise(p,f): # smooth 3D value noise
    q=np.asarray(p)*f+50;i=np.floor(q).astype(int);u=q-i;u=u*u*(3-2*u);r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): r=r+G[(i[:,0]+a)%24,(i[:,1]+b)%24,(i[:,2]+c)%24]*(u[:,0] if a else 1-u[:,0])*(u[:,1] if b else 1-u[:,1])*(u[:,2] if c else 1-u[:,2])
    return r
def sph(n,m):
    P=[];T=[]
    for i in range(m+1):
        a=i/m*math.pi
        for j in range(n): b=j/n*2*math.pi;P.append((math.sin(a)*math.cos(b),math.cos(a),math.sin(a)*math.sin(b)))
    for i in range(m):
        for j in range(n): a,b=i*n+j,i*n+(j+1)%n;T+=[(a,b,a+n),(b,b+n,a+n)]
    return np.array(P),np.array(T)
def outward(p,t):
    n=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);return t if ((p[t].mean(1)-p.mean(0))*n).sum()>0 else t[:,::-1]
mix=lambda a,b,k:np.asarray(a)*(1-k)+np.asarray(b)*k
def rock(x,z,r,h,c0=(.36,.32,.27),c1=(.60,.55,.46),n=30,m=16,rough=.24,y=0,f=2.2):
    p,t=sph(n,m);d=1+rough*noise(p+[x*3,0,z*3],f)+rough*.45*noise(p+[x,3,z],f*2.4);q=p*d[:,None]*[r,h,r*U(.8,1.1)]+[x,y-h*.18,z];k=np.clip(.5+.35*noise(q,14)+.25*p[:,1],0,1)[:,None];add(q,outward(q,t),mix(c0,c1,k));return q
def brain(x,y,z,r,c0,c1,n=44,m=24):
    p,t=sph(n,m);k=np.sin(noise(p,2.6)*7+noise(p,5)*2.4);q=p*(1+.035*k+.05*noise(p,1.4))[:,None]*[r,r*.78,r]+[x,y,z];add(q,outward(q,t),mix(c0,c1,np.clip(.5+.55*k,0,1)[:,None]))
def tube(P,R,C,n=6,sw=None,cap=True):
    P=np.asarray(P,float);k=len(P);V=[];T=[];co=[];s_=[];up=np.array([.3,1,.2])
    for i in range(k):
        t=P[min(i+1,k-1)]-P[max(i-1,0)];t/=np.linalg.norm(t)+1e-9;a=np.cross(t,up);a/=np.linalg.norm(a)+1e-9;b=np.cross(t,a)
        for j in range(n): w=j/n*2*math.pi;V.append(P[i]+(a*math.cos(w)+b*math.sin(w))*R[i]);co.append(C[i] if np.ndim(C)==2 else C);s_.append(0 if sw is None else sw[i])
    for i in range(k-1):
        for j in range(n): a,b=i*n+j,i*n+(j+1)%n;T+=[(a,b,a+n),(b,b+n,a+n)]
    if cap: V.append(P[-1]+(P[-1]-P[-2])/np.linalg.norm(P[-1]-P[-2])*R[-1]*.8);co.append(C[-1] if np.ndim(C)==2 else C);s_.append(0 if sw is None else sw[-1]);T+=[((k-1)*n+j,(k-1)*n+(j+1)%n,len(V)-1) for j in range(n)]
    V=np.array(V);T=np.array(T);nrm=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);ax=np.array([P[min(int(a[0]//n),k-1)] for a in T]);T=T if ((V[T].mean(1)-ax)*nrm).sum()>0 else T[:,::-1];add(V,T,co,s_)
def staghorn(x,y,z,s,base,tip,nb=16,spread=.9):
    for i in range(nb):
        a=i*2.4+U(-.3,.3);el=U(.35,1.25)*spread;d=np.array([math.cos(a)*math.sin(el),math.cos(el),math.sin(a)*math.sin(el)]);L=s*U(.65,1.05);P=[np.array([x,y,z])+d*0];v=d.copy()
        for k in range(5): v=v+np.array([U(-.16,.16),.13,U(-.16,.16)]);v/=np.linalg.norm(v);P.append(P[-1]+v*L/5)
        C=[mix(base,tip,(k/5)**2.2) for k in range(6)];R=[s*.052*(1-.62*k/5) for k in range(6)];tube(P,R,C,6)
        for q in(2,3,4):
            if U(0,1)<.8: a2=U(0,6.28);w=v*.6+np.array([math.cos(a2)*.7,.35,math.sin(a2)*.7]);w/=np.linalg.norm(w);l=L*U(.18,.30);tube([P[q],P[q]+w*l*.55,P[q]+w*l+[0,l*.15,0]],[R[q]*.82,R[q]*.62,R[q]*.38],[C[q],mix(C[q],tip,.4),tip],5)
def plate(x,y,z,r,c0,c1,n=34):   # table coral
    V=[(x,y,z)];C=[c0];T=[]
    for i in range(1,6):
        for j in range(n): a=j/n*6.2832;q=r*i/5*(1+.10*math.sin(a*5+i)+.05*math.sin(a*11));V.append((x+q*math.cos(a),y+.05*r*(i/5)**2+.018*r*math.sin(a*7+i*2)+.012*U(-1,1)*r,z+q*math.sin(a)));C.append(mix(c0,c1,(i/5)**3+.12*U(-1,1)))
    for j in range(n): T.append((0,1+(j+1)%n,1+j))
    for i in range(4):
        for j in range(n): a,b=1+i*n+j,1+i*n+(j+1)%n;T+=[(a,b,a+n),(b,b+n,a+n)]
    V=np.array(V);T=np.array(T);C=np.clip(np.array(C),0,1);nr=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);T=T if nr[:,1].sum()>0 else T[:,::-1];add(V,T,C);W=V.copy();W[:,1]-=.045*r;add(W,T[:,::-1],C*.55);tube([(x,y-.40*r,z),(x,y-.02*r,z)],[.24*r,.16*r],np.array(c0)*.6,8,cap=False)
def anemone(x,y,z,r):
    tube([(x,y-.05,z),(x,y+.01,z)],[r*.42,r*.62],(.55,.28,.42),14)
    for i in range(110):
        a=i*2.39996;q=r*.60*math.sqrt((i+.5)/110);o=np.array([x+q*math.cos(a),y+.008,z+q*math.sin(a)]);d=np.array([math.cos(a)*q/r*1.25,1,math.sin(a)*q/r*1.25]);d/=np.linalg.norm(d);L=r*U(.62,.85);P=[o,o+d*L*.4,o+d*L*.75+[math.cos(a)*L*.05,-L*.02,math.sin(a)*L*.05],o+d*L+[math.cos(a)*L*.14,-L*.06,math.sin(a)*L*.14]];tube(P,[.0062,.0056,.0052,.0062],np.array([(.52,.42,.34),(.66,.58,.46),(.80,.72,.58),(.86,.62,.78)]),5,[0,.35,.75,1])
def grass(x,y,z,n,h):
    for i in range(n):
        a=U(0,6.28);r=U(0,.10);X,Z=x+r*math.cos(a),z+r*math.sin(a);l=h*U(.6,1.05);w=.0045*U(.8,1.3);t=U(0,3.14);dx,dz=w*math.cos(t),w*math.sin(t);bx,bz=U(-.05,.05),U(-.05,.05);V=[];C=[];S_=[]
        for k in range(5): f=k/4;q=1-.75*f**2;V+=[(X-dx*q+bx*f*f,y+l*f,Z-dz*q+bz*f*f),(X+dx*q+bx*f*f,y+l*f,Z+dz*q+bz*f*f)];c=mix((.10,.24,.10),(.36,.54,.20),f);C+=[c,c];S_+=[f*f]*2
        T=[]
        for k in range(4): a_=k*2;T+=[(a_,a_+1,a_+2),(a_+1,a_+3,a_+2)]
        add(V,T,C,S_);add(V,np.array(T)[:,::-1],C,S_)
# layout, metres, around the middle of the glass (x right, z towards the villa's front), y = height above the sand
rock(-.62,.10,.34,.22);rock(.70,-.18,.36,.26);rock(.10,.62,.42,.20);rock(-.15,-.60,.26,.15);rock(1.25,.55,.40,.30);rock(-1.35,-.45,.44,.30);rock(-1.15,.75,.30,.20)
brain(-.66,.21,.12,.170,(.42,.34,.16),(.80,.70,.40));brain(1.22,.30,.52,.20,(.22,.36,.26),(.56,.70,.50));brain(-1.42,.27,-.50,.18,(.50,.30,.40),(.82,.62,.66),36,20)
staghorn(.66,.17,-.20,.36,(.42,.30,.50),(.86,.78,.96));staghorn(-1.22,.16,-.32,.34,(.50,.40,.22),(.96,.90,.66));staghorn(-.30,.05,-.66,.24,(.18,.36,.52),(.62,.82,.96),12);staghorn(1.02,.14,.24,.26,(.62,.36,.30),(.98,.76,.66),12)
plate(.20,.36,.72,.34,(.44,.38,.22),(.86,.80,.56));plate(-.22,.23,.52,.20,(.36,.42,.36),(.72,.80,.66));anemone(.02,.075,-.36,.17);rock(.02,-.36,.20,.09)
grass(-.36,.0,-.16,46,.30);grass(.42,.0,.22,34,.24);grass(1.02,.0,-.46,30,.26)
V=np.vstack(PV);C=np.vstack(PC);T=np.vstack(PT);n=np.zeros_like(V);f=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]])
for k in range(3): np.add.at(n,T[:,k],f)
n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
# soft contact shade: points low between the rocks get less light
ao=np.clip(.50+.50*np.clip(V[:,1]/.16,0,1)+.12*n[:,1],.35,1);C[:,:3]*=ao[:,None]
np.savez('/home/claude/life/reef.npz',v=V.astype(np.float32),n=n.astype(np.float32),c=np.clip(C,0,1).astype(np.float32),t=T.astype(np.int32));print('reef',len(V),'v',len(T),'t',V.min(0).round(2),V.max(0).round(2))
