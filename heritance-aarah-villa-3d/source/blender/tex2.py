import numpy as np,cv2,OpenEXR,math
exec(open('tex.py').read().split("# interior merbau floor")[0].split("def planks(")[0])   # reuse noise, sm, ramp, normal, grids
O='b2/tex/';rng=np.random.default_rng(11);PH='dl/ph/'
def exr(p):
    f=OpenEXR.File(p);c=f.channels()
    for k in('RGB','RGBA'):
        if k in c: return c[k].pixels[...,:3].astype(np.float32)
    k=[x for x in('R','G','B') if x in c] or list(c);return np.stack([c[x].pixels for x in k],-1).astype(np.float32)
def ld(n,size=None):
    a=exr(PH+n) if n.endswith('exr') else cv2.imread(PH+n)[...,::-1].astype(np.float32)/255
    if a.shape[-1]==1:a=np.repeat(a,3,-1)
    if size: a=cv2.resize(a,(size,size),interpolation=cv2.INTER_AREA)
    return a
def lum(a): return a@np.array([.3,.59,.11],np.float32)
def recol(a,target,con=1.0,hue=.35,m=None):
    """keep the scan's own variation, move its mean to `target` (sRGB 0-255)"""
    m=a.reshape(-1,3).mean(0) if m is None else m;t=np.array(target,np.float32)/255
    r=(a+.004)/(m+.004);L=lum(r)[...,None];r=L*(1-hue)+r*hue;return np.clip(t*np.power(np.clip(r,.02,6),con),0,1)
def out(name,rgb,n=None,rough=None,q=88):
    h,w=rgb.shape[:2]
    cv2.imwrite(O+name+'_c.webp',(np.clip(rgb,0,1)*255+.5).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,q])
    if n is None:n=np.zeros((h,w,2),np.float32)
    if rough is None:rough=np.full((h,w),.7,np.float32)
    r=np.broadcast_to(np.asarray(rough,np.float32),(h,w))
    p=np.stack([n[...,0]*.5+.5,n[...,1]*.5+.5,np.clip(r,0,1)],-1);cv2.imwrite(O+name+'_n.webp',(np.clip(p,0,1)*255+.5).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,90])
def nxy(a): return a[...,:2]*2-1
def hn(H,s): return normal(H,s)[...,:2]
# grain always along x
rot=lambda a:np.ascontiguousarray(np.rot90(a)); 
def rotn(n): m=np.rot90(n);return np.stack([-m[...,1],m[...,0]],-1).copy()
DW,DWn,DWr=ld('dark_wood__diff.jpg',2048),nxy(ld('dark_wood__nor_gl.jpg',2048)),lum(ld('dark_wood__rough.jpg',2048))
WT,WTn,WTr=rot(ld('wood_table_001__diff.jpg',2048)),rotn(nxy(ld('wood_table_001__nor_gl.jpg',2048))),rot(lum(ld('wood_table_001__rough.jpg',2048)))
OK_,OKn=rot(ld('oak_veneer_01__diff.jpg',2048)),rotn(nxy(ld('oak_veneer_01__nor_gl.png',2048)))
RW,RWn=rot(ld('rosewood_veneer1__diff.jpg',2048)),rotn(nxy(ld('rosewood_veneer1__nor_gl.png',2048)))
WV=cv2.resize(rot(ld('walnut_veneer__diff.jpg')),(2048,2048));
BP=rot(ld('brown_planks_03__diff.jpg',2048));GP,GPn=rot(ld('wood_planks_grey__diff.jpg',2048)),rotn(nxy(ld('wood_planks_grey__nor_gl.jpg',2048)))
Z2=np.zeros((2048,2048,2),np.float32)
def crop(a,y,x,h,w):
    H,W=a.shape[:2];return a[np.ix_((np.arange(h)+y)%H,(np.arange(w)+x)%W)]
