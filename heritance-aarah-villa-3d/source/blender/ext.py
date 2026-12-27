from kit import *
X,Y='ext','extf'
# ---------- outer skins
def sid(*r,g=None,m='siding',**k): return wall(*r,m,X,grain=g if g is not None else (0 if r[1]-r[0]>r[3]-r[2] else 1),**k)
# bath block front (y=-1.33) with 2 windows
yf=(-1.36,-1.32)
for r in((.92,1.29,-.42,2.32),(1.78,2.82,-.42,2.32),(3.31,3.76,-.42,2.32),(1.29,1.78,-.42,1.63),(1.29,1.78,2.05,2.32),(2.82,3.31,-.42,1.63),(2.82,3.31,2.05,2.32)): sid(r[0],r[1],*yf,r[2],r[3])
sid(.88,.92,-1.36,.33,-.42,2.32);COL.append([.86*S,.95*S,-1.36*S,.43*S])
for r in((-1.36,.68,-.42,2.32),(2.08,2.46,-.42,2.32),(.68,2.08,-.42,.47),(.68,2.08,1.92,2.32)): sid(3.74,3.78,*r)
sid(3.56,4.97,2.44,2.49,-.2,1.45,col=True);sid(3.505,3.78,2.40,2.468,1.6,2.32)
sid(3.78,4.97,2.40,2.44,-.2,1.45)
# white outer walls of bedroom
for r in((2.14,2.20,3.92,5.17,0,2.16),(-1.77,-.24,.29,.33,0,2.4),(.43,.92,.29,.33,0,2.4),(-.24,.43,.29,.33,1.66,2.4),(-2.38,-2.36,2.2,4.16,-.1,1.58),(-1.80,-1.77,.29,2.23,-.1,2.2),(-1.80,-1.77,4.14,5.17,-.1,2.2),(-1.8,-1.2,5.17,5.2,0,2.2),(1.36,2.20,5.17,5.2,0,2.16),(-1.2,1.36,5.17,5.2,2.05,2.4),(2.14,2.2,2.38,3.92,2.05,2.16)): wall(*r,'stucco',X)
box(2.20,2.215,4.71,4.75,0,2.3,'beam',X)
box(-.62,-.55,.245,.29,1.42,1.52,'bronze',X);box(-.612,-.558,.252,.286,1.4185,1.4205,'lampout',X,b=0);box(-.612,-.558,.252,.286,1.5195,1.5215,'lampout',X,b=0);cyl((-1.80,6,0),(-1.8,6,0.01),.001,'dark',X)
# outside alcove screen wall
sid(-2.50,-2.45,2.2,5.1,-.05,1.65)
# floor structure / skirts
sid(-1.8,.90,-1.10,-1.06,-.42,-.02);sid(-1.82,-1.78,-1.06,5.2,-.42,-.012);
wall(-1.78,3.74,-1.05,5.2,-.42,-.10,'dark',X);wall(-2.36,-1.78,2.2,5.2,-.42,-.10,'dark',X)
wall(-.80,.90,-.60,.33,1.70,1.74,'stucco',X)
# closet
for i in range(13):
    z=.0+i*.112
    for r in((-1.80,-.79,-1.06,-1.03),(-.82,-.79,-1.03,.29),(-1.80,-1.77,-1.03,.29)): box(*r,z,z+.103,'siding',X,b=.003)
