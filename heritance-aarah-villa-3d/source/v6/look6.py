# pictures from any place: look6.py out WxH "ex" "js" x,y,z>x,y,z[@fov] ...   (plan units; z = height)
import sys,base64,io
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
out,wh,ex,js=sys.argv[1:5];W,H=(int(v) for v in wh.split('x'))
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);pg=b.new_page(viewport=dict(width=W,height=H));errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text[:300]) if m.type=='error' else None)
    pg.goto('file:///home/claude/web/index.html?test'+ex);pg.wait_for_function('window.__later===true',timeout=900000);I=[]
    if js: print(pg.evaluate(js))
    for a in sys.argv[5:]:
        f=50
        if '@' in a: a,f=a.split('@');f=float(f)
        c,t=[[float(v) for v in q.split(',')] for q in a.split('>')]
        u=pg.evaluate("""([c,t,f])=>{const v=__v,a=v.V(...c),b=v.V(...t),C=v.camera;v.shotQ(c[0],c[1],Math.atan2(-(b.x-a.x),-(b.z-a.z)),0);v.shotQ(c[0],c[1],Math.atan2(-(b.x-a.x),-(b.z-a.z)),0);C.position.copy(a);C.lookAt(b);C.fov=f;C.near=.03;C.updateProjectionMatrix();C.updateMatrixWorld(true);v.render();return document.querySelector('canvas').toDataURL('image/jpeg',.92)}""",[c,t,f])
        im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB');ImageDraw.Draw(im).text((4,3),a,fill=(255,60,40));I.append(im)
    n=min(len(I),4);s=Image.new('RGB',(W*n,H*((len(I)+n-1)//n)));[s.paste(i,(W*(j%n),H*(j//n))) for j,i in enumerate(I)];s.save(out,quality=90);print(s.size,errs[:4]);b.close()
