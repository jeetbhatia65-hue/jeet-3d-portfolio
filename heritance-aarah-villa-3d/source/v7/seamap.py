# sea_map: R depth, G coral, B foam. isl: height of the land, canopy, palms
import numpy as np,sys,json
from scipy import ndimage as nd
from PIL import Image
from world import *
N=2048;W=1600.;cx,cz=-150.,110.
rng=np.random.default_rng(5)
g=(np.arange(N)+.5)/N*W-W/2;X,Z=np.meshgrid(g+cx,g+cz)
def noise(scale,seed,oct=4,gain=.5,ax=(1,1)):                      # smooth random field, -1..1, feature size in metres
    r=np.random.default_rng(seed);o=np.zeros((N,N),np.float32);amp=1;tot=0
    for k in range(oct):
        s=scale/2**k;n0=int(np.ceil(W/(s*ax[1])))+5;n1=int(np.ceil(W/(s*ax[0])))+5;G=r.standard_normal((n0,n1)).astype(np.float32)
        yy=(np.arange(N)+.5)/N*W/(s*ax[1])+1.5;xx=(np.arange(N)+.5)/N*W/(s*ax[0])+1.5
        o+=amp*nd.map_coordinates(nd.spline_filter(G,3),np.meshgrid(yy,xx,indexing='ij'),order=3,prefilter=False).astype(np.float32);tot+=amp*amp;amp*=gain
    return o/np.sqrt(tot)/1.6
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def ell(X,Z,c,a,b,rot=0.):                                         # rough signed distance to an ellipse, metres
    dx,dz=X-c[0],Z-c[1];u=dx*np.cos(rot)+dz*np.sin(rot);v=-dx*np.sin(rot)+dz*np.cos(rot);k0=np.hypot(u/a,v/b);k1=np.hypot(u/a**2,v/b**2)+1e-9;return k0*(k0-1)/k1,np.arctan2(v/b,u/a)
n300,n120,n60,n25,n10,n4=[noise(s,i+1) for i,s in enumerate((300,120,60,25,10,4))]
# --- island
di,ai=ell(X,Z,ISL['c'],ISL['a'],ISL['b'],ISL['rot']);di=di+13*noise(95,31,3)+3.0*n25-10*np.exp(-((X+142)**2+(Z-84)**2)/1500)-9*np.exp(-((X+402)**2+(Z-152)**2)/1400)     # two sand spits where the jetties arrive
# --- lagoon and reef edge
dl,al=ell(X,Z,LAG['c'],LAG['a'],LAG['b']);dl=dl+46*noise(260,32,3)+10*n60+4*n25
Wx=X+15*n60+30*noise(150,41,3)+5*n25;chan=ss(1.25,.35,np.abs(Wx+330+.25*(Z-400)+22*np.sin((Z-250)/70))/(20+10*ss(200,420,Z)+6*n60))*ss(232+12*n25,300+14*n25,Z+8*n10)             # the boat channel to the south
d=1.35+1.55*ss(-.5,.95,n300+.45*n120)+1.5*ss(.75,1.5,noise(140,42,3)+.25*n60)+.16*n60+.07*n25
sb=ss(.25,1.1,noise(170,33,3)+.2*n60)*ss(-60,-130,dl);d-=.85*sb*np.clip(d-.7,0,1)             # sand banks
d=np.minimum(d,.05+np.maximum(di,0)*.030+.10*n25*ss(4,40,di)+.00030*np.maximum(di,0)**2)+0   # gentle beach below the water
rim=ss(-70,-30,dl+10*n60+4*n25)*ss(6,-6,dl);d=d*(1-rim)+(1.25+.30*n25+.18*n10+.35*ss(-.6,.6,n60))*rim
out=np.maximum(dl,0);d=np.where(dl>-6,np.maximum(d,0)+(out*.16+.0075*out**2+1.1*n25*ss(0,30,out)),d);d=np.minimum(d,62)
d=d*(1-chan*ss(-90,-60,dl))+chan*ss(-90,-60,dl)*np.maximum(d,5.5);d=np.where(chan>.3,np.maximum(d,2.2+2.6*chan*ss(18,60,di)),d)
# --- coral
cor=np.zeros((N,N),np.float32)
ang=al*40;spur=.5+.5*np.sin(ang*3.2+6*n60+3*n25);rimc=ss(-62,-26,dl+20*n60+7*n25)*ss(40,8,dl);cor=np.maximum(cor,np.clip(rimc*(.74+.34*n10+.30*n4+.30*n25+.35*(spur-.5)*ss(-20,10,dl)),0,1))
def stamp(x,z,r,v=1.,halo=True):                                     # one coral head with a pale ring of sand round it
    i,j=(z-cz+W/2)/W*N,(x-cx+W/2)/W*N;q=int(r*3.2/W*N)+4;i0,i1,j0,j1=int(max(0,i-q)),int(min(N,i+q+1)),int(max(0,j-q)),int(min(N,j+q+1))
    if i1<=i0 or j1<=j0: return
    yy,xx=np.mgrid[i0:i1,j0:j1];R=np.hypot(yy-i,xx-j)*W/N;k=(R+r*.42*n4[i0:i1,j0:j1]+r*.30*n10[i0:i1,j0:j1])/r
    c=ss(1.05,.62,k)*v*(.72+.35*n4[i0:i1,j0:j1]);cor[i0:i1,j0:j1]=np.maximum(cor[i0:i1,j0:j1],np.clip(c,0,1))
    if halo: d[i0:i1,j0:j1]-=.10*np.exp(-((k-1.45)/.35)**2);d[i0:i1,j0:j1]-=.45*ss(1.,.3,k)
