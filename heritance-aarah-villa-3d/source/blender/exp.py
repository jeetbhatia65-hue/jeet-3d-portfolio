import bpy
bpy.ops.wm.open_mainfile(filepath='/home/claude/build/villa.blend')
for o in bpy.data.objects:
    if o.type=='MESH':
        # LM must be second UV
        if 'LM' in o.data.uv_layers: assert [u.name for u in o.data.uv_layers]==['UVMap','LM']
        for u in o.data.uv_layers: u.active_render=(u.name=='UVMap')
        if o.data.uv_layers: o.data.uv_layers.active=o.data.uv_layers['UVMap']
# runner fit: bring the hanging ends of the bed runner in to the mattress (after baking, so the light map still matches)
o=bpy.data.objects['furn'];k=[i for i,s in enumerate(o.material_slots) if s.material.name=='velvet'];vs={v for p in o.data.polygons if p.material_index in k for v in p.vertices}
for v in vs: c=o.data.vertices[v].co;c.x=.11*1.33+(c.x-.11*1.33)*.9755
from mathutils.bvhtree import BVHTree
from mathutils import Vector
ks=[i for i,s in enumerate(o.material_slots) if s.material.name=='satin'];bv=BVHTree.FromPolygons([v.co[:] for v in o.data.vertices],[tuple(p.vertices) for p in o.data.polygons if p.material_index in ks]);nf=0
for v in vs:      # and never inside the bed cover
    c=o.data.vertices[v].co;sg=1 if c.x>.11*1.33 else -1
    if c.z>.415*1.33: continue
    h=bv.ray_cast(Vector((.11*1.33+sg*3,c.y,c.z)),Vector((-sg,0,0)))[0]
    if h is not None and abs(h.x-.11*1.33)<1.1 and (h.x-c.x)*sg>-.005: c.x=h.x+sg*.005;nf+=1
print('runner moved out',nf)
print('runner verts',len(vs))
# version 4: doors and drawers become parts of their own (they keep their place in the light maps)
import sys,bmesh,json;sys.path.insert(0,'/home/claude')
from parts4 import *
exec(open('/home/claude/open4.py').read())
def split(o,idx,name):
    sel=set(idx);bpy.ops.object.select_all(action='DESELECT');d=o.copy();d.data=o.data.copy();bpy.context.scene.collection.objects.link(d);d.name=name
    bm=bmesh.new();bm.from_mesh(d.data);bm.faces.ensure_lookup_table();bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.index not in sel],context='FACES');bm.to_mesh(d.data);bm.free();used={p.material_index for p in d.data.polygons}
    drop(o,sorted(sel));return d
B4=bpy.data.objects
for n,L in PARTS.items():
    for a,b,m,f in L:
        i=faces(B4[a],b,m,f);assert i,(n,a);split(B4[a],i,f'{a}~{n}')
print('hollowed',hollow(B4))
for f,names in(('villa',('bed','bath')),('props',('furn','extf','ext','jet'))):
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.data.objects:
        if o.type=='MESH' and (o.name.split('~')[0] in names or (f=='villa' and o.name.startswith('G_'))): o.hide_set(False);o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=f'/home/claude/build/{f}.glb',use_selection=True,export_format='GLB',export_yup=True,export_apply=False,export_materials='EXPORT',export_image_format='NONE',export_normals=True,export_texcoords=True,export_animations=False,export_skins=False,export_morph=False)
