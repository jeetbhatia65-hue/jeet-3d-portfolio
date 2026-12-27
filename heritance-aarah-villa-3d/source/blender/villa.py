from kit import *
B,F_,H,X,Y='bed','furn','bath','ext','extf'   # atlases
P='plaster'
CT=2.30
# ================= BEDROOM SHELL =================
gx0,gx1,gy0,gy1=-.40,.55,3.82,4.28
for r in [(-1.65,2.02,1.0,gy0),(-1.65,gx0,gy0,gy1),(gx1,2.02,gy0,gy1),(-1.65,2.02,gy1,5.11),(-.39,.47,.38,1.0),(2.02,2.09,1.0,1.76),(-2.26,-1.65,2.35,4.02)]:
    wall(*r,-.07,0,'floor',B,grain=0)
for r in [(gx0,gx0+.03,gy0,gy1),(gx1-.03,gx1,gy0,gy1),(gx0+.03,gx1-.03,gy0,gy0+.03),(gx0+.03,gx1-.03,gy1-.03,gy1)]:
    box(*r,-.09,.004,'blackmetal',B,b=.002)
for r in [(gx0-.02,gx0,gy0,gy1),(gx1,gx1+.02,gy0,gy1),(gx0,gx1,gy0-.02,gy0),(gx0,gx1,gy1,gy1+.02)]: wall(*r,-.42,-.07,'dark',B)
wall(gx0+.03,gx1-.03,gy0+.03,gy1-.03,-.03,-.012,'glassfloor','glass')
# left wall
wall(-1.77,-1.65,.42,2.35,0,CT,P,B,col=True)
wall(-2.36,-2.28,2.23,4.14,0,1.62,P,B,col=True)
wall(-2.36,-1.77,2.23,2.35,0,1.72,P,B,col=True)
wall(-2.36,-1.65,4.02,4.14,0,.5,P,B)
wall(-2.36,-2.2,4.02,4.14,.5,1.71,P,B);wall(-1.74,-1.65,4.02,4.14,.5,1.71,P,B);COL.append([-2.4*S,-1.65*S,4.02*S,4.14*S])
wall(-2.23,-1.77,2.23,4.14,1.71,1.75,P,B);wall(-1.77,-1.65,2.35,4.14,1.71,CT,P,B)
wall(-1.77,-1.65,4.14,5.17,0,CT,P,B,col=True)
wall(-2.262,-2.25,2.352,4.018,.0,1.72,'swirl',B,grain=1)
wall(-2.248,-2.236,2.36,4.01,1.712,1.717,'warmlight',B)
# alcove window frame + roman shade
for r in [(-2.2,-2.165,.5,1.75),(-1.775,-1.74,.5,1.75)]: box(r[0],r[1],4.0,4.1,r[2],r[3],'frame',B)
for z in(.5,1.715): box(-2.2,-1.74,4.0,4.1,z,z+.035,'frame',B)
wall(-2.165,-1.775,4.05,4.056,.53,1.72,'glass','glass')
def roman(u,v):
    z=1.70-.58*v;d=0
    if v>.62: k=(v-.62)/.38;d=.05*abs(math.sin(k*math.pi*3))**.7+.012;z=1.70-.58*.62-(.58*.38)*(k-.06*math.sin(k*6*math.pi))
    return(-2.215+.49*u,3.985-.012-d-.004*nz(u*4,v*5,2),z,u*.49*S,v*.8)
grid(roman,24,40,'romancloth',B)
# ocean wall
wall(-1.77,-1.2,5.05,5.17,0,CT,P,B,col=True);wall(1.36,2.14,5.05,5.17,0,2.24,P,B,col=True);wall(-1.2,1.36,5.05,5.17,2.05,CT,P,B)
# right wall
wall(2.02,2.14,3.92,5.05,0,2.22,P,B,col=True);wall(2.02,2.14,1.76,2.38,0,CT,P,B,col=True);wall(2.02,2.14,2.38,3.92,2.05,2.22,P,B);wall(2.02,2.14,.9,1.76,2.0,CT,P,B)
# near wall & cabinets zone
wall(-1.65,2.14,.43,1.0,1.73,CT,P,B)
wall(.47,.58,.42,1.0,0,1.73,P,B,col=True);wall(1.84,2.14,.42,1.0,0,1.73,P,B,col=True);wall(-.41,-.39,.42,1.0,0,1.73,P,B,col=True)
wall(-1.77,-.24,.33,.43,0,CT,P,B,col=True);wall(.43,2.14,.33,.43,0,CT,P,B,col=True);wall(-.24,.43,.33,.43,1.66,CT,P,B)
# AC slot grille
wall(-1.65,2.02,.996,1.004,1.84,2.02,'white',B)
for i in range(11): box(-1.65,2.02,1.004,1.018,1.848+i*.0155,1.853+i*.0155,'white',B,b=0,smooth=False)
box(-.1,.6,1.018,1.022,1.85,2.015,'grille',B,b=0)
for i in range(12): box(-.09,.59,1.022,1.03,1.855+i*.0135,1.86+i*.0135,'white',B,b=0,smooth=False)
# cornice (stepped) all round
for k,(d,z0,z1) in enumerate([(.03,2.20,2.25),(.06,2.25,2.29),(.095,2.29,2.38),(.12,2.38,2.43)]):
    x0,x1,y0,y1=-1.65,2.02,1.0,5.05
    for r in [(x0,x0+d,y0,y1),(x1-d,x1,y0,y1),(x0+d,x1-d,y0,y0+d),(x0+d,x1-d,y1-d,y1)]: box(*r,z0,z1,'white',B,b=.004,off=False)
# hip ceiling
def hip(x0,x1,y0,y1,z0,zr,ry0,ry1,m,at,raf=None,sp=.42,rw=.045,rh=.075,ridge=True,drop=0):
    cx=(x0+x1)/2;A,B_,C,D=(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0);R0,R1=(cx,ry0,zr),(cx,ry1,zr)
    for f in [(A,B_,R0),(B_,C,R1,R0),(C,D,R1),(D,A,R0,R1)]:
        emit([f[i] for i in range(len(f))],[tuple(range(len(f)))[::-1]],m,at,smooth=False)
    if raf:
        o=Vector((0,0,-rh/2+.005))
        for a,b in [(A,R0),(B_,R0),(C,R1),(D,R1)]: beam(Vector(a)+o,Vector(b)+o,rw*1.25,rh*1.15,raf,at)
        beam(Vector(R0)+o,Vector(R1)+o,rw*1.4,rh*1.4,raf,at)
        # side rafters
        n=round((y1-y0)/sp)
        for i in range(1,n):
            y=y0+(y1-y0)*i/n
            t=1 if ry0<=y<=ry1 else ((y-y0)/(ry0-y0) if y<ry0 else (y1-y)/(y1-ry1))
            for xs in(x0,x1): beam(Vector((xs,y,z0))+o,Vector((xs+(cx-xs)*t,y,z0+(zr-z0)*t))+o,rw,rh,raf,at)
        n=round((x1-x0)/sp)
        for i in range(1,n):
            x=x0+(x1-x0)*i/n;t=1-abs(x-cx)/((x1-x0)/2)
            for ys,ry in((y0,ry0),(y1,ry1)): beam(Vector((x,ys,z0))+o,Vector((x,ys+(ry-ys)*t,z0+(zr-z0)*t))+o,rw,rh,raf,at)
        for r in [(x0,x0+.06,y0,y1),(x1-.06,x1,y0,y1),(x0,x1,y0,y0+.06),(x0,x1,y1-.06,y1)]: box(*r,z0-.02,z0+.05,raf,at)
