import bpy,numpy as np,cv2
bpy.ops.wm.open_mainfile(filepath='/home/claude/build/villa.blend')
SZ=dict(bed=2048,furn=2048,bath=2048,ext=2048,extf=1024,jet=1024)
for n,s in SZ.items():
    me=bpy.data.objects[n].data;L=len(me.loops);uv=np.empty(L*2,np.float32);me.uv_layers['LM'].data.foreach_get('uv',uv);uv=uv.reshape(-1,2)
    vi=np.empty(L,np.int32);me.loops.foreach_get('vertex_index',vi);ls=np.empty(len(me.polygons),np.int32);me.polygons.foreach_get('loop_start',ls);lt=np.empty(len(me.polygons),np.int32);me.polygons.foreach_get('loop_total',lt)
    key=np.stack([vi,np.round(uv[:,0]*s*8).astype(int),np.round(uv[:,1]*s*8).astype(int)],1);_,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel()
    par=np.arange(inv.max()+1)
    def f(a):
        while par[a]!=a: par[a]=par[par[a]];a=par[a]
        return a
    for a,t in zip(ls,lt):
        r=f(inv[a])
        for k in range(a+1,a+t):
            q=f(inv[k])
            if q!=r: par[q]=r
    root=np.array([f(a) for a in inv]);ids,lab=np.unique(root,return_inverse=True);M=np.zeros((s,s),np.int32)
    px=np.stack([uv[:,0]*s-.5,(1-uv[:,1])*s-.5],1)
    for a,t in zip(ls,lt): cv2.fillPoly(M,[np.round(px[a:a+t]*16).astype(np.int32)],int(lab[a])+1,shift=4)
    np.save(f'/home/claude/build/isl_{n}.npy',M);print(n,len(ids),(M>0).mean())
