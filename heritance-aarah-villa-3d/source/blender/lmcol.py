# one colour treatment for all baked light: photographs are white balanced, so most of the room's cast is taken out by day and about half of it at sunset
import numpy as np,json,os
_W=np.array([.3,.55,.15],np.float32);_CF='/home/claude/build/cast.json'
def castof(a,at,dusk):
    c=json.load(open(_CF)) if os.path.exists(_CF) else {};k=at+('_dusk' if dusk else '')
    if k not in c:
        L=a@_W;v=a[L>1e-5];c[k]=[float(x) for x in np.median(v/np.maximum(v@_W,1e-6)[:,None],0)];json.dump(c,open(_CF,'w'))
    return np.array(c[k],np.float32)
def tint(a,at,dusk):
    med=castof(a,at,dusk)
    if dusk: keep={'bed':.80,'furn':.80,'bath':.75}.get(at,.90);e={'bed':.30,'furn':.30,'bath':.34}.get(at,.20);tg=np.ones(3,np.float32)
    else: keep=dict(bed=.22,furn=.30,bath=.22).get(at,.42);e={'ext':.62,'extf':.62,'jet':.8}.get(at,1.);tg=np.array(dict(bed=(1.0,1,1.0),furn=(1.0,1,1.0),bath=(1.02,1,.98)).get(at,(.965,1.0,1.06)),np.float32)
    a=a/med**e;L=a@_W;return ((L[...,None]*(1-keep)+a*keep)*tg).astype(np.float32)
