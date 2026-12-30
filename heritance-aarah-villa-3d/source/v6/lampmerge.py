# the toilet room in the bathroom's light maps: daylight and sunset light calculated again without the panel that stood in it, plus its downlight
import numpy as np,json,cv2,oidn,os
from PIL import Image
from scipy import ndimage as ni
os.chdir('/home/claude');exec(open('lmcol.py').read());S=1.33
D=oidn.NewDevice();oidn.CommitDevice(D)
def den(a):
    a=np.ascontiguousarray(a.astype(np.float32));r=np.zeros_like(a);f=oidn.NewFilter(D,'RTLightmap')
    oidn.SetSharedFilterImage(f,'color',a,oidn.FORMAT_FLOAT3,a.shape[1],a.shape[0]);oidn.SetSharedFilterImage(f,'output',r,oidn.FORMAT_FLOAT3,a.shape[1],a.shape[0]);oidn.CommitFilter(f);oidn.ExecuteFilter(f);oidn.ReleaseFilter(f);return r
def get(f):      # the upper back wall comes from a calculation of its own (argument west)
    z=dict(np.load(f'build/{f}.npz'))
    if os.path.exists(f'build/{f}_w.npz'):
        w=np.load(f'build/{f}_w.npz');m=np.abs(w['pos' if 'pos' in w else 'lm']).sum(-1)>0
        for k in z: q=z[k].copy();q[m]=w[k][m];z[k]=q
    return z
P=json.load(open('build/wclamp.json'));L=get('wclamp_lm')['lm'];s=L.shape[0];I=np.load('build/isl_bath.npy')
if I.shape[0]!=s: I=cv2.resize(I,(s,s),interpolation=cv2.INTER_NEAREST)
near=ni.distance_transform_edt(I==0,return_distances=False,return_indices=True)
def clean(l,soft=0):
    """each piece of wall on its own: gaps filled, noise out, and the border drawn outwards"""
    lit=l.sum(-1)>1e-7;n=np.bincount(I.ravel());k=np.bincount(I.ravel(),weights=lit.ravel().astype(float),minlength=len(n));out=np.zeros_like(l);c=0
    for i,sl in enumerate(ni.find_objects(I),1):
        if sl is None or k[i]<.5*n[i] or k[i]<4: continue
        y0,y1,x0,x1=max(0,sl[0].start-3),min(s,sl[0].stop+3),max(0,sl[1].start-3),min(s,sl[1].stop+3);m=I[y0:y1,x0:x1]==i;v=l[y0:y1,x0:x1];ok=m&lit[y0:y1,x0:x1]
        if ok.sum()>30:
            e=cv2.erode(m.astype(np.uint8),np.ones((3,3),np.uint8))>0
            if (ok&e).sum()>12: ok=ok&e
        idx=ni.distance_transform_edt(~ok,return_distances=False,return_indices=True);f=v[idx[0],idx[1]]
        if soft:      # daylight in here is even and noisy: bright dots off, then the mean of the neighbourhood, never across the border
            w=ok.astype(np.float32);g=lambda q,sg:cv2.GaussianBlur(q*w[...,None],(0,0),sg)/np.maximum(cv2.GaussianBlur(w,(0,0),sg),1e-6)[...,None]
            u=v.max(-1);lim=np.maximum(g(np.minimum(u,np.percentile(u[ok],98))[...,None].repeat(3,2),4)[...,0]*4,1e-5);v=v*np.minimum(1,lim/np.maximum(u,1e-7))[...,None];f=g(v,min(soft*.6,1.6));f=f[idx[0],idx[1]]
        q=min(16,min(f.shape[:2])-1)
        if min(m.shape)-6>=24: r=den(cv2.copyMakeBorder(f,q,q,q,q,cv2.BORDER_REFLECT_101))[q:-q,q:-q]
        else: r=cv2.GaussianBlur(f,(0,0),1.6)
        if soft: r=g(r,soft);r=r[idx[0],idx[1]]
        out[y0:y1,x0:x1][m]=np.maximum(r,0)[m];c+=1
    return out[near[0],near[1]],c
W=np.array([.3,.55,.15],np.float32);l,c=clean(np.repeat((L@W)[...,None],3,2));l=l[...,0];print('pieces lit',c,'strongest',round(float(l.max()),3))
for j,(pre,js,tag) in enumerate((('lm','lm','day'),('ls','lm2','dusk'))):
    z=get(f'wcroom_{tag}');mx=json.load(open(f't6/{js}_v5.json'))['bath'];a=np.asarray(Image.open(f't6/{pre}_bath_v5.webp').convert('RGBA')).astype(np.float32)/255;old=a[...,:3]**2.2*mx
    new,_=clean(np.minimum(z['sky']+z['sun'],6),2.6);new=tint(new,'bath',bool(j));Y=new@W;c_=np.median(new[Y>1e-4]/Y[Y>1e-4][:,None],0);new=Y[...,None]*(.75*c_+.25*new/np.maximum(Y,1e-6)[...,None]);p=z['pos']/S;p=p[near[0],near[1]];x,y,h=p[...,0],p[...,1],p[...,2]
    box=(np.abs(z['pos'][near[0],near[1]]).sum(-1)>0)&(x>.98)&(y>-.32)&(y<.42)&(h<2.24)&(new.sum(-1)>0);k=box*np.clip((2.055-x)/.05,0,1)
    t=(k>.99)&(y<.22)&(y>-.29)&(old@W>.002);r=float(np.median((old@W)[t])/np.median((new@W)[t]));print(tag,'old/new',round(r,3),'texels',int((k>0).sum()))
    base=old*(1-k[...,None])+new*r*k[...,None];q=base+l[...,None]*P['k'][j]*np.array(P['col'][j],np.float32);e=np.clip(q/mx,0,1)**(1/2.2);al=a[...,3];al=np.where(k>.5,np.minimum(al,al[k>.5].min()),al)
    Image.fromarray(np.dstack([(e*255+.5).astype(np.uint8),(al*255+.5).astype(np.uint8)]),'RGBA').save(f'b2/tex/{pre}_bath.webp',quality=95,exact=True,alpha_quality=94,method=5)
    m=k>.5;print(pre,'before',old[m].mean(0).round(4),'after',q[m].mean(0).round(4),'too bright %.3f%%'%(100*(q[m].max(-1)>mx).mean()),os.path.getsize(f'b2/tex/{pre}_bath.webp')//1024,'KB')
