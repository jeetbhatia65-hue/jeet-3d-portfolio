# honeymoon set-up, own designs: rose petals, towel swans, palm-leaf greeting, petal bath, dinner table, lanterns and string lights
import sys
sys.path.insert(0,'/home/claude')
from kit import *
from mathutils.bvhtree import BVHTree
rng=np.random.default_rng(12);U=lambda a,b:float(rng.uniform(a,b))
import kit;_IM=kit._IM;K='hm'
def lib(names):
    with bpy.data.libraries.load('/home/claude/build/villa.blend') as (a,b): b.objects=[n for n in a.objects if n in names]
    return b.objects
SRC=lib(('bed','furn','bath','ext','extf'))
def bvh(skip=()):
    V=[];F=[];b=0
    for o in SRC:
        me=o.data;co=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3)/S;ms=[s.material.name for s in o.material_slots]
        for p in me.polygons:
            if ms[p.material_index] not in skip: F.append(tuple(b+i for i in p.vertices))
        V.append(co);b+=len(co)
    return BVHTree.FromPolygons([tuple(map(float,v)) for v in np.vstack(V)],F)
BV=bvh()
def drop(x,y,z):
    h=BV.ray_cast(Vector((x,y,z)),Vector((0,0,-1)));return (h[0].z,h[1]) if h[0] is not None else (None,None)
# ---------------------------------------------------------------- petals
def petal_pts(ln,wd,cup,curl,nu,nv,seed,flip=1):
    P=[];Q=[]
    for j in range(nv+1):
        v=j/nv;w=wd/2*max(.10,math.sin(math.pi*(.045+.93*v**.62)))**.72
        for i in range(nu+1):
            u=i/nu*2-1;x=u*w;y=ln*(v-.5-.15*abs(u)**2.4*v*v-.05*math.exp(-(u/.25)**2)*v**5)
            z=cup*(x/wd*2)**2*wd*.5+curl*ln*((v-.45)**2)*1.1+.0016*nz(u*2+seed,v*2.2,seed)*(1+2*v)
            z-=.004*max(0,v-.8)/.2*(.4+abs(u))
            P.append((x,y,z*flip));Q.append((.5+u*.47,.02+v*.96))
    return P,Q
CEL=((0,0),(.5,0),(0,.5),(.5,.5))
class Bag:
    def __init__(s): s.V=[];s.F=[];s.UV=[]
    def add(s,P,Q,nu,nv,M,cell,flip=1):
        b=len(s.V);a,c=CEL[cell];s.V+=[M@(Vector(p)/S) for p in P];s.UV+=[(a+u*.5,c+v*.5) for u,v in Q]
        for j in range(nv):
            for i in range(nu): k=b+j*(nu+1)+i;f=(k,k+1,k+nu+2,k+nu+1);s.F.append(f if flip>0 else f[::-1])
    def out(s,name,m='petal'): return emit([tuple(v) for v in s.V],s.F,m,K,uv=s.UV,ang=180,name=name)
def lay(bag,x,y,z0,cell=None,water=None,sc=1.,yaw=None,lift=0,nu=4,nv=5):
    """one petal lying on whatever is below (x,y,z0)"""
    if water is None:
        h,n=drop(x,y,z0)
        if h is None: return None
    else: h,n=water,Vector((0,0,1))
    if n.z<.6: n=Vector((0,0,1))
    c=int(rng.choice([0,0,0,1,1,2])) if cell is None else cell;ln=U(.040,.054)*sc;wd=U(.040,.052)*sc;fl=1 if (water is not None or U(0,1)<.62) else -1
    P,Q=petal_pts(ln,wd,U(.16,.42),U(.10,.75),nu,nv,U(0,50),fl)
    R_=Vector((0,0,1)).rotation_difference(n).to_matrix().to_4x4()@Matrix.Rotation(U(0,6.283) if yaw is None else yaw,4,'Z')@Matrix.Rotation(U(-.16,.16),4,'X')@Matrix.Rotation(U(-.16,.16),4,'Y')
    M=Matrix.Translation((x,y,0))@R_;W=[M@(Vector(p)/S) for p in P];d=-9
    for w in W[::3]+[W[0],W[-1]]:
        g=h if water is not None else (drop(w.x,w.y,z0)[0] or h)
        d=max(d,g-w.z) if g-h<.03 else d
    M=Matrix.Translation((x,y,d+(.0009 if water is None else -.0006)+lift))@R_;bag.add(P,Q,nu,nv,M,c,fl);return h
