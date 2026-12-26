# cloth simulation -> b2/sim_*.npz  (metres)
import bpy,bmesh,math,random,sys,numpy as np,time
from mathutils import Vector,noise
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mesh(name,V,F):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(v) for v in V],[],F);o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
def cloth(o,q=8,mass=.25,ten=15,bend=.4,shear=5,pressure=0,pin=None,shrink=0,damp=5,selfc=False,air=1,dist=.004):
    m=o.modifiers.new('c','CLOTH');s=m.settings;s.quality=q;s.mass=mass;s.tension_stiffness=s.compression_stiffness=ten;s.shear_stiffness=shear;s.bending_stiffness=bend;s.tension_damping=s.compression_damping=damp;s.air_damping=air
    if pressure: s.use_pressure=True;s.uniform_pressure_force=pressure
    if shrink: s.shrink_min=shrink
    if pin: g=o.vertex_groups.new(name='p');g.add(pin,1,'REPLACE');s.vertex_group_mass='p';s.pin_stiffness=5
    c=m.collision_settings;c.collision_quality=3;c.distance_min=dist;c.use_self_collision=selfc;c.self_distance_min=dist;return m
def run(o,n,g=(0,0,-9.81)):
    sc=bpy.context.scene;sc.gravity=g;sc.frame_end=n;o.modifiers['c'].point_cache.frame_end=n
    for f in range(1,n+1): sc.frame_set(f)
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());a=np.empty(len(e.data.vertices)*3,np.float32);e.data.vertices.foreach_get('co',a);return a.reshape(-1,3)
def pil(name,w,h,p,seed,bend=.5,res=.018,g=0):
    reset();random.seed(seed);nx,ny=round(w/res),round(h/res);V=[];I={};F=[];UV=[]
    for s in(1,-1):
        for j in range(ny+1):
            for i in range(nx+1):
                if s<0 and (i in(0,nx) or j in(0,ny)): I[s,i,j]=I[1,i,j];continue
                I[s,i,j]=len(V);u,v=i/nx-.5,j/ny-.5;a_,b_=abs(2*u),abs(2*v);V.append((u*w*(1-.045*b_**4*a_**2),v*h*(1-.055*a_**4*b_**2),s*.012*(1-a_**4)*(1-b_**4)+random.uniform(-.0008,.0008)));UV.append((u*w,v*h))
        for j in range(ny):
            for i in range(nx): f=(I[s,i,j],I[s,i+1,j],I[s,i+1,j+1],I[s,i,j+1]);F.append(f if s>0 else f[::-1])
    o=mesh('p',V,F);cloth(o,q=7,mass=.3,ten=18,bend=bend,shear=8,pressure=p,damp=12,air=4)
    a=run(o,42,(0,0,-g));np.savez(f'b2/sim_{name}.npz',v=a,f=np.array(F),uv=np.array(UV));e=np.ptp(a,axis=0);print(name,e,flush=True)
t=time.time()
for n,w,h,p in(('bed1',.86,.56,5),('bed2',.82,.52,5.5),('sofa',.60,.46,5),('sq',.47,.40,5),('lumb',.60,.34,5)):
    for s in(1,2): pil(f'{n}_{s}',w,h,p+s*.6,s*7+len(n),bend=.35 if s==1 else .7)
print('pillows',time.time()-t)
# bed runner: cloth strip over the mattress box
reset();L,Wd,H=1.42*1.33,2.75,.36
bm=bmesh.new();bmesh.ops.create_cube(bm,size=1)
for v in bm.verts:v.co=Vector((v.co.x*L,v.co.y*3,v.co.z*H-H/2))
bmesh.ops.bevel(bm,geom=[e for e in bm.edges],offset=.06,segments=4,affect='EDGES',profile=.5);me=bpy.data.meshes.new('b');bm.to_mesh(me);b=bpy.data.objects.new('b',me);bpy.context.scene.collection.objects.link(b);b.modifiers.new('k','COLLISION');b.collision.thickness_outer=.006;b.collision.cloth_friction=25
def strip(name,sy,seed,wr):
    nx,ny=round(Wd/.022),round(sy/.022);V=[];F=[];UV=[]
    for j in range(ny+1):
        for i in range(nx+1):
            x=(i/nx-.5)*Wd;y=(j/ny-.5)*sy;V.append((x*.985,y*(1+.03*noise.noise(Vector((x*2,seed,0)))),.03+wr*(1+noise.noise(Vector((x*5+seed,y*6,0))))));UV.append((x,y))
    for j in range(ny):
        for i in range(nx): a=j*(nx+1)+i;F.append((a,a+1,a+nx+2,a+nx+1))
    o=mesh('r',V,F);cloth(o,q=8,mass=.35,ten=20,bend=.8,shear=8,damp=8,air=2,dist=.006);a=run(o,75);np.savez(f'b2/sim_{name}.npz',v=a,f=np.array(F),uv=np.array(UV));print(name,a.min(0),a.max(0),flush=True);bpy.data.objects.remove(o)
strip('runner',.60,3,.03)
# curtains: gathered at the rail, hanging free
def cur(name,wid,full,folds,seed,h=2.93):
    reset();random.seed(seed);res=.026;nx=round(full/res);nz=round(h/.045);V=[];F=[];UV=[]
    ph=[0]
    for i in range(nx): ph.append(ph[-1]+(1+.55*noise.noise(Vector((i*.05,seed,0)))))
    P=np.array(ph)/ph[-1]
    for j in range(nz+1):
        for i in range(nx+1):
            u=P[i];k=1+.5*noise.noise(Vector((u*folds*.6,seed+5,0)));A=.055*k
            V.append((wid*u+.012*math.sin(u*folds*12.566),A*math.sin(u*folds*6.2832),h*(1-j/nz)));UV.append((i*res,h*(1-j/nz)))
    for j in range(nz):
        for i in range(nx): a=j*(nx+1)+i;F.append((a,a+1,a+nx+2,a+nx+1))
    o=mesh('c',V,F);cloth(o,q=6,mass=.35,ten=14,bend=1.6,shear=6,pin=list(range(nx+1)),damp=9,air=1.5,selfc=False)
    f=bpy.data.objects.new('w',None);bpy.context.scene.collection.objects.link(f)
    with bpy.context.temp_override(): pass
    bpy.ops.object.effector_add(type='TURBULENCE',location=(0,0,1));e=bpy.context.object;e.field.strength=1.6;e.field.size=.8;e.field.seed=seed
    a=run(o,60);np.savez(f'b2/sim_{name}.npz',v=a,f=np.array(F),uv=np.array(UV),wid=wid);print(name,a.min(0),a.max(0),time.time()-t,flush=True)
cur('curA',.64,1.5,5,1);cur('curB',1.49,3.4,12,2);cur('curC',1.54,3.5,12,3);cur('curD',.56,1.5,5,4)
