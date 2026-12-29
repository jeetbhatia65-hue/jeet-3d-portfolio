# the butler for the page: finer mesh, waistcoat and warm brown skin painted into the pictures, face shapes, movements -> build/btl.raw + btl_raw.json
import numpy as np,cv2,json,sys,math
from PIL import Image
from scipy import ndimage as ni
sys.path.insert(0,'/home/claude/ppl')
Z=np.load('/home/claude/build/btl_raw.npz');AN=np.load('/home/claude/build/btl_anim.npz');B,W,T,J,uv,cn,mi,par=[Z[k] for k in('B','W','T','J','uv','n','mi','par')];SH=[k[2:] for k in Z.files if k.startswith('d_')];D=np.stack([Z['d_'+k] for k in SH],1)
TX='/home/claude/repos2/rb/Assets/Avatars/Professions/Business_Male_06/Textures/m025_';M17='/home/claude/repos2/rb/Assets/Avatars/Adults/Male_Adult_17/Textures/'
im=lambda k,s=None:np.asarray((lambda a:a.resize((s,s),Image.LANCZOS) if s else a)(Image.open(TX+k+'.tga').convert('RGB'))).astype(np.float32)/255
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));lum=lambda c:c@np.array([.3,.59,.11],np.float32)
# ---------------------------------------------------------------- pictures
S=2048;bc,bn,bs,hc,hn,hs=[im(k) for k in('body_color','body_normal','body_specular','head_color','head_normal','head_specular')]
def posmap(m,s=1024):
    P=np.zeros((s,s,3),np.float32);G=np.zeros((s,s),np.float32);cov=np.zeros((s,s),np.uint8);arm=W[:,[7,8,9,11,12,13]].sum(1)+W[:,22:].sum(1)
    for t,u in zip(T[mi==m],uv[mi==m]):
        q=u*s;x0,y0=np.floor(q.min(0)-1).astype(int);x1,y1=np.ceil(q.max(0)+1).astype(int);x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,s-1),min(y1,s-1)
        if x1<x0 or y1<y0: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);d=(q[1,1]-q[2,1])*(q[0,0]-q[2,0])+(q[2,0]-q[1,0])*(q[0,1]-q[2,1])
        if abs(d)<1e-9: continue
        a=((q[1,1]-q[2,1])*(X-q[2,0])+(q[2,0]-q[1,0])*(Y-q[2,1]))/d;b=((q[2,1]-q[0,1])*(X-q[2,0])+(q[0,0]-q[2,0])*(Y-q[2,1]))/d;c=1-a-b;e=-.6/max(1,math.sqrt(abs(d)));k=(a>=e)&(b>=e)&(c>=e)
        if not k.any(): continue
        w=np.stack([a,b,c],-1)[k];P[y0:y1+1,x0:x1+1][k]=w@B[t];G[y0:y1+1,x0:x1+1][k]=w@arm[t];cov[y0:y1+1,x0:x1+1][k]=1
    i=ni.distance_transform_edt(cov==0,return_distances=False,return_indices=True);return P[i[0],i[1]],G[i[0],i[1]],cov
