exec(open('/home/claude/life/sp6.py').read())
# ================================================================= day octopus, resting on a rounded rock (the arms follow the rock)
rock=lambda r:.21*np.exp(-(r/.46)**2)-.004
def octopus():
    rg=np.random.default_rng(4);M=Mesh();RA=(0,0,512,256);RB=(0,256,512,256);arms=[]
    for i in range(8):
        a=(i+.5)*math.pi/4+rg.uniform(-.13,.13);l=[.62,.55,.66,.52,.60,.50,.64,.56][i];c1=[.5,-.7,.9,-.4,.6,-.9,.35,.8][i];cu=[3.4,-4.2,4.6,-2.6,3.0,-4.6,-3.6,4.0][i];n=38;q=np.array([.052*math.cos(a),.052*math.sin(a)]);C=[];th=a
        for j in range(n):
            k=j/(n-1);C.append((q[0],0,q[1]));ds=l/(n-1);th+=(c1*(1-k)*.9+cu*ss(.46,.92,k)*3.5+2.6*math.sin(k*7.5+i*1.7)*ss(.1,.3,k)*ss(.75,.5,k))/(n-1);q=q+ds*np.array([math.cos(th),math.sin(th)])
        C=np.array(C);k=np.linspace(0,1,n);R=.0300*(1-k)**.85+.0026;r=np.hypot(C[:,0],C[:,2]);lift=[0,.05,0,.09,0,.0,.06,0][i]*ss(.55,1,k)+.010*np.sin(k*9+i)*ss(.2,.5,k);C[:,1]=rock(r)+R*.86+lift+.052*ss(.22,0,k);arms.append((C,R))
        addtube(M,C,R,10,lambda u,i=i:np.stack([np.full(len(u),(i*3%8)/8.),u[:,0]**1.35*.95,np.full(len(u),.1),np.zeros(len(u))],1),RA,.92,U=lambda u,i=i:np.stack([u[:,0],(u[:,1]+.75)%1.0001],1))
    # skin between the arms
    for i in range(8):
        A,B=arms[i][0],arms[(i+1)%8][0];P=[];U=[];D=[];nk,ns=9,8
        for j in range(nk+1):
            k=j/nk;e=int(k*13);a_,b_=A[e],B[e]
            for h in range(ns+1): s=h/ns;w=4*s*(1-s);p=a_*(1-s)+b_*s;p=p*np.array([1-.20*w*k,1,1-.20*w*k]);p[1]=max(rock(math.hypot(p[0],p[2]))+.012,p[1]-.022*w*k);P.append(p);U.append((.02+.20*k,.25+.10*w));D.append((((i*3%8)/8.),(e/37)**1.35,.1,0))
        T=sheet(nk,ns);n=np.cross(np.array(P)[T[:,1]]-np.array(P)[T[:,0]],np.array(P)[T[:,2]]-np.array(P)[T[:,0]]);T=T if n[:,1].sum()>0 else T[:,::-1];M.add(P,T,U,D,RA)
    p,t,u=ball((-.005,.212,0),(.088,.050,.082),16,8);M.add(p,t,np.stack([.03+.10*u[:,0],.62+.3*u[:,1]],1),(0,0,.1,0),RA,flip=lambda q:np.tile([-.005,.212,0],(len(q),1)))
    # head and mantle in one skin
    K=crom([(.085,.232,.020,.022),(.075,.244,.040,.040),(.045,.262,.054,.050),(.005,.280,.055,.050),(-.035,.292,.052,.048),(-.075,.305,.070,.062),(-.125,.314,.092,.080),(-.180,.312,.099,.086),(-.232,.298,.088,.076),(-.272,.280,.060,.052),(-.294,.267,.026,.024),(-.300,.263,.003,.003)],46);nn=nz(46,25,3,5)[...,0];m=24
    P,T,u=tube(K[:,:2].tolist() and np.c_[K[:,0],K[:,1],np.zeros(len(K))],[(k[2],k[3]) for k in K],m);c=np.c_[K[:,0],K[:,1],np.zeros(len(K))];d=P-np.repeat(c,m+1,0);nn[:,-1]=nn[:,0];P=np.repeat(c,m+1,0)+d*(1+.055*nn.reshape(-1,1))
    n_=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);T=T if ((P[T].mean(1)-np.repeat(c,m+1,0)[T[:,0]])*n_).sum()>0 else T[:,::-1];b=np.repeat(ss(.30,.62,np.linspace(0,1,46)),m+1);M.add(P,T,u*[.84,1],np.stack([0*b,0*b,0*b+.5,b],1),RB,N=seam(normals(P,T),46,m))
    # eyes: raised bumps with a dark bar
    for s in(-1,1):
        p,t,u=ball((.036,.305,s*.036),(.0225,.0200,.0190),14,9);M.add(p,t,np.stack([.20+.08*u[:,0],.10+.10*u[:,1]],1),(0,0,.5,0),RB,flip=lambda q,s=s:np.tile([.036,.305,s*.036],(len(q),1)))
        p,t,u=ball((.040,.3085,s*.0470),(.0125,.0105,.0095),12,8);M.add(p,t,np.stack([.905+(p[:,0]-.040)*3.0,.88-(p[:,1]-.3085)*5.4],1),(0,0,.5,0),RB,flip=lambda q,s=s:np.tile([.040,.3085,s*.0470],(len(q),1)))
    addtube(M,crom([(.02,.262,.040),(.045,.246,.062),(.070,.238,.074)],7),[.013,.0125,.012,.0115,.011,.011,.0105],8,(0,0,.5,0),RB,U=lambda u:np.stack([.10+.1*u[:,0],u[:,1]*.2+.3],1))
    # ---- skin
    U,Vv=grid(256,512);a=nz(256,512,9,1);b=nz(256,512,3.2,2);c=nz(256,512,1.1,3);base=mix(V3(96,58,40),V3(150,102,70),.5+.5*a);r=mix(base,V3(214,190,160),ss(.15,.75,b+.35*a)*.72);r=mix(r,V3(56,32,24),ss(.45,.95,-b+.2*c)*.75);r=r*(1+.10*c)
    r=mix(r,V3(70,42,32),(np.sin(U*62+1.6*a)>.35)*.30*ss(.1,.3,U));und=np.exp(-((Vv-.5)/.17)**2);r=mix(r,V3(226,206,184),und*.8)      # pale underside with two rows of suckers
    for row in(.435,.565):
        f=(U*30*(1+.8*U)+(.5 if row>.5 else 0))%1;d=np.hypot((f-.5)*1.0,(Vv-row)*11);r=mix(r,V3(250,238,222),ss(.42,.34,d)*.95);r=mix(r,V3(150,104,84),ss(.20,.13,d)*.9);r=mix(r,V3(120,80,62),np.exp(-((d-.42)/.05)**2)*.6)
    put(0,0,r)
    a=nz(256,512,12,11);b=nz(256,512,4,12);c=nz(256,512,1.3,13);r=mix(V3(104,62,42),V3(158,108,74),.5+.5*a);r=mix(r,V3(222,200,170),ss(.2,.8,b+.4*a)*.75);r=mix(r,V3(58,32,24),ss(.35,.9,-b+.25*c)*.8);r=r*(1+.13*c);r=mix(r,V3(238,226,206),(ss(.78,.92,nz(256,512,2.0,17)))*.8)
    e=(U>.86)&(Vv>.76);du,dv=(U-.905)/.036,(Vv-.88)/.056;ey=mix(V3(206,160,92),V3(150,96,50),ss(.3,1.,np.hypot(du,dv)));ey=mix(ey,V3(12,10,10),ss(1.0,.75,np.hypot(du*.62,dv*2.6)));ey=mix(ey,V3(255,255,255),ss(.22,.10,np.hypot(du-.25,dv+.42)));r=np.where(e,ey,r);put(0,256,r);M.done('octo',.62)
