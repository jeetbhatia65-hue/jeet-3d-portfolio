# the guests: MakeHuman adults in swimwear and Rocketbox people in beach clothes -> one common format (atlas 1024 x 1536, 22 bones)
import numpy as np,sys,os,math,json
sys.path.insert(0,'/home/claude/ppl');sys.path.insert(0,'/home/claude/life')
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as ni
import mh;from mh import *
from clips import align,quat
AW,AH=1024,1536;rng=np.random.default_rng(3)
mix=lambda a,b,k:a*(1-k)+b*k
ss=lambda a,b,x:(lambda q:q*q*(3-2*q))(np.clip((x-a)/(b-a),0,1))
V3=lambda *c:np.array(c,np.float32)/255
def nz2(h,w,s,k): return (ni.gaussian_filter(np.random.default_rng(k).normal(0,1,(h,w)),s,mode='wrap')*s*2.2)[...,None]
BODY=[i for i,g in enumerate(BG) if g=='body'];TIGHT=[i for i,g in enumerate(BG) if g=='helper-tights'];SKIRT=[i for i,g in enumerate(BG) if g=='helper-skirt'];EYE=[i for i,g in enumerate(BG) if g in('helper-l-eye','helper-r-eye')]
# --------- swimwear and wraps: cut out in a flat front/back pattern (base mesh, decimetres)
CX,CY0,CY1=2.75,-3.15,6.35                # pattern window: x -CX..CX, y CY0..CY1 ; front half left, back half right
def cloth_uv(p,back): u=(p[:,0]/CX*.5+.5)*.5;return np.stack([np.clip(u,.002,.498)+np.where(back,.5,0),(CY1-p[:,1])/(CY1-CY0)],1)
PH,PW=448,512                             # pixels of the pattern picture
_y,_x=np.mgrid[0:PH,0:PW];PBACK=_x>=PW//2;PX=((_x%(PW//2))+.5)/(PW/2)*2*CX-CX;PY=CY1-(_y+.5)/PH*(CY1-CY0);AX_=np.abs(PX)
def cut_trunks(len_=-1.95): return (PY<1.72+.10*np.where(PBACK,1,-1)*np.cos(PX))&(PY>len_-.10*np.abs(AX_-1.5))
def cut_onepiece(high=1.02,back=3.55,neck=4.30):
    leg=np.where(PBACK,-.10+np.maximum(AX_-.55,0)*high*1.25,.12+np.maximum(AX_-.22,0)*high);bod=(PY>leg)&(PY<np.where(PBACK,back+.35*np.minimum(AX_,1.4)**2*.8,neck+.62*np.minimum(AX_/1.0,1.2)**2.2));side=AX_<np.where(PY>3.9,1.92-(PY-3.9)*1.05,2.6)
    c=.98+.055*(PY-4.3);strap=(np.abs(AX_-c)<.155)&(PY>3.2)&(PY<6.3);return (bod&side)|strap
def cut_tank(low=1.2): 
    return ((PY>low)&(PY<np.where(PBACK,4.9,4.45)+.55*np.minimum(AX_,1.2)**2*.5)&(AX_<np.where(PY>4.0,1.95-(PY-4.0)*.62,2.6)))|((np.abs(AX_-1.02)<.27)&(PY>3.5)&(PY<6.3))
_at=((AX_-1.68)*.636-(PY-5.25)*.772)/2.28;_as=(AX_-1.68)*.772+(PY-5.25)*.636
def armt(p): return ((np.abs(p[:,0])-1.68)*.636-(p[:,1]-5.25)*.772)/2.28
def cut_tee(low=.55,neck=5.05,sl=.62,v=0): 
    body=(PY>low)&(AX_<np.where(PY>4.0,2.05,2.6))&(PY<np.where(PBACK,5.55,neck-v)+np.where(PBACK,.25,.95 if not v else 1.35)*np.minimum(AX_/(.85 if not v else .62),1.3)**2);slv=(_at>-.45)&(_at<sl)&(np.abs(_as)<1.0)&(AX_>1.2);return body|slv
