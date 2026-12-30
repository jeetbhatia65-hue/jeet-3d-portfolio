# watch the butler from close by, whatever the guest looks at: lab6.py out stop t0 t1 gap [angle deg, 0 = from the front] [ex] [dist]
import sys,base64,io
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
out,st,t0,t1,gap=sys.argv[1],int(sys.argv[2]),*(float(v) for v in sys.argv[3:6]);ang=[float(a) for a in (sys.argv[6] if len(sys.argv)>6 else '25').split(',')];ex=sys.argv[7] if len(sys.argv)>7 else '';dist=float(sys.argv[8]) if len(sys.argv)>8 else 2.3
import os
W,H=(int(v) for v in os.environ.get('WH','250x330').split('x'));LY=float(os.environ.get('LY','1.06'));CY=float(os.environ.get('CY','1.32'))
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);pg=b.new_page(viewport=dict(width=W,height=H));errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/web/index.html?test'+ex);pg.wait_for_function('window.__later===true',timeout=900000);I=[]
    pg.evaluate("([a,t])=>{const v=__v;v.startTour(0);v.escort.tour.start(a);window.__T=0;while(__T<t){v.step(1/60);__T+=1/60}}",[st,t0])
    while True:
        r=pg.evaluate("""([ang,dist,CY_,LY_])=>{const v=__v,B=v.btl,C=v.camera,o=[],keep=[C.near,C.fov];for(const a of ang){const y=B.yaw+a*Math.PI/180;C.position.set(B.w.x+Math.sin(y)*dist,CY_,B.w.z+Math.cos(y)*dist);C.lookAt(B.w.x,LY_,B.w.z);C.near=Math.max(.06,dist-.95);C.fov=46;C.updateProjectionMatrix();C.updateMatrixWorld(true);B.uFd.value=1;B.root.visible=true;v.render();o.push(document.querySelector('canvas').toDataURL('image/jpeg',.9))}C.near=keep[0];C.fov=keep[1];C.updateProjectionMatrix();const V=v.Voice.now;return[o,v.escort.tour.stops[v.escort.tour.no]?.id+' '+(V?V.k+' '+V.t.toFixed(1):'')]}""",[ang,dist,CY,LY])
        for u in r[0]:
            im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB');ImageDraw.Draw(im).text((4,3),'%.1f '%t0+r[1],fill=(255,60,40));I.append(im)
        t0+=gap
        if t0>t1+1e-6: break
        pg.evaluate("(g)=>{const v=__v;let t=0;while(t<g){v.step(1/60);t+=1/60}}",gap)
    k=len(ang);n=(12//k)*k if len(I)>12 else len(I);s=Image.new('RGB',(W*n,H*((len(I)+n-1)//n)));[s.paste(i,(W*(j%n),H*(j//n))) for j,i in enumerate(I)];s.save(out,quality=86);print(s.size,errs[:3]);b.close()
