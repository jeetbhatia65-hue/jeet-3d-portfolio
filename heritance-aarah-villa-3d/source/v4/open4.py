# front panels off and cupboards hollow: used by the light bake and by the export
def drop(o,idx):
    bm=bmesh.new();bm.from_mesh(o.data);bm.faces.ensure_lookup_table();bmesh.ops.delete(bm,geom=[bm.faces[i] for i in idx],context='FACES');bm.to_mesh(o.data);bm.free()
def hollow(objs):
    """the solid bodies behind the wardrobe and mini bar fronts lose their front faces"""
    o=objs['bed'];mn=[s.material.name.split('.')[0] for s in o.material_slots];k=[]
    for p in o.data.polygons:
        if mn[p.material_index]!='dark' or p.normal.y<.3: continue
        v=[o.data.vertices[i].co/1.33 for i in p.vertices];x0,x1=min(q.x for q in v),max(q.x for q in v);y0,y1=min(q.y for q in v),max(q.y for q in v);z0,z1=min(q.z for q in v),max(q.z for q in v)
        if (x0>.575 and x1<1.865 and y0>.9715 and y1<.9755 and z1<1.735) or (x0>-1.1815 and x1<-.4535 and y0>.9265 and y1<.9305 and z1<.6555): k.append(p.index)
    drop(o,k);return len(k)
def opened(objs,fronts=False):
    if fronts:
        by={}
        for n,L in PARTS.items():
            for a,b,m,f in L:
                if n in MOVE and n not in('entry','side','bdoor'): by.setdefault(a,set()).update(faces(objs[a],b,m,f))
        for a,s in by.items(): drop(objs[a],sorted(s))
    print('hollowed',hollow(objs))
