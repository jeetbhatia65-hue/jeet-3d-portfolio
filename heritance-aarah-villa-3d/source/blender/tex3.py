# version 3 materials: ambientCG + Poly Haven scans (CC0) composed at the sizes measured in the video, wicker from Material Maker
import numpy as np,cv2,sys
from PIL import Image
src=open('tex2.py').read()
exec(src.split("DW,DWn,DWr=")[0])
rng=np.random.default_rng(23);AC='dl/acg/'
def lin(p,g=0): return cv2.imread(p,1)[...,::-1].astype(np.float32)/255
def jn(name,n,rough,q=90,sz=None):  # normal XY + roughness, full colour resolution: keeps glossy reflections clean
    r=np.broadcast_to(np.asarray(rough,np.float32),n.shape[:2]);p=np.stack([n[...,0]*.5+.5,n[...,1]*.5+.5,np.clip(r,0,1)],-1);a=(np.clip(p,0,1)*255+.5).astype(np.uint8)
    if sz:a=cv2.resize(a,(sz[1],sz[0]),interpolation=cv2.INTER_AREA)
    Image.fromarray(a).save(O+name+'_n.jpg',quality=q,subsampling=0,optimize=True)
def col(name,rgb,q=86): cv2.imwrite(O+name+'_c.webp',(np.clip(rgb,0,1)*255+.5).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,q])
def tile(a,n): return cv2.resize(a,(n,n),interpolation=cv2.INTER_AREA)
class Src:
    def __init__(s,c,n,r,size,rot_=False):
        c,r=tile(c,size),tile(r,size);n=tile(n,size)
        if rot_: c,r,n=rot(c),rot(r),rotn(n)
        L=lum(c);b=cv2.GaussianBlur(np.pad(L,size//2,mode='wrap'),(0,0),size*.12)[size//2:-size//2,size//2:-size//2];s.c=c/b[...,None];s.c/=s.c.reshape(-1,3).mean(0);s.n=n;s.r=r-r.mean();s.s=size
    def cut(s,h,w,flip=True):
        y,x=rng.integers(s.s,size=2);iy=(np.arange(h)+y)%s.s;ix=(np.arange(w)+x)%s.s;I=np.ix_(iy,ix);c,n,r=s.c[I],s.n[I],s.r[I]
        if flip and rng.random()<.5:c,n,r=c[:,::-1],n[:,::-1]*np.array([-1,1],np.float32),r[:,::-1]
        return c,n,r
A=lambda k,m:lin(f'{AC}{k}_2K-JPG_{m}.jpg')
W60=lambda s:Src(A('Wood060','Color'),nxy(A('Wood060','NormalGL')),lum(A('Wood060','Roughness')),s)
W66=lambda s:Src(A('Wood066','Color'),nxy(A('Wood066','NormalGL')),lum(A('Wood066','Roughness')),s)
WAL=lambda s:Src(ld('walnut_veneer__diff.jpg'),nxy(ld('walnut_veneer__nor_gl.jpg')),lum(ld('walnut_veneer__rough.jpg')),s,True)
RSW=lambda s:Src(ld('rosewood_veneer1__diff.jpg'),nxy(ld('rosewood_veneer1__nor_gl.png')),lum(ld('rosewood_veneer1__rough.png')),s,True)
def tint(c,t,con,hue=.35):
    L=lum(c)[...,None];c=np.power(np.clip(L*(1-hue)+c*hue,.05,4),con);return c*np.asarray(t,np.float32)/255
def tg(Y,rg,bg):  # sRGB colour from linear luminance and red/green, blue/green ratios measured in the footage
    g=Y/(.2126*rg+.7152+.0722*bg);return tuple(255*np.where(v<.0031308,12.92*v,1.055*v**(1/2.4)-.055) for v in (g*rg,g,g*bg))
def boards3(name,h,w,rows,joints,srcs,targets,con,var,gap,gapdark,rough,rk,tilt,bevel=2.5,cup=0,nk=.6,screws=None,wear=0,q=86,sun=0):
    """rows of real boards along x: own colour, own slice of the scan, tiny tilt of its own so reflections break from board to board"""
    C=np.zeros((h,w,3),np.float32);N=np.zeros((h,w,2),np.float32);R=np.zeros((h,w),np.float32);H=np.zeros((h,w),np.float32);e0=np.linspace(0,h,rows+1).round().astype(int)
    big=noise(h,w,1.5,1,1);bl=noise(h,w,1.2,.35,3)
    for r in range(rows):
        y0,y1=e0[r],e0[r+1];ph=y1-y0
        cuts=[0] if joints<=1 else sorted(((rng.random()*.5+np.arange(joints))/joints*w+rng.normal(0,.05*w,joints)).astype(int)%w)
        off=int(rng.integers(w))
        for j,x0 in enumerate(cuts):
            L=(cuts[(j+1)%len(cuts)]-x0)%w or w;s=srcs[rng.integers(len(srcs))];c,n,ro=s.cut(ph,L)
            t=np.array(targets[rng.integers(len(targets))],np.float32)*np.exp(rng.normal(0,var))*(1+np.array([.5,0,-.5])*rng.normal(0,.03))
            c=tint(c,t,con);Y=np.arange(ph)[:,None]+.5;X=np.arange(L)[None]+.5;d=np.minimum(Y,ph-Y)*np.ones((1,L),np.float32)
            if joints>1: d=np.minimum(d,np.minimum(X,L-X)+.6)
            e=sm(gap*.5,gap*.5+bevel,d);xs=(off+x0+np.arange(L))%w;S_=slice(y0,y1);v=(Y/ph-.5)*2
            C[S_][:,xs]=c*(gapdark+(1-gapdark)*e)[...,None]
            N[S_][:,xs]=n*nk*e[...,None]+np.stack([np.full((ph,L),rng.normal(0,tilt*.5)),rng.normal(0,tilt)+v*cup*np.ones((1,L))],-1)*e[...,None]
            R[S_][:,xs]=rough+rng.normal(0,.03)+ro*rk+(1-e)*.35;H[S_][:,xs]=e*1.4
    if screws:
        for r in range(rows):
            for x in screws:
                for fy in(.24,.76):
                    cy,cx=e0[r]+fy*(e0[r+1]-e0[r]),x*w+rng.normal(0,1.5);yy_,xx_=np.mgrid[-4:5,-4:5];d=np.hypot(yy_,xx_);m=(1-sm(1.6,3.0,d))[...,None];Iy=(int(cy)+np.arange(-4,5))%h;Ix=(int(cx)+np.arange(-4,5))%w;I=np.ix_(Iy,Ix);C[I]=C[I]*(1-m*.72);R[I]=np.minimum(1,R[I]+m[...,0]*.2)
    C*=np.clip(1+wear*big+wear*.7*bl,.55,1.5)[...,None]
    if sun: k=np.clip(sun*(.5+.5*bl),0,1)[...,None];C=C*(1-k)+(C.mean(-1,keepdims=True)*1.35+.02)*k
    N=np.clip(N+hn(H,.75),-1,1);col(name,C,q);jn(name,N,R+.018*bl)
if __name__=='__main__':
    w60a,w66a,wala,rsw=W60(1024),W66(1024),WAL(1536),RSW(1400);w60b=W60(780);rsf=RSW(900);rsf.c=1+(rsf.c-1)*.45
    boards3('floor',1024,2048,11,2,[w60a,w60b,w60a,rsf],[tg(.047,1.80,.70),tg(.041,1.72,.72),tg(.054,1.85,.68),tg(.045,1.78,.72)],.42,.035,1.0,.50,.33,.14,.013,bevel=1.6,cup=.006,nk=.09,wear=.03)
    boards3('deck',1024,2048,13,1,[w60a,w60b],[tg(.078,1.72,.76),tg(.066,1.68,.78),tg(.090,1.74,.74),tg(.072,1.70,.76)],.48,.05,4,.05,.35,.30,.020,bevel=4,cup=.016,nk=.55,screws=(.12,.62),wear=.05)
    boards3('siding',1024,2048,9,1,[w60a,w60b,rsf],[tg(.150,1.58,.70),tg(.132,1.60,.69),tg(.168,1.56,.71),tg(.142,1.62,.68)],.42,.035,2.6,.30,.42,.3,.016,bevel=3,cup=.020,nk=.45,wear=.045,sun=.10)
    # furniture veneer
    def plain(name,s,t,con,rough,rk,n=1024,nk=.5,q=86):
        c,nn,r=s.cut(n,n,False) if s.s==n else (tile(s.c,n),tile(s.n,n),tile(s.r,n));col(name,tint(c,t,con),q);jn(name,nn*nk,rough+r*rk)
    plain('dark',WAL(1024),tg(.052,1.62,.72),.70,.36,.25);plain('teak',Src(ld('oak_veneer_01__diff.jpg'),nxy(ld('oak_veneer_01__nor_gl.png')),lum(ld('oak_veneer_01__rough.png')),1024,True),tg(.36,1.36,.56),.80,.50,.2,nk=.7)
    # wardrobe mosaic: every tile is two or three small strips, laid in turns, each with its own height and tilt
    n=1536;g=24;s=n//g;C=np.zeros((n,n,3),np.float32);N=np.zeros((n,n,2),np.float32);R=np.zeros((n,n),np.float32);H=np.zeros((n,n),np.float32);src3=[WAL(900),W66(800),RSW(900),W60(700)];T=[tg(.140,1.48,.50),tg(.156,1.46,.52),tg(.124,1.50,.50),tg(.146,1.52,.47),tg(.133,1.44,.54)]
    for i in range(g):
        for j in range(g):
            k=int(rng.choice([1,2,2,3]));cu=sorted(rng.choice(np.arange(14,s-13),k-1,replace=False)) if k>1 else [];ed=[0]+list(cu)+[s];tt=np.array(T[rng.integers(len(T))])*np.exp(rng.normal(0,.03));c=np.zeros((s,s,3),np.float32);nn=np.zeros((s,s,2),np.float32);h=np.zeros((s,s),np.float32);rr=np.zeros((s,s),np.float32);hv=rng.normal(0,.5);tx_,ty_=rng.normal(0,.030,2)
            for a,b in zip(ed[:-1],ed[1:]):
                q_=src3[rng.integers(4)];cc,m,ro=q_.cut(b-a,s);y=np.arange(b-a)[:,None]+.5;x=np.arange(s)[None]+.5;d=np.minimum(np.minimum(y,b-a-y),np.minimum(x,s-x));e=sm(.3,2.4,d*np.ones((1,s)));o=sm(.2,2.0,np.minimum(np.minimum(y+a,s-y-a),np.minimum(x,s-x))*np.ones((1,s)))
                c[a:b]=tint(cc,tt*np.exp(rng.normal(0,.03)),.42)*(.60+.40*e)[...,None]*(.55+.45*o)[...,None];nn[a:b]=m*.55+np.array([tx_,ty_])+rng.normal(0,.010,2);h[a:b]=e*(1.2+hv+rng.normal(0,.18));rr[a:b]=.34+rng.normal(0,.03)+ro*.25+(1-e)*.25
            if (i+j+int(rng.random()<.12))%2: c=c.transpose(1,0,2);nn=nn.transpose(1,0,2)[...,::-1];h=h.T;rr=rr.T
            S_=np.s_[i*s:(i+1)*s,j*s:(j+1)*s];C[S_]=c;N[S_]=nn;H[S_]=h;R[S_]=rr
    col('mosaic',C,86);jn('mosaic',np.clip(N+hn(H,1.0),-1,1),R,88)
    # headboard blocks
    n=1024;g=8;s=n//g;C=np.zeros((n,n,3),np.float32);N=np.zeros((n,n,2),np.float32);R=np.zeros((n,n),np.float32)
    for i in range(g):
        for j in range(g):
            c,m,ro=[wala,w60a,rsw][rng.integers(3)].cut(s,s);q=np.arange(s)+.5;d=np.minimum(np.minimum(q[:,None],s-q[:,None]),np.minimum(q[None],s-q[None]));e=sm(.2,1.8,d);t=np.array([tg(.090,1.62,.62),tg(.074,1.60,.64),tg(.104,1.62,.60)][rng.integers(3)])*np.exp(rng.normal(0,.05))
            S_=np.s_[i*s:(i+1)*s,j*s:(j+1)*s];C[S_]=tint(c,t,.48)*(.66+.34*e)[...,None];N[S_]=m*.4+rng.normal(0,.014,2);R[S_]=.36+rng.normal(0,.03)+ro*.2+(1-e)*.2
    col('headb',C);jn('headb',N,R)
    # wicker from Material Maker
    c=lin('work/mmout/resort_wicker_albedo.png');m=lin('work/mmout/resort_wicker_normal.png');o=lin('work/mmout/resort_wicker_orm.png');nn=nxy(m);r=o[...,1] if o[...,1].std()>.005 else o[...,0]
    col('rattan',np.power(c/c.mean(),1.15)*np.array([.235,.228,.226]),88);jn('rattan',nn*.85,r*.95+.02,90)
    # tan leather
    L=A('Leather038','Color');c=tint(tile(L,1024)/L.reshape(-1,3).mean(0),(146,84,50),.9,.6);b=noise(1024,1024,1.6);col('leather',c*(1+.05*b)[...,None]);jn('leather',tile(nxy(A('Leather038','NormalGL')),1024)*.9,.42+(tile(lum(A('Leather038','Roughness')),1024)-lum(A('Leather038','Roughness')).mean())*.6+.03*b)
    # carved panel: overlapping discs, each with its own spiral groove (own design in the same style)
    n=2048;W=2.3;px=W/n;r2=np.random.default_rng(77);D=np.full((n,n),9.,np.float32);Hd=np.zeros((n,n),np.float32);Id=np.zeros((n,n),np.float32);P=[]
    for t in range(4000):
        if len(P)>=78: break
        R=r2.choice([.205,.18,.155,.13,.105],p=[.16,.26,.28,.20,.10])*r2.uniform(.9,1.1);p=r2.uniform(0,W,2);ok=True
        for q in P:
            d=np.abs(p-q[:2]);d=np.minimum(d,W-d);
            if np.hypot(*d)<.70*max(R,q[2])+.20*min(R,q[2]): ok=False;break
        if ok:P.append((*p,R))
    P=sorted(P,key=lambda q:-q[2]+r2.normal(0,.05));print('discs',len(P))
    base=[(x+.06*((k*7)%5-2),y+.05*((k*3)%5-2),.215) for k,(x,y) in enumerate((a,b) for a in np.arange(0,W-.01,W/9) for b in np.arange(0,W-.01,W/9))]
    for k,(x,y,R) in enumerate(base+P):
        m=int(R/px)+3;cy,cx=int(y/px),int(x/px);a=np.arange(-m,m+1);yy_,xx_=np.meshgrid(a*px,a*px,indexing='ij');r=np.hypot(yy_,xx_)
        turns=r2.uniform(2.0,2.7) if R>.12 else r2.uniform(1.5,1.9);sg=r2.choice([-1,1]);a0=r2.uniform(0,2*np.pi);th=((np.arctan2(yy_,xx_)*sg-a0)/(2*np.pi))%1.0
        d=np.full(r.shape,9.,np.float32)
        for j in range(4):
            tt=th+j;rs=R*np.power(np.clip(1-tt/turns,0,1),1.12)+.012*(R/.2);d=np.where(tt<turns,np.minimum(d,np.abs(r-rs)),d)
        rc=.012*(R/.2);d=np.minimum(d,np.where(th<0,9,np.hypot(yy_,xx_)*1.0+0*rc));d=np.minimum(d,R-r);ins=r<R;Iy=(cy+a)%n;Ix=(cx+a)%n;I=np.ix_(Iy,Ix)
        D[I]=np.where(ins,d,D[I]);Hd[I]=np.where(ins,.0075*np.sqrt(np.clip(1-(r/R)**2,0,1))*(R/.2)**.5,Hd[I]);Id[I]=np.where(ins,k,Id[I])
    gr=np.exp(-(np.maximum(D-.0012,0)/.0040)**2.0);h=Hd-.0048*gr;h=cv2.GaussianBlur(np.pad(h,16,mode='wrap'),(0,0),1.3)[16:-16,16:-16]
    f=noise(n,n,.6,1,1,hp=60);f2=noise(n,n,1.3,1,1);ao=1-.62*cv2.GaussianBlur(np.pad(gr,32,mode='wrap'),(0,0),4)[32:-32,32:-32];c=np.array(tg(.095,1.26,.84),np.float32)/255*(ao*(1+.022*f+.035*f2))[...,None]
    col('swirl',c,84);jn('swirl',np.clip(normal(h/px,1.0)[...,:2]+hn(f,.022),-1,1),.50+.03*f2+.30*gr,88)
    print('ok')
