# which faces of the finished villa belong to something that moves: name -> [(object, box in plan units, materials, local frame)]
import math
from mathutils import Matrix,Euler
def _T(x,y,z,rz=0): return Matrix.Translation((x,y,z))@Euler((0,0,math.radians(rz)),'XYZ').to_matrix().to_4x4()
MD=_T(.43,.33,0,-97)@_T(-.43,-.33,0);MT=_T(1.42,4.34,0,-46);SHD=_T(2.05,-.49,0,-66)@_T(-2.10,.44,0)
D=('dark','brass','brassdark');MO=('mosaic','brass','brassdark');FR=('frame','chrome')
PARTS={f'dr{i+1}':[('bed',(-1.1765,-.8385,.928,.957,.079+i*.142,.216+i*.142),D,None)] for i in range(4)}
PARTS.update(fridge=[('bed',(-.8315,-.4585,.928,.964,.078,.647),D,None)],dL=[('bed',(-1.5985,-1.2015,.976,1.023,.018,1.672),MO,None)],d1=[('bed',(.616,.999,.976,1.023,.018,1.682),MO,None)],d2=[('bed',(1.001,1.419,.976,1.023,.018,1.682),MO,None)],d3=[('bed',(1.421,1.824,.976,1.023,.018,1.682),MO,None)],
 deckL=[('bed',(-.952,-.268,5.121,5.169,.010,2.013),FR,None),('G_glass',(-.90,-.32,5.139,5.151,.0,2.1),None,None)],deckR=[('bed',(.558,1.242,5.121,5.169,.010,2.013),FR,None),('G_glass',(.61,1.19,5.139,5.151,.0,2.1),None,None)],
 side=[('bed',(2.091,2.139,3.118,3.872,.010,2.013),FR,None),('G_glass',(2.109,2.121,3.17,3.82,.0,2.1),None,None)],mirr=[('bed',(1.951,1.999,1.718,2.422,.010,1.993),FR,None)],
 bdoor=[('bath',(2.618,3.122,2.346,2.394,.010,1.953),FR,None),('G_glass',(2.67,3.07,2.364,2.376,.0,2.0),None,None)],entry=[('ext',(-.215,.425,.255,.366,.004,1.646),('dark','blackmetal','chrome'),MD)],
 ns1=[('furn',(-.865,-.615,2.6172,2.6268,.2235,.3265),('dark',),None)],ns2=[('furn',(.835,1.085,2.6172,2.6268,.2235,.3265),('dark',),None)],
 tv1=[('furn',(-.3955,-.1195,-.1555,-.1395,.304,.496),('dark',),MT)],tv2=[('furn',(.2595,.3955,-.1555,-.1395,.304,.496),('dark',),MT)],
 shdoor=[('G_glass',(2.09,2.63,-.450,-.432,.01,1.51),None,SHD)])
for i in range(2):
    for j in range(2): PARTS[f'va{i}{j}']=[('bath',(3.204,3.226,-1.2415+j*.785,-.4585+j*.785,.254+i*.133,.381+i*.133),('dark',),None)]
def faces(o,box,mats,fr,S=1.33,eps=.0008):
    """indices of the polygons that lie completely inside the box"""
    import numpy as np
    me=o.data;n=len(me.vertices);co=np.empty(n*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3)/S
    if fr is not None: I=np.array(fr.inverted());co=co@I[:3,:3].T+I[:3,3]
    ok=(co[:,0]>=box[0]-eps)&(co[:,0]<=box[1]+eps)&(co[:,1]>=box[2]-eps)&(co[:,1]<=box[3]+eps)&(co[:,2]>=box[4]-eps)&(co[:,2]<=box[5]+eps);mn=[s.material.name.split('.')[0] for s in o.material_slots]
    return [p.index for p in me.polygons if (mats is None or mn[p.material_index] in mats) and all(ok[v] for v in p.vertices)]
# how each one moves, plan units: ('s',dx,dy) slides; ('h',x,y,degrees) turns about a hinge
MOVE={**{f'dr{i+1}':('s',0,.315) for i in range(4)},'fridge':('h',-.4595,.931,-96),'dL':('h',-1.5985,1.012,93),'d1':('h',.6165,1.012,95),'d2':('h',1.4185,1.012,-95),'d3':('h',1.8240,1.012,-93),'ns1':('s',0,.215),'ns2':('s',0,.215),
 'tv1':('s',-.19*math.sin(math.radians(46)),-.19*math.cos(math.radians(46))),'tv2':('s',-.19*math.sin(math.radians(46)),-.19*math.cos(math.radians(46))),**{f'va{i}{j}':('s',-.275,0) for i in range(2) for j in range(2)}}
def moved(name,t=1.):
    m=MOVE.get(name)
    if not m: return Matrix.Identity(4)
    if m[0]=='s': return Matrix.Translation((m[1]*t*1.33,m[2]*t*1.33,0))
    x,y,a=m[1]*1.33,m[2]*1.33,math.radians(m[3]*t);return Matrix.Translation((x,y,0))@Matrix.Rotation(a,4,'Z')@Matrix.Translation((-x,-y,0))
