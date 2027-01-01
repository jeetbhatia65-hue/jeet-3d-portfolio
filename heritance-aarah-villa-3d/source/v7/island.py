# trees of the island: a canopy (height, colour, small normals), palms, thatched beach villas, main house with pool
import numpy as np,json,sys
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from PIL import Image
from world import *
F=np.load('fields.npz');di=F['di'];N=2048;W=1600.;cx,cz=-150.,110.
def fld(A,x,z,o=1):
    x,z=np.asarray(x,float),np.asarray(z,float);sc=x.ndim==0;r=nd.map_coordinates(A,[(np.atleast_1d(z)-cz+W/2)/W*N-.5,(np.atleast_1d(x)-cx+W/2)/W*N-.5],order=o,mode='nearest');return float(r[0]) if sc else r
gy,gx=np.gradient(di,W/N);rng=np.random.default_rng(12)
def out(x,z): a,b=fld(gx,x,z),fld(gz_,x,z);l=np.hypot(a,b)+1e-6;return a/l,b/l
gz_=gy
# picture of the canopy
H,Wd=1152,2048;PX=.17;x0,z0=ISL['c'][0]-Wd*PX/2,ISL['c'][1]-H*PX/2
gX,gZ=np.meshgrid(x0+(np.arange(Wd)+.5)*PX,z0+(np.arange(H)+.5)*PX);D=fld(di,gX,gZ)
def nz(scale,seed,oct=3):
    r=np.random.default_rng(seed);o=0;amp=1;t=0
    for k in range(oct):
        s=scale/2**k;G=r.standard_normal((int(H*PX/s)+5,int(Wd*PX/s)+5));o=o+amp*nd.map_coordinates(nd.spline_filter(G,3),np.meshgrid((np.arange(H)+.5)*PX/s+1.5,(np.arange(Wd)+.5)*PX/s+1.5,indexing='ij'),order=3,prefilter=False);t+=amp*amp;amp*=.55
    return o/np.sqrt(t)/1.6
VEG=-17+4.5*nz(38,3)                                                  # where the plants begin, metres inland from the water line
# houses first: they need room
huts=[];ang=np.linspace(0,2*np.pi,720,endpoint=False)
ring=[]
for a in ang:                                                        # the line 25 m inland
    u=np.array([np.cos(a),np.sin(a)]);r=np.linspace(5,200,400);v=fld(di,ISL['c'][0]+u[0]*r,ISL['c'][1]+u[1]*r);k=np.argmax(v>-25) if (v>-25).any() else 0;ring.append((ISL['c'][0]+u[0]*r[k],ISL['c'][1]+u[1]*r[k]))
ring=np.array(ring);seg=np.r_[0,np.cumsum(np.hypot(*(np.roll(ring,-1,0)-ring).T))];Lr=seg[-1];n=int(Lr/19)
MAIN=(-286.,163.);ARR=(-318.,0)
for k in range(n):
    s=(k+.5)/n*Lr;i=np.searchsorted(seg,s)-1;p=ring[i%720];ox,oz=out(*p)
    if np.hypot(p[0]-MAIN[0],p[1]-MAIN[1])<40 or min(np.hypot(*(west-p).T).min(),np.hypot(*(west2-p).T).min())<15: continue
    huts.append([round(float(p[0]),1),round(float(p[1]),1),round(float(np.arctan2(oz,ox)),3),0])
mo=out(*MAIN);huts+= [[MAIN[0],MAIN[1],round(float(np.arctan2(mo[1],mo[0])),3),1],[MAIN[0]-21,MAIN[1]-9,round(float(np.arctan2(mo[1],mo[0]))+.25,3),2],[MAIN[0]+24,MAIN[1]-7,round(float(np.arctan2(mo[1],mo[0]))-.2,3),2],[-262,104,.3,2],[-240,124,1.1,2],[-225,98,.2,2],[-310,112,.5,2]]
pool=[MAIN[0]+mo[0]*17,MAIN[1]+mo[1]*17,round(float(np.arctan2(mo[1],mo[0])),3)]
clear_=np.zeros_like(D)
for x,z,a,k in huts:
    r={0:5.6,1:12.5,2:8.}[k];f=r*(.85 if k else .9);clear_=np.maximum(clear_,np.clip((f-np.hypot(gX-x,gZ-z))/1.2,0,1))
    # the front garden is open to the beach
    u=(gX-x)*np.cos(a)+(gZ-z)*np.sin(a);w=-(gX-x)*np.sin(a)+(gZ-z)*np.cos(a);
    if k<2: clear_=np.maximum(clear_,((u>0)&(u<13+10*(k==1))&(np.abs(w)<(2.6 if k==0 else 11)))*1.)