box(-1.76,-.83,-1.0,.28,0,1.40,'black',X);box(-1.82,-.77,-1.08,.29,1.455,1.50,'siding',X);COL.append([-1.82*S,-.77*S,-1.08*S,.33*S])
# porch
wall(-.79,.92,-1.40,.33,-.05,0,'deck',X,grain=0)
wall(-.24,.43,.31,.40,-.05,.004,'deck',X,grain=0)
# decks
wall(-2.36,2.14,5.17,7.22,-.05,0,'deck',X,grain=0);wall(2.14,5.0,2.44,6.54,-.05,0,'deck',X,grain=0);wall(4.16,5.0,6.54,7.30,-.05,0,'deck',X,grain=0);wall(2.14,2.32,6.54,7.22,-.05,0,'deck',X,grain=0)
for r in((-2.38,2.34,7.20,7.25),(2.30,4.16,6.53,6.57),(4.16,5.02,7.28,7.33),(4.99,5.03,2.44,7.33),(2.30,2.34,6.56,7.22),(-2.40,-2.35,5.1,7.25)): box(*r,-.30,-.045,'siding',X)
for y in(5.6,6.6): beam((-2.3,y,-.18),(4.95,y,-.18),.12,.22,'beam',X)
# privacy screen by daybed
for i in range(13): box(-2.36,-2.32,5.10,7.12,.01+i*.127,.01+i*.127+.129,'sidingdark',X,b=.004)
COL.append([-2.4*S,-2.3*S,5.1*S,7.3*S])
# railing helper
RM='rail'
def rail(p,q,n,z0=0,z1=0,ends=(1,1)):
    p=Vector((*p,z0));q=Vector((*q,z1));up=Vector((0,0,1))
    beam(p+up*.63,q+up*.63,.075,.035,RM,X);beam(p+up*.10,q+up*.10,.045,.045,RM,X)
    for i in range(n+1):
        if (i==0 and not ends[0]) or (i==n and not ends[1]): continue
        c=p.lerp(q,i/n);beam(c-up*.12,c+up*.62,.045,.055,RM,X)
rail((-2.30,7.13),(2.28,7.13),6);rail((2.28,7.13),(2.28,6.52),1,ends=(0,1));rail((2.28,6.52),(4.16,6.52),3,ends=(0,1));rail((4.16,7.26),(4.93,7.26),1);rail((4.93,7.26),(4.93,5.84),2,ends=(0,0))
COL+=[[-2.4*S,2.2*S,7.06*S,7.3*S],[2.22*S,2.36*S,6.48*S,7.2*S],[2.24*S,4.2*S,6.48*S,6.58*S],[4.1*S,5.05*S,7.2*S,7.36*S],[4.88*S,5.05*S,2.4*S,7.35*S],[4.12*S,4.2*S,6.5*S,7.3*S]]
# stairs down to lagoon (toward -x)
for i in range(9):
    x=4.06-i*.20;z=-.16-i*.17;box(x-.10,x+.10,6.60,7.22,z-.025,z,'deck',X,b=.003,grain=1)
for y in(6.60,7.25): beam((4.16,y,-.10),(2.36,y,-1.63),.04,.13,'rail',X)
beam((4.16,7.26,.63),(2.36,7.26,-.90),.07,.035,'rail',X);
for i in range(1,4): t=i/3.2;beam((4.16-1.8*t,7.26,-.2-1.53*t),(4.16-1.8*t,7.26,.62-1.53*t),.045,.05,'rail',X)
# fin fence
for i in range(17): 
    y=2.56+i*.196;box(-.011,.011,-.075,.075,-.12,1.41,'fin',X,b=.003,M=T(4.95,y,0,rz=-38),grain=2)
