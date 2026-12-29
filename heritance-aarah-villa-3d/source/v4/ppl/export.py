# python3 export.py [names] : builds every guest once and keeps it as build/ppl/<name>.npz ; then the pack step writes build/ppl_raw
import sys,os,math,json;sys.path.insert(0,'/home/claude/ppl')
import numpy as np,bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
import mkppl
from mkppl import *
O='/home/claude/build/ppl/';os.makedirs(O,exist_ok=True)
def normals(p,t,m):
    key=np.round(np.column_stack([p*2000,m*1e5]));_,i=np.unique(key,axis=0,return_inverse=True);i=i.ravel();n=np.zeros((i.max()+1,3));f=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]])
    e=[p[t[:,(k+1)%3]]-p[t[:,k]] for k in range(3)];L=[np.linalg.norm(q,axis=1)+1e-12 for q in e]
    for k in range(3): c=-(e[k]*e[(k+2)%3]).sum(1)/L[k]/L[(k+2)%3];np.add.at(n,i[t[:,k]],f/(np.linalg.norm(f,axis=1,keepdims=True)+1e-12)*np.arccos(np.clip(c,-1,1))[:,None])
    n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12;return n[i]
def ao(p,n,t,N=48,R=.45,ts=None):
    b=BVHTree.FromPolygons([Vector(q) for q in p.tolist()],(t if ts is None else ts).tolist());k=np.arange(N)+.5;ph=np.arccos(1-2*k/N);th=math.pi*(1+5**.5)*k;D=np.stack([np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)],1);key=np.round(np.column_stack([p*1000,n*20]));_,fi,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);out=np.zeros(len(fi))
    for a,i in enumerate(fi):
        q,m=p[i],n[i];d=D@m;s=0;w=0;o=Vector(q+m*.004)
        for j in np.nonzero(d>.08)[0]:
            h=b.ray_cast(o,Vector(D[j]),R);w+=d[j]
            if h[0] is None: s+=d[j]
            else: s+=d[j]*min(1,h[3]/R)**.8*.75
        out[a]=s/w if w>1e-6 else .8
    return out[inv.ravel()]
def finish(d):
    p,t,m=d['p'],d['t'],d['m'];n=normals(p,t,m);
    if (m==2).any(): # hair: softer normals, rounded off from the middle of the head
        k=m==2;c=d['J'][5]+[0,.09,.02];q=p[k]-c;q/=np.linalg.norm(q,axis=1,keepdims=True)+1e-9;s=np.sign((n[k]*q).sum(1,keepdims=True));s[s==0]=1;x=n[k]*s*.45+q*.55;n[k]=x/np.linalg.norm(x,axis=1,keepdims=True)
    # cloth and hair that the picture leaves out: gone from the mesh, and it throws no shade
    A=d['atlas'][...,3];Hh,Ww=A.shape;B=np.array([[1,0,0],[0,1,0],[0,0,1],[.5,.5,0],[.5,0,.5],[0,.5,.5],[.34,.33,.33],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6]]);q=np.einsum('bk,tkc->tbc',B,d['uv'][t]);al=A[np.clip((q[...,1]*Hh).astype(int),0,Hh-1),np.clip((q[...,0]*Ww).astype(int),0,Ww-1)];keep=(al>.25).any(1);t=t[keep];solid=(al[keep]>.5).mean(1)>.45
    k,inv=np.unique(t,return_inverse=True);t=inv.reshape(-1,3);p,n,m=p[k],n[k],m[k];d['uv'],d['w']=d['uv'][k],d['w'][k];a=ao(p,n,t,ts=t[solid])
    np.savez_compressed(O+d['name']+'.npz',p=p.astype(np.float32),n=n.astype(np.float32),uv=d['uv'].astype(np.float32),w=d['w'].astype(np.float32),m=m,t=t,ao=a.astype(np.float32),J=d['J'],T=d['T'],sex=d['sex'],**({'par':d['par']} if 'par' in d else {}))
    im=Image.fromarray((np.clip(d['atlas'],0,1)*255+.5).astype(np.uint8),'RGBA');im.save(O+d['name']+'.png');print(d['name'],len(p),len(t),'ao',round(float(a.mean()),3),'h',round(float(p[:,1].max()),3),flush=True)
if __name__=='__main__':
    import cast,rbp
    A=dict(cast.C);A.update(rbp.R);n=sys.argv[1].split(',') if len(sys.argv)>1 else list(A)
    H=dict(de_m=1.84,de_f=1.70,gb_m=1.78,gb_f=1.66,in_m=1.76,in_f=1.63,ea_m=1.74,ea_f=1.61,af_m=1.85,af_f=1.72,cy_f=1.68,pa_m=1.77,pa_f=1.66,sw_m=1.78,sw_f=1.65,fa_m=1.82,fa_f=1.69)
    for k in n:
        d=A[k]()
        if k in H: q=H[k]/d['hb'];d['p']*=q;d['J']*=q;d['T']*=q
        finish(d)
