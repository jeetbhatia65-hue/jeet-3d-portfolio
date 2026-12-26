import numpy as np,cv2,math
from numpy.fft import rfft2,irfft2,fftfreq,rfftfreq
rng=np.random.default_rng(7);O='build/tex/'
def noise(h,w,beta=1.5,sx=1,sy=1,seed=None,hp=0):
    r=np.random.default_rng(seed) if seed is not None else rng
    fy=fftfreq(h)[:,None]*h*sy;fx=rfftfreq(w)[None]*w*sx
    f=np.sqrt(fx*fx+fy*fy);f[0,0]=1;a=f**-beta;a[0,0]=0
    if hp:a*=(f>hp)
    n=irfft2(rfft2(r.standard_normal((h,w)))*a,s=(h,w));return ((n-n.mean())/n.std()).astype(np.float32)
def sm(e0,e1,x):t=np.clip((x-e0)/(e1-e0),0,1);return t*t*(3-2*t)
def normal(H,strength):  # H metres-ish in px units
    dx=(np.roll(H,-1,1)-np.roll(H,1,1))*.5*strength;dy=(np.roll(H,-1,0)-np.roll(H,1,0))*.5*strength
    n=np.stack([-dx,dy,np.ones_like(H)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);return n
def save(name,rgb=None,H=None,st=1,rough=None,q=86):
    if rgb is not None: cv2.imwrite(O+name+'_c.webp',(np.clip(rgb,0,1)*255+.5).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,q])
    if H is not None:
        n=normal(H,st);b=n[...,2]
        cv2.imwrite(O+name+'_n.webp',((n*.5+.5)*255+.5).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,90])
    if rough is not None: cv2.imwrite(O+name+'_r.webp',(np.clip(np.stack([np.ones_like(rough),rough,np.zeros_like(rough)],-1),0,1)*255).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,84])
def ramp(t,cols):
    t=np.clip(t,0,1)*(len(cols)-1);i=np.minimum(t.astype(int),len(cols)-2);f=(t-i)[...,None];c=np.array(cols,np.float32)/255;return c[i]*(1-f)+c[i+1]*f
# big grain master (grain along x)
W=2048
G1=noise(W,W,1.25,14,.9,1);G2=noise(W,W,.75,40,1.0,2);WARP=noise(W,W,2.2,5,1.5,3)
yy,xx=np.mgrid[0:W,0:W].astype(np.float32)
rings=np.sin((yy/W*2*np.pi*22)+WARP*5.5)*.5+.5
PORE=(noise(W,W,.35,30,.6,4)>1.9).astype(np.float32);PORE=cv2.blur(PORE,(9,1))
def grain(h,w,oy,ox):  # returns tone,pores
    iy=(np.arange(h)+oy)%W;ix=(np.arange(w)+ox)%W;I=np.ix_(iy,ix)
    return .45*G1[I]+.28*G2[I]+.55*(rings[I]-.5)*1.4,PORE[I]
def planks(name,h,w,nrow,joints,cols,gap,var,st,rbase,lenj=True,poreD=.12,gapdark=.25,hue=None,bevel=3,cup=0,rgbn=.0,grainamp=.16,q=86):
    rgb=np.zeros((h,w,3),np.float32);H=np.zeros((h,w),np.float32);R=np.zeros((h,w),np.float32)
    ph=h//nrow
    for r in range(nrow):
        off=rng.integers(0,w);L=w//joints
        for j in range(joints):
            tone,p=grain(ph,L,rng.integers(W),rng.integers(W))
            v=rng.normal(0,var)
            t=.5+tone*grainamp+v
            c=ramp(t,cols)*(1-poreD*4*p[...,None]*.6)
            if hue is not None: c*=1+np.array(hue)*rng.normal(0,1)
            y=np.arange(ph)[:,None]+.5;x=np.arange(L)[None]+.5
            d=np.minimum(y,ph-y)
            if lenj: d=np.minimum(d,np.minimum(x,L-x)*1.0)
            d=np.broadcast_to(d,(ph,L)) if d.shape!=(ph,L) else d
            e=sm(gap*.5,gap*.5+bevel,d)
            c=c*(gapdark+(1-gapdark)*e)[...,None]
            hh=e*1.0-p*.12+tone*.05+cup*((y/ph-.5)**2)*4
            xs=(off+j*L+np.arange(L))%w
            rgb[r*ph:(r+1)*ph,xs]=c;H[r*ph:(r+1)*ph,xs]=hh+rng.normal(0,.06)
            R[r*ph:(r+1)*ph,xs]=rbase+tone*.03+p*.25+(1-e)*.4+rng.normal(0,.02)
    save(name,rgb,H,st,R,q)
