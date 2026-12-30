# pictures of the page itself, with buttons: ui6.py out WxH [touch] steps...   step = js to run (then a picture)
import sys,io
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
out,wh=sys.argv[1:3];W,H=(int(v) for v in wh.split('x'));A=sys.argv[3:];touch=A and A[0]=='touch'
if touch: A=A[1:]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--autoplay-policy=no-user-gesture-required']);c=b.new_context(viewport=dict(width=W,height=H),has_touch=bool(touch),is_mobile=bool(touch));pg=c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text[:300]) if m.type=='error' else None)
    pg.goto('file:///home/claude/web/index.html?test'+('&touch' if touch else ''));pg.wait_for_function('window.__later===true',timeout=900000);I=[];pg.wait_for_timeout(1800)
    pg.evaluate("""()=>{window.go=(n,d=.05)=>{for(let i=0;i<n;i++)__v.step(d);__v.render()}}""")
    for a in A:
        r=pg.evaluate(a if a.startswith('(') else '()=>{'+a+'}');pg.wait_for_timeout(500)
        if r is not None: print(r)
        im=Image.open(io.BytesIO(pg.screenshot())).convert('RGB');I.append(im)
    n=min(len(I),3 if W>H else 6);s=Image.new('RGB',(W*n,H*((len(I)+n-1)//n)));[s.paste(i,(W*(j%n),H*(j//n))) for j,i in enumerate(I)];s.save(out,quality=88);print(s.size,errs[:6]);b.close()