def boards(name,h,w,rows,joints,src,target,con,var,gap,gapdark,rb,rk,bevel=3,endgap=True,rowwin=None,nk=1.0,hv=.02,dirt=.0,q=88):
    C=np.zeros((h,w,3),np.float32);N=np.zeros((h,w,2),np.float32);R=np.zeros((h,w),np.float32);Hh=np.zeros((h,w),np.float32);ph=h//rows
    D=noise(h,w,1.4,1,1)
    for r in range(rows):
        off=rng.integers(0,w);L=w//joints
        for j in range(joints):
            a,n,ro=src[rng.integers(len(src))];m=a.reshape(-1,3).mean(0)
            y=rng.integers(2048) if rowwin is None else int(rowwin[rng.integers(len(rowwin))]+rng.integers(-8,8));x=rng.integers(2048)
            c=crop(a,y,x,ph,L);nn=crop(n,y,x,ph,L);rr=crop(ro,y,x,ph,L)
            if rng.random()<.5:c=c[:,::-1];nn=nn[:,::-1]*np.array([-1,1]);rr=rr[:,::-1]
            k=np.exp(rng.normal(0,var));tg=np.array(target)*k*(1+np.array([.5,0,-.5])*rng.normal(0,hv))
            c=recol(c,tg,con,.4,m)
            yy_=np.arange(ph)[:,None]+.5;xx_=np.arange(L)[None]+.5;d=np.minimum(yy_,ph-yy_)*np.ones((1,L))
            if endgap:d=np.minimum(d,np.minimum(xx_,L-xx_))
            e=sm(gap*.5,gap*.5+bevel,d);xs=(off+j*L+np.arange(L))%w;S_=slice(r*ph,(r+1)*ph)
            C[S_][:,xs]=c*(gapdark+(1-gapdark)*e)[...,None];N[S_][:,xs]=nn*nk;R[S_][:,xs]=rb+(rr-rr.mean())*rk+(1-e)*.35+rng.normal(0,.025);Hh[S_][:,xs]=e*1.5+rng.normal(0,.12)
    if dirt: C*=np.clip(1+dirt*D,.6,1.3)[...,None]
    N=np.clip(N+hn(Hh,.9),-1,1);out(name,C,N,np.clip(R+.02*D,0,1),q)
dwS=(DW,DWn,DWr);wtS=(WT,WTn,WTr);rwS=(RW,RWn,np.full((2048,2048),.5,np.float32));okS=(OK_,OKn,np.full((2048,2048),.5,np.float32));wvS=(WV,Z2,okS[2])
boards('floor',1024,2048,10,1,[wtS,dwS,wtS],(68,45,38),.46,.085,1.2,.50,.27,.35,bevel=2,nk=.35,hv=.025)
boards('deck',1024,2048,13,1,[dwS,wtS],(128,92,82),.62,.10,3,.07,.62,.6,bevel=4,endgap=False,dirt=.05,nk=.9)
boards('siding',1024,2048,8,1,[dwS,rwS],(150,106,84),.44,.065,2.4,.36,.60,.4,bevel=3,endgap=False,dirt=.05,nk=.8)
boards('jetty',1024,2048,8,1,[(GP,GPn,okS[2])],(186,180,172),.55,.07,5,.12,.85,0,bevel=4,endgap=False,rowwin=[60,470,880,1290,1700],dirt=.05)
def flat(name,a,n,r,target,con,rb,rk,size=1024,hue=.4,nk=1):
    a=cv2.resize(a,(size,size),interpolation=cv2.INTER_AREA);n=cv2.resize(n,(size,size),interpolation=cv2.INTER_AREA);r=cv2.resize(r,(size,size),interpolation=cv2.INTER_AREA)
    out(name,recol(a,target,con,hue),n*nk,rb+(r-r.mean())*rk)
