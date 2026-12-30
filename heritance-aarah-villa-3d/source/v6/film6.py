# the films for the television, made in the villa itself. film6.py <1|2> : renders the pictures into f6/<n>/ ; cut6.py adds titles and music
import sys,base64,os,json,time
from playwright.sync_api import sync_playwright
N=sys.argv[1];W,H=1120,630;FPS=24;OUT=f'/home/claude/f6/{N}';os.makedirs(OUT,exist_ok=True);PART=sys.argv[2].split(',') if len(sys.argv)>2 else None
E='const e=k=>k*k*(3-2*k),mx=(a,b,k)=>a+(b-a)*k,v=__v,S=1.33,C=v.camera;const look=(p,q,f,r)=>{C.position.set(...p);C.up.set(0,1,0);C.lookAt(...q);C.fov=f;C.updateProjectionMatrix();C.updateMatrixWorld(true)};const under=(x,y)=>{v.lev="sea";v.dive=true;v.dy=-1.1;v.shotQ(x,y,0,0);v.dy=-1.1;v.eyeY=-3.4;v.shotQ(x,y,0,0)};const P=(x,y,z)=>[x*S,z*S,-y*S];const L=(a,b,k)=>a.map((u,i)=>mx(u,b[i],k));const crv=(A,k)=>{const n=A.length-1,t=Math.min(n-1e-6,k*n),i=Math.floor(t),f=t-i,g=j=>A[Math.max(0,Math.min(n,j))],a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);return b.map((_,q)=>.5*(2*b[q]+(c[q]-a[q])*f+(2*a[q]-5*b[q]+4*c[q]-d[q])*f*f+(3*b[q]-a[q]-3*c[q]+d[q])*f*f*f))};'
# name, view, seconds, what to do before, camera at k 0..1 (after the scene has moved on by one step)
SHOTS={'1':[
 ('a_jetty','',4.6,"v.btl.hide(true);window.btl_=1;for(let i=0;i<260;i++)v.ppl.step(.05,{x:0,y:-4.3},'jetty','walk')","v.shotQ(mx(-3.1,-.05,e(k)),-5,0,0);const p=crv([P(-3.4,-6.7,1.30),P(-1.6,-6.1,1.28),P(-.1,-5.2,1.24),P(.03,-3.9,1.2)],e(k));v.pos.set(p[0]/S,-p[2]/S);look(p,L(P(.6,-.5,1.45),P(.35,.2,1.42),e(k)),mx(58,52,k))"),
 ('b_room','',4.4,"v.btl.hide(true);v.parts.snap('entry',false)","v.shotQ(0,3,0,0);look(crv([P(.02,1.02,1.12),P(-.12,1.5,1.12),P(-.62,1.72,1.08),P(-1.0,2.3,1.02)],e(k)),crv([P(.05,4.2,.80),P(.0,4.0,.74),P(.2,3.7,.62),P(.45,3.5,.60)],e(k)),62)"),
 ('c_bath','',3.4,"v.btl.hide(true)","v.shotQ(2.6,.6,0,0);look(L(P(2.22,-.55,1.05),P(2.40,.42,1.02),e(k)),L(P(3.5,.5,.74),P(3.12,1.5,.66),e(k)),58)"),
 ('d_butler','',5.0,"v.btl.hide(false);v.startTour(2.02/14);for(let i=0;i<36;i++)v.step(.05)","window.tk=(window.tk||0);v.step(1/24);"),
 ('e_octo','',3.8,"v.btl.hide(true);if(v.mode==='tour')v.exitTour();v.btl.hide(true)","const q=v.life.six.spots[0].p,yq=-6.02+3*Math.sin(.06*q[0]);v.shotQ(q[0]+.5,yq+.4,0,0);look(L(P(q[0]+.9,q[1]-1.45,-.62),P(q[0]-.15,q[1]-.80,-1.02),e(k)),P(q[0],q[1],-1.75-.52),mx(46,34,e(k)))"),
 ('f_cart','',4.8,"v.btl.hide(true);v.shot(2,-5.6,-1.57,0);v.sitIn();v.blend=null;v.ride.auto=true;for(let i=0;i<150;i++)v.step(.05);v.btl.hide(true)","v.step(1/24);const c=v.ppl.mine;v.yaw=c.yaw+Math.PI+mx(.04,.55,e(k));v.pitch=mx(-.09,-.16,e(k))"),
 ('g_dusk','&view=sunset,honeymoon',4.8,"v.btl.hide(true)","v.shotQ(.2,5.8,3.14,0);look(crv([P(-.55,5.35,1.15),P(-.10,5.75,1.12),P(.35,6.05,1.08)],e(k)),L(P(1.25,6.9,.78),P(1.15,7.6,.86),e(k)),mx(60,54,k))")],
'2':[
 ('a_school','',5.0,"v.btl.hide(true);v.lev='sea';v.dive=true;v.dy=-1.0;v.setDive(true);for(let i=0;i<60;i++)v.step(.05)","under(.8,8.6);look(L([-2.6,-3.30,-9.2],[-1.85,-3.12,-9.75],e(k)),L([1.6,-3.0,-13.4],[2.2,-2.9,-13.2],e(k)),60)"),
 ('b_turtle','',5.2,"v.btl.hide(true);v.lev='sea';v.dive=true;v.dy=-1.0;v.setDive(true);window.T_=v.life.six.M.turt.L;for(let i=0;i<500;i++)v.life.six.step(.05,{position:{x:T_[0].cx,z:T_[0].cz}},true)","under(4,6);const a=T_[0],h=a.yaw,fx=Math.cos(h),fz=-Math.sin(h);window.__tq=window.__tq||[a.x,a.y,a.z,h];const q=window.__tq;q[0]+=(a.x-q[0])*.12;q[1]+=(a.y-q[1])*.12;q[2]+=(a.z-q[2])*.12;const an=q[3]+mx(-1.15,-.35,e(k)),r=mx(2.05,1.75,e(k));look([q[0]+Math.cos(an)*r,q[1]+mx(.10,.28,k),q[2]-Math.sin(an)*r],[q[0]+.10*fx,q[1]-.02,q[2]+.10*fz],52)"),
 ('c_jelly','',4.8,"v.btl.hide(true);v.lev='sea';v.dive=true;v.dy=-1.0;v.setDive(true);window.J_=v.life.six.spots[5].p.map(q=>q*S);for(let i=0;i<200;i++)v.life.six.step(.05,{position:{x:J_[0],z:-J_[1]}},true)","under(4,6);const x=J_[0],z=-J_[1];look(L([x-2.1,-3.65,z+1.9],[x-1.2,-3.55,z+1.35],e(k)),L([x+.2,-2.85,z-.2],[x+.3,-2.75,z-.3],e(k)),50)"),
 ('d_clown','',4.6,"v.btl.hide(true);v.lev='sea';v.dive=true;v.dy=-1.0;v.setDive(true);window.N_=v.life.six.M.anem.L[0];for(let i=0;i<120;i++)v.life.six.step(.05,{position:{x:N_.x,z:N_.z}},true)","under(4,6);look(L([N_.x-1.05,N_.y+.55,N_.z+.95],[N_.x-.62,N_.y+.42,N_.z+.62],e(k)),[N_.x,N_.y+.10,N_.z],44)"),
 ('e_octo','',4.8,"v.btl.hide(true);v.lev='sea';v.dive=true;v.dy=-1.0;v.setDive(true);window.O_=v.life.six.M.octo.L[0];for(let i=0;i<120;i++)v.life.six.step(.05,{position:{x:O_.x,z:O_.z}},true)","under(4,6);look(L([O_.x+1.25,O_.y+.62,O_.z+1.35],[O_.x+.35,O_.y+.52,O_.z+1.25],e(k)),[O_.x-.04,O_.y+.20,O_.z],46)")]}
