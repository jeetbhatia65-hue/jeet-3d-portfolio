import * as THREE from 'three';
import {loadFlat,ROOMS,SIDES,Shared as G,V} from './flat.js';
import {Nav,Controls} from './walk.js';
import {UI} from './ui.js';
import {Sound} from './sound.js';
import {makeTour} from './tour.js';
import {makeMeasure} from './measure.js';
import {makeWater} from './water.js';

const Q=new URLSearchParams(location.search),TEST=Q.has('test'),BASE='assets/';
const touch=matchMedia('(pointer:coarse)').matches||Q.has('touch'),small=touch&&Math.min(screen.width,screen.height)<800||Q.has('small');
let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:TEST,stencil:false,alpha:false})}catch(e){UI.fail('This walkthrough needs WebGL 2, which this browser does not offer. Please open it in Chrome, Edge or Safari.');throw e}
renderer.toneMapping=THREE.NoToneMapping;renderer.outputColorSpace=THREE.LinearSRGBColorSpace;renderer.info.autoReset=false;renderer.autoClear=true;renderer.setClearColor(0x0b0a09,1);
document.getElementById('view').appendChild(renderer.domElement);
const gl=renderer.getContext(),HALF=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));
const gpu=(()=>{try{const x=gl.getExtension('WEBGL_debug_renderer_info');return x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):''}catch{return''}})();
const weak=/Mali-(G5|G3|T)|Adreno.{0,6} [3-5]\d\d|PowerVR|SwiftShader|llvmpipe/i.test(gpu)&&!Q.has('fine');
const scene=new THREE.Scene();scene.matrixWorldAutoUpdate=false;const cam=new THREE.PerspectiveCamera(66,1,.045,140);const EYE=1.56;
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();UI.fail('The graphics memory ran out. Please reload the page.')});

const F=await loadFlat({renderer,base:BASE,small,weak,progress:p=>UI.progress(p*.94)}).catch(e=>{UI.fail('A part of the flat did not load. Please check the connection and reload.');throw e});
const nav=new Nav(await (await fetch(BASE+'nav.json')).json());scene.add(F.root,F.out);scene.updateMatrixWorld(true);
const pos={x:9.75,y:4.02},ctl=new Controls(renderer.domElement,{fov:()=>cam.fov,manual:()=>{walk=null;tour.stop(true)},look:()=>{if(tour.on)tour.look();if(walk)walk.free=true},tap,key,zoom:k=>{fovT=Math.max(38,Math.min(78,fovT*k))},touch:()=>Sound.start(),hover});
let fovT=66,walk=null,cur='L',tod=0,todT=0,ac=0,evm=1,first=true;
const RT=Object.values(ROOMS);

