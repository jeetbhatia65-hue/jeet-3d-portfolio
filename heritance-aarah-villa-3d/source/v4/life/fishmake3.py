# fin tips: found on the mesh itself, as the points farthest from the body axis
p,t,L,r,X1,Y1,mid=SHK
def tip(sel,ax,k,w):   # region of the side map around an extreme point
    i=np.where(sel)[0];j=i[(p[i]@np.array(ax)).argmax()];q=p[j];return q
lo,hi=p.min(0),p.max(0);fx=lambda q:((hi[0]-q[0])/(hi[0]-lo[0]),(q[1]-lo[1])/(hi[1]-lo[1]))
x=p[:,0]/L;T_=dict(dorsal=tip((x>-.15)&(x<.25),(0,1,0),0,0),tailup=tip(x<-.30,(0,1,0),0,0),taillo=tip(x<-.30,(0,-1,0),0,0),pec=tip((x>.0)&(x<.35),(-.2,-.5,1),0,0),dors2=tip((x>-.36)&(x<-.18),(0,1,0),0,0));print({k:np.round(fx(v),2).tolist() for k,v in T_.items()})
asp=(hi[0]-lo[0])/(hi[1]-lo[1])
for k,(rad,soft) in dict(dorsal=(.23,.035),tailup=(.17,.05),taillo=(.13,.04)).items():
    a,b=fx(T_[k]);d=np.hypot((X1-a)*asp,(Y1-b));r=mix(r,V3(244,240,230),ss(rad*1.22,rad*1.05,d)*.55*(k=='dorsal'));r=mix(r,V3(22,20,20),ss(rad,rad-soft,d))
a,b=fx(T_['pec']);d=np.hypot((X1-a)*asp,(Y1-b));np.save('/tmp/pec.npy',np.array([a,b]));r=mix(r,V3(26,24,24),ss(.13,.09,d))
def dot(r,ex,ey,rad,c,s=.25): d=np.hypot((X1-ex)*asp,(Y1-ey))/rad;return mix(r,V3(*c),ss(1,1-s,d))
vx=(hi[0]-p[:,0])/(hi[0]-lo[0]);vy=(p[:,1]-lo[1])/(hi[1]-lo[1]);mm=(vx>.082)&(vx<.112);ex=.097;ey=float(np.average(vy[mm],weights=np.abs(p[mm,2])**6))+.012;print('eye',ey);r=dot(r,ex,ey,.034,(226,220,196));r=dot(r,ex,ey,.0265,(14,14,16),.2);r=dot(r,ex-.005,ey+.010,.0080,(250,252,255),.4)     # large gentle eye with a catch light
for i in range(5): gx=.205+i*.017;r=r*(1-.34*np.exp(-((X1-gx)/.0032)**2)*ss(.075,.05,np.abs(Y1-ey+.01)))
my=ey-.075+.02*np.sin((X1-.03)*20);r=r*(1-.35*np.exp(-((Y1-my)/.010)**2)*ss(.035,.05,X1)*ss(.115,.10,X1))       # closed, slightly smiling mouth
cell6=np.zeros((512,512,3),np.float32);cell6[:256]=np.clip(r,0,1);add('shark',p,t,side(p,t,512,256),6,(0,0,512,256),L)
# ------------------------------------------------------------- blue-spotted ribbontail ray (disc seen from above, both halves share one half map)
def disc(nu,nv,edge,hgt,zc=0):
    """edge(s): front and back x at half span s 0..1 ; hgt(s,c) thickness"""
    P=[];Q=[];T=[]
    for sg in(1,-1):
        b=len(P)
        for j in range(nv+1):
            for i in range(nu+1):
                s=i/nu*2-1;f0,bk=edge(abs(s));c_=j/nv;cc=.5-.5*math.cos(math.pi*c_);xx=f0*(1-cc)+bk*cc;h=hgt(abs(s),cc);P.append((xx,(h if sg>0 else -h*.28)+zc,s));Q.append((abs(s),cc,sg))
        for j in range(nv):
            for i in range(nu): a=b+j*(nu+1)+i;f=[(a,a+nu+1,a+1),(a+1,a+nu+1,a+nu+2)];T+=[g if sg>0 else g[::-1] for g in f]
    return np.array(P,float),np.array(T),np.array(Q)
def tail_(x0,x1,r0,r1,y0,n=16,m=8,flat=None,wob=.0):
    P=[];T=[]
    for i in range(n+1):
        k=i/n;r=r0+(r1-r0)*k**.7;fl=flat(k) if flat else 0
        for j in range(m): a=j/m*2*math.pi;P.append((x0+(x1-x0)*k,y0*(1-k)+r*math.sin(a)*(1+fl),r*math.cos(a)+wob*math.sin(k*4)))
    for i in range(n):
        for j in range(m): a,b=i*m+j,i*m+(j+1)%m;T+=[(a,a+m,b),(b,a+m,b+m)]
    P=np.array(P);T=np.array(T);return P,T
