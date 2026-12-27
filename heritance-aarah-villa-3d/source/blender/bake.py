import sys,time
exec(open('build.py').read())
SIZE=dict(bed=2048,furn=2048,bath=2048,ext=2048,extf=1024,jet=1024)
ONLY=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
sc=bpy.context.scene;vl=bpy.context.view_layer
t0=time.time()
def sel(obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:o.select_set(True)
    vl.objects.active=obs[0]
J={}
GR={}
for o in OBJ: GR.setdefault(o['atlas'],[]).append(o)
for at in list(SIZE)+['glass']:
    obs=GR[at]
    if at!='glass':
        sel(obs);bpy.ops.object.convert(target='MESH')
    if at=='glass':
        by={}
        for o in obs: by.setdefault(o.active_material.name,[]).append(o)
        for k,l in by.items(): sel(l);bpy.ops.object.join();l[0].name='G_'+k;J['G_'+k]=l[0]
        continue
    cl=[o for o in obs if o.get('g')] if at in('bed','furn','extf','bath') else []
    if cl:
        for o in cl:
            if o.get('g')==1:
                L=o.data.uv_layers.new(name='LM');a=np.empty(len(o.data.loops)*2,np.float32);o.data.uv_layers['UVMap'].data.foreach_get('uv',a);L.data.foreach_set('uv',a)
        ot=[o for o in obs if not o.get('g')]
        for o in ot: o.data.uv_layers.active=o.data.uv_layers.new(name='LM')
        sel(ot);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=0,area_weight=0,correct_aspect=True,scale_to_bounds=False);bpy.ops.object.mode_set(mode='OBJECT')
    sel(obs);bpy.ops.object.join();o=vl.objects.active;o.name=at;J[at]=o
    uv=o.data.uv_layers.get('LM') or o.data.uv_layers.new(name='LM');o.data.uv_layers.active=uv
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
    if not cl: bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=0,area_weight=0,correct_aspect=True,scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale()
    BOOST={'bath':{'ceramicmatt':1.9,'terry':.8,'chrome':.6},'furn':{'satin':1.25,'velvet':1.15,'fruit':.55,'chrome':.6,'silver':.6,'blackplastic':.7},'extf':{'rattan':.72,'silver':.4},'bed':{'swirl':1.0}}.get(at)
    if BOOST:   # more light-map detail where the eye rests, less on small dark parts
        bpy.ops.object.mode_set(mode='OBJECT');me=o.data;ix=[BOOST.get(s_.material.name,1) for s_ in o.material_slots];mi=np.empty(len(me.polygons),np.int32);me.polygons.foreach_get('material_index',mi);lt=np.empty(len(me.polygons),np.int32);me.polygons.foreach_get('loop_total',lt)
        k_=np.repeat(np.array(ix,np.float32)[mi],lt);a=np.empty(len(me.loops)*2,np.float32);me.uv_layers['LM'].data.foreach_get('uv',a);a=(a.reshape(-1,2)*k_[:,None]).ravel();me.uv_layers['LM'].data.foreach_set('uv',a);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True,margin_method='FRACTION',margin=2.2/SIZE[at],shape_method='CONCAVE')
    bpy.ops.object.mode_set(mode='OBJECT')
    a=np.empty(len(o.data.loops)*2,np.float32);o.data.uv_layers['LM'].data.foreach_get('uv',a);print(at,len(o.data.polygons),'uv ext',a.max(),'t',round(time.time()-t0),flush=True)
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/build/villa.blend')
