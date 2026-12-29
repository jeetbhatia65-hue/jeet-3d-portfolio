# two beach cruisers (one model, two paints) and the resort's golf cart : modelled here, metres, x left, y up, z forward
import bpy,bmesh,math,sys,numpy as np,json
from mathutils import Vector,Matrix
sys.path.insert(0,'/home/claude/ppl')
bpy.ops.wm.read_factory_settings(use_empty=True);C=bpy.context
W=lambda p:Vector((p[0],-p[2],p[1]))                      # (left, up, front) -> Blender
PARTS={}
# colour (sRGB), kind: 0 matt 1 paint(tinted) 2 chrome 3 satin plastic / leather 4 wicker / canvas 5 lamp 6 gloss body 7 rear lamp
def put(part,o,col,kind):
    PARTS.setdefault(part,[]).append((o,col,kind));return o
def mesh(verts,faces,name='m'):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(W(v)) for v in verts],[],faces);o=bpy.data.objects.new(name,me);C.scene.collection.objects.link(o);return o
def smooth(o,ang=38):
    for p in o.data.polygons: p.use_smooth=True
    m=o.modifiers.new('e','EDGE_SPLIT');m.split_angle=math.radians(ang);return o
def tube(pts,r,n=10,cyc=False,res=6,taper=None):
    cu=bpy.data.curves.new('t','CURVE');cu.dimensions='3D';cu.resolution_u=res;cu.bevel_depth=r;cu.bevel_resolution=max(0,n//4-1);cu.use_fill_caps=not cyc;s=cu.splines.new('BEZIER' if len(pts)>2 or cyc else 'POLY')
    if s.type=='BEZIER':
        s.bezier_points.add(len(pts)-1)
        for b,p in zip(s.bezier_points,pts): b.co=W(p);b.handle_left_type=b.handle_right_type='AUTO'
        s.use_cyclic_u=cyc
    else:
        s.points.add(len(pts)-1)
        for b,p in zip(s.points,pts): b.co=(*W(p),1)
    if taper: 
        for i,b in enumerate(s.bezier_points if s.type=='BEZIER' else s.points): b.radius=taper[i]
    o=bpy.data.objects.new('t',cu);C.scene.collection.objects.link(o);d=C.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(d));bpy.data.objects.remove(o);q=bpy.data.objects.new('t',me);C.scene.collection.objects.link(q);return smooth(q,50)
def rbox(c,s,r=.02,seg=3,rot=None):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);me=bpy.data.meshes.new('b');bm.transform(Matrix.Diagonal((s[0],s[2],s[1],1)));bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(r,min(s)*.49),segments=seg,affect='EDGES',profile=.6);
    if rot is not None: bm.transform(rot)
    bm.transform(Matrix.Translation(W(c)));bm.to_mesh(me);o=bpy.data.objects.new('b',me);C.scene.collection.objects.link(o);return smooth(o,45)
def lathe(prof,axis='x',c=(0,0,0),n=32,cap=False): # prof: (radius, offset along the axis)
    V=[];F=[]
    for r,o in prof:
        for j in range(n):
            a=j/n*2*math.pi;u,v=r*math.cos(a),r*math.sin(a);V.append({'x':(c[0]+o,c[1]+u,c[2]+v),'y':(c[0]+u,c[1]+o,c[2]+v),'z':(c[0]+u,c[1]+v,c[2]+o)}[axis])
    for i in range(len(prof)-1):
        for j in range(n): a,b=i*n+j,i*n+(j+1)%n;F.append((a,b,b+n,a+n))
    if cap: F.append(tuple(range(n)));F.append(tuple(range((len(prof)-1)*n,len(prof)*n)))
    o=mesh(V,F);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(o.data);return smooth(o,40)