# ================================================================= green turtle
def turtle():
    M=Mesh();RC=(512,0,512,512);RS=(1024,0,512,256);RF=(1024,256,512,256)
    def rim(th): c,s=math.cos(th),math.sin(th);w=.365*(1+.05*c)*(1-.20*ss(.15,-1.0,c));x=.49*c if c>0 else .52*c;return x,w*math.copysign(abs(s)**.93,s)
    nr,na=16,56;P=[];U=[]
    for i in range(nr+1):
        k=i/nr
        for j in range(na+1):
            th=j/na*2*math.pi;x,z=rim(th);X,Z=x*k,z*k;y=.185*(1-k**2.5)**.80+.012*math.exp(-(Z/.03)**2)*(1-k)+.004*math.cos(th*11)*ss(.86,1,k)*(1 if math.cos(th)<.3 else .3)-.012*ss(.85,1,k);P.append((X+.02*(1-k),y,Z));U.append((.5+Z/.80,.5-X/1.10))
    P=np.array(P);T=sheet(nr,na);n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);T=T if n[:,1].sum()>0 else T[:,::-1];M.add(P,T,U,(0,0,0,0),RC)
    P=[];U=[]
    for i in range(7):
        k=1-i/6
        for j in range(na+1): x,z=rim(j/na*2*math.pi);P.append((x*k*.985,-.012-.062*(1-k**2.2)**.7,z*k*.985));U.append((.5+z*k*.5,.62-.34*x*k))
    P=np.array(P);T=sheet(6,na);n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);T=T if n[:,1].sum()<0 else T[:,::-1];M.add(P,T,np.array(U)*[.36,.9]+[.63,.05],(0,0,0,0),RS)
    # neck and head
    K=crom([(.40,.020,.105,.070),(.46,.020,.088,.066),(.52,.024,.070,.060),(.565,.030,.066,.060),(.61,.034,.067,.063),(.655,.034,.060,.058),(.690,.028,.044,.046),(.712,.020,.026,.030),(.722,.014,.010,.012),(.724,.013,.001,.001)],30);addtube(M,np.c_[K[:,0],K[:,1],0*K[:,0]],[(k[2],k[3]) for k in K],20,lambda u:np.stack([0*u[:,0],ss(.1,.5,u[:,0]),0*u[:,0]+.30,0*u[:,0]],1),RS,U=lambda u:np.stack([.02+.56*u[:,0],u[:,1]],1))
    for s in(-1,1): p,t,u=ball((.645,.052,s*.0520),(.0150,.0135,.0095),12,8);M.add(p,t,np.stack([.955+(p[:,0]-.645)*1.7,.945-(p[:,1]-.052)*3.4],1),(0,1,.30,0),RS,flip=lambda q,s=s:np.tile([.645,.052,s*.052],(len(q),1)))
    # flippers: blades with a round front edge
    def blade(C,ch,th,n,m,D,s):
        P=[];U=[];C=np.array(C,float)
        for i in range(n+1):
            k=i/n
            for j in range(m+1):
                q=j/m*2*math.pi;c,h=ch[i],th[i];x=.5+.5*math.cos(q);y=math.sin(q)*(x**.55 if x>0 else 0)*1.35;P.append((C[i,0]+(x-.5)*c*C[i,3]+0,C[i,1]+y*h*.5,s*(C[i,2]+(x-.5)*c*C[i,4])));U.append((.02+.96*k,.02+.96*abs(((j/m*2+1)%2)-1)))
        P=np.array(P);T=sheet(n,m);cc=np.repeat(np.array([P[i*(m+1):(i+1)*(m+1)].mean(0) for i in range(n+1)]),m+1,0);n_=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);T=T if ((P[T].mean(1)-cc[T[:,0]])*n_).sum()>0 else T[:,::-1];return P,T,U
    k=np.linspace(0,1,23);G=crom([(.285,-.005,.205),(.330,-.005,.290),(.345,-.005,.375),(.300,-.005,.470),(.205,-.005,.565),(.085,-.005,.655),(.010,-.005,.700)],23);dr=np.gradient(G,axis=0);dr/=np.linalg.norm(dr,axis=1,keepdims=True);ch=np.interp(k,[0,.12,.3,.5,.75,.92,1],[.120,.132,.150,.150,.112,.055,.010]);th=np.interp(k,[0,.3,1],[.052,.030,.006])
    for s in(-1,1): P,T,U=blade(np.c_[G,dr[:,2],-dr[:,0]],ch,th,22,14,None,s);w=np.clip((np.abs(P[:,2])-.215)/.49,0,1);M.add(P,T,U,np.stack([0*w,w,0*w+.70,0*w+(s>0)],1),RF)
    k=np.linspace(0,1,11);G=crom([(-.345,-.010,.150),(-.405,-.012,.190),(-.470,-.016,.222),(-.535,-.020,.240)],11);dr=np.gradient(G,axis=0);dr/=np.linalg.norm(dr,axis=1,keepdims=True);ch=np.interp(k,[0,.3,.7,.95,1],[.070,.092,.118,.070,.02]);th=np.interp(k,[0,1],[.034,.006])
    for s in(-1,1): P,T,U=blade(np.c_[G,dr[:,2],-dr[:,0]],ch,th,10,12,None,s);w=np.clip((-.33-P[:,0])/.22,0,1);M.add(P,T,U,np.stack([0*w,w,0*w+.90,0*w+(s>0)],1),RF)
    addtube(M,[(-.47,-.01,0),(-.53,-.016,0),(-.575,-.022,0)],[.022,.015,.002],8,(0,0,0,0),RS,U=lambda u:np.stack([.05+.1*u[:,0],u[:,1]],1))
    # ---- shell: plates with rays, pale seams
    U,Vv=grid(512,512);Z=(U-.5)*.80;X=(.5-Vv)*1.10;c=[(.350,0,1.0),(.205,0,1.0),(.035,0,1.02),(-.140,0,1.0),(-.300,0,.92),(-.425,0,.75)]
    for s in(-1,1): c+=[(.300,s*.165,1.),(.130,s*.215,1.04),(-.055,s*.215,1.03),(-.230,s*.170,.95)]
    nM=13
    for s in(-1,1):
        for i in range(nM): a=(i+.5)/nM*math.pi;x,z=rim(a*s);c.append((x*.955,z*.955,.62))
    c=np.array(c);jit=nz(512,512,14,21)*.010;D=np.stack([np.hypot(X[...,0]+jit[...,0]-a,(Z[...,0]+jit[...,0]-b)*1.05)/w for a,b,w in c],-1);o=np.argsort(D,-1);d1=np.take_along_axis(D,o[...,:1],-1);d2=np.take_along_axis(D,o[...,1:2],-1);id_=o[...,0];sm=ss(.0,.011,d2-d1)
    cx,cz=c[id_,0][...,None],c[id_,1][...,None];an=np.arctan2(Z-cz,X-cx+.035);rn=np.random.default_rng(9).uniform(0,6.28,len(c))[id_][...,None];tn=np.random.default_rng(3).uniform(-1,1,len(c))[id_][...,None];f=.5+.5*np.sin(an*9+rn)*np.cos(an*5.0-rn*2)+.30*nz(512,512,2.2,22);dd=np.hypot(Z-cz,X-cx+.035)
    r=mix(V3(74,58,34),V3(112,92,52),.5+.4*tn);r=mix(r,V3(176,142,78),ss(.45,.95,f)*ss(.0,.05,dd)*.85);r=mix(r,V3(42,32,22),ss(.40,.05,f)*.75);r=r*(1+.10*nz(512,512,1.0,23)+.10*nz(512,512,6,24));r=mix(V3(206,184,128),r,.30+.70*sm);r=mix(r,V3(92,104,66),ss(.3,.9,nz(512,512,26,25))*.35);put(512,0,r)
    # ---- skin with plates (head, plastron) and flippers
    def plates(h,w,n,k,pale,dark,bd=.16):
        rg=np.random.default_rng(k);p=rg.uniform(0,1,(n,2))*[w,h];y,x=np.mgrid[0:h,0:w];from scipy.spatial import cKDTree;t=cKDTree(np.vstack([p,p+[w,0],p-[w,0],p+[0,h],p-[0,h]]));d,i=t.query(np.c_[x.ravel(),y.ravel()],2);s=math.sqrt(w*h/n);e=ss(.02,bd,((d[:,1]-d[:,0])/s).reshape(h,w)[...,None]);v=rg.uniform(.72,1.25,n)[(i[:,0]%n).reshape(h,w)][...,None];return mix(pale,dark*v,e)
    r=plates(256,512,260,31,V3(214,196,142),V3(84,66,42));r=r*(1+.08*nz(256,512,1.2,32));U,Vv=grid(256,512);bel=ss(.18,.30,np.abs(((Vv+.0)%1)-.5)*-1+.5)
    r=np.where(U<.60,mix(r,V3(226,212,164),ss(.62,.76,np.abs(Vv-.25))*(Vv>.45)*.85),mix(V3(228,206,138),V3(240,226,176),.5+.5*nz(256,512,9,33)))      # lower side of head and shell: cream
    r=np.where((U<.60)&(U>.47)&(np.abs(Vv-.36)<.018)|(U<.60)&(U>.47)&(np.abs(Vv-.14)<.018),r*.45,r);e=(U>.90)&(Vv>.86);du,dv=(U-.955)/.026,(Vv-.945)/.046;ey=mix(V3(26,20,16),V3(70,52,34),ss(.75,1.1,np.hypot(du,dv)));ey=mix(ey,V3(255,255,250),ss(.30,.15,np.hypot(du-.2,dv+.4)));r=np.where(e,ey,r);put(1024,0,r)
    r=plates(256,512,230,41,V3(222,202,146),V3(78,62,42),.18);r=r*(1+.08*nz(256,512,1.2,42));U,Vv=grid(256,512);r=mix(r,V3(224,206,156),ss(.94,1.0,Vv)*.5);put(1024,256,r);M.done('turt',1.0)
if want('octo'): octopus()
if want('turt'): turtle()
def save(tag=''):
    im=Image.fromarray((np.clip(AT,0,1)*255+.5).astype(np.uint8),'RGBA');im.save('/home/claude/work/life6_atlas.png');np.save('/home/claude/life/sp6.npy',SP,allow_pickle=True)
if __name__=='__main__' and not globals().get('LATER'): save()
