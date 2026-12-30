# his hands on handles, from close by: at the moment of taking hold and shortly after. hand6.py out [names]
import sys,base64,io
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
L=dict(door=(1,0,(.30,-.42,1.0),(-.12,.20,.76)),fridge=(2,0,(-.12,1.50,.78),(-.66,1.02,.60)),robe=(2.5,0,(.55,1.62,1.05),(.98,1.12,.80)),tap=(4,0,(3.02,.55,1.05),(3.50,-.08,.80)),shower=(5,0,(2.30,.02,1.05),(2.25,-.84,.70)),button=(5,1,(1.42,-.98,1.10),(1.97,-.55,.88)),wc=(6,0,(2.62,.62,1.10),(2.24,-.10,.70)))
only=sys.argv[2:];W,H=430,430
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);pg=b.new_page(viewport=dict(width=W,height=H));errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/web/index.html?test');pg.wait_for_function('window.__later===true',timeout=900000);I=[]
    for n,(st,nth,c,t) in L.items():
        if only and n not in only: continue
        pg.evaluate("""([st,nth])=>{const v=__v,E=v.escort,B=v.btl;v.startTour(0);if(st%1){E.tour.start(Math.floor(st));v.step(1/30);v.step(1/30);for(let i=0;i<6000&&E.tour.no<Math.ceil(st);i++)v.step(1/60)}else E.tour.start(st);let k=0,was=0;window.__n=0;for(let i=0;i<9000;i++){v.step(1/60);const h=Math.max(B.held(0),B.held(1));if(h>=1&&!was){if(k++===nth)break;was=1}if(h<.5)was=0}}""",[st,nth])
        for g in (0,.35,.4,.45,.5):
            u=pg.evaluate("""([c,t,g])=>{const v=__v;for(let i=0;i<g*60;i++)v.step(1/60);const C=v.camera,a=v.V(...c),b=v.V(...t);C.position.copy(a);C.lookAt(b);C.fov=44;C.near=.03;C.updateProjectionMatrix();C.updateMatrixWorld(true);v.btl.uFd.value=1;v.render();return [document.querySelector('canvas').toDataURL('image/jpeg',.92),v.btl.arm.map(q=>q.kind+' '+(q.miss*100).toFixed(1)).join(' | ')]}""",[c,t,g])
            im=Image.open(io.BytesIO(base64.b64decode(u[0].split(',')[1]))).convert('RGB');ImageDraw.Draw(im).text((4,3),n+' '+u[1],fill=(255,60,40));I.append(im)
    k=5;s=Image.new('RGB',(W*k,H*((len(I)+k-1)//k)));[s.paste(i,(W*(j%k),H*(j//k))) for j,i in enumerate(I)];s.save(sys.argv[1],quality=88);print(s.size,errs[:3]);b.close()
