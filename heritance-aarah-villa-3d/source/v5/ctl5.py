# all buttons during the visit and while exploring
import sys,time,json
from playwright.sync_api import sync_playwright
touch='touch' in sys.argv;W,H=(390,780) if touch else (1000,640)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);cx=b.new_context(viewport=dict(width=W,height=H),has_touch=touch,is_mobile=touch);pg=cx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:300]));pg.on('console',lambda m:errs.append(m.text[:300]) if m.type=='error' else None)
    pg.goto('file:///home/claude/web/index.html?test');pg.wait_for_function('window.__later===true',timeout=900000)
    pg.evaluate("()=>{__v.Sound.start=()=>{};window.S=s=>{for(let i=0;i<s*30;i++)__v.step(1/30);const v=__v,E=v.escort,V=v.Voice.now;return [v.mode,E.tour.no,E.tour.on,'held '+E.tour.held,V?V.k+' '+V.t.toFixed(1):'-','B',v.btl.x.toFixed(2),v.btl.y.toFixed(2),'G',v.pos.x.toFixed(2),v.pos.y.toFixed(2),v.camera.rotation.y.toFixed(2),'free',E.fr.on,E.fr.act?E.fr.k:'-','|',document.querySelector('#say.on span')?.textContent||'',document.querySelector('#tn').textContent].join(' ')}}")
    S=lambda s:pg.evaluate("s=>S(s)",s)
    clk=(lambda q:pg.tap(q)) if touch else (lambda q:pg.click(q))
    def say(n,r): print(n.ljust(26),r,flush=True)
    clk('#sTour');say('tour',S(6));say('tour +12 (walking)',S(9))
    clk('#bPause');a=S(.1);say('pause',a);say('pause +3',S(3))
    if not touch:
        pg.mouse.move(500,300);pg.mouse.down();pg.mouse.move(640,320,steps=5);pg.mouse.up();say('drag while paused',S(.2))
    clk('#bPause');say('resume +2',S(2));say('resume +5',S(3))
    clk('#bNext');pg.wait_for_timeout(500);say('next',S(1));clk('#bNext');pg.wait_for_timeout(500);say('next',S(3));clk('#bBack');pg.wait_for_timeout(500);say('back',S(3))
    clk('.bVo');say('voice off '+str(pg.evaluate('__v.Voice.on')),S(1));clk('.bVo');say('voice on '+str(pg.evaluate('__v.Voice.on')),S(1))
    pg.evaluate("()=>{document.querySelector('#views .vDusk, #views button').click()}");pg.wait_for_timeout(9000);say('sunset '+json.dumps(pg.evaluate('__v.VIEW')),S(2))
    for k in range(3): clk('#bNext');pg.wait_for_timeout(500);say('next',S(2.5))
    if touch: clk('#bExit')
    else: pg.keyboard.press('w')
    say('leave the visit',S(1));say('+8',S(8))
    # tap on the butler
    q=pg.evaluate("()=>{const v=__v,B=v.btl;v.yaw=Math.atan2(-(B.x-v.pos.x),B.y-v.pos.y);v.pitch=-.1;v.step(.01);const h=B.head.clone().setY(1.2).project(v.camera);return [(h.x*.5+.5)*innerWidth,(.5-h.y*.5)*innerHeight,Math.hypot(B.x-v.pos.x,B.y-v.pos.y)]}");print('butler on screen',q)
    (pg.touchscreen.tap if touch else pg.mouse.click)(q[0],q[1]);say('tap on him',S(1.2));say('+4',S(4));pg.evaluate("document.exitPointerLock?.()")
    # map of places
    n=pg.evaluate("document.querySelectorAll('#places button').length");pg.evaluate("()=>document.querySelector('#bMap').click()")
    for i in range(n): pg.evaluate("i=>document.querySelectorAll('#places button')[i].click()",i);pg.wait_for_timeout(420);t=pg.evaluate("i=>document.querySelectorAll('#places button')[i].textContent",i);say('place '+t,S(5))
    # points of interest
    for i in (1,9,12): pg.evaluate("i=>document.querySelectorAll('#hs .h, .h')[i].click()",i);say('point '+pg.evaluate("document.querySelector('#info')?.textContent?.slice(0,30)||''"),S(4))
    # sea and back
    pg.evaluate("()=>{const v=__v;v.shotQ(4.4,6.4,0,0);v.walkIn()}");say('into the sea',S(9));say('+6',S(6));pg.evaluate("__v.leaveSea()");pg.wait_for_timeout(700);say('out again',S(6));say('+5',S(5))
    pg.evaluate("()=>{const v=__v;v.shotQ(.2,4.7,3.1,-.6);v.use(v.parts.by.glass)}");say('glass floor',S(4));say('+4',S(4))
    pg.evaluate("()=>document.querySelector('#bReset').click()");pg.wait_for_timeout(400);say('start again',S(4))
    pg.evaluate("()=>document.querySelector('#brand').click()");pg.wait_for_timeout(300);say('home',S(2))
    pg.evaluate("()=>document.querySelector('#sWalk').click()");say('explore',S(5));pg.evaluate("()=>document.querySelector('#bTour').click()");pg.wait_for_timeout(500);say('tour from walking',S(6))
    print('errors',errs[:8]);b.close()