for z in(.05,.60,1.34): box(4.88,4.91,2.46,5.84,z,z+.05,'fin',X)
box(4.89,4.97,5.78,5.88,-.1,1.44,'fin',X)
# posts and roof timber
XC=.15
for x in(-1.35,1.65): box(x-.075,x+.075,6.93,7.08,0,2.62,'beam',X,b=.006,col=True);box(x+.075,x+.12,6.97,7.04,1.55,1.68,'bronze',X);box(x+.081,x+.114,6.976,7.034,1.5485,1.5505,'lampout',X,b=0);box(x+.081,x+.114,6.976,7.034,1.6795,1.6815,'lampout',X,b=0)
def roof(xc,hw,y0,y1,ze,zr,hip0=None,th=.16,m='thatch',under='aqua',sp=.40,uy0=None,uy1=None,yl=None,main=False,yl2=None):
    yl=yl or y1
    ry0=hip0 if hip0 is not None else y0
    def surf(dz,ins,mm,flip=False,yy0=y0,yy1=y1,r0=ry0):
        xl,xr=xc-hw+ins,xc+hw-ins;s=(zr-ze)/hw;zz=ze+s*ins+dz;Z=zr+dz
        L=[((xl,yy0,zz),(xl,yl,zz),(xc,yl,Z),(xc,r0,Z)) if yl2 is None else tuple((x,y,zz+(x-xl)*s) for x,y in((xl,yy0),(xl,yl),(.90,yl),(.90,yl2),(xc,yl2),(xc,yy0))),((xr,yy0,zz),(xr,yy1,zz),(xc,yy1,Z),(xc,r0,Z))]
        if hip0 is not None: L.append(((xl,yy0,zz),(xr,yy0,zz),(xc,r0,Z)))
        if main:
            XE=2.42;XL=-2.42;zl=ze+s*(XL-(xc-hw))+dz;zf=lambda x,y:min(zr,ze+(xc+hw-x)*(zr-ze)/hw,ze+(y-y0)*(zr-ze)/(r0-y0))+dz
            L[1]=tuple((x,y,zf(x,y)) for x,y in((XE,2.47),(XE,yy1),(xc,yy1),(xc,r0),(1.46,.95),(2.12,.95),(2.12,2.47)))
            L[0]=((XL,yy0+.10,zl),(XL,yy1,zl),(xc,yy1,Z),(xc,r0,Z))
            L[2]=tuple((x,y,zf(x,y)) for x,y in((XL,yy0),(.90,yy0),(1.46,.95),(xc,r0)))
        for k,f in enumerate(L):
            sl=math.hypot(hw,zr-ze)/hw
            uv=[(p[1]*S,(abs(p[0]-xc))*sl*S) for p in f] if k<2 else [(p[0]*S,p[1]*1.3*S) for p in f]
            o=k==0 or k==2
            if k==0:o=False
            if k==1:o=True
            if k==2:o=True
            fc=tuple(range(len(f)));
            emit(list(f),[fc if (o!=flip) else fc[::-1]],mm,X,uv=uv,smooth=False)
    surf(0,0,m);surf(-th,.03,under,True)
    s=(zr-ze)/hw
    # edges
    Y1=y1
    if main: ry0=hip0
    for sg in(-1,1):
        dd=.0;xe=xc+sg*hw;y1=yl if sg<0 else Y1;ya=2.47 if (main and sg>0) else y0
        xe0=xe;ze0=ze
        if main: xe=2.42 if sg>0 else -2.42;ze=ze+(hw-abs(xe-xc))*s
        wall(xe-.02,xe+.02,ya,y1,ze-th,ze+.01,m,X,grain=1)
        for y in((y1,) if hip0 is not None else (y0,y1)):
            f=[(xe,y,ze-th),(xc,y,zr-th),(xc,y,zr),(xe,y,ze)];emit(f,[(0,1,2,3) if (sg>0)==(y==y0) else (3,2,1,0)],m,X,uv=[(0,0),(4,0),(4,.2),(0,.2)],smooth=False)
        # rafters + eave plate
        a=ya+.05;b=y1-.08;n=round((b-a)/sp)
        for i in range(n+1):
            y=a+(b-a)*i/n;t1=1.0
            if hip0 is not None and y<ry0: t1=(y-y0)/(ry0-y0)
            if t1<.08 or (main and sg<0 and .2<y<5.2): continue
            if main and sg>0 and y<5.2: t1=(xe0-2.17)/hw
            beam((xe-sg*.07,y,ze-th+s*.07-.035),(xe0-sg*hw*t1,y,ze0-th+(zr-ze0)*t1-.035),.045,.085,'beam',X)
        ya=5.25 if (main and sg<0) else ya
        beam((xe-sg*.10,ya+.05,ze-th+s*.10-.05),(xe-sg*.10,y1-.05,ze-th+s*.10-.05),.05,.09,'beam',X);ze=ze0
    if hip0 is not None: wall(xc-hw,.90,y0-.02,y0+.02,ze-th,ze+.01,m,X,grain=0)
    beam((xc,ry0,zr-th-.06),(xc,Y1-.05,zr-th-.06),.06,.13,'beam',X)
