# ------------------------------------------------------------- seahorse: ringed tube along a curve, snout, crown, back fin
def crv(k):          # k 0 tail tip .. 1 head
    if k<.42: a=(1-k/.42);th=-1.2+a*6.6;R=.0055+.0145*(1-a)**1.1;c=(.012,.020);return np.array([c[0]+R*math.cos(th+math.pi*.98),c[1]+R*math.sin(th+math.pi*.98)-.004*(1-a)])
    q=(k-.42)/.58;pts=np.array([[-.0065,.0145],[-.0090,.034],[-.0035,.056],[.0055,.076],[.0040,.094],[-.0015,.106],[.0035,.116]]);x=q*(len(pts)-1);i=min(int(x),len(pts)-2);f=x-i;g=lambda j:pts[max(0,min(len(pts)-1,j))];a,b,c_,d=g(i-1),g(i),g(i+1),g(i+2);return .5*((2*b)+(c_-a)*f+(2*a-5*b+4*c_-d)*f*f+(3*b-a-3*c_+d)*f**3)
N_=78;K=np.linspace(0,1,N_);CV=np.array([crv(k) for k in K]);tg=np.gradient(CV,axis=0);tg/=np.linalg.norm(tg,axis=1,keepdims=True);nr=np.stack([-tg[:,1],tg[:,0]],1);rad=np.interp(K,[0,.1,.30,.42,.55,.68,.80,.88,.94,1],[.0009,.0018,.0034,.0050,.0088,.0110,.0080,.0056,.0070,.0062]);ring=1+.13*(np.abs(np.sin(K*math.pi*23))**3)*(K<.93)
m=12;P=[];T=[]
for i in range(N_):
    for j in range(m):
        a=j/m*2*math.pi;ca,sa=math.cos(a),math.sin(a);sq=1/max(abs(ca)**1.4+abs(sa)**1.4,.1)**(1/1.4)*1.0;r_=rad[i]*ring[i]*(.55+.45*sq);P.append((CV[i,0]+nr[i,0]*r_*ca*1.18,CV[i,1]+nr[i,1]*r_*ca*1.18,r_*sa*.80))
for i in range(N_-1):
    for j in range(m): a,b=i*m+j,i*m+(j+1)%m;T+=[(a,b,a+m),(b,b+m,a+m)]
P=np.array(P);T=up(P,np.array(T),np.array([0,.06,0]))
n=normals(P,T);cc=np.repeat(np.c_[CV,np.zeros(N_)],m,0);T=T if ((P-cc)*n).sum()>0 else T[:,::-1]
h1,g1=ball((.0085,.1165,0),(.0120,.0088,.0068),14,10);s1=[];g2=[]      # head and snout
for i in range(9):
    k=i/8;r_=np.interp(k,[0,.25,.8,1],[.0046,.0027,.0025,.0036]);c=np.array([.0165+.0225*k,.1140-.0062*k])
    for j in range(8): a=j/8*2*math.pi;s1.append((c[0]+.26*r_*math.sin(a),c[1]+r_*math.sin(a),r_*math.cos(a)))
for i in range(8):
    for j in range(8): a,b=i*8+j,i*8+(j+1)%8;g2+=[(a,b,a+8),(b,b+8,a+8)]
s1=np.array(s1);g2=up(s1,np.array(g2),np.array([.028,.111,0]));e1,k1=ball((.0125,.1182,.0056),(.0026,.0026,.0018),10,6);e2,k2=ball((.0125,.1182,-.0056),(.0026,.0026,.0018),10,6)
cr=[]
for (x0,y0,dx,dy,l_) in((.003,.1235,-.30,1,.0085),(.0065,.1250,.05,1,.0075),(.000,.1210,-.7,.8,.0070),(.0045,.1245,-.10,1,.0095)):
    d=np.array([dx,dy])/math.hypot(dx,dy);q=[];f=[]
    for i,(k,r_) in enumerate(((0,.0022),(.6,.0013),(1,.0005))):
        for j in range(5): a=j/5*6.283;q.append((x0+d[0]*l_*k+r_*math.cos(a)*d[1],y0+d[1]*l_*k-r_*math.cos(a)*d[0],r_*math.sin(a)))
    for i in range(2):
        for j in range(5): a,b=i*5+j,i*5+(j+1)%5;f+=[(a,b,a+5),(b,b+5,a+5)]
    q=np.array(q);cr.append((q,up(q,np.array(f),q.mean(0))))
fan=[];ff=[]                                  # back fin, two sided
for i in range(7):
    k=i/6;b=CV[int(N_*(.60+.13*k))];o_=nr[int(N_*(.60+.13*k))]*(-1 if nr[int(N_*.65)][0]*0+1>0 and CV[int(N_*.65),0]>0 and nr[int(N_*.65)][0]>0 else 1);l_=.0135*math.sin(math.pi*(.15+.7*k));fan+=[(b[0]+o_[0]*.006,b[1]+o_[1]*.006,0),(b[0]+o_[0]*(.006+l_),b[1]+o_[1]*(.006+l_)+.002,0)]
