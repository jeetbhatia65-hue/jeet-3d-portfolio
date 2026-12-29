# Rocketbox people (MIT licence, Microsoft) in the common format, recoloured for a beach resort
import sys;sys.path.insert(0,'/home/claude/ppl')
from mkppl import *
import bpy,glob
RB='/home/claude/repos2/rb/Assets/Avatars/';BN=['Pelvis','Spine','Spine1','Spine2','Neck','Head','L Clavicle','L UpperArm','L Forearm','L Hand','R Clavicle','R UpperArm','R Forearm','R Hand','L Thigh','L Calf','L Foot','L Toe0','R Thigh','R Calf','R Foot','R Toe0']
FR=np.array([[1,0,0],[0,0,1],[0,-1,0]],float)
def load(av):
    bpy.ops.wm.read_factory_settings(use_empty=True);n=av.split('/')[-1];bpy.ops.import_scene.fbx(filepath=f'{RB}{av}/Export/{n}.fbx');a=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];ms=[o for o in bpy.data.objects if o.type=='MESH'];pre=a.data.bones[0].name.split(' ')[0];return a,ms,pre,n
def tga(av,k): g=glob.glob(f'{RB}{av}/Textures/*_{k}.tga');return Image.open(g[0]) if g else None
def fingers(a,pre,V,groups,deg): # close the hands around something, in the rest pose
    Ma=np.array(a.matrix_world);jp=lambda n:FR@(Ma@np.array(a.data.bones[f'{pre} {n}'].matrix_local))[:3,3];T={}
    for S_ in('L','R'):
        ax=jp(S_+' Finger4')-jp(S_+' Finger1');ax/=np.linalg.norm(ax);sg=1 if S_=='L' else -1
        for f in range(5):
            cur=np.eye(4)
            for k,n in enumerate((f'{S_} Finger{f}',f'{S_} Finger{f}1',f'{S_} Finger{f}2')):
                ang=(deg[k] if f else (6,18,24)[k])*math.pi/180*sg;x=ax if f else np.array([0,1.,0]) if False else ax;K=np.array([[0,-x[2],x[1]],[x[2],0,-x[0]],[-x[1],x[0],0]]);R=np.eye(3)+math.sin(ang)*K+(1-math.cos(ang))*K@K;M=np.eye(4);p=jp(n);M[:3,:3]=R;M[:3,3]=p-R@p;cur=cur@M;T[f'{pre} {n}']=cur.copy()
    return T
def rb(name,av,recol=None,h=None,sex='m',fing=None):
    a,ms,pre,n=load(av);Ma=np.array(a.matrix_world);J=np.array([(Ma@np.array(a.data.bones[f'{pre} {b}'].matrix_local))[:3,3] for b in BN])@FR.T;ix={f'{pre} {b}':i for i,b in enumerate(BN)};par={b.name:(b.parent.name if b.parent else None) for b in a.data.bones}
    def slot(g):
        while g is not None and g not in ix: g=par.get(g)
        return ix.get(g,0)
    M=Mesh();o=max(ms,key=lambda o:len(o.data.vertices)) ;me=o.data;me.calc_loop_triangles();Mw=np.array(o.matrix_world);V=np.array([v.co for v in me.vertices]);V=(np.c_[V,np.ones(len(V))]@Mw.T)[:,:3]@FR.T;W=np.zeros((len(V),22));gs=[slot(g.name) for g in o.vertex_groups]
    TF=fingers(a,pre,V,o.vertex_groups,fing) if fing else {};gn=[g.name for g in o.vertex_groups];V0=V.copy()
    for v in me.vertices:
        ac=np.zeros(3);sw=0
        for g in v.groups:
            W[v.index,gs[g.group]]+=g.weight;M_=TF.get(gn[g.group]);sw+=g.weight;ac+=g.weight*((M_@np.r_[V0[v.index],1])[:3] if M_ is not None else V0[v.index])
        if TF and sw>0: V[v.index]=ac/sw
    W/=np.maximum(W.sum(1,keepdims=True),1e-9);uv=np.array([l.uv for l in me.uv_layers[0].data]);uv[:,1]=1-uv[:,1]
    AT_=np.zeros((AH,AW,4),np.float32);AT_[...,3]=1;B=np.asarray(tga(av,'body_color').convert('RGB').resize((1024,1024),Image.LANCZOS)).astype(np.float32)/255;H=np.asarray(tga(av,'head_color').convert('RGB').resize((512,512),Image.LANCZOS)).astype(np.float32)/255;O=tga(av,'opacity_color');O=np.asarray(O.convert('RGBA').resize((512,512),Image.LANCZOS)).astype(np.float32)/255 if O else None
    if recol: B,H,O=recol(B,H,O)
    def bleed(c,m): ix_=ni.distance_transform_edt(~m,return_distances=False,return_indices=True);return c[ix_[0],ix_[1]]
    AT_[:1024,:1024,:3]=bleed(B,B.sum(-1)>.06);AT_[1024:,:512,:3]=bleed(H,H.sum(-1)>.05)
    if O is not None: AT_[1024:,512:,:3]=bleed(O[...,:3],O[...,3]>.25);AT_[1024:,512:,3]=O[...,3]
    for k,m in enumerate(me.materials):
        s=m.name.lower();T=np.array([t.vertices for t in me.loop_triangles if t.material_index==k]);L=np.array([t.loops for t in me.loop_triangles if t.material_index==k])
        if not len(T): continue
        kind='head' if 'head' in s else 'opac' if 'opac' in s else 'body';box=dict(body=SKINBOX,head=(0,1024,512,512),opac=(512,1024,512,512))[kind];u=uv[L].reshape(-1,2);P=V[T].reshape(-1,3);w=W[T].reshape(-1,22);key=np.round(np.column_stack([P,u]),5);_,fi,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);u=u[fi]%1.0 if (u.min()<-.01 or u.max()>1.01) else u[fi];M.add(P[fi],atlas(np.clip(u[:,0],.001,.999),np.clip(u[:,1],.001,.999),box),w[fi],{'body':5,'head':5,'opac':2}[kind],inv.reshape(-1,3))
    p,uv_,w,m_,t=M.done();gy=p[:,1].min();c0=np.array([J[0,0],gy,J[0,2]]);p=p-c0;J=J-c0;Tl=J.copy();ht=p[:,1].max()
    if h: k=h/ht;p*=k;J*=k;Tl*=k
    print(name,'height',round(p[:,1].max(),3),'tris',len(t),'mats',[m.name for m in me.materials],flush=True);return dict(name=name,p=p,uv=uv_,w=w,m=m_,t=t,J=J,T=Tl,atlas=AT_,sex=sex)
