# take away what blocked the way (towel ladder, foot bowl) and the old taps and shower; light-map layout stays the same
import bpy,bmesh,json
S=1.33;bpy.ops.wm.open_mainfile(filepath='/home/claude/build/v3/villa.blend')
CUT=dict(bath=[(('beam',),(2.0,2.47,.52,.98,-.01,1.70)),(('terry',),(2.0,2.47,.52,.98,.3,1.3)),
  (('chrome','mirrorchrome','silver','navybottle','cream'),(.99,1.55,-1.10,-.50,.0,1.80)),
  (('chrome',),(3.480,3.70,-.14,-.06,.555,.76)),(('chrome',),(3.480,3.70,-.84,-.76,.555,.76)),(('chrome',),(3.25,3.50,1.20,1.42,-.01,.70))],
 extf=[(('conc',),(.2,.65,-5.1,-4.6,-.05,.25))])
for n,L in CUT.items():
    o=bpy.data.objects[n];mn=[s.material.name for s in o.material_slots];bm=bmesh.new();bm.from_mesh(o.data);bm.faces.ensure_lookup_table();kill=set()
    for ms,b in L:
        k=0
        for f in bm.faces:
            if mn[f.material_index] in ms and all(b[0]*S-1e-4<=v.co.x<=b[1]*S+1e-4 and b[2]*S-1e-4<=v.co.y<=b[3]*S+1e-4 and b[4]*S-1e-4<=v.co.z<=b[5]*S+1e-4 for v in f.verts): kill.add(f);k+=1
        print(n,ms,b,'faces',k)
    bmesh.ops.delete(bm,geom=list(kill),context='FACES');bm.to_mesh(o.data);bm.free()
g=bpy.data.objects.get('G_bowlwater')
if g: bpy.data.objects.remove(g);print('bowl water gone')
c=json.load(open('/home/claude/build/v3/col.json'));n0=len(c)
def near(a,b): return all(abs(x-y*S)<.006 for x,y in zip(a,b))
c=[q for q in c if not near(q,(2.09,2.34,.56,.92)) and not near(q,(.24,.6,-5.03,-4.67))];print('collision boxes',n0,'->',len(c));json.dump(c,open('/home/claude/build/col.json','w'))
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/build/villa.blend')
# the main roof ran through a corner of the shower: cut it along the shower's outer wall
o=bpy.data.objects['ext'];mn=[s.material.name for s in o.material_slots];bm=bmesh.new();bm.from_mesh(o.data)
X0,X1,Y0,Y1,Z1=.925*S,3.58*S,-1.24*S,.425*S,2.215*S
def hit(f):
    c=[v.co for v in f.verts];return mn[f.material_index] in('thatch','aqua','beam') and max(v.x for v in c)>X0+1e-3 and min(v.x for v in c)<X1 and max(v.y for v in c)>Y0 and min(v.y for v in c)<Y1-1e-3 and min(v.z for v in c)<Z1 and max(v.z for v in c)>.02
def cut(co,no):
    F=[f for f in bm.faces if hit(f)];g=list(set(e for f in F for e in f.edges))+list(set(v for f in F for v in f.verts))+F;bmesh.ops.bisect_plane(bm,geom=g,dist=1e-5,plane_co=co,plane_no=no)
print('roof faces touching the shower',sum(hit(f) for f in bm.faces),{mn[f.material_index] for f in bm.faces if hit(f)})
cut((X0,0,0),(1,0,0));cut((0,Y1,0),(0,1,0));cut((0,Y0,0),(0,1,0));cut((0,0,Z1),(0,0,1))
kill=[f for f in bm.faces if mn[f.material_index] in('thatch','aqua','beam') and X0-1e-4<f.calc_center_median().x<X1 and Y0<f.calc_center_median().y<Y1+1e-4 and .02<f.calc_center_median().z<Z1+1e-4]
print('removed',len(kill),{mn[f.material_index] for f in kill});bmesh.ops.delete(bm,geom=kill,context='FACES');bm.to_mesh(o.data);bm.free()
# the slab under the villa closed off the glass floor: open it, so that one really looks into the sea
bm=bmesh.new();bm.from_mesh(o.data);hx0,hx1,hy0,hy1=-1.05*S,1.20*S,3.20*S,4.95*S
def slab(f):
    c=[v.co for v in f.verts];return mn[f.material_index]=='dark' and abs(f.normal.z)>.9 and -.45*S<c[0].z<-.08*S and min(v.x for v in c)<hx1-1e-4 and max(v.x for v in c)>hx0+1e-4 and min(v.y for v in c)<hy1-1e-4 and max(v.y for v in c)>hy0+1e-4
bm.normal_update()
for co,no in(((hx0,0,0),(1,0,0)),((hx1,0,0),(1,0,0)),((0,hy0,0),(0,1,0)),((0,hy1,0),(0,1,0))):
    F=[f for f in bm.faces if slab(f)];g=list({e for f in F for e in f.edges})+list({v for f in F for v in f.verts})+F;bmesh.ops.bisect_plane(bm,geom=g,dist=1e-5,plane_co=co,plane_no=no);bm.normal_update()
kill=[f for f in bm.faces if slab(f)];print('glass floor opened, faces',len(kill));bmesh.ops.delete(bm,geom=kill,context='FACES');bm.to_mesh(o.data);bm.free()
# ... and the dark shaft below the pane goes, for a wide view
b=bpy.data.objects['bed'];mb=[x.material.name for x in b.material_slots];bm=bmesh.new();bm.from_mesh(b.data);k=[f for f in bm.faces if mb[f.material_index]=='dark' and all(-.425*S<v.co.z<-.069*S and -.43*S<v.co.x<.58*S and 3.79*S<v.co.y<4.31*S for v in f.verts)];print('shaft faces',len(k));bmesh.ops.delete(bm,geom=k,context='FACES');bm.to_mesh(b.data);bm.free()
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/build/villa.blend')
