# own textures for the honeymoon set-up: petals (2x2 sheet), palm leaf, and the scanned lantern's maps
import numpy as np,cv2,bpy
rng=np.random.default_rng(3);T='b2/tex/'
def ns(h,w,fy,fx,s=0):
    r=np.random.default_rng(s).random((fy+3,fx+3)).astype(np.float32);m=cv2.resize(r,(int(w*(fx+3)/fx),int(h*(fy+3)/fy)),interpolation=cv2.INTER_CUBIC);return m[:h,:w]-.5
N=512;v=1-(np.arange(N)+.5)[:,None]/N;u=((np.arange(N)+.5)/N*2-1)[None]     # v: 0 base .. 1 tip (image is flipped: row 0 = tip)
an=np.arctan2(np.broadcast_to(u,(N,N)),np.broadcast_to(v+.12,(N,N)));rr=np.hypot(u,v+.12)
ln=lambda c:np.where(np.array(c)/255<=.04045,np.array(c)/255/12.92,((np.array(c)/255+.055)/1.055)**2.4).astype(np.float32)
def vein(seed,f=70):
    a=np.random.default_rng(seed).random(4096).astype(np.float32);a=cv2.GaussianBlur(a[None],(0,0),4096/f/14)[0]
    x=((an+1.7)/3.4*4095).clip(0,4095);b=a[x.astype(int)];b=(b-b.mean())/b.std();return b*(.4+.6*np.clip(v,0,1))
def cell(base,mid,tip,foot,seed,k=(.05,.42),amp=.07):
    m=lambda a,b,t:a*(1-t[...,None])+b*t[...,None];t=np.broadcast_to(v,(N,N)).astype(np.float32)
    c=m(ln(base),ln(mid),np.clip(t/.55,0,1));c=m(c,ln(tip)*np.ones(3,np.float32),np.clip((t-.55)/.45,0,1)**1.3)
    f=np.exp(-(np.clip(rr-.12,0,9)/k[1])**2*4)[...,None]*1.0;c=c*(1-f)+ln(foot)*f
    e=np.clip((np.abs(u)-.72)/.28,0,1)*.16;c=c*(1-e[...,None])
    c=c*np.exp(vein(seed)*amp+ns(N,N,5,5,seed+1)*.34+ns(N,N,17,17,seed+2)*.14)[...,None];return c
C=[cell((132,8,20),(176,14,32),(196,24,44),(214,120,92),1,(0,.20)),cell((92,4,14),(134,8,24),(158,14,34),(190,96,76),11,(0,.18)),
   cell((226,112,132),(236,148,160),(243,178,184),(250,232,200),21,(0,.26),.045),cell((252,214,84),(252,244,226),(252,250,244),(246,178,30),31,(0,.62),.018)]
S=np.vstack([np.hstack([C[2],C[3]]),np.hstack([C[0],C[1]])])        # uv origin bottom-left: cell 0 = (0,0)
g=np.where(S<=.0031308,S*12.92,1.055*np.clip(S,0,1)**(1/2.4)-.055);cv2.imwrite(T+'petal_c.webp',(np.clip(g,0,1)*255+.5).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,90])
def nrm(h,k,r):   # height -> normal + roughness, OpenGL green up, packed like the other maps
    gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)/8*k;gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)/8*k;n=np.dstack([-gx,gy,np.ones_like(gx)]);n/=np.linalg.norm(n,axis=2,keepdims=True);o=(n*.5+.5);o[...,2]=r;return (np.clip(o,0,1)*255+.5).astype(np.uint8)
def jpg(p,a,q=92): cv2.imwrite(p,a[...,::-1],[cv2.IMWRITE_JPEG_QUALITY,q,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
H=[vein(s)*1.0+ns(N,N,9,9,s+5)*5+ns(N,N,40,40,s+6)*1.6 for s in(1,11,21)]+[ns(N,N,7,7,40)*5+vein(31)*.5];H=np.vstack([np.hstack([H[2],H[3]]),np.hstack([H[0],H[1]])]).astype(np.float32);H=cv2.GaussianBlur(H,(0,0),1.6);H=cv2.resize(H,(512,512),interpolation=cv2.INTER_AREA);jpg(T+'petal_n.jpg',nrm(H,.55,np.full_like(H,.52)),88)
# palm leaf: parallel veins along x, pale midrib
h,w=256,1024;y=np.arange(h)/h;a=np.random.default_rng(8).random(h).astype(np.float32);f=cv2.GaussianBlur(a[None],(0,0),1.1)[0];f=(f-f.mean())/f.std();fine=np.tile(f[:,None],(1,w))+ns(h,w,60,5,9)*1.4
l=ns(h,w,3,7,10)+ns(h,w,9,24,11)*.5;rib=np.exp(-((y-.5)/.028)**2)[:,None]*np.ones((1,w));c=ln((96,132,46))*np.exp(fine*.10+l*.55)[...,None];tt=np.clip(.5+l*1.4,0,1)[...,None];c=c*(1-tt*.45)+ln((150,166,66))*tt*.45*np.exp(fine*.07)[...,None];c=c*(1-rib[...,None]*.7)+ln((186,190,112))*rib[...,None]*.7
sp=(ns(h,w,90,320,12)>.40)&(ns(h,w,12,40,13)>.12);c=np.where(cv2.GaussianBlur(sp.astype(np.float32),(0,0),1.2)[...,None]>.4,c*.62,c)
g=1.055*np.clip(c,.0031308,1)**(1/2.4)-.055;cv2.imwrite(T+'leaf_c.webp',(np.clip(g,0,1)*255+.5).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,88]);jpg(T+'leaf_n.jpg',nrm(cv2.GaussianBlur((fine*1.0-rib*3.5).astype(np.float32),(0,0),1.0),.8,np.full((h,w),.42,np.float32)+(fine*.03).astype(np.float32)))
# scanned lantern
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath='dl/m/wooden_lantern_01.glb')
def img(n):
    i=[i for i in bpy.data.images if n in i.name][0];i.colorspace_settings.name='Non-Color';a=np.empty(i.size[0]*i.size[1]*4,np.float32);i.pixels.foreach_get(a);return a.reshape(i.size[1],i.size[0],4)[::-1,:,:3].copy()
print([i.name for i in bpy.data.images]);d=img('wooden_lantern_01_diff');n=img('wooden_lantern_01_nor');d,n=[cv2.resize(x,(768,768),interpolation=cv2.INTER_AREA) for x in(d,n)]
cv2.imwrite(T+'lantern_c.webp',(np.clip(d,0,1)*255+.5).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,88]);L=d.mean(2);n[...,2]=np.clip(.74-(L-L.mean())*.5,.4,.9);jpg(T+'lantern_n.jpg',(np.clip(n,0,1)*255+.5).astype(np.uint8),90)
cv2.imwrite('work/hm/tex.jpg',np.hstack([cv2.resize(cv2.imread(T+'petal_c.webp'),(600,600)),np.vstack([cv2.resize(cv2.imread(T+'leaf_c.webp'),(800,200)),cv2.resize(cv2.imread(T+'leaf_n.jpg'),(800,200)),np.hstack([cv2.resize(cv2.imread(T+'lantern_c.webp'),(400,200)),cv2.resize(cv2.imread(T+'petal_n.jpg'),(400,200))])])]))
import os
for k in('petal_c.webp','petal_n.jpg','leaf_c.webp','leaf_n.jpg','lantern_c.webp','lantern_n.jpg'): print(k,os.path.getsize(T+k))