roof(XC,2.65,-1.05,7.75,1.55,4.60,hip0=2.9,th=.085,main=True)
roof(2.32,2.32,-1.98,3.10,1.50,3.95,yl=-.98,yl2=.40)
# purlins + truss of the covered deck
zs=lambda x:4.60-.16-abs(x-XC)*(3.15/2.9)
for x in(-1.35,1.65): beam((x,5.2,2.68),(x,7.55,2.68),.10,.15,'beam',X)
beam((-1.4,7.0,2.62),(1.7,7.0,2.62),.09,.15,'beam',X);beam((XC,7.0,2.62),(XC,7.0,4.3),.09,.09,'beam',X)
for sg in(-1,1): beam((XC+sg*.0,7.0,2.75),(XC+sg*.95,7.0,3.30),.07,.08,'beam',X);beam((XC+sg*1.5,6.98,2.2),(XC+sg*1.5,5.9,2.65),.07,.09,'beam',X)
# gable walls
def gab(xc,hw,y,zb,zt,th=.04,m='stucco'):
    f=[(xc-hw,y-th/2,zb),(xc+hw,y-th/2,zb),(xc,y-th/2,zt)];g=[(a,y+th/2,c) for a,_,c in f];emit(f+g,[(0,1,2),(5,4,3),(0,3,4,1),(1,4,5,2),(2,5,3,0)],m,X,smooth=False)
gab(XC,1.90,5.15,2.36,4.40);gab(2.32,1.52,-1.33,2.30,3.78);_g=[(2.15,2.41,2.30),(3.82,2.41,2.30),(2.32,2.41,3.78),(2.15,2.41,3.62)];emit(_g+[(a,2.45,c) for a,_,c in _g],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],'stucco',X,smooth=False)
y=-1.42
for sg in(-1,1):
    beam((2.32+sg*1.45,y,2.17),(2.32+sg*.05,y,3.70),.07,.09,'beam',X);beam((2.32+sg*1.42,y,2.22),(2.32-sg*.62,y,3.10),.05,.08,'beam',X)
    beam((2.32+sg*1.62,-1.92,2.0),(2.32,-1.92,3.62),.06,.10,'beam',X)
    for z in(2.05,): beam((2.32+sg*1.52,-1.36,z),(2.32+sg*1.52,-1.95,z),.08,.10,'beam',X)
# piles
for x,y in((3.3,-.9),(1.5,-.9),(-1.4,-.8),(-1.4,2.2),(1.0,2.2),(3.3,1.9),(-1.4,5.4),(1.0,5.4),(3.3,4.3),(4.7,3.0),(4.7,5.6),(-1.4,6.9),(1.6,6.9),(4.7,7.0)): cyl((x,y,-3.4),(x,y,-.3),.088,'pile',X,seg=18)
# ------------ jetty (atlas ext)
J='jet'
wall(-.50,.62,-5.5,-1.40,-.045,-.004,'jetty',J,grain=0)
for x in(-.52,.62): box(x-.0,x+.03,-5.25,-1.40,-.16,.004,'jettyedge',J)
for y in(-2.4,-4.2):
    for x in(-.3,.42): cyl((x,y,-3.4),(x,y,-.05),.07,'pile',J,seg=14)
# main jetty strip S-curve
yc=lambda x:-6.02+3.0*math.sin(.06*x)
V=[];F=[];UV=[];n=120;d=0
for i in range(n+1):
    x=-45+90*i/n;dy=.18*math.cos(.06*x);k=math.hypot(1,dy);nx,ny=-dy/k,1/k
    if i:d+=math.dist((x,yc(x)),pr)
    pr=(x,yc(x))
    for w,z in((-.78,-.15),(-.78,0),(.78,0),(.78,-.15)): V.append((x+nx*w,yc(x)+ny*w,z));UV.append((w*S+(0 if abs(z)<.01 else .1),d*S))
for i in range(n):
    for j in range(3): a=i*4+j;F.append((a,a+4,a+5,a+1))