Pm,Am,Cv=posmap(0);up=lambda a,o=cv2.INTER_LINEAR:cv2.resize(a,(S,S),interpolation=o);P=up(Pm);arm=up(Am);x,y,z=P[...,0],P[...,1],P[...,2];X=np.abs(x);l=lum(bc)
v,u_=np.mgrid[0:S,0:S]/S;hand=(v>.835)&((u_<.255)|(u_>.745));shoe=(v>.70)&(~hand)&((u_<.44)|(u_>.56))&(y<.16);trou=(v<.4395)&((u_<.31)|(u_>.69));shirt=~hand&~shoe&~trou
# skin of the hands and the face: the warm brown of another man of the same library
lab=lambda c:cv2.cvtColor(c.astype(np.float32),cv2.COLOR_RGB2LAB);rgb=lambda c:np.clip(cv2.cvtColor(c.astype(np.float32),cv2.COLOR_LAB2RGB),0,1)
import glob
m17=np.asarray(Image.open([f for f in glob.glob(M17+'*head_color.tga')][0]).convert('RGB')).astype(np.float32)/255
skinmask=lambda c:((c[...,0]-c[...,2])/(c[...,0]+.02)>.22)&(lum(c)>.28)
def cheeks(c): h=c.shape[0];r=c[int(h*.30):int(h*.42),int(h*.36):int(h*.64)];k=skinmask(r);return lab(r)[k]
a_,b_=cheeks(hc),cheeks(m17);print('skin',a_.mean(0),a_.std(0),'->',b_.mean(0),b_.std(0))
TG=np.array([53.5,14.6,24.0])
def brown(c,k,src): q=lab(c);d=q-src;d[...,0]*=1.0;d[...,1]*=.85;o=rgb(d+TG);return c*(1-k[...,None])+o*k[...,None]
hk=ni.gaussian_filter(ss(.12,.24,(hc[...,0]-hc[...,2])/(hc[...,0]+.02))*ss(.10,.26,lum(hc)),1.5);eyebox=(np.mgrid[0:S,0:S][0]/S>.82)&(np.mgrid[0:S,0:S][1]/S>.19)&(np.mgrid[0:S,0:S][1]/S<.36);mouth=(np.mgrid[0:S,0:S][0]/S>.585)&(np.mgrid[0:S,0:S][1]/S<.20);hk[eyebox|mouth]=0
hc2=brown(hc,hk,a_.mean(0));hair=1-ss(.16,.34,lum(hc));hair[eyebox|mouth]=0;hc2=hc2*(1-hair[...,None]*.42);
ey=hc2[eyebox];q=ey.mean(-1,keepdims=True);w_=ss(.45,.75,lum(ey))[...,None];hc2[eyebox]=ey*(1-w_)+(ey*.35+q*np.array([1.0,.965,.93])*.65)*w_*.93;tt=mouth&(lum(hc)>.45)&((hc[...,0]-hc[...,2])/(hc[...,0]+.02)<.45);hc2[tt]=hc2[tt]*.82
hd=bc[hand];hm=hd[skinmask(hd)];bk=np.where(hand,ss(.10,.22,(bc[...,0]-bc[...,2])/(bc[...,0]+.02)),0).astype(np.float32);bc2=brown(bc,ni.gaussian_filter(bk,1.),lab(hm[None])[0].mean(0));print('hands',lab(hm[None])[0].mean(0))
# cloth
rng=np.random.default_rng(5);wv=rng.normal(0,1,(S,S)).astype(np.float32);weave=(ni.gaussian_filter(wv,(.6,3.2))+ni.gaussian_filter(rng.normal(0,1,(S,S)).astype(np.float32),(3.2,.6)));weave/=weave.std()
bl=ni.gaussian_filter(l,14);det=np.clip(l/np.maximum(bl,.02),.72,1.28)
SAND=np.array([.655,.575,.455],np.float32);WHITE=np.array([.905,.900,.885],np.float32)
o=bc2.copy();o[shirt]=(WHITE*np.clip(l/.86,.25,1.06)[...,None]**.9)[shirt];o[trou]=(SAND*(1+.55*(det-1)+.028*weave)[...,None])[trou];belt=trou&(v<.022);o[belt]=(np.array([.20,.125,.075])*(.6+1.2*l/.12)[...,None].clip(.5,1.8))[belt];o[shoe]=(np.array([.215,.130,.075])*(.55+3.2*l)[...,None].clip(.5,2.2))[shoe]
# waistcoat, drawn by where each point lies on the body
front=z>-.012;ah=np.interp(y,[1.02,1.18,1.25,1.30,1.36,1.42,1.47,1.53],[.30,.30,.215,.180,.160,.150,.146,.142]);nk=np.interp(y,[1.0,1.215,1.30,1.38,1.44,1.50,1.56],[-.02,.0,.036,.062,.074,.082,.088])
d_arm=ah-X;d_nk=np.where(front,X-nk,.05);d_back=np.where(~front,1.520-y,.05);lowf=1.000-.030*np.clip(1-np.abs(X-.055)/.055,0,1);d_low=np.where(front,y-lowf,y-1.012)
d=np.minimum(np.minimum(d_arm,d_nk),np.minimum(d_back,d_low));d=np.where((arm>.46)|hand|shoe|((v>.7045)&shirt&(u_>.32)&(u_<.68))|((v>.44)&((u_<.312)|(u_>.688))),-.02,d);collar=(np.abs(x)<.10)&(y>1.475)&(l<2);px=.0011
ves=ss(-px,px,d);fold=1+.30*(det-1)*1.0;c_=SAND*.80*np.array([1.0,.985,.97]);vc=c_*(fold+.030*weave)[...,None]
seam=lambda dd,w:np.exp(-(dd/w)**2);edge=seam(d-.0055,.0011)*.30+seam(d,.0016)*.45;cl=np.where(front&(y<1.232)&(y>.965),seam(x-.0125,.0013),0)*.60;vc*=(1-np.clip(edge+cl,0,.8))[...,None]
for s in(-1,1):
    py=1.098+.10*(X-.085)*1.0;pk=(np.abs(X-.088)<.042)&(np.sign(x)==s)&front;vc*=(1-np.where(pk,np.clip(seam(y-py,.0014)*.55+seam(y-py-.011,.0014)*.40,0,.8),0))[...,None]