flat('dark',WT,WTn,WTr,(62,38,30),.8,.42,.6);flat('teak',OK_,OKn,okS[2],(204,172,126),.85,.55,0)
def tiles(name,n,g,src,targets,con,var,gap,hvar,rb,alt=True,gapdark=.35):
    C=np.zeros((n,n,3),np.float32);N=np.zeros((n,n,2),np.float32);R=np.zeros((n,n),np.float32);H=np.zeros((n,n),np.float32);s=n//g
    for i in range(g):
        for j in range(g):
            a,nn,ro=src[rng.integers(len(src))];t=np.array(targets[rng.integers(len(targets))])*np.exp(rng.normal(0,var));y,x=rng.integers(2048,size=2)
            c=recol(crop(a,y,x,s,s),t,con,.4,a.reshape(-1,3)[::97].mean(0));m=crop(nn,y,x,s,s)
            if alt and rng.random()<.5:c=c.transpose(1,0,2);m=m.transpose(1,0,2)[...,::-1]
            q=np.arange(s)+.5;d=np.minimum(np.minimum(q[:,None],s-q[:,None]),np.minimum(q[None],s-q[None]));e=sm(gap*.5,gap*.5+3,d);S_=np.s_[i*s:(i+1)*s,j*s:(j+1)*s]
            C[S_]=c*(gapdark+(1-gapdark)*e)[...,None];N[S_]=m*.7;H[S_]=e*(1.4+rng.normal(0,hvar))+((q[:,None]-s/2)*rng.normal(0,.006)+(q[None]-s/2)*rng.normal(0,.006))*hvar*2.4;R[S_]=rb+rng.normal(0,.05)+(1-e)*.3
    out(name,C,np.clip(N+hn(H,1.5),-1,1),R)
tiles('mosaic',2048,32,[wvS,dwS,okS,rwS],[(98,71,50),(112,82,58),(126,94,68),(104,75,52),(90,65,46)],.42,.06,2,.8,.42)
tiles('headb',1024,8,[dwS,wtS],[(100,66,52),(90,59,46),(110,74,58)],.42,.05,1,.1,.44,alt=False,gapdark=.6)
# carved swirl: my height field, real wood grain
src=open('tex.py').read();i=src.index("def swirl():");j=src.index("swirl()\n",i+10);code=src[i:j].replace("save('swirl',c,H,1.15,.36+(1-Cv)*.3+g*.02,88)","return H,Cv")
exec(code);H,Cv=swirl();c=recol(WT,(80,64,59),.32,.3)*(.25+.75*Cv[...,None]**1.3);out('swirl',c,np.clip(hn(H,.9)+WTn*.15,-1,1),.36+(1-Cv)*.3)
# stone, plaster, concrete
T=ld('trav__diff.png',1024);flat('trav',T,nxy(ld('trav__nor_gl.png',1024)),okS[2],(204,192,168),.75,.22,0,hue=.5)
PW=ld('painted_plaster_wall__diff.jpg',1024);BWn=nxy(ld('beige_wall_001__nor_gl.jpg',1024));PWn=nxy(ld('painted_plaster_wall__nor_gl.jpg',1024));l=lum(PW);l/=l.mean()
out('plaster',np.repeat((.93*l**.10)[...,None],3,-1),BWn*.8+PWn*.15,.9);out('stucco',np.repeat((.92*l**.32)[...,None],3,-1),PWn*.9+BWn*.6,.93)
CW=ld('concrete_wall_008__diff.jpg',1024);out('conc',recol(CW,(172,164,148),.9,.3)*np.clip(1+.10*noise(1024,1024,1.3)[...,None],.6,1.3),nxy(ld('concrete_wall_008__nor_gl.jpg',1024)),.9)
# fabrics, stored near white; tinted by the material colour
RL,RLn=ld('rough_linen__diff.jpg',1024),nxy(ld('rough_linen__nor_gl.jpg',1024))
def fab(name,a,n,con,rb,nk,mean=.90):
    L=lum(a);b=cv2.GaussianBlur(L,(0,0),90,borderType=cv2.BORDER_REFLECT);L=L/b;L=mean*L**con;out(name,np.repeat(np.clip(L,0,1)[...,None],3,-1),n*nk,rb)
