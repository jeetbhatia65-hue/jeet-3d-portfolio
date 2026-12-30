# the complete visit, measured 60 times a second: arms, wrists, speed of the hands, and distance of his body to walls, furniture and doors
import sys,json
from playwright.sync_api import sync_playwright
ex=sys.argv[1] if len(sys.argv)>1 else '';stops=sys.argv[2] if len(sys.argv)>2 else '0-99'
JS=r"""([s0,s1,rate])=>{const v=__v,S=1.33,B=v.btl,E=v.escort,CB=v.CB,P=v.parts.P;v.Sound.start=()=>{};
 const H=[2,2,2,2,2,2,2,2,2,2,2,2,2,2,-1,-2,.74,.56,.62,.42,.42,.45,.36,.40,.50,2,.62,2,2,2,2,2,.45,.35,.40,2,2,2,2,.76,.76,.76,.76,2,2,2,.42,.55,.62,.62,.34,.34,.36,.6,2,2,2,2,2,.50,.50,.50,.50,.50];
 const box=[];CB.forEach((c,i)=>{if(H[i]===-1){box.push([-1.65,-1.19,.4,1.0,0,1.7,'cupboard']);box.push([-1.19,-.41,.4,.965,0,.655,'bar'])}else if(H[i]===-2){box.push([1.0,1.86,.4,1.0,0,1.7,'wardrobe']);box.push([.58,.62,.4,1.0,0,1.7,'wardrobe side'])}else box.push([c[0],c[1],c[2],c[3],0,H[i]??2,'#'+i])});box.push([1.10,1.74,4.02,4.66,.58,1.0,'tv?']);box.pop();
 const LF=['entry','shdoor','wcdoor','d1','d2','d3','fridge','dL','deckL','deckR','side','mirr','bdoor'];
 const pts=[[5,.10,'head',.08],[3,.15,'chest',0],[2,.135,'belly',0],[0,.13,'hips',0],[7,.062,'L shoulder',0],[11,.062,'R shoulder',0],[8,.046,'L elbow',0],[12,.046,'R elbow',0],[9,.035,'L wrist',0],[13,.035,'R wrist',0],[29,.012,'L finger',0],[44,.012,'R finger',0],[15,.062,'L knee',0],[19,.062,'R knee',0],[16,.045,'L foot',0],[20,.045,'R foot',0],[17,.035,'L toe',0],[21,.035,'R toe',0]];
 const out={pen:{},arm:{},time:[],miss:{},spd:{},line:[]};const V3=v.camera.position.constructor,q=new V3();let T=0,last=-1,ph=[null,null],pv=[null,null];E.rate=rate;
 v.startTour(0);if(s0>0)E.tour.start(s0);const Q=(q,x,y,z)=>{const a=q[0],b=q[1],c=q[2],w=q[3],tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x);return[x+w*tx+b*tz-c*ty,y+w*ty+c*tx-a*tz,z+w*tz+a*ty-b*tx]};
 const dt=1/60;let ln='';for(let n=0;n<60*420;n++){v.step(dt);T+=dt;const no=E.tour.no;if(v.mode!=='tour'||no>s1)break;const st=E.tour.stops[no];if(!st)break;const id=st.id;if(no!==last){out.time.push([id,+T.toFixed(1)]);last=no}
  const J=B.body.P,W=B.body.W,vo=v.Voice.now,tag=()=>id+'@'+T.toFixed(1)+(vo?' '+vo.k+' '+vo.t.toFixed(1):'');if(vo&&vo.k!==ln){ln=vo.k}
  for(const[j,r,nm,up]of pts){const x=J[j*3]/S,y=-J[j*3+2]/S,z=(J[j*3+1]+up)/S,R=r/S;let m=9,w='';for(const b of box){const dx=Math.max(b[0]-x,0,x-b[1]),dy=Math.max(b[2]-y,0,y-b[3]),dz=Math.max(b[4]-z,0,z-b[5]);let d=Math.hypot(dx,dy,dz);if(d===0)d=-Math.min(x-b[0],b[1]-x,y-b[2],b[3]-y,b[5]-z);if(d-R<m){m=d-R;w=b[6]}}
   for(const l of LF){const p=P[l];if(!p||p.box.isEmpty())continue;q.set(J[j*3],J[j*3+1]+up,J[j*3+2]).applyMatrix4(p.m.clone().invert());const b=p.box,dx=Math.max(b.min.x-q.x,0,q.x-b.max.x),dy=Math.max(b.min.y-q.y,0,q.y-b.max.y),dz=Math.max(b.min.z-q.z,0,q.z-b.max.z);let d=Math.hypot(dx,dy,dz)/S;if(d===0)d=-.02;if(d-R<m){m=d-R;w=l}}
   if(m<-.004){const k=id+' '+nm+' '+w,o=out.pen[k];if(!o||m<o[0])out.pen[k]=[+(m*S*100).toFixed(1),tag(),(o?o[2]:0)+1];else o[2]++}}
  for(const a of B.arm){const s=a.s,nm=s?'R':'L',u=a.u*3,f=a.f*3,h=a.h*3,c=[-W[12],-W[13],-W[14],W[15]],up=Q(c,J[f]-J[u],J[f+1]-J[u+1],J[f+2]-J[u+2]),lo=Q(c,J[h]-J[f],J[h+1]-J[f+1],J[h+2]-J[f+2]),hd=Q(c,J[h]-J[u],J[h+1]-J[u+1],J[h+2]-J[u+2]);const lu=Math.hypot(...up),ll=Math.hypot(...lo),fl=Math.acos(Math.max(-1,Math.min(1,(up[0]*lo[0]+up[1]*lo[1]+up[2]*lo[2])/lu/ll)))*57.3;
   const k3=a.k0+6,wr=[J[k3*3]-J[h],J[k3*3+1]-J[h+1],J[k3*3+2]-J[h+2]],fw=[J[h]-J[f],J[h+1]-J[f+1],J[h+2]-J[f+2]],wb=Math.acos(Math.max(-1,Math.min(1,(wr[0]*fw[0]+wr[1]*fw[1]+wr[2]*fw[2])/Math.hypot(...wr)/Math.hypot(...fw))))*57.3;
   const o=out.arm[nm]||=(out.arm[nm]={back:[9,''],elbowBack:[9,''],flex:[0,''],wrist:[0,''],out:[0,'']});
   if(a.act>.5){if(hd[2]<o.back[0])o.back=[+hd[2].toFixed(3),tag()];if(up[2]<o.elbowBack[0])o.elbowBack=[+up[2].toFixed(3),tag()];if(fl>o.flex[0])o.flex=[+fl.toFixed(0),tag()];if(wb>o.wrist[0])o.wrist=[+wb.toFixed(0),tag()];const az=Math.atan2(hd[0]*(s?-1:1),hd[2])*57.3;if(az>o.out[0])o.out=[+az.toFixed(0),tag()]}
   if(a.kind==='touch'&&a.top.x>=1&&a.miss>.006){const k=id+' '+nm,z=out.miss[k];if(!z||a.miss>z[0])out.miss[k]=[+(a.miss*100).toFixed(1),tag()]}
   const pw=[J[h]-B.w.x,J[h+1],J[h+2]-B.w.z];if(ph[s]&&!B.w.on){const sp=Math.hypot(pw[0]-ph[s][0],pw[1]-ph[s][1],pw[2]-ph[s][2])/dt,z=out.spd[nm+' '+id];if(!z||sp>z[0])out.spd[nm+' '+id]=[+sp.toFixed(2),tag()]}ph[s]=pw}}
 out.total=+T.toFixed(1);out.end=v.mode;return out}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);pg=b.new_page(viewport=dict(width=64,height=48));errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/web/index.html?test'+ex);pg.wait_for_function('window.__later===true',timeout=900000);a,z=(stops.split('-')+[stops])[:2]
    r=pg.evaluate(JS,[int(a),int(z),float(sys.argv[3]) if len(sys.argv)>3 else 1]);b.close()
print('stops',r['time'],'total',r['total'],r['end']);print('-- into walls, furniture, doors (cm, when, frames)')
for k,o in sorted(r['pen'].items(),key=lambda q:q[1][0]): print('  ',k.ljust(34),o)
print('-- arms');[print('  ',k,o) for k,o in r['arm'].items()];print('-- hand short of the handle (cm)',r['miss']);print('-- fastest hand, m/s');print('  ',sorted(r['spd'].items(),key=lambda q:-q[1][0])[:10]);print('errors',errs[:4])
