# one leaf of a coconut palm with its many thin leaflets: colour + cut-out. Drawn large, then made small
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
L,H=2048,720;rng=np.random.default_rng(8);im=Image.new('RGB',(L,H),(70,98,38));al=Image.new('L',(L,H),0);D=ImageDraw.Draw(im);A=ImageDraw.Draw(al);c=H/2
def blade(x,y,ang,ln,w,col,side):
    n=12;P=[];Q=[];px,py=x,y;a=ang
    for i in range(n+1):
        t=i/n;ww=w*(np.sin(np.pi*min(1,.18+.82*t))**.8 if t>.05 else .6)*(1-.25*t);nx,ny=-np.sin(a),np.cos(a);P.append((px+nx*ww/2,py+ny*ww/2));Q.append((px-nx*ww/2,py-ny*ww/2));px+=np.cos(a)*ln/n;py+=np.sin(a)*ln/n;a-=side*.030*(1+t)
    poly=P+Q[::-1];A.polygon(poly,fill=255);D.polygon(poly,fill=tuple(int(v) for v in col));m=[((p[0]+q[0])/2,(p[1]+q[1])/2) for p,q in zip(P,Q)];D.line(m,fill=tuple(int(min(255,v*1.22)) for v in col),width=2);D.line(Q[:n],fill=tuple(int(v*.72) for v in col),width=3)
N=74
for k in range(N):
    s=.035+.955*(k/(N-1))**.97
    for e in (-1,1):
        if rng.random()<.035: continue
        pr=min(1,.34+s*2.6)*(1-.62*max(0,(s-.45)/.55)**1.6);ln=pr*.50*H*rng.uniform(.90,1.06);ang=e*np.radians((66-40*s)+rng.normal(0,4.5));g=rng.uniform(.80,1.12);dry=rng.random()<.05
        col=np.array([92,122,46])*g if not dry else np.array([150,126,66])*g
        x=s*L*.985+rng.normal(0,3)
        blade(x,c,ang,min(ln,(L-x)*1.15+40),rng.uniform(17,23)*(1-.35*s),col,e)
D.line([(0,c),(L*.97,c)],fill=(150,150,84),width=12);A.line([(0,c),(L*.985,c)],fill=255,width=13);A.polygon([(0,c-13),(L*.3,c-7),(L*.3,c+7),(0,c+13)],fill=255);D.polygon([(0,c-13),(L*.3,c-7),(L*.3,c+7),(0,c+13)],fill=(158,152,90))
a=np.asarray(al,np.float32)/255;q=np.asarray(im,np.float32)
idx=nd.distance_transform_edt(a<.5,return_distances=False,return_indices=True);q=q[idx[0],idx[1]]     # colour runs on under the cut-out, no dark rims
o=np.dstack([q,a*255]).astype(np.uint8);o=Image.fromarray(o,'RGBA');w=Image.new('RGBA',(L,H));r=o.split();small=[v.resize((512,192),Image.LANCZOS) for v in r];o=Image.merge('RGBA',small);o.save('/home/claude/b2/tex/air_frond.webp',quality=88,method=6,exact=True)
import os;print(os.path.getsize('/home/claude/b2/tex/air_frond.webp'),'cover',np.asarray(small[3]).mean()/255);bg=Image.new('RGBA',(512,192),(190,210,225,255));bg.alpha_composite(o);bg.resize((1536,576)).convert('RGB').save('frond.jpg')