fab('linen',RL,RLn,1.5,.95,1.2);HB=ld('poly_wool_herringbone__diff.jpg',1024);fab('canvas',HB,nxy(ld('poly_wool_herringbone__nor_gl.jpg',1024)),.45,.95,1.1)
CJ,CJn=ld('cotton_jersey__diff.jpg',1024),nxy(ld('cotton_jersey__nor_gl.jpg',1024));fab('cotton',CJ,CJn,1.2,.9,.8,.93)
X=xx[:1024,:1024];st=sm(.42,.58,np.sin(X*2*np.pi*24/1024)*.5+.5);L=lum(CJ);L=.915*(L/L.mean())+.028*st;out('satin',np.repeat(np.clip(L,0,1)[...,None],3,-1),CJn*.5+hn(st,.5),.62+.16*(1-st))

VV=cv2.resize(ld('velour_velvet__diff.jpg'),(1024,1024));v=noise(1024,1024,1.6,1.5,1,72);L=lum(VV);L=.80*(L/L.mean())**1.6*(1+.055*v);out('velvet',np.repeat(np.clip(L,0,1)[...,None],3,-1),cv2.resize(nxy(ld('velour_velvet__nor_gl.jpg')),(1024,1024))*1.0,.85)
v=noise(1024,1024,.25,1,1,74,hp=90);v=cv2.GaussianBlur(v,(0,0),1.3);v/=v.std();b=noise(1024,1024,1.6,1,1,75);out('terry',np.repeat(np.clip(.90+.045*v+.012*b,0,1)[...,None],3,-1),hn(v,1.0),1.0)
flat('leather',ld('brown_leather__albedo.jpg',1024),nxy(ld('brown_leather__nor_gl.jpg',1024)),lum(ld('brown_leather__rough.jpg',1024)),(128,72,42),.9,.46,.7,hue=.6)
# plain velvet, brushed in one direction
_g=np.random.default_rng(3).standard_normal((1024,1024)).astype(np.float32)
def _ns(sx,sy): x_=cv2.GaussianBlur(np.pad(_g,256,mode='wrap'),(0,0),sx,sigmaY=sy)[256:-256,256:-256];return x_/x_.std()
_a=cv2.resize(ld('velour_velvet__diff.jpg'),(1024,1024));_L=lum(_a);_L/=cv2.GaussianBlur(_L,(0,0),14,borderType=cv2.BORDER_REFLECT)
_L=np.clip(.84*_L**.9*(1+.007*_ns(60,26)+.012*_ns(9,2.2)),0,1);out('velvet',np.repeat(_L[...,None],3,-1),cv2.resize(nxy(ld('velour_velvet__nor_gl.jpg')),(1024,1024)),.85)
# trellis cushion printed on real linen
exec("n=1024;X=xx[:n,:n]/n*5*2*np.pi;Y=yy[:n,:n]/n*4*2*np.pi");a=np.abs(np.cos(X)+1.05*np.cos(Y));ln=(1-sm(.12,.24,a))[...,None];L=(lum(RL)/lum(RL).mean())**1.6;c=np.array([198,190,174])/255*(1-ln)+np.array([112,146,142])/255*ln;out('trellis',c*L[...,None],RLn,.95)
# woven rattan with real fibre detail
n=1024;g=16;s=n//g;C=np.zeros((n,n,3),np.float32);H=np.zeros((n,n),np.float32);y,x=np.mgrid[0:s,0:s]/s
for i in range(g):
    for j in range(g):
        hor=(i+j)%2==0;u,v=(x,y) if hor else (y,x);vv=(v*3)%1;h=np.sin(np.pi*u)**.6*(.55+.45*np.sin(np.pi*vv)**.5);k=np.interp(np.floor(v*3),range(3),rng.uniform(.72,1.2,3));q=crop(lum(OK_),*rng.integers(2048,size=2),s,s);q=q if hor else q.T
        H[i*s:(i+1)*s,j*s:(j+1)*s]=h*7;C[i*s:(i+1)*s,j*s:(j+1)*s]=np.array([70,62,60])/255*(k*(.15+.95*h)*(q/.6)**.7)[...,None]