emit(V,F,'jetty',J,uv=UV,smooth=False)
for i in range(n+1):
    x=-45+90*i/n;dy=.18*math.cos(.06*x);k=math.hypot(1,dy)
    if i<n:
        x2=-45+90*(i+1)/n;dy2=.18*math.cos(.06*x2);k2=math.hypot(1,dy2)
        for w in(-.79,.79):
            if w>0 and -.6<x<.6: continue
            beam((x-dy/k*w,yc(x)+w/k,.02),(x2-dy2/k2*w,yc(x2)+w/k2,.02),.07,.05,'jettyedge',J,b=0,smooth=False)
    if i%4==0:
        for w in(-.55,.55): cyl((x-dy/k*w,yc(x)+w/k,-3.4),(x-dy/k*w,yc(x)+w/k,-.1),.08,'pile',J,seg=10)
# foot bowl
lathe([(1e-4,0),(.07,0),(.13,.06),(.175,.14),(.18,.17),(.165,.172),(.15,.13),(.10,.07),(1e-4,.06)],'conc',Y,M=T(.42,-4.85,0),seg=44);lathe([(1e-4,.14),(.153,.14)],'bowlwater','glass',M=T(.42,-4.85,0),seg=40);COL.append([.24*S,.6*S,-5.03*S,-4.67*S])
# ================= DECK FURNITURE
# daybed
box(-2.28,-1.17,5.12,6.80,.08,.15,'teak',Y,b=.005,grain=1);COL.append([-2.3*S,-1.14*S,5.1*S,6.82*S])
for x in(-2.24,-1.25):
    for y in(5.16,6.70): box(x,x+.06,y,y+.06,0,.10,'teak',Y)
for y in(5.12,6.77): box(-2.28,-1.60,y,y+.03,.12,.50,'teak',Y)
box(-2.30,-2.27,5.12,6.80,.12,.56,'teak',Y)
simbox('day','bluelinen',Y,(-1.70,5.96,.2575),(.96,.955,1))
for y in(5.27,6.65):
    lathe([(1e-4,0),(.075,.002),(.092,.02),(.094,.10),(.094,.52),(.092,.60),(.075,.618),(1e-4,.62)],'bluelinen',Y,M=T(-2.18,y,.465)@Matrix.Rotation(math.pi/2,4,'Y')@T(0,0,-.0),seg=30,ang=70)
for i,(y,m,w,x,ti,rz) in enumerate(((5.60,'bluewhite',.44,-2.15,70,0),(5.96,'bluewhite',.42,-2.16,74,0),(6.34,'bluewhite',.42,-2.15,70,-6),(5.72,'trellis',.40,-2.00,64,4),(6.13,'trellis',.36,-1.99,66,-5),(5.42,'tealinen2',.34,-1.90,60,28),(6.47,'tealinen2',.33,-1.95,62,-30))):
    spil(w,.33 if m!='trellis' else .30,.13,m,Y,T(x,y,.53 if m=='bluewhite' else .505,90+rz)@T(0,0,0,0,ti),seed=i*2.7+30,uvfit=(m=='trellis'))
# round table
tcx,tcy=1.17,6.42;R=.335
lathe([(R-.05,.505),(R-.004,.505),(R,.51),(R,.538),(R-.004,.542),(R-.052,.542),(R-.052,.505)],'teak',Y,M=T(tcx,tcy,0),seg=64)
ri=R-.028
beam((tcx-ri,tcy,.523),(tcx+ri,tcy,.523),.055,.034,'teak',Y);
for sg in(-1,1): beam((tcx,tcy+sg*.03,.523),(tcx,tcy+sg*ri,.523),.055,.034,'teak',Y)
for qx in(-1,1):
    for qy in(-1,1):
        for i in range(6):
            a=.030+.0545*(i+.5)
            if qx*qy>0:
                y=a;L=math.sqrt(max(0,ri*ri-(y+.0)**2))
                if L>.05: beam((tcx+qx*.032,tcy+qy*y,.523),(tcx+qx*L,tcy+qy*y,.5205),.052,.032,'teak',Y)
            else:
                x=a;L=math.sqrt(max(0,ri*ri-(x+.0)**2))
                if L>.05: beam((tcx+qx*x,tcy+qy*.032,.523),(tcx+qx*x,tcy+qy*L,.5205),.052,.032,'teak',Y)
