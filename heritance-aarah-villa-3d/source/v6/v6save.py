import bmesh
# faces must look outwards
for o in OBJ:
    mn=o.data.materials[0].name.split('.')[0]
    if mn in('goods','hose','wcwater') or o.get('open'): continue
    v_=np.array([v.co[:] for v in o.data.vertices]);c_=v_.mean(0);vol=0
    for p in o.data.polygons:
        q=[v_[i]-c_ for i in p.vertices]
        for a in range(1,len(q)-1): vol+=np.dot(q[0],np.cross(q[a],q[a+1]))
    if vol<0:
        bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.reverse_faces(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free();print('turned',mn,o['node'],len(o.data.polygons),round(float(vol)*1e6,2))
# enough points for smooth light on large boards
for o in OBJ:
    if o.data.materials[0].name.split('.')[0] not in('walnut6','fridgein','signwood','safe','blackmetal','fridgeglass','deck','rail','teak'): continue
    lim=.13 if o['node'] in('cabW','cabL','sign') else .10 if o['node']=='cabF' else .12
    mx=max(((o.data.vertices[e.vertices[0]].co-o.data.vertices[e.vertices[1]].co).length for e in o.data.edges),default=0)
    if mx>lim*1.4 and len(o.data.polygons)<400 and o.data.materials[0].name.split('.')[0] not in('goods',):
        bm=bmesh.new();bm.from_mesh(o.data)
        for _ in range(5):
            ed=[e for e in bm.edges if e.calc_length()>lim*1.4]
            if not ed: break
            bmesh.ops.subdivide_edges(bm,edges=ed,cuts=1,use_grid_fill=True)
        bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4]);bm.to_mesh(o.data);bm.free()
sc=bpy.context.scene;vl=bpy.context.view_layer
for o in list(bpy.data.objects):
    if o not in OBJ: bpy.data.objects.remove(o)
for q_ in list(bpy.data.meshes):
    if q_.users==0: bpy.data.meshes.remove(q_)
for n_,m_ in MATS.items(): m_.name=n_
by={}
for o in OBJ: by.setdefault(o['node'],[]).append(o)
meta={};tot=0
for k,l in by.items():
    z,p=l[0]['atlas'],l[0]['pose'];bpy.ops.object.select_all(action='DESELECT')
    for o in l:o.select_set(True)
    vl.objects.active=l[0];bpy.ops.object.convert(target='MESH');bpy.ops.object.join() if len(l)>1 else None;o=vl.objects.active;o.name='n_'+k;md=o.modifiers.new('e','EDGE_SPLIT');md.use_edge_angle=False;md.use_edge_sharp=True;bpy.ops.object.modifier_apply(modifier='e');o.data.calc_loop_triangles();meta[k]=dict(z=z,pose=int(p),v=len(o.data.vertices),t=len(o.data.loop_triangles));tot+=len(o.data.loop_triangles)
json.dump(meta,open('/home/claude/build/v6.json','w'));print('total tris',tot);print({k:(v['v'],v['t']) for k,v in meta.items()})
for m_ in list(bpy.data.materials):
    if m_.users==0: bpy.data.materials.remove(m_)
exec(open('/home/claude/matdef.py').read());print('no matdef:',[m_.name for m_ in bpy.data.materials if m_.name.split('.')[0] not in MD_])
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/build/v6.blend')