path=np.abs(D+37+5*nz(60,9))<1.7;clear_=np.maximum(clear_,nd.gaussian_filter((path&(nz(14,10)>-.35)).astype(float),3))
# crowns
pts=[];tree=None;C=[]
cand=np.stack([rng.uniform(x0,x0+Wd*PX,26000),rng.uniform(z0,z0+H*PX,26000)],1);cd=fld(di,cand[:,0],cand[:,1])
ij=lambda p:(np.clip(((p[:,1]-z0)/PX).astype(int),0,H-1),np.clip(((p[:,0]-x0)/PX).astype(int),0,Wd-1));iy,ix=ij(cand);ok=(cd<VEG[iy,ix]-1.2)&(clear_[iy,ix]<.15);cand=cand[ok];cd=cd[ok]
R=rng.choice([1.5,2.2,2.9,3.7,4.6],p=[.22,.28,.26,.17,.07],size=len(cand))*rng.uniform(.85,1.15,len(cand));edge=np.clip((-17-cd)/16,0,1);R*=.62+.38*edge
grid={}
for p,r,e in zip(cand,R,edge):
    c=(int(p[0]//5),int(p[1]//5));bad=False
    for a in(-1,0,1):
        for b in(-1,0,1):
            for q in grid.get((c[0]+a,c[1]+b),()):
                if np.hypot(q[0]-p[0],q[1]-p[1])<(q[2]+r)*.60: bad=True;break
    if bad: continue
    q=(p[0],p[1],r,(2.0+r*.95+2.6*e+rng.uniform(-.7,1.0)*(.4+e)),rng.random(),rng.random());grid.setdefault(c,[]).append(q);C.append(q)
print('crowns',len(C))
Hh=np.zeros((H,Wd),np.float32);Hid=np.full((H,Wd),-1,np.int32)
lump=nz(1.5,21,3);leaf=nz(.62,22,2)
for k,(x,z,r,h,_,_) in enumerate(C):
    i,j=(z-z0)/PX,(x-x0)/PX;q=int(r*1.35/PX)+2;i0,i1,j0,j1=max(0,int(i)-q),min(H,int(i)+q+1),max(0,int(j)-q),min(Wd,int(j)+q+1)
    if i1<=i0 or j1<=j0: continue
    yy,xx=np.mgrid[i0:i1,j0:j1];rho=np.hypot(yy-i,xx-j)*PX/r*(1+.16*lump[i0:i1,j0:j1]);z_=h-r*.78*(1-np.sqrt(np.clip(1-rho*rho,0,1)))+.34*lump[i0:i1,j0:j1]+.20*leaf[i0:i1,j0:j1];m=(rho<.99)&(z_>Hh[i0:i1,j0:j1]);Hh[i0:i1,j0:j1][m]=z_[m];Hid[i0:i1,j0:j1][m]=k
inside=(D<VEG)&(clear_<.5);low=.9+.5*lump+.3*leaf;fill=inside&(Hh<low);Hh[fill]=np.maximum(low,.25)[fill]
Hh[~inside&(Hid<0)]=0;Hh=np.maximum(Hh,0)
# light and colour
cav=Hh-nd.gaussian_filter(Hh,9);cav2=Hh-nd.gaussian_filter(Hh,3);ao=np.clip(.72+.16*cav+.38*cav2,.16,1.15)
col=np.zeros((H,Wd,3),np.float32);base=np.array([[.058,.098,.028],[.078,.122,.030],[.044,.082,.030],[.105,.135,.036],[.066,.112,.022]]);pal=np.array([base[int(c[4]*4.999)]*(.72+.62*c[5]) for c in C]+[[.050,.074,.026]])
col=pal[np.where(Hid>=0,Hid,len(C))];col=col*(1+.34*leaf+.16*lump)[...,None]*ao[...,None];col=np.clip(col,.004,1)
yel=np.clip(leaf*.9+lump*.3-.35,0,1)[...,None];col=col*(1-.35*yel)+np.array([.17,.185,.055])*.35*yel*ao[...,None]
gy_,gx_=np.gradient(nd.gaussian_filter(Hh,.8),PX);k=.62;nx,nzz=np.clip(-gx_*k,-1.6,1.6),np.clip(-gy_*k,-1.6,1.6);l=np.sqrt(nx*nx+nzz*nzz+1);al=np.clip(Hh/.6,0,1)
srgb=lambda c:np.where(c<.0031308,c*12.92,1.055*np.clip(c,1e-9,1)**(1/2.4)-.055)
Image.fromarray((np.clip(srgb(col),0,1)*255+.5).astype(np.uint8)).save('/home/claude/b2/tex/air_can_c.webp',quality=84,method=5)
Image.fromarray((np.clip(np.stack([nx/l*.5+.5,nzz/l*.5+.5,np.clip(ao,0,1)],-1),0,1)*255+.5).astype(np.uint8)).save('/home/claude/b2/tex/air_can_n.webp',quality=86,method=5)
# the mesh: height every 1.7 m (the highest leaf of each square, softened)
q=10;Hc=nd.zoom(nd.maximum_filter(nd.gaussian_filter(Hh,1.2),5),(1/q,1/q),order=1);hh=Hh[:H//q*q,:Wd//q*q].reshape(H//q,q,Wd//q,q);Hc=.55*hh.max((1,3))+.45*hh.mean((1,3));Hc[hh.max((1,3))<.3]=0
grid_=np.clip(Hc/.05,0,255).astype(np.uint8);gd=fld(di,x0+(np.arange(Wd//q)*q+q/2)*PX+0*np.zeros((H//q,1)),(z0+(np.arange(H//q)*q+q/2)*PX)[:,None]+0*np.zeros(Wd//q))
# palms: on the edge of the beach, leaning to the sea, and standing out above the other trees
P=[]
def put(x,z,h,lean,az,sz): P.append([round(float(x),1),round(float(z),1),round(float(h),1),round(float(lean),2),round(float(az),2),round(float(sz),2),round(float(rng.uniform(0,6.28)),2),round(float(rng.random()),2)])
T=cKDTree(np.array([[h[0],h[1]] for h in huts]));have=[]
def far(x,z,m): return all((x-a)**2+(z-b)**2>m*m for a,b in have)
for t in range(9000):
    x,z=rng.uniform(x0,x0+Wd*PX),rng.uniform(z0,z0+H*PX);d=float(fld(di,x,z));dh=T.query([x,z])[0]
    if -21<d<-9.5 and dh>6.2 and far(x,z,3.4) and len(have)<235 and min(np.hypot(*(west-[x,z]).T).min(),np.hypot(*(west2-[x,z]).T).min())>3.5:
        ox,oz=out(x,z);put(x,z,rng.uniform(7.,12.5),rng.uniform(.12,.62)*(1 if rng.random()<.8 else .3),np.arctan2(oz,ox)+rng.normal(0,.5),rng.uniform(.85,1.12));have.append((x,z))
nb_=len(P)
for t in range(30000):
    x,z=rng.uniform(x0,x0+Wd*PX),rng.uniform(z0,z0+H*PX);d=float(fld(di,x,z));i,j=min(H-1,int((z-z0)/PX)),min(Wd-1,int((x-x0)/PX))
    if d>-22 or clear_[i,j]>.3 or T.query([x,z])[0]<5.5: continue
    if far(x,z,4.3) and len(P)<nb_+640: put(x,z,rng.uniform(9.5,15.5),rng.uniform(0,.22),rng.uniform(0,6.28),rng.uniform(.9,1.18));have.append((x,z))
print('palms',nb_,len(P),'houses',len(huts),'pool',pool)
# the land itself: metres above the sea every 4 m, and how far it is to the water
gs=4.;gw,gh=int(360/gs),int(220/gs);lx,lz=ISL['c'][0]-180,ISL['c'][1]-110;LX,LZ=np.meshgrid(lx+np.arange(gw+1)*gs,lz+np.arange(gh+1)*gs);LD=fld(di,LX,LZ)
json.dump(dict(can=dict(x=round(x0,2),z=round(z0,2),w=Wd//q,h=H//q,s=PX*q,u=[Wd//q*q/Wd,H//q*q/H]),land=dict(x=lx,z=lz,w=gw+1,h=gh+1,s=gs),palms=P,huts=huts,pool=pool,nb=nb_),open('isl.json','w'),separators=(',',':'))
b=grid_.tobytes()+np.clip(LD*2+128,0,255).astype(np.uint8).tobytes();open('/home/claude/build/air.bin','wb').write(b);import os
print('bytes',len(b),[os.path.getsize(f'/home/claude/b2/tex/{f}.webp')//1000 for f in('air_can_c','air_can_n','air_sea')],'KB')
Image.open('/home/claude/b2/tex/air_can_c.webp').resize((1024,576)).save('can.jpg',quality=92)
