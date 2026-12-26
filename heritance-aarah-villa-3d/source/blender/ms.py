import numpy as np,pycolmap
S2=.45;T2=np.array([4.04,5.14,0.0])
def mk(d,npz):
    Z=np.load(npz);r=pycolmap.Reconstruction(d);return dict(M=Z['M'],o=Z['o'],cam=list(r.cameras.values())[0],I={int(i.name[:4]):i for i in r.images.values()})
A1=mk('sfm/1','a1.npz');A2=mk('sfm/2','a2.npz')
def ray(f,u,v,raw=False):
    A=A1 if f<475 else A2;im=A['I'][f];p=A['cam'].cam_from_img(np.array([[u,v]],float))[0]
    R=im.cam_from_world().rotation.matrix()
    d=A['M']@(R.T@np.array([p[0],p[1],1.]));c=A['M']@(im.projection_center()-A['o'])
    if f>475 and not raw: c=c*S2+T2
    c=c+np.array([0,0,1.01 if f<475 else ZF]);return c,d
ZF=2.05*S2
def hit(f,u,v,ax,val,raw=False):
    c,d=ray(f,u,v,raw);t=(val-c[ax])/d[ax];return (c+t*d)
def tri(a,b,raw=False):
    c1,d1=ray(*a,raw);c2,d2=ray(*b,raw);d1=d1/np.linalg.norm(d1);d2=d2/np.linalg.norm(d2)
    A=np.stack([d1,-d2],1);t=np.linalg.lstsq(A,c2-c1,rcond=None)[0];return (c1+t[0]*d1+c2+t[1]*d2)/2
