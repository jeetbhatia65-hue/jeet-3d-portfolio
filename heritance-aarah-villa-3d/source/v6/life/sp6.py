# version 6 sea animals for the water by the neighbouring villas. X forward, Y up, Z right, metres. Each point also carries (phase, weight, kind, extra) for the movement in the shader
import numpy as np,math,sys
from PIL import Image
from scipy import ndimage as ni
W,H=2048,1024;AT=np.zeros((H,W,4),np.float32);AT[...,3]=1;SP={}
mix=lambda a,b,k:a*(1-k)+b*k
def ss(a,b,x): q=np.clip((x-a)/(b-a),0,1);return q*q*(3-2*q)
V3=lambda *c:np.array(c,np.float32)/255
def nz(h,w,s,k,sx=None): return (ni.gaussian_filter(np.random.default_rng(k).normal(0,1,(h,w)),(s,sx or s),mode='wrap')*math.sqrt(s*(sx or s))*3.0)[...,None].astype(np.float32)      # about -1..1
def grid(h,w): y,x=np.mgrid[0:h,0:w];return ((x+.5)/w)[...,None].astype(np.float32),((y+.5)/h)[...,None].astype(np.float32)
def put(x,y,im,a=None):
    h,w=im.shape[:2];AT[y:y+h,x:x+w,:3]=np.clip(im,0,1)
    if a is not None: AT[y:y+h,x:x+w,3]=np.clip(a[...,0] if a.ndim==3 else a,0,1)
def normals(p,t):
    n=np.zeros_like(p);f=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]])
    for k in range(3): np.add.at(n,t[:,k],f)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
class Mesh:
    def __init__(s): s.P=[];s.T=[];s.U=[];s.D=[];s.N=[];s.b=0
    def add(s,P,T,U,D,rect,flip=None,N=None):
        """rect = x,y,w,h pixels in the picture; U 0..1 inside it"""
        P=np.asarray(P,float);T=np.asarray(T,int);U=np.asarray(U,float);D=np.broadcast_to(np.asarray(D,float),(len(P),4));x,y,w,h=rect;U=np.stack([(x+1+np.clip(U[:,0],0,1)*(w-2))/W,(y+1+np.clip(U[:,1],0,1)*(h-2))/H],1)
        if flip is not None:
            n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
            if ((P[T].mean(1)-flip(P[T].mean(1)))*n).sum()<0: T=T[:,::-1]
        s.P.append(P);s.T.append(T+s.b);s.U.append(U);s.D.append(D);s.N.append(normals(P,T) if N is None else N);s.b+=len(P)
    def done(s,name,L):
        P=np.vstack(s.P);T=np.vstack(s.T);SP[name]=dict(p=P.astype(np.float32),n=np.vstack(s.N).astype(np.float32),uv=np.vstack(s.U).astype(np.float32),t=T.astype(np.int32),d=np.clip(np.vstack(s.D),0,1).astype(np.float32),L=L);print(name,len(P),'v',len(T),'t',np.ptp(P,axis=0).round(3))
def sheet(n,m,close=False):   # n+1 rows of m(+1) points
    T=[];w=m if close else m+1
    for i in range(n):
        for j in range(m): a,b=i*w+j,i*w+((j+1)%m if close else j+1);T+=[(a,b,a+w),(b,b+w,a+w)]
    return np.array(T)
def tube(C,R,m,flat=1.,up=(0,1,0),close=True):
    """tube along the points C with radii R; returns points, faces, (along, around); seam doubled for the picture"""
    C=np.asarray(C,float);n=len(C);t=np.gradient(C,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-12;P=[];U=[];u0=np.array(up,float);s=np.linspace(0,1,n)
    for i in range(n):
        a=np.cross(t[i],u0);a/=np.linalg.norm(a)+1e-9;b=np.cross(a,t[i]);r=R[i]
        for j in range(m+1): q=j/m*2*math.pi;P.append(C[i]+a*math.cos(q)*(r if np.isscalar(r) else r[0])+b*math.sin(q)*(r*flat if np.isscalar(r) else r[1]));U.append((s[i],j/m))
    return np.array(P),sheet(n-1,m),np.array(U)
def seam(N,n,m):      # same light on both sides of a tube's seam
    N=N.copy().reshape(n,m+1,3);q=N[:,0]+N[:,-1];q/=np.linalg.norm(q,axis=1,keepdims=True)+1e-9;N[:,0]=N[:,-1]=q;return N.reshape(-1,3)
def addtube(M,C,R,m,D,rect,flat=1.,up=(0,1,0),U=None):
    P,T,u=tube(C,R,m,flat,up);c=np.asarray(C,float);cen=lambda q:c[np.argmin(((q[:,None]-c[None])**2).sum(2),1)];n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
    if ((P[T].mean(1)-cen(P[T].mean(1)))*n).sum()<0: T=T[:,::-1]
    M.add(P,T,u if U is None else U(u),D(u) if callable(D) else D,rect,N=seam(normals(P,T),len(C),m));return P
def ball(c,r,n=12,m=8):
    P=[];U=[]
    for i in range(m+1):
        a=i/m*math.pi
        for j in range(n+1): b=j/n*2*math.pi;P.append((c[0]+r[0]*math.sin(a)*math.cos(b),c[1]+r[1]*math.cos(a),c[2]+r[2]*math.sin(a)*math.sin(b)));U.append((j/n,i/m))
    return np.array(P),sheet(m,n),np.array(U)
def crom(K,n):
    K=np.array(K,float);t=np.linspace(0,len(K)-1,n);i=np.minimum(t.astype(int),len(K)-2);f=(t-i)[:,None];g=lambda j:K[np.clip(j,0,len(K)-1)];a,b,c,d=g(i-1),g(i),g(i+1),g(i+2);return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3)
ONLY=sys.argv[1].split(',') if len(sys.argv)>1 and sys.argv[1]!='all' else None
want=lambda n:ONLY is None or n in ONLY