lum=lambda c:(c@np.array([.3,.59,.11]))[...,None]
def hsv_mask(c,lo,hi,smin=.12,vmin=.05): # hue window in degrees
    mx,mn=c.max(-1),c.min(-1);d=mx-mn+1e-6;r,g,b=np.moveaxis(c,-1,0);h=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))*60;s=d/(mx+1e-6);k=((h>lo)&(h<hi)) if lo<hi else ((h>lo)|(h<hi));return ni.gaussian_filter((k&(s>smin)&(mx>vmin)).astype(np.float32),1.2)[...,None]
def butler(B,H,O): # white shirt, sand-coloured trousers with the folds of the photo, warm brown skin
    k=hsv_mask(B,180,260,.10,.28);l=lum(B);sh=np.clip(l/ .70,0,1.12);B1=np.clip(V3(238,236,230)*(.42+.60*sh),0,1);y=np.linspace(0,1,1024)[:,None,None];x=np.linspace(0,1,1024)[None,:,None];dk=((l<.26)&(y<.46)&((x<.31)|(x>.69))).astype(np.float32);dk=ni.gaussian_filter(dk,(1.5,1.5,0));B2=V3(58,64,78)*(.75+1.6*l);C=mix(B,B1,np.clip(k*1.15,0,1));C=mix(C,B2,dk);sk=hsv_mask(B,2,48,.18,.30)*(1-dk);C=mix(C,B*np.array([.86,.70,.58],np.float32),np.clip(sk*1.2,0,1));fy=ss(.30,.36,lum(H));Hs=H*np.array([.88,.72,.60],np.float32);return C,mix(H*np.array([.62,.60,.62],np.float32),Hs,fy),(O*np.array([.6,.58,.6,1],np.float32) if O is not None else None)
def rider(B,H,O): # Male_Adult_01 : striped shirt and khaki shorts, only a little sun tan
    sk=hsv_mask(B,340,30,.18,.35);return mix(B,B*np.array([.98,.90,.84],np.float32),sk),H*np.array([1.,.94,.90],np.float32),O
def boy(B,H,O): # jeans become a navy swim suit, shoes too : UV suit for the sea
    y=np.linspace(0,1,1024)[:,None,None];x=np.linspace(0,1,1024)[None,:,None];side=(x<.32)|(x>.68);side=(x<.325)|(x>.675);k=((y<.445)&side).astype(np.float32);mx=B.max(-1,keepdims=True);sat=(mx-B.min(-1,keepdims=True))/(mx+1e-6);shoe=((y>.69)&(((x>.21)&(x<.34))|((x>.66)&(x<.80)))|(y>.86)&(((x>.21)&(x<.45))|((x>.56)&(x<.80))));k=np.maximum(k,(shoe&(hsv_mask(B,2,45,.2,.4)<.3)&(hsv_mask(B,190,250,.45,.15)<.3)).astype(np.float32));k=ni.gaussian_filter(k,(1.2,1.2,0));l=ni.gaussian_filter(lum(B),(5,5,0));C=mix(B,V3(22,44,92)*(.7+.7*l),k);return C,H*np.array([1.,.95,.92],np.float32),O
def girl(B,H,O):
    y=np.linspace(0,1,1024)[:,None,None];x=np.linspace(0,1,1024)[None,:,None];side=(x<.33)|(x>.67);k=((y>.545)&side).astype(np.float32);k=np.maximum(k,((y<.30)&(((x>.12)&(x<.33))|((x>.67)&(x<.88)))&(hsv_mask(B,2,45,.2,.4)<.3)).astype(np.float32));k=ni.gaussian_filter(k,(1.2,1.2,0));l=ni.gaussian_filter(lum(B),(5,5,0));C=mix(B,V3(70,26,110)*(.7+.8*l),k);return C,H*np.array([1.,.96,.93],np.float32),O
R=dict(butler=lambda:rb('butler','Adults/Male_Adult_08',butler,h=1.79,fing=(50,68,45)),cy_m=lambda:rb('cy_m','Adults/Male_Adult_01',rider,h=1.80,fing=(50,68,45)),boy=lambda:rb('boy','Children/Male_Child_01',boy,h=1.36),girl=lambda:rb('girl','Children/Female_Child_01',girl,h=1.24,sex='f'))
if __name__=='__main__':
    from prevp import show
    n=sys.argv[2].split(',') if len(sys.argv)>2 else list(R);L=[R[k]() for k in n];show(L,sys.argv[1],views=((.35,.08,1),(-.5,.05,-1)),W=300,H=600)
