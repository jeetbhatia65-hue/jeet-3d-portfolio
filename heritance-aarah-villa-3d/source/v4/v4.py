# version 4: moving drawers and doors with real insides, new taps and shower, the J3D sign, longer sea stairs
import sys;sys.path.insert(0,'/home/claude')
from kit import *
import kit
rng=np.random.default_rng(7);U=lambda a,b:float(rng.uniform(a,b));m=lambda v:v/S;A='v';HX=[]
class N:
    def __init__(s,name,z,pose=0): s.a=(name,z,pose)
    def __enter__(s): s.i=len(OBJ);return s
    def __exit__(s,*e):
        for o in OBJ[s.i:]: o['node'],o['atlas'],o['pose']=s.a
def cuv(o,c):
    """fit a 0..1 map into cell c of the label sheet"""
    L=o.data.uv_layers['UVMap'];a=np.empty(len(o.data.loops)*2,np.float32);L.data.foreach_get('uv',a);a=a.reshape(-1,2);a=np.clip(a,.004,.996);a[:,0]=(c%4+a[:,0])/4;a[:,1]=1-(c//4+1-a[:,1])/4;L.data.foreach_set('uv',a.ravel());return o
def wrap(x,y,z,r,h,c,rz=0,seg=28,rep=1,mat='goods',M=None):
    V=[];F=[];UV=[]
    for j in(0,1):
        for i in range(seg+1): a=i/seg*2*math.pi;V.append((m(r)*math.cos(a),m(r)*math.sin(a),m(h)*j));UV.append((i/seg*rep%1.0001 if rep==1 else i/seg,j))
    for i in range(seg): F.append((i,i+1,i+seg+2,i+seg+1))
    return cuv(emit(V,F,mat,A,uv=UV,M=(M if M is not None else T(x,y,z,rz)),ang=60),c)
def can(x,y,z,c,rz=0,M=None):
    Q=M if M is not None else T(x,y,z,rz);wrap(0,0,0,.0330,.092,c,M=Q@T(0,0,m(.010)))
    lathe([(1e-4,m(.004)),(m(.024),m(.004)),(m(.0262),0),(m(.0285),m(.003)),(m(.0330),m(.0100))],'silver',A,M=Q,seg=24);lathe([(m(.0330),m(.102)),(m(.0275),m(.1115)),(m(.0280),m(.1135)),(m(.0262),m(.1145)),(m(.0250),m(.1105)),(1e-4,m(.1105))],'silver',A,M=Q,seg=24)
    box(m(-.011),m(.009),m(-.007),m(.007),m(.1108),m(.1122),'silver',A,b=.0006,M=Q)
def pack(w,d,h,c,M,face=4,b=.002):
    """box whose face (4 top, 2 front -y) shows label c; the rest takes the label's margin colour"""
    X,Y,Z=m(w)/2,m(d)/2,m(h);V=[(-X,-Y,0),(X,-Y,0),(X,Y,0),(-X,Y,0),(-X,-Y,Z),(X,-Y,Z),(X,Y,Z),(-X,Y,Z)];uv=[]
    for i,f in enumerate(BF): uv.append([(0,0),(1,0),(1,1),(0,1)] if i==face or (face==2 and i==4 and False) else [(.012,.012),(.03,.012),(.03,.03),(.012,.03)])
    return cuv(emit(V,BF,'goods',A,uv=uv,M=M,bevel=0,smooth=False),c)
def pouch(w,h,t,c,M,seed=0): return cuv(pillow(m(w),m(h),m(t),'goods',A,M,seed=seed,n=12,uvfit=True),c)
def bott(x,y,z,h,r,mat,cap,lab=None,neck=.36,rz=0,M=None):
    Q=M if M is not None else T(x,y,z,rz);h,r=m(h),m(r);lathe([(1e-4,0),(r*.90,0),(r,.02*h),(r,h*.60),(r*.86,h*.70),(r*neck,h*.80),(r*neck,h*.93),(1e-4,h*.93)],mat,A,M=Q,seg=24)
    lathe([(r*neck*1.12,h*.90),(r*neck*1.18,h*.905),(r*neck*1.18,h*.995),(1e-4,h)],cap,A,M=Q,seg=18)
    if lab is not None: wrap(0,0,0,r*S*1.012,h*S*.34,lab,M=Q@T(0,0,h*.17))
def dbox(x0,x1,y0,y1,z0,h,mat='oak'):
    """open drawer tray, plan units"""
    t=m(.013);box(x0,x0+t,y0,y1,z0,z0+h,mat,A,b=.0015);box(x1-t,x1,y0,y1,z0,z0+h,mat,A,b=.0015);box(x0+t,x1-t,y0,y0+t,z0,z0+h,mat,A,b=.0015);box(x0+t,x1-t,y1-t,y1,z0,z0+h,mat,A,b=.0015);wall(x0+t,x1-t,y0+t,y1-t,z0+.002,z0+.002+m(.006),mat,A)
def spoon(M,L=.13):
    P=[(0,0,.002),(0,L*.35,.0035),(0,L*.68,.0045),(0,L*.74,.0030)];sweep([tuple(m(c) for c in p) for p in P],[m(.0075),m(.0052),m(.0040),m(.0040)],[m(.0016)]*4,'silver',A,r=m(.0007),M=M);lathe([(1e-4,m(.0012)),(m(.008),m(.0022)),(m(.0135),m(.0052)),(m(.0142),m(.0060)),(m(.0128),m(.0060)),(m(.007),m(.0034)),(1e-4,m(.0026))],'silver',A,M=M@T(0,m(L*.86),0),seg=20,sy=1.45)
def towel_roll(M,L=.30,r=.05,mat='terry'):
    q=m(r)/.055;lathe([(1e-4,.004*q),(.012*q,.0),(.022*q,.007*q),(.032*q,.001),(.043*q,.007*q),(.05*q,.004*q),(.055*q,.02*q),(.055*q,m(L)-.015*q),(.05*q,m(L)),(1e-4,m(L)-.005*q)],mat,A,M=M,seg=30,ang=60)
def fold(x,y,z,w,d,h,mat='terry',rz=0,n=4):
    for k in range(n): t=m(h)/n;soft(-m(w)/2,m(w)/2,-m(d)/2,m(d)/2,k*t,(k+1)*t*1.0,mat,A,r=t*.48,wr=.0010,res=.05,M=T(x+U(-.003,.003),y+U(-.003,.003),z,rz+U(-1.2,1.2)))
# ================================================================= MINI BAR
X0,X1=-1.175,-.84;YF=.93;YB=.50
def fz(i): return .08+i*.142
with N('dr4','bed',1):          # top: spoons, opener, coasters
    z=fz(3)+.012;dbox(X0+.012,X1-.012,YB,YF,z,.085)
    for x in(X0+.115,X0+.205): box(x,x+m(.008),YB+.012,YF-.012,z+.008,z+.06,'oak',A,b=.001)
    for k in range(5): spoon(T(X0+.035+k*.0165,YF-.17,z+.010,U(-3,3)))
    for k in range(5): spoon(T(X0+.035+k*.0165,YF-.31,z+.010,U(-3,3)),.115)
    for k in range(5): lathe([(1e-4,0),(m(.045),0),(m(.047),m(.002)),(m(.045),m(.0045)),(1e-4,m(.0045))],'leather',A,M=T(X0+.160,YF-.10,z+.009+k*m(.0047),U(0,90)),seg=28)
    sweep([(X0+.150,YF-.33,z+.016),(X0+.150,YF-.235,z+.016)],m(.022),m(.010),'silver',A,r=m(.003));tube([(X0+.150+m(.011)*math.cos(t)*1.0,YF-.345+m(.014)*math.sin(t),z+.016) for t in[i/16*6.283 for i in range(16)]],m(.0028),'silver',A,seg=8,closed=True)
    sweep([(X0+.180,YF-.36,z+.014),(X0+.180,YF-.225,z+.014)],m(.016),m(.016),'dark',A,r=m(.007));tube([(X0+.180+m(.0035)*math.cos(t*2.6),YF-.365-t*m(.0028),z+.014+m(.0035)*math.sin(t*2.6)) for t in range(20)],m(.0011),'silver',A,seg=5)
    for k in range(4):
        for j in range(3): cyl((X0+.232+k*.0245,YF-.05-j*.0,z+.012+j*m(.0052)),(X0+.232+k*.0245,YF-.24,z+.012+j*m(.0052)),m(.0025),('white','red','white')[j],A,seg=8)
    pack(.10,.14,.004,14,T(X0+.270,YF-.34,z+.010,6))
with N('dr3','bed',2):          # tea and coffee
    z=fz(2)+.012;dbox(X0+.012,X1-.012,YB,YF,z,.085)
    for j,(c,y) in enumerate(((11,YF-.055),(12,YF-.120),(13,YF-.185))):
        for k in range(9): pack(.060,.0032,.070,c,T(X0+.045,y-k*.0052,z+.010,U(-2,2),U(6,13)),face=2)
    box(X0+.085,X0+.091,YB+.012,YF-.012,z+.008,z+.07,'oak',A,b=.001)
    for a in range(4):
        for b in range(6):
            c=('gold','capblue','capgreen','capred')[a];q=T(X0+.125+a*.0345,YF-.040-b*.034,z+.010);lathe([(1e-4,0),(m(.0105),0),(m(.0145),m(.022)),(m(.0185),m(.0228)),(m(.0185),m(.0240)),(m(.0135),m(.0245)),(m(.009),m(.0275)),(1e-4,m(.0285))],c,A,M=q,seg=18)
    for k in range(12): sweep([(X0+.030+k*.0062,YF-.27,z+.012+.004*(k%2)),(X0+.030+k*.0062,YF-.36,z+.012+.004*(k%2))],m(.0065),m(.004),('paper','cane')[k%2],A,r=m(.0018))
    lathe([(1e-4,0),(m(.028),0),(m(.034),m(.05)),(m(.031),m(.052)),(m(.026),m(.006)),(1e-4,m(.006))],'ceramic',A,M=T(X0+.215,YF-.325,z+.009),seg=26)
with N('dr2','bed',3):          # snacks
    z=fz(1)+.012;dbox(X0+.012,X1-.012,YB,YF,z,.085)
    for k,(x,y,c,rz) in enumerate(((.060,.075,10,8),(.060,.215,10,-6),(.062,.340,10,4))): pouch(.115,.150,.048,c,T(X0+x+.006,YF-y,z+.036,rz,U(-8,8),U(-5,5)),seed=k)
    for k,(x,y,c,rz) in enumerate(((.165,.080,9,-5),(.165,.215,9,5))): pouch(.095,.130,.042,c,T(X0+x,YF-y,z+.032,rz,U(-7,7),U(-5,5)),seed=k+5)
    for k,(x,y,c) in enumerate(((.255,.075,7),(.258,.165,8),(.254,.250,7),(.257,.335,8))): pack(.080,.080,.011,c,T(X0+x,YF-y,z+.010,U(-6,6)));pack(.080,.080,.011,c,T(X0+x+.006,YF-y+.004,z+.010+m(.0112),U(-12,12)))
    for y in(.325,): lathe([(1e-4,0),(m(.032),0),(m(.034),m(.003)),(m(.034),m(.062)),(m(.030),m(.066)),(1e-4,m(.066))],'fizz',A,M=T(X0+.165,YF-y,z+.009),seg=26);lathe([(m(.0345),m(.062)),(m(.0355),m(.063)),(m(.0355),m(.076)),(1e-4,m(.077))],'gold',A,M=T(X0+.165,YF-y,z+.009),seg=26)
with N('dr1','bed',4):          # ice bucket, shaker, napkins
    z=fz(0)+.012;dbox(X0+.012,X1-.012,YB,YF,z,.085)
    lathe([(1e-4,0),(m(.062),0),(m(.066),m(.004)),(m(.078),m(.112)),(m(.081),m(.114)),(m(.080),m(.117)),(m(.074),m(.113)),(m(.062),m(.010)),(1e-4,m(.010))],'silver',A,M=T(X0+.095,YF-.095,z+.009),seg=40)
    q=T(X0+.205,YF-.060,z+.009+m(.040))@Matrix.Rotation(math.pi/2,4,'X');lathe([(1e-4,0),(m(.030),0),(m(.0335),m(.004)),(m(.041),m(.120)),(m(.038),m(.128)),(m(.028),m(.160)),(m(.026),m(.186)),(m(.018),m(.194)),(1e-4,m(.196))],'chrome',A,M=q,seg=32)
    for k in range(3): fold(X0+.095+k*.0,YF-.275,z+.010+k*m(.012),.150,.150,.012,'whitelinen',n=1)
    for k in range(2): fold(X0+.248,YF-.275,z+.010+k*m(.012),.130,.150,.012,'navy',n=1)
with N('fridge','bed',0):        # inner side of the door with its shelves
    x0,x1=-.826,-.464
    box(x0+.008,x1-.008,.916,.9295,.088,.637,'fridgein',A,b=.004)
    for z,h in((.13,.055),(.33,.05),(.50,.045)):
        box(x0+.018,x1-.018,.838,.916,z,z+.010,'fridgein',A,b=.002);box(x0+.018,x1-.018,.838,.844,z+.01,z+h,'fridgein',A,b=.002)
        for x in(x0+.018,x1-.024): box(x,x+.006,.844,.916,z+.01,z+h,'fridgein',A,b=.002)
    for k in range(4): bott(x0+.062+k*.079,.878,.141,.205,.031,('fizz','bottleg','fizz','wine')[k],('gold','silver','white','red')[k],(4,6,4,None)[k],rz=U(0,360))
    for k in range(4): can(x0+.060+k*.080,.878,.341,k,U(-40,40)+90)
    for k in range(3): bott(x0+.075+k*.105,.880,.511,.105,.026,('wine','fizz','bottleg')[k],('silver','gold','silver')[k],None,rz=k*50)
with N('cabF','bed',0):          # what stays inside: fridge cavity
    x0,x1,y0,y1,z0,z1=-.826,-.464,.50,.915,.088,.640
    t=.006;wall(x0,x1,y0-t,y0,z0,z1,'fridgein',A);wall(x0-t,x0,y0,y1,z0,z1,'fridgein',A);wall(x1,x1+t,y0,y1,z0,z1,'fridgein',A);wall(x0,x1,y0,y1,z0-t,z0,'fridgein',A);wall(x0,x1,y0,y1,z1,z1+t,'fridgein',A)
    box(x0+.06,x1-.06,y0+.02,y0+.05,z1-.010,z1-.002,'fridgelight',A,b=.002)
    for z in(.245,.435): box(x0+.004,x1-.004,y0+.012,.822,z,z+.006,'fridgeglass',A,b=.0015);box(x0+.004,x1-.004,.818,.826,z-.002,z+.010,'silver',A,b=.002)
    for k in range(4):
        for j in range(3): bott(x0+.055+k*.083,y0+.065+j*.090,z0+.002,.17,.030,('lagoonglass','bottleg')[(k+j)%2],('white','silver')[(k+j)%2],(5,6)[(k+j)%2],rz=U(0,360))
    for k in range(5):
        for j in range(4): can(x0+.045+k*.0675,y0+.055+j*.066,.252,(0,1,2,3,0)[k],U(-30,30)+90)
    for k in range(3): pack(.090,.090,.013,(7,8,7)[k],T(x0+.075+(k%2)*.012,.70,.442+k*m(.0135),U(-8,8)))
    for k in range(3): bott(x0+.190+k*.062,.735,.442,.115,.025,('fizz','wine','fizz')[k],'gold',4 if k!=1 else None,rz=U(0,360))
    lathe([(1e-4,0),(m(.035),0),(m(.055),m(.03)),(m(.058),m(.045)),(m(.055),m(.045)),(m(.034),m(.006)),(1e-4,m(.006))],'ceramic',A,M=T(x0+.245,.60,.442),seg=30)
    for k in range(9): a=k*2.4;r=.0 if k==0 else .016+.006*(k>5);scan('food_lychee_01',160,'fruit',A,T(x0+.245+r*math.cos(a),.60+r*math.sin(a),.448+.012*(k<3),k*40,k*20,k*30),(0/3+.004,1/2+.006,1/3-.008,1/2-.012),size=.030)
with N('cabL','bed',0):          # tall cupboard behind the mosaic door
    a0,a1,b0,b1=-1.598,-1.222,.452,.975;w=.004
    wall(a0-w,a0,b0,b1,.02,1.67,'dark',A,grain=2);wall(a1,a1+w,b0,b1,.02,1.67,'dark',A,grain=2);wall(a0,a1,b0-w,b0,.02,1.67,'oak',A,grain=2);wall(a0,a1,b0,b1,.015,.02,'dark',A);wall(a0,a1,b0,b1,1.67,1.674,'dark',A)
    for z in(.42,.80,1.20): box(a0,a1,b0,.93,z,z+.018,'dark',A,b=.002)
    for k in range(3):
        for j in range(2): towel_roll(T(a0+.075+k*.113+(j*.055),.90,1.22+.052+j*.085)@Matrix.Rotation(math.pi/2,4,'X'),.46,.062,'navy' if (k+j)%2 else 'terry')
    for k in range(3): fold(a0+.19,.72,.82+k*m(.052),.36,.40,.050,'terry',n=2)
    # woven beach bag and straw hat
    lathe([(1e-4,0),(.085,0),(.105,.02),(.120,.14),(.128,.215),(.123,.217),(.114,.14),(.098,.026),(1e-4,.012)],'cane2',A,M=T(a0+.185,.70,.4385),seg=40,sy=.72)
    for s in(-1,1): tube([(a0+.185-.055,.70+s*.075,.64)]+[(a0+.185-.055*math.cos(t),.70+s*(.080+.01*math.sin(t)),.655+.105*math.sin(t)) for t in[i/10*math.pi for i in range(11)]]+[(a0+.185+.055,.70+s*.075,.64)],.0055,'leather',A,seg=8)
    q=T(a0+.18,.70,.040,10);lathe([(.168,.0),(.172,.004),(.125,.012),(.082,.018),(.080,.030),(.076,.078),(.060,.094),(1e-4,.090)],'cane2',A,M=q,seg=44,sy=1.06);lathe([(.0835,.018),(.0830,.036),(.0800,.037)],'navy',A,M=q,seg=44,sy=1.06)
    for s in(-1,1):                   # slippers
        q=T(a0+.275+s*.030,.86,.024,2);soft(-.027,.027,-.085,.095,0,.010,'terry',A,r=.005,wr=.0004,res=.03,M=q)
        grid(lambda u,v:(-.0275+.055*u,.012+.075*v,.010+.024*math.sin(math.pi*u)**.6*(1-.35*v)),10,8,'terry',A,M=q)
with N('cabW','bed',0):          # wardrobe
    a0,a1,b0,b1,z0,z1=.615,1.825,.452,.972,.016,1.68;pm=1.42
    wall(a0-w,a0,b0,b1,z0,z1,'dark',A,grain=2);wall(a1,a1+w,b0,b1,z0,z1,'dark',A,grain=2);wall(a0,a1,b0-w,b0,z0,z1,'oak',A,grain=2);wall(a0,a1,b0,b1,z0-w,z0,'dark',A);wall(a0,a1,b0,b1,z1,z1+w,'dark',A)
    box(pm-.012,pm+.012,b0,.955,z0,z1,'dark',A,b=.002)
    cyl((a0,.70,1.47),(pm-.012,.70,1.47),m(.0125),'chrome',A,seg=22);box(a0,pm-.012,b0,.93,1.56,1.578,'dark',A,b=.002)
    box(a0+.02,pm-.03,.905,.915,1.545,1.553,'warmlight',A,b=.001)
    def hanger(x,rz=0):
        q=T(x,.70,1.47,rz);tube([q@Vector((0,m(.0),m(-.052)))]+[q@Vector((0,m(.019)*math.sin(t)*1.0,m(.0)+m(.0165)*math.cos(t)+.0)) for t in[i/9*4.0-1.9 for i in range(10)]][::-1],m(.0016),'silver',A,seg=6)
        P=[(0,m(-.215),m(-.118)),(0,m(-.12),m(-.080)),(0,m(-.03),m(-.054)),(0,m(.03),m(-.054)),(0,m(.12),m(-.080)),(0,m(.215),m(-.118))];sweep([q@Vector(p) for p in P],[m(.012)]*6,[m(.020),m(.022),m(.026),m(.026),m(.022),m(.020)],'teak',A,r=m(.005),side=(1,0,0))
    def robe(x,mat,L=1.10,seed=0,rz=0):
        hanger(x,rz);q=T(x,.70,1.47,rz)
        def bod(u,v):      # closed tube around the hanger, folds deepen towards the hem
            a=u*2*math.pi;sh=min(1,v/.10);hw=(.020+.200*sh**.8)*(1-.10*math.sin(min(1,v*2.4)*math.pi)*(v<.45))+.030*v;th=(.018+.038*sh)+.030*v
            f=1+.16*v*math.sin(a*7+seed)+.09*v*math.sin(a*13+seed*2);y=hw*math.copysign(abs(math.cos(a))**.8,math.cos(a));xx=th*f*math.copysign(abs(math.sin(a))**.9,math.sin(a));z=-.050-L*v-(.070*(abs(y)/.22)**1.6)*(1-min(1,v*4))
            return m(xx),m(y+.008*nz(v*5,a,seed)),m(z),u*1.1,v*L
        grid(bod,48,26,mat,A,M=q,ang=180)
        for s in(-1,1):
            def slv(u,v): a=u*2*math.pi;r=.062*(1+.10*v)+.006*math.sin(a*4+v*5+seed);return m(r*.62*math.cos(a)+.006*v),m(s*(.195+.045*v+r*.70*math.sin(a)*.8)),m(-.125-.52*v+.030*math.sin(a)*s*(1-v)),u*.4,v*.5
            grid(slv if s<0 else (lambda u,v:slv(1-u,v)),16,12,mat,A,M=q,ang=180)
        tube([q@Vector((m(.066*math.cos(t)*1.05),m(.196*math.sin(t)*1.0),m(-.46-.004*math.sin(3*t)))) for t in[i/28*6.283 for i in range(28)]],m(.012),mat,A,seg=8,closed=True)
        sweep([q@Vector((m(.070),m(.02),m(-.455))),q@Vector((m(.080),m(.03),m(-.60))),q@Vector((m(.074),m(.035),m(-.76)))],m(.030),m(.007),mat,A,r=m(.003),side=(0,1,0))
    robe(a0+.115,'terry',1.10,1,4);robe(a0+.235,'terry',1.10,4,-3);robe(a0+.385,'linenblue',.98,7,3)
    for x,r in((a0+.515,6),(a0+.585,-4),(a0+.665,3)): hanger(x,r)
    for k in range(2): spil(.40,.28,.12,'whitelinen',A,T(a0+.21+k*.37,.70,1.645,90 if k<0 else 0),seed=3+k)
    fold(a0+.62,.72,z0+.002,.36,.40,.12,'greylinen2',n=2)
    for s in(-1,1):
        q=T(a0+.17+s*.032,.82,z0+.004,3);soft(-.028,.028,-.09,.10,0,.010,'terry',A,r=.005,wr=.0004,res=.03,M=q);grid(lambda u,v:(-.0285+.057*u,.014+.078*v,.010+.026*math.sin(math.pi*u)**.6*(1-.35*v)),10,8,'terry',A,M=q)
    # shelves on the right: safe, iron, hats, spare blanket
    for z in(.36,.74,1.10,1.40): box(pm+.012,a1,b0,.94,z,z+.018,'dark',A,b=.002)
    sx=(pm+a1)/2+.006;box(sx-.155,sx+.155,.56,.905,.758,.965,'safe',A,b=.004);box(sx-.148,sx+.148,.905,.912,.765,.958,'blackmetal',A,b=.003)
    for i in range(3):
        for j in range(4): box(sx+.015+i*.030,sx+.037+i*.030,.911,.915,.795+j*.027,.815+j*.027,'grille',A,b=.0012)
    box(sx+.015,sx+.100,.911,.914,.905,.935,'screen',A,b=.001);lathe([(1e-4,0),(m(.017),0),(m(.016),m(.014)),(1e-4,m(.015))],'silver',A,M=T(sx-.080,.912,.862)@Matrix.Rotation(-math.pi/2,4,'X'),seg=24)
    fold(sx,.70,1.418,.36,.40,.13,'tealinen',n=2);fold(sx,.70,1.118,.34,.36,.16,'creamlinen',n=3)
    q=T(sx,.72,.378,8);soft(-.050,.050,-.105,.095,.0,.012,'silver',A,r=.004,wr=0,res=.03,M=q);soft(-.044,.044,-.095,.085,.012,.052,'white',A,r=.016,puff=.004,wr=0,res=.02,M=q);sweep([q@Vector((0,-.070,.045)),q@Vector((0,-.075,.090)),q@Vector((0,.0,.100)),q@Vector((0,.060,.085)),q@Vector((0,.066,.045))],m(.030),m(.022),'capblue',A,r=m(.009),side=(1,0,0))
    box(sx-.15,sx+.15,.53,.88,z0+.002,z0+.060,'leather',A,b=.008);box(sx-.145,sx+.145,.545,.865,z0+.062,z0+.30,'cane2',A,b=.010);box(sx-.03,sx+.03,.864,.872,z0+.17,z0+.20,'leather',A,b=.002)
with N('cabfr','bed',0):         # face frame and dark plinths that show between and below the fronts
    box(-1.18,-.455,.880,.896,0,.0755,'black',A,b=.001);box(-.8382,-.8318,.50,.9285,.076,.6545,'dark',A,b=.001);box(-1.1805,-1.1768,.55,.9285,.076,.6545,'dark',A,b=.0005);box(-.4582,-.4545,.55,.9285,.076,.6545,'dark',A,b=.0005)
    for i in range(1,4): box(-1.1768,-.8382,.86,.9270,.2166+(i-1)*.142,.2204+(i-1)*.142,'dark',A,b=.0005)
    box(-1.18,-.455,.60,.9285,.0755,.0785,'dark',A,b=.0005);box(-1.18,-.455,.60,.9285,.6465,.6550,'dark',A,b=.0005)
    box(.616,1.824,.945,.962,0,.0155,'black',A,b=.001);box(-1.598,-1.203,.945,.962,0,.0155,'black',A,b=.001);box(.616,1.824,.94,.974,1.6825,1.6865,'dark',A,b=.0005)
# ================================================================= BEDSIDE + TV DRAWERS
for nm,x0,x1 in(('ns1',-.87,-.61),('ns2',.83,1.09)):
    with N(nm,'bed',1):
        z=.232;dbox(x0+.014,x1-.014,2.32,2.618,z,.080);cyl(((x0+x1)/2,2.626,.275),((x0+x1)/2,2.640,.275),.0085,'brass',A,r1=.0105,seg=20)
        if nm=='ns1': pack(.11,.16,.022,14,T(x0+.080,2.50,z+.010,4));sweep([(x0+.165,2.43,z+.016),(x0+.180,2.545,z+.016)],m(.008),m(.008),'brassdark',A,r=m(.0035));sweep([(x0+.205,2.42,z+.024),(x0+.205,2.50,z+.024)],m(.026),m(.026),'blackmetal',A,r=m(.012))
        else: fold(x0+.080,2.49,z+.010,.12,.19,.022,'navy',n=1);lathe([(1e-4,0),(m(.030),0),(m(.031),m(.012)),(1e-4,m(.013))],'gold',A,M=T(x0+.185,2.55,z+.010),seg=26);pack(.055,.085,.018,15,T(x0+.185,2.44,z+.010,-7))
MT=T(1.42,4.34,0,rz=-46)
for nm,x0,x1 in(('tv1',-.395,-.12),('tv2',.26,.395)):
    i0=len(OBJ)
    with N(nm,'bed',2):
        z=.314
        def TB(a,a2,c,d,e,f,mt='oak',**k): box(a,a2,c,d,e,f,mt,A,M=MT,**k)
        t=m(.011);y0,y1=-.14,.105
        TB(x0+.010,x0+.010+t,y0,y1,z,z+.13,b=.0015);TB(x1-.010-t,x1-.010,y0,y1,z,z+.13,b=.0015);TB(x0+.010,x1-.010,y1-t,y1,z,z+.13,b=.0015);TB(x0+.010,x1-.010,y0,y0+t,z,z+.13,b=.0015);TB(x0+.010,x1-.010,y0,y1,z,z+.006,b=.001)
        xc=(x0+x1)/2;c=MT@Vector((xc,-.155,.400));d=(MT.to_3x3()@Vector((0,-1,0)));cyl(c,c+d*.014,.0085,'brass',A,r1=.0105,seg=20)
        if nm=='tv1': pack(.075,.115,.030,15,MT@T(x0+.075,-.04,z+.007,8));sweep([MT@Vector((x0+.165,-.10,z+.018)),MT@Vector((x0+.165,.030,z+.018))],m(.044),m(.018),'blackplastic',A,r=m(.007));sweep([MT@Vector((x0+.225,-.10,z+.016)),MT@Vector((x0+.225,.010,z+.016))],m(.040),m(.016),'white',A,r=m(.006))
        else: fold(*(MT@Vector((xc,-.02,z+.008)))[:],.10,.14,.03,'tealinen',rz=-46,n=2)
# ================================================================= VANITY DRAWERS
for i in range(2):
    for j in range(2):
        with N(f'va{i}{j}','bath',1+i):
            y0=-1.24+j*.785;y1=y0+.78;z=.262+i*.133;t=m(.013);x0,x1=3.225,3.60;h=.082
            box(x0,x1,y0+.012,y0+.012+t,z,z+h,'oak',A,b=.0015);box(x0,x1,y1-.012-t,y1-.012,z,z+h,'oak',A,b=.0015);box(x0,x0+t,y0+.012,y1-.012,z,z+h,'oak',A,b=.0015);box(x1-t,x1,y0+.012,y1-.012,z,z+h,'oak',A,b=.0015);wall(x0,x1,y0+.012,y1-.012,z+.002,z+.0065,'oak',A)
            cyl((3.205,(y0+y1)/2-.07,z+.086),(3.194,(y0+y1)/2-.07,z+.086),.004,'chrome',A,seg=10);cyl((3.205,(y0+y1)/2+.07,z+.086),(3.194,(y0+y1)/2+.07,z+.086),.004,'chrome',A,seg=10);cyl((3.192,(y0+y1)/2-.085,z+.086),(3.192,(y0+y1)/2+.085,z+.086),.0052,'chrome',A,seg=14)
            q=z+.009
            if (i,j)==(1,1):           # rolled hand towels
                for k in range(6): towel_roll(T(x0+.035,y0+.075+k*.088,q+.034)@Matrix.Rotation(math.pi/2,4,'Y'),.22,.042,'terry')
                for k in range(3): pack(.085,.085,.030,15,T(x0+.075+k*.0,y1-.16+k*.062,q,U(-5,5)))
            elif (i,j)==(1,0):         # hair dryer and amenities
                cyl((x0+.10,y0+.13,q+.045),(x0+.10,y0+.30,q+.045),.040,'blackplastic',A,r1=.034,seg=28);lathe([(1e-4,.0),(.034,.0),(.036,.006),(.033,.012)],'silver',A,M=T(x0+.10,y0+.30,q+.045)@Matrix.Rotation(-math.pi/2,4,'X'),seg=26);sweep([(x0+.13,y0+.17,q+.030),(x0+.19,y0+.175,q+.022),(x0+.255,y0+.185,q+.020)],[m(.034),m(.030),m(.028)],[m(.028),m(.026),m(.024)],'blackplastic',A,r=m(.010))
                tube([(x0+.255+.0*k,y0+.185,q+.020) for k in range(1)]+[(x0+.18+.09*math.cos(k*.55),y0+.40+.085*math.sin(k*.55),q+.008+.0015*(k//11)) for k in range(24)],m(.0032),'blackplastic',A,seg=6)
                for k in range(5): pack(.062,.040,.075,15,T(x0+.055+k*.055,y1-.12,q,U(-6,6)),face=2)
            elif (i,j)==(0,1): 
                for k in range(3): fold(x0+.16,y0+.14+k*.235,q,.30,.27,.060,'terry',n=2)
            else:
                for k in range(3): bott(x0+.06+k*.07,y0+.10,q,.090,.020,('navybottle','cream','navybottle')[k],'silver')
                fold(x0+.17,y0+.33,q,.26,.24,.045,'navy',n=2);lathe([(1e-4,0),(m(.055),0),(m(.057),m(.030)),(1e-4,m(.032))],'cane2',A,M=T(x0+.12,y1-.17,q),seg=30);pack(.12,.09,.035,15,T(x0+.25,y1-.18,q,12))
# ================================================================= TAPS
def basin_tap(y,k):
    with N('taps','bath',0):
        lathe([(1e-4,0),(m(.0275),0),(m(.0282),m(.0022)),(m(.0262),m(.0060)),(m(.0228),m(.0080)),(m(.0222),m(.0400)),(m(.0216),m(.1980)),(m(.0205),m(.2050)),(m(.0205),m(.2078)),(1e-4,m(.2078))],'polished',A,M=T(3.632,y,.5652),seg=40,ang=50)
        P=[(3.628,y,.5652+m(.166)),(3.598,y,.5652+m(.1715)),(3.560,y,.5652+m(.1745)),(3.520,y,.5652+m(.1738)),(3.503,y,.5652+m(.1690)),(3.4955,y,.5652+m(.1610))];sweep(P,[m(v) for v in(.030,.0295,.0285,.0270,.0258,.0250)],[m(v) for v in(.026,.0235,.0200,.0178,.0170,.0165)],'polished',A,r=m(.0072),side=(0,1,0))
        lathe([(m(.0096),0),(m(.0100),m(-.0035)),(m(.0086),m(-.0035)),(m(.0080),m(.001)),(1e-4,m(.001))],'steel',A,M=T(3.5035,y,.5652+m(.1555),0,0,14),seg=22)
    with N(f'tap{k}','bath',0):         # lever, turns about its own seat
        z=.5652+m(.2085);lathe([(1e-4,0),(m(.0205),0),(m(.0212),m(.0016)),(m(.0212),m(.0150)),(m(.0190),m(.0185)),(1e-4,m(.0192))],'polished',A,M=T(3.632,y,z),seg=36,ang=50)
        sweep([(3.640,y,z+m(.0135)),(3.615,y,z+m(.0160)),(3.585,y,z+m(.0205)),(3.553,y,z+m(.0265))],[m(.019),m(.0185),m(.0165),m(.0150)],[m(.0085),m(.0075),m(.0062),m(.0055)],'polished',A,r=m(.0026),side=(0,1,0))
basin_tap(-.10,'A');basin_tap(-.80,'B')
FX,FY=3.438,1.35;FZ=.600
with N('taps','bath',0):                # tub filler, standing on the floor
    lathe([(1e-4,0),(m(.052),0),(m(.053),m(.002)),(m(.050),m(.0075)),(m(.026),m(.0095)),(m(.0215),m(.014)),(m(.0200),m(.024)),(m(.0200),m(FZ*S-.022))],'polished',A,M=T(FX,FY,0),seg=44,ang=50)
    q=T(FX,FY-.082,FZ)@Matrix.Rotation(-math.pi/2,4,'X');lathe([(1e-4,0),(m(.0170),0),(m(.0232),m(.003)),(m(.0238),m(.007)),(m(.0238),m(.211)),(m(.0232),m(.215)),(m(.0170),m(.218)),(1e-4,m(.218))],'polished',A,M=q,seg=40,ang=50)
    P=[(FX,FY,FZ+.004),(FX-.010,FY,FZ+m(.050)),(FX-.040,FY,FZ+m(.083)),(FX-.085,FY,FZ+m(.096)),(FX-.130,FY,FZ+m(.084)),(FX-.158,FY,FZ+m(.054)),(FX-.165,FY,FZ+m(.030))]
    from mathutils import geometry as _g
    Q=[];V_=[Vector(p) for p in P]
    for i in range(len(V_)-1):
        a,b,c,d=V_[max(0,i-1)],V_[i],V_[i+1],V_[min(len(V_)-1,i+2)]
        for t in(0,.25,.5,.75): Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    Q.append(V_[-1]);tube(Q,m(.0142),'polished',A,seg=22);lathe([(m(.0150),0),(m(.0156),m(-.002)),(m(.0156),m(-.013)),(m(.0130),m(-.0145)),(m(.0118),m(-.004)),(1e-4,m(-.003))],'steel',A,M=T(FX-.1652,FY,FZ+m(.0305)),seg=26)
    lathe([(m(.0205),0),(m(.0262),m(.002)),(m(.0262),m(.010)),(m(.0205),m(.012))],'polished',A,M=T(FX,FY,FZ-.030),seg=36)
    # hand shower in its cradle, with hose
    hx,hy=FX-.012,FY-.055;tube([(FX,hy,FZ),(hx-.018,hy,FZ+m(.020)),(hx-.030,hy,FZ+m(.022))],m(.0072),'polished',A,seg=14);lathe([(m(.0140),m(-.010)),(m(.0152),m(-.008)),(m(.0152),m(.010)),(m(.0135),m(.012))],'polished',A,M=T(hx-.036,hy,FZ+m(.024),0,0,-12),seg=24)
    q=T(hx-.036,hy,FZ+m(.024),0,0,-12);lathe([(1e-4,m(-.055)),(m(.0092),m(-.053)),(m(.0100),m(-.02)),(m(.0112),m(.06)),(m(.0125),m(.105)),(m(.0118),m(.112)),(1e-4,m(.1135))],'polished',A,M=q,seg=26,ang=50);lathe([(m(.0098),m(.052)),(m(.0092),m(.062)),(m(.0098),m(.104))],'steel',A,M=q@T(m(-.0040),0,0),seg=18)
    h0=q@Vector((0,0,m(-.055)));H=[h0]+[Vector((FX-.045+.055*math.sin(t*math.pi)*.35+.045*t,hy-.018-.055*math.sin(t*math.pi),FZ-.05-.40*math.sin(t*math.pi)**.8*1.0)) for t in[i/20 for i in range(1,20)]]+[Vector((FX,FY-.022,FZ-.020))]
    tube(H,m(.0062),'hose',A,seg=12)
with N('tapT','bath',0):               # diverter lever on the tub filler
    z=FZ+m(.0238);lathe([(1e-4,0),(m(.0150),0),(m(.0155),m(.002)),(m(.0155),m(.019)),(m(.0135),m(.022)),(1e-4,m(.0225))],'polished',A,M=T(FX,FY+.052,z),seg=30,ang=50);sweep([(FX+.004,FY+.052,z+m(.015)),(FX-.020,FY+.052,z+m(.017)),(FX-.058,FY+.052,z+m(.027))],[m(.014),m(.013),m(.011)],[m(.007),m(.0062),m(.005)],'polished',A,r=m(.0022),side=(0,1,0))
# ================================================================= SHOWER
wx=1.0125;cy=-.865
with N('shower','bath',0):
    P=[(wx+.045,cy,.835),(wx+.045,cy,1.700)];R=.055;arcp=[(wx+.045+R*(1-math.cos(a)),cy,1.700+R*math.sin(a)) for a in[i/10*math.pi/2 for i in range(1,11)]];tube([P[0],(wx+.045,cy,1.1),(wx+.045,cy,1.4),P[1]]+arcp+[(1.22,cy,1.755),(1.335,cy,1.755)],m(.0125),'polished',A,seg=24)
    HXc,HZ=1.350,1.688                    # rain head
    cyl((1.335,cy,1.755),(1.362,cy,1.755),m(.0145),'polished',A,seg=24);cyl((HXc,cy,1.755),(HXc,cy,1.722),m(.0118),'polished',A,seg=22);lathe([(1e-4,m(-.020)),(m(.0165),m(-.014)),(m(.0205),0),(m(.0165),m(.014)),(1e-4,m(.020))],'polished',A,M=T(HXc,cy,1.717),seg=28,ang=70)
    lathe([(m(.021),m(.026)),(m(.060),m(.0185)),(m(.115),m(.0120)),(m(.1455),m(.0088)),(m(.1498),m(.0062)),(m(.1500),m(.0030)),(m(.1482),m(.0006)),(m(.1440),0),(1e-4,0)][::-1],'polished',A,M=T(HXc,cy,HZ),seg=72,ang=40)
    lathe([(m(.1375),m(-.0006)),(1e-4,m(-.0006))][::-1],'steel',A,M=T(HXc,cy,HZ),seg=60)
    V=[];F=[];UV=[]                      # silicone nozzles
    for ring in range(1,9):
        n=ring*7
        for k in range(n):
            a=k/n*6.2832+ring*.37;px,py=HXc+m(.0160*ring)*math.cos(a),cy+m(.0160*ring)*math.sin(a);b=len(V)
            for z,r in((-.0006,.0030),(-.0032,.0021)):
                for q in range(6): t=q/6*6.2832;V.append((px+m(r)*math.cos(t),py+m(r)*math.sin(t),HZ+m(z)));UV.append((0,0))
            for q in range(6): F.append((b+q,b+6+q,b+6+(q+1)%6,b+(q+1)%6))
            F.append(tuple(b+6+q for q in range(6))[::-1])
    emit(V,F,'nozzle',A,uv=UV,ang=30)
    for z in(1.06,1.62): cyl((wx,cy,z),(wx+.045,cy,z),m(.0078),'polished',A,seg=16);lathe([(1e-4,0),(m(.024),0),(m(.0245),m(.002)),(m(.022),m(.0055)),(m(.010),m(.0065))],'polished',A,M=T(wx,cy,z)@Matrix.Rotation(math.pi/2,4,'Y'),seg=30);lathe([(m(.0128),m(-.011)),(m(.0152),m(-.010)),(m(.0152),m(.010)),(m(.0128),m(.011))],'polished',A,M=T(wx+.045,cy,z),seg=24)
    # thermostat bar
    q=T(wx+.045,cy-.118,.822)@Matrix.Rotation(-math.pi/2,4,'X');lathe([(m(.0205),0),(m(.0212),m(.002)),(m(.0212),m(.312)),(m(.0205),m(.314))],'polished',A,M=q,seg=40,ang=50)
    for y in(cy-.058,cy+.058): cyl((wx,y,.822),(wx+.045,y,.822),m(.0125),'polished',A,seg=20);lathe([(1e-4,0),(m(.034),0),(m(.0345),m(.0025)),(m(.031),m(.008)),(m(.0125),m(.0095))],'polished',A,M=T(wx,y,.822)@Matrix.Rotation(math.pi/2,4,'Y'),seg=36)
    # shelf with three bottles
    box(wx,wx+.105,cy-.150,cy+.150,.898,.905,'polished',A,b=.002);box(wx+.100,wx+.105,cy-.150,cy+.150,.905,.925,'polished',A,b=.002)
    for y in(cy-.150,cy+.145): box(wx,wx+.105,y,y+.005,.905,.925,'polished',A,b=.002)
    for y,mt in((cy-.090,'navybottle'),(cy,'cream'),(cy+.090,'navybottle')):
        soft(wx+.022,wx+.074,y-.026,y+.026,.905,.905+m(.125),mt,A,r=.008,wr=0,res=.03);lathe([(m(.0125),0),(m(.0125),m(.010)),(m(.0085),m(.012)),(m(.0042),m(.013)),(m(.0042),m(.026)),(m(.0095),m(.027)),(m(.0095),m(.036)),(1e-4,m(.037))],'silver',A,M=T(wx+.048,y,.905+m(.124)),seg=20);sweep([(wx+.048,y,.905+m(.156)),(wx+.076,y,.905+m(.154))],m(.0085),m(.0068),'silver',A,r=m(.003),side=(0,1,0))
        box(wx+.0738,wx+.0746,y-.016,y+.016,.905+m(.035),.905+m(.085),'paper' if mt!='cream' else 'navybottle',A,b=0)
    # slide rail, hand shower and hose
    ry=-.628;cyl((wx+.045,ry,.985),(wx+.045,ry,1.625),m(.0100),'polished',A,seg=22)
    for z in(1.005,1.605): cyl((wx,ry,z),(wx+.045,ry,z),m(.0085),'polished',A,seg=16);lathe([(1e-4,0),(m(.022),0),(m(.0222),m(.002)),(m(.020),m(.006)),(m(.0085),m(.007))],'polished',A,M=T(wx,ry,z)@Matrix.Rotation(math.pi/2,4,'Y'),seg=28)
    lathe([(m(.0102),m(-.022)),(m(.0175),m(-.020)),(m(.0175),m(.020)),(m(.0102),m(.022))],'polished',A,M=T(wx+.045,ry,1.320),seg=26);tube([(wx+.045,ry,1.320),(wx+.078,ry,1.330)],m(.0088),'polished',A,seg=16)
    q=T(wx+.086,ry,1.330,0,0,24);lathe([(1e-4,m(-.095)),(m(.0085),m(-.094)),(m(.0100),m(-.05)),(m(.0118),m(.02)),(m(.0128),m(.075)),(m(.0110),m(.100))],'polished',A,M=q,seg=24,ang=60)
    hd=q@T(0,0,m(.118))@Matrix.Rotation(math.radians(62),4,'Y');lathe([(1e-4,m(.016)),(m(.018),m(.0145)),(m(.044),m(.0070)),(m(.0512),m(.0020)),(m(.0515),m(-.0030)),(m(.0490),m(-.0055)),(1e-4,m(-.0055))][::-1],'polished',A,M=hd@Matrix.Rotation(math.pi,4,'X'),seg=44,ang=45);lathe([(m(.0455),m(.0061)),(1e-4,m(.0061))][::-1],'nozzle',A,M=hd,seg=36)
    h0=q@Vector((0,0,m(-.095)));h1=Vector((wx+.045,cy+.030,.822-m(.021)));n=26;H=[]
    for i in range(n+1): t=i/n;p=h0.lerp(h1,t);sg=math.sin(math.pi*t);H.append(Vector((p.x+.030*sg,p.y-.020*math.sin(2*math.pi*t),h0.z+(h1.z-h0.z)*t**1.6-.52*sg**1.15*(1-.25*t))))
    tube(H,m(.0066),'hose',A,seg=12);lathe([(m(.0085),0),(m(.0095),m(-.004)),(m(.0095),m(-.018)),(m(.0070),m(-.020))],'polished',A,M=T(*h1),seg=18)
    # floor drain
    dx,dy=1.135,cy;box(dx-.052,dx+.052,dy-.052,dy+.052,.0005,.0032,'steel',A,b=.001)
    for i in range(7): box(dx-.042,dx+.042,dy-.0405+i*.0128,dy-.0365+i*.0128,.0030,.0036,'black',A,b=0)
with N('shk','bath',0):                 # the two ribbed knobs
    for y,sg in((cy-.118,-1),(cy+.118,1)):
        q=T(wx+.045,y,.822)@Matrix.Rotation(-sg*math.pi/2,4,'X');V=[];n=40
        lathe([(m(.0212),m(.002)),(m(.0245),m(.004)),(m(.0250),m(.034)),(m(.0225),m(.0385)),(1e-4,m(.0390))],'polished',A,M=q,seg=44,ang=40)
        for i in range(20): a=i/20*6.2832;box(m(.0238),m(.0258),m(-.0016),m(.0016),m(.008),m(.031),'polished',A,b=.0004,M=q@Matrix.Rotation(a,4,'Z'))
    lathe([(1e-4,0),(m(.0055),0),(m(.0055),m(.0042)),(1e-4,m(.0046))],'red',A,M=T(wx+.045+m(.0245),cy+.118+m(.018),.822)@Matrix.Rotation(math.pi/2,4,'Y'),seg=14)
SHD=T(2.05,-.49,0,rz=-66)@T(-2.10,.44,0)
with N('shdoor','bath',0):              # hinges and square pull of the glass door (as in the video)
    for z in(.28,1.24):
        for s in(-.4465,-.4335): box(2.102,2.150,s-.003,s+.003,z-.034,z+.034,'polished',A,b=.0015,M=SHD)
    for s in(-1,1):
        P=[(2.545,-.441+s*.005,.66),(2.545,-.441+s*.052,.66),(2.545,-.441+s*.052,.66),(2.395,-.441+s*.052,.66),(2.395,-.441+s*.005,.66)];tube(arc(SHD@Vector(P[0]),SHD@Vector(P[1]),SHD@Vector(((2.47),-.441+s*.052,.66)),.012)[:-1]+arc(SHD@Vector((2.47,-.441+s*.052,.66)),SHD@Vector(P[3]),SHD@Vector(P[4]),.012),m(.0085),'polished',A,seg=14)
        for x in(2.545,2.395): lathe([(1e-4,0),(m(.015),0),(m(.015),m(.004)),(1e-4,m(.0045))],'polished',A,M=SHD@T(x,-.441+s*.004,.66)@Matrix.Rotation(-s*math.pi/2,4,'X'),seg=20)
# ================================================================= SEA STAIRS, FURTHER DOWN
with N('sea','out',0):
    for i in range(9,17): x=4.06-i*.20;z=-.16-i*.17;box(x-.10,x+.10,6.60,7.22,z-.025,z,'deck',A,b=.003,grain=1)
    for y in(6.60,7.25): beam((2.52,y,-1.495),(.70,y,-3.045),.04,.13,'rail',A)
    for y in(6.565,7.285): cyl((.98,y,-3.95),(.98,y,-2.62),.034,'rail',A,seg=12)      # posts at the foot of the stairs
exec(open('/home/claude/v4sign.py').read())
exec(open('/home/claude/v5.py').read())
exec(open('/home/claude/v4save.py').read())
