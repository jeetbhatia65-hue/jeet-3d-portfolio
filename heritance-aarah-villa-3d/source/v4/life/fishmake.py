# sea life for the lagoon. Canonical frame: X forward (nose), Y up, Z right; metres. Library fish: BabylonJS Assets (CC BY 4.0), repainted; the rest is modelled here
import bpy,sys,numpy as np,math,json
from PIL import Image,ImageFilter
from scipy import ndimage as ni
sys.path.insert(0,'/home/claude/life');exec(open('/home/claude/life/ex2.py').read().split("out={}")[0])
rng=np.random.default_rng(5);C=512;AT=np.zeros((1024,2048,3),np.float32);SP={}
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def canon(v,L): # library fish look towards -y with z up
    p=np.stack([-v[:,1],v[:,2],-v[:,0]],1);c=(p.max(0)+p.min(0))/2;p=p-c;return p*(L/np.ptp(p[:,0]))
def normals(p,t):
    n=np.zeros_like(p);f=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]])
    for k in range(3): np.add.at(n,t[:,k],f)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def raster(uv,attr,t3,H,W):
    """attr (tris,3,k) painted into a W x H map through uv (tris,3,2), v downwards"""
    k=attr.shape[2];O=np.zeros((H,W,k),np.float32);M=np.zeros((H,W),bool)
    for q,a in zip(uv*[W,H]-.5,attr):
        x0,y0=np.floor(q.min(0)).astype(int)-1;x1,y1=np.ceil(q.max(0)).astype(int)+1;x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,W-1),min(y1,H-1)
        if x1<x0 or y1<y0: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));d=(q[1,1]-q[2,1])*(q[0,0]-q[2,0])+(q[2,0]-q[1,0])*(q[0,1]-q[2,1])
        if abs(d)<1e-9: continue
        a0=((q[1,1]-q[2,1])*(X-q[2,0])+(q[2,0]-q[1,0])*(Y-q[2,1]))/d;a1=((q[2,1]-q[0,1])*(X-q[2,0])+(q[0,0]-q[2,0])*(Y-q[2,1]))/d;a2=1-a0-a1;m=(a0>-.02)&(a1>-.02)&(a2>-.02);v=a0[...,None]*a[0]+a1[...,None]*a[1]+a2[...,None]*a[2];O[y0:y1+1,x0:x1+1][m]=v[m];M[y0:y1+1,x0:x1+1]|=m
    ix=ni.distance_transform_edt(~M,return_distances=False,return_indices=True);return O[ix[0],ix[1]],M
img=lambda f,s=C:np.asarray(Image.open('/home/claude/life/'+f).convert('RGB').resize((s,s),Image.LANCZOS)).astype(np.float32)/255
lum=lambda a:(a@np.array([.3,.59,.11],np.float32))[...,None]
def nshade(f): n=img(f)*2-1;return np.clip(1+.55*(n[...,1:2]*.8-n[...,0:1]*.3),.55,1.4)
def put(cell,im): r,c=divmod(cell,4);AT[r*C:r*C+im.shape[0],c*C:c*C+im.shape[1]]=np.clip(im,0,1)
def add(name,p,t,uv3,cell,box,L):
    """uv3 (tris,3,2) in 0..1 of the cell part box=(x0,y0,w,h) pixels"""
    r,c=divmod(cell,4);q=uv3*[box[2],box[3]]+[c*C+box[0],r*C+box[1]];q=q/[2048,1024];n=normals(p,t);k=np.concatenate([t.reshape(-1,1).astype(np.int64),np.round(q.reshape(-1,2)*16384).astype(np.int64)],1);u,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);vi=u[:,0].astype(int);SP[name]=dict(p=p[vi].astype(np.float32),n=n[vi].astype(np.float32),uv=q.reshape(-1,2)[ix].astype(np.float32),t=inv.reshape(-1,3).astype(np.int32),L=L);print(name,len(vi),'v',len(t),'t','size',np.ptp(p,axis=0).round(3))
# ------------------------------------------------------------- library reef fish
reset();bpy.ops.import_scene.gltf(filepath=B+'fish.glb')
for a in bpy.data.objects:
    if a.type=='ARMATURE': a.data.pose_position='REST'
