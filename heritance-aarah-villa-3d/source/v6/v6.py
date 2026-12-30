# version 6: a real ceramic toilet, a push button for the rain shower, a table stereo under the television
import sys;sys.path.insert(0,'/home/claude')
from kit import *
import kit
rng=np.random.default_rng(3);m=lambda v:v/S;A='v'
class N:
    def __init__(s,name,z,pose=0): s.a=(name,z,pose)
    def __enter__(s): s.i=len(OBJ);return s
    def __exit__(s,*e):
        for o in OBJ[s.i:]: o['node'],o['atlas'],o['pose']=s.a
def crom(K,n):
    """smooth curve through rows of numbers"""
    K=np.array(K,float);t=np.linspace(0,len(K)-1,n);i=np.minimum(t.astype(int),len(K)-2);f=(t-i)[:,None];g=lambda j:K[np.clip(j,0,len(K)-1)];a,b,c,d=g(i-1),g(i),g(i+1),g(i+2);return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3)
def loft(R,mat,M,close=False,cap0=False,cap1=False,ang=60):
    """rings of points (metres) -> skin"""
    n=len(R[0]);V=[tuple(m(c) for c in p) for r in R for p in r];F=[];k=len(R)
    for i in range(k if close else k-1):
        for j in range(n): a,b=i*n+j,i*n+(j+1)%n;c=((i+1)%k)*n;F.append((a,b,c+(j+1)%n,c+j))
    if cap0: F.append(tuple(range(n))[::-1])
    if cap1: F.append(tuple((k-1)*n+j for j in range(n)))
    return emit(V,F,mat,A,uv=[(0,0)]*len(V),M=M,ang=ang)
# ----------------------------------------------------------------- toilet. X = out from the wall, metres
WC=T(1.142,.11,0)
def D(th,xc,Lf,Lb,W,pf=2.15,pb=3.8):
    c,s=math.cos(th),math.sin(th);p=pf if c>=0 else pb;return xc+(Lf if c>=0 else Lb)*math.copysign(abs(c)**(2/p),c),W*math.copysign(abs(s)**(2/p),s)
