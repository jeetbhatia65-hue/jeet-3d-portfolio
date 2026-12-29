# the coral garden under the glass floor, second version: every surface has its own painted and shaded texture.
# Shapes and pictures come from the same formulas: a texture tile covers the upper part of a unit sphere (or a disc), so the
# small holes, polyps and ridges that are too fine for the mesh are drawn into the picture together with their own shading.
import numpy as np,math,sys
from scipy import ndimage as nd
rng=np.random.default_rng(5);U=lambda a,b,n=None:rng.uniform(a,b,n) if n else float(rng.uniform(a,b))
W,H=2048,1024;ATL=np.zeros((H,W,3));ALP=np.ones((H,W))
s2l=lambda c:np.where(np.asarray(c)/255<=.04045,np.asarray(c)/255/12.92,((np.asarray(c)/255+.055)/1.055)**2.4)
def l2s(x): x=np.clip(x,0,1);return np.where(x<=.0031308,x*12.92,1.055*x**(1/2.4)-.055)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x)-a)/(b-a),0,1))
mix=lambda a,b,k:np.asarray(a)*(1-k)+np.asarray(b)*k
# ---- noise
PR=np.random.default_rng(11);PM=PR.permutation(256).astype(np.int64);PM=np.r_[PM,PM,PM];GR=PR.normal(size=(256,3));GR/=np.linalg.norm(GR,axis=1,keepdims=True);RD=PR.random((256,3))
def hsh(i,j,k): return PM[(PM[(PM[i&255]+j)&255]+k)&255]
def perlin(p):
    p=np.asarray(p,float);i=np.floor(p).astype(np.int64);f=p-i;u=f*f*f*(f*(f*6-15)+10);r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):
                g=GR[hsh(i[...,0]+a,i[...,1]+b,i[...,2]+c)];d=(g*(f-[a,b,c])).sum(-1);r=r+d*(u[...,0] if a else 1-u[...,0])*(u[...,1] if b else 1-u[...,1])*(u[...,2] if c else 1-u[...,2])
    return r*1.55
def fbm(p,o=4,g=.5,l=2.03):
    a=1;r=0;s=0
    for k in range(o): r=r+a*perlin(p+k*17.3);s+=a;p=p*l;a*=g
    return r/s
def worley(p,j=.9): # nearest and second nearest feature point, and a random number per cell
    p=np.asarray(p,float);i=np.floor(p).astype(np.int64);F1=np.full(p.shape[:-1],9.);F2=F1.copy();ID=np.zeros(p.shape[:-1],np.int64)
    for a in(-1,0,1):
        for b in(-1,0,1):
            for c in(-1,0,1):
                q=i+[a,b,c];h=hsh(q[...,0],q[...,1],q[...,2]);o=q+.5+(RD[h]-.5)*j;d=np.sqrt(((p-o)**2).sum(-1));m=d<F1;F2=np.where(m,F1,np.minimum(F2,d));ID=np.where(m,h,ID);F1=np.where(m,d,F1)
    return F1,F2,ID/256.
def worley2(p,j=.9):
    p=np.asarray(p,float);i=np.floor(p).astype(np.int64);F1=np.full(p.shape[:-1],9.);ID=np.zeros(p.shape[:-1],np.int64);DV=np.zeros(p.shape)
    for a in(-1,0,1):
        for b in(-1,0,1):
            q=i+[a,b];h=hsh(q[...,0],q[...,1],q[...,0]*0+7);o=q+.5+(RD[h][...,:2]-.5)*j;v=p-o;d=np.sqrt((v**2).sum(-1));m=d<F1;ID=np.where(m,h,ID);DV=np.where(m[...,None],v,DV);F1=np.where(m,d,F1)
    return F1,ID/256.,DV
# ---- texture tiles
YM=-.38                                     # how far down the sphere the tile reaches
def tile_dirs(n): # sphere directions for each dot of a square tile (equal-area map, top in the middle); edges are padded
    g=(np.arange(n)+.5)/n*2-1;x,y=np.meshgrid(g,g);r=np.hypot(x,y)/.965;q=np.minimum(r,1.);py=1-q*q*(1-YM);k=np.sqrt(np.maximum(1-py*py,0));a=np.arctan2(y,x);return np.stack([k*np.cos(a),py,k*np.sin(a)],-1),r