pts=0;dens=ss(.0,.9,noise(130,34,3))
for _ in range(9000):
    i,j=rng.integers(0,N,2)
    if dl[i,j]>-45 or di[i,j]<34 or rng.random()>dens[i,j]*.60+.03 or chan[i,j]>.2: continue
    x,z=X[i,j],Z[i,j]
    if abs(x)<70 and abs(z)<46: continue                              # round the villa the sea keeps its own coral garden
    stamp(x,z,rng.choice([1.6,2.4,3.6,5.6,9.5,14.],p=[.33,.28,.2,.12,.055,.015])*rng.uniform(.8,1.25));pts+=1
grass=ss(.45,1.2,noise(80,35,4)+.3*n10)*ss(26,60,di)*ss(190,110,di)*ss(40,110,Z-.2*X)*.55;cor=np.maximum(cor,grass*(.75+.35*n4))
d=np.clip(d,0,63)
# --- white water on the side that meets the swell, and the wash on the beach
sw=ss(-.25,.75,np.cos(al+1.15));fo=np.exp(-((dl-4+5*n25+2*n10)/3.2)**2)*sw*ss(-.55,.35,n60+.5*n25)+.35*np.exp(-((dl+9+6*n25)/2.6)**2)*sw*ss(.2,1.,n25);fo=np.clip(fo*(.70+.6*n4),0,1)
np.savez_compressed('fields.npz',d=d.astype(np.float32),di=di.astype(np.float32),dl=dl.astype(np.float32),cor=cor.astype(np.float32),fo=fo.astype(np.float32))
R=np.sqrt(np.clip(d,0,64)/64);im=np.stack([R,np.clip(cor,0,1),fo],-1);Image.fromarray((np.clip(im,0,1)*255+.5).astype(np.uint8)).save('/home/claude/b2/tex/air_sea.webp',quality=90,method=5)
# a quick look, coloured like water
ab=np.array([.38,.072,.050]);sand=np.array([.74,.72,.64]);rf=np.array([.11,.12,.075]);b=sand*(1-cor[...,None]*.9)+rf*cor[...,None]*.9;c=b*np.exp(-ab*2*d[...,None]*.9)+np.array([.030,.10,.165])*(1-np.exp(-.13*d[...,None]));c=np.where(di[...,None]<0,np.array([.80,.74,.60]),c);c=np.where(di[...,None]<-17,np.array([.05,.10,.025]),c);c=c*(1-fo[...,None])+.85*fo[...,None]
Image.fromarray((np.clip(c*1.05,0,1)**(1/2.2)*255).astype(np.uint8)).resize((1024,1024),Image.LANCZOS).save('map.jpg',quality=90)
import os;print('coral heads',pts,'file',os.path.getsize('/home/claude/b2/tex/air_sea.webp')//1000,'KB')