def up(p,t,cen):       # make closed parts face outwards
    n=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);return t if ((p[t].mean(1)-cen)*n).sum()>0 else t[:,::-1]
def ball(c,r,n=10,m=7):
    P=[];T=[]
    for i in range(m+1):
        a=i/m*math.pi
        for j in range(n): b=j/n*2*math.pi;P.append((c[0]+r[0]*math.sin(a)*math.cos(b),c[1]+r[1]*math.cos(a),c[2]+r[2]*math.sin(a)*math.sin(b)))
    for i in range(m):
        for j in range(n): a,b=i*n+j,i*n+(j+1)%n;T+=[(a,b,a+n),(b,b+n,a+n)]
    P=np.array(P);return P,up(P,np.array(T),np.array(c))
def join(parts):
    P=[];T=[];UVs=[];b=0
    for p,t,u in parts: P.append(p);T.append(t+b);UVs.append(u);b+=len(p)
    return np.vstack(P),np.vstack(T),np.vstack(UVs)
W=.40                                   # disc width
def ed(s): r_=math.sqrt(max(0,1-s**2.3));return .235*r_**.82-.005*s,-.225*r_**.9-.012*s
Pd,Td,Qd=disc(26,18,ed,lambda s,c:.040*(1-s**1.7)*math.sin(math.pi*min(1,.04+c*.93))**.62+.0012);Pd[:,2]*=W/2
bump=lambda x0,z0,r_,h:h*np.exp(-(((Pd[:,0]-x0)**2+(np.abs(Pd[:,2])-z0)**2)/r_**2));Pd[:,1]+=np.where(Qd[:,2]>0,bump(.105,.042,.020,.020)+bump(.0,.0,.09,.008),0)
# map: u = distance from the middle line (0..1), v = nose to tail; white underside sits in the last rows
uvd=np.stack([np.clip(np.abs(Pd[:,2])/(W/2),0,1)*.985,(.24-Pd[:,0])/.50*.84],1);uvd[Qd[:,2]<0]=[.5,.965]
Pt,Tt=tail_(-.205,-.62,.0125,.0022,.018,18,8,lambda k:2.6*math.exp(-((k-.72)/.17)**2));Tt=up(Pt,Tt,np.array([-.4,.01,0]));uvt=np.stack([np.clip(np.abs(Pt[:,2])/.02,0,1)*.10,.85+np.clip((-.205-Pt[:,0])/.415,0,1)*.065],1)
E1,F1=ball((.108,.049,.044),(.0125,.0105,.0105));E2,F2=ball((.108,.049,-.044),(.0125,.0105,.0105));eu=lambda p:np.stack([.62+(p[:,0]-.108)*4,.905+(p[:,1]-.049)*1.2],1)
pel=[];                                 # two small rounded pelvic lobes
for s in(-1,1): q,f=ball((-.205,.006,s*.034),(.045,.006,.026),10,6);pel.append((q,f,np.stack([np.full(len(q),.22),np.full(len(q),.74)],1)))
ray=join([(Pd,Td,uvd),(Pt,Tt,uvt),(E1,F1,eu(E1)),(E2,F2,eu(E2))]+pel)
H_,W_=512,256;yy,xx=np.mgrid[0:H_,0:W_];U=(xx/(W_-1.))[...,None].astype(np.float32);Vv=(yy/(H_-1.))[...,None].astype(np.float32);nq=lambda s,k:(ni.gaussian_filter(np.random.default_rng(k).normal(0,1,(H_,W_)),s,mode='mirror')*s*2.2)[...,None]
xm=.24-Vv/.84*.50;zm=U*W/2                                      # metres on the disc
rr=mix(V3(196,164,96),V3(150,120,66),.5+.35*nq(14,1)+.18*nq(4,2));rr=mix(rr,V3(222,196,128),ss(.86,1.0,np.hypot(zm/(W/2),xm/.235))*.7);rr=rr*(1+.07*nq(1.5,3))
rg=np.random.default_rng(8);pts=[]
for _ in range(5000):
    a,b=rg.uniform(.006,W/2*.95),rg.uniform(-.205,.222)
    if math.hypot(a/(W/2),b/.232)>.93: continue
    if math.hypot(a-.044,b-.108)<.020: continue
    if all(math.hypot(a-c_,b-d_)>.0225+(.0065 if e_ else 0) for c_,d_,e_ in pts): pts.append((a,b,rg.random()<.45))