hip(-1.60,1.97,1.05,5.0,2.405,4.02,2.75,3.3,'ceil',B,'beam')
# skirting
for r in [(-1.65,-1.635,1.0,2.35),(-1.65,-1.635,4.14,5.05),(-1.65,-1.2,5.035,5.05),(1.36,2.02,5.035,5.05),(2.005,2.02,3.92,5.05),(2.005,2.02,1.76,2.38),(-.39,-.375,.43,1.0),(.455,.47,.43,1.0),(-.41,-.39,.985,1.012),(.47,.58,1.0,1.012)]: box(*r,0,.078,'dark',B,b=.002)
# sliding panels
def panel(ax,a0,a1,pos,z0,z1,at,st=.065,tr=.07,br=.13,th=.035,m='frame',handle=None,mir=False,gl='glass'):
    def bx(a_,b_,z,w,mm=m,t=th,aa=at,**k):
        r=(a_,b_,pos-t/2,pos+t/2) if ax=='x' else (pos-t/2,pos+t/2,a_,b_)
        return box(*r,z,w,mm,aa,**k)
    bx(a0,a0+st,z0,z1);bx(a1-st,a1,z0,z1);bx(a0+st,a1-st,z0,z0+br);bx(a0+st,a1-st,z1-tr,z1)
    bx(a0+st,a1-st,z0+br,z1-tr,'mirror' if mir else gl,.008,'glass',b=0)
    if handle is not None:
        for s in(-1,1):
            h=handle;q=pos+s*(th/2+.002)
            r=(h-.013,h+.013,q-.003,q+.003) if ax=='x' else (q-.003,q+.003,h-.013,h+.013);box(*r,.72,.83,'chrome',at,b=.003)
def jamb(ax,a0,a1,p0,p1,z1,at,w=.05,m='frame',sill=True):
    def bx(a,b,z,zz):
        r=(a,b,p0,p1) if ax=='x' else (p0,p1,a,b);box(*r,z,zz,m,at)
    bx(a0,a0+w,0,z1);bx(a1-w,a1,0,z1);bx(a0,a1,z1-w,z1)
    if sill: bx(a0+w,a1-w,-.02,.012)
jamb('x',-1.2,1.36,5.03,5.19,2.06,B)
panel('x',-1.15,-.50,5.075,.012,2.01,B);panel('x',-.95,-.27,5.145,.012,2.01,B,handle=-.30)
panel('x',.62,1.31,5.075,.012,2.01,B);panel('x',.56,1.24,5.145,.012,2.01,B,handle=.60)
COL+=[[-1.15*S,-.27*S,5.03*S,5.19*S],[.56*S,1.31*S,5.03*S,5.19*S]]
jamb('y',2.38,3.92,2.00,2.16,2.06,B);panel('y',2.43,3.18,2.05,.012,2.01,B);panel('y',3.12,3.87,2.115,.012,2.01,B,handle=3.15);COL.append([2.0*S,2.16*S,2.38*S,3.92*S])
# bathroom opening + mirrored sliding door
jamb('y',1.0,1.76,2.0,2.16,2.0,B,w=.055,sill=False)
panel('y',1.72,2.42,1.975,.012,1.99,B,mir=True,st=.055,tr=.06,br=.06,handle=1.75);COL.append([1.94*S,2.02*S,1.72*S,2.42*S])
box(1.93,2.02,1.0,2.45,1.99,2.05,'frame',B)
# curtains : rail + drapes
def drp(name,x,y,rz,sx=1,m='curtain',flip=False,sy=1): sim(name,m,B,T(x,y,.008,rz),(sx,sy,1/1.33*1.33*(2.19*1.33/2.93)),flip=flip)
drp('curA',-1.62,4.95,0,1.0);drp('curB',.72,4.945,0,1.03);drp('curC',1.915,4.90,-90,1.0);drp('curD',1.915,2.70,-90,1.0)
curtain((-1.17,5.0),(-1.0,5.0),.01,2.2,'sheer',B,folds=4,amp=.03,seed=5);curtain((.60,5.0),(.78,5.0),.01,2.2,'sheer',B,folds=4,amp=.03,seed=6);curtain((1.975,3.80),(1.975,3.60),.01,2.2,'sheer',B,folds=4,amp=.025,seed=7)
for r in [(-1.63,1.98,4.935,4.965)]: box(*r,2.185,2.20,'white',B)
box(1.90,1.93,2.28,4.95,2.185,2.20,'white',B)
# wardrobe
def mosdoor(x0,x1,z0,z1,hx,y=1.0,at=B):
    box(x0+.003,x1-.003,y-.02,y+.012,z0,z1,'mosaic',at,b=.002,grain=0)
    if hx is not None: box(hx-.011,hx+.011,y+.010,y+.017,.60,.79,'brass',at,b=.002);box(hx-.005,hx+.005,y+.015,y+.019,.615,.775,'brassdark',at,b=0)
box(.58,1.86,.44,.975,0,1.73,'dark',B);
for r in[(.58,.615,0,1.73),(1.825,1.86,0,1.73),(.58,1.86,1.68,1.73)]: box(r[0],r[1],.97,1.018,r[2],r[3],'dark',B)
mosdoor(.615,1.0,.02,1.68,.97);mosdoor(1.0,1.42,.02,1.68,1.03);mosdoor(1.42,1.825,.02,1.68,1.45)
# minibar
for r in[(-1.65,-1.60,0,1.73),(-.455,-.41,0,1.73),(-1.60,-.455,1.67,1.73)]: box(r[0],r[1],.45,1.018,r[2],r[3],'dark',B)
box(-1.22,-1.18,.45,1.008,0,1.67,'dark',B);mosdoor(-1.60,-1.2,.02,1.67,-1.235)
box(-1.18,-.455,.44,.47,0,1.67,'oak',B)
for z in(.965,1.135,1.385): box(-1.18,-.455,.47,.80 if z<1.3 else .86,z-.022,z,'oak',B)
box(-1.18,-.455,.47,.97,.655,.68,'dark',B);box(-1.18,-.455,.47,.93,0,.655,'dark',B)
box(-.83,-.46,.93,.955,.08,.645,'dark',B,b=.004);box(-.73,-.58,.953,.962,.555,.585,'brass',B)
for i in range(4): box(-1.175,-.84,.93,.955,.08+i*.142,.215+i*.142,'dark',B,b=.004)
box(-1.15,-.48,.49,.80,1.663,1.668,'warmlight',B,b=0)
box(-1.12,-.50,.78,.79,1.128,1.112,'warmlight',B,b=0)
COL.append([-1.65*S,-.41*S,.4*S,1.02*S]);COL.append([.58*S,1.86*S,.4*S,1.02*S])
# entry door open outward, hinge right (0.42)
MD=T(.43,.33,0,rz=-97)@T(-.43,-.33,0)
box(-.21,.42,.315,.35,.01,1.64,'dark',X,b=.004,M=MD)
for i in range(6):
    for sy in(.309,.351): box(-.155,.30,sy,sy+.005,.12+i*.245,.335+i*.245,'dark',X,b=.004,M=MD)
