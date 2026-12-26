import bpy,bmesh,math,random,json
import numpy as np
from mathutils import Matrix,Vector,noise,Euler
S=1.33
random.seed(5)
bpy.ops.wm.read_factory_settings(use_empty=True)
OBJ=[];COL=[]
MATS={}
def mat(n):
    if n not in MATS: MATS[n]=bpy.data.materials.new(n)
    return MATS[n]
def emit(verts,faces,m,atlas,uv=None,M=None,smooth=True,ang=35,grain=None,off=True,uvs=1.0,bevel=0,seg=2,name=None):
    """verts in u; uv in metres, per-loop list or 'box'"""
    me=bpy.data.meshes.new(m);bm=bmesh.new()
    vs=[bm.verts.new(v) for v in verts]
    lay=bm.loops.layers.uv.new('UVMap')
    for i,f in enumerate(faces):
        try: F=bm.faces.new([vs[k] for k in f])
        except ValueError: continue
        F.smooth=smooth
        if uv is not None and not isinstance(uv,str):
            for l,k in zip(F.loops,f): l[lay].uv=uv[k] if len(uv)==len(verts) else uv[i][list(f).index(k)]
    if bevel: bmesh.ops.bevel(bm,geom=list(bm.edges)+list(bm.verts),offset=bevel/S,segments=seg,profile=.6,affect='EDGES',clamp_overlap=True)
    if uv is None:
        c=np.array([v.co[:] for v in bm.verts]);ext=np.ptp(c,axis=0);g=grain if grain is not None else int(np.argmax(ext))
        g={'x':0,'y':1,'z':2}.get(g,g)
        o=(random.random()*3,random.random()*3) if off else (0,0)
        bm.normal_update()
        for F in bm.faces:
            F.smooth=smooth;n=F.normal;a=max(range(3),key=lambda i:abs(n[i]));r=[i for i in range(3) if i!=a]
            if g in r: u=g;v=[i for i in r if i!=g][0]
            else: u,v=r
            for l in F.loops:l[lay].uv=((l.vert.co[u]*S+o[0])*uvs,(l.vert.co[v]*S+o[1])*uvs)
    bm.to_mesh(me);bm.free()
    if M is not None: me.transform(M if isinstance(M,Matrix) else Matrix(M))
    me.transform(Matrix.Scale(S,4))
    me.materials.append(mat(m))
    if smooth: me.set_sharp_from_angle(angle=math.radians(ang))
    ob=bpy.data.objects.new(name or m,me);bpy.context.scene.collection.objects.link(ob)
    if bevel:
        w=ob.modifiers.new('w','WEIGHTED_NORMAL');w.keep_sharp=True;w.weight=80
    ob['atlas']=atlas;OBJ.append(ob);return ob
BF=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
def box(x0,x1,y0,y1,z0,z1,m,atlas,b=.003,M=None,col=False,**k):
    if x0>x1:x0,x1=x1,x0
    if y0>y1:y0,y1=y1,y0
    if z0>z1:z0,z1=z1,z0
    V=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
    b=min(b,.45*S*min(x1-x0,y1-y0,z1-z0))
    if col: COL.append([round(v*S,3) for v in (x0,x1,y0,y1)])
    return emit(V,BF,m,atlas,M=M,bevel=b,**k)
def wall(*a,**k): k.setdefault('b',0);k.setdefault('off',False);k.setdefault('smooth',False);return box(*a,**k)
def T(x,y,z,rz=0,rx=0,ry=0): return Matrix.Translation((x,y,z))@Euler((math.radians(rx),math.radians(ry),math.radians(rz)),'XYZ').to_matrix().to_4x4()
def beam(p,q,w,h,m,atlas,b=.004,roll=0,**k):
    p,q=Vector(p),Vector(q);d=q-p;L=d.length;x=d.normalized();up=Vector((0,0,1)) if abs(x.z)<.99 else Vector((0,1,0))
    y=up.cross(x).normalized();z=x.cross(y);M=Matrix((x,y,z)).transposed().to_4x4();M.translation=p
    return box(0,L,-w/2,w/2,-h/2,h/2,m,atlas,b=b,M=M@Matrix.Rotation(roll,4,'X'),grain=0,**k)
