# version 6 animals -> build/life6h_raw.json + life6.raw, and the picture life6_c.webp
import numpy as np,json,os
from PIL import Image
B='/home/claude/build/';SP=np.load('/home/claude/life/sp6.npy',allow_pickle=True).item();blob=bytearray();out=[]
def put(a): b=a.tobytes();o=len(blob);blob.extend(b);blob.extend(b'\0'*((-len(blob))%4));return [o,len(b)]
for k,s in SP.items():
    p,n,uv,t=s['p'],s['n'],s['uv'],s['t'];lo,hi=p.min(0),np.maximum(p.max(0)-p.min(0),1e-6);q=np.zeros((len(p),4),np.uint16);q[:,:3]=np.round((p-lo)/hi*65535);nn=np.zeros((len(p),4),np.int8);nn[:,:3]=np.round(np.clip(n,-1,1)*127)
    out.append(dict(n=k,b=0,nv=len(p),ni=int(t.size),box=[round(float(x),5) for x in (*lo,*hi)],pos=put(q),nrm=put(nn),idx=put(t.reshape(-1).astype(np.uint32)),ub=[0,0,1,1],uv=put(np.round(np.clip(uv,0,1)*65535).astype(np.uint16)),col=put(np.round(np.clip(s['d'],0,1)*255).astype(np.uint8)),L=s['L']))
json.dump(dict(groups=out),open(B+'life6h_raw.json','w'));open(B+'life6.raw','wb').write(blob)
im=Image.open('/home/claude/work/life6_atlas.png');a=np.asarray(im).copy();im.save('/home/claude/b2/tex/life6_c.webp',quality=84,alpha_quality=90,method=6,exact=True);print(len(out),'animals',round(len(blob)/1e6,2),'MB raw; picture KB',os.path.getsize('/home/claude/b2/tex/life6_c.webp')//1000)
