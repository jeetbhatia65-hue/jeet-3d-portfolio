# honeymoon props -> compact groups (material x room) with day / sunset light per vertex, plus the hx_* maps
import bpy,json,sys,os,cv2,oidn
import numpy as np
from scipy import ndimage as ni
S=1.33;B='/home/claude/build/';sys.path.insert(0,'/home/claude')
exec(open('/home/claude/lmcol.py').read())      # tint(a,atlas,dusk)
exec(open('/home/claude/matdef.py').read())
HJ=json.load(open(B+'hm.json'));bpy.ops.wm.open_mainfile(filepath=B+'hm.blend')
out=[];blob=bytearray()
def zone(c): return np.where((c[:,1]>5.12*S)|((c[:,0]>2.14*S)&(c[:,1]>2.44*S)),2,np.where((c[:,0]>2.02*S)&(c[:,1]<2.4*S),1,0))
ZN=['hbed','hbath','hout'];REF=['furn','bath','extf']
def geo(o):
    me=o.data;n=len(me.vertices);co=np.empty(n*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);me.calc_loop_triangles();t=np.empty(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get('vertices',t);tl=np.empty(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get('loops',tl);pi=np.empty(len(me.loop_triangles),np.int32);me.loop_triangles.foreach_get('polygon_index',pi)
    mi=np.empty(len(me.polygons),np.int32);me.polygons.foreach_get('material_index',mi);lv=np.empty(len(me.loops),np.int32);me.loops.foreach_get('vertex_index',lv);cn=np.empty(len(me.loops)*3,np.float32);me.corner_normals.foreach_get('vector',cn);cn=cn.reshape(-1,3);no=np.zeros((n,3));np.add.at(no,lv,cn);no/=np.maximum(np.linalg.norm(no,axis=1,keepdims=True),1e-6)
    uv=np.empty(len(me.loops)*2,np.float32);me.uv_layers['UVMap'].data.foreach_get('uv',uv);uv=uv.reshape(-1,2);uv[:,1]=1-uv[:,1];return co,no,uv,t.reshape(-1,3),tl.reshape(-1,3),mi[pi]
h=bpy.data.objects['hm'];co,no,uv,tri,tl,mt=geo(h);names=[s.material.name.split('.')[0] for s in h.material_slots]
Zv=zone(co);L=[]
D=np.load(B+'hmv_day.npz');Q=np.load(B+'hmv_dusk.npz');f=lambda z,k:z[k].astype(np.float32)
day=np.minimum(f(D,'sky')+f(D,'sun'),6);dsk=np.minimum(f(Q,'sky')+f(Q,'sun'),6);cand=f(Q,'candle');bulb=f(Q,'bulb')
for k,a in enumerate(REF):
    m=Zv==k;day[m]=tint(day[m],a,0);dsk[m]=tint(dsk[m],a,1)
G=np.array([1.,.62,.34],np.float32)        # candle light as the eye sees it, less orange than its true colour
warm=lambda c:(c@np.array([.3,.55,.15],np.float32))[:,None]*G/(G@np.array([.3,.55,.15],np.float32))
cw=warm(cand);bw=warm(bulb)
wx=np.zeros(len(co),bool);wx[np.unique(tri[mt==names.index('wax')])]=True;cw[wx]=np.minimum(cw[wx],np.array([.10,.066,.034])*np.where(Zv[wx]==1,.42,1)[:,None]);cw=np.minimum(cw,.45)      # a candle must not blow itself out
day+=cw*np.where(Zv==2,.12,.40)[:,None];dsk+=cw+bw
# wax lets some of its flame's light through
wax=np.zeros(len(co),bool);wax[np.unique(tri[mt==names.index('wax')])]=True;fl=np.array([[x,y,z] for x,y,z,s in HJ['flames']])
for x,y,z in fl:
    m=wax&(np.hypot(co[:,0]-x,co[:,1]-y)<.05)&(co[:,2]<z+.01);g=np.exp(-(z-co[m,2])/.020)[:,None]*np.array([1,.56,.26])*.15*(.50 if y<5*S else 1);dsk[m]+=g;day[m]+=g*.45
pane=np.zeros(len(co),bool);pane[np.unique(tri[mt==names.index('lpane')])]=True      # frosted lantern glass: bright near the flame, dim at the frame
d_=np.min(np.linalg.norm(co[pane][:,None]-(fl+[0,0,.012])[None],axis=2),1);g=(np.exp(-(d_/.105)**2)[:,None]*np.array([.62,.355,.155])+np.array([.035,.019,.008]));dsk[pane]=g;day[pane]+=g*.16
sd,sq=np.clip(f(D,'dir')[:,0]/1.75,0,1),np.clip(f(Q,'dir')[:,0]/1.75,0,1)
# calm the last grain: average with the neighbours along the surface
E=np.unique(np.sort(np.vstack([tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]]),1),axis=0)
def smooth(a,it=2,k=.5):
    a=a.reshape(len(co),-1).astype(np.float64)
    for _ in range(it):
        s=np.zeros_like(a);c=np.zeros(len(co));np.add.at(s,E[:,0],a[E[:,1]]);np.add.at(s,E[:,1],a[E[:,0]]);np.add.at(c,E[:,0],1);np.add.at(c,E[:,1],1);a=np.where(c[:,None]>0,a*(1-k)+k*s/np.maximum(c,1)[:,None],a)
    return a.astype(np.float32)
day,dsk=smooth(day),smooth(dsk);MX=[float(np.percentile(day,99.5)*1.05),float(np.percentile(dsk,97.5)*1.05)];print('max',MX,'mean',day.mean(0),dsk.mean(0))
enc=lambda a,m,s:np.dstack([np.sqrt(np.clip(a/m,0,1))[None],np.clip(s,0,1)[None,:,None]])[0]
LD,LQ=(enc(day,MX[0],sd)*255+.5).astype(np.uint8),(enc(dsk,MX[1],sq)*255+.5).astype(np.uint8)
def put(a): global blob;b=a.tobytes();o=len(blob);blob+=b;blob+=b'\0'*((-len(blob))%4);return [o,len(b)]
w3=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1)
def group(co,no,uv,tri,tl,name,zn,light=None):
    key=np.concatenate([tri.reshape(-1,1).astype(np.int64),np.round(uv[tl.reshape(-1)]*4096).astype(np.int64)],1);u,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);v=u[:,0].astype(int);U=uv[tl.reshape(-1)][ix];idx=inv.reshape(-1).astype(np.uint32);p=w3(co[v]);lo,hi=p.min(0),np.maximum(p.max(0)-p.min(0),1e-5);q=np.zeros((len(v),4),np.uint16);q[:,:3]=np.round((p-lo)/hi*65535)
    n=np.zeros((len(v),4),np.int8);n[:,:3]=np.round(np.clip(w3(no[v]),-1,1)*127);ul,uh=U.min(0),np.maximum(U.max(0)-U.min(0),1e-5);uq=np.round((U-ul)/uh*65535).astype(np.uint16)
    g=dict(m=name,z=zn,nv=len(v),ni=len(idx),box=[round(float(x),5) for x in (*lo,*hi)],ub=[round(float(x),5) for x in (*ul,*uh)],pos=put(q),nrm=put(n),uv=put(uq),idx=put(idx))
    if light: g['ld'],g['ls']=put(light[0][v]),put(light[1][v])
    out.append(g)