bpy.context.view_layer.update();SRC={}
for o in [o for o in bpy.data.objects if o.type=='MESH' and len(o.data.vertices)>100]:
    v,t,uv=grab(o);v,t=weld(v,t);n=len(v);c=connected_components(coo_matrix((np.ones(len(t)*3),(t.ravel(),np.roll(t,1,1).ravel())),shape=(n,n)),directed=False)[1];k=c[0];m=c[t[:,0]]==k;ids=np.unique(t[m]);mp=np.full(n,-1);mp[ids]=np.arange(len(ids));uu=uv[m].copy();uu[...,1]=1-uu[...,1];SRC[o.data.materials[0].name.split(':')[0]]=(v[ids],mp[t[m]],uu)
def lib(name,src,L,cell,col,ao,nr,fn):
    v,t,uv=SRC[src];p=canon(v,L);P,M=raster(uv,np.concatenate([p[t],normals(p,t)[t]],2),t,C,C);x=(P[...,0]/L+.5)[...,None];y=(P[...,1]/np.ptp(p[:,1])+.5)[...,None];put(cell,fn(img(col),x,y,P)*(.35+.65*lum(img(ao)))*nshade(nr));add(name,p,t,uv,cell,(0,0,C,C),L)
mix=lambda a,b,k:a*(1-k)+b*k
ss=lambda a,b,x:(lambda q:q*q*(3-2*q))(np.clip((x-a)/(b-a),0,1))
V3=lambda *c:np.array(c,np.float32)/255
nzf=lambda s,seed=0:ni.gaussian_filter(np.random.default_rng(seed).normal(0,1,(C,C)),s,mode='wrap')*s*2.2
def f_blue(a,x,y,P): # powder blue surgeonfish: softer, slightly mottled blue
    b=np.clip((a[...,2:3]-a[...,0:1])*1.6,0,1)*(a[...,1:2]<.55);tgt=mix(V3(70,132,206),V3(120,176,226),lum(a))*(1+.10*nzf(6)[...,None]+.05*nzf(1.5,1)[...,None]);r=mix(a*[.92,.92,.80],tgt,b*.86);return r
lib('blue','blue_tang1',.21,0,'tx_fish_Image_5.png','tx_fish_Image_7.png','tx_fish_Image_8.png',f_blue)
lib('moor','moorish1',.20,1,'tx_fish_Image_14.png','tx_fish_Image_16.png','tx_fish_Image_17.png',lambda a,x,y,P:np.clip(a*[.95,.88,.80]+.03+.02*nzf(3)[...,None],.02,.95))
lib('clown','Clown1',.095,2,'tx_fish_Image_0.png','tx_fish_Image_2.png','tx_fish_Image_3.png',lambda a,x,y,P:a*[1,.96,.92])
def f_conv(a,x,y,P): # convict surgeonfish: pale olive silver with thin black bars
    l=lum(a);r=mix(V3(206,204,150),V3(228,230,206),ss(.75,.2,y))*(.45+.75*l)
    for c in(.90,.745,.62,.50,.385,.20): r=mix(r,V3(26,26,24),np.exp(-((x-c-.02*(y-.5))/.0085)**2)*ss(.22,.34,y))
    eye=np.linalg.norm(a-V3(20,18,14),axis=-1,keepdims=True)<.16;return np.where(eye,a,r)
