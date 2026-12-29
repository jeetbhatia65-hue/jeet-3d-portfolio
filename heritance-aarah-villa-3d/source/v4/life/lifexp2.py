# writes the coral picture (life2_c.webp) and packs the coral mesh with the sea animals
import numpy as np,json
from PIL import Image
B='/home/claude/build/';T='/home/claude/b2/tex/'
t=np.load('reef2_tex.npz');m=np.load('reef2_mesh.npz');W,H=2048,1024;rgb=(t['rgb']/65535*255).round().astype(np.uint8);a=t['a'].copy()
# the halo on the sand sits in a free corner of the picture
hx,hy,hw,hh=8,896,176,120;h=np.asarray(Image.fromarray((m['halo']*255).round().astype(np.uint8)).resize((hw,hh),Image.LANCZOS));rgb[hy-8:1024,0:hx+hw+8]=0;a[hy-8:1024,0:hx+hw+8]=0;a[hy:hy+hh,hx:hx+hw]=h;a[1023]=0
im=np.dstack([rgb,a]);Image.fromarray(im,'RGBA').save(T+'life2_c.webp',quality=84,alpha_quality=92,method=6,exact=True)
import os;print('picture KB',os.path.getsize(T+'life2_c.webp')//1000)
V,N,U,TT,C,S=m['v'],m['n'],m['uv'],m['t'],m['c'],m['sw'];X0,X1,Z0,Z1=m['hb'];nx,nz=20,14
g=np.array([(X0+(X1-X0)*i/nx,.0035,Z0+(Z1-Z0)*j/nz) for j in range(nz+1) for i in range(nx+1)]);gu=np.array([((hx+hw*i/nx)/W,(hy+hh*j/nz)/H) for j in range(nz+1) for i in range(nx+1)]);gt=[]
for j in range(nz):
    for i in range(nx): q=j*(nx+1)+i;gt+=[(q,q+nx+1,q+1),(q+1,q+nx+1,q+nx+2)]
gt=np.array(gt);f=np.cross(g[gt[:,1]]-g[gt[:,0]],g[gt[:,2]]-g[gt[:,0]]);assert (f[:,1]>0).all()
TT=np.vstack([TT,gt+len(V)]);V=np.vstack([V,g]);N=np.vstack([N,np.tile([0,1,0],(len(g),1))]);U=np.vstack([U,gu]);C=np.vstack([C,np.zeros((len(g),3))]);S=np.r_[S,np.zeros(len(g))];C=np.clip(C,0,1);C[:len(m['v'])]=np.maximum(C[:len(m['v'])],.006)
SP=np.load('sp.npy',allow_pickle=True).item();blob=bytearray();out=[]
def put(a): b=a.tobytes();o=len(blob);blob.extend(b);blob.extend(b'\0'*((-len(blob))%4));return [o,len(b)]
def grp(name,p,n,t,uv=None,col=None,**k):
    lo,hi=p.min(0),np.maximum(p.max(0)-p.min(0),1e-6);q=np.zeros((len(p),4),np.uint16);q[:,:3]=np.round((p-lo)/hi*65535);nn=np.zeros((len(p),4),np.int8);nn[:,:3]=np.round(np.clip(n,-1,1)*127);g=dict(n=name,b=0,nv=len(p),ni=t.size,box=[round(float(x),5) for x in (*lo,*hi)],pos=put(q),nrm=put(nn),idx=put(t.reshape(-1).astype(np.uint32)),**k)
    if uv is not None: g['ub']=[0,0,1,1];g['uv']=put(np.round(np.clip(uv,0,1)*65535).astype(np.uint16))
    if col is not None: g['col']=put(np.round(np.clip(col,0,1)*255).astype(np.uint8))
    out.append(g)
for k,s in SP.items(): grp(k,s['p'],s['n'],s['t'],uv=s['uv'],L=round(float(s['L']),4))
grp('reef',V,N,TT,uv=U,col=np.c_[np.sqrt(C),S]);json.dump(dict(groups=out),open(B+'lifeh_raw.json','w'));open(B+'life.raw','wb').write(blob);print(len(out),'groups',round(len(blob)/1e6,2),'MB raw  reef',len(V),len(TT),'top',V[:,1].max().round(3))
