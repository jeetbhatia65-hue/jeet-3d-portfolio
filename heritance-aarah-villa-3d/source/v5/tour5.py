# the visit from start to end, in quick steps: where everybody is, what is said, a picture at every stop
import sys,base64,io,time
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
ex=sys.argv[1] if len(sys.argv)>1 else '';W,H=(int(v) for v in (sys.argv[2] if len(sys.argv)>2 else '640x400').split('x'));out=sys.argv[3] if len(sys.argv)>3 else '/home/claude/work/tour5.jpg';pics=len(sys.argv)<5 or sys.argv[4]!='nopics'
def sheet(I):
    n=4 if W>H else 7;s=Image.new('RGB',(W*n,H*((len(I)+n-1)//n)))
    for k,i in enumerate(I): s.paste(i,(W*(k%n),H*(k//n)))
    s.save(out,quality=88)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);pg=b.new_page(viewport=dict(width=W,height=H));errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text[:300]) if m.type=='error' else None)
    pg.goto('file:///home/claude/web/index.html?test'+ex);pg.wait_for_function('window.__later===true',timeout=900000);print('ready',errs[:3],flush=True)
    pg.evaluate('()=>{const v=__v;v.startTour(0);window.__T=0;window.__m=[]}');I=[];last=None;t0=time.time()
    while time.time()-t0<3000:
        r=pg.evaluate('''()=>{const v=__v,E=v.escort;let md=9,rb=9,rg=9;for(let i=0;i<30;i++){v.step(1/30);__T+=1/30;if(v.mode!=='tour')break;md=Math.min(md,Math.hypot(v.btl.x-E.cam.x,v.btl.y-E.cam.y)*1.33);rb=Math.min(rb,E.room(v.btl.x,v.btl.y));rg=Math.min(rg,E.room(E.cam.x,E.cam.y))}const B=v.btl,V=v.Voice.now,f=b=>b.toFixed(2);return {t:__T,mode:v.mode,no:E.tour.no,id:E.tour.stops[E.tour.no]?.id||'end',b:[f(B.x),f(B.y),f(B.yaw),B.st.arrived],g:[f(E.cam.x),f(E.cam.y),f(E.cam.yaw),f(E.cam.pitch)],say:V?V.k+' '+f(V.t):'',d:md,rb:rb,rg:rg,on:v.parts.T.filter(t=>t.on).map(t=>t.id).join(',')}}''')
        print('%6.1f %-8s butler %s guest %s nearest %.2f m room %.2f %.2f %s [%s]'%(r['t'],r['id'],' '.join(map(str,r['b'])),' '.join(r['g']),r['d'],r['rb'],r['rg'],r['say'],r['on']),flush=True)
        if r['mode']!='tour': break
        key=(r['no'],r['say'].split(' ')[0])
        if pics and r['say'] and key!=last and float(r['say'].split(' ')[1])>1.6:
            last=key;u=pg.evaluate("()=>{const v=__v;v.render();return document.querySelector('canvas').toDataURL('image/jpeg',.9)}");im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB');ImageDraw.Draw(im).text((8,6),f"{r['id']} {r['say']}",fill=(255,80,60));I.append(im);sheet(I)
    print('errors',errs[:5]);b.close()
