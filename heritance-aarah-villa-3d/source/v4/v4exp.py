# version 4 parts -> compact groups (part x material) with day / sunset light per point. Two files: what always shows, and what is inside cupboards
import bpy,json,sys,os
import numpy as np
S=1.33;B='/home/claude/build/';sys.path.insert(0,'/home/claude')
exec(open('/home/claude/lmcol.py').read());exec(open('/home/claude/matdef.py').read())
import parts4
J=json.load(open(B+'v4.json'));bpy.ops.wm.open_mainfile(filepath=B+'v4.blend')
BASE=('taps','tapA','tapB','tapT','shower','shk','shdoor','sea','sign','cabfr','bar5','entry','snork','wcdoor');REF=dict(bed='furn',bath='bath',out='extf')
D=np.load(B+'v4v_day.npz') if os.path.exists(B+'v4v_day.npz') else None;Q=np.load(B+'v4v_dusk.npz') if os.path.exists(B+'v4v_dusk.npz') else None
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
        else: a=np.minimum(z[name+':sky'].astype(np.float32)+z[name+':sun'].astype(np.float32),6);s=np.clip(z[name+':dir'][:,0].astype(np.float32)/1.75,0,1);a=smooth(tint(a,REF[meta['z']],k),E,n)
        two=name=='entry' and z is not None and 'entryS:sky' in z
        if two: a2=np.minimum(z['entryS:sky'].astype(np.float32)+z['entryS:sun'].astype(np.float32),6);s2=np.clip(z['entryS:dir'][:,0].astype(np.float32)/1.75,0,1);a2=smooth(tint(a2,REF[meta['z']],k),E,n)
        mx=float(np.percentile(np.vstack([a,a2]) if two else a,99.6)*1.08);LX.append(round(mx,5))
        if two: L2.append((np.dstack([np.sqrt(np.clip(a2/mx,0,1))[None],np.clip(s2,0,1)[None,:,None]])[0]*255+.5).astype(np.uint8))
        L.append((np.dstack([np.sqrt(np.clip(a/mx,0,1))[None],np.clip(s,0,1)[None,:,None]])[0]*255+.5).astype(np.uint8))
    bk=0 if name in BASE else 1
    for i,mname in enumerate(mn):
        t=mt==i
        if not t.any(): continue
        a,b=tri[t].reshape(-1),tl[t].reshape(-1);tx=bool(MD_[mname].get('tex') or MD_[mname].get('n'));U_=uv[b] if tx else np.zeros((len(b),2),np.float32)
        key=np.concatenate([a[:,None].astype(np.int64),np.round(U_*4096).astype(np.int64)],1);u,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);v=u[:,0].astype(int);U=U_[ix];idx=inv.reshape(-1).astype(np.uint32);p=w3(co[v]);lo,hi=p.min(0),np.maximum(p.max(0)-p.min(0),1e-5);q=np.zeros((len(v),4),np.uint16);q[:,:3]=np.round((p-lo)/hi*65535);nn=np.zeros((len(v),4),np.int8);nn[:,:3]=np.round(np.clip(w3(no[v]),-1,1)*127)
        g=dict(n=name,m=mname,z='v'+meta['z'],b=bk,nv=len(v),ni=len(idx),box=[round(float(x),5) for x in (*lo,*hi)],pos=put(bk,q),nrm=put(bk,nn),idx=put(bk,idx),lx=LX,ld=put(bk,L[0][v]),ls=put(bk,L[1][v]))
        if len(L2)==2: g['ld2']=put(bk,L2[0][v]);g['ls2']=put(bk,L2[1][v])
        if tx: ul,uh=U.min(0),np.maximum(U.max(0)-U.min(0),1e-5);g['ub']=[round(float(x),5) for x in (*ul,*uh)];g['uv']=put(bk,np.round((U-ul)/uh*65535).astype(np.uint16))
        out.append(g)
json.dump(dict(groups=out,move=parts4.MOVE),open(B+'v4h_raw.json','w'));open(B+'v4a.raw','wb').write(blob[0]);open(B+'v4b.raw','wb').write(blob[1]);print('groups',len(out),'raw MB',len(blob[0])/1e6,len(blob[1])/1e6)