def dir_uv(p): # the same map for mesh points
    r=np.sqrt(np.clip((1-p[:,1])/(1-YM),0,1.04))*.965;a=np.arctan2(p[:,2],p[:,0]);return np.c_[r*np.cos(a),r*np.sin(a)]*.5+.5
def put(x,y,col,a=None):
    h,w=col.shape[:2];ATL[y:y+h,x:x+w]=col
    if a is not None: ALP[y:y+h,x:x+w]=a
LT=np.array([.20,1.,.42]);LT/=np.linalg.norm(LT)
def normals(P):
    du=np.gradient(P,axis=1);dv=np.gradient(P,axis=0);n=np.cross(dv,du);return n/np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-12)
def detail(P,P0,d,px,k=1.): # light on the small shapes, compared with the light on the smooth mesh, and dirt in the hollows. d = height of the small shapes, metres
    a=normals(P);b=normals(P0);a=np.where((a*b).sum(-1,keepdims=True)<0,-a,a);f=lambda n:.34+.66*np.maximum((n*LT).sum(-1),0);r=np.clip(f(a)/f(b),.35,1.75);ao=1
    for s,g in((2,2.2),(6,1.5),(16,.9)): ao=ao*np.clip(1-g*(nd.gaussian_filter(d,s)-d)/(s*px),.42,1.12)
    return np.clip(r**k*ao,.16,1.9)
# ---------------------------------------------------------------- rock with crusts of algae and flat corals
C_=lambda *c:s2l(c)
def rockpos(p,k):
    r,h,asp,sd=k;o=np.array([sd*3.7,sd*1.3,sd*7.1]);s=p*[1.25,1.0,1.25]+o;d=.62*fbm(s,2)+.20*(1-np.abs(perlin(p*2.7+o*2)))**2-.10+.13*perlin(p*4.6+o);q=p*[r,h,r*asp]*(1+d)[...,None]
    q[...,1]=np.where(q[...,1]>h*.72,h*.72+(q[...,1]-h*.72)*.45,q[...,1]);return q       # flat-topped, as reef blocks are
def rock_tile(n,k,pal):
    p,r=tile_dirs(n);r_,h,asp,sd=k;P0=rockpos(p,k);px=2*r_*1.25/n;N=normals(P0);N=np.where(N[...,1:2]<-.2,-N,N);N=np.where((N*p).sum(-1,keepdims=True)<0,-N,N);q=P0*1.
    F,F2,_=worley(q*30+sd);pits=ss(.42,.12,F);F_,_,_=worley(q*62+sd*3);pits2=ss(.40,.10,F_);n1=fbm(q*26+sd,3);n2=fbm(q*95+sd*2,3);n3=fbm(q*240,2)
    d=.0075*n1-.0100*pits*ss(-.25,.35,fbm(q*7+9,2))-.0042*pits2+.0034*n2+.0016*n3
    turf=ss(-.32,.30,fbm(q*11+sd*2,3));tone=ss(-.5,.5,fbm(q*34+3,3))[...,None];col=mix(C_(82,70,44),C_(134,118,78),tone);col=mix(col,C_(62,60,36),(.75*turf)[...,None]);col=mix(col,C_(176,164,128),(.55*ss(.12,.45,n1)*ss(.3,-.2,n2))[...,None])
    cr=ss(.10,.24,fbm(q*9.5+sd*5+40,3))*ss(.5,-.1,p[...,1]-.65+.5*n1);col=mix(col,mix(C_(120,70,82),C_(176,124,134),ss(-.3,.4,n2)[...,None]),(cr*.85)[...,None])   # pink crusts low down
    for i,(ca,cb,cell,off,lo) in enumerate(pal): # flat corals growing over the rock, with their polyps
        w=q+.012*np.stack([perlin(q*30+5),perlin(q*30+15),perlin(q*30+25)],-1);m=ss(lo,lo+.05,fbm(w*5.2+off+sd*2.3,2));e=ss(lo-.02,lo+.02,fbm(w*5.2+off+sd*2.3,2));fw,_,ci=worley(q/cell+off);dot=ss(.46,.16,fw);und=perlin(q*42+off)
        d=d*(1-m)+m*(.0070+.0040*und+.0022*dot);c=mix(ca,cb,np.clip(.10+.90*dot+.18*und,0,1)[...,None]);c=c*(.80+.40*ci[...,None]*.5+.25*(e-m)[...,None]*2);c=mix(c,(c*[.3,.55,.15]).sum(-1,keepdims=True),.24);col=mix(col,c,(m*.94)[...,None])
    P=P0+N*d[...,None];sh=detail(P,P0,d,px);sp=ss(.55,.72,perlin(q*70+77))[...,None]*.6;col=mix(col,C_(196,186,150),sp*.35);return col*sh[...,None]
