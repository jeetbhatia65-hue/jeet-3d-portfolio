# version 5: the front door (it opens onto the porch, as in the video), wine, sparkling wine on ice and spirits on the mini bar, snorkel set at the sea stairs
def tagp(Q,r,h,c,span=118,seg=16,mat='tags'):
    """a paper label round the front (+y side) of a bottle; r and h in metres"""
    V=[];F=[];UV=[];r,h=m(r),m(h)
    for j in(0,1):
        for i in range(seg+1): a=math.radians(90+span/2-span*i/seg);V.append((r*math.cos(a),r*math.sin(a),h*j));UV.append((1-i/seg,j))
    for i in range(seg): F.append((i,i+seg+1,i+seg+2,i+1))
    o=cuv(emit(V,F,mat,A,uv=UV,M=Q,ang=60),c);o['open']=1;return o
def L_(pr): return [(max(1e-4,m(a)),m(b)) for a,b in pr]
def bordeaux(Q,g,f,c):
    lathe(L_([(0,.014),(.024,.004),(.032,0),(.0365,.004),(.0375,.012),(.0375,.188),(.0368,.198),(.0335,.209),(.0270,.219),(.0195,.228),(.0162,.238),(.0150,.250)]),g,A,M=Q,seg=40,ang=70);lathe(L_([(.0151,.236),(.0156,.2365),(.0150,.262),(.0150,.284),(.0161,.2845),(.0161,.292),(.0152,.2925),(.0152,.300),(0,.3003)]),f,A,M=Q,seg=30);tagp(Q@T(0,0,m(.058)),.0379,.088,c)
def flute_(Q,g,f,c): # sloping shoulders
    lathe(L_([(0,.014),(.024,.004),(.032,0),(.0370,.004),(.0382,.012),(.0382,.148),(.0372,.164),(.0338,.184),(.0280,.205),(.0215,.225),(.0172,.242),(.0152,.258)]),g,A,M=Q,seg=40,ang=70);lathe(L_([(.0153,.246),(.0158,.2465),(.0151,.266),(.0150,.284),(.0161,.2845),(.0161,.292),(.0152,.2925),(.0152,.300),(0,.3003)]),f,A,M=Q,seg=30);tagp(Q@T(0,0,m(.045)),.0386,.088,c)
