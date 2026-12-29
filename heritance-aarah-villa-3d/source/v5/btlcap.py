# pictures of the butler: btlcap.py out.jpg [&view=sunset] "x,y,yaw|camx,camy,camyaw,pitch[,fov]|js" ...
import sys,base64,io
from playwright.sync_api import sync_playwright
from PIL import Image
out,ex=sys.argv[1],sys.argv[2];L=sys.argv[3:];W,H=720,640
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);pg=b.new_page(viewport=dict(width=W,height=H));errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text[:400]) if m.type=='error' else None)
    pg.goto('file:///home/claude/web/index.html?test'+ex);pg.wait_for_function('window.__later===true||!!(window.__v&&__v.btl)',timeout=900000);I=[]
    for a in L:
        q=a.split('|');bx=[float(v) for v in q[0].split(',')];cm=[float(v) for v in q[1].split(',')];js=q[2] if len(q)>2 else ''
        r=pg.evaluate('''([b,c,js])=>{const v=__v,B=v.btl;B.hide(false);B.rest();B.bow(0);B.st.talking=false;B.st.vis=null;B.place(b[0],b[1],b[2]);v.lev='deck';v.shot(c[0],c[1],c[2],c[3]);const cam=v.camera.position.clone();B.look(cam);let R;if(js)R=(new Function('v','B','V','cam',js))(v,B,v.V,cam);for(let i=0;i<50;i++)B.step(1/30,+v.VIEW.dusk);v.shot(c[0],c[1],c[2],c[3]);if(c[4]){v.camera.fov=c[4];v.camera.updateProjectionMatrix();v.render();}const u=document.querySelector('canvas').toDataURL('image/jpeg',.93);v.camera.fov=64;v.camera.updateProjectionMatrix();return [u,R===undefined?null:String(R)]}''',[bx,cm,js])
        I.append(Image.open(io.BytesIO(base64.b64decode(r[0].split(',')[1]))).convert('RGB'))
        if r[1]: print(r[1][:400])
    c=min(3,len(I));s=Image.new('RGB',(W*c,H*((len(I)+c-1)//c)))
    for k,i in enumerate(I): s.paste(i,(W*(k%c),H*(k//c)))
    s.save(out,quality=90);print(errs[:4]);b.close()