box(-.19,-.125,.28,.315,.66,.86,'blackmetal',X,M=MD);box(-.19,-.05,.262,.275,.735,.75,'chrome',X,M=MD);box(-.18,-.14,.35,.36,.66,.86,'chrome',X,M=MD)
for r in[(-.26,-.21,0,1.68),(.42,.47,0,1.68)]: box(r[0],r[1],.31,.46,r[2],r[3],'frame',B)
box(-.26,.47,.31,.46,1.64,1.69,'frame',B)
box(-.385,-.375,.56,.86,.80,.87,'white',B);box(.455,.47,.70,.77,.80,.91,'red',B)
# switches
box(-1.65,-1.642,4.35,4.43,.80,.86,'white',B)
# ================= BEDROOM FURNITURE =================
# partition
box(-.87,1.09,2.16,2.285,.0,.71,'headb',F_,b=.004,off=False,grain=0,col=True)
box(-.87,1.09,2.15,2.295,.706,.72,'dark',F_)
# benches
for x0,x1 in((-.87,-.22),(.42,1.09)):
    box(x0,x1,1.72,2.16,.435,.50,'dark',F_,b=.004)
    ex=x0 if x0<-.5 else x1-.06;box(ex,ex+.06,1.72,2.16,0,.435,'dark',F_)
    for i in range(6):
        x=x0+.10+i*.083 if x0<-.5 else x1-.10-i*.083
        box(x-.005,x+.005,1.77,2.12,.499,.505,'brassdark',F_,b=.002)
    a,b=(x0+.06,x1) if x0<-.5 else (x0,x1-.06);box(a,b,1.80,2.16,.0,.115,'dark',F_)
COL.append([-.87*S,1.09*S,1.68*S,2.16*S])
# desk
box(-.22,.42,1.66,2.16,.505,.56,'dark',F_,b=.004)
for x in(-.22,.37): box(x,x+.05,1.66,2.16,0,.505,'dark',F_)
box(.12,.36,2.150,2.158,.60,.67,'blackplastic',F_)
for i in range(3): box(.135+i*.075,.195+i*.075,2.146,2.152,.612,.658,'blackmetal',F_,b=.003)
# notepad, folder
box(.03,.17,1.78,1.90,.56,.563,'paper',F_,b=0,M=T(.1,1.84,0,-8)@T(-.1,-1.84,0));box(.22,.40,1.92,2.08,.56,.578,'blackleather',F_,M=T(.3,2,0,6)@T(-.3,-2,0))
box(.235,.32,1.80,1.85,.56,.566,'paper',F_,b=0,M=T(.28,1.82,0,14)@T(-.28,-1.82,0))
# desk lamp
lathe([(1e-4,0),(.0185,0),(1e-4,.001)],'lampout',F_,M=T(.222,2.04,.858,0,0,198)@T(0,0,.03),seg=16)
lathe([(1e-4,0),(.052,0),(.054,.004),(.052,.012),(1e-4,.013)],'brass',F_,M=T(.08,2.04,.56),seg=40)
cyl((.08,2.04,.57),(.08,2.04,.845),.0055,'brass',F_);cyl((.04,2.04,.842),(.225,2.04,.842),.0055,'brass',F_)
lathe([(.022,0),(.040,.09),(.038,.09),(.02,.004)],'brass',F_,M=T(.222,2.04,.858,0,0,198),seg=32)
# basket + towelball
bx,by=-.05,2.03
for k in range(16):
    a=k/16*6.283;tube([(bx+.036*math.cos(a),by+.036*math.sin(a),.562),(bx+.045*math.cos(a+.25),by+.045*math.sin(a+.25),.63),(bx+.05*math.cos(a+.5),by+.05*math.sin(a+.5),.70)],.0028,'cane',F_,seg=6)
    tube([(bx+.036*math.cos(a),by+.036*math.sin(a),.562),(bx+.045*math.cos(a-.25),by+.045*math.sin(a-.25),.63),(bx+.05*math.cos(a-.5),by+.05*math.sin(a-.5),.70)],.0028,'cane',F_,seg=6)
for r,z in((.036,.564),(.045,.63),(.05,.70)): tube([(bx+r*math.cos(i/28*6.283),by+r*math.sin(i/28*6.283),z) for i in range(28)],.0045,'cane',F_,seg=6,closed=True)
soft(bx-.034,bx+.034,by-.034,by+.034,.57,.735,'bluecloth',F_,r=.03,wr=.012,wf=16)
# tissue box
box(.235,.31,2.05,2.125,.56,.63,'silver',F_,b=.004);grid(lambda u,v:(.272+(u-.5)*.06*(1-.3*v)+.006*math.sin(v*9),2.087+.012*math.sin(u*7+v*3),.63+.055*v*(1-.5*abs(u-.4))),8,8,'paper',F_)
# trash box under bench
wall(-.70,-.50,1.86,2.0,.115,.35,'blackplastic',F_)
# office chair
def shell(u,v):
    a=(u-.5)*2;w=.165*(1-.10*v**3)*(1-.06*(1-v)**4);x=a*w
    y=.055*(1-abs(a)**2.2)*1.0;y=-(.10*(1-a*a)) ;z=.40+.30*v
    z+=-.02*abs(a)**4*(v-.5)*2; y+=-.05*v*v+.02*v
    return x,y+.02,z,u*.45,v*.42
