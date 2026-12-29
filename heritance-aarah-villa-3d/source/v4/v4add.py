# bring the version 4 parts into a bake scene, with the same simple materials as the rest
import bpy,cv2,os,json
exec(open('/home/claude/matdef.py').read())
def _lin(*c): return [((v/255+.055)/1.055)**2.4 if v>10 else v/3294 for v in c]
_AV={}
def v4avg(d):
    f=f"/home/claude/b2/tex/{d.get('tex')}_c.webp"
    if d.get('tex') and os.path.exists(f):
        if f not in _AV: _AV[f]=(cv2.imread(f)[...,::-1]/255.)**2.2;_AV[f]=_AV[f].reshape(-1,3).mean(0)
        t=_lin(*d.get('c',(255,255,255)));return [min(.95,float(_AV[f][i]*t[i])) for i in range(3)]
    return [min(.95,v) for v in _lin(*d.get('c',(128,128,128)))]
def v4mat(m,dusk=False,glow=1.):
    n=m.name.split('.')[0];d=MD_.get(n,dict(c=(128,128,128)));c=v4avg(d);m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();o=nt.nodes.new('ShaderNodeOutputMaterial')
    if d.get('e'): s=nt.nodes.new('ShaderNodeEmission');s.inputs[0].default_value=(*c,1);s.inputs[1].default_value=d['e']*glow
    elif dusk and d.get('d'): s=nt.nodes.new('ShaderNodeEmission');s.inputs[0].default_value=(1,.64,.32,1);s.inputs[1].default_value=d['d']*glow
    elif d.get('metal'): s=nt.nodes.new('ShaderNodeBsdfPrincipled');s.inputs['Base Color'].default_value=(*c,1);s.inputs['Metallic'].default_value=.6;s.inputs['Roughness'].default_value=.45
    else: s=nt.nodes.new('ShaderNodeBsdfDiffuse');s.inputs[0].default_value=(*c,1)
    nt.links.new(s.outputs[0],o.inputs[0])
def v4add(nodes,dusk=False):
    with bpy.data.libraries.load('/home/claude/build/v4.blend') as (a,b): b.objects=[n for n in a.objects if n.startswith('n_') and (nodes=='*' or n[2:] in nodes)]
    ms=set()
    for o in b.objects:
        bpy.context.scene.collection.objects.link(o)
        for s in o.material_slots: ms.add(s.material)
    for m in ms: v4mat(m,dusk)
    return {o.name[2:]:o for o in b.objects}
BATHSET=('taps','tapA','tapB','tapT','shower','shk','shdoor')