Hh=np.zeros((S,S),np.float32);Hh+=ves*1.0
for by in(1.045,1.090,1.135,1.180,1.222):
    r=np.where(front,np.hypot(x+.001,(y-by)),9);bt=ss(.0068,.0058,r);vc=vc*(1-.35*(ss(.0100,.0066,np.where(front,np.hypot(x+.001,y-by+.0016),9))-bt).clip(0,1))[...,None];vc=vc*(1-bt[...,None])+np.array([.155,.098,.062])*(1+.35*ss(.0062,.002,r)-.75*(ss(.0011,.0006,np.hypot(X*0+np.abs(x+.001)-.0016,np.abs(y-by)-.0016))))[...,None]*bt[...,None];Hh+=bt*.9
o=o*(1-ves[...,None])+vc*ves[...,None]
# relief: softer folds under the waistcoat, a raised rim, buttons
n=bn*2-1;kf=1-.45*ves;n[...,0]*=kf;n[...,1]*=kf;n[...,:2][belt]*=np.where((d[belt]>0)[...,None],.1,1)
gx=ni.gaussian_filter(Hh,(1.1,1.1),order=(0,1))*2.6;gy=ni.gaussian_filter(Hh,(1.1,1.1),order=(1,0))*2.6;n[...,0]-=gx;n[...,1]+=gy
cl_=(trou|(ves>.5));n[...,0]+=np.where(cl_,ni.gaussian_filter(wv,(.6,2.4))*.22,0);n[...,1]+=np.where(cl_,ni.gaussian_filter(wv[::-1],(2.4,.6))*.22,0)
gloss=np.where(hand,np.clip(lum(bs)*2.2,.10,.75),np.where(shoe,.62,np.where(belt,.55,.06)));gloss=np.where(Hh-ves>.4,.6,gloss)
sk=np.where(hand,bk,0)
def nout(n,g): n=n/np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-6);return np.dstack([n[...,0]*.5+.5,n[...,1]*.5+.5,g])
hg=np.clip(lum(hs)*2.6,.05,.8);hg[eyebox]=1.;hg[mouth]=np.clip(lum(hs)[mouth]*1.6+.45,0,1);nh=hn*2-1
hb=ni.gaussian_filter(nh[...,:2],(1.0,1.0,0));nh[...,:2]=hb
def save(name,a,s,q,alpha=None):
    b=Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).resize((s,s),Image.LANCZOS)
    if alpha is not None: b=Image.merge('RGBA',(*b.split(),Image.fromarray((np.clip(alpha,0,1)*127+128.5).astype(np.uint8)).resize((s,s),Image.LANCZOS)))
    f=f'/home/claude/b2/tex/ppl_btl_{name}.webp';b.save(f,quality=q,method=6,exact=True,alpha_quality=80);import os;print(name,s,os.path.getsize(f)//1024,'KB')
i=ni.distance_transform_edt(up(Cv,cv2.INTER_NEAREST)==0,return_distances=False,return_indices=True);o=o[i[0],i[1]];n=n[i[0],i[1]]
_,_,Ch=posmap(1);j=ni.distance_transform_edt(up(Ch,cv2.INTER_NEAREST)==0,return_distances=False,return_indices=True);hc2=hc2[j[0],j[1]]
save('body_c',o,1536,86,alpha=sk);save('body_n',nout(n,gloss),1024,90);hsk=np.maximum(hk,0);save('head_c',hc2,1024,90,alpha=hsk);save('head_n',nout(nh,hg),1024,90)
Image.fromarray((np.clip(o,0,1)*255).astype(np.uint8)).resize((900,900)).save('/home/claude/work/bv.jpg',quality=88);Image.fromarray((np.clip(hc2,0,1)*255).astype(np.uint8)).resize((900,900)).save('/home/claude/work/hv.jpg',quality=88)
if 'tex' in sys.argv: sys.exit()
# ---------------------------------------------------------------- mesh
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
bvh=BVHTree.FromPolygons([Vector(q) for q in B.tolist()],T.tolist());N0=np.zeros_like(B);f=np.cross(B[T[:,1]]-B[T[:,0]],B[T[:,2]]-B[T[:,0]])
for k in range(3): np.add.at(N0,T[:,k],f)
N0/=np.linalg.norm(N0,axis=1,keepdims=True)+1e-12
_,wi=np.unique(np.round(B*1e4),axis=0,return_inverse=True);wi=wi.ravel()
def welded(m): # one smooth direction per place, from the directions that came with the model
    a=np.zeros((wi.max()+1,3));t=T[mi==m];np.add.at(a,wi[t.reshape(-1)],cn[mi==m].reshape(-1,3));a/=np.linalg.norm(a,axis=1,keepdims=True)+1e-12;return a[wi]
Ns=np.where(np.isin(np.arange(len(B)),T[mi==1])[:,None],welded(1),welded(0))
k=np.arange(64)+.5;ph=np.arccos(1-2*k/64);th=math.pi*(1+5**.5)*k;Dr=np.stack([np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)],1)
def ao(p,n):
    d=Dr@n;s=w=0.;q=Vector(p+n*.004)
    for j in np.nonzero(d>.08)[0]: h=bvh.ray_cast(q,Vector(Dr[j]),.40);w+=d[j];s+=d[j] if h[0] is None else d[j]*min(1,h[3]/.40)**.8*.75
    return s/w if w else .8
