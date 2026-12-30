LATER=1
exec(open('/home/claude/life/sp6a.py').read())
# ================================================================= bigfin reef squid
def squid():
    M=Mesh();R=(0,512,512,256);L=.42
    K=crom([(-.205,.002,.002),(-.198,.010,.011),(-.165,.027,.030),(-.11,.040,.046),(-.03,.046,.053),(.035,.044,.050),(.060,.041,.046),(.064,.035,.040),(.070,.031,.036),(.095,.036,.044),(.115,.034,.041),(.130,.026,.031)],30);addtube(M,np.c_[K[:,0],0*K[:,0],0*K[:,0]],[(k[2],k[1]) for k in K],18,(0,0,.1,0),R,U=lambda u:np.stack([.01+.55*u[:,0],u[:,1]],1))
    n=26
    for s in(-1,1):      # the long fins that run round the body
        P=[];U=[];D=[]
        for i in range(n+1):
            k=i/n;x=-.203+.245*k;b=np.interp(x,K[:,0],K[:,2])*.93;w=.066*math.sin(math.pi*min(1,.05+.95*k))**.62
            for j in range(5): q=j/4;P.append((x-.012*q,.004*(1-q),s*(b+w*q)));U.append((.60+.38*k,.04+.40*q));D.append((k,q,.30,0))
        T=sheet(n,4);M.add(P,T,U,D,R);M.add(P,T[:,::-1],U,D,R)
    rg=np.random.default_rng(3)
    for i in range(8):    # arms held together in front, two longer ones below
        a=(i+.5)*math.pi/4;y0,z0=.017*math.sin(a),.020*math.cos(a);l=.105 if i not in(5,6) else .135;C=crom([(.120,y0,z0),(.150,y0*1.15,z0*1.2),(.120+l*.62,y0*.95-.004,z0*1.0),(.120+l,y0*.5-.010,z0*.5)],10);k=np.linspace(0,1,10);addtube(M,C,.0098*(1-k)**.8+.0012,7,lambda u,i=i:np.stack([0*u[:,0]+i/8,u[:,0]**1.3,0*u[:,0]+.20,0*u[:,0]],1),R,U=lambda u:np.stack([.60+.38*u[:,0],.52+.20*u[:,1]],1))
    for s in(-1,1):
        p,t,u=ball((.098,.006,s*.041),(.0175,.0170,.0115),14,9);M.add(p,t,np.stack([.68+(p[:,0]-.098)*4.4,.88-(p[:,1]-.006)*5.6],1),(0,0,.1,0),R,flip=lambda q,s=s:np.tile([.098,.006,s*.041],(len(q),1)))
    U,Vv=grid(256,512);up=ss(.42,.10,np.abs(Vv-.25));up=up*(Vv<.5)+ss(.9,1.0,Vv)*.3;r=mix(V3(222,224,214),V3(196,176,150),up*.8)      # pearly body, freckled back
    r=mix(r,V3(120,190,176),np.clip(nz(256,512,11,51)*.8,0,1)*.42);sp=ss(.55,.95,nz(256,512,1.55,52));r=mix(r,V3(122,58,44),sp*(.30+.60*up));r=mix(r,V3(92,44,40),ss(.75,1.,nz(256,512,2.4,53))*up*.7);r=mix(r,V3(168,226,214),np.exp(-((U-.42)/.035)**2)*.35*(U<.56))
    f=(U>.58)&(Vv<.48);r=np.where(f,mix(V3(224,228,220),V3(150,206,204),ss(.30,.44,Vv))*(.86+.16*np.sin(U*420)),r);r=np.where(f,mix(r,V3(120,64,52),sp*.35),r);g=(U>.58)&(Vv>.49)&(Vv<.75);r=np.where(g,mix(V3(210,190,170),V3(150,86,66),ss(.3,.9,nz(256,512,2.2,54))*.8),r)
    e=(U>.58)&(Vv>.75);d=np.hypot((U-.68)/.077,(Vv-.88)/.095);ey=mix(V3(214,224,216),V3(120,170,160),ss(.62,.95,d));ey=mix(ey,V3(8,10,12),ss(.60,.50,d));ey=mix(ey,V3(255,255,255),ss(.16,.08,np.hypot((U-.70)/.077,(Vv-.845)/.095)));r=np.where(e,ey,r);put(0,512,r);M.done('squi',L)