def frangipani(bag,x,y,z,s=1,yaw=0,tilt=(0,0),water=False):
    M0=T(x,y,z,yaw,tilt[0],tilt[1]);nu,nv=4,5
    for k in range(5):
        P=[];Q=[]
        for j in range(nv+1):
            v=j/nv;w=.0125*s*max(.16,math.sin(math.pi*(.06+.86*v**.8)))**.8
            for i in range(nu+1):
                u=i/nu*2-1;yy=.034*s*v*(1-.13*abs(u)**2.2*v);xx=u*w+.004*s*v*v
                zz=.0035*s+.013*s*math.sin(v*1.7)*(.55+.2*v)+u*.0032*s*(.3+v)+.004*s*u*u*v-(.007*s*max(0,v-.7))
                P.append((xx,yy,zz));Q.append((.5+u*.42,.04+v*.92))
        bag.add(P,Q,nu,nv,M0@Matrix.Rotation(k*2*math.pi/5+.02*k,4,'Z'),3)
PB=Bag();FL=[];HX=[]           # petals, flames (x,y,z,size), extra collision boxes
bx,by=.11,2.915                 # middle of the bed top
def heart(t): return 16*math.sin(t)**3/16.,(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t)+2.4)/14.5
HW,HH=.375/S,.295/S
ts=np.linspace(0,2*math.pi,400);hp=np.array([heart(t) for t in ts])*np.array([-HW,-HH]);sl=np.r_[0,np.cumsum(np.hypot(*np.diff(hp,axis=0).T))]
for ring,(off,n) in enumerate(((0,72),(.018,62),(-.017,56))):
    for k in range(n):
        s=(k+U(-.3,.3))/n*sl[-1];x=np.interp(s,sl,hp[:,0]);y=np.interp(s,sl,hp[:,1]);r=1+off/math.hypot(x,y) if math.hypot(x,y)>.02 else 1
        lay(PB,bx+x*r+U(-.006,.006),by+y*r+U(-.006,.006),.60,cell=int(rng.choice([0,0,1,1,1])),lift=ring*.0016)
for k in range(46):              # a few loose ones around it and on the runner
    a=U(0,6.283);r=U(1.12,1.75);x,y=bx+math.cos(a)*r*HW*1.25,by+math.sin(a)*r*HH*1.05
    if y<2.72 or y>3.55 or not -.52<x<.72 or (x>.40 and y>3.18): continue
    lay(PB,x,y,.60)
for x,y in((-.47,3.625),(-.50,3.75),(-.43,3.775),(.68,3.63),(.70,3.755),(.655,3.785),(-.10,3.785),(.31,3.788),(.02,3.565),(.37,3.548),(-.28,3.56)): lay(PB,x+U(-.008,.008),y+U(-.004,.004),.60)
# ---------------------------------------------------------------- towel swans
def cat(P,n=5):
    P=np.array(P,float);o=[];Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]])
    for i in range(1,len(Q)-2):
        for k in range(n): t=k/n;a,b,c,d=Q[i-1:i+3];o.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.vstack([o,P[-1:]])