# ---------------------------------------------------------------- boulder coral (Porites): soft lumps, tiny polyps, bite marks
def porpos(p,k):
    r,h,sd=k;q=p*[r,h,r]*(1+.10*fbm(p*1.6+sd,2))[...,None];F,F2,_=worley(p*2.6+sd*2,.8);b=1-np.clip(F/.72,0,1)**2;return q+p*(b*r*.17-.05*r)[...,None]
def por_tile(n,k,ca,cb):
    p,r=tile_dirs(n);P0=porpos(p,k);px=2*k[0]*1.25/n;F,F2,_=worley(p*2.6+k[2]*2,.8);q=P0;gr=fbm(q*330,2);f,_,_=worley(q*210);dot=ss(.5,.15,f);n1=fbm(q*16,3);d=.0015*gr+.0016*dot+.0040*n1-.0022*ss(.16,.0,F2-F)
    col=mix(ca,cb,np.clip(.45+.5*n1+.35*dot-.2+.35*ss(.7,.1,F),0,1)[...,None]);bt,_,bi=worley(q*17+4);bite=ss(.17,.13,bt+.04*gr)*(bi>.72);col=mix(col,C_(214,206,176),(bite*.85)[...,None]);d=d-.0025*bite;col=mix(col,ca*.6,(.28*ss(.14,.0,F2-F))[...,None]);return col*detail(P0+p*d[...,None],P0,d,px)[...,None]
# ---------------------------------------------------------------- brain coral: the maze comes from a reaction-diffusion simulation
def maze(n,it=5200):
    m=n;u=np.ones((m,m));v=np.zeros((m,m));g=np.random.default_rng(3);s=g.random((m,m))>.985;s=nd.binary_dilation(s,iterations=3);u[s]=.5;v[s]=.25;v+=.02*g.random((m,m));f,k=.0545,.0620
    lap=lambda a:.2*(np.roll(a,1,0)+np.roll(a,-1,0)+np.roll(a,1,1)+np.roll(a,-1,1))+.05*(np.roll(np.roll(a,1,0),1,1)+np.roll(np.roll(a,1,0),-1,1)+np.roll(np.roll(a,-1,0),1,1)+np.roll(np.roll(a,-1,0),-1,1))-a
    u=u.astype(np.float32);v=v.astype(np.float32)
    for i in range(it): r=u*v*v;u+=.21*lap(u)*4*.95-r+f*(1-u);v+=.105*lap(v)*4*.95+r-(f+k)*v
    return (v-v.min())/(v.max()-v.min())
def brapos(p,k): r,h,sd=k;return p*[r,h,r]*(1+.13*fbm(p*1.5+sd,2)+.03*perlin(p*4+sd))[...,None]
def bra_tile(n,k,ridge,valley):
    p,r=tile_dirs(n);P0=brapos(p,k);px=2*k[0]*1.25/n;v=np.load('/tmp/maze.npy');v=nd.zoom(v,n/v.shape[0],order=1);v=ss(.10,.85,v);q=P0;g=fbm(q*260,2);d=.0040*v+.0009*g
    sept=.5+.5*np.sin(np.arctan2(*np.gradient(nd.gaussian_filter(v,1.5)))*0+fbm(q*420,1)*6);col=mix(valley,ridge,ss(.25,.75,v)[...,None]);col=col*(.86+.22*sept*ss(.1,.6,v)+.10*g)[...,None];return col*detail(P0+p*d[...,None],P0,d,px)[...,None]