# ================================================================= red lionfish
def lion():
    M=Mesh();RB=(512,512,512,256);RF=(512,768,512,256);L=.34
    K=crom([(.170,-.004,.003,.003),(.160,-.002,.020,.014),(.135,.004,.038,.026),(.095,.010,.052,.036),(.045,.012,.058,.036),(-.010,.010,.053,.030),(-.060,.006,.040,.021),(-.100,.004,.027,.012),(-.125,.003,.021,.007),(-.138,.003,.020,.004)],34);addtube(M,np.c_[K[:,0],K[:,1],0*K[:,0]],[(k[3],k[2]) for k in K],18,(0,0,0,0),RB,U=lambda u:np.stack([.84*u[:,0],u[:,1]],1))
    for s in(-1,1):
        p,t,u=ball((.128,.022,s*.0235),(.0110,.0110,.0060),12,8);M.add(p,t,np.stack([.93+(p[:,0]-.128)*4.4,.86-(p[:,1]-.022)*8.6],1),(0,0,0,0),RB,flip=lambda q,s=s:np.tile([.128,.022,s*.0235],(len(q),1)))
        for x,y,dx,dy in((.150,.030,.020,.030),(.158,-.016,.022,-.022)): C=crom([(x,y,s*.010),(x+dx*.5,y+dy*.6,s*.020),(x+dx,y+dy,s*.026)],6);addtube(M,C,[.004,.0036,.003,.0024,.0016,.0006],6,(.3,.4,.2,0),RB,U=lambda u:np.stack([.2+.1*u[:,0],u[:,1]],1))
    def ray(base,tip,bend,w0,w1,n,ph,uv,kind=.4,both=True):      # a flat, pointed fin ray, slightly bent
        b,t,q=(np.array(v,float) for v in(base,tip,bend));C=crom([b,(b+t)/2+q,t],n);d=t-b;sd=np.cross(d,q if np.linalg.norm(q)>1e-6 else (0,0,1));sd/=np.linalg.norm(sd)+1e-9;P=[];U=[];D=[]
        for i,c in enumerate(C):
            k=i/(n-1);w=(w0+(w1-w0)*k)*(1 if k<.98 else .15)
            for j in(-1,0,1): P.append(c+sd*w*j);U.append((uv[0]+(uv[2])*k,uv[1]+uv[3]*(j+1)/2));D.append((ph,k**1.2,kind,0))
        T=sheet(n-1,2);M.add(P,T,U,D,RF);M.add(P,T[:,::-1],U,D,RF)
    top=lambda x:np.interp(-x,-K[:,0],K[:,1]+K[:,2])
    for i in range(13):
        k=i/12;x=.092-.150*k;h=.052+.070*math.sin(math.pi*(.20+.62*k));ray((x,top(x)-.006,0),(x-.030-.030*k,top(x)+h,(-1)**i*.012),(-.006,.004,0),.0055,.0020,7,i/13,(.02,.03,.40,.10))
    def fan(c,a0,a1,l,nr,pl,ph,uv,z=0,cv=.0):               # soft fin: a web with rays
        P=[];U=[];D=[]
        for i in range(nr+1):
            q=i/nr;a=a0+(a1-a0)*q
            for j in range(6): k=j/5;lq=l*(1-.18*abs(2*q-1)**2.2)*(1+.05*math.sin(i*2.4));P.append((c[0]+math.cos(a)*lq*k,c[1]+math.sin(a)*lq*k,z+cv*k*k));U.append((uv[0]+uv[2]*k,uv[1]+uv[3]*q));D.append((ph,k*.8,.4,0))
        T=sheet(nr,5);M.add(P,T,U,D,RF);M.add(P,T[:,::-1],U,D,RF)
    fan((-.075,.036,0),1.45,2.75,.072,8,0,.5,(.50,.03,.48,.44));fan((-.075,-.030,0),-1.35,-2.75,.064,8,0,.6,(.50,.03,.48,.44));fan((-.130,.003,0),2.55,3.73,.090,9,0,.7,(.50,.03,.48,.44))
    for s in(-1,1):                                          # the great side fins, spread like wings
        for i in range(13):
            k=i/12;a=math.radians(118-172*k);r=.150+.045*math.sin(math.pi*k)-.02*k;ti=(.055-.050*k-.075-.060*math.sin(math.pi*k),-.010+math.sin(a)*r*.80,s*(.036+.020+r*(.52+.30*math.sin(math.pi*k))));ray((.060-.012*k,.018-.040*k,s*.034),ti,(-.022,.010*math.cos(a),s*.020),.0095,.0032,8,i/13,(.02,.20 if i%2 else .34,.44,.11),.6)
        P=[];U=[];D=[]                                       # web at the foot of the rays
        for i in range(13):
            k=i/12;a=math.radians(118-172*k);r=.150+.045*math.sin(math.pi*k)-.02*k;ti=np.array((.055-.050*k-.075-.060*math.sin(math.pi*k),-.010+math.sin(a)*r*.80,s*(.056+r*(.52+.30*math.sin(math.pi*k)))));b=np.array((.060-.012*k,.018-.040*k,s*.034));C=crom([b,(b+ti)/2+np.array((-.022,.010*math.cos(a),s*.020)),ti],8)
            for j in range(4): P.append(C[j]*(1 if i%2==0 else .985));U.append((.50+.40*j/3*.9,.52+.44*k));D.append((i/13,(j/7)**1.2,.6,0))
        T=sheet(12,3);M.add(P,T,U,D,RF);M.add(P,T[:,::-1],U,D,RF)
        ray((.040,-.034,s*.014),(-.030,-.135,s*.040),(-.012,.0,s*.01),.0100,.0110,6,.9,(.02,.48,.44,.18));
    U,Vv=grid(256,512);wv=U+.018*np.sin(Vv*2*math.pi*2+1)+.008*nz(256,512,5,61);b=np.zeros_like(U)
    for x0,w in((.03,.012),(.085,.016),(.135,.010),(.185,.017),(.235,.008),(.29,.020),(.345,.009),(.40,.021),(.455,.009),(.51,.021),(.565,.009),(.62,.020),(.675,.008),(.73,.018),(.785,.009),(.84,.016),(.895,.010),(.95,.018)): b=np.maximum(b,ss(w,w*.55,np.abs(wv-x0)))
    r=mix(V3(246,234,214),mix(V3(150,48,30),V3(96,26,22),.5+.5*nz(256,512,6,62)),b*.96)*(1+.06*nz(256,512,1.2,63));e=(U>.86)&(Vv>.72);d=np.hypot((U-.93)/.048,(Vv-.86)/.095);ey=mix(V3(214,150,90),V3(150,60,40),ss(.7,1.0,d));ey=mix(ey,V3(8,8,10),ss(.55,.45,d));ey=mix(ey,V3(255,255,255),ss(.16,.08,np.hypot((U-.945)/.048,(Vv-.825)/.095)));put(512,512,np.where(e,ey,r))
    U,Vv=grid(256,512);r=mix(V3(244,228,204),V3(142,44,30),ss(-.15,.25,np.sin(U*2*math.pi*17)));r=mix(r,V3(176,96,66),ss(.0,.05,np.abs(((Vv*9)%1)-.5)*-1+.06)*.4)       # banded rays
    w=(U>.49);ry=.5+.5*np.sin(Vv*2*math.pi*22);q=mix(V3(236,206,176),V3(172,92,64),.35+.35*ry);q=mix(q,V3(108,34,26),ss(.35,.75,nz(256,512,3.4,64))*.8);r=np.where(w,q,r);put(512,768,r);M.done('lion',L)