for a in(0,1,2,3):
    c,s=math.cos(a*math.pi/2+.4),math.sin(a*math.pi/2+.4);beam((tcx+.20*c,tcy+.20*s,0),(tcx+.20*c,tcy+.20*s,.505),.05,.05,'teak',Y)
for a in(0,1):
    c,s=math.cos(a*math.pi/2+.4),math.sin(a*math.pi/2+.4);beam((tcx-.20*c,tcy-.20*s,.03),(tcx+.20*c,tcy+.20*s,.03),.05,.05,'teak',Y);beam((tcx-.20*c,tcy-.20*s,.48),(tcx+.20*c,tcy+.20*s,.48),.05,.04,'teak',Y)
box(tcx-.10,tcx-.01,tcy+.02,tcy+.11,.543,.565,'blackplastic',Y,b=.004,M=T(tcx,tcy,0,20)@T(-tcx,-tcy,0));COL.append([.87*S,1.47*S,6.12*S,6.72*S])
def dchair(cx,cy,rz):
    """woven dining chair: arms run into the front legs, curved leaning back with rolled edge"""
    M=T(cx,cy,0,rz);w=.197
    for sx in(-1,1):
        x=sx*w
        arm=arc((x*1.005,.232,.482),(x,-.192,.470),(x,-.182,.0),.045,6);n=len(arm);aw=[.050]*2+[.050-.012*k/(n-3) for k in range(n-2)];ah=[.024]*2+[.024+.012*k/(n-3) for k in range(n-2)]
        P=[];Wd=[];Hd=[]
        for k in range(n-1):
            m_=4 if (arm[k+1]-arm[k]).length>.08 else 1
            for q in range(m_): t=q/m_;P.append(arm[k].lerp(arm[k+1],t));Wd.append(aw[k]*(1-t)+aw[k+1]*t);Hd.append(ah[k]*(1-t)+ah[k+1]*t)
        P.append(arm[-1]+Vector((0,0,.022)));Wd.append(.036);Hd.append(.034)
        sweep([M@p for p in P],Wd,Hd,'rattan',Y,r=.009,side=M.to_3x3()@Vector((1,0,0)))
        leg=[(x*1.03,.262,.022),(x*1.0,.222,.18),(x*.99,.206,.32),(x*.99,.216,.42),(x*.985,.250,.56),(x*.975,.276,.640)]
        sweep([M@Vector(p) for p in leg],[.034,.036,.038,.036,.032,.026],[.032,.034,.036,.034,.028,.022],'rattan',Y,r=.009,side=M.to_3x3()@Vector((1,0,0)))
        for y,xx in((-.182,x),(.262,x*1.03)): cyl(M@Vector((xx,y,0)),M@Vector((xx,y,.024)),.0135,'silver',Y,seg=14)
    # seat frame with rounded skirt
    q=.178;sk=[(-q,-.186),(q,-.186),(q,.196),(-q,.196)]
    for a,b in((0,1),(1,2),(2,3),(3,0)): A,B_=Vector((*sk[a],.292)),Vector((*sk[b],.292));sweep([M@(A.lerp(B_,t/4)) for t in range(5)],.066,.026,'rattan',Y,r=.008,side=(0,0,1))
    grid(lambda u,v:((u-.5)*2*q,-.18+.37*v,.312,(u-.5)*2*q*S,v*.37*S),6,6,'rattan',Y,M=M)
    def bk(u,v,o=0):
        a=2*u-1;b=2*v-1;r_=max(1,(abs(a)**10+max(0,b)**10)**.1);x=a/r_*.202*(1-.03*v);z=.345+.318*(b/(r_ if b>0 else 1)*.5+.5)-.006*a*a*v;y=.206+.080*v**1.25+.030*(1-a*a)*(.55+.45*v)+o;return x,y,z,x*S,z*S
    grid(lambda u,v:bk(1-u,v,.013),22,16,'rattan',Y,M=M);grid(lambda u,v:bk(u,v,-.013),22,16,'rattan',Y,M=M)
    rim=[bk(0,k/10) for k in range(11)]+[bk(k/18,1) for k in range(1,19)]+[bk(1,1-k/10) for k in range(1,11)]+[bk(1-k/18,0) for k in range(1,18)]
    tube([M@Vector(p[:3]) for p in rim],.0140,'rattan',Y,seg=10,closed=True)
    soft(-.172,.172,-.186,.182,.312,.362,'seatgrey',Y,r=.020,puff=.010,wr=.003,M=M)
    c=M@Vector((0,0,0));COL.append([(c.x-.2)*S,(c.x+.2)*S,(c.y-.2)*S,(c.y+.2)*S])
