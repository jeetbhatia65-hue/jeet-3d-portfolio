# version 4 parts -> compact groups (part x material) with day / sunset light per point. Two files: what always shows, and what is inside cupboards
import bpy,json,sys,os
import numpy as np
S=1.33;B='/home/claude/build/';sys.path.insert(0,'/home/claude')
exec(open('/home/claude/lmcol.py').read());exec(open('/home/claude/matdef.py').read())
import parts4
J=json.load(open(B+'v6.json'));bpy.ops.wm.open_mainfile(filepath=B+'v6.blend')
GAIN=dict(wc6=(2.05,1.9),stereo=(2.3,1.5))      # the old light maps are brighter in the toilet than this calculation; the speaker stands in a dark niche
BASE=('taps','tapA','tapB','tapT','shower','shk','shdoor','sea','sign','cabfr','bar5','entry','snork','wcdoor');REF=dict(bed='furn',bath='bath',out='extf')
D=np.load(B+'v6v_day.npz') if os.path.exists(B+'v6v_day.npz') else None;Q=np.load(B+'v6v_dusk.npz') if os.path.exists(B+'v6v_dusk.npz') else None
# the downlight above the toilet (wclamp.py): strength and colour by day and at sunset, the same in lampmerge.py
LAMP=json.load(open(B+'wclamp.json')) if os.path.exists(B+'wclamp.json') else None;LV=np.load(B+'wclamp_v.npz') if os.path.exists(B+'wclamp_v.npz') else None
def even(a,co,no,tri,sg=.020):
    """large smooth faces: every point takes the mean of the surface around it, so no point stands out"""
    from scipy.spatial import cKDTree
    ar=np.zeros(len(co));q=np.linalg.norm(np.cross(co[tri[:,1]]-co[tri[:,0]],co[tri[:,2]]-co[tri[:,0]]),axis=1)/6
    for i in range(3): np.add.at(ar,tri[:,i],q)
    ar=np.maximum(ar,1e-9);T=cKDTree(co);o=np.empty_like(a)
    for s_ in range(0,len(co),2000):
        L=T.query_ball_point(co[s_:s_+2000],sg*2.4)
        for i,l in enumerate(L,s_):
            l=np.array(l);d=((co[l]-co[i])**2).sum(1);k=np.clip((no[l]*no[i]).sum(1),0,1)**10;w=ar[l]*np.exp(-d/(2*sg*sg))*k+1e-12;o[i]=(a[l]*w[:,None]).sum(0)/w.sum()
    return o
blob={0:bytearray(),1:bytearray()};out=[]
def put(k,a): b=a.tobytes();o=len(blob[k]);blob[k]+=b;blob[k]+=b'\0'*((-len(blob[k]))%4);return [o,len(b)]
w3=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1)
def smooth(a,E,n,it=2,k=.5):
    a=a.reshape(n,-1).astype(np.float64)
    for _ in range(it):
        s=np.zeros_like(a);c=np.zeros(n);np.add.at(s,E[:,0],a[E[:,1]]);np.add.at(s,E[:,1],a[E[:,0]]);np.add.at(c,E[:,0],1);np.add.at(c,E[:,1],1);a=np.where(c[:,None]>0,a*(1-k)+k*s/np.maximum(c,1)[:,None],a)
    return a.astype(np.float32)