with N('bar5','bed',0):
    ZC=.68;ZT=1.135
    bordeaux(T(-1.128,.735,ZC,-4),'redwine','foilred',0);flute_(T(-1.048,.800,ZC,6),'whitewine','foilgreen',1)
    # stainless bucket with ice and a bottle
    B0=T(-.938,.745,ZC);lathe(L_([(0,.003),(.060,.003),(.066,0),(.0695,.004),(.0705,.010),(.0720,.060),(.0785,.130),(.0850,.176),(.0885,.1765),(.0900,.1795),(.0885,.1825),(.0850,.1825),(.0830,.1790),(.0765,.130),(.0700,.060),(.0660,.012),(0,.010)]),'polished',A,M=B0,seg=56,ang=45)
    lathe(L_([(.0722,.062),(.0733,.0635),(.0736,.0655),(.0737,.067),(.0726,.0685)]),'polished',A,M=B0,seg=56)
    for s in(-1,1): tube([(s*m(.083+.017*math.sin(t)),m(.022)*math.cos(t),m(.150)-m(.020)*math.sin(t)*.55) for t in np.linspace(0,math.pi,12)],m(.0036),'polished',A,seg=10);[lathe(L_([(0,0),(.007,0),(.007,.003),(0,.0035)]),'polished',A,M=B0@T(0,0,m(.150))@Matrix.Translation((s*m(.0800),k*m(.022),0))@Matrix.Rotation(s*math.pi/2,4,'Y'),seg=12) for k in(-1,1)]
    for o in OBJ[-6:]:
        if len(o.data.vertices)>80: pass
    # (handles are built round the origin: move them to the bucket)
    for o in [q for q in OBJ if q.data.materials[0].name=='polished' and max(abs(v.co.x) for v in q.data.vertices)<.16 and max(abs(v.co.y) for v in q.data.vertices)<.10 and max(v.co.z for v in q.data.vertices)<.35 and q in OBJ[-8:]]: o.data.transform(Matrix.Translation((-.938*S,.745*S,ZC*S)))
    rg=np.random.default_rng(3)
    for k in range(34):
        a=rg.uniform(0,6.283);r=.066*math.sqrt(rg.uniform(0,1));z=.150+rg.uniform(-.012,.020)*(1-r/.09);q=rg.uniform(.010,.0135);box(-m(q),m(q),-m(q),m(q),-m(q),m(q),'ice5',A,b=.0035,M=B0@T(m(r*math.cos(a)),m(r*math.sin(a)),m(z),rg.uniform(0,90),rg.uniform(-40,40),rg.uniform(-40,40)))
    BQ=B0@T(m(.012),m(-.010),m(.046))@Matrix.Rotation(math.radians(-13),4,'Y')@Matrix.Rotation(math.radians(7),4,'X')
    lathe(L_([(0,.016),(.026,.004),(.036,0),(.0420,.005),(.0435,.014),(.0435,.130),(.0425,.150),(.0385,.172),(.0315,.194),(.0245,.214)]),'brutglass',A,M=BQ,seg=40,ang=70);lathe(L_([(.0300,.198),(.0252,.2135),(.0196,.232),(.0168,.250),(.0160,.268),(.0168,.2685),(.0176,.276),(.0168,.282),(.0162,.283),(.0172,.290),(.0176,.300),(.0150,.3075),(.0090,.3105),(0,.3110)]),'foil',A,M=BQ,seg=32,ang=50);tagp(BQ@T(0,0,m(.098)),.0439,.062,2,span=128)
    # spirits on the shelf above
    G=T(-.620,.655,ZT,5);lathe(L_([(0,.006),(.030,0),(.0385,.003),(.0405,.010),(.0405,.128),(.0395,.140),(.0330,.152),(.0205,.160),(.0170,.166),(.0165,.186)]),'gin',A,M=G,seg=40,ang=60);lathe(L_([(.0166,.184),(.0205,.1845),(.0205,.190),(.0195,.191),(.0195,.212),(.0180,.214),(0,.2142)]),'cork',A,M=G,seg=26);tagp(G@T(0,0,m(.034)),.0409,.076,3)
    G=T(-.735,.665,ZT,-5);lathe(L_([(0,.006),(.034,0),(.0430,.004),(.0450,.012),(.0450,.092),(.0430,.112),(.0350,.130),(.0230,.144),(.0175,.154),(.0165,.186)]),'rum',A,M=G,seg=40,ang=60);lathe(L_([(.0166,.184),(.0205,.1845),(.0205,.190),(.0190,.191),(.0190,.210),(.0170,.213),(0,.2135)]),'dark',A,M=G,seg=26);tagp(G@T(0,0,m(.020)),.0454,.070,4)
    # two tumblers beside them
    for x,y in((-.865,.66),(-.945,.60)): lathe(L_([(0,.010),(.026,.008),(.030,0),(.0325,.002),(.0375,.088),(.0362,.0885),(.0318,.014),(0,.013)]),'lagoonglass',A,M=T(x,y,ZT),seg=30)
