# do the guests' feet slide? measured in the page itself, for every walking guest
import sys,json
from playwright.sync_api import sync_playwright
JS='''(T)=>{const v=__v,P=v.ppl,dt=1/30,G=P.GR.flatMap(g=>g.a);for(const p of G)p.see=()=>true;const R=G.map(p=>({n:p.n,s:[],glide:0,m:0,lo:[],jump:0}));let prev=null;
 for(let t=0;t<T;t+=dt){P.step(dt,{x:0,y:-4.3},'jetty','walk');const now=G.map(p=>{const j=p.jp,J=p.c.J,f=[16,20].map(a=>({x:j[a*3],z:j[a*3+2],tx:j[a*3+3],tz:j[a*3+5],y:Math.min(j[a*3+1]-J[a*3+1],j[a*3+4]-J[a*3+4])}));return{f,hx:j[0],hz:j[2],mix:p.w_.mix}});
  if(prev)G.forEach((p,i)=>{const a=now[i],b=prev[i],r=R[i],hv=Math.hypot(a.hx-b.hx,a.hz-b.hz)/dt;r.m+=hv*dt;r.jump=Math.max(r.jump,hv);let sl=9;for(let k=0;k<2;k++)if(a.f[k].y<.012)sl=Math.min(sl,Math.min(Math.hypot(a.f[k].x-b.f[k].x,a.f[k].z-b.f[k].z),Math.hypot(a.f[k].tx-b.f[k].tx,a.f[k].tz-b.f[k].tz))/dt);r.s.push(sl===9?0:sl);r.lo.push(Math.min(a.f[0].y,a.f[1].y));const st=Math.max(Math.hypot(a.f[0].x-b.f[0].x,a.f[0].z-b.f[0].z),Math.hypot(a.f[1].x-b.f[1].x,a.f[1].z-b.f[1].z))/dt;if(hv>.25&&st<.05)r.glide+=dt});prev=now}
 return R.map(r=>{const s=r.s.sort((a,b)=>a-b),q=p=>+s[Math.floor(s.length*p)].toFixed(3);return[r.n,'way '+r.m.toFixed(1)+' m','slide 50% '+q(.5)+' 95% '+q(.95)+' 99% '+q(.99)+' m/s','moving with still feet '+r.glide.toFixed(2)+' s','fastest '+r.jump.toFixed(2)+' m/s','sole '+Math.min(...r.lo).toFixed(3)+'..'+Math.max(...r.lo).toFixed(3)].join(' | ')})}'''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);pg=b.new_page(viewport=dict(width=640,height=400));errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto('file:///home/claude/web/index.html?test');pg.wait_for_function('window.__later===true',timeout=900000);print('loaded',errs[:4])
    for l in pg.evaluate(JS,float(sys.argv[1]) if len(sys.argv)>1 else 120): print(l)
    print(errs[:4]);b.close()
