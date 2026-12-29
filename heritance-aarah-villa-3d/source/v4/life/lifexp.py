import numpy as np,json
B='/home/claude/build/';SP=np.load('/home/claude/life/sp.npy',allow_pickle=True).item();blob=bytearray();out=[]
def put(a): b=a.tobytes();o=len(blob);blob.extend(b);blob.extend(b'\0'*((-len(blob))%4));return [o,len(b)]
def grp(name,p,n,t,uv=None,col=None,**k):
    lo,hi=p.min(0),np.maximum(p.max(0)-p.min(0),1e-6);q=np.zeros((len(p),4),np.uint16);q[:,:3]=np.round((p-lo)/hi*65535);nn=np.zeros((len(p),4),np.int8);nn[:,:3]=np.round(np.clip(n,-1,1)*127);g=dict(n=name,b=0,nv=len(p),ni=t.size,box=[round(float(x),5) for x in (*lo,*hi)],pos=put(q),nrm=put(nn),idx=put(t.reshape(-1).astype(np.uint32)),**k)
    if uv is not None: g['ub']=[0,0,1,1];g['uv']=put(np.round(np.clip(uv,0,1)*65535).astype(np.uint16))
    if col is not None: g['col']=put(np.round(np.clip(col,0,1)*255).astype(np.uint8))
    out.append(g)
for k,s in SP.items(): grp(k,s['p'],s['n'],s['t'],uv=s['uv'],L=round(float(s['L']),4))
r=np.load('/home/claude/life/reef.npz');grp('reef',r['v'],r['n'],r['t'],col=np.c_[np.sqrt(r['c'][:,:3]),r['c'][:,3]])
json.dump(dict(groups=out),open(B+'lifeh_raw.json','w'));open(B+'life.raw','wb').write(blob);print(len(out),'groups',len(blob)/1e6,'MB raw')