for i in range(6): a=i*2;ff+=[(a,a+1,a+2),(a+1,a+3,a+2),(a+16,a+15,a+14),(a+16,a+17,a+15)]
fan=fan+fan;sc=1.45;Kc=np.repeat(K,m);A_=np.tile(np.arange(m)/m,N_);uvb=np.stack([.02+.96*Kc,.04+.60*np.abs(A_*2-1)],1);z1=lambda q,u,v_:np.tile([[u,v_]],(len(q),1))
hs=join([(P,T,uvb),(h1,g1,np.stack([.10+(h1[:,0]-.0085)*6+.0,.84+(h1[:,1]-.1165)*6],1)),(s1,g2,z1(s1,.12,.84)),(e1,k1,np.stack([.50+(e1[:,0]-.0125)*16,.84-(e1[:,1]-.1182)*16],1)),(e2,k2,np.stack([.50+(e2[:,0]-.0125)*16,.84-(e2[:,1]-.1182)*16],1))]+[(a,b,z1(a,.80,.84)) for a,b in cr]+[(np.array(fan),np.array(ff),np.tile(np.stack([np.repeat(np.linspace(.88,.98,7),2),np.tile([.92,.78],7)],1),(2,1)))])
yy,xx=np.mgrid[0:256,0:256];U=(xx/255.)[...,None].astype(np.float32);Vv=(yy/255.)[...,None].astype(np.float32);nh=lambda s,k:(ni.gaussian_filter(np.random.default_rng(k).normal(0,1,(256,256)),s,mode='wrap')*s*2.2)[...,None]
r=mix(V3(244,176,52),V3(230,124,38),.45+.35*nh(7,1));rg_=np.abs(np.sin((U-.02)/.96*math.pi*23))**3;r=mix(r,V3(250,214,128),rg_*.55*(Vv<.68));r=mix(r,V3(252,226,160),ss(.18,.0,Vv)*.5);r=r*(1+.08*nh(1.2,2))
for _ in range(120): a,b=rg.uniform(0,1),rg.uniform(.05,.6);r=mix(r,V3(120,60,24),ss(.0085,.004,np.hypot(U-a,Vv-b))*.6)
z=Vv>.70;r=np.where(z,mix(V3(244,184,64),V3(236,140,46),.4+.3*nh(5,3)),r);d=np.hypot(U-.50,Vv-.84);r=np.where(z&(np.abs(U-.5)<.10),mix(mix(V3(250,214,120),V3(150,80,30),ss(.030,.024,d)),V3(12,10,10),ss(.020,.015,d)),r);r=mix(r,V3(255,255,250),ss(.0075,.004,np.hypot(U-.510,Vv-.830)));r=np.where(z&(U>.86),mix(V3(252,220,140),V3(240,170,70),(np.sin(U*400)*.5+.5)),r)
cell6[256:,:256]=np.clip(r,0,1);p,t,u=hs;p=p*sc;p[:,1]-=0;add('horse',p,t,u[t],6,(0,256,256,256),.13*sc)
# ------------------------------------------------------------- starfish: two kinds share a shape, the map holds both colours
def star(R,rc,arm,hh,nr_=9,na=60,wav=.0):
    P=[];T=[];Q=[]
    for i in range(nr_+1):
        k=max(i/nr_,.02)
        for j in range(na):
            a=j/na*2*math.pi;c5=(math.cos(5*a)*.5+.5);R_=rc+(R-rc)*c5**arm;q=R_*k*(1+.02*math.sin(a*3+k*4));h=hh*(1-k**2.2)**.6*(.45+.55*c5**.8)+.0012;an=a+wav*math.sin(a*5*.0+1)*k;P.append((q*math.cos(an),h,q*math.sin(an)));Q.append((k*c5**.5,a))
    for i in range(nr_):
        for j in range(na): a,b=i*na+j,i*na+(j+1)%na;T+=[(a,b,a+na),(b,b+na,a+na)]
    P=np.array(P);T=np.array(T);T=T if normals(P,T)[:,1].sum()>0 else T[:,::-1];return P,T
for nm,R,rc,arm,hh,y0 in(('starb',.115,.026,1.9,.019,0),('starr',.095,.030,1.35,.022,.5)):
    P,T=star(R,rc,arm,hh);q=np.stack([.5+P[:,0]/R*.48,(y0+.25)+P[:,2]/R*.235],1);add(nm,P,T,q[T],6,(256,256,256,256),R*2)
r=np.zeros((256,256,3),np.float32);yy=(Vv%.5-.25)*2.04/.96;xq=(U-.5)*2.08;ra=np.hypot(xq,yy*1.0);an=np.arctan2(yy,xq);arm=np.abs(((an*5/(2*math.pi)+.5)%1)-.5)*2
b=mix(V3(44,86,190),V3(86,138,226),.5+.35*nh(5,7))*(1+.10*nh(1.1,8));b=mix(b,V3(150,190,244),np.exp(-(arm/.10)**2)*.35)
o_=mix(V3(206,64,40),V3(232,104,56),.5+.35*nh(6,9))*(1+.08*nh(1.1,10));kn=(np.sin(ra*52)>.55)*np.exp(-(arm/.16)**2);o_=mix(o_,V3(250,222,180),kn*.55);o_=mix(o_,V3(250,214,170),(np.sin(ra*44+1)>.75)*(arm>.45)*.35)
r=np.where(Vv<.5,b,o_);cell6[256:,256:]=np.clip(r,0,1);put(6,cell6)
im=Image.fromarray((np.clip(AT,0,1)*255+.5).astype(np.uint8));im.save('/home/claude/work/life_atlas.png');im.save('/home/claude/b2/tex/life_c.webp',quality=84,method=5)
np.save('/home/claude/life/sp.npy',SP,allow_pickle=True)
import os;print('atlas KB',os.path.getsize('/home/claude/b2/tex/life_c.webp')//1000,'tris',{k:len(v['t']) for k,v in SP.items()})