out('rattan',C,hn(H,.7),.5+(1-np.clip(H/7,0,1))*.4)
# tiles that were already photographic enough: re-pack
for nme in('btile','stile','glassdark','glasslight'):
    c=cv2.imread(f'build/tex/{nme}_c.webp')[...,::-1]/255.;m=cv2.imread(f'build/tex/{nme}_n.webp')[...,::-1]/255.;r=cv2.imread(f'build/tex/{nme}_r.webp')[...,::-1]/255.
    k=cv2.resize(l,(c.shape[1],c.shape[0]))[...,None]**(.12 if nme[0] in'bs' else 0);out(nme,c*k,m[...,:2]*2-1,r[...,1])
# seabed: real beach ripples + rock
AB=ld('aerial_beach_01__diff.jpg',1024);out('sand',recol(AB,(206,198,170),1.0,.4),nxy(ld('aerial_beach_01__nor_gl.png',1024)),1);CS=ld('coast_sand_01__diff.jpg',1024);out('reef',recol(CS,(96,98,78),1.5,.6),None,1)
# thatch: real scan + alpha card of strands cut from it
TH=ld('thatch_roof_angled__diff.jpg',2048);THn=nxy(exr(PH+'thatch_roof_angled__nor_gl.exr')) ;THn=cv2.resize(THn,(1024,1024),interpolation=cv2.INTER_AREA)
th=recol(TH,(156,152,148),1.25,.45);out('thatch',cv2.resize(th,(1024,1024),interpolation=cv2.INTER_AREA),THn,.95)
W2,H2=2048,1024;card=np.zeros((H2,W2,4),np.float32);z=np.zeros((H2,W2),np.float32)
order=[]
for k in range(760): order.append((rng.uniform(0,W2),rng.uniform(.50,1.0)))
order.sort(key=lambda t:-t[1]*1+rng.normal(0,.12))
Yv=(np.arange(H2)+.5)/H2
for (x0,ln) in order:
    wd=rng.uniform(8,19);cur=rng.normal(0,58);b=rng.uniform(.50,1.32);sx=int(rng.integers(0,2048));sy=int(rng.integers(0,2048))
    n_=int(ln*H2);ys=np.arange(n_);t=ys/n_;cx=x0+cur*t**1.6;hw=wd*(1-.80*t**3.0)
    for d in range(-20,21):
        px=np.floor(cx).astype(int)+d;a=np.clip(hw-np.abs(px+.5-cx)+.5,0,1);m=a>.02
        if not m.any(): continue
        shade=b*(1-.55*((px+.5-cx)/hw*.5+.5).clip(0,1)**1.5)*(.55+.45*sm(0,.35,t))
        col=th[(sy+ys)%2048,(sx+d*2)%2048]*shade[:,None];X_=px[m]%W2;Y_=ys[m];A=a[m][:,None]
        card[Y_,X_,:3]=card[Y_,X_,:3]*(1-A)+col[m]*A;card[Y_,X_,3]=np.maximum(card[Y_,X_,3],a[m])
A=card[...,3];rgb=card[...,:3]
for k in(3,9,31):  # bleed colour under transparent pixels
    w=cv2.blur((A>.3).astype(np.float32),(k,k));f=cv2.blur(rgb*(A>.3)[...,None].astype(np.float32),(k,k))/np.maximum(w,1e-4)[...,None];mm=(A<=.3)&(w>0);rgb[mm]=f[mm]
cv2.imwrite(O+'thatchcard_a.webp',(np.clip(np.dstack([rgb[...,::-1],A]),0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
print('textures done')
# MOSRES: 1024 px is plenty for the small tiles
for k in('c','n'):
    p=O+f'mosaic_{k}.webp';a=cv2.imread(p);cv2.imwrite(p,cv2.resize(a,(1024,1024),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,92])