# ================================================================= magnificent anemone
def anem():
    rg=np.random.default_rng(12);M=Mesh();R=(1536,0,256,256);RC=(1536,256,256,128);n=330;g=math.pi*(3-math.sqrt(5))
    for i in range(n):
        q=math.sqrt((i+.5)/n);a=i*g+rg.uniform(-.08,.08);r=.30*q;y=.150-.075*q**2.4;o=np.array([math.cos(a),0,math.sin(a)]);l=rg.uniform(.095,.135)*(1.05-.15*q);tl=.30+1.05*q**2+rg.uniform(-.18,.18);sw=rg.uniform(-.35,.35);d=o*math.sin(tl)+np.array([0,math.cos(tl),0])+np.array([-o[2],0,o[0]])*sw;d/=np.linalg.norm(d);b=o*r+np.array([0,y,0]);dr=np.array([0,-1,0])*.018*q+rg.uniform(-.010,.010,3)
        C=crom([b,b+d*l*.35,b+d*l*.72+dr*.5,b+d*l+dr*1.4],6);addtube(M,C,[.0125,.0112,.0104,.0100,.0110,.0046],5,lambda u,i=i:np.stack([0*u[:,0]+(i*.618)%1,u[:,0]**1.3,0*u[:,0]+.5,0*u[:,0]],1),R,U=lambda u,i=i:np.stack([u[:,0],((i%16)+.1+.8*u[:,1])/16],1))
    K=crom([(.300,.095),(.318,.070),(.300,.030),(.262,-.02),(.250,-.07)],9);P=[];U=[]
    for j,(r_,y) in enumerate(K):
        for i in range(37): a=i/36*2*math.pi;f=1+.05*math.sin(a*7)+.03*math.sin(a*13+1);P.append((r_*f*math.cos(a),y,r_*f*math.sin(a)));U.append((i/36,j/8))
    M.add(P,sheet(8,36),U,(0,0,0,0),RC,flip=lambda q:q*[0,1,0]);p,t,u=ball((0,.075,0),(.295,.070,.295),28,6);M.add(p,t,np.stack([.05+.1*u[:,0],u[:,1]],1),(0,0,0,0),R,flip=lambda q:np.tile([0,.05,0],(len(q),1)))
    U,Vv=grid(256,256);t=np.random.default_rng(5).uniform(0,1,16)[np.minimum((Vv*16).astype(int),15)];r=mix(mix(V3(112,98,58),V3(146,126,74),t),V3(214,200,150),ss(.25,.85,U));r=mix(r,mix(V3(238,226,196),V3(224,166,196),t),ss(.80,.93,U));r=r*(.66+.34*ss(0,.4,U))*(1+.05*nz(256,256,2,71));put(1536,0,r);U,Vv=grid(128,256);r=mix(V3(150,54,74),V3(196,92,96),.5+.5*nz(128,256,5,72));put(1536,256,r*(1+.08*nz(128,256,1.2,73)));M.done('anem',.8)