def chair(cx,cy,rz):
    M=T(cx,cy,0,rz)
    # back shell, double layer
    V=[];F=[];UV=[];n,m=20,16
    for s,(dy) in enumerate((0,.028)):
        for j in range(m+1):
            for i in range(n+1):
                u,v=i/n,j/m;a=(u-.5)*2;cr=1-.0
                w=.168*(1-.10*max(0,v-.6)/.4)*(1-.10*max(0,.25-v)/.25)
                rx=abs(a)**6;x=a*w;y=-.105*(1-abs(a)**2.4)-.035*v+dy*(1-abs(a)**8*.9);z=.50+.245*v-(.018*rx*(1 if v>.5 else -1))
                V.append((x,y,z));UV.append((x*S*1.5+.3,z*S*1.5))
        b=s*(n+1)*(m+1)
        for j in range(m):
            for i in range(n):
                q=b+j*(n+1)+i;f=(q,q+1,q+n+2,q+n+1);F.append(f if s==0 else f[::-1])
    k=(n+1)*(m+1)
    rim=[i for i in range(n+1)]+[(j+1)*(n+1)+n for j in range(m)]+[m*(n+1)+n-1-i for i in range(n)]+[(m-1-j)*(n+1) for j in range(m-1)]
    for i in range(len(rim)): p,q=rim[i],rim[(i+1)%len(rim)];F.append((q,p,p+k,q+k))
    emit(V,F,'leather',F_,uv=UV,M=M,ang=50)
    for a in(-.02,.02): pass
    tube([M@Vector((0,-.1405-.035*v+.0,0.505+.235*v)) for v in[i/8 for i in range(5)]],.002,'blackleather',F_,seg=6)
    soft(-.165,.165,-.07,.20,.345,.405,'leather',F_,r=.025,puff=.01,M=M);
    cyl(M@Vector((0,.05,.12)),M@Vector((0,.05,.33)),.017,'chrome',F_);cyl(M@Vector((0,.05,.10)),M@Vector((0,.05,.18)),.026,'silver',F_)
    for i in range(5):
        a=i/5*6.283+.35;c,s=math.cos(a),math.sin(a);p=M@Vector((.02*c,.05+.02*s,.115));q=M@Vector((.21*c,.05+.21*s,.06));beam(p,q,.03,.017,'silver',F_,b=.006)
        w=M@Vector((.21*c,.05+.21*s,.0));cyl(w+Vector((-.012*s,.012*c,.024)),w+Vector((.012*s,-.012*c,.024)),.023,'blackplastic',F_,seg=16);cyl(w+Vector((0,0,.03)),w+Vector((0,0,.06)),.008,'blackplastic',F_)
    spil(.30,.20,.09,'creamlinen',F_,M@T(0,.0,.60,0,78),seed=3)
chair(.10,1.44,0);COL.append([-.07*S,.27*S,1.32*S,1.66*S])
# night stands + lamps
for x0,x1,lx in((-.87,-.61,-.72),(.83,1.09,.97)):
    box(x0,x1,2.285,2.62,.215,.36,'dark',F_,b=.004);box(x0+.006,x1-.006,2.618,2.626,.225,.325,'dark',F_);COL.append([x0*S,x1*S,2.28*S,2.62*S])
    box(lx-.045,lx+.045,2.39,2.48,.36,.372,'brass',F_);box(lx-.014,lx+.014,2.43,2.442,.37,.735,'brass',F_)
    w=.052
    for r in((lx-w,lx-w+.003,2.385,2.485),(lx+w-.003,lx+w,2.385,2.485),(lx-w,lx+w,2.385,2.388),(lx-w,lx+w,2.482,2.485)): box(*r,.455,.70,'shade',F_,b=0)
    box(lx-.014,lx+.014,2.385,2.485,.725,.737,'brass',F_)
    s=.80 if lx>0 else -.60
    box(s+(.0 if lx>0 else -.02),s+(.12 if lx>0 else -.13),2.285,2.292,.50,.60,'blackplastic',F_)
    for i in range(2): cyl((s+(.03 if lx>0 else -.035)+(.0),2.29,.525+i*.05),(s+(.03 if lx>0 else -.035),2.298,.525+i*.05),.013,'blackmetal',F_)
box(.835,.885,2.40,2.50,.36,.375,'blackplastic',F_,b=.006);box(.84,.86,2.38,2.52,.375,.40,'blackplastic',F_,b=.007,M=T(.85,2.45,.39,0,0,0)@T(-.85,-2.45,-.39))
box(.86,1.0,2.555,2.585,.36,.37,'blackplastic',F_,b=.004)
box(-.68,-.60,2.285,2.294,.605,.655,'white',F_)
# bed
box(-.57,.78,2.285,3.72,.045,.165,'dark',F_,b=.005,grain=1);COL.append([-.6*S,.82*S,2.28*S,3.84*S])
simbox('bed','satin',F_,(.11,3.06,.2915),(.965,.985,1))
# folded sheet band and throw
def drape(y0,y1,zt,m,wr,ex=.012,edge=.0,seed=0,low=.20,uvm=1):
    x0,x1=-.60,.82;W=(x1-x0)+2*(zt-low);r=.05
    def fn(u,v):
        s=u*W-(zt-low);xx=x0+s
        sk=.012*nz(u*5,seed,0)
        y=y0+(y1-y0)*v+sk+.010*nz(u*9,v,seed)
        if s<0: x,z=x0-ex-.012*abs(nz(v*3,s*8,seed)),zt+s
        elif s>x1-x0: x,z=x1+ex+.012*abs(nz(v*3,s*8,seed+4)),zt-(s-(x1-x0))
        else: x,z=xx,zt+.012*(1-(2*(xx-.11)/1.42)**4)
        for (ex0,sg) in((x0,1),(x1,-1)):  # rounded shoulder
            d=(x-ex0)*sg
            if -.03<d<r and z>zt-r: k=1-max(0,d)/r;z-=r*(1-math.sqrt(max(0,1-k*k)))*(1 if d>=0 else 1)*.75 if d>=0 else 0
        w=wr*(nz(x*4+seed,y*7,z*4,1.2)+.5*nz(x*9,y*15+seed,z*6,1.2))+ex
        top=1 if (s>=0 and s<=x1-x0) else 0
        return (x,y,z+(w if top else 0),(s*S)*uvm,(y*S)*uvm)
    grid(fn,90,28,m,F_,ang=80)
sim('runner','velvet',F_,T(.11,3.36,.4350),(1.012,1,1))
for i,(px,s) in enumerate(((-.23,1),(.45,2))):
    spil(.63,.43,.20,'whitelinen',F_,T(px,2.378,.612,0,71),seed=s*3.1);spil(.63,.42,.21,'whitelinen',F_,T(px+.012*(-1)**i,2.545,.585,2-4*i,57),seed=s*5.7+1)
# navy rolled towels
for k,(y,z) in enumerate(((3.45,.486),(3.31,.484))):
    M=T(.60,y,z,rz=8+k*4)@Matrix.Rotation(math.pi/2,4,'Y')@T(0,0,-.16)
    lathe([(1e-4,.004),(.012,.0),(.022,.007),(.032,.001),(.043,.007),(.05,.004),(.054,.02),(.054,.30),(.05,.316),(.043,.313),(.03,.319),(1e-4,.314)],'navy',F_,M=M,seg=36,ang=60,sx=.95)
    lathe([(.0545,.0),(.0548,.018),(.0555,.0),(.05,-.001)],'gold',F_,M=M,seg=30)
