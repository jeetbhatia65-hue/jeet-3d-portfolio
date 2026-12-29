# walks with the real keys and real walls to every place in the villa, with all doors at rest, then with every door used
import json,sys
from playwright.sync_api import sync_playwright
JS='''([doors])=>{const v=__v,E=v.escort,out={};E.leave();v.shotQ(.06,-4.3,0,0);for(const t of v.parts.T)if(t.p.length&&doors.includes(t.id)){v.parts.act(t)}for(let i=0;i<90;i++)v.step(1/30);
 const go=(x,y,s=25)=>{const P=E.path([v.pos.x,v.pos.y],[x,y],.17);let k=0,t=0;for(let i=0;i<s*30&&k<P.length;i++){const q=P[k],dx=q[0]-v.pos.x,dy=q[1]-v.pos.y;if(Math.hypot(dx,dy)<.07){k++;continue}v.yaw=Math.atan2(-dx,dy);v.key.f=1;v.step(1/30);t+=1/30}v.key.f=0;for(let i=0;i<8;i++)v.step(1/30);const d=Math.hypot(v.pos.x-x,v.pos.y-y);return (d<.25?'ok ':'STUCK ')+v.pos.x.toFixed(2)+','+v.pos.y.toFixed(2)+' '+t.toFixed(1)+' s'};
 for(const [n,x,y] of [['porch',0,-.7],['hall',.05,1.2],['bar',-1.0,1.5],['daybed',-1.15,2.9],['foot of bed',0,4.4],['tv',.95,4.45],['right of bed',1.45,3.2],['wardrobe',1.2,1.55],['bath',2.45,1.0],['basins',2.85,-.4],['shower door',2.55,-.8],['tub',2.4,1.6],['side deck',2.75,3.2],['sun deck',3.4,5.3],['steps',4.45,6.1],['terrace',.1,5.9],['bed',0,4.5],['front',.05,1.1],['jetty',.06,-3]])out[n]=go(x,y);return out}'''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);pg=b.new_page(viewport=dict(width=480,height=300));errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/web/index.html?test');pg.wait_for_function('window.__later===true',timeout=600000)
    for doors in [[],['shdoor','wcdoor','d1','d2','d3','fridge','dL']]:
        r=pg.evaluate(JS,[doors]);print('doors used:',doors)
        for k,x in r.items(): print('  ',k,x)
    print(errs[:4]);b.close()
