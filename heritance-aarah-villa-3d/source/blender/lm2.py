import numpy as np,cv2,sys,oidn,json,os
from scipy import ndimage as ni
D=oidn.NewDevice();oidn.CommitDevice(D)
def den(a):
    a=np.ascontiguousarray(a.astype(np.float32));r=np.zeros_like(a);f=oidn.NewFilter(D,'RTLightmap')
    oidn.SetSharedFilterImage(f,'color',a,oidn.FORMAT_FLOAT3,a.shape[1],a.shape[0]);oidn.SetSharedFilterImage(f,'output',r,oidn.FORMAT_FLOAT3,a.shape[1],a.shape[0]);oidn.CommitFilter(f);oidn.ExecuteFilter(f);oidn.ReleaseFilter(f);return r
P=dict(bed=98.5,furn=99.3,bath=99.3)
DUSK='dusk' in sys.argv;exec(open('lmcol.py').read());SRC='build/duskq/' if 'quick' in sys.argv else 'build/dusk/' if DUSK else 'build/';PRE,JS=('ls','build/lm2.json') if DUSK else ('lm','build/lm.json')
if os.path.exists('build/cast.json'):
    c_=json.load(open('build/cast.json'));[c_.pop(k+('_dusk' if DUSK else ''),None) for k in sys.argv[1:]];json.dump(c_,open('build/cast.json','w'))
for at in [x for x in sys.argv[1:] if x not in('dusk','quick')]:
    z=np.load(f'{SRC}lm_{at}.npz');a=np.minimum(z['sky'].astype(np.float32)+z['sun'].astype(np.float32),6);dr=np.clip(z['dir'].astype(np.float32)/1.75,0,1)
    a=tint(a,at,DUSK)
    I=np.load(f'build/isl_{at}.npy');s=a.shape[0];out=np.zeros_like(a)
    if I.shape[0]!=s: I=cv2.resize(I,(s,s),interpolation=cv2.INTER_NEAREST)
    for k,sl in enumerate(ni.find_objects(I),1):
        if sl is None: continue
        y0,y1,x0,x1=max(0,sl[0].start-3),min(s,sl[0].stop+3),max(0,sl[1].start-3),min(s,sl[1].stop+3)
        m=I[y0:y1,x0:x1]==k;c=a[y0:y1,x0:x1];ok=m&(c.sum(-1)>1e-6)
        if ok.sum()==0: continue
        th=ok.sum()/max(m.shape)
        if th>5:
            e=cv2.erode(m.astype(np.uint8),np.ones((3,3),np.uint8))>0
            if (ok&e).sum()>6: ok=ok&e
        if ok.sum()>4:  # robust firefly clamp
            l=c.max(-1);med=np.median(l[ok]);q=np.percentile(l[ok],97);lim=max(q*1.6,med*3);c=c*np.minimum(1,lim/np.maximum(l,1e-6))[...,None]
        idx=ni.distance_transform_edt(~ok,return_distances=False,return_indices=True);w0=ok.astype(np.float32);b0=cv2.GaussianBlur(c*w0[...,None],(0,0),6)/np.maximum(cv2.GaussianBlur(w0,(0,0),6),1e-6)[...,None];sm=b0[idx[0],idx[1]];f=np.where(ok[...,None],c,sm)
        if min(m.shape)-6>=30 and th>20:
            r=den(cv2.copyMakeBorder(f,16,16,16,16,cv2.BORDER_REPLICATE))[16:-16,16:-16]
        elif min(m.shape)-6>=6 and max(m.shape)-6>=24:      # narrow strips: mirror them until the denoiser has enough to work with
            g=np.pad(f,((20,20),(20,20),(0,0)),mode='symmetric');r=cv2.GaussianBlur(den(cv2.GaussianBlur(g,(0,0),2.6)),(0,0),1.8)[20:-20,20:-20]
        else:
            w=ok.astype(np.float32);sg=(3.0 if max(m.shape)<16 else 8.0);wb=cv2.GaussianBlur(w,(0,0),sg);r=cv2.GaussianBlur(f*w[...,None],(0,0),sg)/np.maximum(wb,1e-6)[...,None];r=np.where((wb>1e-4)[...,None],r,f)
        out[y0:y1,x0:x1][m]=np.maximum(r,0)[m]
    idx=ni.distance_transform_edt(I==0,return_distances=False,return_indices=True);out=out[idx[0],idx[1]]
    v=out[I>0];mx=float(np.percentile(v,P.get(at,99.6))*1.12);e=np.clip(out/mx,0,1)**(1/2.2)
    ds=dr.copy();b=I==0;ds=ds[idx[0],idx[1]];ds=cv2.medianBlur((ds*255+.5).astype(np.uint8),3)
    from PIL import Image
    Image.fromarray(np.dstack([(e*255+.5).astype(np.uint8),(85+ds*(170/255)+.5).astype(np.uint8)]),'RGBA').save(f'b2/tex/{PRE}_{at}.webp',quality=94,exact=True,alpha_quality=92,method=4)
    meta=json.load(open(JS)) if os.path.exists(JS) else {};meta[at]=mx;json.dump(meta,open(JS,'w'));print(at,round(mx,3),v.mean(0),os.path.getsize(f'b2/tex/{PRE}_{at}.webp'),flush=True)