# interior merbau floor: 2.4 x 1.2 m, 12 boards ~10cm
planks('floor',1024,2048,12,2,[(30,12,8),(58,25,17),(84,40,28),(112,58,42)],1.5,.11,1.2,.27,hue=(.03,-.02,-.03),bevel=2,poreD=.1)
# deck merbau, 2.4x1.2, 13 boards w/ dark gaps
planks('deck',1024,2048,13,1,[(56,27,21),(94,51,41),(124,74,61),(154,103,88)],3,.10,1.6,.36,lenj=False,hue=(.03,-.02,-.02),bevel=4,gapdark=.06,poreD=.16)
# weathered jetty
planks('jetty',1024,2048,8,1,[(112,106,99),(158,152,144),(188,183,176),(212,208,202)],5,.09,2.6,.8,bevel=4,gapdark=.12,poreD=.3,grainamp=.2,lenj=False)
# siding horizontal boards 9 rows (1.2m => 13cm)
planks('siding',1024,2048,8,1,[(80,49,36),(124,82,63),(154,109,86),(186,143,118)],4,.09,1.9,.42,lenj=False,hue=(.03,-.01,-.03),bevel=4,gapdark=.28,poreD=.2)
# plain furniture wood (veneer): no gaps
def veneer(name,cols,amp=.2,st=.6,r=.38,pore=.5,n=1024):
    tone,p=grain(n,n,100,300)
    # make tileable by blending
    def til(a):
        b=np.roll(a,(n//2,n//2),(0,1));m=np.minimum(sm(0,.18*n,np.minimum(xx[:n,:n],n-xx[:n,:n])),sm(0,.18*n,np.minimum(yy[:n,:n],n-yy[:n,:n])));return a*m+b*(1-m)
    tone=til(tone);p=til(p)
    save(name,ramp(.5+tone*amp,cols)*(1-pore*p[...,None]),tone*.05-p*.3,st,r+tone*.03+p*.2)
veneer('dark',[(26,13,9),(46,25,18),(64,37,27),(86,54,41)])
veneer('teak',[(128,86,46),(164,118,70),(186,142,92),(206,166,116)],r=.5)
# headboard: wood tile patchwork
def tiles(name,n,gx,gy,cols,var,st,r,gap,hvar,q=86,alt=False,amp=.14):
    rgb=np.zeros((n,n,3),np.float32);H=np.zeros((n,n),np.float32);R=np.zeros((n,n),np.float32)
    a=n//gx;b=n//gy
    for i in range(gy):
        for j in range(gx):
            v=rng.random()<.5 if alt else False
            t,p=grain(a if v else b,b if v else a,rng.integers(W),rng.integers(W))
            if v:t=t.T;p=p.T
            y=np.arange(b)[:,None]+.5;x=np.arange(a)[None]+.5;d=np.minimum(np.minimum(y,b-y),np.minimum(x,a-x))
            e=sm(gap*.5,gap*.5+3,d);k=rng.normal(0,var)
            c=ramp(.5+t*amp+k,cols)*(.42+.58*e)[...,None]*(1-.5*p[...,None])
            tilt=(rng.normal(0,.004)*(x-a/2)+rng.normal(0,.004)*(y-b/2))
            rgb[i*b:(i+1)*b,j*a:(j+1)*a]=c;H[i*b:(i+1)*b,j*a:(j+1)*a]=e*(1.5+rng.normal(0,hvar))+t*.12+tilt*hvar*3-p*.3
            R[i*b:(i+1)*b,j*a:(j+1)*a]=r+t*.04+(1-e)*.3+rng.normal(0,.04)
    save(name,rgb,H,st,R,q)
tiles('mosaic',2048,32,32,[(62,38,22),(98,66,42),(124,88,58),(154,114,78)],.13,2.0,.34,2,.75,alt=True,amp=.2)
tiles('headb',1024,8,8,[(48,25,18),(78,45,33),(104,64,48),(130,86,66)],.16,.8,.42,1,.05)
# swirl carved panel 2048 : covers 2.25 x 2.25 m
def swirl():
    n=2048;H=np.zeros((n,n),np.float32);Cv=np.ones((n,n),np.float32);edge=np.zeros((n,n),np.float32)
    r=np.random.default_rng(12);pts=[]
    # jittered rows painted top->bottom so lower discs overlap (scallop clouds)
    disc=[]
    for k in range(5200):
        R0=float(np.clip(r.lognormal(math.log(105),.33),55,190));x=r.random()*n;y=r.random()*n
        if all((min(abs(x-a),n-abs(x-a))**2+min(abs(y-b),n-abs(y-b))**2)>(.70*(R0+c))**2 for a,b,c in disc): disc.append((x,y,R0))
    disc.sort(key=lambda t:-t[2]+r.random()*60)
    for (x,y,R0) in disc:
        dr=r.choice([-1,1]);ph=r.random()*6.28;R1=R0*1.36
        for ox in(-n,0,n):
            for oy in(-n,0,n):
                cx,cy=x+ox,y+oy
                x0,x1,y0,y1=[int(v) for v in(max(0,cx-R1-2),min(n,cx+R1+2),max(0,cy-R1-2),min(n,cy+R1+2))]
                if x0>=x1 or y0>=y1: continue
                X=xx[y0:y1,x0:x1]-cx;Y=yy[y0:y1,x0:x1]-cy;d=np.sqrt(X*X+Y*Y);th=np.arctan2(Y,X)*dr+ph
                M=d<R1
                pit=R1*.40
                # archimedean spiral groove, ~2.1 turns, ends inside
                t=(d/pit-th/(2*np.pi));fr=np.abs(t-np.round(t))*pit
                turn=np.round(t)
                rad_ok=(d>R1*.10)&(d<R1*.98)&(turn>=0)&(turn<=2)
                g=np.where(rad_ok,1-sm(3.0,7.5,fr),0)
                rim=1-sm(3.5,9,R1-d)
                dome=.9*(1-(d/R1)**2)
                h=dome*5-np.maximum(g,rim)*4.2
                H[y0:y1,x0:x1][M]=h[M];Cv[y0:y1,x0:x1][M]=(1-.5*np.maximum(g,rim))[M]
    H=cv2.GaussianBlur(H,(0,0),1.6,borderType=cv2.BORDER_WRAP if False else cv2.BORDER_REFLECT)
    g=noise(n,n,1.1,9,.9,31);c=ramp(.5+g*.16,[(50,38,34),(70,56,51),(88,72,66)])*Cv[...,None]
    save('swirl',c,H,1.15,.36+(1-Cv)*.3+g*.02,88)
swirl()
# plaster
n=512;p=noise(n,n,1.0,1,1,50);save('plaster',None,p,.10)
p=noise(n,n,1.3,1,1,51);b=noise(n,n,2,1,1,52)
save('stucco',None,p,.35)
# travertine
n=1024;w=noise(n,n,1.9,7,.7,53);w2=noise(n,n,1.2,10,.8,54);t=np.sin(w*3.2)*.3+w2*.22
pit=(noise(n,n,.7,4,1,55)>2.35).astype(np.float32);pit=cv2.GaussianBlur(pit,(0,0),1)
save('trav',ramp(.55+t*.45,[(178,160,124),(206,192,160),(221,210,184),(233,226,206)])*(1-.25*pit[...,None]),-pit,.6,.22+pit*.4)
# bath floor tile 60cm x 60cm, 2x2 = 1.2m
n=1024;b=noise(n,n,2,1,1,56);d=np.minimum(np.minimum(xx[:n,:n]%512+.5,512-xx[:n,:n]%512-.5),np.minimum(yy[:n,:n]%512+.5,512-yy[:n,:n]%512-.5));e=sm(1.2,2.6,d)
c=(np.array([214,210,198])/255*(1+.008*b[...,None]))*(.52+.48*e)[...,None];save('btile',c,e,.9,.2+(1-e)*.5+.015*b)
# shower wall tile: 60x30 textured
n=1024;f=noise(n,n,1.15,1,1,57);dy=np.minimum(yy[:n,:n]%256+.5,256-yy[:n,:n]%256-.5);sh=((yy[:n,:n]//256)%2)*256;xx2=(xx[:n,:n]+sh)%512;dx=np.minimum(xx2+.5,512-xx2-.5);e=sm(.8,2.2,np.minimum(dx,dy))
save('stile',np.array([205,197,180])/255*(.74+.26*e)[...,None]*(1+.012*f[...,None]),e*1.2+f*.35,1.0,.42+(1-e)*.3)
# glass mosaic 24x24 per .5m
def gm(name,cols,wts):
    n=768;g=32;c=np.zeros((n,n,3),np.float32);H=np.zeros((n,n),np.float32);R=np.zeros((n,n),np.float32);s=n//g
    pal=np.array(cols,np.float32)/255
    y,x=np.mgrid[0:s,0:s]+.5;d=np.minimum(np.minimum(x,s-x),np.minimum(y,s-y));e=sm(1.0,2.4,d)
    for i in range(g):
        for j in range(g):
            k=pal[rng.choice(len(pal),p=np.array(wts)/sum(wts))]*rng.uniform(.85,1.15)
            grad=1+.25*((x/s-.5)*rng.normal(0,1)+(y/s-.5)*rng.normal(0,1))
            c[i*s:(i+1)*s,j*s:(j+1)*s]=(k*grad[...,None])*e[...,None]+np.array([.62,.61,.57])*(1-e[...,None]);H[i*s:(i+1)*s,j*s:(j+1)*s]=e+((x-s/2)*rng.normal(0,.02)+(y-s/2)*rng.normal(0,.02))
            R[i*s:(i+1)*s,j*s:(j+1)*s]=.12+(1-e)*.6
    save(name,c,H,1.0,R)
gm('glassdark',[(22,24,28),(52,56,60),(92,98,98),(134,138,130),(176,176,160)],[4,3,3,2,1.4])
gm('glasslight',[(40,44,48),(120,130,132),(164,172,170),(200,204,194),(226,226,214)],[.8,1.6,3,3,3])
# fabrics (neutral albedo ~ .9, tinted by material colour)
def weave(name,n,f,irr,st,am,fuzz=.0,slub=0):
    X=xx[:n,:n];Y=yy[:n,:n];wx=noise(n,n,1.6,1,1,60)*irr;wy=noise(n,n,1.6,1,1,61)*irr
    a=np.sin((X+wx)*2*np.pi*f/n);b=np.sin((Y+wy)*2*np.pi*f/n)
    chk=np.sign(np.sin((X+wx)*np.pi*f/n)*np.sin((Y+wy)*np.pi*f/n))
    h=np.where(chk>0,np.abs(np.sin((X+wx)*np.pi*f/n)),np.abs(np.sin((Y+wy)*np.pi*f/n)))
    v=noise(n,n,.8,12,.6,62)*.5+noise(n,n,.8,.6,12,63)*.5
    fz=noise(n,n,.9,1,1,64)
    c=(.90+(h-.6)*am+v*.022*(1+slub)+fz*fuzz)
    save(name,np.repeat(np.clip(c,0,1)[...,None],3,-1),h*1.0+v*.25,st,None)
weave('linen',1024,170,2.0,.7,.10,.01,1)
weave('canvas',1024,128,1.0,.8,.12,.008)
# bed stripe satin
n=512;X=xx[:n,:n];s=sm(.42,.58,(np.sin(X*2*np.pi*16/n)*.5+.5));c=.90+.035*s+noise(n,n,.6,1,1,70)*.008;save('satin',np.repeat(np.clip(c,0,1)[...,None],3,-1),s*.6+noise(n,n,1,1,1,71)*.12,.6)
# velvet throw
n=1024;v=noise(n,n,1.5,1.6,1,72);v2=noise(n,n,.8,1,1,73);save('velvet',np.repeat(np.clip(.80+.055*v+.02*v2,0,1)[...,None],3,-1),v*.6+v2*.3,.8)
# terry towel
n=512;v=noise(n,n,.15,1,1,74,hp=60);save('terry',np.repeat(np.clip(.93+.03*v,0,1)[...,None],3,-1),cv2.GaussianBlur(v,(0,0),1.2)*2,1.3)
# leather
n=1024;pts=rng.random((3200,2))*n
from scipy.spatial import cKDTree
kt=cKDTree(pts,boxsize=n);D,_=kt.query(np.stack([xx[:n,:n].ravel(),yy[:n,:n].ravel()],1),k=2);cell=(D[:,1]-D[:,0]).reshape(n,n).astype(np.float32);e=sm(0,4,cell);mott=noise(n,n,1.8,1,1,75)
save('leather',ramp(.5+mott*.16,[(92,46,26),(128,68,40),(156,90,56)])*(.86+.14*e)[...,None],e+mott*.1,.9,.40+(1-e)*.12+mott*.03)
# rattan weave
n=1024;g=16;s=n//g;c=np.zeros((n,n,3),np.float32);H=np.zeros((n,n),np.float32)
y,x=np.mgrid[0:s,0:s]/s
for i in range(g):
    for j in range(g):
        hor=(i+j)%2==0;u,v=(x,y) if hor else (y,x)
        st=3;vv=(v*st)%1;h=np.sin(np.pi*np.clip(u*1.0,0,1))**.6*(.55+.45*np.sin(np.pi*vv)**.5);k=np.stack([np.interp(np.floor(v*st),range(st),rng.uniform(.7,1.25,st))]*3,-1)
        H[i*s:(i+1)*s,j*s:(j+1)*s]=h*7;c[i*s:(i+1)*s,j*s:(j+1)*s]=np.array([62,56,56])/255*k*(.18+.95*h[...,None])
save('rattan',c,H,.8,.42+(1-np.clip(H/7,0,1))*.4)
# cushion ogee trellis
n=1024;X=xx[:n,:n]/n*5*2*np.pi;Y=yy[:n,:n]/n*4*2*np.pi
q=np.cos(X)*.62+np.cos(Y);l=np.abs(q)-.0
a=np.abs(np.cos(X/1)+1.05*np.cos(Y));line=1-sm(.12,.24,a)
wv=noise(n,n,.6,1,1,80);c=np.array([196,190,176])/255*(1+.035*wv[...,None]);c=c*(1-line[...,None])+np.array([104,142,138])/255*line[...,None];save('trellis',c,line*.5+wv*.3,.7)
# concrete
n=512;v=noise(n,n,1.6,1,1,81);v2=noise(n,n,.7,1,1,82);save('conc',np.array([176,168,154])[None,None]/255*(1+.09*v[...,None]+.05*v2[...,None]),v2,.8,np.full((n,n),.85))
# thatch strip albedo + base
n=1024;g=noise(n,n,.6,.8,14,83);g2=noise(n,n,1.2,1,5,84);save('thatch',ramp(.45+g*.2+g2*.12,[(66,62,56),(118,113,104),(158,153,145),(190,186,178)]),g*1.6,2.2)