tz=zone(co[tri].mean(1))
for i,n in enumerate(names):
    for z in range(3):
        m=(mt==i)&(tz==z)
        if m.any(): group(co,no,uv,tri[m],tl[m],n,ZN[z],(LD,LQ))
for o in bpy.data.objects:
    if o.name.startswith('H_'): c,n,u,t,l,_=geo(o);group(c,n,u,t,l,o.name[2:],ZN[int(zone(c.mean(0)[None])[0])])
# contact shade + glow maps
dv=oidn.NewDevice();oidn.CommitDevice(dv)
def den(a):
    a=np.ascontiguousarray(a.astype(np.float32));r=np.zeros_like(a);t=oidn.NewFilter(dv,'RTLightmap');oidn.SetSharedFilterImage(t,'color',a,oidn.FORMAT_FLOAT3,a.shape[1],a.shape[0]);oidn.SetSharedFilterImage(t,'output',r,oidn.FORMAT_FLOAT3,a.shape[1],a.shape[0]);oidn.CommitFilter(t);oidn.ExecuteFilter(t);oidn.ReleaseFilter(t);return r
glow={}
from PIL import Image
for at in('furn','bed','bath','extf','ext'):
    if not os.path.exists(B+f'hx_{at}.npz'): continue
    z=np.load(B+f'hx_{at}.npz');a1,a0=z['ao1'].astype(np.float32),z['ao0'].astype(np.float32);sz=a1.shape[0];I=np.load(B+f'isl_{at}.npy')
    if I.shape[0]!=sz: I=cv2.resize(I,(sz,sz),interpolation=cv2.INTER_NEAREST)
    ok=a0>.02;r=np.where(ok,np.clip((a1+.02)/(a0+.02),0,1),1);r=np.where(ok,den(np.repeat(r[...,None],3,2))[...,0],1);r=np.clip((r-.03)/.94,0,1)
    if 'glow' in z:
        g=z['glow'].astype(np.float32);gg=g@np.array([.3,.55,.15],np.float32);have=gg>1e-6;idx=ni.distance_transform_edt(~have,return_distances=False,return_indices=True);gg=np.where(have,gg,0);d=den(np.repeat(gg[...,None],3,2))[...,0];d=np.where(have,np.maximum(d,0),0);dd=d[idx[0],idx[1]];near=ni.distance_transform_edt(~have)<5;d=np.where(near,dd,0);mx=float(np.percentile(d[have],99.7)*1.1);rgb=np.sqrt(np.clip(d[...,None]*G/(G@np.array([.3,.55,.15],np.float32))/mx/1.7,0,1));glow[at]=round(mx*1.7,5)
    else: rgb=np.zeros((sz,sz,3),np.float32);glow[at]=0
    Image.fromarray((np.dstack([rgb,r])*255+.5).astype(np.uint8),'RGBA').save(f'/home/claude/b2/tex/hx_{at}.webp',quality=88,exact=True,alpha_quality=90,method=4);print(at,glow[at],'shade min',round(float(r.min()),2),os.path.getsize(f'/home/claude/b2/tex/hx_{at}.webp'))
fr=[[round(v,4) for v in f] for f in HJ['flames']]
tw=[[.05,.05,.05],[.03,.024,.02]];mb=Zv==1
for k,a in((0,day),(1,dsk)):
    m=(np.hypot(co[:,0]-3.06*S,co[:,1]-1.35*S)<.5)&(abs(co[:,2]-.33*S)<.03);tw[k]=[round(float(x),4) for x in a[m].mean(0)]
json.dump(dict(groups=out,flames=fr,bulbs=HJ['bulbs'],col=HJ['col'],glow=glow,lmax=[round(v,5) for v in MX],tub=tw),open(B+'hmh_raw.json','w'));open(B+'hm.raw','wb').write(blob);print('groups',len(out),'raw MB',len(blob)/1e6,'tub',tw)