lib('conv','Yellow1',.17,3,'tx_fish_Image_9.png','tx_fish_Image_11.png','tx_fish_Image_12.png',f_conv)
# ------------------------------------------------------------- snapper body with a side-on map: blue-stripe snapper and parrotfish
reset();bpy.ops.import_scene.gltf(filepath=B+'Demos/UnderWaterScene/fish/greySnapper_vertColor.glb');o=[o for o in bpy.data.objects if o.type=='MESH'][0];md=o.modifiers.new('d','DECIMATE');md.ratio=.40;bpy.context.view_layer.update();v,t,_=grab(o);v,t=weld(v,t,3e-4);t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,2]!=t[:,0])];p=canon(v,.27)
def side(p,t,W,H): lo,hi=p.min(0),p.max(0);q=np.stack([1-(p[:,0]-lo[0])/(hi[0]-lo[0]),1-(p[:,1]-lo[1])/(hi[1]-lo[1])],1);return (q*[1-8/W,1-8/H]+[4/W,4/H])[t]
SC=np.asarray(Image.open('/home/claude/life/tx_barra_Image_0.png').convert('RGB')).astype(np.float32)/255;SC=SC[330:560,760:1420];SC=lum(SC);SC=SC/ni.gaussian_filter(SC[...,0],24)[...,None];SCL=np.asarray(Image.fromarray((np.clip(SC[...,0]*.5,0,1)*255).astype(np.uint8)).resize((512,190),Image.LANCZOS)).astype(np.float32)/127.5;SCL=np.vstack([SCL,SCL[::-1]])[:256];SCL=1+(np.tile(np.asarray(Image.fromarray(np.clip(SCL*127,0,255).astype(np.uint8)).resize((300,150),Image.LANCZOS)).astype(np.float32)/127,(2,2))[:256,:512]-1)*.62;SCL=SCL[...,None]
Y_,X_=np.mgrid[0:256,0:512];X=(X_/511.)[...,None].astype(np.float32);Yy=(1-Y_/255.)[...,None].astype(np.float32)   # X 0 nose .. 1 tail, Yy 0 belly .. 1 back
def body(X,Y,mid=.47,h=.30): return None
def eye(r,ex,ey,rad,ring=(214,206,170),asp=2.0):
    d=np.hypot((X-ex)*asp,(Yy-ey))/rad;r=mix(r,V3(*ring),ss(1.12,1.0,d));r=mix(r,V3(10,10,12),ss(.66,.56,d));return mix(r,V3(245,248,250),ss(.20,.12,np.hypot((X-ex+.004)*asp/rad,(Yy-ey-.012)/rad)))
gill=lambda gx:np.exp(-((X-gx-.05*np.sqrt(np.clip(1-((Yy-.46)/.26)**2,0,1)))/.006)**2)*(np.abs(Yy-.46)<.25)
r=mix(V3(238,186,58),V3(248,232,176),ss(.55,.18,Yy));fin=((Yy>.80)|(Yy<.13)|(X>.84));r=np.where(fin,V3(242,190,44)*(.80+.30*np.sin(X*230+Yy*40)**2),r*(.62+.40*np.clip(SCL,.5,1.5)))
for c in(.70,.615,.525,.435): s=np.exp(-((Yy-c-.05*np.sin((X-.15)*3.0)*(1 if c>.5 else .4))/.0125)**2)*ss(.10,.16,X)*ss(.84,.74,X);r=mix(r,V3(96,170,226),s*.92)
r=r*(1-.45*gill(.235));r=eye(r,.150,.525,.046,(236,214,120));snap=r
g=X*1.0;r=mix(V3(34,150,150),V3(66,120,186),ss(.2,.9,X))*(.55+.50*np.clip(SCL,.4,1.6));r=mix(r,V3(206,110,140),np.clip(.42*(np.sin(X*150+np.sin(Yy*60)*1.2)>.35),0,1)*ss(.30,.38,X)*(~fin));r=np.where(fin,mix(V3(60,190,190),V3(226,120,150),(np.sin(Yy*60)*.5+.5))*(.8+.25*np.sin(X*220+Yy*40)**2),r)
for (ax,ay,bx,by) in((.02,.50,.16,.52),(.03,.44,.17,.40),(.10,.66,.20,.70)): d=np.abs((by-ay)*(X-ax)-(bx-ax)*(Yy-ay))/math.hypot(bx-ax,by-ay);r=mix(r,V3(232,128,150),np.exp(-(d/.012)**2)*(X>ax)*(X<bx))
parr=eye(r*(1-.35*gill(.235)),.150,.525,.038,(240,170,90));put(4,np.vstack([snap,parr]));add('snap',p,t,side(p,t,512,256),4,(0,0,512,256),.27);add('parr',p*(.40/.27),t,side(p,t,512,256),4,(0,256,512,256),.40)
# ------------------------------------------------------------- lofted fish
def loft(L,prof,fins,n=26,m=14):
    """prof: x(0 nose..1), half height, half width, centre y (fractions of L)"""
    P=[];T=[];xs=np.linspace(0,1,n)**1.0;f=lambda k:np.interp(xs,[q[0] for q in prof],[q[k] for q in prof]);h,w,cy=f(1),f(2),f(3)
    for i in range(n):
        for j in range(m): a=j/m*2*math.pi;P.append(((.5-xs[i])*L,(cy[i]+h[i]*math.sin(a))*L,w[i]*math.cos(a)*L))
    for i in range(n-1):
        for j in range(m): a,b=i*m+j,i*m+(j+1)%m;T+= [(a,b,a+m),(b,b+m,a+m)]
    P=np.array(P);T=np.array(T);c=P.mean(0);f0=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);out=(P[T].mean(1)-np.stack([P[T].mean(1)[:,0],np.interp(P[T].mean(1)[:,0],((.5-xs)*L)[::-1],(cy*L)[::-1]),0*T[:,0]],1));
    if (f0*out).sum()<0: T=T[:,::-1]
    P=list(map(tuple,P));T=list(map(tuple,T))
    for poly in fins:   # flat fins, drawn from both sides
        z=.0;b=len(P);q=[((.5-a)*L,c_*L,(d*L if len(e)==0 else d*L)) for a,c_,d,*e in poly];cc=tuple(np.mean(q,axis=0));P+=q+[cc]
        P+=q+[cc];k=len(q)+1
        for i in range(len(q)): j=(i+1)%len(q);T+= [(b+i,b+j,b+len(q)),(b+k+j,b+k+i,b+k+len(q))]
    return np.array(P,float),np.array(T)