def swan(M,seed=0,sc=1.0):
    # path (forward, up, roll radius) in metres; the narrow end of the double roll is folded up to neck and head
    P=cat([(-.138,.050,.050),(-.088,.0495,.0495),(-.032,.045,.045),(.024,.0385,.0385),(.066,.036,.0325),(.096,.056,.0275),(.099,.096,.0238),(.081,.137,.0212),(.062,.173,.0192),(.058,.207,.0177),(.074,.234,.0168),(.101,.241,.0150),(.126,.226,.0112),(.143,.203,.0056)],5)*sc
    n=len(P);na=13;V=[];UV=[];F=[];d=0;prev=None
    A=[math.radians(a) for a in np.linspace(158,-90,na)];per=[(.94+math.cos(a),math.sin(a)) for a in A];cr=per+[(.45,-1.0),(-.45,-1.0)]+[(-x,z) for x,z in per[::-1]]+[(0,per[0][1]*.55)];m=len(cr)
    L=[0]
    for q in range(m): L.append(L[-1]+math.dist(cr[q],cr[(q+1)%m]))
    for i in range(n):
        t=P[min(i+1,n-1)][:2]-P[max(i-1,0)][:2];t/=np.linalg.norm(t);nn=np.array([-t[1],t[0]]);r=P[i][2]
        if i:d+=np.linalg.norm(P[i][:2]-P[i-1][:2])
        bend=math.exp(-((i-27)/6)**2)*1.0+math.exp(-((i-49)/4)**2)*.5
        for q in range(m+1):
            l,h=cr[q%m];k=q/m*6.283
            w=1+.060*nz(math.cos(k)*1.6+seed,d*13,math.sin(k)*1.6)+.034*nz(math.cos(k)*3,d*46+seed,math.sin(k)*3)+bend*.075*math.sin(d*430+l*1.5+seed+2*nz(l*2,d*30,seed))*(.4+.6*(h>-.5))+.022*math.sin(d*62+l*2.6+seed)
            if h<-.8 and i<22: w=1
            p=P[i][:2]+nn*(h*r*w);V.append((l*r*w,p[0],p[1]));UV.append((L[q]*r*1.0,d))
    for i in range(n-1):
        for q in range(m): a=i*(m+1)+q;F.append((a,a+1,a+m+2,a+m+1))
    emit([tuple(Vector(v)/S) for v in V],F,'terry',K,uv=UV,M=M,ang=62)
    for sg in(-1,1):          # rolled ends: the layers of the towel
        r=P[0][2];C=(sg*.94*r,P[0][0],P[0][1]);W=[];Fq=[];Uq=[];R_=17;N_=26
        for j in range(R_+1):
            rr=r*(1-j/R_)*1.0
            for i in range(N_+1):
                a=i/N_*6.283;ph=(rr/.0088-a/6.283*sg);o=.0042*abs(math.sin(ph*math.pi))**.6+.010*(j/R_)**.8*1.0-.004;W.append((C[0]+rr*math.cos(a),C[1]-o*(1 if j else 0),C[2]+rr*math.sin(a)));Uq.append((rr*math.cos(a)*1.0,rr*math.sin(a)))
        for j in range(R_):
            for i in range(N_): a=j*(N_+1)+i;Fq.append((a,a+1,a+N_+2,a+N_+1))
        emit([tuple(Vector(v)/S) for v in W],Fq,'terry',K,uv=Uq,M=M,ang=120)
    # tail: a small towel folded like a fan
    for sg in(1,-1):
        V=[];F=[];UV=[];nu,nv=78,8
        for j in range(nv+1):
            v=j/nv;rr=(.020+.140*v)*sc
            for i in range(nu+1):
                u=i/nu*2-1;a=u*math.radians(66);pl=.0070*sc*math.sin(u*13*math.pi)*(.35+.65*v)
                x=rr*math.sin(a);zz=.062*sc+rr*math.cos(a)*.90;yy=-.094*sc-.040*sc*v*v-.012*sc*abs(u)*v+pl-sg*.0012;V.append((x,yy,zz));UV.append((u*.16,v*.11))
        for j in range(nv):
            for i in range(nu): a=j*(nu+1)+i;f=(a,a+1,a+nu+2,a+nu+1);F.append(f if sg>0 else f[::-1])
        emit([tuple(Vector(v)/S) for v in V],F,'terry',K,uv=UV,M=M,ang=180)
zb=drop(bx,by,.6)[0]
for sg in(-1,1): swan(T(bx+sg*.152/S,by+.018,zb+.0012,rz=90 if sg>0 else -90),seed=sg*7.3+20)
# ---------------------------------------------------------------- palm-leaf lettering
GL=dict(H=(.7,[((0,0),(0,1)),((.7,0),(.7,1)),((0,.5),(.7,.5))]),A=(.8,[((0,0),(.4,1)),((.8,0),(.4,1)),((.15,.34),(.65,.34))]),P=(.52,[((0,0),(0,1)),((0,.965),(.52,.965)),((.5,1),(.5,.44)),((.52,.47),(0,.47))]),Y=(.76,[((0,1),(.38,.46)),((.76,1),(.38,.46)),((.38,.52),(.38,0))]),
 O=(.82,[((.02,.70),(.02,.30)),((.80,.70),(.80,.30)),((0,.66),(.28,1)),((.24,.985),(.58,.985)),((.54,1),(.82,.66)),((0,.34),(.28,0)),((.24,.015),(.58,.015)),((.54,0),(.82,.34))]),N=(.68,[((0,0),(0,1)),((.68,0),(.68,1)),((0,1),(.68,0))]),E=(.55,[((0,0),(0,1)),((0,.965),(.55,.965)),((0,.5),(.46,.5)),((0,.035),(.55,.035))]),M=(.86,[((0,0),(0,1)),((.86,0),(.86,1)),((0,1),(.43,.28)),((.86,1),(.43,.28))]))