/* ------------------------------------------------------------ light */
const DAY={dk:[1,1,1],sun:[1.40,1.32,1.20],out:[4,4,4]},EVE={dk:[.102,.102,.127],sun:[0,0,0],out:[.75,.75,.75]}; // in the evening the lamps' maps hold the last light of the sky too
const LAMP=[.86,1.0,1.62];                    // lamps as a camera set for indoor light sees them: warm, not orange
const lum=a=>(a[0]+a[1]+a[2])/3;
const sc={in:.17,out:1},wb=[1,1,1];
const side=(k,x)=>k==='F'||k==='U'?2:k==='R'?-1:x>8?1:0;                // which of the two views outside: on a balcony only its own
const outK=(out,a)=>out?(tod?.62*Math.pow(a/.1365,.45):Math.pow(a/.806,.25)):tod?.55*a/.105:Math.pow(a/.62,.60); // how bright the view outside is shown to an eye that is used to this room
function light(dt){
  const T=tod?EVE:DAY,k=first?1:1-Math.exp(-dt*3.2);
  for(const r of RT){r.lamp+=(r.lampT-r.lamp)*(first?1:1-Math.exp(-dt*9));r.d=tod?1-r.lamp:1;r.A=r.avg[0]*lum(T.dk)*r.d+r.avg[1]*r.lamp+1e-4}
  const c=ROOMS[cur],A=c.A;ac=first?A:Math.exp(Math.log(ac)+(Math.log(A)-Math.log(ac))*k);
  const sun=c.out?1:sc.in;
  for(const r of RT){const g=Math.max(.06,Math.min(2.6,r.out&&!c.out?(tod?.80*ac/r.A:Math.pow(ac/r.A,.70)):Math.pow(ac/r.A,.40)));r.g+=(g-r.g)*k;if(first)r.g=g;
    r.uDK.value.set(T.dk[0]*r.g*r.d,T.dk[1]*r.g*r.d,T.dk[2]*r.g*r.d);r.uEK.value.set(LAMP[0]*r.lamp*r.g,LAMP[1]*r.lamp*r.g,LAMP[2]*r.lamp*r.g);r.uRef.value=r.A*r.g*.75;r.uEnvK.value=r.g;
    for(const n of['curtain','sheer','leaf','leafcut','shade']){const u=r['gl_'+n];if(!u)continue;const q=n==='curtain'?.35:n==='sheer'?1.7:.55,d=n==='shade'?0:(r.out?.9:1)*q*r.avg[0]*r.g,l=n==='shade'?.055*r.lamp*r.g:0;u.value.set(T.dk[0]*d+l*1.05,T.dk[1]*d+l*.80,T.dk[2]*d+l*.52)}}
  const og=outK(c.out,ac);sc.o=first?og:sc.o+(og-sc.o)*k;
  F.out.material.uniforms.uOK.value.set(T.out[0]*sc.o,T.out[1]*sc.o,T.out[2]*sc.o);
  sc.s=first?sun:(sc.s+(sun-sc.s)*k);G.uSunC.value.set(T.sun[0]*sc.s,T.sun[1]*sc.s,T.sun[2]*sc.s);
  G.uEV.value=(c.out?(tod?.155:.25):.33)/(ac*.80)*Math.pow(ac/.05,.10)*evm*(tod&&!c.out?.50+.50*c.lamp:1);
  // the eye gets used to the colour of the light, but not completely
  const D=c.avg[2],E=c.avg[3],a=[0,1,2].map(i=>D[i]*c.avg[0]*T.dk[i]*c.d+E[i]*LAMP[i]*c.avg[1]*c.lamp),m=(a[0]+a[1]+a[2])/3,wk=tod?.60:.55,w=a.map(v=>Math.pow(m/v,wk)),wl=.2126*w[0]+.7152*w[1]+.0722*w[2],W=tod?[1.03,1,.96]:[1.02,1,.985];for(let i=0;i<3;i++){const q=w[i]/wl*W[i];wb[i]=first?q:wb[i]+(q-wb[i])*k}G.uWB.value.set(...wb);
  for(const e of F.ems){const on=/^(led|panelled|bulb|opal|flame)$/.test(e.n)?e.R.lamp:1,q=e.R.g*e.R.avg[1]*(e.n==='led'||e.n==='panelled'?26:e.n==='bulb'||e.n==='flame'?20:15);
    e.u.uOff.value=/^(led|panelled|bulb|opal|flame)$/.test(e.n)?1-on:0;e.u.uK.value=/^(led|panelled|bulb|opal|flame)$/.test(e.n)?(on*e.k*Math.max(q,.10/G.uEV.value*on)+ac*.9*(1-on)):e.k*(tod?.55:.9)/G.uEV.value*(e.n==='tvscreen'?(tvOn?.92:.012):1)}
  for(const g of F.gls){const a=g.R.A*g.R.g*.5;g.u.uTintG.value.set(g.t[0]*a,g.t[1]*a,g.t[2]*a);g.u.uK.value=g.u.uK.k0??=g.u.uK.value;g.u.uK.value=g.u.uK.k0*g.R.g}
  first=false}
let tvOn=true;
/* ------------------------------------------------------------ what can be seen from here */
const EDGE=[['L','P'],['L','K'],['L','F'],['K','U'],['K','F'],['A','U'],['M','R'],['S','R'],['L','A','bed3'],['L','H','main'],['P','M','mas'],['P','S','bed2'],['P','T1','t1'],['S','T2','t2'],['M','T3','t3']];
function seen(k){ // rooms in sight: through open doors and glass, not through shut doors
  const S=new Set([k]),q=[k],may=nav.see[k]||[];while(q.length){const a=q.pop();for(const[x,y,d]of EDGE){const b=x===a?y:y===a?x:null;if(!b||S.has(b)||(d&&F.MV[d].t<.002&&F.MV[d].to<.5))continue;S.add(b);q.push(b)}}
  for(const r of S)if(r!==k&&!may.includes(r))S.delete(r);return S}