def doorleaf(node,MD,pose):
    with N(node,'out',pose):
        box(-.21,.42,.315,.35,.01,1.64,'dark',A,b=.003,M=MD,grain=2)
        for k in range(6):          # shallow boards with fine grooves, alternately long and short, on both faces
            z0=.030+k*.2675;x0=-.165 if k%2 else -.135
            for y0,y1 in((.3115,.3165),(.3485,.3535)): box(x0,.402,y0,y1,z0,z0+.262,'dark',A,b=.0022,M=MD,grain=0)
        # inside: plate, black reader above, lever, thumb turn; outside: the same reader and lever
        for s,y in((1,.350),(-1,.315)):
            q=lambda a:y+s*m(a);X0,X1=-.2035,-.1435
            box(X0,X1,*sorted((q(.0),q(.010))),.600,.760,'chrome',A,b=.004,M=MD);box(X0+.002,X1-.002,*sorted((q(.0),q(.030))),.752,.872,'blackplastic',A,b=.008,M=MD);box(X0+.013,X1-.013,*sorted((q(.030),q(.0312))),.795,.833,'lens',A,b=.0006,M=MD)
            cyl(MD@Vector((-.1735,q(.008),.705)),MD@Vector((-.1735,q(.052),.705)),m(.0095),'chrome',A,seg=20);tube([MD@Vector(p) for p in((-.1735,q(.052),.705),(-.160,q(.054),.705),(-.110,q(.054),.7045),(-.0755,q(.052),.7035))],m(.0088),'chrome',A,seg=14);lathe([(1e-4,0),(m(.0088),0),(m(.0070),m(.004)),(1e-4,m(.0052))],'chrome',A,M=MD@T(-.0755,q(.052),.7035)@Matrix.Rotation(math.pi/2,4,'Y'),seg=14)
        box(-.2125,-.2095,.3215,.3435,.60,.80,'chrome',A,b=.0006,M=MD)                    # lock plate on the edge
        lathe([(1e-4,0),(m(.011),0),(m(.011),m(.003)),(m(.006),m(.0035)),(1e-4,m(.002))],'chrome',A,M=MD@T(.105,.3537,1.13)@Matrix.Rotation(-math.pi/2,4,'X'),seg=18)          # spy hole
        # the plan, in a slim frame
        X0,X1,Z0,Z1=-.045,.275,1.245,1.402;Y=.3548;box(X0-.004,X1+.004,.3535,Y,Z0-.004,Z1+.004,'chrome',A,b=.0008,M=MD)
        o=emit([(X0,Y+.0006,Z0),(X1,Y+.0006,Z0),(X1,Y+.0006,Z1),(X0,Y+.0006,Z1)],[(0,3,2,1)],'tags',A,uv=[(1,0),(0,0),(0,1),(1,1)],M=MD,smooth=False);L=o.data.uv_layers['UVMap'];a=np.empty(len(o.data.loops)*2,np.float32);L.data.foreach_get('uv',a);a=a.reshape(-1,2);a[:,0]=.004+a[:,0]*.492;a[:,1]=1-(2+1-a[:,1])/4;a[:,1]=.25+(a[:,1]-.25)*1.;L.data.foreach_set('uv',a.ravel());o['open']=1
        for z in(.17,.83,1.47): cyl(MD@Vector((.4265,.3105,z)),MD@Vector((.4265,.3105,z+.072)),m(.0065),'steel',A,seg=12)