def words(txt,cx,cy,h,w=.0135):
    """leaf strips, read from the foot of the bed (text runs towards -x)"""
    g=.30;tot=sum((GL[c][0]+g) if c!=' ' else .62 for c in txt)-g;x=-tot/2;V=[];F=[];UV=[]
    for c in txt:
        if c==' ': x+=.62;continue
        j=U(-.02,.02)
        for k,(a,b) in enumerate(GL[c][1]):
            a,b=np.array(a)*h,np.array(b)*h;d=b-a;L=np.linalg.norm(d);d=d/L;a=a-d*U(.001,.005);b=b+d*U(.001,.006);e=np.array([-d[1],d[0]]);ro=U(-.03,.03);nn=8;b0=len(V);uo,vo=U(0,.6),0
            ww=w*U(.92,1.10);sk=U(-.4,.4);so=U(0,9)
            for i in range(nn+1):
                t=i/nn;p=a+(b-a)*t+e*(ro*L*(t-.5)+.0010*math.sin(t*3+so))
                for q,s_ in enumerate((-1,-.5,0,.5,1)):
                    z=.0011*k+.0014+.0016*abs(s_)+.0010*nz(t*3+so,s_,k)+.0022*((t-.5)*2)**4;P=p+e*s_*ww/2+d*(sk*s_*ww/2*(1 if i in(0,nn) else 0));X_=cx-(x*h+P[0]+j*0)/S;Y_=cy-(P[1]-h/2)/S
                    g_=drop(X_,Y_,.60)[0];V.append((X_,Y_,(g_ if g_ else zb)+z/S));UV.append((uo+t*L*2.4,.5+s_*.47))
            for i in range(nn):
                for q in range(4): m=b0+i*5+q;F.append((m,m+1,m+6,m+5))
        x+=GL[c][0]+g
    ob=emit(V,F,'leaf',K,uv=UV,ang=180);bm=bmesh.new();bm.from_mesh(ob.data);bm.normal_update()
    if sum(f.normal.z for f in bm.faces)<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
    bm.to_mesh(ob.data);bm.free();return tot*h/S/2
ly=3.690;hw=words('HAPPY HONEYMOON',bx,ly,.092)
FB=Bag()
for x,y,s in((bx+hw+.055,ly+.008,1.12),(bx-hw-.055,ly-.004,1.12),(bx,by-.16,1.0),(bx+.052,by-.135,.9)): frangipani(FB,x,y,(drop(x,y,.6)[0] or zb),s,U(0,72))
frangipani(FB,.60,3.365,(drop(.60,3.365,.7)[0]),1.05,20,(4,-6))
# ---------------------------------------------------------------- petal trail: front door, around the bed, terrace door
TR=cat([(.05,.62,0),(.02,1.10,0),(-.42,1.36,0),(-1.05,1.70,0),(-1.18,2.45,0),(-1.05,3.20,0),(-.78,3.74,0),(-.62,4.30,0),(-.25,4.62,0),(.12,4.92,0)],14)[:,:2]
sl=np.r_[0,np.cumsum(np.hypot(*np.diff(TR,axis=0).T))]
for k in range(118):
    s=U(0,1)*sl[-1];x=np.interp(s,sl,TR[:,0])+rng.normal(0,.075);y=np.interp(s,sl,TR[:,1])+rng.normal(0,.075)
    if (-.62<x<.84 and 2.15<y<3.80) or (-.42<x<.57 and 3.80<y<4.30) or (y<1.02 and not -.34<x<.42) or x<-1.45: continue
    lay(PB,x,y,.055)