dchair(.88,6.0,174);dchair(1.36,6.02,187)
# loungers
def lounger(x0,x1,yf):
    y0=yf-1.46;w=x1-x0;c=(x0+x1)/2
    for yy in(yf-.10,yf-1.25): box(x0,x1,yy-.05 if yy>yf-.2 else yy-.05,yy+.10 if yy>yf-.2 else yy+.05,0,.20,'rattan',Y,b=.006)
    box(x0,x1,yf-1.42,yf,.16,.235,'rattan',Y,b=.008)
    box(x0+.10,x0+.16,yf-.0,yf+.003,.07,.14,'black',Y,b=0)
    soft(x0+.005,x1-.005,yf-.94,yf-.01,.235,.285,'taupe',Y,r=.02,puff=.006,wr=.0015)
    M=T(c,yf-.94,.255)@Matrix.Rotation(math.radians(-38),4,'X')
    soft(-w/2+.005,w/2-.005,-.60,0,-.02,.03,'taupe',Y,r=.02,puff=.006,wr=.0015,M=M);box(-w/2,w/2,-.60,0,-.05,-.022,'rattan',Y,b=.006,M=M)
    COL.append([x0*S,x1*S,y0*S,yf*S])
    for s in(x0+.03,x1-.03): cyl((s-.012,yf-1.36,.08),(s+.012,yf-1.36,.08),.08,'blackplastic',Y,seg=24);cyl((s-.014,yf-1.36,.08),(s+.014,yf-1.36,.08),.055,'silver',Y,seg=20)
lounger(3.10,3.70,4.77);lounger(4.11,4.67,4.80)
box(3.76,4.05,3.25,3.55,0,.30,'rattan',Y,b=.008,col=True);box(4.50,4.84,2.55,2.89,0,.46,'rattan',Y,b=.008,col=True);box(4.48,4.86,2.53,2.91,.46,.485,'rattan',Y,b=.006)
# towel racks
for y0,y1,x,h in((4.02,4.56,2.58,.42),(4.10,4.64,2.44,.56)):
    for y in(y0,y1): beam((x,y,0),(x,y,h),.035,.035,'rail2',Y);beam((x-.14,y,.018),(x+.10,y,.018),.035,.03,'rail2',Y)
    beam((x,y0-.0175,h),(x,y1+.0175,h),.035,.035,'rail2',Y)
COL.append([2.2*S,2.68*S,4.0*S,4.66*S])
# life ring
M=T(4.85,5.80,.40)@Matrix.Rotation(math.radians(84),4,'Y')
V=[];F=[];UV=[]
for i in range(56):
    a=i/56*6.283
    for j in range(16):
        b=j/16*6.283;r=.205+.058*math.cos(b);V.append((r*math.cos(a),r*math.sin(a),.040*math.sin(b)));UV.append((a,b*.1))
        F.append((i*16+j,((i+1)%56)*16+j,((i+1)%56)*16+(j+1)%16,i*16+(j+1)%16))
emit(V,F,'ringred',Y,uv=UV,M=M,ang=80)
pts=[M@Vector(((.275+.012*math.sin(i*8/60*6.283*1.0))*math.cos(i/60*6.283),(.275+.012*math.sin(i*8/60*6.283))*math.sin(i/60*6.283),.0)) for i in range(60)];tube(pts,.006,'rope',Y,seg=8,closed=True)
for k in range(7): tube([M@Vector((.02+.15*math.cos(t/16*6.283)+.02,(-.035+k*.011)+(.045+.004*k)*math.sin(t/16*6.283),-.045-.006*(k%3))) for t in range(16)],.0055,'rope',Y,seg=6,closed=True)