# ================================================================= giant clam, open towards the light
def clam():
    M=Mesh();RM=(1792,0,256,256);RS=(1792,256,256,128);n=96;m=16;P=[];U=[];wv=lambda s:math.sin(s*math.pi*4.5+.3)
    out=lambda s,sg:(.040+.118*max(0,1-abs(s)**2.6)**.55)+.030*wv(s)*sg*max(0,1-abs(s)**3)**.5
    for i in range(n+1):                                       # the blue lips
        s=i/n*2-1;x=.330*s;a,b=out(s,1),out(s,-1);cz=.016*wv(s)*1.2
        for j in range(m+1): t=j/m*2-1;z=cz+(a if t>0 else b)*t;y=.262-.075*abs(s)**2.4-.050*math.exp(-(t/.22)**2)*(1-abs(s)**4)+.014*math.sin(abs(t)*math.pi)+.006*math.sin(s*31+t*7)-.030*ss(.86,1,abs(t));P.append((x,y,z));U.append((i/n,j/m))
    P=np.array(P);T=sheet(n,m);q=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);T=T if q[:,1].sum()>0 else T[:,::-1];M.add(P,T,U,(.2,.3,.5,0),RM)
    for sg in(1,-1):                                          # two heavy fluted shells
        P=[];U=[];k_=10
        for i in range(n+1):
            s=i/n*2-1;a=out(s,sg);cz=.016*wv(s)*1.2;z1=cz+sg*(a+.012);y1=.262-.075*abs(s)**2.4-.020+.012*wv(s)*sg
            for j in range(k_+1): t=j/k_;q=t**1.25;x=.345*s*(1-.42*q);z=z1*(1-q)**.72+sg*(.012+.055*math.sin(math.pi*min(1,t*1.05))*max(0,1-abs(s)**2.6));y=y1*(1-q)-.055*q;P.append((x,y+.004*math.sin(t*40),z));U.append((i/n,t))
        M.add(P,sheet(n,k_),U,(0,0,0,0),RS,flip=lambda q:q*[1,1,0]+[0,0,0])
    U,Vv=grid(256,256);t=np.abs(Vv*2-1);a=nz(256,256,5,81);b=nz(256,256,1.6,82);r=mix(V3(24,86,150),V3(34,158,170),.5+.5*a);r=mix(r,V3(18,44,96),ss(.30,.0,t)*.7);st=.5+.5*np.sin(U*2*math.pi*34+a*2.6);r=mix(r,V3(120,214,190),ss(.62,.95,st)*ss(.25,.6,t)*.62);d=ss(.66,.95,b);r=mix(r,V3(236,220,120),d*.72);r=mix(r,V3(16,30,70),ss(.88,1,t)*.85);sl=np.exp(-(t/.035)**2)*ss(.80,.6,np.abs(U*2-1));r=mix(r,V3(8,16,34),sl);sp=np.hypot((U-.72)*2.6,(Vv-.5)*1.4);r=mix(r,V3(190,226,200),np.exp(-((sp-.075)/.018)**2)*.9);r=mix(r,V3(6,12,26),ss(.066,.05,sp));put(1792,0,r)
    U,Vv=grid(128,256);r=mix(V3(214,204,184),V3(166,150,124),.5+.5*nz(128,256,6,83,2));r=mix(r,V3(108,112,78),ss(.0,.7,nz(128,256,7,84)+Vv*.5)*.65);r=r*(.78+.22*np.sin(Vv*2*math.pi*12));put(1792,256,r);M.done('clam',.7)