let shown='';function show(k){const S=seen(k),id=[...S].sort().join();if(shown===id)return S;shown=id;for(const r of RT){const v=S.has(r.k);for(const m of r.meshes)m.visible=v}for(const d in F.doorMeshes){const v=S.has(SIDES[d][0])||S.has(SIDES[d][1]);for(const m of F.doorMeshes[d])m.visible=v}return S}
/* ------------------------------------------------------------ reflections of each room, taken once and again when the light changes */
const PR=small?128:256;const cubes={},queue=[];const cc=new THREE.CubeCamera(.05,120,null);cc.coordinateSystem=renderer.coordinateSystem;cc.updateCoordinateSystem();
function probe(k,face=-1){const r=ROOMS[k];let t=cubes[k];if(!t)t=cubes[k]=new THREE.WebGLCubeRenderTarget(PR,{type:HALF?THREE.HalfFloatType:THREE.UnsignedByteType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,colorSpace:THREE.NoColorSpace});
  const lin=G.uLin.value,pk=G.uPlK.value,T=tod?EVE:DAY;G.uLin.value=1;G.uPlK.value=0;show(k);const sv=RT.map(q=>[q.uDK.value.clone(),q.uEK.value.clone(),q.uEnvK.value]),so=F.out.material.uniforms.uOK.value.clone(),ss=G.uSunC.value.clone();
  for(const q of RT){const g=q.k===k?1:Math.min(1.6,Math.pow(r.A/q.A,.30));{const d=tod?1-q.lampT:1;q.uDK.value.set(T.dk[0]*g*d,T.dk[1]*g*d,T.dk[2]*g*d)}q.uEK.value.set(LAMP[0]*q.lampT*g,LAMP[1]*q.lampT*g,LAMP[2]*q.lampT*g);q.uEnvK.value=g}
  const o=r.out?outK(1,r.A):tod?2.2*outK(0,r.A):.30;F.out.material.uniforms.uOK.value.set(T.out[0]*o,T.out[1]*o,T.out[2]*o);G.uSunC.value.multiplyScalar(0).add(new THREE.Vector3(...T.sun).multiplyScalar(r.out?1:.20));
  const pick=F.out.material.uniforms.uPick,pv=pick.value;pick.value=side(k,r.p[0]);const ek=F.ems.map(e=>{const v=e.u.uK.value;if(/^(led|panelled|bulb|opal|flame)$/.test(e.n))e.u.uK.value=e.R.lampT*e.k*e.R.avg[1]*18;else e.u.uK.value=e.k*r.A*1.2*(e.n==='tvscreen'&&!tvOn?.02:1);return v});
  const env=r.env.value;r.env.value=env===t.texture?dark:env||dark;cc.position.copy(r.pos);cc.updateMatrixWorld(true);for(let i=face<0?0:face;i<(face<0?6:face+1);i++){t.texture.generateMipmaps=i===5;renderer.setRenderTarget(t,i);renderer.clear();renderer.render(scene,cc.children[i])}renderer.setRenderTarget(null);r.env.value=face>=0&&face<5&&!t.done?env||dark:t.texture;if(face<0||face===5)t.done=true;
  F.ems.forEach((e,i)=>e.u.uK.value=ek[i]);pick.value=pv;RT.forEach((q,i)=>{q.uDK.value.copy(sv[i][0]);q.uEK.value.copy(sv[i][1]);q.uEnvK.value=sv[i][2]});F.out.material.uniforms.uOK.value.copy(so);G.uSunC.value.copy(ss);G.uLin.value=lin;G.uPlK.value=pk;show(cur)}
