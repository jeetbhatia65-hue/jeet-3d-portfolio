# the bedroom's wall panel (plan y .33 to .43) ran on into the toilet room and hid the tiled wall there: it ends at x = 1.0 now
import bmesh
def slab(o,X=1.0,S=1.33):
    mn=[s.material.name.split('.')[0] for s in o.material_slots];bm=bmesh.new();bm.from_mesh(o.data);bm.faces.ensure_lookup_table();F=[]
    for f in bm.faces:
        if mn[f.material_index]!='plaster': continue
        x=[v.co.x/S for v in f.verts];y=[v.co.y/S for v in f.verts]
        if min(y)>.325 and max(y)<.4305 and min(y)<.335 and min(x)<X-.2 and max(x)>X+.2: F.append(f)
    g=set(F);[g.update(f.verts) or g.update(f.edges) for f in F];bmesh.ops.bisect_plane(bm,geom=list(g),plane_co=(X*S,0,0),plane_no=(1,0,0));k=[]
    for f in bm.faces:
        if mn[f.material_index]=='plaster':
            x=[v.co.x/S for v in f.verts];y=[v.co.y/S for v in f.verts]
            if min(y)>.325 and max(y)<.4305 and min(y)<.335 and min(x)>X-.001 and max(x)<2.2: k.append(f)
    bmesh.ops.delete(bm,geom=k,context='FACES');bm.to_mesh(o.data);bm.free();print('wall panel cut',len(F),'gone',len(k))
