# the visit as a strip of small pictures, one every `gap` seconds, from stop a to stop b
import sys,base64,io,time
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
ex,a,b_,gap,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),float(sys.argv[4]),sys.argv[5];W,H=(int(v) for v in (sys.argv[6] if len(sys.argv)>6 else '400x250').split('x'));only=sys.argv[7] if len(sys.argv)>7 else ''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);pg=b.new_page(viewport=dict(width=W,height=H));errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/web/index.html?test'+ex);pg.wait_for_function('window.__later===true',timeout=900000)
    pg.evaluate('(a)=>{const v=__v;v.startTour(0);if(a>0)v.escort.tour.start(a);window.__T=0;for(let i=0;i<20;i++)v.step(1/30)}',a);I=[];n=5 if W>H else 9
    while len(I)<150:
        r=pg.evaluate("(g)=>{const v=__v,E=v.escort;for(let i=0;i<Math.round(g*30);i++){v.step(1/30);__T+=1/30}const V=v.Voice.now;return {t:__T,mode:v.mode,no:E.tour.no,id:E.tour.stops[E.tour.no]?.id||'end',say:V?V.k+' '+V.t.toFixed(1):'',w:!!v.btl.w.on||!!E.cam.P}}",gap)
        if r['mode']!='tour' or r['no']>b_: break
        if only=='walk' and r['say']: continue
        if only.startswith('from') and r['t']<float(only[4:]): continue
        u=pg.evaluate("()=>{const v=__v;v.render();return document.querySelector('canvas').toDataURL('image/jpeg',.9)}");im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB');ImageDraw.Draw(im).text((6,4),f"{r['t']:.1f} {r['id']} {r['say']}",fill=(255,80,60));I.append(im)
        if len(I)%10==0:
            s=Image.new('RGB',(W*n,H*((len(I)+n-1)//n)));[s.paste(i,(W*(k%n),H*(k//n))) for k,i in enumerate(I)];s.save(out,quality=86)
    s=Image.new('RGB',(W*n,H*((len(I)+n-1)//n)));[s.paste(i,(W*(k%n),H*(k//n))) for k,i in enumerate(I)];s.save(out,quality=86);print(s.size,len(I),errs[:4]);b.close()