const dark=(()=>{const c=[0,0,0,0,0,0].map(()=>{const d=document.createElement('canvas');d.width=d.height=2;return d}),t=new THREE.CubeTexture(c);t.colorSpace=THREE.NoColorSpace;t.needsUpdate=true;return t})();
for(const r of RT)r.env.value=dark;
const ask=(...k)=>{for(const q of k){const i=queue.findIndex(o=>o.k===q);if(i>=0){if(queue[i].f)queue[i].f=0}else queue.push({k:q,f:0})}};
function work(){if(!queue.length)return;const S=seen(cur);let i=queue.findIndex(o=>o.f>0);if(i<0)i=queue.findIndex(o=>o.k===cur);if(i<0)i=queue.findIndex(o=>S.has(o.k));if(i<0)i=0;const o=queue[i];probe(o.k,o.f);if(++o.f>5)queue.splice(i,1)}
/* ------------------------------------------------------------ floor mirror and wall mirrors */
let fine=!small&&!weak&&HALF?2:HALF&&!weak?1:0;if(Q.has('q'))fine=+Q.get('q');
const rtOpt={type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:true,colorSpace:THREE.NoColorSpace};
const fr=new THREE.WebGLRenderTarget(4,4,{...rtOpt,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),mr=new THREE.WebGLRenderTarget(4,4,{...rtOpt,samples:small?0:2});G.uPl.value=fr.texture;for(const m of F.mirrors)m.u.uPl.value=mr.texture;
const vc=new THREE.PerspectiveCamera(),B=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),t1=new THREE.Vector3(),t2=new THREE.Vector3(),t3=new THREE.Vector3(),pl=new THREE.Plane(),cp=new THREE.Vector4(),q4=new THREE.Vector4();
function reflect(n,p,mat,clip){
  const e=cam.position;t1.copy(e).sub(p);const d=t1.dot(n);vc.position.copy(e).addScaledVector(n,-2*d);
  t2.set(0,0,-1).applyQuaternion(cam.quaternion);t2.reflect(n).add(vc.position);t3.set(0,1,0).applyQuaternion(cam.quaternion).reflect(n);vc.up.copy(t3);vc.lookAt(t2);vc.near=cam.near;vc.far=cam.far;vc.updateMatrixWorld();vc.matrixWorldInverse.copy(vc.matrixWorld).invert();vc.projectionMatrix.copy(cam.projectionMatrix);
  mat.copy(B).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
  if(clip){pl.setFromNormalAndCoplanarPoint(n,p).applyMatrix4(vc.matrixWorldInverse);cp.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);const M=vc.projectionMatrix.elements;q4.x=(Math.sign(cp.x)+M[8])/M[0];q4.y=(Math.sign(cp.y)+M[9])/M[5];q4.z=-1;q4.w=(1+M[10])/M[14];cp.multiplyScalar(2/cp.dot(q4));M[2]=cp.x;M[6]=cp.y;M[10]=cp.z+1-.0015;M[14]=cp.w}
  vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert()}
const blank=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);blank.needsUpdate=true;
const UP=new THREE.Vector3(0,1,0),O0=new THREE.Vector3(),fru=new THREE.Frustum(),pm=new THREE.Matrix4(),sph=new THREE.Sphere();
function shot(rt){const l=G.uLin.value;G.uLin.value=1;G.uPl.value=blank;for(const m of F.mirrors)m.u.uPl.value=blank;renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,vc);renderer.setRenderTarget(null);G.uLin.value=l;G.uPl.value=fr.texture;for(const m of F.mirrors)m.u.uPl.value=mr.texture}
function mirrors(){
  pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fru.setFromProjectionMatrix(pm);let b=null,bd=1e9;const S=seen(cur);
  for(const m of F.mirrors){m.u.uPlK.value=0;if(!S.has(m.r))continue;t1.copy(cam.position).sub(m.p);if(t1.dot(m.n)<.02)continue;sph.center.copy(m.c);sph.radius=m.m.geometry.boundingSphere.radius;if(!fru.intersectsSphere(sph))continue;const d=m.c.distanceTo(cam.position)/(m.r===cur?1.8:1);if(d<bd&&d<6){bd=d;b=m}}
  if(b&&fine>0){reflect(b.n,b.p,b.u.uPM.value,true);b.m.visible=false;const k=G.uPlK.value;G.uPlK.value=0;shot(mr);G.uPlK.value=k;b.m.visible=true;b.u.uPlK.value=1}
  if(fine>1){G.uPlK.value=0;reflect(UP,O0,G.uPM.value,false);shot(fr);G.uPlK.value=1}else G.uPlK.value=0}
/* ------------------------------------------------------------ size and speed */
let W=0,H=0,pr=1,slow=0,fast=0,prMax=1,ftime=16;function size(){W=innerWidth;H=innerHeight;prMax=Math.min(devicePixelRatio||1,small?2:2);if(TEST)prMax=+(Q.get('dpr')||1);pr=Math.min(pr||1,prMax);if(!size.i){pr=small?Math.min(1.5,prMax):Math.min(1.75,prMax);size.i=1}
  renderer.setPixelRatio(pr);renderer.setSize(W,H);G.uRes.value.set(W*pr,H*pr);cam.aspect=W/H;fovT=W<H?74:66;cam.fov=fovT;cam.updateProjectionMatrix();const a=Math.round(W*pr*.5),b=Math.round(H*pr*.5);fr.setSize(a,b);mr.setSize(Math.round(W*pr*.72),Math.round(H*pr*.72));UI.size?.()}