# ---- sofa in alcove
box(-2.25,-1.50,2.36,4.01,.07,.13,'dark',F_,b=.005);COL.append([-2.26*S,-1.5*S,2.36*S,4.01*S])
for y in(2.40,3.93): box(-1.60,-1.55,y,y+.05,0,.08,'dark',F_)
box(-2.25,-1.54,2.355,2.39,.07,.52,'dark',F_);box(-2.25,-1.62,3.985,4.015,.07,.50,'dark',F_)
simbox('sofa','greylinen',F_,(-1.88,3.19,.245),(.95,.955,1))
soft(-2.22,-1.55,2.40,2.55,.355,.56,'greylinen',F_,r=.03,puff=.008,wr=.005);soft(-2.22,-1.60,3.83,3.98,.355,.56,'greylinen',F_,r=.03,puff=.008,wr=.005)
for i,(y,s) in enumerate(((2.75,1),(3.19,2),(3.62,3))): spil(.42,.32,.15,'greylinen2',F_,T(-2.145,y,.525,90,0,0)@T(0,0,0,0,72),seed=s*2.3)
for i,(y,s) in enumerate(((2.70,4),(3.02,5),(3.38,6),(3.68,7))): spil(.33,.27,.14,'creamlinen',F_,T(-2.03,y,.50,90+random.uniform(-6,6))@T(0,0,0,0,63),seed=s*2.3)
for i,(y,s) in enumerate(((2.88,8),(3.36,9))): spil(.42,.23,.13,'creamlinen',F_,T(-1.90,y,.465,90+random.uniform(-7,7))@T(0,0,0,0,55),seed=s*2.3)
# side table with fruit
tx,ty=-1.44,4.16
lathe([(1e-4,.40),(.135,.40),(.145,.405),(.145,.42),(.135,.425),(1e-4,.42)],'dark',F_,M=T(tx,ty,0),seg=40)
for i in range(3):
    a=i*2.094+.5;beam((tx+.10*math.cos(a),ty+.10*math.sin(a),.40),(tx+.10*math.cos(a+.6),ty+.10*math.sin(a+.6),0),.05,.02,'dark',F_)
lathe([(1e-4,.205),(.085,.205),(.085,.22),(1e-4,.22)],'dark',F_,M=T(tx,ty,0),seg=30)
lathe([(1e-4,.428),(.055,.428),(.085,.436),(.112,.452),(.1135,.4535),(.112,.4555),(.084,.4405),(.055,.4335),(1e-4,.4335)],'ceramic',F_,M=T(tx,ty,0),seg=48);COL.append([(tx-.1)*S,(tx+.1)*S,(ty-.1)*S,(ty+.1)*S])
FC=lambda c,r:(c/3+.004,r/2+.006,1/3-.008,1/2-.012)
scan('food_apple_01',900,'fruit',F_,T(tx+.030,ty+.034,.436,40,12,4),FC(0,0));scan('food_apple_01',900,'fruit',F_,T(tx-.050,ty+.012,.437,200,-9,16),FC(0,0),size=.082)
scan('food_pomegranate_01',900,'fruit',F_,T(tx+.004,ty-.030,.434,75,14,-6),FC(2,0),size=.088);scan('food_kiwi_01',600,'fruit',F_,T(tx+.066,ty-.018,.452,30,86,0),FC(1,1),size=.066)
scan('bananas',1500,'fruit',F_,T(tx-.012,ty+.012,.482,118,78,0),FC(1,0),part='bananas_c',size=.185)
for k,(dx,dy,dz,a) in enumerate(((-.030,-.066,.4405,10),(-.062,-.040,.444,120),(.030,-.076,.443,220),(.006,-.072,.470,300))): scan('food_lychee_01',420,'fruit',F_,T(tx+dx,ty+dy,dz,a,20*k,10),FC(0,1),size=.040)
scan('food_lime_01',500,'fruit',F_,T(tx+.058,ty+.004,.478,15,80,20),FC(2,1),size=.056)
# armchair
MA=T(-1.08,4.42,0,rz=-32)
def AB(*r,m='dark',**k): box(*r,m,F_,M=MA,**k)
for sx in(-.215,.185):
    AB(sx,sx+.03,-.24,-.205,0,.40);AB(sx,sx+.03,.20,.235,0,.44);AB(sx,sx+.03,-.24,.235,.385,.41);AB(sx,sx+.03,-.22,.22,.14,.175)