doorleaf('entry',T(.43,.33,0,rz=90)@T(-.43,-.33,0),0);doorleaf('entryS',Matrix.Identity(4),5)
with N('snork','out',0): # two fins and a mask on hooks under the rail
    XR=4.893;ZR=.585
    for x,y,z in((XR,6.60,ZR),(XR,6.78,ZR),(XR,6.97,ZR+.01)): tube([(x+.004,y,z+.035),(x-.018,y,z+.030),(x-.026,y,z+.006),(x-.034,y,z+.012)],m(.0035),'chrome',A,seg=10)
    def fin(y,mir):
        F=T(XR-.022,y,ZR+.006)
        def blade(u,v): # u across, v along
            t=v;w=.052+.052*min(1,t*1.5)-.012*max(0,t-.82)/.18;x=.010*math.sin(math.pi*t*.9)+.018*t*t;return(-m(x+.004*math.cos((u-.5)*math.pi*5)*(.5+.5*t)*.5),m((u-.5)*2*w),-m(.165+t*.40+.018*math.sin(u*math.pi)*(t>.96)))
        o=grid(lambda u,v:blade(u,v),14,16,'swimfin',A,M=F,ang=60);o['open']=1;o=grid(lambda u,v:tuple(c-(m(.0055) if i==0 else 0) for i,c in enumerate(blade(1-u,v))),14,16,'swimfin',A,M=F,ang=60);o['open']=1
        for u in(0,1): tube([tuple(F@Vector(tuple(c-(m(.0028) if i==0 else 0) for i,c in enumerate(blade(u,v))))) for v in np.linspace(0,1,9)],m(.0068),'finblack',A,seg=8)
        # the shoe
        P=[];
        for t in np.linspace(0,1,9): w=.047+.006*math.sin(math.pi*t);d=.020+.026*(1-t)**.7;P.append((t,w,d))
        def shoe(u,v):
            i=min(7,int(v*8));f=v*8-i;w=P[i][1]*(1-f)+P[i+1][1]*f;d=P[i][2]*(1-f)+P[i+1][2]*f;a=u*2*math.pi;return(-m(.010+d*.5+d*.5*math.cos(a)),m(w*math.sin(a)),-m(.030+.165*v))
        o=grid(shoe,20,8,'finblack',A,M=F,ang=60);o['open']=1
        tube([tuple(F@Vector((-m(.022+.012*math.cos(a)),m(.047*math.sin(a)),-m(.030-.034*max(0,math.cos(a*.5)))))) for a in np.linspace(-math.pi*.98,math.pi*.98,21)],m(.0045),'finblack',A,seg=8)
    fin(6.60,1);fin(6.78,-1)
    K=T(XR-.030,6.97,ZR-.073)
    def rr(w,h,r,x,n=6):
        L=[]
        for sx,sz,a0 in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
            for i in range(n+1): a=math.radians(a0+90*i/n);L.append((x,m(sx*(w-r)+r*math.cos(a)),m(sz*(h-r)+r*math.sin(a))))
        return L
    R=[rr(.080,.048,.030,0),rr(.084,.052,.032,-m(.006)),rr(.082,.050,.032,-m(.016)),rr(.075,.044,.028,-m(.017))];n=len(R[0]);V=[p for r in R for p in r];Fc=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(3) for i in range(n)];emit(V,Fc,'finblack',A,M=K,ang=50)['open']=1
    for s in(-1,1):
        q=rr(.0335,.040,.020,-m(.0135));q=[(p[0],p[1]+s*m(.0375),p[2]) for p in q];emit(q,[tuple(range(len(q)))[::-1]],'lens',A,M=K,smooth=False)['open']=1
    box(-m(.018),-m(.002),-m(.006),m(.006),-m(.044),m(.010),'finblack',A,b=.003,M=K)
    tube([tuple(K@Vector((-m(.006),m(.082*math.sin(a)),m(.052+.065*max(0,math.cos(a)))-m(.05)*(abs(a)>1.35)))) for a in np.linspace(-1.5,1.5,19)],m(.0060),'finblack',A,seg=8)
    SN=[(-.012,.105,.115),(-.012,.107,.02),(-.012,.104,-.09),(-.013,.092,-.135),(-.016,.066,-.158),(-.020,.040,-.150)];tube([tuple(K@Vector(tuple(m(c) for c in p))) for p in SN],m(.0105),'finblack',A,seg=14);tube([tuple(K@Vector(tuple(m(c) for c in p))) for p in((-.012,.1045,.150),(-.012,.105,.108))],m(.0118),'snorkel',A,seg=14);box(-m(.034),-m(.016),m(.022),m(.044),-m(.166),-m(.140),'finblack',A,b=.006,M=K)

WCD=T(2.055,.405,0,rz=-74)@T(-2.06,.016,0)
with N('wcdoor','bath',0):               # hinges and square pull of the frosted door, like the shower door
    for z in(.26,1.30):
        for s in(-.0215,-.0105): box(2.064,2.112,s-.003,s+.003,z-.034,z+.034,'polished',A,b=.0015,M=WCD)
    for s in(-1,1):
        Y=lambda d:-.016+s*(.004+d);Q=lambda x,d:WCD@Vector((x,Y(d),.66))
        tube(arc(Q(2.665,.001),Q(2.665,.048),Q(2.59,.048),.012)[:-1]+arc(Q(2.59,.048),Q(2.515,.048),Q(2.515,.001),.012),m(.0085),'polished',A,seg=14)
        for x in(2.665,2.515): lathe([(1e-4,0),(m(.015),0),(m(.015),m(.004)),(1e-4,m(.0045))],'polished',A,M=WCD@T(x,Y(0),.66)@Matrix.Rotation(-s*math.pi/2,4,'X'),seg=20)