AO=np.array([ao(p,n_) for p,n_ in zip(B,Ns)]);print('ao',AO.mean())
def part(m,fine):
    t=T[mi==m];u=uv[mi==m];c=cn[mi==m];key=np.column_stack([t.reshape(-1),np.round(u.reshape(-1,2)*8192),np.round(c.reshape(-1,3)*40)]);_,fi,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();vi=t.reshape(-1)[fi];F=inv.reshape(-1,3);U=u.reshape(-1,2)[fi];Nn=c.reshape(-1,3)[fi]
    d=dict(p=B[vi],g=welded(m)[vi],n=Nn,u=U,w=W[vi],a=AO[vi],m=D[vi])
    if fine: # curved triangles: every edge gets a middle point that lies on the rounded surface
        E=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1);e,ei=np.unique(E,axis=0,return_inverse=True);ei=ei.ravel();a,b=e[:,0],e[:,1];nv=len(vi);mm=(d['p'][a]+d['p'][b])/2;pr=lambda q:mm-((mm-d['p'][q])*d['g'][q]).sum(1,keepdims=True)*d['g'][q]
        sharp=(d['g'][a]*d['g'][b]).sum(1);al=.72*np.clip((sharp-.05)/.45,0,1)[:,None];P2=mm*(1-al)+(pr(a)+pr(b))/2*al
        q={k_:np.concatenate([x_,(x_[a]+x_[b])/2]) for k_,x_ in d.items()};q['p']=np.concatenate([d['p'],P2])
        for k_ in('n','g'): q[k_]/=np.linalg.norm(q[k_],axis=1,keepdims=True)+1e-9
        n3=len(F);i0,i1,i2=nv+ei[:n3],nv+ei[n3:2*n3],nv+ei[2*n3:];F=np.vstack([np.stack([F[:,0],i0,i2],1),np.stack([F[:,1],i1,i0],1),np.stack([F[:,2],i2,i1],1),np.stack([i0,i1,i2],1)]);d=q
    return d,F
raw=bytearray();G=[]
def put(a): b=a.tobytes();r=[len(raw),len(b)];raw.extend(b);raw.extend(b'\0'*((-len(raw))%4));return r
def code(m,u): # what a point is made of: 0 skin or cloth by picture, 3 eye, 4 inside of the mouth
    if m==0: return np.zeros(len(u))
    e=(u[:,1]>.82)&(u[:,0]>.19)&(u[:,0]<.36);mo=(u[:,1]>.585)&(u[:,0]<.20);return np.where(e,3,np.where(mo,4,0))