# ---------------------------------------------------------------- petal bath
def tring(t,inn): L=(.42+.22*t)-inn;W=(.165+.115*t)-inn;return [(3.06+W*math.copysign(abs(math.cos(a))**.72,math.cos(a)),1.35+L*math.copysign(abs(math.sin(a))**.72,math.sin(a))) for a in[k/64*2*math.pi for k in range(64)]]
WZ=.330;wt=(WZ-.085)/.345;W0=tring(.55+.45*wt**.8-.25*(1-wt),.032+.012*(1-wt));c0=np.array([3.06,1.35])
n=64;V=[(3.06,1.35,WZ)];rs=(.35,.7,1.012);
for r in rs: V+=[(3.06+(x-3.06)*r,1.35+(y-1.35)*r,WZ) for x,y in W0]
F=[(0,1+j,1+(j+1)%n) for j in range(n)]+[(1+i*n+j,1+(i+1)*n+j,1+(i+1)*n+(j+1)%n,1+i*n+(j+1)%n) for i in range(2) for j in range(n)]
emit(V,F,'tubwater','glass',uv=[(v[0]*S,v[1]*S) for v in V],smooth=True)
W0=np.array(W0)-c0;wa=np.arctan2(W0[:,1],W0[:,0]);wr=np.hypot(*W0.T);o_=np.argsort(wa);wa,wr=wa[o_],wr[o_]
pts=[]
for k in range(900):              # clustered like petals drifting on water
    a=U(-math.pi,math.pi);r=math.sqrt(U(0,1))*.93*np.interp(a,wa,wr,period=2*math.pi);x,y=3.06+r*math.cos(a),1.35+r*math.sin(a)
    if nz(x*3.1,y*3.1,4.2)+.10<U(-.45,.55) : continue
    if any((x-p[0])**2+(y-p[1])**2<.0235**2 for p in pts): continue
    pts.append((x,y))
    if len(pts)>=150: break
for x,y in pts: lay(PB,x,y,None,water=WZ,nu=3,nv=4)
for x,y,s in((3.00,1.62,1.15),(3.13,1.08,1.1),(3.10,1.42,1.0),(2.965,1.20,1.05)): frangipani(FB,x,y,WZ-.0015,s,U(0,72))
for k in range(52):
    a=U(0,6.283);x,y=3.02+math.cos(a)*U(.36,.52),1.35+math.sin(a)*U(.72,.92)
    if x>3.42 or x<2.42 or y>2.2 or (x>3.0 and y<.72): continue
    lay(PB,x,y,.05)
# ---------------------------------------------------------------- candles
def candle(x,y,z,r,h,seed=0,fl=1.0):
    r,h=r/S,h/S;q=r*.80
    lathe([(1e-4,.0),(r,.0),(r*1.0,h*.5),(r*.985,h*.93),(r*.95,h*.985),(q,h),(q*.93,h-.006),(q*.55,h-.0115),(1e-4,h-.012)],'wax',K,M=T(x,y,z,seed*50),seg=26,ang=50)
    cyl((x,y,z+h-.012),(x+.001,y,z+h+.0035),.0011,'black',K,r1=.0008,seg=6);FL.append([x*S,y*S,(z+h+.0035)*S,fl])
for x,y,r,h in((3.350,.250,.036,.150),(3.455,.268,.034,.095),(3.405,.168,.031,.065),(3.340,-1.150,.036,.120),(3.440,-1.175,.033,.080),(3.390,-1.075,.030,.060)):      # on the vanity, never on the floor
    candle(x,y,drop(x,y,.66)[0]+.0005,r,h,U(0,1))
# ---------------------------------------------------------------- table for two on the terrace
tx,ty=1.17,6.42;tz=.5425
def rose(M,cell=0,R=.031,H=.040,n=22,seed=0):
    for i in range(n):
        t=i/(n-1);phi=i*2.39996+seed;half=math.radians(66+46*(1-t));r0=R*(.10+.90*t**.85);op=t**1.7;nu,nv=5,5;P=[];Q=[];sd=seed+i*1.7
        for j in range(nv+1):
            v=j/nv
            for k in range(nu+1):
                u=k/nu*2-1;th=phi+u*half*(.42+.58*math.sin(math.pi*min(1,.12+v*.72)));rad=r0*(.30+.70*min(1,v*1.7)**.7)+.0011*u+op*R*.95*max(0,v-.42)**1.55*(1+.25*u*u)+.0012*nz(u*2+sd,v*2,sd)*v
                z=H*(1-.36*t)*(v-.10*abs(u)**2.5*v)-op*H*.95*max(0,v-.62)**1.5;P.append((rad*math.cos(th),rad*math.sin(th),z));Q.append((.5+u*.46,.10+v*.88))
        PB.add(P,Q,nu,nv,M,cell)