# ---------------------------------------------------------------- table coral, seen from above: thousands of small upright twigs on spreading branches
def tab_tile(n,ca,cb,tip,sd,R):
    g=(np.arange(n)+.5)/n*2-1;x,y=np.meshgrid(g,g);r=np.hypot(x,y)/.965;a=np.arctan2(y,x);e=1-.085*np.abs(fbm(np.stack([np.cos(a)*2.2+sd,np.sin(a)*2.2,a*0],-1),3))*1.6-.05*(.5+.5*np.sin(a*9+sd+3*perlin(np.stack([np.cos(a),np.sin(a),a*0+sd],-1))));rr=r/e
    cell=.0088/R;w=np.stack([x,y],-1);w=w+.35*cell*np.stack([perlin(np.stack([x*9,y*9,x*0+sd],-1)),perlin(np.stack([x*9,y*9,x*0+sd+9],-1))],-1);lean=.55*ss(.35,1.,rr)[...,None]*cell*np.stack([np.cos(a),np.sin(a)],-1)
    f1,i1,v1=worley2((w-lean)/cell+sd*7);f2,i2,v2=worley2(w/cell+sd*7);tw=ss(.50,.10,f1)*(.65+.35*i1);tw2=ss(.56,.2,f2);rib=ss(.35,.0,np.abs(np.sin(a*23+2.5*perlin(np.stack([x*5,y*5,x*0+3],-1))))-.1)*.5+.5
    hgt=.0105*tw+.0045*tw2+.0030*rib*ss(.2,.8,rr)+.006*fbm(np.stack([x*4+sd,y*4,x*0],-1),2)
    lay=ss(.10,.62,tw);col=mix(ca,cb,np.clip(.42+.58*tw2,0,1)[...,None]);col=mix(col,tip,(lay*ss(.25,.9,.45+.55*i1)*mix(.55,1.,ss(.6,1.,rr)))[...,None]);col=mix(col,tip,(.45*ss(.90,.985,rr))[...,None]);col=col*(.82+.36*ss(-.4,.4,perlin(np.stack([x*3+sd,y*3,x*0+5],-1))))[...,None]
    P0=np.stack([x*R,x*0,y*R],-1);P=P0+np.stack([x*0,hgt,x*0],-1);sh=np.clip(detail(P,P0,hgt,2*R/n,.85),.34,1.9)
    # frayed edge: twigs stand out over the rim
    al=np.clip((1.0+.030*(tw*1.6-.75)-rr)/.012+.5,0,1);return col*sh[...,None],al
# ---------------------------------------------------------------- strips for branches: along = height, across = round
def strip(w,h,ca,cb,tip,sd,polyp=1.,t0=.86,rows=30,cols=5):
    v,u=np.meshgrid((np.arange(h)+.5)/h,(np.arange(w)+.5)/w,indexing='ij');a=u*6.2832;q=np.stack([np.cos(a)*.6+sd,v*7,np.sin(a)*.6],-1);n1=fbm(q*2.2,3);f,i,dv=worley2(np.stack([u*cols,v*rows],-1)+[0,sd],.55)
    # keep the pattern closed round the branch
    f_,i_,dv_=worley2(np.stack([(u-1)*cols+cols*0,v*rows],-1)+[0,sd],.55);cup=ss(.44,.24,f)*polyp;hole=ss(.17,.08,f)*polyp;hg=.0016*cup-.0012*hole+.0008*n1;col=mix(ca,cb,ss(.0,.62,v+.18*n1)[...,None]);col=mix(col,tip,(ss(t0-.16,t0+.08,v)*.95)[...,None]);col=mix(col,mix(col,tip,.45),(cup*(1-hole)*.6)[...,None]);col=col*(1-.55*hole)[...,None]*(.86+.34*ss(-.4,.4,n1))[...,None]*(.80+.20*np.clip(.5-dv[...,1]*1.4,0,1)+.12)[...,None]
    return col*(.45+.55*ss(0,.30,v))[...,None]