def cut_shorts(len_=-1.15): return (PY<1.95)&(PY>len_-.12*np.abs(AX_-1.3))
def soft(m,s=.8): return np.clip((ni.gaussian_filter(m.astype(np.float32),s)-.35)/.30,0,1)
def flowers(base,cols,n,r,seed,leaf=None):
    im=Image.new('RGB',(PW*2,PH*2),tuple(int(c) for c in base));d=ImageDraw.Draw(im);g=np.random.default_rng(seed)
    if leaf:
        for _ in range(n*2):
            x,y,a=g.uniform(0,PW*2),g.uniform(0,PH*2),g.uniform(0,6.28);L=r*g.uniform(2.2,3.4)*2
            for k in range(9):
                t=k/8;cx,cy=x+math.cos(a)*L*(t-.5),y+math.sin(a)*L*(t-.5);w=L*.42*math.sin(math.pi*min(1,.12+t*.9))
                for s in(-1,1): b=a+s*1.05;d.line((cx,cy,cx+math.cos(b)*w,cy+math.sin(b)*w),fill=leaf,width=max(3,int(r*.30)))
            d.line((x-math.cos(a)*L*.5,y-math.sin(a)*L*.5,x+math.cos(a)*L*.5,y+math.sin(a)*L*.5),fill=leaf,width=3)
    P=[]
    for _ in range(4000):
        x,y=g.uniform(0,PW*2),g.uniform(0,PH*2)
        if len(P)>=n: break
        if all(math.hypot(x-a,y-b)>r*4.6 for a,b in P): P.append((x,y))
    for x,y in P:
        c=cols[int(g.integers(len(cols)))];a0=g.uniform(0,6.28);R=r*2*g.uniform(.8,1.15)
        for k in range(5):
            a=a0+k*1.2566;q=[(x+R*(.10+.95*math.sin(math.pi*t)**.7*0+t)*math.cos(a+(t2)*.42*math.sin(math.pi*min(1,t*.86+.05))),y+R*(t+.10)*math.sin(a+(t2)*.42*math.sin(math.pi*min(1,t*.86+.05)))) for t2,ts in((1,np.linspace(0,1,9)),(-1,np.linspace(1,0,9))) for t in ts];d.polygon(q,fill=c)
        d.ellipse((x-R*.16,y-R*.16,x+R*.16,y+R*.16),fill=(250,214,90))
    return np.asarray(im.resize((PW,PH),Image.LANCZOS)).astype(np.float32)/255
def stripes(a,b,per,vert=False): t=(PX if vert else PY)/per;return np.where(((t%1)<.5)[...,None],V3(*a),V3(*b))
def solid(c): return np.ones((PH,PW,3),np.float32)*V3(*c)
def trim(col,mask,c,w): # a border along the edge of the cut
    e=mask&~ni.binary_erosion(mask,iterations=w,border_value=1);return np.where(ni.gaussian_filter(e.astype(np.float32),.6)[...,None]>.4,V3(*c),col)
def weave(col,seed=0): return col*(1+.05*nz2(PH,PW,.7,seed)+.05*nz2(PH,PW,9,seed+1))
def waist(col,c): col=np.where(((PY>1.44)&(PY<1.9))[...,None],V3(*c),col);k=(~PBACK)&(PY>.9)&(PY<1.62)&((np.abs(PX-.10-.10*(1.6-PY))<.035)|(np.abs(PX+.10+.08*(1.6-PY))<.035));return np.where(k[...,None],V3(246,244,238),col)
# --------- mesh helpers
def tri(F,FU):
    T=[];U=[]
    for f,u in zip(F,FU):
        for k in range(1,len(f)-1): T.append((f[0],f[k],f[k+1]));U.append((u[0],u[k],u[k+1]))
    return np.array(T),np.array(U)
class Mesh:
    def __init__(s): s.p=[];s.uv=[];s.w=[];s.m=[];s.t=[];s.n=0
    def add(s,p,uv,w,mat,t): s.p.append(p);s.uv.append(uv);s.w.append(w);s.m.append(np.full(len(p),mat));s.t.append(np.asarray(t)+s.n);s.n+=len(p)
    def done(s): return np.vstack(s.p),np.vstack(s.uv),np.vstack(s.w),np.concatenate(s.m),np.vstack(s.t)