def leafq(M,ln,wd,seed=0):
    V=[];F=[];UV=[]
    for j in range(7):
        v=j/6;w=wd/2*math.sin(math.pi*(.03+.95*v**.85))**.9
        for i in range(5): u=i/2-1;V.append(M@(Vector((u*w,v*ln,.018*ln*0-.30*ln*v*v+.22*w*u*u+.002*nz(u*2,v*3,seed)))/S));UV.append((v*ln*3,.5+u*.48))
    for j in range(6):
        for i in range(4): a=j*5+i;F.append((a,a+1,a+6,a+5))
    emit([tuple(v) for v in V],F,'rleaf',K,uv=UV,ang=180)
vx,vy=tx+.120,ty+.165
def vase(x,y,z,h):
    """white vase from the scan, scaled to height h"""
    scan('ceramic_vase_01',2600,'vase',K,T(x,y,z,35),size=h)
vase(vx,vy,tz,.200)
top=tz+.190/S;bq=[(0,0,0,0,0),(.052,18,20,0,1),(.050,95,22,2,2),(.054,165,20,0,3),(.052,238,23,1,4),(.050,308,21,2,5),(.030,130,9,0,6)]
for r,a,ti,c,s in bq:
    a=math.radians(a);hd=Vector((vx+r*math.cos(a)/S,vy+r*math.sin(a)/S,top+(.062-.018*(r>.04))/S));tube([(vx+.006*math.cos(a),vy+.006*math.sin(a),top-.05),(vx+(hd.x-vx)*.45,vy+(hd.y-vy)*.45,top+.012),tuple(hd)],.0026,'rleaf',K,seg=6)
    M=Matrix.Translation(hd)@Matrix.Rotation(math.radians(ti*1.5),4,Vector((-math.sin(a),math.cos(a),0)));rose(M,c,seed=s*2.1)
for k in range(9): a=k*.698+.2;leafq(Matrix.Translation((vx+.008*math.cos(a),vy+.008*math.sin(a),top+.010))@Matrix.Rotation(a-math.pi/2,4,'Z')@Matrix.Rotation(U(.15,.65),4,'X'),U(.060,.085),U(.030,.040),k)
kx,ky=tx-.0739,ty+.0423          # steel bucket, ice and bottle
lathe([(1e-4,.0),(.066,.0),(.0690,.004),(.0745,.075),(.0805,.138),(.0850,.1405),(.0862,.1435),(.0835,.1455),(.0790,.1420),(.0725,.075),(.066,.012),(1e-4,.012)],'silver',K,M=T(kx,ky,tz),seg=52,ang=38)
for sg in(-1,1):
    a=.5;c=Vector((kx+sg*.0815*math.cos(a),ky+sg*.0815*math.sin(a),tz+.112));u=Vector((-math.sin(a),math.cos(a),0));o=Vector((math.cos(a),math.sin(a),0))*sg;lathe([(1e-4,-.008),(.007,-.006),(.009,0),(.007,.006),(1e-4,.008)],'silver',K,M=Matrix.Translation(c),seg=14)
    tube([c+o*.006+u*.021*math.cos(t)+Vector((0,0,-.021+.021*math.sin(t)))+o*.003 for t in[i/18*6.283 for i in range(18)]],.0024,'silver',K,seg=8,closed=True)
for k in range(30):
    a=U(0,6.283);r=math.sqrt(U(0,1))*.060;q=U(.0085,.0125);soft(-q,q,-q,q,-q,q,'ice',K,r=q*.30,puff=0,wr=.0004,res=.013,M=T(kx+r*math.cos(a),ky+r*math.sin(a),tz+.124+U(-.006,.011),U(0,90),U(-50,50),U(-50,50)))
MB=T(kx+.012,ky-.010,tz+.022,40,17,0);k_=1/S
lathe([(1e-4,.0),(.036*k_,.0),(.0405*k_,.006*k_),(.0405*k_,.165*k_),(.0385*k_,.190*k_),(.031*k_,.215*k_),(.0215*k_,.238*k_),(.0168*k_,.252*k_)],'bottleg',K,M=MB,seg=40,ang=60)
lathe([(.0178*k_,.236*k_*1.0),(.0172*k_,.250*k_),(.0152*k_,.272*k_),(.0150*k_,.286*k_),(.0176*k_,.290*k_),(.0176*k_,.298*k_),(.0158*k_,.302*k_),(.0166*k_,.312*k_),(.0140*k_,.318*k_),(1e-4,.320*k_)],'foil',K,M=MB,seg=34,ang=60)
lathe([(.0408*k_,.082*k_),(.0410*k_,.083*k_),(.0410*k_,.150*k_),(.0408*k_,.151*k_)],'cream',K,M=MB,seg=40)
for x,y in((tx-.045,ty-.185),(tx+.155,ty-.085)):          # champagne flutes
    lathe([(1e-4,.0009),(.0325*k_,.0009),(.0325*k_,.0022*k_),(.010*k_,.0045*k_),(.0036*k_,.012*k_),(.0032*k_,.085*k_),(.0050*k_,.096*k_),(.0150*k_,.112*k_),(.0240*k_,.140*k_),(.0268*k_,.168*k_),(.0252*k_,.200*k_),(.0232*k_,.222*k_)],'flute','glass',M=T(x,y,tz),seg=36,ang=60)
    lathe([(1e-4,.099*k_),(.0130*k_,.1125*k_),(.0222*k_,.140*k_),(.0250*k_,.166*k_),(.0247*k_,.176*k_),(1e-4,.176*k_)],'fizz',K,M=T(x,y,tz),seg=30,ang=60)