AB(-.19,.19,-.225,-.20,.14,.175);AB(-.19,.19,.20,.225,.14,.55);AB(-.215,.215,.205,.23,.53,.56)
soft(-.18,.18,-.235,.19,.175,.31,'greylinen',F_,r=.04,puff=.012,wr=.004,M=MA)
spil(.36,.30,.12,'tealinen',F_,MA@T(-.02,.145,.45,0,74),seed=11);spil(.27,.25,.12,'creamlinen',F_,MA@T(.03,.06,.42,4,68),seed=13);COL.append([-1.3*S,-.86*S,4.2*S,4.66*S])
# TV corner
MT=T(1.40,4.32,0,rz=-133+180)   # faces (-x,-y)
MT=T(1.42,4.34,0,rz=-46)
def TB(*r,m='dark',**k): box(*r,m,F_,M=MT,**k)
TB(-.42,.42,-.16,.14,.50,.525);TB(-.42,.42,-.16,.14,.28,.30);TB(-.42,-.395,-.16,.14,.30,.50);TB(.395,.42,-.16,.14,.30,.50);TB(-.12,-.10,-.15,.14,.30,.50);TB(.24,.26,-.15,.14,.30,.50);TB(-.40,.40,.12,.135,.30,.50)
TB(-.395,-.12,-.155,-.14,.305,.495);TB(.26,.395,-.155,-.14,.305,.495)
for x,y in((-.34,-.11),(.34,-.11),(-.34,.10),(.34,.10)): p=MT@Vector((x,y,.285));q=MT@Vector((x*1.12,y*1.25,0));cyl(q,p,.010,'dark',F_,r1=.019)
TB(-.05,.17,-.10,.02,.30,.405,m='speaker',b=.008);TB(-.045,.165,-.103,-.1,.305,.40,m='gold',b=0)
TB(-.12,.12,-.06,.06,.525,.535,m='blackplastic');TB(-.02,.02,-.01,.01,.53,.60,m='blackplastic')
TB(-.352,.352,-.012,.004,.583,.986,m='blackplastic',b=.003);TB(-.25,.25,.0,.026,.60,.86,m='blackplastic',b=.012)
emit([(-.346,-.0126,.594),(.346,-.0126,.594),(.346,-.0126,.980),(-.346,-.0126,.980)],[(0,1,2,3)],'tvscreen','glass',uv=[(0,0),(1,0),(1,1),(0,1)],M=MT);COL.append([1.05*S,2.0*S,3.95*S,5.0*S])
for r in((-1.655,-1.64,1.15,5.0),(2.03,2.045,1.15,2.3)): wall(r[0],r[1],r[2],r[3],2.302,2.304,'lampout',B)
# minibar items
def bottle(x,y,z,h,r,m,cap,at=F_,neck=.3): lathe([(1e-4,0),(r*.92,0),(r,.01*h),(r,h*.58),(r*.8,h*.68),(r*neck,h*.78),(r*neck,h*.95),(1e-4,h*.95)],m,at,M=T(x,y,z),seg=24);cyl((x,y,z+h*.90),(x,y,z+h),r*neck*1.15,cap,F_,seg=16)
for i,(x,c) in enumerate(((-.62,'white'),(-.70,'red'))): bottle(x,.63,1.135,.155,.024,'bottleglass',c,'glass',.35);cyl((x,.63,1.15),(x,.63,1.20),.0245,'paper',F_)
for x,y in((-.98,.72),(-.92,.63),(-.86,.72),(-.80,.63),(-1.04,.63)): lathe([(.024,0),(.023,.002),(.003,.004),(.003,.07),(.012,.078),(.026,.10),(.029,.125),(.025,.158)],'bottleglass','glass',M=T(x,y,.966),seg=22)
for x in(-.60,-.68): lathe([(1e-4,0),(.012,0),(.02,.035),(.018,.035),(1e-4,.005)],'white',F_,M=T(x,.66,.966),seg=20)
bottle(-1.09,.70,.68,.23,.029,'wine','red');cyl((-1.09,.70,.71),(-1.09,.70,.79),.0295,'paper',F_)
for x,y in((-1.02,.62),(-.95,.70)): bottle(x,y,.68,.245,.034,'bottleglass','white','glass',.38)
box(-.72,-.62,.60,.78,.68,.86,'blackplastic',F_,b=.012);cyl((-.67,.83,.68),(-.67,.83,.70),.045,'blackplastic',F_);box(-.69,-.65,.76,.84,.81,.85,'chrome',F_,b=.006);box(-.88,-.76,.66,.76,.68,.80,'blackleather',F_,b=.006)
lathe([(1e-4,0),(.042,0),(.045,.02),(.038,.12),(.03,.135),(1e-4,.14)],'blackmetal',F_,M=T(-.54,.66,.68),seg=28)
# ================= BATHROOM =================
HC=2.22
wall(2.09,3.60,-1.26,2.42,-.07,0,'btile',H,grain=0);wall(1.0,2.09,-1.26,.43,-.07,0,'btile',H,grain=0);wall(2.0,2.09,.43,1.0,-.07,0,'btile',H,grain=0)
wall(3.59,3.70,-1.26,.34,-.07,0,'btile',H,grain=0)
# +x wall : window portion proud, vanity recessed
for r in((.34,.68,0,HC),(2.08,2.42,0,HC),(.68,2.08,0,.47),(.68,2.08,1.92,HC)): wall(3.60,3.74,*r,P,H)
wall(3.70,3.74,-1.26,.34,0,HC,'trav',H,grain=1);COL.append([3.6*S,3.76*S,-1.3*S,2.45*S]);COL.append([3.18*S,3.7*S,-1.26*S,.34*S])
# -y wall
for r in((2.05,2.82,0,HC),(3.31,3.70,0,HC),(2.82,3.31,0,1.63),(2.82,3.31,2.05,HC)): wall(r[0],r[1],-1.32,-1.26,r[2],r[3],P,H)
for r in((.92,1.29,0,HC),(1.78,2.05,0,HC),(1.29,1.78,0,1.63),(1.29,1.78,2.05,HC)): wall(r[0],r[1],-1.32,-1.26,r[2],r[3],'stile',H,grain=0)
COL.append([.9*S,3.76*S,-1.34*S,-1.26*S])
for a,b in((2.82,3.31),(1.29,1.78)):
    for r in((a,a+.03,1.63,2.05),(b-.03,b,1.63,2.05),(a,b,1.63,1.66),(a,b,2.02,2.05)): box(r[0],r[1],-1.34,-1.245,r[2],r[3],'frame',H)
    wall(a+.03,b-.03,-1.30,-1.294,1.66,2.02,'glass','glass')
# shower / wc walls
wall(.92,1.0,-1.26,.43,0,HC,'stile',H,grain=1);wall(1.0,2.05,-.46,-.30,0,HC,'stile',H,grain=0,col=True);wall(1.0,2.05,.40,.43,0,HC,'stile',H,grain=0)
wall(1.0,1.012,-.99,-.74,0,1.02,'glassdark',H,grain=1);wall(1.0,1.012,-.99,-.74,1.02,HC,'glasslight',H,grain=1)
wall(1.0,1.14,-.30,.40,0,.93,'stile',H,grain=1);wall(1.0,1.145,-.30,.40,.93,.94,'btile',H)
wall(1.96,2.05,.43,.985,0,HC,P,H);COL.append([1.0*S,2.06*S,.40*S,1.0*S]);COL.append([.9*S,1.02*S,-1.26*S,.43*S])
wall(2.14,2.16,1.76,2.42,0,HC,P,H);wall(2.05,2.16,.9,1.76,2.0,HC,P,H);0
# deck wall
wall(3.52,3.74,2.32,2.46,0,HC,P,H);wall(2.14,3.6,2.34,2.44,2.0,HC,P,H);COL.append([2.62*S,3.76*S,2.30*S,2.46*S])
wall(.92,3.74,-1.32,.43,HC,HC+.06,P,H);wall(2.04,3.74,.43,2.46,HC,HC+.06,P,H)
# mosaic borders
def bord(x0,x1,y0,y1,w=.045):
    for r in((x0,x1,y0,y0+w),(x0,x1,y1-w,y1),(x0,x0+w,y0+w,y1-w),(x1-w,x1,y0+w,y1-w)): wall(*r,0,.002,'glassdark',H)
bord(1.10,1.98,-1.18,-.54);bord(1.2,1.98,-.24,.34)
for r in((2.05,3.2,-1.26,-1.245),(1.96+.09,2.065,.43,1.0),(2.16,2.175,1.76,2.34)): box(*r,0,.078,'dark',H,b=.002)
box(3.585,3.60,.34,2.32,0,.078,'dark',H,b=.002)
# window, blinds
for r in((.68,.72,.47,1.92),(2.04,2.08,.47,1.92),(.68,2.08,.47,.51),(.68,2.08,1.88,1.92)): box(3.61,3.72,r[0],r[1],r[2],r[3],'frame',H)
wall(3.66,3.666,.72,2.04,.51,1.88,'glass','glass')
def blind(ax,a0,a1,pos,z0,z1,at,tilt=28,sg=1):
    n=int((z1-z0)/.0365)
    for i in range(n):
        z=z0+.02+i*.0365;M=(T(pos,(a0+a1)/2,z)@Matrix.Rotation(math.radians(tilt*sg),4,'Y')) if ax=='y' else (T((a0+a1)/2,pos,z)@Matrix.Rotation(math.radians(-tilt*sg),4,'X'))
        L=(a1-a0)/2;r=(-.019,.019,-L,L) if ax=='y' else (-L,L,-.019,.019)
        box(*r,-.0012,.0012,'blind',at,b=0,M=M,smooth=False)
    k=5 if a1-a0>1 else 3
    for i in range(k):
        a=a0+.09+(a1-a0-.18)*i/(k-1)
        for s in(-.021,.021):
            r=(pos+s-.0008,pos+s+.0008,a-.013,a+.013) if ax=='y' else (a-.013,a+.013,pos+s-.0008,pos+s+.0008);box(*r,z0,z1,'tape',at,b=0,smooth=False)
    for z in(z0,z1): 
        r=(pos-.021,pos+.021,a0,a1) if ax=='y' else (a0,a1,pos-.021,pos+.021);box(*r,z-.008,z+.012,'blind',at)
