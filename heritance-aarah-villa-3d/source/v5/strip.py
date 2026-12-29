# film strip of one couple walking, camera walking along: strip.py <group> <seconds before> <step> <out> [sideways metres]
import sys,base64,io
from playwright.sync_api import sync_playwright
from PIL import Image
g,t0,dt,out=int(sys.argv[1]),float(sys.argv[2]),float(sys.argv[3]),sys.argv[4]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);pg=b.new_page(viewport=dict(width=420,height=460));errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/web/index.html?test');pg.wait_for_function('window.__later===true',timeout=900000)
    pg.evaluate('''([g,T])=>{const v=__v;v.lev='deck';for(let t=0;t<T;t+=1/30)v.ppl.step(1/30,{x:0,y:-4.3},'jetty','walk');const G=v.ppl.GR[g];G.st='walk';G.t=99;for(let i=0;i<60;i++)v.ppl.step(1/30,{x:0,y:-4.3},'jetty','walk');window.__g=G}''',[g,t0])
    I=[]
    for k in range(10):
        if k: pg.evaluate('(d)=>{const n=Math.round(d*30);for(let i=0;i<n;i++)__v.ppl.step(1/30,{x:0,y:-4.3},"jetty","walk")}',dt)
        u=pg.evaluate('''()=>{const v=__v,G=window.__g,a=G.a[0].pos,b=G.a[1].pos;if(!window.__c){window.__c=[(a.x+b.x)/2+.8*G.dir,(a.z+b.z)/2]}const c=v.camera;v.G.uEV.value=.9;v.G.uOut.value=.86;c.position.set(window.__c[0],1.0,window.__c[1]+3.6);c.rotation.set(-.06,0,0,'YXZ');c.fov=52;c.updateProjectionMatrix();c.updateMatrixWorld(true);v.ppl.step(1e-4,{x:0,y:-4.3},'jetty','walk');v.nb&&v.nb.cull&&v.nb.cull(c,0);v.renderer.render(v.scene,c);return document.querySelector('canvas').toDataURL('image/jpeg',.9)}''')
        I.append(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB'))
    s=Image.new('RGB',(420*5,460*2))
    for k,i in enumerate(I): s.paste(i,(420*(k%5),460*(k//5)))
    s.save(out,quality=88);print(errs[:3]);b.close()