lathe([(.031*k_,.0),(.0335*k_,.003*k_),(.0345*k_,.078*k_),(.0330*k_,.080*k_),(.0318*k_,.076*k_),(.0305*k_,.007*k_),(1e-4,.006*k_)],'flute','glass',M=T(tx+.056,ty+.060,tz),seg=30,ang=60);candle(tx+.056,ty+.060,tz+.0055,.0235,.036,.3,.8)
frangipani(FB,tx+.045,ty-.205,tz,1.1,30);frangipani(FB,tx-.150,ty-.090,tz,1.05,80)
for k in range(26):
    a=U(0,6.283);r=U(.05,.30);lay(PB,tx+r*math.cos(a),ty+r*math.sin(a),tz+.012) if r>.16 else 0
for k in range(34): x,y=U(-.9,2.0),U(5.4,6.95);(lay(PB,x,y,.06) if (x-tx)**2+(y-ty)**2>.05 else 0)
# ---------------------------------------------------------------- scanned lanterns with a candle inside
def lantern(x,y,rz,z=0,k=1,hang=None):
    key='lant'
    if key not in _IM:
        old=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath='/home/claude/dl/m/wooden_lantern_01.glb');new=[o for o in bpy.data.objects if o not in old];bpy.context.view_layer.update();out=dict(wood=[[],[],[]],glass=[[],[],[]])
        for o in new:
            if o.type!='MESH': continue
            md=o.modifiers.new('d','DECIMATE');md.ratio=.40 if 'handle' not in o.name else .6;e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();e.transform(o.matrix_world);uv=e.uv_layers[0].data;gi=[i for i,s in enumerate(o.material_slots) if 'glass' in s.material.name];co=[tuple(v.co) for v in e.vertices]
            for kind in('wood','glass'):
                V_,F_,U_=out[kind];mp={}
                for p in e.polygons:
                    if (p.material_index in gi)!=(kind=='glass'): continue
                    f=[]
                    for vi in p.vertices:
                        if vi not in mp: mp[vi]=len(V_);V_.append(co[vi])
                        f.append(mp[vi])
                    F_.append(tuple(f));U_.append([tuple(uv[l].uv) for l in p.loop_indices])
        for o in new: bpy.data.objects.remove(o,do_unlink=True)
        A_=np.array(out['wood'][0]);c=(A_.max(0)+A_.min(0))/2;c[2]=A_[:,2].min();_IM[key]=(out,c)
    out,c=_IM[key];M=T(x,y,z,rz)
    for kind,m in(('wood','lantern'),('glass','lpane')):
        V_,F_,U_=out[kind];ob=emit([tuple((np.array(p)-c)*k/S) for p in V_],F_,m,K,uv=U_,M=M,ang=40)
        if kind=='glass': bm=bmesh.new();bm.from_mesh(ob.data);bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if e.calc_length()>.02],cuts=5,use_grid_fill=True);bmesh.ops.triangulate(bm,faces=bm.faces);bm.to_mesh(ob.data);bm.free()
    candle(x,y,z+.036*k/S,.034,.105,.2,1.15);top_=float((np.array(out['wood'][0])[:,2].max()-c[2])*k/S)
    if hang:                       # on a rope from the beam, above head height
        for s_ in(-1,1): tube([(x,y,z+top_-.006),(x+s_*.004,y,z+top_+.02),(x+s_*.003,y,hang-.02),(x+s_*.050,y,hang+.012),(x+s_*.052,y,hang+.10)],.0052,'cable',K,seg=6)