blind('y',.66,2.06,3.565,.47,1.95,H,sg=1);blind('x',2.68,3.50,2.285,.02,1.98,H,sg=1)
jamb('x',2.14,3.55,2.34,2.44,2.0,H);panel('x',2.62,3.12,2.37,.012,1.95,H,handle=2.65);panel('x',2.98,3.50,2.415,.012,1.95,H)
# tub
def tub():
    cx,cy=3.06,1.35
    def ring(t,z,inn=0):  # t scale 0..1 from base to rim
        L=(.42+.22*t)-inn;W=(.165+.115*t)-inn;return [(cx+W*math.copysign(abs(math.cos(a))**.72,math.cos(a)),cy+L*math.copysign(abs(math.sin(a))**.72,math.sin(a)),z) for a in [k/64*2*math.pi for k in range(64)]]
    R=[]
    for k in range(13): t=k/12;R.append(ring(t**1.25,.422*t))
    R.append(ring(1.0,.430,.006));R.append(ring(1.0,.4325,.016));R.append(ring(1.0,.428,.026))
    for k in range(12): t=1-k/11;R.append(ring(.55+.45*t**.8-.25*(1-t),.085+.345*t**1.0,.032+.012*(1-t)))
    R.append(ring(-.25,.070,.09));R.append(ring(-1.3,.066,.02))
    V=[p for r in R for p in r];n=64;F=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(R)-1) for j in range(n)];F.append(tuple((len(R)-1)*n+j for j in range(n)))
    emit(V,F,'ceramicmatt',H,uv=[(p[1],p[2]) for p in V],ang=70);COL.append([2.82*S,3.6*S,.76*S,1.94*S])
tub()
cyl((3.06,1.35,.067),(3.06,1.35,.071),.018,'chrome',H)
# towel on tub
def ttw(u,v):
    s=v*.52;w=.125
    if s<.05: x,z=2.86-s*.0+ -.0,.45;x=2.85-s
    else: x=2.797+ (s-.05)*.23*.9;z=.448-(s-.05)*.62
    if s<.05: x=2.845-s*.95;z=.449
    return (x-.004,1.40+(u-.5)*2*w+.006*nz(u*4,v*5,2),z+.001*nz(u*6,v*6,1)+.0,u*.3,v*.6)
grid(lambda u,v:(2.830-.058*min(1,v/.12) if v<.12 else 2.766+(v-.12)*.094+.004*math.sin(u*9)*v,1.40+(u-.5)*.25*(1+.03*v),.440 if v<.10 else .440-(v-.10)*.33,u*.33,v*.45),16,24,'terry',H)
# tub filler
cyl((3.44,1.35,0),(3.44,1.35,.62),.011,'chrome',H);cyl((3.44,1.35,0),(3.44,1.35,.012),.035,'chrome',H);box(3.415,3.455,1.33,1.37,.58,.66,'chrome',H,b=.008);box(3.29,3.43,1.338,1.362,.625,.64,'chrome',H,b=.004);box(3.40,3.47,1.342,1.358,.665,.675,'chrome',H)
cyl((3.43,1.29,.44),(3.43,1.29,.62),.007,'chrome',H);tube([(3.44,1.33,.55),(3.42,1.30,.40),(3.42,1.27,.22),(3.43,1.26,.12),(3.43,1.27,.25),(3.43,1.29,.44)],.005,'chrome',H)
# stool + towels
box(3.06,3.42,.34,.66,.315,.345,'dark',H);
for y in(.37,.60): box(3.08,3.40,y,y+.03,0,.32,'dark',H)
box(3.22,3.26,.39,.61,.22,.25,'dark',H);COL.append([3.06*S,3.42*S,.34*S,.66*S])
for k,y in enumerate((.43,.545)):
    M=T(3.09,y,.402)@Matrix.Rotation(math.pi/2,4,'Y');lathe([(1e-4,.004),(.012,.0),(.022,.007),(.032,.001),(.043,.007),(.05,.004),(.055,.02),(.055,.29),(.05,.305),(1e-4,.30)],'terry',H,M=M,seg=36,ang=60)
# vanity
box(3.20,3.70,-1.245,.33,.52,.565,'dark',H,b=.004,grain=1);box(3.22,3.70,-1.245,.325,.25,.52,'dark',H,b=.003,grain=1)
for i in range(2):
    for j in range(2): box(3.205,3.225,-1.24+j*.785,-1.24+j*.785+.78,.255+i*.133,.255+i*.133+.125,'dark',H,b=.003,grain=1)
def basin(y):
    n=48;R=[]
    def ring(L,W,z): return [(3.45+W*math.copysign(abs(math.cos(a))**.8,math.cos(a)),y+L*math.copysign(abs(math.sin(a))**.8,math.sin(a)),z) for a in [k/n*2*math.pi for k in range(n)]]
    for L,W,z in((.095,.07,0),(.10,.075,.004),(.13,.10,.05),(.165,.125,.095),(.168,.128,.10),(.165,.125,.103),(.160,.120,.10),(.125,.09,.05),(.07,.05,.024),(.005,.004,.021)): R.append(ring(L,W,.565+z))
    V=[p for r in R for p in r];F=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(R)-1) for j in range(n)];emit(V,F,'ceramic',H,uv=[(0,0)]*len(V),ang=70)
    cyl((3.45,y,.587),(3.45,y,.59),.014,'chrome',H)
    fy=y+.0;cyl((3.63,fy,.565),(3.63,fy,.735),.012,'chrome',H);box(3.50,3.635,fy-.011,fy+.011,.705,.722,'chrome',H,b=.004);box(3.57,3.645,fy-.009,fy+.009,.742,.75,'chrome',H,b=.003)