def clipy(P,U,W,b,T,lo,hi): # cut triangles exactly at the heights lo and hi of the base mesh
    for lim,sg in((lo,1),(hi,-1)):
        d=(b-lim)*sg;P,U,W,b=[list(P),list(U),list(W),list(b)];nt=[];mk={}
        def cutp(i,j):
            k=(min(i,j),max(i,j))
            if k not in mk:
                t=d[i]/(d[i]-d[j]);mk[k]=len(P);P.append(P[i]*(1-t)+P[j]*t);U.append(U[i]*(1-t)+U[j]*t);W.append(W[i]*(1-t)+W[j]*t);b.append(b[i]*(1-t)+b[j]*t)
            return mk[k]
        for q in T:
            o=[]
            for a in range(3):
                i,j=q[a],q[(a+1)%3]
                if d[i]>=0: o.append(i)
                if (d[i]>=0)!=(d[j]>=0): o.append(cutp(i,j))
            for a in range(1,len(o)-1): nt.append((o[0],o[a],o[a+1]))
        T=np.array(nt);P,U,W,b=np.array(P),np.array(U),np.array(W),np.array(b)
    k,inv=np.unique(T,return_inverse=True);return P[k],U[k],W[k],b[k],inv.reshape(-1,3)
def split(V,UV,W,T,TU): # one vertex per (point, map point)
    k=np.stack([T.ravel(),TU.ravel()],1);u,inv=np.unique(k,axis=0,return_inverse=True);return V[u[:,0]],UV[u[:,1]],W[u[:,0]],inv.reshape(-1,3)
def w22(W):
    r=W[:,:22].copy()
    for k,b in enumerate(FN): r[:,9 if 'Left' in b else 13]+=W[:,22+k]
    return r/np.maximum(r.sum(1,keepdims=True),1e-9)
def atlas(u,v,box): return np.stack([(box[0]+u*box[2])/AW,(box[1]+v*box[3])/AH],1)
SKINBOX=(0,0,1024,1024);HAIRBOX=(0,1024,512,512);CLOTHBOX=(512,1024,512,448);BROWBOX=(512,1472,256,64);EYEBOX=(768,1472,64,64);HATBOX=(832,1472,192,64)
png=lambda p,s=None:(lambda a:a.resize(s,Image.LANCZOS) if s else a)(Image.open(p))
_pm=None
def posmap(): # where on the body each texel of the skin picture lies (base mesh)
    global _pm
    if _pm is None:
        f='/home/claude/ppl/posmap.npy'
        if os.path.exists(f): _pm=np.load(f)
        else:
            exec(open('/home/claude/life/fishmake.py').read().split("def raster")[1].join(["def raster",""]).split("img=lambda")[0],globals());T,TU=tri([BF[i] for i in BODY],[BFU[i] for i in BODY]);uv=BUV[TU].copy();uv[...,1]=1-uv[...,1];_pm,_=raster(uv,BV[T].astype(np.float32),None,1024,1024);np.save(f,_pm)
    return _pm
def skin(name,tint=(1,1,1),gam=1.,blend=None,beard=None,blush=0):
    a=np.asarray(png(AS+f'skins/textures/{name}.png',(1024,1024)).convert('RGB')).astype(np.float32)/255
    if blend: b=np.asarray(png(AS+f'skins/textures/{blend[0]}.png',(1024,1024)).convert('RGB')).astype(np.float32)/255;a=mix(a,b,blend[1])
    a=np.clip(a,0,1)**gam*np.array(tint,np.float32)
    if beard:
        P=posmap();x,y,z=np.abs(P[...,0]),P[...,1],P[...,2];top=np.where(x<.30,6.81,6.70+(x-.30)*1.02);low=6.20+.42*np.clip(x-.18,0,1)**1.05;k=ss(-.02,.07,top-y)*ss(-.12,.05,y-low)*ss(.15,.42,z)*ss(.86,.74,x)*np.where(y<6.27,ss(.72,1.0,z),1);lip=np.exp(-((x/.27)**2+((y-6.645)/.070)**2)**1.6);sp=1-.55*np.exp(-((x-.33)/.08)**2-((y-6.62)/.1)**2)*0;k=np.clip(k-lip*1.15,0,1)*sp*(.80+.22*nz2(1024,1024,.9,5)[...,0]);k=ni.gaussian_filter(k,.7);a=mix(a,np.array(beard[0],np.float32)/255,(np.clip(k,0,1)*beard[1])[...,None])
    return np.clip(a,0,1)