addEventListener('resize',()=>{clearTimeout(size.t);size.t=setTimeout(size,80)});
const lock={};let lastUp=null; // keeps the picture as fine as the device can carry at an even pace
function governor(ms){if(TEST||document.hidden||queue.length||ms>400)return;ftime+=(Math.min(ms,120)-ftime)*.07;const now=performance.now();
  if(ftime>25){fast=0;if(++slow>45){slow=0;if(lastUp&&now-lastUp.t<9000){if(lastUp.k==='fine'){fine=1;lock.fine=1}else{pr=lastUp.v;lock.pr=1;apply()}lastUp=null}else if(fine>1){fine=1;lock.fine=1}else if(pr>.82){pr=Math.max(.8,pr*.85);lock.pr=1;apply()}else if(fine>0)fine=0}}
  else{slow=Math.max(0,slow-1);if(ftime<17.8){if(++fast>260){fast=0;if(!lock.fine&&fine===1&&!weak){lastUp={k:'fine',t:now};fine=2}else if(!lock.pr&&pr<prMax-.02){lastUp={k:'pr',v:pr,t:now};pr=Math.min(prMax,pr*1.12);apply()}}}else fast=Math.max(0,fast-2)}}
function apply(){renderer.setPixelRatio(pr);renderer.setSize(W,H);G.uRes.value.set(W*pr,H*pr);const a=Math.round(W*pr*.5),b=Math.round(H*pr*.5);fr.setSize(a,b);mr.setSize(Math.round(W*pr*.72),Math.round(H*pr*.72))}
/* ------------------------------------------------------------ doors, fans, taps */
const MV=F.MV,DOORS=Object.values(MV).filter(m=>m.kind!=='spin');
for(const m of DOORS){const w=m.kind==='slide'?null:m;if(w){const a=(m.a0)*Math.PI/180;m.c=[m.at[0]+Math.cos(a)*m.L/2,m.at[1]+Math.sin(a)*m.L/2]}m.near=false}
const swing=(m,to,by)=>{if(m.to===to)return;m.to=to;if(!TEST)Sound.play(m.kind==='slide'?'slide':'door',to>0,.8)};
function doors(dt){const hx=Math.cos(ctl.yaw),hy=Math.sin(ctl.yaw);for(const m of DOORS){const ex=m.c[0]-pos.x,ey=m.c[1]-pos.y,d=Math.hypot(ex,ey),a=!m.held&&(d<.5||d<1.18&&(ex*hx+ey*hy)/d>.62);   // only the door one is heading for
    if(a&&!m.near){m.near=true;if(m.to<.5)swing(m,1)}if(d>1.5){m.near=false;m.held=false}
    if(m.t!==m.to){const s=dt/(m.kind==='slide'?.95:.85);m.t=m.to>m.t?Math.min(m.to,m.t+s):Math.max(m.to,m.t-s);F.place(m)}}
  for(const k in MV){const m=MV[k];if(m.kind!=='spin')continue;const R=ROOMS[m.room];m.w=(m.w??0)+((m.off?0:9.5)-(m.w??0))*(1-Math.exp(-dt*.9));m.o.rotation.z-=m.w*dt;if(m.o.children[0]?.visible)m.o.updateMatrixWorld(true)}}
/* ------------------------------------------------------------ tapping things */
const ray=new THREE.Raycaster(),nd=new THREE.Vector2(),inv=new THREE.Matrix4(),lo=new THREE.Vector3(),ld=new THREE.Vector3();
const water=makeWater({root:F.root,G,Sound,cam});
const SPOT=[ // plan position, size of the target, what happens
 ...[['L',9.40,2.02,1.22],['L',11.24,3.42,1.20],['P',5.62,2.02,1.22],['K',14.75,4.54,1.22],['A',11.95,.03,.95],['A',12.16,3.28,1.20],['M',2.07,.03,.90],['M',3.90,3.38,1.20],['S',4.05,3.52,1.20],['S',3.40,6.60,.90]].map(([r,x,y,z])=>({r,p:[x,y,z],s:.13,t:'Lights',f:()=>lamps(r)})),
 {r:'L',p:[12.86,3.47,1.35],s:.55,t:'Television',f:()=>UI.toggle('chat')},{r:'M',p:[2.97,3.34,1.41],s:.46,t:'Television',f:()=>UI.toggle('chat')},
 ...['L','M','S','A'].map(r=>({r,p:[MV['fan'+r].at[0],MV['fan'+r].at[1],MV['fan'+r].at[2]],s:.55,t:'Fan',f:()=>{MV['fan'+r].off=!MV['fan'+r].off;Sound.click()}})),
 ...water.spots];