basin(-.10);basin(-.80)
box(3.58,3.68,-.52,-.40,.565,.585,'dark',H);cyl((3.62,-.49,.585),(3.62,-.49,.65),.013,'ceramic',H);cyl((3.62,-.44,.585),(3.62,-.44,.63),.012,'cream',H);box(3.30,3.46,-.56,-.38,.565,.578,'dark',H);box(3.32,3.44,-.54,-.41,.578,.61,'terry',H,b=.012)
wall(3.685,3.70,-1.25,.33,.90,1.345,'mirror','glass');box(3.683,3.70,-1.255,.335,.893,.90,'chrome',H);box(3.683,3.70,-1.255,.335,1.345,1.35,'chrome',H)
for y in(-.10,-.80): cyl((3.64,y-.13,1.42),(3.64,y+.13,1.42),.022,'lampglass',H);cyl((3.64,y-.05,1.42),(3.64,y+.05,1.42),.024,'chrome',H);box(3.65,3.70,y-.03,y+.03,1.40,1.44,'chrome',H)
# magnifier mirror
tube([(3.69,.28,1.13),(3.55,.24,1.13),(3.44,.13,1.13)],.006,'chrome',H);
M=T(3.42,.12,1.17,rz=30)@Matrix.Rotation(math.pi/2,4,'Y');lathe([(1e-4,-.008),(.07,-.008),(.075,0),(.07,.008),(1e-4,.008)],'chrome',H,M=M,seg=36)
# hooks
box(3.575,3.60,.42,.46,1.40,1.44,'chrome',H)
# birds art
random.seed(21)
def bird(x,z,s,fl):
    y=-1.235;w=.105*s
    def wing(sg,ln,lift):
        V=[];n=10
        for i in range(n+1):
            t=i/n;px=x+sg*ln*t;pz=z+lift*math.sin(t*2.2)*.9-.012*s*t*t;th=.0105*s*(1-t)**.8*(1+.8*math.sin(t*3))+.0015
            for dz in(th*.9,-th*.55):
                for dy in(.0,.006): V.append((px,y+dy+.03*math.sin(t*2.4)*s,pz+dz))
        F=[]
        for i in range(n):
            a=i*4;b=a+4
            F+= [(a,b,b+1,a+1),(a+2,a+3,b+3,b+2),(a,a+2,b+2,b),(a+1,b+1,b+3,a+3)]
        emit(V,F,'blackmetal',H,smooth=False)
    wing(1,w*(1.15 if fl else .85),.042*s);wing(-1,w*(.85 if fl else 1.15),.050*s)
rows=[(1.415,3,.17),(1.365,4,.19),(1.31,5,.17),(1.255,5,.185),(1.20,4,.18),(1.145,3,.16)]
for z,n,sp in rows:
    for i in range(n): bird(2.865+(i-(n-1)/2)*sp+random.uniform(-.03,.03),z+random.uniform(-.012,.012),random.uniform(.95,1.25),random.random()<.5)
# bins
for x,y,at in((3.05,-1.12,H),(1.30,.30,H)): lathe([(1e-4,0),(.066,0),(.07,.01),(.075,.20),(.072,.20),(.066,.02),(1e-4,.015)],'blackplastic',at,M=T(x,y,0),seg=32);lathe([(.0755,.165),(.077,.17),(.077,.20),(.0755,.205)],'chrome',at,M=T(x,y,0),seg=32)
# bath mat
soft(2.14,2.62,-1.20,-.52,0,.014,'terry',H,r=.006,wr=.002)
# shower
wall(2.045,2.052,-1.26,-.98,0,1.50,'glass','glass');wall(2.10,2.62,-.445,-.437,.02,1.50,'glass','glass',M=T(2.05,-.49,0,rz=-66)@T(-2.10,.44,0))
cyl((2.05,-1.26,1.51),(2.05,-.46,1.51),.009,'chrome',H);cyl((2.05,-.98,.0),(2.05,-.98,1.51),.004,'chrome',H)
box(1.012,1.09,-1.02,-.71,.885,.915,'chrome',H);box(1.012,1.035,-1.0,-.73,.655,.675,'chrome',H)
box(1.03,1.05,-.90,-.84,.915,1.72,'mirrorchrome',H);box(1.05,1.36,-.88,-.86,1.71,1.73,'chrome',H);lathe([(1e-4,0),(.11,0),(.11,.012),(1e-4,.014)],'chrome',H,M=T(1.34,-.87,1.69),seg=40)
for i,(y,m) in enumerate(((-.945,'navybottle'),(-.87,'cream'),(-.80,'navybottle'))): box(1.03,1.075,y-.025,y+.025,.915,1.0,m,H,b=.006);cyl((1.05,y,1.0),(1.05,y,1.035),.012,'silver',H)
cyl((1.03,-.63,.98),(1.03,-.63,1.62),.007,'chrome',H);cyl((1.05,-.63,1.10),(1.09,-.63,1.13),.035,'chrome',H)
tube([(1.04,-.87,.88),(1.09,-.85,.60),(1.10,-.78,.42),(1.10,-.68,.40),(1.09,-.61,.62),(1.06,-.60,1.08)],.006,'chrome',H)
# toilet
def wc():
    cx,cy=1.14,.11;n=40;R=[]
    def ring(L,W,x0,z): return [(x0+L*(1+math.cos(a))*.5,cy+W*math.copysign(abs(math.sin(a))**.85,math.sin(a)),z) for a in [k/n*2*math.pi for k in range(n)]]
    for L,W,z in((.33,.10,0),(.33,.10,.03),(.36,.115,.17),(.40,.135,.27),(.41,.137,.295),(.40,.13,.305),(.33,.10,.30),(.26,.07,.20),(.1,.03,.12)): R.append(ring(L,W,cx+(0 if z<.297 and L>.3 else .05),z))
    V=[p for r in R for p in r];F=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(R)-1) for j in range(n)];emit(V,F,'ceramic',H,uv=[(0,0)]*len(V),ang=60)
    soft(cx+.005,cx+.03,cy-.13,cy+.13,.31,.66,'ceramic',H,r=.012,wr=0);COL.append([1.0*S,1.56*S,-.05*S,.27*S])
wc();box(1.14,1.148,.05,.17,.70,.78,'white',H)
box(1.62,1.67,.385,.40,.60,.63,'chrome',H);cyl((1.60,.345,.60),(1.69,.345,.60),.04,'paper',H);cyl((1.76,.35,.60),(1.76,.35,.70),.04,'paper',H);cyl((1.76,.35,.58),(1.76,.35,.76),.005,'chrome',H)
wall(2.06,2.74,-.02,-.012,.02,1.60,'frost','glass',M=T(2.055,.405,0,rz=-74)@T(-2.06,0.016,0))
# towel ladder leaning by the door
for y in(.60,.88): cyl((2.38,y,0),(2.085,y,1.62),.022,'beam',H,r1=.018)
for i in range(4): t=.22+i*.21;cyl((2.38-.295*t,.60,1.62*t),(2.38-.295*t,.88,1.62*t),.012,'beam',H)
def ltw(u,v):
    lx=lambda z:2.38-.295*z/1.62
    zt=1.062;y=.635+.21*u
    if v<.46: z=zt-(.46-v)*.95;x=lx(zt)-.022-.004*math.sin(u*9+v*5)
    elif v<.54: a=(v-.46)/.08*math.pi;z=zt+.012*math.sin(a);x=lx(zt)-.022*math.cos(a)
    else: z=zt-(v-.54)*1.18;x=lx(z)+.030+.006*math.sin(u*8+v*4)
    return x,y,z,u*.3,v*1.2
grid(ltw,14,44,'terry',H);COL.append([2.09*S,2.34*S,.56*S,.92*S])
box(2.16,2.17,1.90,2.12,.80,.87,'white',H)