for m,nm in((0,'body'),(1,'head')):
    for lod in(0,1):
        d,F=part(m,lod==0);p=d['p'];lo,hi=p.min(0),np.maximum(np.ptp(p,axis=0),1e-5);nv=len(p);q=np.zeros((nv,4),np.uint16);q[:,:3]=np.round((p-lo)/hi*65535);nn=np.zeros((nv,4),np.int8);nn[:,:3]=np.round(np.clip(d['n'],-1,1)*127);nn[:,3]=np.round(np.clip(d['a'],0,1)*127)
        U=d['u'];ul,uh=U.min(0),np.maximum(np.ptp(U,axis=0),1e-5);o_=np.argsort(-d['w'],1)[:,:4];ww=np.take_along_axis(d['w'],o_,1);ww/=ww.sum(1,keepdims=True);w8=np.round(ww*255).astype(int);w8[:,0]+=255-w8.sum(1);j8=o_.astype(np.uint8);w8[:,3]=np.round(code(m,U)/5*255)      # the fourth weight is what is missing to one; its place holds the material
        g=dict(n=nm,lod=lod,nv=nv,ni=F.size,box=[round(float(v_),5) for v_ in(*lo,*hi)],pos=put(q),nrm=put(nn),uv=put(np.round((U-ul)/uh*65535).astype(np.uint16)),ub=[round(float(v_),5) for v_ in(*ul,*uh)],jnt=put(j8),wgt=put(w8.astype(np.uint8)),idx=put(F.astype(np.uint32)))
        if m==1 and lod==0:
            g['mor']=[]
            for k_,nm_ in enumerate(SH): a=d['m'][:,k_];sc=max(np.abs(a).max(),1e-5);b_=np.zeros((nv,4),np.int8);b_[:,:3]=np.round(a/sc*127);g['mor'].append(dict(n=nm_,s=round(float(sc),5),d=put(b_)))
        G.append(g);print(nm,lod,nv,len(F))
# ---------------------------------------------------------------- movements
CLP=dict(idle=('m_idle_neutral_02',0,15.5,10),talk=('m_gestic_talk_neutral_02',3.2,28.4,14),talk2=('m_gestic_talk_neutral_01',.8,10.6,14),hands=('m_moderate_01',.2,18.2,14),nod=('m_gestic_listen_accept_01',0,3.7,14),walk=('m_walk_neutral_01',0,99,20),show=('m_gestic_presentation_right_01',4.05,4.75,10),point=('m_gestic_presentation_right_01',12.0,12.4,10),grip=('m_try_door_outwards',.80,1.0,10))
CL={}
for k_,(src,a,b,fps) in CLP.items():
    q,p=AN[src+':q'],AN[src+':p'];n1=min(len(q)-1,int(b*20));t_=np.arange(a*20,n1+1e-6,20/fps);i0=np.floor(t_).astype(int);i1=np.minimum(i0+1,len(q)-1);fr=(t_-i0)[:,None,None];qa,qb=q[i0],q[i1];qb=qb*np.sign((qa*qb).sum(-1,keepdims=True)+1e-9);Q=qa*(1-fr)+qb*fr;Q/=np.linalg.norm(Q,axis=-1,keepdims=True);Pp=p[i0]*(1-fr[...,0])+p[i1]*fr[...,0]
    if k_=='walk': Q,Pp=Q[:-1] if np.abs((Q[0]*Q[-1]).sum(-1)).min()>.9995 else Q,Pp[:len(Q)-1] if np.abs((Q[0]*Q[-1]).sum(-1)).min()>.9995 else Pp;Pp=Pp[:len(Q)]
    v_=float((2*Pp[-1,2]-Pp[-2,2]-Pp[0,2])/len(Pp)*fps) if k_=='walk' else 0
    CL[k_]=dict(n=len(Q),fps=fps,v=round(v_,4),q=put(np.round(Q*32767).astype(np.int16)),p=put(np.round(np.c_[Pp,np.zeros(len(Pp))]*8192).astype(np.int16)));print(k_,len(Q),'speed',round(v_*J[0,1],2),'loop gap',round(float(np.degrees(2*np.arccos(np.clip(np.abs((Q[0]*Q[-1]).sum(-1)),0,1))).max()),1))
json.dump(dict(geo=G,clips=CL,J=[round(float(v_),4) for v_ in J.ravel()],par=[int(v_) for v_ in par],hip=round(float(J[0,1]),4),shapes=SH),open('/home/claude/build/btl_raw.json','w'));open('/home/claude/build/btl.raw','wb').write(raw);print('raw MB',len(raw)/1e6)
