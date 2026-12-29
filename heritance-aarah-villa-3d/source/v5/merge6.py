# the newly lit pieces go back into the light maps
import numpy as np,cv2,sys,os
for at in('ext','bed','furn'):
    for tag,src in(('','build/'),('_dusk','build/dusk/')):
        f=f'{src}lm_{at}.npz';bak=f'{src}lm_{at}_v4.npz'
        if not os.path.exists(bak): os.replace(f,bak)
        z=dict(np.load(bak));p=np.load(f'build/part/{at}{tag}.npz');s=z['sky'].shape[0];I=np.load(f'build/isl_{at}.npy')
        if I.shape[0]!=s: I=cv2.resize(I,(s,s),interpolation=cv2.INTER_NEAREST)
        c=p['sky'].astype(np.float32).sum(-1)>0;n=np.bincount(I.ravel());k=np.bincount(I.ravel(),weights=c.ravel().astype(float),minlength=len(n));ok=(k>.6*n);ok[0]=False;m=ok[I]&c
        old=z['sky'][m].astype(np.float32).mean();new=p['sky'][m].astype(np.float32).mean()
        for q in('sky','sun','dir'):
            a=z[q].copy();a[m]=p[q][m];z[q]=a
        np.savez_compressed(f,**z);print(at+tag,'islands',int(ok.sum()),'texels %.2f%%'%(m.mean()*100),'mean light before %.4f after %.4f'%(old,new))
