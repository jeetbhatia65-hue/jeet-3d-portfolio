# ------------------------------------------------------------- blacktip reef shark pup (library shark reshaped: slim body, short round snout, long upper tail lobe, soft dark eyes)
reset();bpy.ops.import_scene.gltf(filepath=B+'shark.glb')
for a in bpy.data.objects:
    if a.type=='ARMATURE': a.data.pose_position='REST'
bpy.context.view_layer.update();o=max([o for o in bpy.data.objects if o.type=='MESH'],key=lambda o:len(o.data.vertices));v,t,uv=grab(o);v,t=weld(v,t,2e-5);n=len(v)
c=connected_components(coo_matrix((np.ones(len(t)*3),(t.ravel(),np.roll(t,1,1).ravel())),shape=(n,n)),directed=False)[1];sz=np.bincount(c);k=sz.argmax();print('shark parts',sorted(sz)[::-1][:8]);m=c[t[:,0]]==k;ids=np.unique(t[m]);mp=np.full(n,-1);mp[ids]=np.arange(len(ids));v,t=v[ids],mp[t[m]]
me=bpy.data.meshes.new('s');me.from_pydata(v.tolist(),[],t.tolist());q=bpy.data.objects.new('s',me);bpy.context.scene.collection.objects.link(q);md=q.modifiers.new('d','DECIMATE');md.ratio=2400/len(t);bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();e=q.evaluated_get(dg).to_mesh();e.calc_loop_triangles();v=np.array([a.co[:] for a in e.vertices]);t=np.array([a.vertices[:] for a in e.loop_triangles])
p=canon(v,1.0);x,y,z=p.T.copy();body=np.abs(z)<.12
f=ss(.24,.50,x);y=y*(1-.10*f);z=z*(1+.16*f*(1-.5*ss(.42,.5,x)));x=np.where(x>.30,.30+(x-.30)*.80,x)             # shorter, rounder head
tail=ss(-.36,-.46,x);yc_=np.median(y[(x<-.30)&(x>-.36)]);up=(y>yc_);y=np.where(up,yc_+(y-yc_)*(1+.12*tail),yc_+(y-yc_)*(1-.40*tail));x=np.where(up,x-.05*tail*np.clip((y-yc_)/.15,0,1),x+.02*tail*np.clip((yc_-y)/.10,0,1))
y=yc_+(y-yc_)*.86;z=z*.82;p=np.stack([x,y,z],1);p-=(p.max(0)+p.min(0))/2;p=p*(.78/np.ptp(p[:,0]));L=.78;lo,hi=p.min(0),p.max(0)
P,M=raster(side(p,t,512,256),np.concatenate([p[t],normals(p,t)[t]],2),t,256,512);px,py,pz=P[...,0],P[...,1],np.abs(P[...,2]);print('shark box',lo.round(3),hi.round(3))
X1=((hi[0]-px)/(hi[0]-lo[0]))[...,None];Y1=((py-lo[1])/(hi[1]-lo[1]))[...,None];nz_=lambda s,k:(ni.gaussian_filter(np.random.default_rng(k).normal(0,1,(256,512)),s)*s*2.2)[...,None]
np.save('/tmp/shark.npy',np.dstack([px,py,pz]))
mid=np.interp(X1[...,0],[0,.10,.3,.5,.7,1],[.40,.385,.37,.385,.41,.43])[...,None]
r=mix(V3(236,234,226),V3(150,134,108),ss(-.035,.035,Y1-mid+.012*nz_(5,3)));r=r*(1+.05*nz_(2,4)+.05*nz_(9,5))
r=mix(r,V3(122,106,84),ss(.10,.26,Y1-mid)*.7)
SHK=(p,t,L,r,X1,Y1,mid)
exec(open('/home/claude/life/fishmake3.py').read())
