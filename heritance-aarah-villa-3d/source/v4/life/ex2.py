import bpy,numpy as np,json
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
B='/home/claude/repos2/bjs/meshes/'
def grab(o):
    dg=bpy.context.evaluated_depsgraph_get();me=o.evaluated_get(dg).to_mesh();me.calc_loop_triangles();M=np.array(o.matrix_world);v=np.array([q.co[:] for q in me.vertices])@M[:3,:3].T+M[:3,3];t=np.array([a.vertices[:] for a in me.loop_triangles]);l=np.array([a.loops[:] for a in me.loop_triangles]);uv=np.array([q.uv[:] for q in me.uv_layers[0].data])[l] if me.uv_layers else np.zeros((len(t),3,2));return v,t,uv
def weld(v,t,q=1e-4):
    k=np.round(v/np.ptp(v,axis=0).max()/q).astype(np.int64);u,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);return v[ix],inv.ravel()[t]
out={}
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=B+'fish.glb')
for a in bpy.data.objects:
    if a.type=='ARMATURE': a.data.pose_position='REST'
bpy.context.view_layer.update()
for o in [o for o in bpy.data.objects if o.type=='MESH' and len(o.data.vertices)>100]:
    v,t,uv=grab(o);v,t=weld(v,t);n=len(v);c=connected_components(coo_matrix((np.ones(len(t)*3),(t.ravel(),np.roll(t,1,1).ravel())),shape=(n,n)),directed=False)[1]
    sz=[(int((c==k).sum()),(v[c==k].min(0)).round(1).tolist(),(v[c==k].max(0)).round(1).tolist()) for k in range(c.max()+1)];print(o.name,o.data.materials[0].name,'parts',len(sz),sorted(sz,reverse=True)[:5])
