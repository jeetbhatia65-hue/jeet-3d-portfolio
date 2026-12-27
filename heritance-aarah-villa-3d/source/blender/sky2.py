# dusk: Poly Haven "belfast_sunset_puresky" (CC0), turned so the sun sets in front of the deck, horizon warmed
import numpy as np,cv2,json,math
AZ,EL=math.radians(-8),math.radians(4.6)                      # plan: 0 = straight out from the deck
SUN=np.array([math.sin(AZ)*math.cos(EL),math.sin(EL),-math.cos(AZ)*math.cos(EL)])   # viewer axes: x right, y up, z towards the jetty
a=cv2.imread('dl/ph/belfast_4k.hdr',-1)[...,::-1].astype(np.float32);h,w=a.shape[:2];a=a[:h//2]
L=a@np.array([.21,.72,.07],np.float32);sx=int(np.unravel_index(np.argmax(cv2.GaussianBlur(L,(0,0),3)),L.shape)[1])+int(w*.012)
W,H=4096,1024
u=(np.arange(W)+.5)/W;phi=(u-.5)*2*np.pi;ps=math.atan2(SUN[2],SUN[0]);d=np.angle(np.exp(1j*(phi-ps)))     # angle from the sun, same turning sense as a photograph seen from inside
col=((sx+d/(2*np.pi)*w)%w).astype(np.float32);el=(1-(np.arange(H)+.5)/H)*90;row=(90-el)/180*h-.5
b=cv2.remap(np.concatenate([a,a[:,:8]],1),np.tile(col,(H,1)),np.tile(row.astype(np.float32)[:,None],(1,W)),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
dd=np.abs(d)[None]*180/np.pi;E=el[:,None];near=np.exp(-(dd/75)**2);low=np.exp(-(E/13)**1.4)
g=low*(.35+.65*near);warm=np.array([1.24,.80,.46],np.float32);b=b*(1+(warm-1)*g[...,None]);
hz=np.exp(-(E/5.5)**1.2)*(1-near)*.55;b=b*(1-hz[...,None])+hz[...,None]*np.array([1.75,1.10,1.02],np.float32)*(.55+.45*np.exp(-(dd/120)**2))[...,None]   # soft pink belt all around the horizon
b=np.maximum(b,0)*.24;Lb=cv2.GaussianBlur(b@np.array([.21,.72,.07],np.float32),(0,0),14);b=b*((Lb+.03)/.30)[...,None]**-.36;print('zenith',b[:300].mean((0,1)),'horizon near',b[-60:,np.abs(d)<.3].mean((0,1)),'far',b[-60:,np.abs(d)>2].mean((0,1)),'max',b.max())
K=np.array([5.0,3.2,2.2],np.float32);e=np.sqrt(np.clip(b/K,0,1));cv2.imwrite('b2/tex/sky2.webp',(e*255+.5).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,96])
# light for the bake, in Blender's direction convention (x right, y = -z, z up)
Wb,Hb=2048,1024;ub=(np.arange(Wb)+.5)/Wb;th=(.5-ub)*2*np.pi      # azimuth of column in blender: direction = (cos(th'),sin(th')) with u = .5 - atan2(y,x)/2pi  (y,x of -dir convention checked by render)
v=np.zeros((Hb,Wb,3),np.float32);pv=np.arctan2(-np.sin(th),np.cos(th))    # viewer azimuth atan2(z,x) = atan2(-y,x)
cb=((pv/(2*np.pi)+.5)%1*W).astype(np.float32);eb=90-(np.arange(Hb)+.5)/Hb*180;rb=((1-np.clip(eb,0,90)/90)*H-.5).astype(np.float32)
v=cv2.remap(np.concatenate([b,b[:,:8]],1),np.tile(cb,(Hb,1)),np.tile(rb[:,None],(1,Wb)),cv2.INTER_AREA if 0 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE);lo=eb<0;v[lo]=v[~lo][-6:].mean((0,1))*np.array([.10,.13,.15]);cv2.imwrite('b2/env2.hdr',v[...,::-1].astype(np.float32))
json.dump(dict(sun=[float(round(x,5)) for x in SUN],K=[float(x) for x in K]),open('b2/dusk.json','w'));print(SUN)
import os;print(os.path.getsize('b2/tex/sky2.webp'))
