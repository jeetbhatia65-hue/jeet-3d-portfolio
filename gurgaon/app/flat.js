// loads the flat and builds its materials
import * as THREE from 'three';
import {MeshoptDecoder} from 'meshopt';
import {COMMON,VERT,FRAG,EMF,GLASSF,MIRF,OUTV,OUTF} from './shaders.js';

let DEC=MeshoptDecoder;
export const V=(x,y,z=0)=>new THREE.Vector3(x,z,-y);                       // plan metres -> page space
const v3=(...a)=>({value:new THREE.Vector3(...a)}),f1=x=>({value:x});
const SUNDIR=(()=>{const e=36*Math.PI/180,a=14*Math.PI/180;return V(Math.cos(e)*Math.cos(a),Math.cos(e)*Math.sin(a),Math.sin(e))})();
// rooms: where the reflections are taken, the box they are fitted to, where the light mostly comes from
export const ROOMS={
 L:{n:'Living and dining',p:[11.5,4.55,1.3],b:[7.95,3.40,0,14.138,6.625,2.70],dom:[1,.15,.35]},
 P:{n:'Entrance passage',p:[6.5,2.72,1.3],b:[5.10,2.0,0,10.99,3.40,2.45],dom:[1,.2,.6]},
 K:{n:'Kitchen',p:[15.02,3.0,1.35],b:[14.42,1.46,0,15.70,4.56,2.55],dom:[.35,-1,.35]},
 A:{n:'Bedroom 3',p:[12.4,2.55,1.25],b:[11.70,0,0,14.138,3.30,2.65],dom:[1,-.3,.4]},
 M:{n:'Master bedroom',p:[3.2,2.55,1.25],b:[1.75,0,0,4.40,3.40,2.65],dom:[-1,.35,.35]},
 S:{n:'Bedroom 2',p:[3.35,4.6,1.25],b:[1.30,3.50,0,4.402,6.625,2.65],dom:[-1,.15,.35]},
 T1:{n:'Common toilet',p:[6.75,4.6,1.35],b:[6.25,3.50,0,7.85,5.675,2.38],dom:[0,.3,1]},
 T2:{n:'Bedroom 2 toilet',p:[5.15,5.3,1.35],b:[4.502,4.65,0,6.152,6.625,2.38],dom:[.1,.3,1]},
 T3:{n:'Master toilet',p:[1.12,1.35,1.35],b:[.15,0,0,1.65,2.25,2.38],dom:[-.2,.1,1]},
 F:{n:'Front balcony',p:[15.35,5.35,1.3],b:null,dom:[1,.1,.8]},
 U:{n:'Utility balcony',p:[15.0,.95,1.3],b:null,dom:[1,-.4,.7]},
 R:{n:'Rear balcony',p:[.62,4.3,1.3],b:null,dom:[-1,.3,.8]},
 H:{n:'Lift lobby',p:[8.55,.95,1.3],b:[5.10,0,0,9.20,1.90,2.90],dom:[0,0,1]}};
const OUTDOOR={F:1,U:1,R:1};
// what lies on either side of each door
export const SIDES={main:['L','H'],bed3:['L','A'],slide:['L','F'],util:['K','U'],mas:['P','M'],bed2:['P','S'],t1:['P','T1'],t2:['S','T2'],t3:['M','T3'],rear:['M','R']};
const NOENV=/^(canvas|linen|velvet|terry|rugA|rugM|plaster|stucco)$/;
const G={uEV:f1(1),uLin:f1(0),uTime:f1(0),uRes:{value:new THREE.Vector2(1,1)},uWB:v3(1,1,1),uSun:{value:SUNDIR},uSunC:v3(0,0,0),uPl:{value:null},uPM:{value:new THREE.Matrix4()},uPlK:f1(0)};
export const Shared=G;
const GLOW={curtain:[.10,.10,.095],sheer:[.55,.55,.54],leaf:[.10,.15,.03],leafcut:[.10,.14,.04],shade:[0,0,0]};