HATY=.50
SMILE={'mouth/mouth-angles-up':.62,'mouth/mouth-scale-horiz-incr':.22,'mouth/mouth-dimples-in':.35,'cheek/l-cheek-volume-incr':.20,'cheek/r-cheek-volume-incr':.20,'mouth/mouth-laugh-lines-in':.25}
def person(name,sex,shp,skin_,hair,hairtex,suit,suitcut,brow='eyebrow001',browc=(60,44,34),eye=(92,62,38),wrap=None,hat=None,glasses=False,infl=0.,h=None,sleeve=0,tinfl=.0,fing=None):
    """suit = picture of the pattern, suitcut = its outline"""
    ex=dict(SMILE);ex.update(shp.get('extra',{}));shp=dict(shp,extra=ex);v=curl(shape(sex,**shp)) if not fing else curl(shape(sex,**shp),fing,24);J,Tl=skeleton(v);M=Mesh();W=w22(WB);AT_=np.zeros((AH,AW,4),np.float32);AT_[...,3]=1
    AT_[:1024,:1024,:3]=skin_
    # the suit, cut out by its outline
    al=soft(suitcut);col=suit;ix=ni.distance_transform_edt(~suitcut,return_distances=False,return_indices=True);col=col[ix[0],ix[1]];AT_[1024:1024+PH,512:1024,:3]=col;AT_[1024:1024+PH,512:1024,3]=al
    def covered(p,back,m): # is a base point well inside the outline
        u=np.clip(((p[:,0]/CX*.5+.5)*(PW/2)).astype(int),0,PW//2-1)+np.where(back,PW//2,0);y=np.clip(((CY1-p[:,1])/(CY1-CY0)*PH).astype(int),0,PH-1);return ni.binary_erosion(suitcut,iterations=m)[y,u]
    arm=lambda c:(np.abs(c[:,0])>2.02)&(c[:,1]>1.9)|(np.abs(c[:,0])>1.95+.55*np.clip((5.9-c[:,1]),0,1))&(c[:,1]>4.0)
    nB=np.zeros_like(BV);Tb,TUb=tri([BF[i] for i in BODY],[BFU[i] for i in BODY]);fn=np.cross(BV[Tb[:,1]]-BV[Tb[:,0]],BV[Tb[:,2]]-BV[Tb[:,0]])
    cb=BV[Tb].mean(1);inw=(cb[:,1]>CY0)&(cb[:,1]<CY1)&(~arm(cb)|((armt(cb)<sleeve-.12) if sleeve else False));hid=inw&covered(cb,fn[:,2]<0,9);hid|=(~arm(cb))&(cb[:,1]<wrap.get('top',1.3)-.35)&(cb[:,1]>wrap['low']+.55) if wrap else False;Tb,TUb=Tb[~hid],TUb[~hid]
    uv=BUV.copy();uv[:,1]=1-uv[:,1];p,u,w,t=split(v,uv,W,Tb,TUb);M.add(p,atlas(u[:,0],u[:,1],SKINBOX),w,0,t)
    Tt,_=tri([BF[i] for i in TIGHT],[BFU[i] for i in TIGHT]);fn=np.cross(BV[Tt[:,1]]-BV[Tt[:,0]],BV[Tt[:,2]]-BV[Tt[:,0]]);ct=BV[Tt].mean(1);u8=lambda q,b:covered(q,b,-1 if False else 1)
    dil=ni.binary_dilation(suitcut,iterations=22)
    def near(c,back): a=np.clip(((c[:,0]/CX*.5+.5)*(PW/2)).astype(int),0,PW//2-1)+np.where(back,PW//2,0);y=np.clip(((CY1-c[:,1])/(CY1-CY0)*PH).astype(int),0,PH-1);return dil[y,a]
    k=(ct[:,1]>CY0+.05)&(ct[:,1]<CY1-.02)&(~arm(ct)|((armt(ct)<sleeve+.12) if sleeve else False))&near(ct,fn[:,2]<0);k&=(ct[:,1]>wrap.get('top',1.3)-.50) if wrap else True;Tt=Tt[k];bk=fn[k][:,2]<0
    # push loose cloth away from the body, more towards the hem, with folds
    nv=np.zeros_like(v);f_=np.cross(v[Tt[:,1]]-v[Tt[:,0]],v[Tt[:,2]]-v[Tt[:,0]])
    for q in range(3): np.add.at(nv,Tt[:,q],f_)
    nv/=np.maximum(np.linalg.norm(nv,axis=1,keepdims=True),1e-9);vt=v.copy()
    if infl: hem=np.clip((1.3-BV[:,1])/3.2,0,1);a_=np.arctan2(BV[:,0]-np.sign(BV[:,0])*1.2,BV[:,2]);vt=v+nv*(infl*(.12+.88*hem)*(1+.35*np.sin(a_*5+BV[:,1]*1.3)*hem))[:,None]
    else: vt=v+nv*.035
    if tinfl: kt=np.clip((BV[:,1]-1.0)/.5,0,1)*np.clip(1-np.maximum(0,BV[:,1]-(4.6 if sleeve else 3.7))/1.1,.22 if sleeve else 0,1);a_=np.arctan2(BV[:,0],BV[:,2]);vt=vt+nv*(tinfl*kt*(1+.5*np.sin(a_*7+BV[:,1]*2.1)*np.clip((4.4-BV[:,1])/3,0,1)))[:,None]
    for b in(False,True):
        s_=Tt[bk==b]
        if len(s_)==0: continue
        i,inv=np.unique(s_,return_inverse=True);q=cloth_uv(BV[i],np.full(len(i),b));M.add(vt[i],atlas(q[:,0],q[:,1],CLOTHBOX),W[i],1,inv.reshape(-1,3))
    # eyes
    Te,_=tri([BF[i] for i in EYE],[BFU[i] for i in EYE])
    for sg in(1,-1):
        s_=Te[np.sign(BV[Te].mean(1)[:,0])==sg];i,inv=np.unique(s_,return_inverse=True);c=(v[i].max(0)+v[i].min(0))/2;r=np.ptp(v[i][:,1])/2;q=(v[i]-c)/r;M.add(v[i],atlas(np.clip(.5+q[:,0]*.48,0,1),np.clip(.5-q[:,1]*.48,0,1),EYEBOX),W[i],3,inv.reshape(-1,3))
    yy,xx=np.mgrid[0:64,0:64];d=np.hypot(xx-31.5,yy-31.5)/31.5;e=np.ones((64,64,3),np.float32)*V3(232,224,216);e=mix(e,V3(200,150,140),ss(.6,1,d)[...,None]*.5);an=np.arctan2(yy-31.5,xx-31.5);iris=V3(*eye)*(.75+.45*np.abs(np.sin(an*19))[...,None])*(1.15-.5*ss(.34,.42,d)[...,None]);e=mix(e,iris,ss(.43,.39,d)[...,None]);e=mix(e,V3(8,8,9),ss(.17,.13,d)[...,None]);e=e*(1-.35*ss(.0,.75,(20-yy)/31.5)[...,None]);AT_[1472:1536,768:832,:3]=e
    # brows
    bv,bu,bf,bfu,bw=fit(HP+f'eyebrows/{brow}/{brow}.mhclo',v);t_,tu=tri(bf,bfu);bu=bu.copy();bu[:,1]=1-bu[:,1];p,u,w,t=split(bv,bu,w22(bw),t_,tu);M.add(p+[0,0,.010],atlas(u[:,0],u[:,1],BROWBOX),w,2,t);im=png(AS+f'eyebrows/{brow}/{brow}.png',(256,64)).convert('RGBA');q=np.asarray(im).astype(np.float32)/255;AT_[1472:1536,512:768,:3]=V3(*browc)*(.7+.6*q[...,:3].mean(-1,keepdims=True));AT_[1472:1536,512:768,3]=np.clip(q[...,3]*1.25,0,1)
    HY=v[sorted({k for i in EYE for k in BF[i]})][:,1].mean()+HATY
    # hair
    if hair:
        hv,hu,hf,hfu,hw=fit(HP+f'hair/{hair}/{hair}.mhclo',v);t_,tu=tri(hf,hfu);kp=~((hv[t_][...,1].min(1)>HY+.08)|(hv[t_][...,1].max(1)>HY+.42)) if hat else np.ones(len(t_),bool);t_,tu=t_[kp],tu[kp];hu=hu.copy();hu[:,1]=1-hu[:,1];p,u,w,t=split(hv,hu,w22(hw),t_,tu);M.add(p,atlas(u[:,0],u[:,1],HAIRBOX),w,2,t);q=np.asarray(png(AS+f'hair/{hair}/materials/{hairtex}.png',(512,512)).convert('RGBA')).astype(np.float32)/255
        a_=q[...,3];ix=ni.distance_transform_edt(a_<.25,return_distances=False,return_indices=True);AT_[1024:1536,0:512,:3]=q[...,:3][ix[0],ix[1]];AT_[1024:1536,0:512,3]=a_
    if wrap: # sarong from the skirt layer
        T_,_=tri([BF[i] for i in SKIRT],[BFU[i] for i in SKIRT]);low,top=wrap['low'],wrap.get('top',1.3);i,inv=np.unique(T_,return_inverse=True);T_=inv.reshape(-1,3);b=BV[i]
        an=np.arctan2(b[:,0],b[:,2]);f=v[i].copy();cen=J[0];kk=np.clip((top-b[:,1])/(top-low),0,1);rad=f[:,[0,2]]-cen[[0,2]];f[:,[0,2]]=cen[[0,2]]+rad*(1.075-.012*kk)[:,None]*(1+.030*np.sin(an*9+kk*3)*kk)[:,None]
        cr=np.abs(np.ptp(an[T_],axis=1))>4;uq=an[T_]/(2*math.pi)+.5;uq=np.where(cr[:,None]&(uq<.5),uq+1,uq)            # seam at the back
        P_=f[T_].reshape(-1,3);W_=W[i][T_].reshape(-1,22);b_=b[T_][...,1].reshape(-1);U_=np.stack([uq.reshape(-1)/max(1.,uq.max()+1e-3),(top-b_)/(top-low)],1);key=np.round(np.column_stack([P_,U_[:,:1]]),5);_,fi,inv=np.unique(key,axis=0,return_index=True,return_inverse=True)
        P_,U_,W_,b_,T_=clipy(P_[fi],U_[fi],W_[fi],b_[fi],inv.reshape(-1,3),low,top);M.add(P_,atlas(np.clip(np.where(U_[:,0]>1,U_[:,0]-1,U_[:,0]) if False else np.clip(U_[:,0],0,1.0),.001,.999),np.clip(U_[:,1],0,1)*.995+.002,(512,1024+PH-wrap['px'],512,wrap['px'])),W_,1,T_);AT_[1024+PH-wrap['px']:1024+PH,512:1024,:3]=wrap['tex'];AT_[1024+PH-wrap['px']:1024+PH,512:1024,3]=1
    hd=mh.joint(v,'Head','tail');
    if hat: # straw hat
        top=v[[i for i in range(13380) if BV[i,1]>7.0]];c=np.array([top[:,0].mean(),0,(top[:,2].max()+top[:,2].min())/2-.05]);yb=HY;rx,rz=(np.ptp(top[:,0])/2+.20)*1.0,np.ptp(top[:,2])/2+.19;pr=[(2.05,-.10),(1.75,-.03),(1.35,.02),(1.02,.05),(1.0,.12),(.97,.62),(.90,1.02),(.72,1.18),(.40,1.20),(.02,1.14)];pr=pr if hat!='wide' else [(2.45,-.20),(2.0,-.09),(1.5,.0),(1.03,.05),(1.0,.12),(.97,.60),(.88,.98),(.66,1.12),(.02,1.12)];n=30;P=[];U=[];F=[]
        for a,(r,y) in enumerate(pr):
            for j in range(n+1): th=j/n*2*math.pi+math.pi;P.append((c[0]+math.sin(th)*rx*r,yb+y+.05*math.cos(2*th)*(r>1.1),c[2]+math.cos(th)*rz*r));U.append((j/n,a/(len(pr)-1)))
        for a in range(len(pr)-1):
            for j in range(n): q=a*(n+1)+j;F+=[(q,q+1,q+n+1),(q+1,q+n+2,q+n+1)]
        P=np.array(P);U=np.array(U);F=np.array(F);w=np.zeros((len(P),22));w[:,5]=1;a_=atlas(U[:,0],U[:,1],HATBOX);M.add(P,a_,w,1,F);M.add(P-[0,.03,0]*1,a_,w,1,F[:,::-1])
        yy,xx=np.mgrid[0:64,0:192];q=V3(222,196,142)*(.80+.22*np.sin(xx*1.6+(yy%8)*.8)**2)[...,None]*(1+.06*nz2(64,192,1.2,4));q=np.where(((yy>26)&(yy<35))[...,None],V3(*(hat if isinstance(hat,tuple) else (38,46,64))),q);AT_[1472:1536,832:1024,:3]=q
    if glasses:
        el=np.array([v[sorted({k for i in EYE for k in BF[i] if np.sign(BV[k][0])==sg})].mean(0) for sg in(1,-1)]);bd=v[:13380];P=[];F=[]
        def fz(x,y): k=(np.hypot(bd[:,0]-x,bd[:,1]-y)<.10);return bd[k][:,2].max() if k.any() else -9
        for q,sg in zip(el,(1,-1)):
            c=np.array([q[0]+sg*.015,q[1]-.02]);pw=lambda q:math.copysign(abs(q)**.72,q);rm=[(c[0]+.275*pw(math.cos(a)),c[1]+(.190 if math.sin(a)>0 else .225)*pw(math.sin(a))*(1+.10*math.cos(a)*sg)) for a in np.arange(24)/24*2*math.pi];xs=[abs(p[0]) for p in rm]+[abs(c[0])];zs=[fz(*p) for p in rm]+[fz(*c)];zf=max(z+.26*max(0,(abs(x)-.10))**1.5*1.5 for x,z in zip(xs,zs) if z>-9)+.062;Z=lambda x:zf-.26*max(0,abs(x)-.10)**1.5*1.5
            b0=len(P)
            for r in(0,.90,1.0):
                for px,py in rm: x_,y_=c[0]+(px-c[0])*r,c[1]+(py-c[1])*r;P.append((x_,y_,Z(x_)-(.02 if r==1 else 0)))
            for k in range(2):
                for j in range(24): a,b=b0+k*24+j,b0+k*24+(j+1)%24;F+=[(a,b,a+24),(b,b+24,a+24)]
            b1=len(P);st=np.array([c[0]+sg*.265,q[1]+.05,Z(abs(c[0])+.265)-.01]);ear=np.array([sg*(np.abs(bd[(np.abs(bd[:,1]-q[1]-.05)<.08)&(np.abs(bd[:,2]-q[2]+.80)<.12)][:,0]).max()+.02),q[1]+.05,q[2]-.80])
            for e_ in(st,ear):
                for o in((0,.035,0),(0,-.035,0),(sg*.03,0,0)): P.append(tuple(e_+np.array(o)))
            for a,b in((0,1),(1,2),(2,0)): F+=[(b1+a,b1+b,b1+3+a),(b1+b,b1+3+b,b1+3+a)]
        b1=len(P);zb=Z(0)+.01;P+=[(-.10,el[0][1]+.03,zb),(.10,el[0][1]+.03,zb),(.10,el[0][1]+.075,zb),(-.10,el[0][1]+.075,zb)];F+=[(b1,b1+1,b1+2),(b1,b1+2,b1+3)];P=np.array(P);F=np.array(F);w=np.zeros((len(P),22));w[:,5]=1;q=np.full((len(P),2),0.);q[:,0]=(832+3)/AW;q[:,1]=(1472+2)/AH;cc=np.array([0,el[0][1],el[0][2]-.55]);fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);bad=(fn*(P[F].mean(1)-cc)).sum(1)<0;F[bad]=F[bad][:,::-1];M.add(P,q,w,4,F);AT_[1472:1476,832:838,:3]=V3(16,16,18)
    um=Image.new('L',(1024,1024),0);dr=ImageDraw.Draw(um);q=uv[TUb]*1024
    for a in q: dr.polygon([tuple(x) for x in a],fill=255)
    um=ni.binary_dilation(np.asarray(um)>0,iterations=4);ix=ni.distance_transform_edt(~um,return_distances=False,return_indices=True);sk=AT_[:1024,:1024,:3];fl=ni.gaussian_filter(sk[ix[0],ix[1]],(14,14,0));AT_[:1024,:1024,:3]=np.where(um[...,None],sk,fl)
    p,uv,w,m,t=M.done();gy=v[:13380][:,1].min();p=(p-[0,gy,0])*.1;J=(J-[0,gy,0])*.1;Tl=(Tl-[0,gy,0])*.1
    if h: k=h/(v[:13380][:,1].max()-gy)*10;p*=k;J*=k;Tl*=k
    return dict(name=name,p=p,uv=uv,w=w,m=m,t=t,J=J,T=Tl,atlas=AT_,sex=sex[0],hb=(v[:13380][:,1].max()-gy)*.1)