# ================================================================= porcupine fish
def puff():
    M=Mesh();R=(1024,512,512,256);L=.50;rg=np.random.default_rng(8)
    K=crom([(.236,.000,.004,.006),(.228,.002,.026,.036),(.205,.008,.058,.066),(.160,.014,.092,.092),(.095,.012,.112,.104),(.020,.004,.112,.098),(-.055,.000,.090,.074),(-.115,.002,.058,.043),(-.160,.005,.034,.020),(-.190,.006,.026,.010),(-.200,.006,.025,.004)],36);addtube(M,np.c_[K[:,0],K[:,1],0*K[:,0]],[(k[3],k[2]) for k in K],22,(0,0,0,0),R,U=lambda u:np.stack([.74*u[:,0],u[:,1]],1))
    f=lambda x,k:np.interp(-x,-K[:,0],K[:,k])
    for i in range(150):                                        # short spines, laid back
        x=rg.uniform(-.10,.165);a=rg.uniform(0,2*math.pi);n=np.array([.0,math.sin(a),math.cos(a)]);b=np.array([x,f(x,1)+math.sin(a)*f(x,2),math.cos(a)*f(x,3)]);d=np.array([-.86,.5*n[1],.5*n[2]]);l=rg.uniform(.020,.030);sd=np.cross(d,n);sd/=np.linalg.norm(sd);P=[b-n*.003+sd*.0028,b-n*.003-sd*.0028,b+n*.0032,b+d*l];M.add(P,[(0,2,3),(2,1,3),(1,0,3)],[(.80,.60),(.80,.70),(.82,.65),(.97,.65)],(0,0,0,0),R,flip=lambda q,b=b,d=d,l=l:np.tile(b+d*l*.4,(len(q),1)))
    for s in(-1,1):
        p,t,u=ball((.152,.050,s*.074),(.0290,.0285,.0170),16,10);M.add(p,t,np.stack([.87+(p[:,0]-.152)*3.3,.84-(p[:,1]-.050)*5.0],1),(0,0,0,0),R,flip=lambda q,s=s:np.tile([.152,.050,s*.074],(len(q),1)))
        P=[];U=[];D=[]
        for i in range(8):
            q=i/7;a=math.radians(60-125*q)
            for j in range(5): k=j/4;l=.082*(1-.10*abs(2*q-1)**2);P.append((.045-.030*k-.045*k*math.cos(a)*.6,-.004+math.sin(a)*l*k,s*(.099+.055*k+.010*math.sin(k*3))));U.append((.77+.20*k,.05+.40*q));D.append((q*.6,k,.7,0))
        T=sheet(7,4);M.add(P,T,U,D,R);M.add(P,T[:,::-1],U,D,R)
    def fan(c,a0,a1,l,nr):
        P=[];U=[]
        for i in range(nr+1):
            q=i/nr;a=a0+(a1-a0)*q
            for j in range(4): k=j/3;P.append((c[0]+math.cos(a)*l*k,c[1]+math.sin(a)*l*k,0));U.append((.77+.20*k,.05+.40*q))
        T=sheet(nr,3);M.add(P,T,U,(0,0,0,0),R);M.add(P,T[:,::-1],U,(0,0,0,0),R)
    fan((-.125,.048,0),1.7,2.9,.068,6);fan((-.125,-.036,0),-1.7,-2.9,.062,6);fan((-.190,.006,0),2.55,3.73,.082,7)
    U,Vv=grid(256,512);r=mix(V3(246,242,230),V3(160,136,92),ss(.44,.70,1-np.abs(((Vv+.25)%1)-.5)*2));r=mix(r,V3(118,92,58),ss(.2,.9,nz(256,512,12,91))*ss(.55,.8,1-np.abs(((Vv+.25)%1)-.5)*2)*.55);dt=ss(.72,.92,nz(256,512,2.6,92));r=mix(r,V3(52,38,28),dt*ss(.42,.55,1-np.abs(((Vv+.25)%1)-.5)*2)*.92);r=r*(1+.05*nz(256,512,1.1,93));r=mix(r,V3(120,70,60),np.exp(-((U-.012)/.012)**2)*.7)
    f_=(U>.755)&(Vv<.50);r=np.where(f_,mix(V3(238,214,150),V3(206,170,104),.5+.5*np.sin(Vv*2*math.pi*26)),r);r=np.where((U>.755)&(Vv>=.50)&(Vv<.70),mix(V3(236,228,206),V3(214,196,160),U),r);e=(U>.755)&(Vv>=.70);d=np.hypot((U-.87)/.096,(Vv-.845)/.142);ey=mix(V3(236,214,150),V3(150,118,70),ss(.80,1.02,d));ey=mix(ey,V3(10,16,22),ss(.70,.60,d));ey=mix(ey,V3(80,160,150),ss(.40,.0,d)*.28);ey=mix(ey,V3(255,255,255),ss(.17,.09,np.hypot((U-.90)/.096,(Vv-.79)/.142)));r=np.where(e,ey,r);put(1024,512,r);M.done('puff',L)