export async function loadFlat({renderer,base,small,weak,progress}){
  const J=await (await fetch(base+'flat.json')).json(),LM=await (await fetch(base+'lm.json')).json();
  const aniso=Math.min(small?4:8,renderer.capabilities.getMaxAnisotropy());
  // ---------------------------------------------------------------- pictures
  const need=new Map();
  const want=(k,o={})=>{if(!need.has(k))need.set(k,o)};
  for(const g of J.g){if(g.a==='glass'||g.a==='em')continue;if(g.t!=='-'){want(g.t+'_c',{srgb:1});if(!/^art/.test(g.t))want(g.t+'_n',{})}if(g.n!=='-')want(g.n+'_n',{})}
  const LMS=['sA','sB','fA','fB','fC','dr0','dr1'];for(const a of LMS)want('D_'+a,{lm:1,srgb:1});
  want('out_front_day',{out:1});want('out_rear_day',{out:1});want('tv',{srgb:1});
  const TEX={};let done=0;const total=need.size+4;const tick=()=>progress(++done/total);
  const black=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);black.needsUpdate=true;const lampU=[];
  const opt={colorSpaceConversion:'none',premultiplyAlpha:'none'};
  const PREMUL=await (async()=>{ // some browsers hand over colours already multiplied by alpha; the light maps need to know
    try{const b=await createImageBitmap(new Blob([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGM4ceJEKAAHYgKu0Y30WgAAAABJRU5ErkJggg=='),c=>c.charCodeAt(0))],{type:'image/png'}),opt),g=renderer.getContext(),t=g.createTexture(),f=g.createFramebuffer(),p=new Uint8Array(4);
      g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,b);g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,p);g.bindFramebuffer(g.FRAMEBUFFER,null);g.deleteFramebuffer(f);g.deleteTexture(t);renderer.resetState();return p[0]<140}catch{return false}})();
  async function bytes(k){for(let t=0;;t++)try{const r=await fetch(base+k);if(!r.ok)throw new Error(k+' '+r.status);return await r.blob()}catch(e){if(t>2)throw e;await new Promise(r=>setTimeout(r,600*(t+1)))}}
  async function tex(k,o){
    const ext=/^(teak_n|leather_n)$/.test(k)?'.jpg':'.webp';let b=await createImageBitmap(await bytes(k+ext),opt);const w=b.width;
    const lim=o.lm?(o.half?1024:4096):o.out?(small?3072:4096):small?(/_n$/.test(k)?512:/^(vtile|btilew|lamfloor)_c/.test(k)?2048:1024):4096;
    if(w>lim)b=await createImageBitmap(b,{resizeWidth:lim,resizeHeight:Math.round(b.height*lim/w),resizeQuality:'high',...opt});
    const t=new THREE.Texture(b);t.flipY=false;t.colorSpace=o.srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=o.lm||o.out||/^(art|tv|rug|floxal|calleaf)/.test(k)?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;
    if(o.lm||o.out){t.generateMipmaps=false;t.minFilter=THREE.LinearFilter}else t.anisotropy=/^(vtile|btilew|lamfloor|tfloor|rug|granite)/.test(k)?aniso:Math.min(4,aniso);
    t.needsUpdate=true;renderer.initTexture(t);b.close&&t.addEventListener('dispose',()=>b.close());TEX[k]=t;return t}
  const pool=async(list,n,f)=>{const q=[...list];await Promise.all(Array.from({length:n},async()=>{while(q.length)await f(q.shift())}))};
  const geoP=(async()=>{ // the shapes travel as text, so that every kind of link can carry them
    const J=JSON.parse(await (await bytes('mesh.json')).text());tick();
    const part=J.d.map(s=>{const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<u.length;i++)u[i]=t.charCodeAt(i);return u}),b=new Uint8Array(await new Response(new Blob(part).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    if(b.length!==J.size)throw new Error('mesh is incomplete');try{await MeshoptDecoder.ready;if(!MeshoptDecoder.supported)throw 0}catch{DEC=(await import('../lib/meshopt_decoder_reference.js')).MeshoptDecoder} // where compiled code is not allowed, the plain decoder does it
    return b})();
  await pool(need.keys(),small?4:7,async k=>{await tex(k,need.get(k));tick()});
  const bin=await geoP;
  // ---------------------------------------------------------------- per room values
  for(const k in ROOMS){const r=ROOMS[k];r.k=k;r.env={value:null};r.out=!!OUTDOOR[k];r.pos=V(...r.p);const d=r.dom;r.domv=V(d[0],d[1],d[2]).normalize();if(r.b){const a=V(r.b[0],r.b[1],r.b[2]),b=V(r.b[3],r.b[4],r.b[5]);r.b0=a.clone().min(b);r.b1=a.clone().max(b)}
    r.uDK=v3(1,1,1);r.uEK=v3(0,0,0);r.uRef=f1(.05);r.uEnvK=f1(1);r.uGlow=v3(0,0,0);r.avg=LM.avg[k]||[.1,.005,[1,1,1],[1.3,.95,.75]];r.lamp=0;r.lampT=0;r.g=1;r.meshes=[]}
  // ---------------------------------------------------------------- materials
  if(/[?&]nolm/.test(location.search)){black.dispose();const t=new THREE.DataTexture(new Uint8Array([58,58,58,85]),1,1);t.needsUpdate=true;for(const k in TEX)if(/^[DE]_/.test(k))TEX[k]=t}
  const cache={};
  function surf(g){
    const key=[g.a,g.r,g.c,g.t,g.n,g.m||''].join('|');if(cache[key])return cache[key];
    const R=ROOMS[g.r],mov=g.a==='dr',D={METAL:g.c==='metal'?'1.0':'0.0',COAT:/^(teak)$/.test(g.t)?'.45':'1.0',ENVL:small?'6.0':'7.0'},n=g.t!=='-'?g.t:g.n;
    const u={uTime:G.uTime,uEV:G.uEV,uLin:G.uLin,uRes:G.uRes,uWB:G.uWB,uSun:G.uSun,uSunC:G.uSunC,uDK:R.uDK,uEK:R.uEK,uRef:R.uRef,uEnvK:R.uEnvK,uEnv:R.env,uDom:{value:R.domv},
      uLo:v3(...g.lo),uRg:f1(g.rg),uUv:v3(g.uo[0],g.uo[1],g.us),uSpec:f1(1),uFuzz:f1(0),uNk:f1(.8),uOp:f1(1)};
    const a=mov?'dr0':g.a;u.uD={value:TEX['D_'+a]};u.uE={value:black};lampU.push([u.uE,'E_'+a]);if(PREMUL)D.PREMUL='';u.uDM=f1(LM['D_'+a][g.r]??1);u.uEM=f1(LM['E_'+a][g.r]??1);
    if(mov){D.MOV='';u.uD2={value:TEX.D_dr1};u.uE2={value:black};lampU.push([u.uE2,'E_dr1']);u.uDM2=f1(LM.D_dr1[g.r]??1);u.uEM2=f1(LM.E_dr1[g.r]??1);u.uOpen=MV[g.m].uOpen}
    if(g.t!=='-'){D.USE_MAP_='';u.uMap={value:TEX[g.t+'_c']}}
    if(n!=='-'&&TEX[n+'_n']){D.USE_NRM='';u.uNrm={value:TEX[n+'_n']};if(g.t!=='-')D.RTEX=''}
    if(R.b){D.BOXP='';u.uB0={value:R.b0};u.uB1={value:R.b1};u.uBP={value:R.pos}}
    const cloth=/^(cloth|clothd|curtain|sheer)$/.test(g.c);
    if(cloth||NOENV.test(g.t)||(g.t==='-'&&/^(plaster|stucco|canvas)$/.test(g.n)&&!g.gl))D.NOSPEC='';
    if(cloth){u.uFuzz.value=/velvet|terry/.test(g.t)?1.0:.36}
    if(/^(clothd|curtain|sheer|leaf|leafcut)$/.test(g.c))D.DBL='';
    if(GLOW[g.c]){D.THRU='';u.uGlow=R['gl_'+g.c]??=v3(0,0,0)}
    if(g.c==='leafcut')D.CUT='';if(/^leaf/.test(g.c)&&R.out)D.SWAY='1.0';
    if(R.out||/^(vtile|granite|marbleW|teak)$/.test(g.t))D.SUNSPEC='';
    if(/^(vtile|lamfloor|tfloor|granite|btilew)$/.test(g.t)&&/^s/.test(g.a)){D.PLANAR='';u.uPl=G.uPl;u.uPM=G.uPM;u.uPlK=G.uPlK}
    u.uNk.value={vtile:1,plaster:.55,stucco:.7,linen:1,canvas:1,velvet:.9,terry:1.1,satin:.7,teak:.9,lamfloor:1,btilew:1,tfloor:1,kitkat:1,kdado:1,rugA:1,rugM:1}[n]??.9;
    const m=new THREE.ShaderMaterial({uniforms:u,defines:D,vertexShader:VERT,fragmentShader:FRAG,side:D.DBL!==undefined?THREE.DoubleSide:THREE.FrontSide});
    if(g.c==='sheer'){m.transparent=true;m.depthWrite=false;u.uOp.value=.46;m.defines.SHEER=''}
    if(mov&&MV[g.m].kind==='spin')u.uSpec.value=.32; // fan blades are satin, not polished
    return cache[key]=m}
  // plaster-look lacquer (cupboards, switch plates) keeps its shine: only walls and ceilings are dull
  const EM={led:[1,.93,.80,5.2],panelled:[1,.97,.90,3.4],bulb:[1,.78,.50,7],opal:[1,.84,.62,2.7],ledblue:[.25,.5,1,1.3],ledg:[.2,1,.45,1.0],clock:[.35,1,.75,1.1],ledr:[1,.35,.12,1.6],flame:[1,.6,.2,5],lapscreen:[.62,.80,.95,.85],tvscreen:[1,1,1,1]};
  const ems=[];
  function emis(g){const e=EM[g.c],R=ROOMS[g.r],scr=g.c==='tvscreen',D={},u={uEV:G.uEV,uLin:G.uLin,uTime:G.uTime,uRes:G.uRes,uWB:G.uWB,uC:v3(e[0],e[1],e[2]),uOC:v3(R.avg[2][0]*1.06,R.avg[2][1]*1.05,R.avg[2][2]*1.03),uK:f1(0),uOff:f1(0),uLo:v3(...g.lo),uRg:f1(g.rg),uUv:v3(g.uo[0],g.uo[1],g.us)};if(scr){D.USE_MAP_='';u.uMap={value:TEX.tv}}
    const m=new THREE.ShaderMaterial({uniforms:u,defines:D,vertexShader:VERT,fragmentShader:EMF,side:THREE.DoubleSide});ems.push({u,R,k:e[3],n:g.c});return m}
  const GL={glass:[[.75,.85,.82],.035,.045,.0,1],railglass:[[.62,.80,.76],.075,.05,.0,.9],showerglass:[[.75,.88,.85],.045,.05,.0,1],frostglass:[[.80,.88,.87],.62,.05,3.,.8],jarglass:[[.8,.86,.84],.06,.06,1.,1],vaseglass:[[.8,.86,.84],.08,.06,1.,1]};
  const gls=[];
  function glas(g){const q=GL[g.c],R=ROOMS[g.r],D={},u={uEV:G.uEV,uLin:G.uLin,uTime:G.uTime,uRes:G.uRes,uWB:G.uWB,uEnv:R.env,uTintG:v3(...q[0]),uA:f1(q[1]),uF0:f1(q[2]),uLv:f1(q[3]),uK:f1(q[4]),uLo:v3(...g.lo),uRg:f1(g.rg),uUv:v3(0,0,1)};if(R.b){D.BOXP='';u.uB0={value:R.b0};u.uB1={value:R.b1};u.uBP={value:R.pos}}
    const m=new THREE.ShaderMaterial({uniforms:u,defines:D,vertexShader:VERT,fragmentShader:GLASSF,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});gls.push({u,R,t:q[0]});return m}
  const mirrors=[],doorMeshes={};
  function mirr(g){const R=ROOMS[g.r],D={PLANAR:''},u={uEV:G.uEV,uLin:G.uLin,uTime:G.uTime,uRes:G.uRes,uWB:G.uWB,uEnv:R.env,uPl:{value:null},uPM:{value:new THREE.Matrix4()},uPlK:f1(0),uLo:v3(...g.lo),uRg:f1(g.rg),uUv:v3(0,0,1)};if(R.b){D.BOXP='';u.uB0={value:R.b0};u.uB1={value:R.b1};u.uBP={value:R.pos}}
    return new THREE.ShaderMaterial({uniforms:u,defines:D,vertexShader:VERT,fragmentShader:MIRF})}
  // ---------------------------------------------------------------- moving parts
  const root=new THREE.Group();root.rotation.x=-Math.PI/2;root.updateMatrixWorld();
  const MV={};for(const k in J.mov){const m=J.mov[k],o=new THREE.Group();root.add(o);MV[k]={...m,k,o,t:0,to:0,uOpen:f1(0)};}
  const place=m=>{const e=m.t*m.t*(3-2*m.t);if(m.kind==='hinge'){m.o.position.set(m.at[0],m.at[1],0);m.o.rotation.z=(m.a0+m.swing*e)*Math.PI/180}else if(m.kind==='slide')m.o.position.set(m.by[0]*e,m.by[1]*e,m.by[2]*e);else m.o.position.set(...m.at);m.uOpen.value=e;m.o.updateMatrixWorld(true)};
  // ---------------------------------------------------------------- meshes
  for(const g of J.g){
    const n=g.nv,vb=new Uint8Array(n*24),ib=new Uint8Array(g.ni*4);DEC.decodeVertexBuffer(vb,n,24,bin.subarray(g.v[0],g.v[0]+g.v[1]));DEC.decodeIndexBuffer(ib,g.ni,4,bin.subarray(g.i[0],g.i[0]+g.i[1]));
    const s=new Uint16Array(vb.buffer),p=new Uint16Array(n*3),q=new Int16Array(n*2),a=new Uint16Array(n*2),b=new Uint16Array(n*2),c=new Uint8Array(n*4),si=new Int16Array(vb.buffer);
    for(let i=0,j=0;i<n;i++,j+=12){p[i*3]=s[j];p[i*3+1]=s[j+1];p[i*3+2]=s[j+2];q[i*2]=si[j+4];q[i*2+1]=si[j+5];a[i*2]=s[j+6];a[i*2+1]=s[j+7];b[i*2]=s[j+8];b[i*2+1]=s[j+9];const k=i*24+20;c[i*4]=vb[k];c[i*4+1]=vb[k+1];c[i*4+2]=vb[k+2];c[i*4+3]=vb[k+3]}
    const geo=new THREE.BufferGeometry(),ix=new Uint32Array(ib.buffer);
    geo.setAttribute('position',new THREE.BufferAttribute(p,3,true));geo.setAttribute('oct',new THREE.BufferAttribute(q,2,true));geo.setAttribute('uv',new THREE.BufferAttribute(a,2,true));geo.setAttribute('uv1',new THREE.BufferAttribute(b,2,true));geo.setAttribute('col',new THREE.BufferAttribute(c,4,true));geo.setIndex(new THREE.BufferAttribute(n<65536?new Uint16Array(ix):ix,1));
    const b0=new THREE.Vector3(...g.b[0]),b1=new THREE.Vector3(...g.b[1]);geo.boundingBox=new THREE.Box3(b0,b1);geo.boundingSphere=geo.boundingBox.getBoundingSphere(new THREE.Sphere());
    // satin paint and lacquer share the plaster relief: tell them apart by how smooth they are
    if(g.t==='-'&&/^(plaster|stucco|canvas)$/.test(g.n)){let sm=0;for(let i=0;i<n;i+=7)sm+=c[i*4+3];g.gl=sm/Math.ceil(n/7)<74}
    const mat=g.a==='em'?emis(g):g.a==='glass'?(g.c==='mirror'?mirr(g):glas(g)):surf(g.gl?{...g,n:g.n+''}:g);
    const m=new THREE.Mesh(geo,mat);m.matrixAutoUpdate=false;m.name=g.c+'@'+g.r;m.userData={g,r:g.r};
    if(g.a==='glass'){m.renderOrder=g.c==='mirror'?0:5;if(g.c==='mirror'){const nn=new THREE.Vector3(),e=[0,1,2].map(i=>new THREE.Vector3(...[0,1,2].map(k=>g.lo[k]+p[ix[i]*3+k]/65535*g.rg)));nn.crossVectors(e[1].clone().sub(e[0]),e[2].clone().sub(e[0])).normalize();const pt=e[0].clone().applyMatrix4(root.matrixWorld);nn.transformDirection(root.matrixWorld);mirrors.push({m,n:nn,p:pt,c:geo.boundingSphere.center.clone().applyMatrix4(root.matrixWorld),r:g.r,u:mat.uniforms})}}
    if(mat.transparent&&g.c==='sheer')m.renderOrder=3;
    (g.m?MV[g.m].o:root).add(m);const dk=g.d||(g.m&&SIDES[g.m]?g.m:null);if(dk)(doorMeshes[dk]??=[]).push(m);else ROOMS[g.r].meshes.push(m);
  }
  for(const k in MV)place(MV[k]);root.updateMatrixWorld(true);
  // ---------------------------------------------------------------- outside
  const out=new THREE.Mesh(new THREE.SphereGeometry(50,24,16),new THREE.ShaderMaterial({uniforms:{uEV:G.uEV,uLin:G.uLin,uTime:G.uTime,uRes:G.uRes,uWB:G.uWB,uF:{value:TEX.out_front_day},uR:{value:TEX.out_rear_day},uOK:v3(1,1,1),uHaveF:f1(1),uHaveR:f1(1),uPick:f1(1)},vertexShader:OUTV,fragmentShader:OUTF,side:THREE.BackSide,depthWrite:false}));
  out.frustumCulled=false;out.renderOrder=1;tick();
  let lampP=null;const lamps=()=>lampP??=(async()=>{const L=LMS.map(a=>'E_'+a);await pool(L,small?2:4,k=>tex(k,{lm:1,srgb:1,half:small}));for(const[u,k]of lampU)u.value=TEX[k]})(); // the light of the lamps comes after the first picture
  return{root,MV,place,TEX,tex,out,mirrors,ems,gls,LM,J,doorMeshes,lamps}}