function rayAt(x,y){nd.set(x/W*2-1,1-y/H*2);ray.setFromCamera(nd,cam);return ray.ray}
function pickAt(x,y){const r=rayAt(x,y),S=seen(cur);let best=null,bd=4.6;
  for(const m of DOORS){if(!S.has(SIDES[m.k][0])&&!S.has(SIDES[m.k][1]))continue;const D=Math.hypot(pos.x-m.c[0],pos.y-m.c[1]);if(D>4.4)continue;const e=m.o;inv.copy(e.matrixWorld).invert();lo.copy(r.origin).applyMatrix4(inv);ld.copy(r.direction).transformDirection(inv);let b0,b1;if(m.kind==='slide'){b0=[14.16,4.94,0];b1=[14.24,5.62,2.15]}else{b0=[0,-.05,0];b1=[m.L,.05,m.h]}
    let a=-1e9,b=1e9;for(let i=0;i<3;i++){const o=lo.getComponent(i),d=ld.getComponent(i)||1e-9,u=(b0[i]-o)/d,v=(b1[i]-o)/d;a=Math.max(a,Math.min(u,v));b=Math.min(b,Math.max(u,v))}
    if(b>Math.max(a,0)&&a<bd){best={t:m.to>.5?'Close door':'Open door',f:()=>{const to=m.to>.5?0:1;m.held=true;swing(m,to)}};bd=Math.max(a,0)}}
  let score=1;for(const s of SPOT){if(!S.has(s.r))continue;t1.copy(V(...s.p)).sub(r.origin);const a=t1.dot(r.direction);if(a<.2||a>4.6)continue;const d=Math.sqrt(Math.max(0,t1.lengthSq()-a*a))/Math.max(s.s,a*.030);if(d<score&&a<bd+.1&&(s.r===cur||nav.sight(pos.x,pos.y,s.p[0],s.p[1]))){best=s;score=d}}
  return best}
function tap(x,y){Sound.start();if(UI.closeAll())return;const h=pickAt(x,y);if(h){h.f();return}
  const r=rayAt(x,y);if(r.direction.y>-.03)return;const d=-r.origin.y/r.direction.y,px=r.origin.x+r.direction.x*d,py=-(r.origin.z+r.direction.z*d);if(d>14)return;let g=[px,py];if(!nav.sight(pos.x,pos.y,px,py)){let k=1;while(k>.1&&!nav.sight(pos.x,pos.y,pos.x+(px-pos.x)*k,pos.y+(py-pos.y)*k))k-=.05;g=[pos.x+(px-pos.x)*(k-.06),pos.y+(py-pos.y)*(k-.06)]}
  tour.stop(true);go(...g,null);UI.mark(x,y)}
let hovT=0;function hover(x,y){if(touch||performance.now()-hovT<70)return;hovT=performance.now();const h=pickAt(x,y);renderer.domElement.style.cursor=h?'pointer':'grab'}
function go(x,y,yaw,sp=1.35){const p=nav.path(pos.x,pos.y,x,y);if(!p||p.length<2)return false;walk={p,i:1,yaw,sp,v:0};return true}
async function lamps(r,on){const R=ROOMS[r],v=on??(R.lampT<.5);if(v)await F.lamps();R.lampT=v?1:0;Sound.click();ask(r,...[...seen(r)].slice(0,3));UI.lamp(cur,ROOMS[cur].lampT>.5)}
function allLamps(on){for(const r of RT)r.lampT=on||r.k==='H'?1:0}
function key(e){const c=e.key.toLowerCase();if(c==='l')lamps(cur);else if(c==='n')evening(!todT);else if(c==='m')UI.toggle('plan');else if(c==='t')tour.on?tour.stop():tour.start();else if(c==='r')measure.toggle();else if(c==='escape')UI.closeAll()}
/* ------------------------------------------------------------ day and evening */
let evePics=null;async function evening(v){todT=v?1:0;UI.tod(!!v);if(v&&!evePics){UI.busy(true);evePics=Promise.all([F.tex('out_front_eve',{out:1}),F.tex('out_rear_eve',{out:1}),F.lamps()]);await evePics;UI.busy(false)}if(evePics)await evePics;
  if(tod===todT)return;UI.fade(()=>{tod=todT;allLamps(!!tod);const u=F.out.material.uniforms;u.uF.value=F.TEX[tod?'out_front_eve':'out_front_day'];u.uR.value=F.TEX[tod?'out_rear_eve':'out_rear_day'];first=true;light(0);Sound.eve(!!tod);queue.length=0;for(const r of near())probe(r);ask(...Object.keys(ROOMS));UI.lamp(cur,ROOMS[cur].lampT>.5)})}