# ================================================================= moon jelly: bell, fringe and four frilled arms (see-through)
def jelly():
    M=Mesh();RB=(1024,768,256,256);RA=(1280,768,256,256);n,na=14,48;P=[];U=[];D=[];R0=.175
    prof=lambda v:(R0*math.sin(min(v,1)*math.pi*.5)**.95,.082*math.cos(min(v,1)*math.pi*.5)**.85)
    for i in range(n+1):
        v=i/n;r,y=prof(v)
        for j in range(na+1): a=j/na*2*math.pi;s=1+.018*math.cos(a*8)*ss(.75,1,v);P.append((r*s*math.cos(a),y,r*s*math.sin(a)));U.append((.5+.485*v*math.cos(a),.5+.485*v*math.sin(a)));D.append((j/na,v**2,.2,0))
    M.add(P,sheet(n,na),U,D,RB,flip=lambda q:q*0+[0,-.05,0])
    P=[];U=[];D=[]
    for i in range(4):
        k=i/3
        for j in range(na*2+1): a=j/(na*2)*2*math.pi;s=1+.018*math.cos(a*8);P.append((R0*s*(1-.05*k)*math.cos(a),-.001-.040*k*(1+.25*math.sin(a*11)),R0*s*(1-.05*k)*math.sin(a)));U.append(((j/6)%1.0001*.98+.01 if j%6 or j==0 else .99,.02+.44*k));D.append((j/(na*2),1,.2,k))
    # the fringe picture repeats: give every strip its own points
    Q=[];V=[];E=[];T=[];b=0;P=np.array(P);D=np.array(D)
    for c in range(na*2//6):
        for i in range(4):
            for j in range(7): q=i*(na*2+1)+c*6+j;Q.append(P[q]);V.append((j/6,.02+.44*i/3));E.append(D[q])
        T.append(sheet(3,6)+b);b+=28
    T=np.vstack(T);M.add(Q,T,V,E,RA)
    for i in range(4):
        a=i*math.pi/2+math.pi/4;o=np.array([math.cos(a),0,math.sin(a)]);sd=np.array([-o[2],0,o[0]]);P=[];U=[];D=[];nk=14
        for j in range(nk+1):
            k=j/nk;c=o*(.022+.050*k)+np.array([0,.030-.215*k,0]);w=.032*(1-.55*k)
            for h in range(7): s=h/6*2-1;f=.010*math.sin(k*26+h*2.2)*abs(s)**.6;P.append(c+sd*w*s+o*f);U.append((h/6,.52+.46*k));D.append((i/4,k,.8,0))
        M.add(P,sheet(nk,6),U,D,RA)
    U,Vv=grid(256,256);x,y=(U-.5)*2/.97,(Vv-.5)*2/.97;rr=np.hypot(x,y);an=np.arctan2(y,x);r=mix(V3(196,222,236),V3(232,240,250),ss(.3,1,rr));al=.16+.10*ss(.55,.95,rr)+.30*np.exp(-((rr-.97)/.035)**2);cn=np.exp(-(np.abs(np.sin(an*8))/.10)**2)*ss(.42,.55,rr)*ss(.98,.9,rr);al=al+.10*cn
    g=np.zeros_like(rr)
    for i in range(4): a=i*math.pi/2+math.pi/4;gx,gy=x-math.cos(a)*.27,y-math.sin(a)*.27;d=np.hypot(gx,gy);op=ss(-.35,.1,-(gx*math.cos(a)+gy*math.sin(a))/np.maximum(d,1e-3)+.55);g=np.maximum(g,np.exp(-((d-.150)/.032)**2)*op)
    r=mix(r,V3(214,128,196),np.clip(g*1.1,0,1));al=np.maximum(al,g*.78);r=r*(1+.04*nz(256,256,3,95));put(1024,768,r,np.clip(al*1.45,0,1))
    U,Vv=grid(256,256);r=np.ones((256,256,3),np.float32)*V3(222,232,246);ln=np.exp(-(np.abs(((U*9)%1)-.5)/.15)**2);al=np.where(Vv<.48,ln*.60*ss(.47,.10,Vv)+.20*np.exp(-(Vv/.03)**2),0);k=(Vv-.52)/.46;s=np.abs(U*2-1);al=np.where(Vv>.50,(.20+.34*ss(.45,1,s)+.18*nz(256,256,2.4,96))*ss(1.0,.72,k),al);r=np.where(Vv>.50,mix(V3(220,214,236),V3(236,206,226),ss(.5,1,s)),r);put(1280,768,r,np.clip(al*1.35,0,1));M.done('jell',.35)
for n_,f_ in dict(squi=squid,lion=lion,anem=anem,clam=clam,puff=puff,jell=jelly).items():
    if want(n_): f_()
save()
