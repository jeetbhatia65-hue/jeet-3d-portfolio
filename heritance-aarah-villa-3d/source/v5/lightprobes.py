# the light at many places of the villa, measured in the page itself (day and sunset) -> build/lpr.json
import json,time
from playwright.sync_api import sync_playwright
P=[(0,-6.0),(3.0,-5.6),(-3.0,-6.6),(.05,-4.6),(.05,-3.3),(.05,-2.2),(0,-1.25),(-.45,-.5),(.1,-.35),(.10,.12)]
P=[(x,y,'out') for x,y in P]
P+=[(x,y,'bed') for x,y in((.04,.58),(.04,.98),(-.5,1.30),(-1.25,1.38),(.45,1.25),(1.05,1.30),(1.70,1.38),(-1.22,2.2),(-1.12,3.1),(-1.0,3.95),(1.42,2.1),(1.45,2.9),(1.35,3.55),(-.75,4.55),(-.1,4.5),(.55,4.5),(1.0,4.05),(.15,4.92))]
P+=[(x,y,'bath') for x,y in((2.35,1.38),(2.45,.75),(2.55,.05),(2.55,-.70),(2.95,-.25),(2.45,1.95),(1.70,.05),(1.55,-.80))]
P+=[(x,y,'deck') for x,y in((.15,5.4),(-.5,5.9),(.1,6.5),(1.2,5.5),(1.95,5.8),(1.95,6.6),(2.6,5.6),(3.4,5.7),(4.4,5.7),(4.55,6.6),(2.88,4.7),(2.88,3.6),(2.5,2.85),(3.9,5.1),(3.9,3.0))]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);out=dict(p=[list(q) for q in P],sh=[])
    for v in('day','dusk'):
        pg=b.new_page(viewport=dict(width=320,height=200));errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        pg.goto('file:///home/claude/web/index.html?test'+('&view=sunset' if v=='dusk' else ''));pg.wait_for_function('window.__later===true',timeout=900000);t=time.time();r=pg.evaluate('(q)=>__v.measure(q)',[[x,y] for x,y,_ in P]);out['sh'].append([[round(c,4) for c in a] for a in r]);print(v,round(time.time()-t),'s',errs[:3]);pg.close()
        for q,a in list(zip(P,r)): print(q,'mean',[round(c,3) for c in a[:3]],'up %.2f fwd(+y) %.2f right(+x) %.2f'%(a[4]/max(a[1],1e-4),-a[7]/max(a[1],1e-4),a[10]/max(a[1],1e-4)))
    json.dump(out,open('/home/claude/build/lpr.json','w'),separators=(',',':'));b.close()