TH=[i/72*2*math.pi for i in range(72)];ring=lambda z,*a:[(*D(t,*a),z) for t in TH]
with N('wc6','bath'):
    K=[(0,.29,.118,.285,.124),(.012,.29,.120,.285,.126),(.06,.29,.124,.285,.128),(.13,.29,.142,.285,.136),(.20,.29,.172,.285,.149),(.27,.29,.205,.285,.163),(.33,.29,.231,.285,.174),(.375,.29,.245,.285,.1800),(.400,.29,.2505,.285,.1825),(.4085,.29,.2495,.2845,.1818),(.4145,.29,.2455,.2825,.1785),(.4170,.291,.2385,.277,.1725),
       (.4170,.294,.2300,.256,.1640),(.4150,.297,.2225,.232,.1560),(.4095,.299,.2165,.213,.1500),(.400,.300,.2125,.203,.1465),(.380,.300,.2080,.197,.1435),(.345,.299,.2010,.190,.1380),(.300,.296,.1850,.178,.1260),(.255,.290,.1580,.160,.1060),(.215,.281,.1240,.136,.0810),(.185,.272,.0930,.108,.0610),(.160,.264,.0700,.082,.0480),(.130,.258,.0560,.062,.0400),(.095,.254,.0480,.050,.0350)]
    C=crom(K,86);loft([ring(k[0],*k[1:]) for k in C],'ceramic6',WC,cap1=True,ang=80)
    w=[(.1690,.266,.0770,.0900,.0520)];r=ring(*w[0]);V=[tuple(m(c) for c in p) for p in r]+[(m(.262),0,m(.169))];emit(V,[(i,(i+1)%72,72) for i in range(72)],'wcwater',A,uv=[(0,0)]*len(V),M=WC)
    # seat: a ring with a round edge, a finger wide above the rim
    sec=[(0,.0010),(-.012,.0045),(-.010,.0110),(.010,.0165),(.050,.0195),(.18,.0212),(.45,.0216),(.72,.0205),(.90,.0175),(.985,.0125),(1.0,.0065),(.985,.0015),(.80,.0),(.20,.0)];O_=(.292,.2560,.1900,.1860);I_=(.302,.1760,.1330,.1090);z0=.4215
    loft([[tuple((1-u)*np.array((*D(t,*O_,2.15,3.0),z0+h))+u*np.array((*D(t,*I_,2.1,2.3),z0+h))) for t in TH] for u,h in sec],'seat6',WC,close=True,ang=80)
    # lid, standing open against the wall
    LQ=WC@Matrix.Translation((m(.098),0,m(.447)))@Matrix.Rotation(math.radians(-101),4,'Y')      # hinge line, then turned up
    lo=(.196,.2560,.1880,.1860);sh=lambda k,h:[((D(t,.196,.2560*k,.1880*k,.1860*k,2.15,3.0)[0]),D(t,.196,.2560*k,.1880*k,.1860*k,2.15,3.0)[1],h) for t in TH]
    P=[(.02,.0045),(.35,.0045),(.70,.0045),(.86,.0045),(.905,.0035),(.930,.0010),(.950,-.0010),(.975,-.0008),(.992,.0025),(1.0,.0080),(.996,.0130),(.980,.0170),(.940,.0200),(.84,.0230),(.60,.0262),(.30,.0280),(.02,.0284)]
    loft([sh(k,h) for k,h in P],'seat6',LQ,cap0=True,cap1=True,ang=80)
    for y in(-.080,.080):
        q=WC@T(m(.098),m(y),m(.442));lathe([(1e-4,-m(.021)),(m(.0105),-m(.021)),(m(.0125),-m(.0185)),(m(.0125),m(.0185)),(m(.0105),m(.021)),(1e-4,m(.021))],'chrome',A,M=q@Matrix.Rotation(math.radians(90),4,'X'),seg=28);lathe([(m(.016),-m(.0245)),(m(.0165),-m(.016)),(m(.011),-m(.010)),(1e-4,-m(.010))],'chrome',A,M=q,seg=28)
        for x in(.33,): lathe([(1e-4,.0),(m(.008),.0),(m(.0085),m(.004)),(m(.006),m(.0065)),(1e-4,m(.007))],'rubber6',A,M=LQ@T(m(x),m(y*1.42),m(.0025),rx=180),seg=20)
    # flush plate with two buttons
    def plate(cx,cy,w,h,r,t,mat,M,dome=0.):
        def rr(k,z): 
            o=[]
            for q,(sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
                for i in range(8): a=(q+i/7)*math.pi/2;o.append((z,cx+sx*(w/2-r)+(r-k)*math.cos(a),cy+sy*(h/2-r)+(r-k)*math.sin(a)))
            return o
        loft([rr(0,0),rr(0,t*.72),rr(.0012,t*.94),rr(.0030,t)],mat,M,cap1=True,ang=50)
    FP_=T(1.1415,.11,m(1.000));plate(0,0,.246,.164,.012,.0110,'silver6',FP_);plate(-.040,0,.128,.112,.010,.0150,'silver6',FP_);plate(.066,0,.060,.112,.010,.0150,'silver6',FP_)
    # paper: chrome arm on the wall, full roll with a folded corner, as housekeeping leaves it
    HY=.400;hx,hz=1.70,.560;q=T(hx,HY,hz);lathe([(1e-4,0),(m(.022),0),(m(.0235),m(.002)),(m(.0225),m(.0065)),(1e-4,m(.0072))],'chrome',A,M=q@Matrix.Rotation(math.radians(90),4,'X'),seg=32)
    e=[(0,0,0),(0,-.040,0),(0,-.062,0),(-.004,-.072,0),(-.014,-.076,0),(-.040,-.076,0),(-.135,-.076,0)];tube([tuple(q@Vector([m(c) for c in p])) for p in crom(e,34)],m(.0065),'chrome',A,seg=16)
    lathe([(1e-4,0),(m(.0088),0),(m(.0098),m(.003)),(m(.0088),m(.0065)),(1e-4,m(.0068))],'chrome',A,M=q@T(m(-.134),m(-.076),0)@Matrix.Rotation(math.radians(-90),4,'Y'),seg=20)
    RQ=q@T(m(-.128),m(-.076),m(-.0135))@Matrix.Rotation(math.radians(90),4,'Y');lathe([(m(.021),0),(m(.0560),0),(m(.0572),m(.0016)),(m(.0572),m(.0984)),(m(.0560),m(.100)),(m(.021),m(.100)),(m(.0205),m(.099)),(m(.0205),m(.001)),(m(.021),0)],'tissue6',A,M=RQ,seg=56,ang=40)
    P=[];n=14                                                # hanging sheet: leaves the roll at the front and ends in a point
    for j in range(n+1):
        k=j/n;z=-.0135-.150*k;y=-.076-.0575-.0022*math.sin(k*3.1);half=.049*(1 if k<.66 else max(.03,1-(k-.66)/.34));[P.append((-.078+half*s,y,z)) for s in np.linspace(-1,1,7)]
    emit([tuple(q@Vector([m(c) for c in p])) for p in P],[(j*7+i,j*7+i+1,j*7+i+8,j*7+i+7) for j in range(n) for i in range(6)],'tissue6',A,uv=[(0,0)]*len(P))
# ----------------------------------------------------------------- push button for the rain shower, on the wall beside the glass door
with N('shbtn','bath'):
    q=T(1.93,-.4605,.860)@Matrix.Rotation(math.radians(90),4,'X');r=lambda P,mat:lathe([(m(a),m(b)) for a,b in P],mat,A,M=q,seg=56)
    r([(.0445,0),(.0450,.0030),(.0440,.0062),(.0415,.0074),(.0330,.0078),(.0312,.0070),(.0312,.0040)],'chrome');r([(.0305,.0040),(.0305,.0150),(.0296,.0172),(.0270,.0182),(.0200,.0176),(.0100,.0168),(1e-4,.0165)],'silver6');r([(.0338,.0077),(.0350,.0086),(.0362,.0077)],'chrome')
# ----------------------------------------------------------------- downlight in the ceiling above the toilet
with N('wclamp','bath'):
    q=T(1.55,.05,2.22,rx=180);lathe([(m(.0372),m(.0008)),(m(.0378),m(.0042)),(m(.0395),m(.0058)),(m(.0450),m(.0052)),(m(.0480),m(.0030)),(m(.0485),0)],'white',A,M=q,seg=56,ang=50);lathe([(m(.0374),m(.0012)),(m(.020),m(.0019)),(1e-4,m(.0022))],'lamp6',A,M=q,seg=40)
# ----------------------------------------------------------------- table stereo in the open shelf under the television
MT=T(1.42,4.34,0,rz=-46);SQ=MT@T(.070,-.030,.3005)
def rrect(w,h,r,n=9):
    o=[]
    for q,(sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
        for i in range(n): a=(q+i/(n-1))*math.pi/2;o.append((sx*(w/2-r)+r*math.cos(a),sy*(h/2-r)+r*math.sin(a)))
    return o
W_,H_,DP=.330,.176,.150;zc=.006+H_/2
def slab(w,h,r,ys,mat,ang=40,c0=False,c1=True,uv=False): 
    R=[[(x,y,zc+z) for x,z in rrect(w-2*k,h-2*k,max(r-k,.002))] for y,k in ys];n=len(R[0]);V=[tuple(m(c) for c in p) for q in R for p in q];F=[];per=np.cumsum([0]+[math.dist(R[0][i],R[0][(i+1)%n]) for i in range(n)])
    for i in range(len(R)-1):
        for j in range(n): F.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    if c0: F.append(tuple(range(n))[::-1])
    if c1: F.append(tuple((len(R)-1)*n+j for j in range(n)))
    if uv:      # wood grain runs round the case
        U=[]
        for f in F: U.append([((v%n)*0+V[v][0]*S+.31,V[v][2]*S*1.0+V[v][1]*S+.4) for v in f])
        return emit(V,F,mat,A,uv=U,M=SQ,ang=ang)
    return emit(V,F,mat,A,uv=[(v[0]*S,v[2]*S) for v in V],M=SQ,ang=ang)
with N('stereo','bed'):
    f=-DP/2;slab(W_,H_,.034,[(DP/2,.004),(DP/2-.004,.0008),(DP/2-.008,0),(f+.008,0),(f+.0035,.0008),(f,.0040),(f,.0095),(f+.006,.0105)],'walnut6',c0=True,c1=False,uv=True)
    slab(W_-.020,H_-.020,.025,[(f+.0062,0),(f+.0022,.0008),(f+.0012,.004),(f+.0008,.03)],'spkcloth',ang=70);
    pts=[(x,f+.0010,zc+z) for x,z in rrect(W_-.0205,H_-.0205,.0248,12)];tube([tuple(SQ@Vector([m(c) for c in p])) for p in pts],m(.0017),'brass',A,seg=10,closed=True)
    for i,x in enumerate((-.118,-.082,-.046)): q=SQ@T(m(x),m(.004),m(.006+H_-.0004));lathe([(m(.0135),0),(m(.0135),m(.0022)),(m(.0112),m(.0030)),(m(.0112),m(.0125)),(m(.0104),m(.0140)),(1e-4,m(.0143))],'brass',A,M=q,seg=36);box(m(-.0007),m(.0007),m(.003),m(.0108),m(.0141),m(.0147),'blackmetal',A,b=0,M=q@Matrix.Rotation(math.radians((-38,10,55)[i]),4,'Z'))
    lathe([(m(.0030),0),(m(.0030),m(.0012)),(1e-4,m(.0014))],'warmlight',A,M=SQ@T(m(.118),m(.004),m(.006+H_-.0003)),seg=18)
    box(m(-.020),m(.020),m(f-.0012),m(f+.0010),m(.026),m(.0315),'brass',A,b=.0006,M=SQ)
    for x in(-.12,.12):
        for y in(-.05,.05): lathe([(m(.011),0),(m(.012),m(.007))],'rubber6',A,M=SQ@T(m(x),m(y),0),seg=18)
exec(open('/home/claude/v6save.py').read())