def ring(R,r,c,n=40,m=8,axis='x',sq=1.): return lathe([(R+r*math.cos(k/m*2*math.pi),r*sq*math.sin(k/m*2*math.pi)) for k in range(m+1)],axis,c,n)
def rx_(a): return Matrix.Rotation(a,4,'X')
# ---------------------------------------------------------------- bicycle
CREAM=(236,226,204);RUB=(38,36,35);TAN=(150,92,52);CHR=(214,216,220);WICK=(176,132,82)
def bike():
    BB=(0,.29,0);RA=(0,.335,-.46);FA=(0,.335,.66);H0=(0,.655,.425);H1=(0,.845,.368)
    p='bk_frame';P=lambda o,c=(255,255,255),k=1:put(p,o,c,k)
    P(tube([H0,H1],.021,10));P(tube([(0,.70,.41),(0,.56,.26),(0,.40,.10),BB],.0175,10));P(tube([(0,.80,.378),(0,.715,.20),(0,.60,.02),(0,.535,-.094)],.0160,10));P(tube([BB,(0,.735,-.180)],.0165,10))
    for s in(1,-1):
        P(tube([(s*.022,.29,-.02),(s*.052,.315,-.22),(s*.060,.335,-.46)],.0095,8));P(tube([(s*.014,.70,-.17),(s*.050,.56,-.30),(s*.060,.335,-.46)],.0080,8))
    P(lathe([(.0,-.036),(.026,-.036),(.026,.036),(.0,.036)],'x',BB,16),CHR,2);P(tube([(0,.72,-.175),(0,.845,-.222)],.0125,8),CHR,2)
    # mudguards
    for ax,t0,t1,pp in((RA,-28,196,'bk_frame'),(FA,38,206,'bk_fork')):
        V=[];F=[];n=22
        for i in range(n+1):
            a=math.radians(t0+(t1-t0)*i/n)
            for w,dr in((-.030,-.010),(-.020,.004),(0,.010),(.020,.004),(.030,-.010)): V.append((w,ax[1]+(.355+dr)*math.sin(a),ax[2]-(.355+dr)*math.cos(a) if pp=='bk_frame' else ax[2]+(.355+dr)*math.cos(a)))
        for i in range(n):
            for k in range(4): a=i*5+k;F.append((a,a+1,a+6,a+5))
        o=mesh(V,F);so=o.modifiers.new('s','SOLIDIFY');so.thickness=.0025;put(pp,smooth(o),(255,255,255),1)
    # chain guard on the right, chain ring
    V=[];F=[];n=16
    out=[(z,y) for z,y in [(.105*math.cos(a),.29+.105*math.sin(a)) for a in np.linspace(-math.pi/2,math.pi/2,n)]]+[(-.46+.050*math.cos(a),.335+.050*math.sin(a)) for a in np.linspace(math.pi/2,3*math.pi/2,8)]
    for x in(-.062,-.068): V+=[(x,y,z) for z,y in out]
    m=len(out);F=[tuple(range(m)),tuple(range(2*m-1,m-1,-1))]+[(i,(i+1)%m,m+(i+1)%m,m+i) for i in range(m)];o=mesh(V,F);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bmesh.ops.triangulate(bm,faces=bm.faces);bm.to_mesh(o.data);P(smooth(o,30))
    # saddle
    V=[];F=[];n=14;m=12
    for i in range(n+1):
        t=i/n;z=-.375+.27*t;w=(.108*(1-ss(.18,.92,t))+.024)*math.sin(math.pi*min(1,.18+t*1.3) if t<.25 else math.pi/2);w=max(w,.012);y=.868+.018*math.cos(t*2.6)-.010*ss(.7,1,t)
        for j in range(m): a=j/m*2*math.pi;V.append((w*math.cos(a),y+(.030 if math.sin(a)>0 else .034)*math.sin(a)*(1 if t>0 and t<1 else .3),z))
    for i in range(n):
        for j in range(m): a,b=i*m+j,i*m+(j+1)%m;F.append((a,b,b+m,a+m))
    F+=[tuple(range(m)),tuple(range(n*m,n*m+m))];o=mesh(V,F);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(o.data);P(smooth(o,70),TAN,3)
    for s in(1,-1): P(tube([(s*.045,.835,-.335),(s*.045,.800,-.335)],.014,8),CHR,2)
    P(rbox((0,.600,-.724),(.05,.05,.014),.006,2,rx_(.75)),(190,24,20),7)
    # front: fork, bar, basket, lamp
    p='bk_fork';H=lambda o,c=(255,255,255),k=1:put(p,o,c,k);axd=(np.array(H1)-H0);axd/=np.linalg.norm(axd)
    for s in(1,-1): H(tube([(s*.012,.650,.428),(s*.046,.600,.446),(s*.052,.46,.520),(s*.054,.335,.66)],.0115,8))
    H(tube([tuple(H1),(0,.985,.327)],.0115,8),CHR,2);bar=[(-.310,1.052,.105),(-.300,1.066,.215),(-.225,1.098,.335),(-.10,1.045,.362),(0,.985,.345),(.10,1.045,.362),(.225,1.098,.335),(.300,1.066,.215),(.310,1.052,.105)];H(tube(bar,.0112,8,res=5),CHR,2)
    for s in(1,-1): H(tube([(s*.311,1.0515,.100),(s*.3045,1.061,.175),(s*.298,1.069,.225)],.0165,10),TAN,3)
    H(lathe([(.0,.024),(.016,.021),(.026,.010),(.027,0),(.0,0)],'y',(.155,1.092,.352),12),CHR,2)
    # wicker basket
    V=[];F=[];n=40;m=9
    def bp(a,t): k=1+.16*t;c,s_=math.cos(a),math.sin(a);e=.5;return (math.copysign(abs(c)**e,c)*.150*k,.845+.215*t,.565+math.copysign(abs(s_)**e,s_)*.108*k)
    for i in range(m+1):
        for j in range(n):
            x,y,z=bp(j/n*2*math.pi,i/m);b=.0035*(1 if (i+j//1)%2 else -1);cx=np.array([x,0,z-.565]);cx/=np.linalg.norm(cx)+1e-9;V.append((x+cx[0]*b,y,z+cx[2]*b))
    for i in range(m):
        for j in range(n): a,b=i*n+j,i*n+(j+1)%n;F.append((a,b,b+n,a+n))
    F.append(tuple(range(n)));o=mesh(V,F);so=o.modifiers.new('s','SOLIDIFY');so.thickness=.008
    for q in o.data.polygons: q.use_smooth=False
    H(o,WICK,4);H(tube([bp(a,1.0) for a in np.linspace(0,2*math.pi,22,endpoint=False)],.0085,8,cyc=True,res=2),(158,112,66),4);H(rbox((0,.93,.565),(.20,.10,.13),.035,2,rx_(.2)),(246,240,226),4);H(rbox((.05,1.03,.57),(.12,.07,.12),.03,2,rx_(-.3)),(72,150,170),4)
    H(lathe([(.0,.052),(.030,.050),(.036,.040),(.034,.0),(.018,-.030),(.0,-.034)],'z',(0,.80,.470),16),CHR,2);H(lathe([(.0,.0535),(.029,.0515)],'z',(0,.80,.470),14),(255,246,220),5)
    # wheels turn about their own middle
    p='bk_wheel';w=lambda o,c,k:put(p,o,c,k);w(ring(.3085,.0265,(0,0,0),40,8),CREAM,0);w(ring(.283,.0125,(0,0,0),40,5,sq=1.3),CHR,2);w(lathe([(.0,-.05),(.012,-.05),(.012,-.034),(.024,-.030),(.024,-.022),(.013,-.018),(.013,.018),(.024,.022),(.024,.030),(.012,.034),(.012,.05),(.0,.05)],'x',(0,0,0),12),CHR,2)
    V=[];F=[];n=28
    for i in range(n):
        s=1 if i%2 else -1;a=i/n*2*math.pi;b=a+(.55 if (i//2)%2 else -.55);p0=np.array([s*.026,.022*math.cos(b),.022*math.sin(b)]);p1=np.array([0,.279*math.cos(a),.279*math.sin(a)]);d=(p1-p0)/np.linalg.norm(p1-p0);u=np.cross(d,[1,0,0]);u/=np.linalg.norm(u);v=np.cross(d,u);k=len(V)
        for q in(p0,p1):
            for j in range(3): t=j/3*2*math.pi;V.append(tuple(q+(u*math.cos(t)+v*math.sin(t))*.00135))
        F+=[(k+j,k+(j+1)%3,k+3+(j+1)%3,k+3+j) for j in range(3)]
    w(mesh(V,F),CHR,2)
    p='bk_crank';w=lambda o,c,k:put(p,o,c,k);w(lathe([(.0,-.050),(.092,-.050),(.095,-.053),(.092,-.056),(.0,-.056)],'x',(0,0,0),28),CHR,2)
    for s in(1,-1): w(rbox((s*.066,s*.0825,0),(.014,.175,.024),.006,2),CHR,2);w(rbox((s*.124,s*.165,0),(.092,.020,.072),.006,2),(44,42,40),0)       # left crank points up at angle 0
ss=lambda a,b,x:(lambda q:q*q*(3-2*q))(min(1,max(0,(x-a)/(b-a))))
# ---------------------------------------------------------------- golf cart
IV=(212,203,184);SEAT=(196,170,134);WD=(120,74,44);NAVY=(28,52,84)
def loft(secs,n=28,cap=True): # sections: z, half width, y low, y high, corner radius, lean
    V=[];F=[]
    for z,w,y0,y1,r,ln in secs:
        P=[];q=n//4
        for cxs,cys,a0 in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
            rr=min(r,(y1-y0)/2*.98,w*.98) if cys>0 else min(.02,(y1-y0)/2*.5)
            for k in range(q): a=math.radians(a0+90*k/(q-1));P.append((cxs*(w-rr)+rr*math.cos(a),(y1-rr if cys>0 else y0+rr)+rr*math.sin(a)))
        for x,y in P: V.append((x,y,z+ln*(y-y0)))
    m=len(V)//len(secs)
    for i in range(len(secs)-1):
        for j in range(m): a,b=i*m+j,i*m+(j+1)%m;F.append((a,b,b+m,a+m))
    if cap: F.append(tuple(range(m)));F.append(tuple(range((len(secs)-1)*m,len(secs)*m)))
    o=mesh(V,F);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(o.data);return o
def cutw(o,z,r=.285,w0=.36,w1=.70):
    for s in(1,-1):
        c=lathe([(r,s*w0),(r,s*w1)],'x',(0,.225,z),40,cap=True);c.modifiers.clear();bm=bmesh.new();bm.from_mesh(c.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(c.data);b=o.modifiers.new('c','BOOLEAN');b.object=c;b.solver='EXACT';C.view_layer.objects.active=o;d=C.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(d));o.modifiers.clear();o.data=me;bpy.data.objects.remove(c)
    return o
def cart():
    p='ct_body';P=lambda o,c=IV,k=6:put(p,o,c,k)
    cw=loft([(1.395,.36,.40,.47,.03,0),(1.375,.44,.36,.535,.07,0),(1.32,.505,.32,.60,.10,0),(1.20,.555,.29,.675,.12,0),(1.02,.575,.27,.745,.12,0),(.86,.580,.26,.815,.11,0),(.76,.580,.26,.862,.09,0),(.735,.572,.265,.868,.08,0)],36);P(smooth(cutw(cw,.98),32))
    P(rbox((0,.875,.735),(1.10,.055,.15),.026,3,rx_(-.10)),(74,58,46),3);P(rbox((0,.80,.690),(1.06,.12,.03),.012,2),(74,58,46),3)                                        # dash
    P(rbox((0,.285,.10),(1.10,.055,1.50),.016,2),(92,90,86),0)                                                                                                                 # floor
    for s in(1,-1): P(rbox((s*.565,.292,.13),(.030,.088,1.18),.012,2),WD,3)
    rr=loft([(-1.485,.545,.33,.585,.06,0),(-1.46,.565,.30,.605,.07,0),(-1.30,.575,.28,.615,.07,0),(-.60,.575,.27,.615,.05,0),(-.525,.572,.27,.612,.05,0)],32);P(smooth(cutw(rr,-.97),32))
    P(rbox((0,.47,.20),(1.02,.33,.40),.03,3))                                                                                                                                  # box under the front bench
    for z0,ly in((.215,.0),(-.745,.0)):
        for s in(1,-1):
            P(rbox((s*.265,.655,z0),(.505,.105,.455),.042,4),SEAT,3);P(rbox((s*.265,.905,z0-.262),(.500,.375,.085),.038,4,rx_(.17)),SEAT,3)
            for k in(-.15,0,.15): P(rbox((s*.265+k,.708,z0),(.010,.006,.38),.002,1),(150,124,92),3)
        P(rbox((0,.905,z0-.310),(1.08,.40,.022),.010,2,rx_(.17)),IV,6)
        for s in(1,-1): P(tube([(s*.548,.62,z0+.17),(s*.560,.83,z0+.15),(s*.560,.865,z0+.08),(s*.558,.865,z0-.14),(s*.552,.80,z0-.235)],.013,8),CHR,2)
    # posts, roof with a soft crown and a canvas fringe
    for s in(1,-1):
        P(tube([(s*.548,.84,.79),(s*.552,1.30,.735),(s*.548,1.855,.665)],.0145,8),(60,58,56),3);P(tube([(s*.552,.60,-1.115),(s*.556,1.2,-1.145),(s*.548,1.855,-1.165)],.0145,8),(60,58,56),3);P(tube([(s*.552,.78,-.115),(s*.556,1.3,-.12),(s*.548,1.855,-.12)],.0125,8),(60,58,56),3)
    V=[];F=[];nx,nz=14,20
    for i in range(nz+1):
        for j in range(nx+1):
            u=j/nx*2-1;t=i/nz*2-1;x=.615*u;z=-.245+1.10*t;e=max(abs(u),abs(t));y=1.955-.045*u*u-.030*t*t-.050*ss(.86,1,abs(u))-.050*ss(.90,1,abs(t));V.append((x,y,z))
    for i in range(nz):
        for j in range(nx): a=i*(nx+1)+j;F.append((a,a+1,a+nx+2,a+nx+1))
    o=mesh(V,F);so=o.modifiers.new('s','SOLIDIFY');so.thickness=.030;so.offset=-1;P(smooth(o,50),(240,234,220),4)
    # scalloped fringe
    rim=[(-.615+1.23*k/18,-1.345) for k in range(18)]+[(.615,-1.345+2.2*k/32) for k in range(32)]+[(.615-1.23*k/18,.855) for k in range(18)]+[(-.615,.855-2.2*k/32) for k in range(32)];V=[];F=[];sub=4;Q=[]
    for i in range(len(rim)):
        a,b=rim[i],rim[(i+1)%len(rim)]
        for k in range(sub): t=k/sub;Q.append((a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t,abs(math.sin(math.pi*t))))
    for x,z,h in Q:
        n=np.array([x/.615,0,(z+.245)/1.10]);n=np.where(np.abs(n)>.985,np.sign(n),0);yt=1.862+.0*h;V+=[(x+n[0]*.004,yt,z+n[2]*.004),(x+n[0]*.010,yt-.062-.030*h,z+n[2]*.010)]
    m=len(Q)
    for i in range(m): a,b=2*i,2*((i+1)%m);F.append((a,b,b+1,a+1))
    o=mesh(V,F);so=o.modifiers.new('s','SOLIDIFY');so.thickness=.004;P(smooth(o,60),NAVY,4)
    # lamps, bumper, mirrors, handles
    for s in(1,-1):
        P(lathe([(.0,.0),(.060,.0),(.064,-.010),(.064,-.060),(.0,-.060)],'z',(s*.375,.545,1.352),22),CHR,2);P(lathe([(.0,.006),(.030,.005),(.054,.001)],'z',(s*.375,.545,1.353),20),(255,248,228),5);P(rbox((s*.47,.50,-1.488),(.10,.050,.014),.006,2),(178,22,18),7)
        P(tube([(s*.558,1.02,.772),(s*.635,1.05,.775)],.007,6),(50,48,46),3);P(rbox((s*.675,1.075,.77),(.10,.13,.022),.012,2),(40,40,42),3)
    P(tube([(-.50,.345,1.33),(-.40,.345,1.435),(0,.345,1.455),(.40,.345,1.435),(.50,.345,1.33)],.020,8),(52,50,50),3)
    P(tube([(-.546,1.855,.665),(.546,1.855,.665)],.0125,8),(60,58,56),3);P(tube([(-.546,.905,.785),(.546,.905,.785)],.010,8),(60,58,56),3)
    P(tube([(.27,.70,.80),(.27,.90,.66),(.27,1.002,.585)],.015,8),(48,46,44),3)                                       # steering column
    # bags on the back
    P(rbox((0,.632,-1.33),(1.02,.018,.26),.006,2),WD,3);P(rbox((-.24,.80,-1.335),(.40,.30,.20),.040,4),NAVY,3);P(tube([(-.30,.945,-1.335),(-.30,.985,-1.335),(-.18,.985,-1.335),(-.18,.945,-1.335)],.008,6),(30,30,32),3)
    b=rbox((.24,.745,-1.335),(.44,.20,.21),.085,5);P(b,(160,102,58),3);P(tube([(.12,.82,-1.25),(.14,.925,-1.27),(.34,.925,-1.27),(.36,.82,-1.25)],.010,6),(120,72,40),3);P(tube([(-.53,.66,-1.44),(-.53,.80,-1.455),(.53,.80,-1.455),(.53,.66,-1.44)],.010,6),CHR,2)
    p='ct_wheel';w=lambda o,c,k:put(p,o,c,k);w(lathe([(.120,-.075),(.190,-.084),(.216,-.074),(.224,-.050),(.225,0),(.224,.050),(.216,.074),(.190,.084),(.120,.075)],'x',(0,0,0),36),RUB,0)
    w(lathe([(.0,.050),(.030,.050),(.034,.040),(.060,.030),(.098,.052),(.112,.070),(.126,.074),(.126,-.074),(.110,-.070),(.0,-.060)],'x',(0,0,0),28),(226,224,220),6)
    for k in range(5): a=k/5*2*math.pi;w(lathe([(.0,.047),(.013,.045),(.013,.030)],'x',(0,.078*math.cos(a),.078*math.sin(a)),10),(40,40,42),0)
    p='ct_steer';w=lambda o,c,k:put(p,o,c,k);w(ring(.170,.0125,(0,0,0),36,8,axis='z'),(36,34,34),3)               # flat in its own plane, facing +z ; tilted when it is placed
    for a in(90,210,330): r=math.radians(a);w(rbox((0,0,0),(.10,.020,.010),.004,1,Matrix.Translation((0,0,0))@Matrix.Rotation(-r,4,'Y')@Matrix.Translation((.095,0,0))),(120,120,124),2)
    w(lathe([(.0,.012),(.030,.010),(.036,-.006),(.0,-.02)],'z',(0,0,0),18),(44,42,42),3)
    p='ct_glass';V=[(-.538,.915,.784),(.538,.915,.784),(.538,1.845,.668),(-.538,1.845,.668)];put(p,mesh(V,[(0,1,2,3)]),(200,226,226),8)
bike();cart()
def data(part):
    d=C.evaluated_depsgraph_get();P=[];N=[];K=[];T=[];n=0;F=np.array([[1,0,0],[0,0,1],[0,-1,0]],float)
    for o,c,k in PARTS[part]:
        d=C.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(d));me.calc_loop_triangles();L=np.array([t.loops for t in me.loop_triangles]);vi=np.array([l.vertex_index for l in me.loops]);co=np.array([v.co for v in me.vertices])@F.T
        try: ln=np.array([x.vector for x in me.corner_normals])
        except Exception: me.calc_normals_split();ln=np.array([l.normal for l in me.loops])
        ln=ln@F.T;p=co[vi[L]].reshape(-1,3);q=ln[L].reshape(-1,3);key=np.round(np.column_stack([p*1e4,q*1e2]));_,fi,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);P.append(p[fi]);N.append(q[fi]);K.append(np.tile([*c,k],(len(fi),1)));T.append(inv.reshape(-1,3)+n);n+=len(fi)
    return np.vstack(P),np.vstack(N),np.vstack(K),np.vstack(T)
if __name__=='__main__':
    from export import ao
    D={}
    for k in PARTS: D[k]=data(k);print(k,'verts',len(D[k][0]),'tris',len(D[k][3]),flush=True)
    # soft shade: each part in its place on the whole vehicle
    PL=dict(bk_frame=[(0,0,0)],bk_fork=[(0,0,0)],bk_wheel=[(0,.335,-.46),(0,.335,.66)],bk_crank=[(0,.29,0)],ct_body=[(0,0,0)],ct_wheel=[(.47,.225,.98),(.47,.225,-.97),(-.47,.225,.98),(-.47,.225,-.97)],ct_steer=[(.27,1.03,.56)])
    out={}
    for veh in('bk','ct'):
        ps=[k for k in PL if k.startswith(veh)];VP=[];TT=[];n=0
        for k in ps:
            for o in PL[k]: VP.append(D[k][0]+o);TT.append(D[k][3]+n);n+=len(D[k][0])
        VP=np.vstack(VP);TT=np.vstack(TT);g=np.array([[-3,0,-3],[3,0,-3],[3,0,3],[-3,0,3]],float);TT=np.vstack([TT,[[n,n+1,n+2],[n,n+2,n+3]]]);VP=np.vstack([VP,g]);sys.modules['export']
        from mathutils.bvhtree import BVHTree
        B=BVHTree.FromPolygons([Vector(q) for q in VP.tolist()],TT.tolist());N_=40;i=np.arange(N_)+.5;ph=np.arccos(1-2*i/N_);th=math.pi*(1+5**.5)*i;DR=np.stack([np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)],1)
        for k in ps:
            p,q=D[k][0]+PL[k][0],D[k][1];a=np.zeros(len(p));R=.6 if veh=='ct' else .3
            for v in range(len(p)):
                dd=DR@q[v];s=w=0;o=Vector(p[v]+q[v]*.003)
                for j in np.nonzero(dd>.06)[0]:
                    h=B.ray_cast(o,Vector(DR[j]),R);w+=dd[j];s+=dd[j]*(1 if h[0] is None else min(1,h[3]/R)*.7)
                a[v]=s/w if w else .8
            out[k]=(*D[k],a)
        print(veh,'shaded',flush=True)
    p,q,c,t=D['ct_glass'];out['ct_glass']=(p,q,c,t,np.ones(len(p)))
    np.save('/home/claude/build/ppl/veh.npy',out,allow_pickle=True)
    if '-p' in sys.argv:
        from PIL import Image
        L=[]
        for veh in('bk','ct'):
            P=[];U=[];T=[];n=0
            for k in PL:
                if not k.startswith(veh): continue
                for o in PL[k]:
                    p,q,c,t,a=out[k];r=np.eye(3)
                    if k=='ct_steer': r=np.array([[1,0,0],[0,math.cos(.7),-math.sin(.7)],[0,math.sin(.7),math.cos(.7)]])
                    if k=='ct_wheel' and o[0]<0: r=np.diag([-1,1,1.])
                    P.append(p@r.T+o);T.append(t[:,::-1]+n if (k=='ct_wheel' and o[0]<0) else t+n);n+=len(p);cc=np.where(c[:,3:4]==1,np.array([[120,190,180]]),c[:,:3]);U.append(cc*a[:,None]**.8)
            P=np.vstack(P);U=np.vstack(U)/255;T=np.vstack(T);s=int(math.ceil(math.sqrt(len(P))));A=np.ones((s,s,4),np.float32);A.reshape(-1,4)[:len(P),:3]=U;i=np.arange(len(P));uv=np.stack([(i%s+.5)/s,(i//s+.5)/s],1);L.append(dict(name=veh,p=P,uv=uv,t=T,atlas=A))
        np.save('/tmp/vehprev.npy',L,allow_pickle=True)
