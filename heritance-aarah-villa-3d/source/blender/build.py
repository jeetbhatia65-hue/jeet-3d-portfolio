import sys,time,os
exec(open('villa.py').read());exec(open('ext.py').read())
print('objs',len(OBJ),'tris',sum(len(o.data.loop_triangles) or len(o.data.polygons)*2 for o in OBJ))
json.dump(COL,open('build/col.json','w'))
def srgb(*c): return [((v/255+.055)/1.055)**2.4 if v>10 else v/3294 for v in c]
import cv2
TX={'floor':'floor','deck':'deck','jetty':'jetty','siding':'siding','dark':'dark','teak':'teak','headb':'headb','mosaic':'mosaic','swirl':'swirl','trav':'trav','btile':'btile','stile':'stile','glassdark':'glassdark','glasslight':'glasslight','rattan':'rattan','leather':'leather','trellis':'trellis','conc':'conc','thatch':'thatch'}
exec(open('matdef.py').read())
for n,m in MATS.items():
    d=MD_.get(n)
    if d is None: print('NO MATDEF',n);d=dict(c=(128,128,128))
    if 'tex' in d and os.path.exists(f'b2/tex/{d["tex"]}_c.webp'):
        im=cv2.imread(f'b2/tex/{d["tex"]}_c.webp')[...,::-1]/255.;a=(im**2.2).reshape(-1,3).mean(0);t=srgb(*d.get('c',(255,255,255)));c=[a[i]*t[i] for i in range(3)]
    else: c=srgb(*d['c'])
    m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();out=nt.nodes.new('ShaderNodeOutputMaterial')
    if d.get('e'):
        s=nt.nodes.new('ShaderNodeEmission');s.inputs[0].default_value=(*c,1);s.inputs[1].default_value=d['e']
    elif d.get('metal'):
        s=nt.nodes.new('ShaderNodeBsdfPrincipled');s.inputs['Base Color'].default_value=(*c,1);s.inputs['Metallic'].default_value=.6;s.inputs['Roughness'].default_value=.45
    else:
        s=nt.nodes.new('ShaderNodeBsdfDiffuse');s.inputs[0].default_value=(*c,1)
        if d.get('trans'):
            t=nt.nodes.new('ShaderNodeBsdfTranslucent');t.inputs[0].default_value=(*c,1);mx=nt.nodes.new('ShaderNodeMixShader');mx.inputs[0].default_value=d['trans'];nt.links.new(s.outputs[0],mx.inputs[1]);nt.links.new(t.outputs[0],mx.inputs[2]);s=mx
    nt.links.new(s.outputs[0],out.inputs[0]);m['avg']=c