const near=()=>[...seen(cur)].slice(0,small?3:5);
/* ------------------------------------------------------------ jump to a room */
const tall=()=>innerWidth<innerHeight;                      // upright screens see a narrower slice: a fourth number turns them to the best part
const START={L:[9.75,4.02,19,31],P:[7.3,2.75,180],K:[14.95,3.72,-66],A:[11.9,2.75,-48,-57],M:[4.35,2.75,-140,-125],S:[4.5,3.95,140],T1:[6.62,4.05,52],T2:[4.85,5.0,25],T3:[1.60,1.05,205],F:[14.75,5.35,8],U:[15.0,1.0,-55],R:[1.35,2.85,120],H:[8.62,1.0,90]};
function jump(k){const s=START[k];tour.stop(true);walk=null;UI.fade(()=>{const n=nav.near(s[0],s[1],1.5)||s;pos.x=n[0];pos.y=n[1];ctl.set((tall()?s[3]??s[2]:s[2])*Math.PI/180,-.07);for(const m of DOORS){const d=Math.hypot(pos.x-m.c[0],pos.y-m.c[1]);if(d<1.3){m.near=true;m.to=m.t=1;F.place(m)}}cur=nav.room(pos.x,pos.y)||cur;UI.room(cur);UI.lamp(cur,ROOMS[cur].lampT>.5);Sound.zone(ROOMS[cur].out,cur);first=true})}
const api={pos,ctl,nav,go,jump,lamps,allLamps,evening,swing,MV,ROOMS,cam,V,EYE,get cur(){return cur},get tod(){return tod},get todT(){return todT},get walking(){return !!walk},stopWalk(){walk=null},setFov(v){fovT=v},water,get tvOn(){return tvOn},tv(v){tvOn=v;ask('L','M')},small,touch};
const measure=makeMeasure({scene,G,api,UI});const tour=makeTour({api,UI,Sound,base:BASE});
UI.init({api,tour,measure,Sound,rooms:ROOMS,J:F.J});
/* ------------------------------------------------------------ every frame */
let last=performance.now(),bob=0,frames=0;
function step(dt){
  const[dx,dy]=ctl.step(dt);
  if(tour.on)tour.step(dt);
  else if(walk){const w=walk,p=w.p[w.i],ex=p[0]-pos.x,ey=p[1]-pos.y,d=Math.hypot(ex,ey),lastp=w.i===w.p.length-1,L=w.p[w.p.length-1],rem=Math.hypot(L[0]-pos.x,L[1]-pos.y);w.v+=(Math.min(w.sp,.25+rem*1.6)-w.v)*(1-Math.exp(-dt*5));const s=Math.min(d,w.v*dt);if(d>1e-4)nav.move(pos,ex/d*s,ey/d*s);w.stuck=(Math.hypot(p[0]-pos.x,p[1]-pos.y)>d-1e-4)?(w.stuck||0)+dt:0;
    if(!w.free&&rem>.35){const a=Math.atan2(ey,ex);let q=a-ctl.ty;q-=Math.round(q/6.28318)*6.28318;if(Math.abs(q)>.10)ctl.ty+=q*(1-Math.exp(-dt*2.3))}
    if(d<.08||(!lastp&&d<.22)){w.i++;if(w.i>=w.p.length){walk=null;if(w.yaw!=null&&!w.free){let q=w.yaw-ctl.ty;q-=Math.round(q/6.28318)*6.28318;ctl.ty+=q}w.done?.()}}else if(w.stuck>.6){walk=null;w.done?.()}bob+=s}
  else if(dx||dy){const x=pos.x,y=pos.y;nav.move(pos,dx,dy);bob+=Math.hypot(pos.x-x,pos.y-y)}
  Sound.steps(bob,cur);
  const c=nav.room(pos.x,pos.y);if(c&&c!==cur){cur=c;UI.room(cur);UI.lamp(cur,ROOMS[cur].lampT>.5);Sound.zone(ROOMS[cur].out,cur)}
  doors(dt);water.step(dt,cur);
  cam.fov+=(fovT-cam.fov)*(1-Math.exp(-dt*7));cam.updateProjectionMatrix();
  const y=EYE+(tour.on?0:Math.sin(bob*8.6)*.0055);cam.position.copy(V(pos.x,pos.y,y));cam.rotation.order='YXZ';cam.rotation.set(ctl.pitch,ctl.yaw-Math.PI/2,0);cam.updateMatrixWorld();
  F.out.position.copy(cam.position);F.out.updateMatrixWorld();F.out.material.uniforms.uPick.value=side(cur,pos.x)}