JS_T="([k,f])=>{%s;%s;%s;%s;v.render();return document.querySelector('canvas').toDataURL('image/jpeg',.94)}"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);cur=None;pg=None
    for name,view,sec,pre,cam in SHOTS[N]:
        if PART and not any(name.startswith(q) for q in PART): continue
        pg=b.new_page(viewport=dict(width=W,height=H));errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto('file:///home/claude/f6/page.html?test'+view);pg.wait_for_function('window.__later===true',timeout=900000);pg.evaluate("()=>{"+E+pre+"}");n=int(sec*FPS);t0=time.time()
        still=N=='1' and name[0] in 'df'
        adv="" if still else "v.G.uTime.value+=1/24;v.ppl.step(1/24,{x:v.pos.x,y:v.pos.y},v.zoneAt(v.pos.x,v.pos.y),'walk')"
        PR=os.environ.get('PROBE')
        for i in ([0,n//2,n-1] if PR else range(n)):
            f=f'{OUT}/{name}_{i:04d}.jpg' if not PR else f'/tmp/pf/{name}_{i:04d}.jpg'
            if os.path.exists(f) and not still and not PR: continue
            if PR and still and i: pg.evaluate('(q)=>{for(let j=0;j<q;j++)__v.step(1/24)}',n//2)
            u=pg.evaluate(JS_T%(E,adv,cam,''),[i/(n-1),i]);open(f,'wb').write(base64.b64decode(u.split(',')[1]))
        print(name,n,'pictures',round((time.time()-t0)/n,2),'s each',errs[:2],flush=True);pg.close()
    b.close();print('FILMDONE')