fus=loft(.24,[(0,.004,.003,0),(.03,.028,.018,0),(.10,.062,.038,.004),(.25,.108,.058,.006),(.42,.122,.062,.004),(.62,.092,.046,.002),(.80,.044,.022,0),(.89,.026,.012,0),(.92,.026,.006,0)],
 [[(.28,.105,0),(.36,.165,0),(.55,.150,0),(.72,.100,0),(.78,.055,0),(.55,.085,0)],[(.60,-.080,0),(.64,-.130,0),(.76,-.085,0),(.79,-.045,0)],[(.90,.020,0),(1.0,.165,0),(.955,.02,0),(.955,-.02,0),(1.0,-.165,0),(.90,-.020,0)],[(.24,-.02,.056),(.40,-.045,.095),(.37,-.075,.085),(.25,-.045,.056)],[(.24,-.02,-.056),(.40,-.045,-.095),(.37,-.075,-.085),(.25,-.045,-.056)]],n=22,m=12)
nee=loft(.72,[(0,.0022,.0022,0),(.10,.0045,.0040,0),(.17,.010,.0085,.001),(.21,.019,.0155,.002),(.27,.0265,.021,.002),(.45,.030,.0235,0),(.70,.028,.021,0),(.84,.018,.013,0),(.93,.010,.006,0),(.95,.010,.004,0)],
 [[(.70,.026,0),(.735,.072,0),(.78,.045,0),(.88,.022,0),(.86,.016,0)],[(.70,-.026,0),(.735,-.075,0),(.78,-.047,0),(.88,-.022,0),(.86,-.016,0)],[(.94,.008,0),(1.0,.055,0),(.972,.004,0),(.972,-.006,0),(1.0,-.075,0),(.94,-.008,0)],[(.27,.0,.020),(.345,-.006,.044),(.335,-.020,.040),(.275,-.012,.020)],[(.27,.0,-.020),(.345,-.006,-.044),(.335,-.020,-.040),(.275,-.012,-.020)]],n=30,m=10)
half=lambda a:a[::2]
rf=mix(V3(92,158,214),V3(214,232,240),ss(.50,.24,Yy))*(.66+.36*np.clip(SCL,.5,1.5));rf=mix(rf,V3(236,206,66),ss(.52,.66,Yy+.10*ss(.3,.9,X)));rf=mix(rf,V3(240,206,60),ss(.86,.92,X));rf=eye(rf,.055,.53,.050,(230,232,226),1.4);rf=rf*(1-.35*gill(.16))
rn=mix(V3(226,230,228),V3(158,178,184),ss(.46,.56,Yy));rn=mix(rn,V3(58,92,88),ss(.55,.64,Yy));rn=mix(rn,V3(236,246,250),np.exp(-((Yy-.505)/.018)**2)*ss(.2,.3,X)*.9);rn=rn*(.86+.18*np.clip(SCL,.5,1.5));dd=np.hypot((X-.198)*5.0,(Yy-.525))/.040;rn=mix(rn,V3(236,226,170),ss(1.15,1,dd));rn=mix(rn,V3(10,12,14),ss(.62,.5,dd))
put(5,np.vstack([rf,rn]));add('fusi',*fus,side(*fus,512,256),5,(0,0,512,256),.24);add('need',*nee,side(*nee,512,256),5,(0,256,512,256),.72)
exec(open('/home/claude/life/fishmake2.py').read())