for x,y,a in((-.80,7.0,20),(.55,7.0,-18)): lantern(x,y,a,1.735,hang=2.545)
for x,y,a in((4.67,2.72,30),(3.905,3.40,10)): lantern(x,y,a,drop(x,y,.75)[0]+.0005)
# ---------------------------------------------------------------- string lights
BL=[]
def strand(p,q,sag,gap=.27,seed=0):
    p,q=Vector(p),Vector(q);L=(q-p).length;n=max(6,int(L*S/.10));P=[p.lerp(q,i/n)+Vector((0,0,-4*sag*(i/n)*(1-i/n))) for i in range(n+1)];tube([tuple(v) for v in P],.0021,'cable',K,seg=5);m=max(2,round(L*S/gap))
    for i in range(m):
        t=(i+.5)/m;c=p.lerp(q,t)+Vector((0,0,-4*sag*t*(1-t)));M=T(c.x,c.y,c.z,U(0,90),U(-12,12),U(-12,12))
        cyl(M@Vector((0,0,-.022)),M@Vector((0,0,.004)),.0062,'cable',K,r1=.0055,seg=8)
        lathe([(1e-4,-.0560),(.0085,-.0535),(.0145,-.0470),(.0152,-.0400),(.0118,-.0300),(.0062,-.0220)],'bulb',K,M=M,seg=10,ang=180);b=M@Vector((0,0,-.040));BL.append([b.x*S,b.y*S,b.z*S])
strand((-1.35,6.93,2.50),(1.65,6.93,2.50),.17);strand((-1.35,6.98,2.52),(-1.20,5.21,2.26),.13);strand((1.65,6.98,2.52),(1.80,5.22,2.22),.13);strand((1.72,7.0,2.50),(4.93,5.86,1.56),.20);strand((4.905,5.80,1.47),(4.905,4.15,1.47),.10);strand((4.905,4.15,1.47),(4.905,2.52,1.47),.10)
PB.out('petals');FB.out('frangi')
# faces must point outwards: check every closed part
for o in OBJ:
    m_=o.data;mn=m_.materials[0].name.split('.')[0]
    if mn in('petal','leaf','rleaf','tubwater','lantern','lpane'): continue
    v_=np.array([v.co[:] for v in m_.vertices]);c_=v_.mean(0);vol=0
    for p in m_.polygons:
        q=[v_[i]-c_ for i in p.vertices]
        for a in range(1,len(q)-1): vol+=np.dot(q[0],np.cross(q[a],q[a+1]))
    if vol<0: print('INWARD',mn,o.name,len(m_.polygons),round(float(vol)*1e6,2))
# ================= join, split hard edges, save
sc=bpy.context.scene;vl=bpy.context.view_layer
for o in SRC: bpy.data.objects.remove(o)
for a_ in(bpy.data.meshes,bpy.data.materials):
    for m in list(a_):
        if m.users==0: a_.remove(m)
for n_,m in MATS.items(): m.name=n_
def join(obs,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:o.select_set(True)
    vl.objects.active=obs[0];bpy.ops.object.convert(target='MESH');bpy.ops.object.join();o=vl.objects.active;o.name=name;return o
gl={};body=[]
for o in OBJ: (gl.setdefault(o.active_material.name,[]) if o['atlas']=='glass' else body).append(o)
h=join(body,'hm');md=h.modifiers.new('e','EDGE_SPLIT');md.use_edge_angle=False;md.use_edge_sharp=True;bpy.ops.object.modifier_apply(modifier='e')
for k,l in gl.items(): join(l,'H_'+k)
for m in list(bpy.data.materials):
    if m.users==0: bpy.data.materials.remove(m)
me=h.data;mi=np.empty(len(me.polygons),np.int32);me.polygons.foreach_get('material_index',mi);lt=np.empty(len(me.polygons),np.int32);me.polygons.foreach_get('loop_total',lt)
print('verts',len(me.vertices),'tris',int((lt-2).sum()),{s.material.name:int((lt-2)[mi==i].sum()) for i,s in enumerate(h.material_slots)},'flames',len(FL),'bulbs',len(BL))
json.dump(dict(flames=[[round(v,4) for v in f] for f in FL],bulbs=[[round(v,4) for v in f] for f in BL],col=[[round(v,3) for v in f] for f in HX]),open('/home/claude/build/hm.json','w'))
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/build/hm.blend')