if __name__=='__main__':
    import os
    if not os.path.exists('/tmp/maze.npy'): np.save('/tmp/maze.npy',maze(420));print('maze done')
    MONT=(C_(96,72,92),C_(160,132,160));MUST=(C_(120,92,36),C_(196,164,84));GREE=(C_(52,82,54),C_(132,168,100));BROW=(C_(88,62,40),C_(164,130,92));TEAL=(C_(44,84,84),C_(118,170,156))
    ROCK=dict(R0=(.36,.24,.95,1.),R1=(.37,.27,1.05,2.),R2=(.42,.23,.90,3.),R3=(.30,.17,1.05,4.))
    pal=dict(R0=[(*MONT,.0105,3.,.16),(*MUST,.0125,9.,.22)],R1=[(*GREE,.0125,5.,.20),(*BROW,.0100,1.,.18)],R2=[(*MUST,.0120,2.,.20),(*MONT,.0100,7.,.20),(*TEAL,.0120,12.,.26)],R3=[(*BROW,.0100,4.,.18),(*GREE,.0120,8.,.24)])
    for i,k in enumerate(ROCK): put(512*i,0,rock_tile(512,ROCK[k],pal[k]));print(k,flush=True)
    put(0,512,por_tile(384,(.175,.140,1.),C_(112,98,62),C_(172,154,108)));put(384,512,bra_tile(384,(.165,.125,2.),C_(168,136,84),C_(98,150,98)));print('boulders',flush=True)
    c,a=tab_tile(512,C_(58,44,32),C_(132,106,70),C_(206,190,148),1.,.34);put(768,512,c,a);c,a=tab_tile(320,C_(48,46,52),C_(104,104,116),C_(176,190,214),4.,.20);put(1280,512,c,a);print('tables',flush=True)
    y=512
    put(1600,y,strip(96,384,C_(84,62,42),C_(136,104,66),C_(226,214,176),1.));put(1696,y,strip(96,384,C_(70,58,62),C_(112,96,120),C_(158,156,226),2.));put(1792,y,strip(96,384,C_(82,76,38),C_(134,126,64),C_(222,220,150),3.))
    put(1888,y,strip(96,384,C_(112,92,78),C_(178,156,128),C_(186,116,170),4.,.25,.90,10,3))        # sea anemone
    # giant clam (Tridacna), from above
    h,w=176,288;yy,xx=np.meshgrid((np.arange(h)+.5)/h*2-1,(np.arange(w)+.5)/w*2-1,indexing='ij');sl=.16*np.sin(xx*9.5)*ss(1.,.7,np.abs(xx));t=yy-sl;e=np.sqrt(xx**2/.90+(yy/.92)**2);wv=.055*np.sin(np.arctan2(yy*.6,xx)*11);inn=ss(.86+wv,.78+wv,e);q=np.stack([xx*4,yy*2.5,xx*0],-1)
    mant=mix(C_(18,52,120),C_(28,128,168),ss(-.3,.5,fbm(q*2,3))[...,None]);f,i,_=worley2(np.stack([xx*13,yy*8],-1));mant=mix(mant,C_(120,226,226),(ss(.34,.16,f)*(i>.35)*.8)[...,None]);mant=mix(mant,C_(150,190,96),(.8*ss(.13,.03,np.abs(e-.80-wv)))[...,None]);mant=mix(mant,C_(10,16,30),ss(.10,.045,np.abs(t))[...,None]);mant=mix(mant,C_(196,220,190),(ss(.17,.12,np.abs(t))*ss(.09,.12,np.abs(t))*.8)[...,None])
    shl=mix(C_(120,104,84),C_(196,184,158),(.5+.5*np.sin(e*34+wv*20))[...,None])*(.7+.5*ss(-.4,.4,fbm(q*5,3)))[...,None];d=.012*inn*(1-(e*.9)**2)-.012*ss(.14,.0,np.abs(t));P0=np.stack([xx*.13,xx*0,yy*.08],-1);put(1280,832,mix(shl,mant,inn[...,None])*detail(P0+np.stack([xx*0,d,xx*0],-1),P0,d,.26/w)[...,None],(e+.35*wv<.985)*1.)
    # pale broken coral
    g=np.stack([*np.meshgrid(np.arange(128)/16.,np.arange(128)/16.,indexing='ij'),np.zeros((128,128))],-1);n1=fbm(g,4);f,_,_=worley(g*2.2);lime=mix(C_(150,138,112),C_(214,206,184),ss(-.35,.4,n1)[...,None]);lime=mix(lime,C_(150,112,112),(.5*ss(.1,.4,fbm(g*.8+30,2)))[...,None])*(1-.45*ss(.34,.12,f))[...,None];put(1568,896,lime)
    np.savez_compressed('/home/claude/life/reef2_tex.npz',rgb=(l2s(ATL)*65535).astype(np.uint16),a=(ALP*255).astype(np.uint8))
    from PIL import Image;Image.fromarray((l2s(ATL)*255).astype(np.uint8)).save('/home/claude/work/reef2_tex.jpg',quality=90);print('ok')
