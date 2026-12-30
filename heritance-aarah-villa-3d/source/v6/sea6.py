# the animals by the other villas, seen from the jetty: sea6.py out [ex] [names] [close]
import sys,base64,io
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
out=sys.argv[1];ex=sys.argv[2] if len(sys.argv)>2 else '';names=sys.argv[3].split(',') if len(sys.argv)>3 else None;close=len(sys.argv)>4;W,H=960,600
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);pg=b.new_page(viewport=dict(width=W,height=H));errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text[:600]) if m.type=='error' else None)
    pg.goto('file:///home/claude/web/index.html?test'+ex);pg.wait_for_function('window.__later===true',timeout=900000);I=[]
    L=pg.evaluate("()=>__v.life.six.spots.map(s=>[s.k,s.p])")
    for k,(x,y) in L:
        if names and k not in names: continue
        for f in ([(0,64),(1,34)] if not close else [(1,22)]):
            u=pg.evaluate("""([x,y,f,fov])=>{const v=__v,S=1.33,C=v.camera,yc=q=>-6.02+3*Math.sin(.06*q);const jy=yc(x),s=Math.sign(y-jy),px=x+(f?.0:-1.2),py=yc(px)+s*.55;v.shotQ(px,py,0,0);for(let i=0;i<40;i++)v.life.six.step(.05,C,false);const a=v.V(px,py,0);a.y=1.55;const b=v.V(x,y,-1.75-.55);const yaw=Math.atan2(-(b.x-a.x),-(b.z-a.z)),pit=Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z));v.shotQ(px,py,yaw,pit);C.fov=fov;C.updateProjectionMatrix();v.render();return document.querySelector('canvas').toDataURL('image/jpeg',.92)}""",[x,y,f[0],f[1]])
            im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB');ImageDraw.Draw(im).text((6,5),k,fill=(255,60,40));I.append(im)
    n=4 if not close else 3;s=Image.new('RGB',(W*n,H*((len(I)+n-1)//n)));[s.paste(i,(W*(j%n),H*(j//n))) for j,i in enumerate(I)];s.save(out,quality=88);print(s.size,errs[:4]);b.close()