function draw(){renderer.info.reset();if(!TEST){work();if(!small)work()}show(cur);mirrors();renderer.render(scene,cam)}
function frame(t){requestAnimationFrame(frame);const ms=t-last;last=t;const dt=Math.min(.05,ms/1000);if(document.hidden)return;G.uTime.value=(G.uTime.value+dt)%600;step(dt);light(dt);draw();measure.step();UI.frame(pos,ctl.yaw,dt);governor(ms);frames++}
size();allLamps(false);ctl.set((tall()?31:19)*Math.PI/180,-.06);cur=nav.room(pos.x,pos.y)||'L';
if(Q.get('at')){const a=Q.get('at').split(',').map(Number);pos.x=a[0];pos.y=a[1];ctl.set(a[2]*Math.PI/180,(a[3]||0)*Math.PI/180);cur=nav.room(pos.x,pos.y)||cur}
light(0);
{ // get every shader ready behind the loading screen, so that no room stutters later
  const all=[];F.root.traverse(o=>{if(o.isMesh){all.push([o,o.visible]);o.visible=true}});try{await Promise.race([renderer.compileAsync(scene,cam),new Promise(r=>setTimeout(r,9000))])}catch{}for(const[o,v]of all)o.visible=v}
shown='';show(cur);UI.progress(.97);
await new Promise(r=>setTimeout(r,30));for(const k of near())probe(k);ask(...Object.keys(ROOMS));
if(Q.has('eve'))await (async()=>{todT=1;await Promise.all([F.tex('out_front_eve',{out:1}),F.tex('out_rear_eve',{out:1}),F.lamps()]);evePics=Promise.resolve();tod=1;allLamps(true);const u=F.out.material.uniforms;u.uF.value=F.TEX.out_front_eve;u.uR.value=F.TEX.out_rear_eve;first=true;light(0);for(const k of near())probe(k);UI.tod(true)})();
UI.room(cur);UI.lamp(cur,ROOMS[cur].lampT>.5);
if(TEST){ // still pictures for checking
  window.__shot=async(o)=>{if(o.x!=null){pos.x=o.x;pos.y=o.y;ctl.set(o.yaw*Math.PI/180,(o.pitch||0)*Math.PI/180);if(o.fov){fovT=o.fov;cam.fov=o.fov}cur=nav.room(pos.x,pos.y)||cur}if(o.z)api.z=o.z;if(o.doors!=null)for(const m of DOORS){m.t=m.to=o.doors;m.near=true;F.place(m)}if(o.lamps!=null)allLamps(o.lamps);first=true;light(0);cur=nav.room(pos.x,pos.y)||cur;show(cur);if(!o.keep)for(const k of near())probe(k);step(0);first=true;light(0);if(o.ev)G.uEV.value*=o.ev;draw();const i=renderer.info.render;return{cur,calls:i.calls,tris:i.triangles,ev:G.uEV.value,ac}};
  window.__sim=async(n,dt,every)=>{const o=[];for(let i=0;i<n;i++){step(dt);if(i%every===0){o.push([+(i*dt).toFixed(1),tour.on?tour.stop_:-1,+pos.x.toFixed(2),+pos.y.toFixed(2),Math.round(ctl.yaw*57.3),cur]);await new Promise(r=>setTimeout(r,0))}}return o};window.__tour=tour;window.__nav=nav;
  window.__measure=measure;window.__api=api;window.__spots=SPOT;window.__pick=(p)=>{const v=V(...p).project(cam);return [v.x,v.y,pickAt((v.x+1)/2*W,(1-v.y)/2*H)?.t||null]};window.__doors=DOORS;window.__F=F;window.__G=G;window.__probe=probe}
if(TEST)await F.lamps();UI.ready();setTimeout(()=>F.lamps().then(()=>ask(...seen(cur))),1200);if(!TEST)requestAnimationFrame(t=>{last=t;frame(t)});else{step(0);draw()}
window.__state=()=>({pos:{...pos},yaw:ctl.yaw,cur,pr,fine,ftime,calls:renderer.info.render.calls,tris:renderer.info.render.triangles,frames,tour:tour.on,tod,gpu,small,weak});
