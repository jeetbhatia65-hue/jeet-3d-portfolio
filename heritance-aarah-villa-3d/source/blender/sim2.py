# loose fitted covers (bed, sofa, day bed): a slightly oversized cloth box settles over an upholstery block
import sys
src=open('/home/claude/sim.py').read();exec(src[:src.index("def pil(")])
def boxgrid(lx,ly,lz,res,r):
    h=np.array([lx,ly,lz])/2;K={};V=[];F=[];U=[];I=[]
    def add(p):
        k=tuple(np.round(p,5));
        if k not in K: K[k]=len(V);V.append(p)
        return K[k]
    for ax in range(3):
        u,v=[(1,2),(0,2),(0,1)][ax];nu,nv=max(2,round(2*h[u]/res)),max(2,round(2*h[v]/res))
        for sg in(-1,1):
            g=[[None]*(nu+1) for _ in range(nv+1)]
            for j in range(nv+1):
                for i in range(nu+1):
                    p=np.zeros(3);p[ax]=sg*h[ax];p[u]=(i/nu*2-1)*h[u];p[v]=(j/nv*2-1)*h[v];g[j][i]=(add(p),(p[u],p[v]))
            fl=(sg>0)^(ax==1)
            for j in range(nv):
                for i in range(nu):
                    q=[g[j][i],g[j][i+1],g[j+1][i+1],g[j+1][i]];q=q if fl else q[::-1];F.append([a for a,_ in q]);U.append([b for _,b in q]);I.append(ax*2+(sg>0))
    V=np.array(V);q=np.clip(V,-h+r,h-r);d=V-q;n=np.linalg.norm(d,axis=1,keepdims=True);V=np.where(n>1e-9,q+d/np.maximum(n,1e-9)*r,V)
    return V,F,U,I
def cover(name,lx,ly,lz,loose=.03,bend=1.2,res=.03,r=.055,seed=1,n=55,sag=.0,ten=16,turb=0,pull=0):
    reset();t=time.time();V,F,U,I=boxgrid(lx,ly,lz,res,r);rng=np.random.default_rng(seed)
    C=V*(1-2*.010/np.array([lx,ly,lz]));top=C[:,2]>lz/2-.05;fu=np.clip(1-(2*C[:,0]/lx)**2,0,1)*np.clip(1-(2*C[:,1]/ly)**4,0,1)
    C[:,2]-=np.where(top,sag*fu*(1+.6*np.array([noise.noise(Vector((p[0]*2.2+seed,p[1]*2.2,0))) for p in C])),0)
    b=mesh('b',C,F);b.modifiers.new('k','COLLISION');b.collision.thickness_outer=.006;b.collision.cloth_friction=2
    W=V*1.0+rng.normal(0,.0012,V.shape);nz=np.array([noise.noise(Vector((p[0]*5+seed,p[1]*5,p[2]*5))) for p in V])[:,None];W=W+V/np.linalg.norm(V,axis=1,keepdims=True)*(.004+.010*np.maximum(nz,0))
    o=mesh('c',W,F);pin=[i for i,p in enumerate(V) if p[2]<-lz/2+.012];cloth(o,q=9,mass=.45,ten=ten,bend=bend,shear=7,damp=9,air=1.5,dist=.006,pin=pin,shrink=-loose)
    if turb: bpy.ops.object.effector_add(type='TURBULENCE',location=(0,0,0));e=bpy.context.object;e.field.strength=turb;e.field.size=.35;e.field.seed=seed
    a=run(o,n);np.savez(f'/home/claude/b2/simb_{name}.npz',v=a,f=np.array(F),uv=np.array(U),isl=np.array(I));print(name,len(F),a.min(0).round(3),a.max(0).round(3),round(time.time()-t),'s',flush=True)
S=1.33
which=sys.argv[1:] or['bed','sofa','day']
if 'bed' in which: cover('bed',1.42*S,1.54*S,.267*S,loose=.022,bend=5,res=.034,r=.065,seed=4,n=60,sag=.0,ten=22)
if 'sofa' in which: cover('sofa',.72*S,1.58*S,.23*S,loose=.075,bend=6,res=.028,r=.05,seed=2,n=80,sag=.02,turb=2.5,ten=12)
if 'day' in which: cover('day',1.08*S,1.60*S,.235*S,loose=.07,bend=6,res=.030,r=.055,seed=7,n=80,sag=.022,turb=2.5,ten=12)
