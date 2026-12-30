/* the lagoon below the surface: fish, rays, baby reef sharks, coral under the glass floor, piles, and the view while swimming and diving */
import * as THREE from 'three';
import {MeshoptSimplifier} from 'meshoptimizer';
import {makeLife6} from './life6.js';
import {FISH_V,FISH_F,REEF_V,REEF_F,PILE_V,PILE_F,BED_V,BED_F,SUB_F,SHAFT_V,SHAFT_F,MOTE_V,MOTE_F} from './glsl.js';
export function makeSea({scene,renderer,S,SEA,G,TEX,unpack,LIFEH,LIFE6H,bytes,yc,low,WEAK,seaMesh,more=[]}){
  const U=new THREE.Scene();U.matrixWorldAutoUpdate=false;const mkRT=n=>{const r=new THREE.WebGLRenderTarget(64,64,{type:THREE.HalfFloatType,depthBuffer:true,samples:n});r.texture.generateMipmaps=false;return r},rts=[mkRT(2),null];let rt=rts[0],kept=false,late=0;G.uUW.value=rt.texture;      // two pictures of the under-water world: a softer one for the open lagoon, a sharp one for the glass floor
  /* height of the sand and of the water, as the shaders see them */
  const nd=G.uNoise.value.image.data,fb=(x,y)=>{x=(x-Math.floor(x))*256-.5;y=(y-Math.floor(y))*256-.5;const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,q=(a,b)=>nd[((b&255)*256+(a&255))*4]/255;const r=(q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v;return .5+(r-.5)*.7},ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
  const bed=(x,z)=>{const d=1.15+1.55*ss(.42,.62,fb(x*.0021+.13,z*.0021+.13)),k=Math.exp(-((x-.09)**2+(z+4.20)**2)/8);return SEA-(d+(1.30-d)*k)};
  const wd=TEX.seaA.image.data;const wave=(x,z,t)=>{const f=(t/8%1)*48,i=Math.floor(f)%48,k=f-Math.floor(f),u=(x/26%1+1)%1*256,v=(z/26%1+1)%1*256,a=u|0,b=v|0,p=u-a,q=v-b,g=(n)=>{const o=n*65536,h=(c,d)=>wd[(o+(d&255)*256+(c&255))*4+2];return(h(a,b)*(1-p)+h(a+1,b)*p)*(1-q)+(h(a,b+1)*(1-p)+h(a+1,b+1)*p)*q};return((g(i)*(1-k)+g((i+1)%48)*k)/255-.5)*.30};
  const sh=o=>({uTime:G.uTime,uSun:G.uSun,uSunC:G.uSunC,uAmb0:G.uAmb0,uAmb1:G.uAmb1,uSkyK:G.uSkyK,uEV:G.uEV,uOut:G.uOut,uIn:G.uIn,uLin:G.uLin,uRes:G.uRes,uSky:G.uSky,uUw:G.uUw,uFogA:G.uFogA,uFogC:G.uFogC,uB:G.uB,uMask:G.uMask,uMaskM:G.uMaskM,uSeaL:G.uSeaL,uSeaA:G.uSeaA,uScat:G.uScat,uGf:G.uGf,uGfC:G.uGfC,uGz:G.uGz,uSeaY:{value:SEA},uRefr,...o}),uRefr={value:1};
  const mk=(g,vs,fs,u,o={})=>{const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:sh(u),vertexShader:vs,fragmentShader:fs,...o}));m.frustumCulled=false;m.matrixAutoUpdate=false;U.add(m);return m};
  /* ----- animals ----- */
  const K={},KIND={blue:[0,7.5,.05],moor:[0,7,.05],clown:[0,7.5,.03],conv:[0,7.5,.05],snap:[0,7,.10],parr:[0,7,.08],fusi:[0,7.5,.14],need:[0,8.5,.08],shark:[0,6.2,.10],ray:[1,15,.04],eagle:[2,2,.05],horse:[3,0,.05],starb:[3,0,.02],starr:[3,0,.02]};
  const A=[];                                   // every animal: kind, position, heading, what it does
  const g0=[.09,-4.20],gb=bed(...g0);          // middle of the glass floor
  let ready=false;const rnd=(()=>{let s=9;return()=>(s=s*16807%2147483647)/2147483647})(),U_=(a,b)=>a+(b-a)*rnd();
  const q=low?.85:1,n_=n=>Math.max(1,Math.round(n*q));
  const add=(k,n,o)=>{for(let i=0;i<n;i++)A.push({k,i,n,sc:U_(.82,1.14),ph:U_(0,6.28),sd:U_(0,100),x:0,y:-99,z:0,yaw:0,pit:0,w:0,...(typeof o==='function'?o(i):o)})};
  /* swim(t) -> place; schools share a path and keep their own spot in the group */
  const loop=(cx,cz,rx,rz,y,sp,rot=0,wob=.12)=>(a,t)=>{const s=(t*sp/((rx+rz)/2)+a.lag)*a.dir;const r=1+.14*Math.sin(s*1.7+a.g)+.08*Math.sin(s*3.1+a.g*2),c=Math.cos(s)*rx*r+a.ox,d=Math.sin(s)*rz*r+a.oz,cr=Math.cos(rot),sr=Math.sin(rot);return[cx+c*cr-d*sr+wob*Math.sin(t*.7+a.sd),y+a.oy+.06*Math.sin(t*.5+a.sd*3),cz+c*sr+d*cr+wob*Math.cos(t*.6+a.sd*2)]};
  const hover=(cx,y,cz,r)=>(a,t)=>[cx+a.ox+r*Math.sin(t*.42+a.sd)+r*.4*Math.sin(t*1.1+a.sd*2),y+a.oy+r*.4*Math.sin(t*.6+a.sd*1.7),cz+a.oz+r*Math.cos(t*.37+a.sd*1.3)+r*.35*Math.sin(t*.9+a.sd)];
  const sch=(f,o)=>i=>({f,lag:0,dir:o.dir||1,g:o.g||0,ox:U_(-1,1)*o.sx,oy:U_(-1,1)*o.sy,oz:U_(-1,1)*o.sz,...(o.lg?{lag:-i*o.lg*U_(.7,1.3)}:{}),...(o.k?{sc:o.k*U_(.86,1.14)}:{}),sp:o.sp});
  const fixed=(x,z,h,yaw,extra={})=>({still:true,x,z,y:bed(x,z)+h,yaw,...extra});
  // under the glass floor
  add('clown',4,sch(hover(g0[0]+.02,gb+.34,g0[1]-.40,.09),{sx:.13,sy:.05,sz:.10}));
  add('blue',n_(9),sch(loop(g0[0],g0[1],1.25,.95,gb+.60,.26),{sx:.22,sy:.13,sz:.20,lg:.13}));add('conv',n_(8),sch(loop(g0[0]+.2,g0[1]-.1,1.55,1.2,gb+.60,.22),{sx:.2,sy:.10,sz:.22,lg:.10,dir:-1,g:2}));add('moor',3,sch(loop(g0[0]-.1,g0[1],.95,.85,gb+.64,.17),{sx:.12,sy:.08,sz:.12,lg:.32,g:4}));
  add('snap',n_(9),sch(hover(g0[0]-1.35,gb+.74,g0[1]+.4,.20),{sx:.55,sy:.16,sz:.34}));add('ray',1,sch(loop(g0[0]+.1,g0[1]+.05,1.05,.72,gb+.66,.20,0,.04),{sx:0,sy:0,sz:0,g:1}));add('shark',2,i=>({...sch(loop(g0[0],g0[1],1.9,.85,gb+.80,.34,.2,.05),{sx:.04,sy:.10,sz:.10,g:3,dir:-1})(i),lag:i*2.6,sc:.86}));add('need',n_(4),sch(loop(g0[0],g0[1]-.2,2.3,.75,SEA-.30,.40,.1,.05),{sx:.12,sy:.04,sz:.20,lg:.12}));
  [[-.36,-.10,.20,.5,1.05],[-.16,-.17,.15,-2.5,-.95],[.40,.20,.17,2.7,-1.05],[.05,.33,.14,.2,1.0]].forEach(([x,z,h,a,roll],i)=>A.push({k:'horse',sc:[1.55,1.25,1.45,1.2][i],ph:i*2,sd:i,w:.0,roll,...fixed(g0[0]+x,g0[1]+z,h,a,{sway:1})}));
  [[.36,-.52,'starb',.4],[-.62,.52,'starr',1.2],[.62,.55,'starb',2],[-.05,.18,'starr',.2]].forEach(([x,z,k,a])=>A.push({k,sc:U_(.85,1.1),ph:0,sd:0,...fixed(g0[0]+x,g0[1]+z,.012,a)}));
  // beside the jetty and under the walkways
  for(const [x,z,k] of [[-1.9,5.2,'starb'],[2.4,6.3,'starr'],[-2.6,7.0,'starr'],[1.6,4.1,'starb'],[4.6,-10.2,'starr'],[-3.4,-10.6,'starb'],[2.2,-10.8,'starr']])A.push({k,sc:U_(.95,1.3),ph:0,sd:0,...fixed(x,z,.012,U_(0,6))});
  // beside the jetty: near enough to the walkway to be recognised from up there, and as large as grown fish
  add('fusi',n_(44),sch(loop(-.4,5.1,4.7,2.7,SEA-.46,.52,.1),{sx:.95,sy:.18,sz:.62,lg:.018,k:1.5}));add('fusi',n_(26),sch(loop(-8.6,6.5,3.3,1.5,SEA-.50,.50,-.1,.1),{sx:.8,sy:.16,sz:.45,lg:.022,dir:-1,k:1.5}));add('fusi',n_(22),sch(loop(8.8,3.6,3.2,1.4,SEA-.50,.48,.1,.1),{sx:.8,sy:.16,sz:.45,lg:.022,k:1.5}));
  add('snap',n_(14),sch(hover(-2.9,SEA-.62,3.5,.30),{sx:.95,sy:.16,sz:.70,k:1.35}));add('snap',n_(12),sch(hover(-6.2,SEA-.64,6.9,.35),{sx:.95,sy:.16,sz:.60,k:1.35}));add('snap',n_(12),sch(hover(3.1,SEA-.62,2.9,.32),{sx:.9,sy:.16,sz:.55,k:1.35}));
  add('conv',n_(14),sch(loop(-4.1,5.6,1.7,1.2,SEA-.62,.24),{sx:.50,sy:.14,sz:.42,lg:.06,k:1.55}));add('conv',n_(13),sch(loop(3.4,4.9,1.9,1.3,SEA-.64,.24),{sx:.48,sy:.14,sz:.42,lg:.06,dir:-1,k:1.55}));
  add('blue',n_(10),sch(loop(-2.6,6.3,1.6,1.1,SEA-.58,.25),{sx:.42,sy:.12,sz:.35,lg:.10,dir:-1,k:1.45}));add('blue',n_(8),sch(loop(5.2,4.2,1.5,1.1,SEA-.58,.24),{sx:.4,sy:.12,sz:.32,lg:.11,k:1.45}));
  add('parr',n_(5),sch(loop(-4.4,3.9,2.7,1.6,SEA-.66,.24),{sx:.5,sy:.12,sz:.4,lg:.36,k:1.5}));add('parr',n_(4),sch(loop(3.0,6.6,2.8,1.5,SEA-.66,.24),{sx:.4,sy:.1,sz:.4,lg:.42,dir:-1,k:1.5}));add('moor',5,sch(loop(-1.9,4.6,1.3,1.5,SEA-.56,.17),{sx:.25,sy:.1,sz:.25,lg:.30,k:1.6}));add('moor',4,sch(loop(4.7,4.6,1.4,1.7,SEA-.58,.16),{sx:.2,sy:.1,sz:.2,lg:.35,dir:-1,k:1.6}));
  add('need',n_(7),sch(loop(-1.0,5.6,5.0,2.5,SEA-.16,.46),{sx:.35,sy:.03,sz:.38,lg:.05,dir:-1,k:1.25}));add('shark',2,i=>({...sch(loop(-.8,5.6,5.7,3.2,SEA-.68,.42,0,.05),{sx:0,sy:0,sz:0,k:1.25})(i),lag:i*2.7}));add('ray',2,i=>({...sch(loop(-.6,4.6,4.0,1.9,SEA-1.0,.26,0,.04),{sx:0,sy:0,sz:0,dir:-1,k:1.5})(i),lag:i*3.0}));add('eagle',2,i=>({...sch(loop(-3.4,3.4,5.2,2.6,SEA-.86,.52,.1,.05),{sx:0,sy:0,sz:0,k:1.25})(i),lag:i*3.1}));
  add('fusi',n_(12),sch(loop(9,12.4,6,2.4,SEA-.6,.6,-.2),{sx:.8,sy:.2,sz:.6,lg:.03,k:1.4}));
  // the lagoon in front of the terrace, and round the sea stairs
  add('fusi',n_(46),sch(loop(.8,-13.2,5.4,2.5,SEA-.48,.55),{sx:1.05,sy:.20,sz:.70,lg:.018,dir:-1,k:1.5}));add('fusi',n_(18),sch(loop(4.2,-10.4,3.0,1.5,SEA-.46,.55),{sx:.7,sy:.14,sz:.5,lg:.028,k:1.35}));
  add('snap',n_(16),sch(hover(-1.7,SEA-.60,-11.3,.45),{sx:1.05,sy:.18,sz:.75,k:1.4}));add('snap',n_(15),sch(hover(1.7,SEA-.62,-11.4,.45),{sx:.95,sy:.18,sz:.7,k:1.4}));add('snap',n_(12),sch(hover(6.9,SEA-.72,-10.6,.35),{sx:.85,sy:.18,sz:.6,k:1.35}));
  add('blue',n_(11),sch(loop(2.7,-12.0,2.2,1.2,SEA-.56,.26),{sx:.45,sy:.12,sz:.34,lg:.10,k:1.5}));add('conv',n_(13),sch(loop(-.9,-12.3,2.4,1.3,SEA-.62,.24),{sx:.50,sy:.12,sz:.40,lg:.07,dir:-1,k:1.55}));add('conv',n_(9),sch(loop(5.6,-12.2,1.8,1.2,SEA-.62,.23),{sx:.45,sy:.12,sz:.36,lg:.08,k:1.5}));add('moor',5,sch(loop(.6,-10.6,1.5,.9,SEA-.55,.17),{sx:.25,sy:.1,sz:.2,lg:.32,k:1.6}));add('moor',3,sch(loop(6.0,-9.4,1.4,1.5,SEA-.60,.17),{sx:.2,sy:.1,sz:.2,lg:.35,k:1.5}));
  add('parr',n_(5),sch(loop(-.2,-13.0,3.4,1.6,SEA-.66,.24),{sx:.5,sy:.14,sz:.4,lg:.38,k:1.6}));add('parr',n_(4),sch(loop(3.4,-13.4,3.6,1.7,SEA-.66,.26),{sx:.5,sy:.14,sz:.5,lg:.45,dir:-1,k:1.5}));add('need',n_(8),sch(loop(1.0,-12.2,5.0,2.0,SEA-.15,.48),{sx:.4,sy:.03,sz:.42,lg:.045,k:1.25}));
  add('eagle',3,i=>({...sch(loop(1.0,-14.4,6.6,3.3,SEA-.84,.60,.1,.05),{sx:0,sy:0,sz:0,k:1.3})(i),lag:i*2.1}));add('shark',3,i=>({...sch(loop(1.8,-12.8,5.2,2.5,SEA-.72,.42,-.1,.05),{sx:0,sy:0,sz:0,dir:-1,k:1.2})(i),lag:i*2.1}));add('ray',2,i=>({...sch(loop(2.6,-11.0,3.2,1.3,SEA-1.02,.24,0,.04),{sx:0,sy:0,sz:0,k:1.4})(i),lag:i*3}));
  const P=new THREE.MeshBasicMaterial();P.dispose();
  async function load(){
    const u6=await bytes('life6.bin'),far6=[];n6=makeLife6({S,SEA,bed,U,mk,sh,G,TEX,unpack,LIFE6H,u:u6,low,rnd,add,sch,loop,hover,K,yc,reefAt:(x,z,a,s)=>far6.push([x,z,a,s])});const kinds={};for(const a of A)(kinds[a.k]||=[]).push(a);
    const u=await bytes('life.bin'),geo={};for(const g of LIFEH.groups)geo[g.n]=unpack(u,g);
    await MeshoptSimplifier.ready;const thin=(g,f,e)=>{const p=g.attributes.position,[o]=MeshoptSimplifier.simplify(Uint32Array.from(g.index.array),p.array,3,Math.floor(g.index.count*f/3)*3,e,[]);return new THREE.BufferAttribute(p.count>65535?o:Uint16Array.from(o),1)};
    for(const k in kinds){const L=kinds[k],b=geo[k],h=LIFEH.groups.find(x=>x.n===k);K[k]={L,s:[b.index,thin(b,.26,.03)].map(ix=>{const g=new THREE.InstancedBufferGeometry();for(const n of['position','normal','uv'])g.setAttribute(n,b.attributes[n]);g.setIndex(ix);const p=new THREE.InstancedBufferAttribute(new Float32Array(L.length*4),4),r=new THREE.InstancedBufferAttribute(new Float32Array(L.length*4),4);p.setUsage(THREE.DynamicDrawUsage);r.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iP',p);g.setAttribute('iQ',r);g.instanceCount=0;return{p,r,g,n:0,m:mk(g,FISH_V,FISH_F,{uAt:{value:TEX.life_c},uSpc:{value:KIND[k][2]},uAn:{value:new THREE.Vector4(KIND[k][0],KIND[k][1],0,h.L)}})}})}}
    const rg=unpack(u,LIFEH.groups.find(g=>g.n==='reef'));const reef=mk(rg,REEF_V,REEF_F,{uRa:{value:TEX.life2_c},uNoise:G.uNoise});reef.matrix.makeScale(1.12,1.12,1.12).setPosition(g0[0],gb,g0[1]);reef.matrixWorld.copy(reef.matrix);reef.userData.far=g0;reefs.push(reef);
    for(const [x,z,a,s] of [[-2.3,6.9,1.1,1.15],[5.9,-9.6,2.6,1.25],[-3.1,-11.4,4.1,1.1],[9.2,3.2,.4,1.2],...far6]){const o=mk(rg,REEF_V,REEF_F,{uRa:{value:TEX.life2_c},uNoise:G.uNoise});o.matrix.makeRotationY(a).scale(new THREE.Vector3(s,s*.86,s)).setPosition(x,bed(x,z)-.05,z);o.matrixWorld.copy(o.matrix);o.userData.far=[x,z];reefs.push(o)}
    rlo=rg.clone();rlo.setIndex(thin(rg,.22,.02));rhi=rg;
    ready=true}
  const reefs=[];let rlo=null,rhi=null,n6=null;
  /* ----- piles and the lower stairs, in the water ----- */
  const PL=[];{const a=(x,y,r)=>PL.push([x,y,r]);[[3.3,-.9],[1.5,-.9],[-1.4,-.8],[-1.4,2.2],[1,2.2],[3.3,1.9],[-1.4,5.4],[1,5.4],[3.3,4.3],[4.7,3],[4.7,5.6],[-1.4,6.9],[1.6,6.9],[4.7,7]].forEach(p=>a(...p,.0915));for(const y of[-2.4,-4.2])for(const x of[-.3,.42])a(x,y,.0735);for(const q of more)a(...q);
    for(let i=0;i<=120;i+=4){const x=-45+90*i/120,dy=.18*Math.cos(.06*x),k=Math.hypot(1,dy);for(const w of[-.55,.55])a(x-dy/k*w,yc(x)+w/k,.0835)}
    const th=x=>Math.atan(.18*Math.cos(.06*x)),own=PL.slice(0,18);for(const [x,f] of [-1,1,-2,2,-3,3,-4,4].map(q=>[q*10.2,0]).concat([14,24.5,35,-22,-33].map(q=>[q,1]))){const r=th(x)+(f?Math.PI:0),nx=-Math.sin(th(x)),ny=Math.cos(th(x)),s=f?-1:1,cx=x+s*nx*6.02,cy=yc(x)+s*ny*6.02;for(const [px,py,pr] of own.slice(0,14))a(cx+px*Math.cos(r)-py*Math.sin(r),cy+px*Math.sin(r)+py*Math.cos(r),pr)}}
  const pile=(()=>{const hh=2.3,g=new THREE.CylinderGeometry(1,1,hh,low?10:16,3,true),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.6,uv.getY(i)*1.6);const m=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({uniforms:sh({uMap:{value:TEX.conc_c},uNoise:G.uNoise,uTint:{value:new THREE.Vector3(.82,.86,.82)},uAlg:{value:.62}}),vertexShader:PILE_V,fragmentShader:PILE_F}),PL.length);const M=new THREE.Matrix4();PL.forEach(([x,y,r],i)=>{M.makeScale(r*S,1,r*S).setPosition(x*S,SEA+.06-hh/2,-y*S);m.setMatrixAt(i,M)});m.frustumCulled=false;m.matrixAutoUpdate=false;U.add(m);return m})();
  function stairs(meshes){for(const o of meshes){const m=mk(o.geometry,PILE_V,PILE_F,{uMap:{value:TEX.deck_c},uNoise:G.uNoise,uTint:{value:new THREE.Vector3(.85,.85,.82)},uAlg:{value:.45}});m.matrixWorld.copy(o.matrixWorld);m.matrix.copy(o.matrixWorld)}}
  /* ----- for divers ----- */
  const dv=[];const dm=(g,vs,fs,u,o)=>{const m=mk(g,vs,fs,u,o);m.visible=false;dv.push(m);return m};
  {const g=new THREE.PlaneGeometry(96,96,low?72:110,low?72:110);g.rotateX(-Math.PI/2);g.translate(2,0,-4);dm(g,BED_V,BED_F,{uNoise:G.uNoise,uSand:G.uSand,uReef:G.uReef});
   const sg=n=>{const b=new THREE.InstancedBufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));b.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));b.setIndex([0,1,2,0,2,3]);const a=new Float32Array(n*4);for(let i=0;i<n*4;i++)a[i]=rnd();b.setAttribute('aR',new THREE.InstancedBufferAttribute(a,4));b.instanceCount=n;return b};
   const add1={transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor};dm(sg(low?22:44),SHAFT_V,SHAFT_F,{},add1).renderOrder=30;dm(sg(low?90:200),MOTE_V,MOTE_F,{},{transparent:true,depthWrite:false}).renderOrder=31}
  const under=new THREE.ShaderMaterial({uniforms:G,vertexShader:seaMesh.material.vertexShader,fragmentShader:SUB_F,side:THREE.BackSide}),top=seaMesh.material;
  let dive=false,t=0,wait=0;const eye={x:0,z:0};
  function animals(dt,cam){t+=dt;const cx=cam.position.x,cz=cam.position.z,e=cam.matrixWorld.elements,fx=-e[8],fz=-e[10],R=dive?15:low?17:24;
    const near=low?3.4*3.4:6*6;for(const k in K){const {L,s:SS}=K[k];SS[0].n=SS[1].n=0;for(const a of L){
        if(!a.still){const q0=a.f(a,t),q1=a.f(a,t+.12);let dx=q1[0]-q0[0],dy=q1[1]-q0[1],dz=q1[2]-q0[2];let sp=Math.hypot(dx,dz)/.12;
          // keep a polite distance from a diver
          if(dive){const ex=q0[0]-cx,ez=q0[2]-cz,ey=q0[1]-cam.position.y,d=Math.hypot(ex,ey,ez),w=Math.max(0,1-d/(k==='shark'||k==='eagle'?1.7:.85));a.av=(a.av||0)+(w-(a.av||0))*Math.min(1,dt*3);const s=a.av*(k==='shark'||k==='eagle'?1.4:.7)/Math.max(d,.2);q0[0]+=ex*s;q0[1]+=ey*s*.4;q0[2]+=ez*s}else a.av=0;
          a.x=q0[0];a.y=Math.max(Math.min(q0[1],SEA-(k==='need'?.10:.20)),bed(q0[0],q0[2])+(k==='ray'?.10:.14));a.z=q0[2];
          const yw=Math.atan2(-dz,dx);let dd=Math.atan2(Math.sin(yw-a.yaw),Math.cos(yw-a.yaw));if(sp<.02)dd=0;a.yaw+=dd*Math.min(1,dt*(k==='shark'||k==='eagle'||k==='ray'?2.2:4));const pi=Math.max(-.35,Math.min(.35,Math.atan2(dy,Math.hypot(dx,dz)+.02)));a.pit+=(pi-a.pit)*Math.min(1,dt*3);a.spd=(a.spd??sp)+(sp-(a.spd??sp))*Math.min(1,dt*2);
          const kd=KIND[k][0];a.ph+=dt*(kd===1?3.2+a.spd*5:kd===2?1.5+a.spd*1.1:k==='shark'?2.6+a.spd*4.5:4+a.spd*13)}
        const X=a.x-cx,Z=a.z-cz,d2=X*X+Z*Z;if(d2>R*R)continue;if(X*fx+Z*fz<-1.6-.1*Math.sqrt(d2)&&d2>9)continue;
        const Q=SS[d2<near?0:1],p=Q.p,r=Q.r,o=Q.n*4;p.array[o]=a.x;p.array[o+1]=a.y;p.array[o+2]=a.z;p.array[o+3]=a.sc;r.array[o]=a.yaw+(a.sway?.12*Math.sin(t*.9+a.sd*2):0);r.array[o+1]=(a.pit||0)+(a.sway?.10*Math.sin(t*1.1+a.sd):0);r.array[o+2]=a.ph;r.array[o+3]=KIND[k][0]===3?(a.roll||0):KIND[k][0]===2?1:KIND[k][0]===1?.8:k==='shark'?.75:Math.min(1.25,.45+(a.spd||0)*1.3);Q.n++}
      for(const Q of SS){Q.g.instanceCount=Q.n;Q.m.visible=Q.n>0;if(Q.n)Q.p.needsUpdate=Q.r.needsUpdate=true}}}
  const corals=cam=>{for(const o of reefs){const d=Math.hypot(o.userData.far[0]-cam.position.x,o.userData.far[1]-cam.position.z);o.visible=dive||d<(low?13:20);o.geometry=d<(low?3.8:5.5)?rhi:rlo}};
  const others=(dt,cam)=>n6?.step(dt,cam,dive);const extra=[];                                // bathers and others add their own draw step here
  return{U,get six(){return n6},get rt(){return rt},bed,wave,load,stairs,extra,g0,gb,PL,uRefr,mk,sh,animals:A,get ready(){return ready},get dive(){return dive},
    size(w,h,glass){const i=+!!glass,r=rts[i]||=mkRT(low?2:4);if(r!==rt){rt=r;kept=false}G.uUW.value=rt.texture;const k=glass?1:low?.6:.66,a=Math.max(8,Math.round(w*k)),b=Math.max(8,Math.round(h*k));if(rt.width!==a||rt.height!==b){rt.setSize(a,b);kept=false}},
    /* above water: draw the under-water world into its own picture; the sea then bends it */
    draw(cam,dt,on,skip){G.uUWK.value=0;if(dive){uRefr.value=0;if(ready){animals(dt,cam);others(dt,cam);corals(cam)}kept=false;return}if(!on){kept=false;return}if(skip&&kept){late+=dt;G.uUWK.value=1;return}      // slow cards draw it every other frame and show the last picture in between
      if(ready){animals(dt+late,cam);others(dt+late,cam)}late=0;kept=true;uRefr.value=1;corals(cam);
      for(const o of dv)o.visible=false;const ac=renderer.autoClear,c=renderer.getClearColor(new THREE.Color()),al=renderer.getClearAlpha();renderer.setClearColor(0,0);renderer.setRenderTarget(rt);renderer.autoClear=true;renderer.clear();renderer.render(U,cam);renderer.setRenderTarget(null);renderer.setClearColor(c,al);renderer.autoClear=ac;G.uPV.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);G.uUWK.value=1},
    /* below water the same things are drawn directly */
    setDive(v){if(v===dive)return;dive=v;G.uUw.value=v?1:0;uRefr.value=v?0:1;for(const o of dv)o.visible=v;for(const o of reefs)o.visible=true;seaMesh.material=v?under:top;if(v)scene.add(U);else{scene.remove(U)}}}}
