# the J3D sign on the hut wall: dark plank board on ropes, raised brass letters, the cube logo, two small lamps
import bpy
YW=-1.360;SX0,SX1,SZ0,SZ1=1.42,3.18,.50,1.40;scx=(SX0+SX1)/2
def text(t,x,z,h,font='cinzel-700',ext=.0105,bev=.0022,align='LEFT',sp=1.0,mat='signbrass',y=YW-.030):
    """raised letters, h = height of a capital in plan units"""
    cu=bpy.data.curves.new('t','FONT');cu.font=bpy.data.fonts.load(f'/home/claude/dl/fonts/{font}.ttf',check_existing=True);cu.body=t;cu.align_x=align;cu.space_character=sp;cu.size=1;cu.resolution_u=3 if h>.12 else 1;ob=bpy.data.objects.new('t',cu);bpy.context.scene.collection.objects.link(ob)
    dg=bpy.context.evaluated_depsgraph_get();me=ob.evaluated_get(dg).to_mesh();ys=[v.co.y for v in me.vertices];cap={'cinzel-700':.70,'cinzel-800':.70,'cinzel-900':.70}.get(font,.70);k=h/cap
    cu.size=k;cu.extrude=ext;cu.bevel_depth=bev;cu.bevel_resolution=0;bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();me=ob.evaluated_get(dg).to_mesh()
    V=[(x+v.co.x,y-(v.co.z+ext),z+v.co.y) for v in me.vertices];F=[tuple(p.vertices) for p in me.polygons];w=max(v[0] for v in V)-min(v[0] for v in V);bpy.data.objects.remove(ob);emit(V,F,mat,A,uv=[(0,0)]*len(V),ang=28);return w
with N('sign','out',0):
    n=5;hh=(SZ1-SZ0)/n                 # five planks
    for i in range(n): box(SX0+U(-.004,.004),SX1+U(-.004,.004),YW-.030-U(0,.0015),YW-.008,SZ0+i*hh+.0022,SZ0+(i+1)*hh-.0022,'signwood',A,b=.0035)
    for x in(SX0+.16,SX1-.16): box(x-.03,x+.03,YW-.008,YW-.001,SZ0-.01,SZ1+.01,'signwood',A,b=.002)
    for x in(SX0+.035,SX1-.035):       # brass corner studs
        for z in(SZ0+.035,SZ1-.035): lathe([(1e-4,.0075),(.008,.0066),(.0135,.0030),(.0145,0)][::-1],'signbrass',A,M=T(x,YW-.0305,z)@Matrix.Rotation(math.pi/2,4,'X'),seg=20)
    for sx in(SX0+.20,SX1-.20):        # ropes up to two pegs
        px=sx+(.02 if sx<scx else -.02);cyl((px,YW,SZ1+.135),(px,YW-.040,SZ1+.140),.0080,'signbrass',A,seg=14);lathe([(1e-4,0),(.013,0),(.014,.004),(.010,.008),(1e-4,.009)],'signbrass',A,M=T(px,YW-.040,SZ1+.140)@Matrix.Rotation(math.pi/2,4,'X'),seg=18)
        for s in(-1,1): tube([(px+s*.004,YW-.020,SZ1+.150),(px+s*.020,YW-.020,SZ1+.130),(sx+s*.060,YW-.019,SZ1+.012),(sx+s*.060,YW-.019,SZ1-.030)],.0068,'rope2',A,seg=8);lathe([(1e-4,-.010),(.0105,-.006),(.0125,0),(.0105,.006),(1e-4,.010)],'rope2',A,M=T(sx+s*.060,YW-.034,SZ1-.032),seg=12)
    # cube logo: twelve tubes, soft glass faces, one coral ball
    cx,cz=SX0+.335,1.015;e=.160;Rm=Matrix.Rotation(math.radians(17),3,'X')@Matrix.Rotation(math.radians(38),3,'Z');sq=.62
    def P3(v): p=Rm@Vector(v);return Vector((cx+p.x*e,YW-.030-.016-e*sq*1.62+p.y*e*sq,cz+p.z*e))
    C8=[(a,b,c) for a in(-1,1) for b in(-1,1) for c in(-1,1)]
    for i in range(8):
        for j in range(i+1,8):
            if sum(abs(C8[i][k]-C8[j][k]) for k in range(3))==2: cyl(P3(C8[i]),P3(C8[j]),.0150,'signbrass',A,seg=16)
    for v in C8: lathe([(1e-4,-.0165),(.0115,-.0118),(.0165,0),(.0115,.0118),(1e-4,.0165)],'signbrass',A,M=Matrix.Translation(P3(v)),seg=16,ang=180)
    b=Vector((cx+e*1.42,YW-.085,cz+e*1.50));q=.046;lathe([(q*math.sin(t)+1e-4,-q*math.cos(t)) for t in[i/14*math.pi for i in range(15)]],'coral',A,M=Matrix.Translation(b),seg=28,ang=180);cyl((b.x,YW-.030,b.z),(b.x,b.y,b.z),.006,'signbrass',A,seg=10)
    # letters
    lx=SX0+.735
    text('MADE BY',lx+.010,1.235,.058,'cinzel-700',.007,.0016,sp=1.16);text('J3D',lx,.930,.248,'cinzel-900',.014,.0034,sp=1.02);box(lx+.005,SX1-.10,YW-.0365,YW-.030,.878,.8825,'signbrass',A,b=.001)
    text('WHATSAPP',lx+.008,.790,.048,'cinzel-700',.006,.0012,sp=1.10);text('+91 84470 84908',scx,.572,.122,'cinzel-800',.0095,.0022,align='CENTER',sp=1.03)
    text('TAP TO CHAT',SX1-.585,.790,.048,'cinzel-700',.006,.0012,sp=1.10)
    for x in(SX0+.42,SX1-.42):         # two small lamps above the board
        lathe([(1e-4,0),(.026,0),(.027,.003),(.022,.008),(1e-4,.0085)],'signbrass',A,M=T(x,YW,SZ1+.030)@Matrix.Rotation(math.pi/2,4,'X'),seg=24)
        G=[(x,YW-.006,SZ1+.030),(x,YW-.050,SZ1+.060),(x,YW-.105,SZ1+.088),(x,YW-.150,SZ1+.075),(x,YW-.165,SZ1+.045)];tube(G,.0058,'signbrass',A,seg=12);q=T(x,YW-.168,SZ1+.048,0,14,0)
        lathe([(.0070,.004),(.0110,0),(.0175,-.012),(.0330,-.050),(.0345,-.053),(.0325,-.052),(.0165,-.013),(1e-4,-.006)],'signbrass',A,M=q,seg=30,ang=50);lathe([(1e-4,-.046),(.0085,-.043),(.0120,-.034),(.0100,-.022),(1e-4,-.014)],'lampout',A,M=q,seg=16,ang=180)