for name,meta in J.items():
    if name=='entryS': continue
    o=bpy.data.objects['n_'+name];me=o.data;n=len(me.vertices);co=np.empty(n*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);me.calc_loop_triangles();m=len(me.loop_triangles);tri=np.empty(m*3,np.int32);me.loop_triangles.foreach_get('vertices',tri);tl=np.empty(m*3,np.int32);me.loop_triangles.foreach_get('loops',tl);pi=np.empty(m,np.int32);me.loop_triangles.foreach_get('polygon_index',pi);tri,tl=tri.reshape(-1,3),tl.reshape(-1,3)
    mi=np.empty(len(me.polygons),np.int32);me.polygons.foreach_get('material_index',mi);mt=mi[pi];lv=np.empty(len(me.loops),np.int32);me.loops.foreach_get('vertex_index',lv);cn=np.empty(len(me.loops)*3,np.float32);me.corner_normals.foreach_get('vector',cn);cn=cn.reshape(-1,3);no=np.zeros((n,3));np.add.at(no,lv,cn);no/=np.maximum(np.linalg.norm(no,axis=1,keepdims=True),1e-6)
    uv=np.empty(len(me.loops)*2,np.float32);me.uv_layers['UVMap'].data.foreach_get('uv',uv);uv=uv.reshape(-1,2);uv[:,1]=1-uv[:,1];mn=[s.material.name.split('.')[0] for s in o.material_slots]
    E=np.unique(np.sort(np.vstack([tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]]),1),axis=0);L=[];LX=[];L2=[]
    for k,z in enumerate((D,Q)):
        if z is None or name+':sky' not in z: a=np.full((n,3),(.32,.12)[k] if meta['z']!='out' else (.7,.16)[k],np.float32);s=np.zeros(n)
        else: a=np.minimum(z[name+':sky'].astype(np.float32)+z[name+':sun'].astype(np.float32),6);s=np.clip(z[name+':dir'][:,0].astype(np.float32)/1.75,0,1);a=smooth(tint(a,REF[meta['z']],k),E,n,7 if name=='wc6' else 3)*GAIN.get(name,(1,1))[k]
        if name=='wc6': a=even(a,co,no,tri)
        if LAMP and LV is not None and name in LV: a=a+even(smooth(LV[name].astype(np.float32)@np.array([[.3],[.55],[.15]],np.float32)*np.array(LAMP['col'][k],np.float32)*LAMP['k'][k],E,n,2),co,no,tri,.011)
        if name=='wclamp': a=np.maximum(a,(.030,.022)[k])
        two=name=='entry' and z is not None and 'entryS:sky' in z
        if two: a2=np.minimum(z['entryS:sky'].astype(np.float32)+z['entryS:sun'].astype(np.float32),6);s2=np.clip(z['entryS:dir'][:,0].astype(np.float32)/1.75,0,1);a2=smooth(tint(a2,REF[meta['z']],k),E,n)
        mx=float(np.percentile(np.vstack([a,a2]) if two else a,99.6)*1.08);LX.append(round(mx,5))
        if two: L2.append((np.dstack([np.sqrt(np.clip(a2/mx,0,1))[None],np.clip(s2,0,1)[None,:,None]])[0]*255+.5).astype(np.uint8))
        L.append((np.dstack([np.sqrt(np.clip(a/mx,0,1))[None],np.clip(s,0,1)[None,:,None]])[0]*255+.5).astype(np.uint8))
    bk=0
    for i,mname in enumerate(mn):
        t=mt==i
        if not t.any(): continue
        a,b=tri[t].reshape(-1),tl[t].reshape(-1);tx=bool(MD_[mname].get('tex') or MD_[mname].get('n'));U_=uv[b] if tx else np.zeros((len(b),2),np.float32)
        key=np.concatenate([a[:,None].astype(np.int64),np.round(U_*4096).astype(np.int64)],1);u,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);v=u[:,0].astype(int);U=U_[ix];idx=inv.reshape(-1).astype(np.uint32);p=w3(co[v]);lo,hi=p.min(0),np.maximum(p.max(0)-p.min(0),1e-5);q=np.zeros((len(v),4),np.uint16);q[:,:3]=np.round((p-lo)/hi*65535);nn=np.zeros((len(v),4),np.int8);nn[:,:3]=np.round(np.clip(w3(no[v]),-1,1)*127)
        g=dict(n=name,m=mname,z='v'+meta['z'],b=2,nv=len(v),ni=len(idx),box=[round(float(x),5) for x in (*lo,*hi)],pos=put(bk,q),nrm=put(bk,nn),idx=put(bk,idx),lx=LX,ld=put(bk,L[0][v]),ls=put(bk,L[1][v]))
        if len(L2)==2: g['ld2']=put(bk,L2[0][v]);g['ls2']=put(bk,L2[1][v])
        if tx: ul,uh=U.min(0),np.maximum(U.max(0)-U.min(0),1e-5);g['ub']=[round(float(x),5) for x in (*ul,*uh)];g['uv']=put(bk,np.round((U-ul)/uh*65535).astype(np.uint16))
        out.append(g)
json.dump(dict(groups=out),open(B+'v6h_raw.json','w'));open(B+'v6a.raw','wb').write(blob[0]);print('groups',len(out),'raw MB',len(blob[0])/1e6,len(blob[1])/1e6)