def lathe(prof,m,atlas,M=None,seg=32,ang=40,sx=1,sy=1,cap=True):
    V=[];F=[];UV=[];n=len(prof);d=0
    for i,(r,z) in enumerate(prof):
        if i:d+=math.dist(prof[i-1],prof[i])
        for j in range(seg+1):
            a=j/seg*2*math.pi;V.append((r*math.cos(a)*sx,r*math.sin(a)*sy,z));UV.append((j/seg*2*math.pi*max(p[0] for p in prof)*S,d*S))
    for i in range(n-1):
        for j in range(seg):
            a=i*(seg+1)+j;F.append((a,a+1,a+seg+2,a+seg+1))
    ob=emit(V,F,m,atlas,uv=UV,M=M,ang=ang)
    bm=bmesh.new();bm.from_mesh(ob.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bm.to_mesh(ob.data);bm.free()
    if atlas in('furn','extf'): ob['g']=1
    return ob
def cyl(p,q,r0,m,atlas,r1=None,seg=20,cap=True):
    r1=r0 if r1 is None else r1;p,q=Vector(p),Vector(q);d=q-p;L=d.length;Q=d.to_track_quat('Z','Y').to_matrix().to_4x4();Q.translation=p
    pr=[(1e-4,0),(r0,0),(r1,L),(1e-4,L)] if cap else [(r0,0),(r1,L)]
    return lathe(pr,m,atlas,M=Q,seg=seg)
def tube(pts,r,m,atlas,seg=10,closed=False):
    P=[Vector(p) for p in pts];n=len(P);V=[];F=[];UV=[];up=None;d=0
    for i,p in enumerate(P):
        t=((P[(i+1)%n]-P[i-1]) if closed else (P[min(i+1,n-1)]-P[max(i-1,0)])).normalized()
        if up is None: up=t.orthogonal().normalized()
        a=(up-t*up.dot(t)).normalized();b=t.cross(a);up=a
        if i:d+=(p-P[i-1]).length
        for j in range(seg):
            w=2*math.pi*j/seg;V.append(p+(a*math.cos(w)+b*math.sin(w))*r);UV.append((d*S,j/seg*2*math.pi*r*S))
    for i in range(n if closed else n-1):
        for j in range(seg):
            i2=(i+1)%n;F.append((i*seg+j,i*seg+(j+1)%seg,i2*seg+(j+1)%seg,i2*seg+j))
    if not closed:F+= [tuple(range(seg))[::-1],tuple((n-1)*seg+j for j in range(seg))]
    return emit(V,F,m,atlas,uv=UV,ang=50)
def grid(fn,nu,nv,m,atlas,uv=None,M=None,ang=60,wrap=False):
    V=[];UV=[];F=[]
    for j in range(nv+1):
        for i in range(nu+1):
            p=fn(i/nu,j/nv);V.append(p[:3]);UV.append(p[3:5] if len(p)>3 else (p[0]*S,p[1]*S))
    for j in range(nv):
        for i in range(nu):
            a=j*(nu+1)+i;F.append((a,a+1,a+nu+2,a+nu+1))
    ob=emit(V,F,m,atlas,uv=UV,M=M,ang=ang);ob['g']=1;return ob
def nz(x,y,z,f=1): return noise.noise(Vector((x*f,y*f,z*f)))
def soft(x0,x1,y0,y1,z0,z1,m,atlas,r=.03,puff=0,wr=.004,wf=4,M=None,res=.035,sag=0,seed=0,uvs=1):
    """rounded upholstered block"""
    c=Vector(((x0+x1)/2,(y0+y1)/2,(z0+z1)/2));h=Vector(((x1-x0)/2,(y1-y0)/2,(z1-z0)/2));V=[];F=[];UV=[]
    n=[max(4,min(44,int(2*h[i]/res))) for i in range(3)];o=(random.random()*2,random.random()*2)
    for ax in range(3):
        u,v=[(1,2),(2,0),(0,1)][ax]
        for sg in(-1,1):
            b=len(V)
            def sp(k,n,hh): # concentrate at edges
                t=k/n*2-1;e=min(.9,r/hh);k1=2/n
                return math.copysign(abs(t)**.75,t)*hh
            for j in range(n[v]+1):
                for i in range(n[u]+1):
                    p=Vector((0,0,0));p[ax]=sg*h[ax];p[u]=sp(i,n[u],h[u]);p[v]=sp(j,n[v],h[v])
                    q=Vector([max(-h[k]+r,min(h[k]-r,p[k])) for k in range(3)]);d=p-q
                    nn=d.normalized() if d.length>1e-9 else Vector((0,0,1))
                    e=q+nn*r
                    fu=(1-(p[u]/h[u])**2)*(1-(p[v]/h[v])**2)
                    e[ax]+=sg*puff*fu
                    w=c+e;dn=nz(w.x+seed,w.y*1.0,w.z+seed*.7,wf)*wr+nz(w.x*2.3,w.y+seed,w.z,wf*2.4)*wr*.4
                    if ax==2 and sg>0:dn-=sag*fu
                    e+=nn*dn if ax!=2 or d.length>1e-6 else Vector((0,0,sg))*dn
                    V.append(c+e);UV.append(((p[u]*S+o[0])*uvs,(p[v]*S+o[1])*uvs))
            for j in range(n[v]):
                for i in range(n[u]):
                    a=b+j*(n[u]+1)+i;f=(a,a+1,a+n[u]+2,a+n[u]+1);F.append(f if sg>0 else f[::-1])
    ob=emit(V,F,m,atlas,uv=UV,M=M,ang=70)
    bm=bmesh.new();bm.from_mesh(ob.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=2e-4);bm.to_mesh(ob.data);bm.free();ob.data.set_sharp_from_angle(angle=math.radians(75));return ob
def pillow(w,h,t,m,atlas,M,seed=0,n=26,flange=0,uvs=1,uvfit=False):
    """lies in local XY, thickness Z"""
    V=[];F=[];UV=[]
    for sg in(1,-1):
        b=len(V)
        for j in range(n+1):
            for i in range(n+1):
                u=i/n*2-1;v=j/n*2-1;u=math.copysign(1-(1-abs(u))**1.35,u);v=math.copysign(1-(1-abs(v))**1.35,v)
                fu,fv=max(0,1-abs(u)**2.6),max(0,1-abs(v)**2.6);T0=(fu*fv)**.52
                x=u*w/2*(1-.055*(1-v*v)*abs(u));y=v*h/2*(1-.075*(1-u*u)*abs(v))
                a=math.atan2(v,u);rr=math.hypot(u,v);edge=(1-T0)
                wr=.10*nz(math.cos(a)*3+seed,math.sin(a)*3,rr*.9,1.4)*T0*(.35+rr*.8)+.05*nz(u*2+seed,v*2,seed,2)*T0
                z=sg*t/2*(T0*(1+wr*1.6))+.012*nz(u+seed,v,0,1.3)
                V.append((x,y,z));UV.append((i/n,j/n) if uvfit else ((x*S+seed)*uvs,(y*S+seed*.3)*uvs))
        for j in range(n):
            for i in range(n):
                a=b+j*(n+1)+i;f=(a,a+1,a+n+2,a+n+1);F.append(f if sg>0 else f[::-1])
    ob=emit(V,F,m,atlas,uv=UV,M=M,ang=80)
    bm=bmesh.new();bm.from_mesh(ob.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4);bm.to_mesh(ob.data);bm.free();ob.data.set_sharp_from_angle(angle=math.radians(120));return ob
def curtain(p0,p1,z0,z1,m,atlas,folds=9,amp=.05,seed=0,gather=0,flare=.0,nz_=14,pull=0):
    p0,p1=Vector((*p0,0)),Vector((*p1,0));d=p1-p0;L=d.length;t=d/L;nrm=Vector((-t.y,t.x,0));nu=folds*10
    def fn(u,v):
        z=z1+(z0-z1)*v
        ph=u*folds*2*math.pi+1.6*nz(u*folds*.45+seed,seed,v*.25)
        a=amp*(.75+.5*nz(u*folds*.5,seed+3,v*.4))*(.72+.45*v)
        w=math.sin(ph);w=math.copysign(abs(w)**.8,w)
        s=u*L+math.cos(ph)*amp*.32+(u-.5)*flare*v*v+gather*(u-.5)*math.sin(v*math.pi)
        p=p0+t*s+nrm*(w*a+pull*v*v)+nrm*.02*nz(u*3,v*2,seed);
        return (p.x,p.y,z+(.004*nz(u*20,0,seed) if v==1 else 0),u*L*1.8*S,z*S)
    return grid(fn,nu,nz_,m,atlas,ang=80)
def slab_poly(poly,z0,z1,m,atlas,**k):
    n=len(poly);V=[(x,y,z0) for x,y in poly]+[(x,y,z1) for x,y in poly];F=[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    return emit(V,F,m,atlas,smooth=False,**k)
_SM={}
def sim(name,m,atlas,M,sc=(1,1,1),uvs=1,uvfit=False,flip=False):
    """cloth-simulated mesh (metres) placed with M given in plan units"""
    if name not in _SM: _SM[name]=np.load(f'/home/claude/b2/sim_{name}.npz')
    z=_SM[name];v=z['v']*np.array(sc)/S;v[:,0]*=(-1 if flip else 1);uv=z['uv'];o=random.random()*2
    if uvfit: e=np.ptp(uv,axis=0);U=[((a+e[0]/2)/e[0],(b+e[1]/2)/e[1]) for a,b in uv]
    else: U=[(a*uvs+o,b*uvs+o*.7) for a,b in uv]
    F=[tuple(int(k) for k in (f[::-1] if flip else f)) for f in z['f']]
    ob=emit([tuple(map(float,p)) for p in v],F,m,atlas,uv=U,M=M,ang=180);ob['g']=1
    if name[:3] not in('cur','run'):
        n=len(ob.data.polygons)//2;L=ob.data.uv_layers.new(name='LM');e=np.ptp(uv,axis=0);vi=[l.vertex_index for l in ob.data.loops]
        for p in ob.data.polygons:
            for l in p.loop_indices: a,b=uv[vi[l]];L.data[l].uv=(a+(e[0]*1.3 if p.index>=n else 0),b)
        ob['g']=2
    return ob
def spil(w,h,t,m,atlas,M,seed=0,uvfit=False,uvs=1):
    """real-cloth pillow of nominal size w,h,t (plan units)"""
    a=w/h;n='bed1' if w>.58 else 'bed2' if w>.5 else 'lumb' if a>1.6 else 'sofa' if a>1.25 else 'sq'
    k=int(seed*10)%4;z=np.load(f'/home/claude/b2/sim_{n}_{k%2+1}.npz')['v'];e=np.ptp(z,axis=0)/S
    return sim(f'{n}_{k%2+1}',m,atlas,M,(w*.97/e[0],h*.97/e[1],t*1.12/e[2]),uvfit=uvfit,uvs=uvs,flip=k>1)
def simbox(name,m,atlas,c,sc=(1,1,1),uvs=1):
    """loose cover simulated over an upholstery block, centred at c (plan units)"""
    z=np.load(f'/home/claude/b2/simb_{name}.npz');v=z['v']*np.array(sc)/S+np.array(c);U=z['uv'];I=z['isl'];o=(random.random()*2,random.random()*2)
    F=[tuple(int(k) for k in f) for f in z['f']]
    ob=emit([tuple(map(float,p)) for p in v],F,m,atlas,uv=[[(float(a)*uvs+o[0],float(b)*uvs+o[1]) for a,b in q] for q in U],ang=180)
    assert len(ob.data.polygons)==len(F)
    L=ob.data.uv_layers.new(name='LM');X=float(np.ptp(U[...,0]))+.3;Y=float(np.ptp(U[...,1]))+.3
    for p in ob.data.polygons:
        k=int(I[p.index]);f=F[p.index]
        for l in p.loop_indices: a,b=U[p.index][f.index(ob.data.loops[l].vertex_index)];L.data[l].uv=(float(a)+(k%3)*X,float(b)+(k//3)*Y)
    ob['g']=2;return ob