for a,b,big in pts:
    rad=(.0085 if big else .0060)*rg.uniform(.85,1.1);d=np.hypot(zm-a,xm-b)/rad;rr=mix(rr,V3(40,70,150),ss(1.35,1.0,d)*.55);rr=mix(rr,V3(52,140,232),ss(1.05,.75,d));rr=mix(rr,V3(150,208,250),ss(.55,.1,d)*.55)
rr=np.where(Vv>.945,V3(238,234,226),rr);tz=(Vv>.843)&(Vv<=.922);k=(Vv-.85)/.065;tr=mix(V3(176,144,82),V3(150,122,70),k);tr=mix(tr,V3(60,140,226),(ss(.045,.06,U))*ss(.95,.8,k));rr=np.where(tz&(U<.13),tr,rr)
ez=(Vv>.875)&(Vv<.94)&(U>.52);dd=np.hypot((U-.62)*.9,(Vv-.905)*3.2);er=mix(V3(214,170,84),V3(16,14,14),ss(.030,.024,dd));er=mix(er,V3(250,250,246),ss(.010,.006,np.hypot((U-.635)*.9,(Vv-.900)*3.2)));rr=np.where(ez,er,rr)
cell7=np.zeros((512,512,3),np.float32);cell7[:,:256]=np.clip(rr,0,1);p,t,u=ray;p=p-[-.02,0,0];add('ray',p,t,u[t],7,(0,0,256,512),.50)
# ------------------------------------------------------------- spotted eagle ray
def ee(s): return .235-.44*s**1.55+.02*math.sin(math.pi*s),-.205-.055*s**3+.075*math.sin(math.pi*s**1.2)
Pe,Te,Qe=disc(30,14,ee,lambda s,c:(.070*(1-s)**1.25+.0035*(1-s))*math.sin(math.pi*min(1,.05+c*.92))**.66+.0010);Pe[:,2]*=.56;Pe[:,1]+=.030*np.abs(Pe[:,2]/.56)**2*0
hd,hf=ball((.255,.012,0),(.105,.046,.070),14,10);sn,sf=ball((.355,-.004,0),(.062,.016,.040),12,8);tl,tf=tail_(-.20,-1.15,.0115,.0014,.020,26,7);tf=up(tl,tf,np.array([-.6,.01,0]));B1,G1=ball((.285,.018,.066),(.014,.014,.008));B2,G2=ball((.285,.018,-.066),(.014,.014,.008))
uve=lambda q,bot:np.where(bot[:,None],np.array([[.5,.965]]),np.stack([np.clip(np.abs(q[:,2])/.56,0,1)*.985,np.clip((.42-q[:,0])/.70,0,1)*.84],1))
eag=join([(Pe,Te,uve(Pe,Qe[:,2]<0)),(hd,hf,uve(hd,hd[:,1]<-.006)),(sn,sf,uve(sn,sn[:,1]<-.012)),(tl,tf,np.stack([np.full(len(tl),.03),np.full(len(tl),.88)],1)),(B1,G1,np.full((len(B1),2),[.62,.905])),(B2,G2,np.full((len(B2),2),[.62,.905]))])
xm=.42-Vv/.84*.70;zm=U*.56;re_=mix(V3(44,56,78),V3(70,86,110),.5+.4*nq(16,11))*(1+.06*nq(2,12));pts=[]
for _ in range(9000):
    a,b=rg.uniform(.004,.54),rg.uniform(-.24,.33);f0,bk=ee(a/.56);head=(a<.07 and b<.34 and b>.1)
    if not head and (b>f0-.018 or b<bk+.012): continue
    if all(math.hypot(a-c_,b-d_)>.030 for c_,d_,_e in pts): pts.append((a,b,rg.random()))
for a,b,w_ in pts:
    rad=.0088*(1.15-.6*max(0,b)/.33)*rg.uniform(.8,1.2);d=np.hypot(zm-a,xm-b)/rad;re_=mix(re_,V3(236,240,242),ss(1.05,.78,d));re_=mix(re_,V3(60,74,98),ss(.50,.30,d)*(w_<.40)*(b<.05))
re_=np.where(Vv>.945,V3(240,240,238),re_);re_=np.where((Vv>.86)&(Vv<=.93),np.where(U>.5,V3(14,14,16),V3(34,42,58)),re_);cell7[:,256:]=np.clip(re_,0,1);p,t,u=eag;add('eagle',p+[-.03,0,0],t,u[t],7,(256,0,256,512),.64);put(7,cell7)
exec(open('/home/claude/life/fishmake4.py').read())
