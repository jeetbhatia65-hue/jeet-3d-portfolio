import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {MD,LMAX,LMAX2,COL,PATH,SEAD,DUSK,HMH} from './data.js';
import {COMMON,VERT,FRAG,THATCH_F,SKY_F,SEA_V,SEA_F,FLAME_V,FLAME_F,TUB_F} from './glsl.js';
import {thatchGeo,buildNeighbours} from './outside.js';
import {UI} from './ui.js';
import {Sound} from './sound.js';

const S=1.33, Q=new URLSearchParams(location.search);
export const V=(x,y,z=0)=>new THREE.Vector3(x*S,z*S,-y*S);      // villa plan units -> world
const isTouch=matchMedia('(pointer:coarse)').matches||Q.has('touch');
const VIEW={dusk:/sunset|dusk/i.test(Q.get('view')||''),hm:/honeymoon/i.test(Q.get('view')||'')};       // ?view=sunset,honeymoon opens the page that way
const SUNS=[new THREE.Vector3(.36,.969,.80).normalize(),new THREE.Vector3(...DUSK.sun).normalize()],SUN=SUNS[+VIEW.dusk].clone();   // direction to the sun, as in the two sky photographs
const TEST=Q.has('test');
const renderer=(()=>{try{return new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:TEST,stencil:false})}catch(e){UI.fail(e);throw e}})();
renderer.toneMapping=THREE.NoToneMapping;renderer.outputColorSpace=THREE.LinearSRGBColorSpace;   // the materials do both
renderer.info.autoReset=false;
document.getElementById('view').appendChild(renderer.domElement);
const GPU=(()=>{try{const gl=renderer.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info');return x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):''}catch{return''}})();window.__gpu=GPU;
const WEAK=/Intel|MX ?\d|GT ?\d{3}|GTX? ?[79]\d\dM|Vega|Radeon\(TM\) (R\d|Graphics)|Mali|Adreno [3-6]/i.test(GPU);
const scene=new THREE.Scene();scene.matrixWorldAutoUpdate=false;
const camera=new THREE.PerspectiveCamera(66,1,.06,1400);
const EYE=1.55;

/* ---------- assets (embedded, so the file opens by double-click) ---------- */
const A=window.ASSETS||{},VER=window.VER||'';
const ALL=window.FILES||Object.keys(A),LAZY={day:/^(lm_|sky\.)/,dusk:/^(ls_|sky2)/,hm:/^(hx_|petal|leaf|lantern|hm\.)/},have={day:!VIEW.dusk,dusk:VIEW.dusk,hm:VIEW.hm};   // the other light and the honeymoon props load when they are first asked for
const keys=ALL.filter(k=>Object.keys(LAZY).every(s=>!LAZY[s].test(k)||have[s]));let done=0;const total=keys.length+5;
const tick0=()=>{done++;UI.progress(done/total)},tick=tick0;
const b64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const TEX={};
async function bytes(k){ // embedded in the offline file, separate files on the web
  if(A[k]){const u=b64(A[k]);delete A[k];return u}
  for(let t=0;;t++)try{const r=await fetch('assets/'+k+'?v='+VER);if(!r.ok)throw new Error(k+' '+r.status);return new Uint8Array(await r.arrayBuffer())}catch(e){if(t>2)throw e;await new Promise(r=>setTimeout(r,700*(t+1)))}}
const pool=(list,n,f)=>{const q=[...list];return Promise.all(Array.from({length:n},async()=>{while(q.length)await f(q.shift())}))};
let PREMUL=false;
async function checkAlpha(o){ // a few browsers return colours already multiplied by alpha; the light maps need to know
  try{const b=await createImageBitmap(new Blob([b64('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGM4ceJEKAAHYgKu0Y30WgAAAABJRU5ErkJggg==')],{type:'image/png'}),o),g=renderer.getContext(),t=g.createTexture(),f=g.createFramebuffer(),p=new Uint8Array(4);
    g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,b);g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,p);
    g.bindFramebuffer(g.FRAMEBUFFER,null);g.deleteFramebuffer(f);g.deleteTexture(t);renderer.resetState();PREMUL=p[0]<140;window.__premul=[...p]}catch(e){}}
async function loadTextures(only,tick=tick0){
  const an=Math.min(isTouch||WEAK?4:8,renderer.capabilities.getMaxAnisotropy());
  const small=isTouch&&Math.min(screen.width,screen.height)<800;
  const o={colorSpaceConversion:'none',premultiplyAlpha:'none'};
  if(!only)await checkAlpha(o);
  await pool((only||keys).filter(k=>!/\.(glb|bin)$/.test(k)),isTouch?4:8,async k=>{
    let bmp=await createImageBitmap(new Blob([await bytes(k)],{type:k.endsWith('.jpg')?'image/jpeg':'image/webp'}),o);
    const n=k.replace(/\.\w+$/,'');
    if(n==='seaA'||n==='seaB'){TEX[n]=frames(bmp);tick();return}
    if(small&&bmp.width>1024&&!/^l[ms]_/.test(n))bmp=await createImageBitmap(bmp,{resizeWidth:bmp.width/2,resizeHeight:bmp.height/2,resizeQuality:'high',...o});
    const t=new THREE.Texture(bmp);t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=WEAK&&n.endsWith('_n')?1:/^(floor|deck|jetty|siding|thatch|btile)/.test(n)?an:WEAK?2:/^(plaster|stucco|sand|reef|conc)/.test(n)?2:Math.min(4,an);
    if(/_[ca]$/.test(n)||/^l[ms]_/.test(n))t.colorSpace=THREE.SRGBColorSpace;
    if(/^(l[ms]|hx)_/.test(n)){t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=2;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter}
    if(n==='sky'||n==='sky2')t.wrapT=THREE.ClampToEdgeWrapping,t.anisotropy=1;
    t.needsUpdate=true;TEX[n]=t;renderer.initTexture(t);tick()});
}
function frames(bmp){ // 48 wave frames -> texture array
  const n=256,N=48,c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(bmp,0,0);
  const d=new Uint8Array(n*n*4*N);for(let f=0;f<N;f++)d.set(x.getImageData(f%8*n,(f>>3)*n,n,n).data,f*n*n*4);
  const t=new THREE.DataArrayTexture(d,n,n,N);t.format=THREE.RGBAFormat;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;return t}
function noiseTex(){ // tileable RGB value noise used by sky and sea
  const n=256,d=new Uint8Array(n*n*4);let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let c=0;c<3;c++){const a=new Float32Array(n*n);let amp=1,tot=0;
    for(let f=4;f<=128;f*=2){const g=new Float32Array(f*f).map(R);
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*f,v=y/n*f,i=u|0,j=v|0;let p=u-i,q=v-j;p=p*p*(3-2*p);q=q*q*(3-2*q);const i2=(i+1)%f,j2=(j+1)%f;
        a[y*n+x]+=amp*((g[j*f+i]*(1-p)+g[j*f+i2]*p)*(1-q)+(g[j2*f+i]*(1-p)+g[j2*f+i2]*p)*q)}
      tot+=amp;amp*=.52}
    for(let i=0;i<n*n;i++)d[i*4+c]=a[i]/tot*255}
  for(let i=3;i<d.length;i+=4)d[i]=255;
  const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}


const G={uTime:{value:0},uSun:{value:SUN},uEV:{value:1},uOut:{value:1},uIn:{value:1},uLin:{value:0},uRes:{value:new THREE.Vector2(1,1)},uSky:{value:null},uNoise:{value:null},uMask:{value:null},uMaskM:{value:new THREE.Matrix4()},uA:{value:null},uB:{value:null},uSand:{value:null},uReef:{value:null},uSl:{value:new THREE.Vector2()},uCamOut:{value:0}};
const v3=(...a)=>({value:new THREE.Vector3(...a)});
const LITS=[{uSunC:[1.75,1.66,1.50],uAmb0:[.288,.302,.302],uAmb1:[.612,.706,.864],uSkyK:[3.22,3.46,3.84],uHalo:[1,.93,.82],uDisc:[18,16,13],uIsl:[.42,.55,.62],uSeaL:[1.155,1.10,1.012],uSeaA:[.34,.42,.50],uScat:[.060,.130,.182],uFar:[.088,.158,.228],uGl:[1,.95,.86],uNd:[1,1,1],uNs:[1.05,1.05,1.05]},
 {uSunC:[.40,.196,.080],uAmb0:[.085,.066,.062],uAmb1:[.200,.172,.180],uSkyK:DUSK.K,uHalo:[1.5,.60,.15],uDisc:[26,11.5,2.9],uIsl:[.085,.060,.075],uSeaL:[.24,.13,.07],uSeaA:[.075,.072,.098],uScat:[.012,.030,.046],uFar:[.020,.032,.058],uGl:[.62,.27,.08],uNd:[.60,.525,.55],uNs:[.86,.82,.84]}];
const LMT=at=>TEX[(VIEW.dusk?'ls_':'lm_')+at],LMX=at=>(VIEW.dusk?LMAX2:LMAX)[at];
for(const k in LITS[0])G[k]=v3(...LITS[+VIEW.dusk][k]);
const SHARED=['uTime','uSun','uEV','uOut','uIn','uLin','uRes','uSky','uSunC','uAmb0','uAmb1','uSkyK'];

/* ---------- materials : baked light + one small shader ---------- */
const ZONE={bed:'bed',furn:'bed',bath:'bath',ext:'out',extf:'out',jet:'out',hbed:'bed',hbath:'bath',hout:'out'};
const PROBE={bed:{pos:V(.1,3.0,1.05),box:[V(-1.75,5.15,0),V(2.05,.95,2.6)],dom:new THREE.Vector3(.05,.45,-1)},
             bath:{pos:V(2.75,.6,1.05),box:[V(2.02,2.4,0),V(3.64,-1.28,2.22)],dom:new THREE.Vector3(.75,.35,-.65)},
             out:{pos:V(1.0,-3.2,1.2),box:null,dom:new THREE.Vector3(.15,1,-.35)},deck:{pos:V(.55,6.35,1.12),box:null,dom:new THREE.Vector3(.15,1,-.35)},sea:{pos:V(.6,8.3,1.05),box:null,dom:new THREE.Vector3(0,1,0)}};
for(const p of Object.values(PROBE)){p.dom.normalize();p.env={value:null};if(p.box){const a=p.box[0].clone().min(p.box[1]),b=p.box[0].clone().max(p.box[1]);p.box=[a,b]}}
const mats={};
const FAB=/linen|linen2|curtain|sheer|satin|velvet|trellis|taupe|terry|navy|cloth|shade|rope/,MATT=/plaster|stucco|ceil|white|paper|aqua|conc|pile|grille|black$/;
const NK={swirl:1,floor:1,plaster:.5,stucco:.6,mosaic:1,btile:.4,stile:.4,deck:1,curtain:1.1,siding:1,sidingdark:1,dark:1,linen:1,satin:.7,whitelinen:.9,leather:1,blackleather:.8,rattan:1,jetty:1,petal:.28,leaf:.5,rleaf:.4,lantern:.8};
const COAT={floor:1,deck:.62,siding:.62,sidingdark:.62,beam:.4,dark:.4,oak:.5,rail:.4,rail2:.5,fin:.5,teak:.6,frame:.35,headb:.8,mosaic:.9,swirl:1};   // how much of the grain shows in the lacquer
const CREASE={satin:[1.6,.05],whitelinen:[1.4,.05],greylinen:[1.6,.10],greylinen2:[1.3,.045],bluelinen:[1.6,.10],creamlinen:[1.3,.045],tealinen:[1.3,.045],taupe:[1.8,.04],tealinen2:[1.3,.045],bluewhite:[1.3,.045]};   // tile in metres, depth
const SPEC={floor:1.2,swirl:1.15,frame:.9};
const REF=z=>VIEW.dusk?(z==='out'?.16:.05):z==='out'?.5:.10;      // how bright a surface must be to count as open to the room
function EMIT(n,zone,d){ // light that comes out of lamps, and through cloth
  if(VIEW.dusk){if(d.e)return[2.0,1.15,.50];if(n==='shade')return[.17,.105,.048];if(n==='lampglass')return[.42,.29,.165];if(n==='lampout')return[2.4,1.45,.68];if(n==='bulb')return[2.2,1.35,.62];
    if(n==='blind')return[.0022,.0011,.0005];if(n==='curtain'&&zone==='bed')return[.0055,.0030,.0016];if(n==='sheer')return[.018,.0105,.0060];return[0,0,0]}
  if(d.e)return[3.2,2.0,.95];if(n==='blind')return[.0042,.0026,.0019];if(n==='curtain'&&zone==='bed')return[.006,.0058,.0054];if(n==='sheer')return[.03,.03,.031];if(n==='shade')return[.012,.010,.007];return[0,0,0]}
export function makeMat(name,atlas,o={}){
  const key=name+'|'+atlas+(o.k||'');if(mats[key])return mats[key];
  const d=MD[name]||{c:[128,128,128]},zone=ZONE[atlas]||'out',P=PROBE[zone],[su,sv]=d.s||[1,1];
  const lm=o.lm!==false&&!Q.has('nolm')&&!d.e&&LMT(atlas)||null,fab=FAB.test(name),matt=MATT.test(name);
  const c=new THREE.Color().setRGB(...(d.c||[255,255,255]).map(v=>v/255),THREE.SRGBColorSpace);const n=d.tex||d.n;
  const u={uTint:{value:new THREE.Vector3(c.r,c.g,c.b)},uEmit:{value:new THREE.Vector3()},uRep:{value:new THREE.Vector2(1/su,1/sv)},uRough:{value:d.tex&&TEX[d.tex+'_n']?1:d.r??.8},uMetal:{value:d.metal?1:0},
    uSpec:{value:fab?0:matt?.12:COAT[name]?SPEC[name]||1:name==='stile'?.10:name==='rattan'?1.15:name==='blackmetal'?.6:d.metal?1:.9},uCn:{value:COAT[name]??1},uFuzz:{value:fab?(/velvet|terry|navy/.test(name)?1.1:.38):0},uNk:{value:NK[name]??.8},uOp:{value:d.op||1},
    uLM:{value:lm?LMX(atlas):1},uSunK:{value:1},uRef:{value:REF(zone)},uDom:{value:P.dom},uDomK:{value:zone==='out'?.9:1.25},uEnvK:{value:1},uEnv:P.env,uLmap:{value:lm},uMap:{value:d.tex?TEX[d.tex+'_c']:null},uNrm:{value:n?TEX[n+'_n']||null:null}};
  for(const k of SHARED)u[k]=G[k];
  if(P.box){u.uB0={value:P.box[0]};u.uB1={value:P.box[1]};u.uBP={value:P.pos}}
  if(d.e)u.uTint.value.set(0,0,0);u.uEmit.value.set(...EMIT(name,zone,d));
  const D={ZONEK:zone==='out'?'uOut':'uIn'};if(lm)D.USE_LM='';if(o.vl){D.USE_VL='';u.uVL={value:1}}if(atlas==='hout')u.uEnv=PROBE.deck.env;if(lm&&PREMUL)D.PREMUL='';if(u.uMap.value)D.USE_TEX='';if(u.uNrm.value)D.USE_NRM='';if(P.box)D.BOXP='';if(zone==='bath')D.INB='';if(d.dbl)D.DBL='';if(zone==='out'&&!fab)D.SUNSPEC='';if(fab||/plaster|stucco|ceil|paper|aqua|conc|pile/.test(name))D.NOSPEC='';
  if(zone==='out'&&(atlas==='ext'||atlas==='extf')){D.ENV2='';u.uEnv2=PROBE.deck.env;u.uZs={value:-2.45*S}}
  if(CREASE[name]&&TEX.crease_n&&n){D.WR='';u.uWr={value:TEX.crease_n};u.uWk={value:new THREE.Vector2(su/CREASE[name][0],CREASE[name][1]*(isTouch?.9:1))}}
  const m=new THREE.ShaderMaterial({uniforms:u,defines:D,vertexShader:VERT,fragmentShader:FRAG,side:d.dbl?THREE.DoubleSide:THREE.FrontSide,transparent:!!d.op,depthWrite:!d.op});m.name=name;m.userData={zone,at:atlas,lm:!!lm,d};return mats[key]=m}
const glassMats=[];
function glassMat(zone,{tint=[1,1,1],a=.05,f0=.04,k=1}={}){
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.FrontSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
    uniforms:{...pick(),uNd:G.uNd,env:PROBE[zone].env,envB:PROBE.bath.env,envO:PROBE.sea.env,uCamOut:G.uCamOut,tint:{value:new THREE.Vector3(...tint)},a:{value:a},f0:{value:f0},k:{value:k}},
    vertexShader:`varying vec3 vW,vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:COMMON+`uniform samplerCube env,envB,envO;uniform vec3 tint;uniform float a,f0,k,uCamOut;uniform vec3 uNd;varying vec3 vW,vN;void main(){vec3 v=normalize(vW-cameraPosition),n=normalize(vN);if(dot(n,v)>0.)n=-n;float f=f0+(1.-f0)*pow(1.-max(dot(-v,n),0.),5.);vec3 r=reflect(v,n),c;
      if(uCamOut>.5)c=min(textureLod(envO,r,0.).rgb,vec3(3.))*min(f*2.1,1.)*uOut*uNd;                                       // from the deck: sea and sky
      else c=min(mix(textureLod(env,r,.5).rgb,textureLod(envB,r,.5).rgb,step(2.70,vW.x)*step(-3.225,vW.z)),vec3(6.))*f*k*${zone==='out'?'uOut':'uIn'};   // from inside: the room it stands in
      c+=tint*a*.03;gl_FragColor=vec4(max(fin(c)-.004,0.),min(f*(uCamOut>.5?1.7:.9)+a,1.));}`});
  glassMats.push(m);return m}
const pick=()=>{const u={};for(const k of SHARED)u[k]=G[k];return u};

/* ---------- sea & sky ---------- */
const SEA=-1.75*S;
function buildSea(){
  const nr=isTouch||WEAK?60:96,na=isTouch||WEAK?104:160,p=[],ix=[];p.push(0,0,0);for(let i=1;i<=nr;i++){const t=i/nr,r=t<.85?62*Math.pow(t/.85,1.35):62*Math.pow(1200/62,(t-.85)/.15);for(let j=0;j<na;j++){const a=j/na*Math.PI*2;p.push(Math.cos(a)*r,0,Math.sin(a)*r)}}
  for(let j=0;j<na;j++)ix.push(0,1+(j+1)%na,1+j);for(let i=0;i<nr-1;i++)for(let j=0;j<na;j++){const a=1+i*na+j,b=1+i*na+(j+1)%na;ix.push(a,b,a+na,b,b+na,a+na)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);
  const o=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:G,vertexShader:SEA_V,fragmentShader:SEA_F}));o.position.y=SEA;o.renderOrder=8;o.frustumCulled=false;scene.add(o);return o}
function buildSky(){
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:G,vertexShader:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,fragmentShader:SKY_F});
  const o=new THREE.Mesh(new THREE.SphereGeometry(10,48,24),m);o.frustumCulled=false;o.renderOrder=9;scene.add(o);return o}
let maskRT=null;
function waterMask(){ // silhouette of the villas seen from the sun: their shadow on the lagoon
  const cam=new THREE.OrthographicCamera(-40,40,26,-26,1,300);const c=V(1.2,2,0);cam.position.copy(c).addScaledVector(SUN,120);cam.lookAt(c);cam.updateMatrixWorld();
  const rt=maskRT||=new THREE.WebGLRenderTarget(2048,1332,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  const hid=[];scene.traverse(o=>{if(o.isMesh&&(o===sea||o===sky||o.userData.nomask)&&o.visible){o.visible=false;hid.push(o)}});
  scene.overrideMaterial=new THREE.MeshBasicMaterial({color:0,side:THREE.DoubleSide});scene.background=new THREE.Color(1,1,1);
  renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,cam);renderer.setRenderTarget(null);scene.overrideMaterial=null;scene.background=null;hid.forEach(o=>o.visible=true);
  G.uMask.value=rt.texture;G.uMaskM.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)}

/* ---------- scene ---------- */
let sea,sky,nb,mirrors=[];const extParts=[],inner=[];
const pause_=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>r();c.port2.postMessage(0)});
async function build(){
  UI.progress(0,'Unpacking materials');await loadTextures();
  G.uNoise.value=noiseTex();G.uSky.value=TEX[VIEW.dusk?'sky2':'sky'];G.uA.value=TEX.seaA;G.uB.value=TEX.seaB;G.uSand.value=TEX.sand_c;G.uReef.value=TEX.reef_c;G.uSl.value.set(SEAD.seaA.m,SEAD.seaB.m);
  const L=new GLTFLoader();L.setMeshoptDecoder(MeshoptDecoder);
  UI.progress(done/total,'Raising the villa');
  for(const file of['villa.glb','props.glb']){
  const g=await L.parseAsync((await bytes(file)).buffer,'');tick();
  const root=g.scene;scene.add(root);root.updateMatrixWorld(true);
  root.traverse(o=>{if(!o.isMesh)return;let n=o;while(n.parent!==root)n=n.parent;const at=n.name,mn=o.material.name;
    if(at.startsWith('G_')){
      o.userData.nomask=at!=='G_frost';if(mn==='mirror'){o.visible=false;return}
      if(mn==='frost'){MD.frost={c:[214,230,222],op:.86,dbl:1,r:.5};o.material=makeMat('frost','bath',{lm:false});return}
      if(mn==='tvscreen'){o.material=new THREE.ShaderMaterial({uniforms:{...pick(),t:{value:TEX.tv_c},env:PROBE.bed.env},vertexShader:`varying vec2 vU;varying vec3 vW,vN;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
        fragmentShader:COMMON+`uniform sampler2D t;uniform samplerCube env;varying vec2 vU;varying vec3 vW,vN;void main(){vec3 v=normalize(vW-cameraPosition),n=normalize(vN);if(dot(n,v)>0.)n=-n;float f=.04+.96*pow(1.-max(dot(-v,n),0.),5.);vec3 c=texture2D(t,vU).rgb*.115+textureLod(env,reflect(v,n),1.5).rgb*f*.8;gl_FragColor=vec4(fin(c),1.);}`});return}
      o.material=mn==='glassfloor'?glassMat('bed',{tint:[.5,.8,.7],a:.08,k:.7}):mn==='bowlwater'?glassMat('out',{tint:[.5,.55,.55],a:.25}):mn==='bottleglass'?glassMat('bed',{a:.10,f0:.10,k:1.6}):glassMat('bed',{a:.02,k:.22});
      o.renderOrder=3;return}
    o.material=makeMat(mn,at);o.userData.z=ZONE[at];o.userData.at=at;inner.push(o);if(at==='ext')extParts.push(o)})}
  if(VIEW.hm){UI.progress(done/total,'Laying out the petals');await buildHM();tick()}
  UI.progress(done/total,'Laying the thatch');await pause_();
  sky=buildSky();sea=buildSea();
  const tm=new THREE.ShaderMaterial({uniforms:{...pick(),uMap:{value:TEX.thatchcard_a},uCard:{value:1},uRep:{value:new THREE.Vector2(1,1)}},defines:{USE_COLOR:''},vertexShader:VERT.replace('attribute vec3 color;',''),fragmentShader:THATCH_F,side:THREE.DoubleSide});tm.vertexColors=true;tm.alphaToCoverage=true;
  const th=new THREE.Mesh(thatchGeo(S,isTouch?{step:.26,seg:1.6,fr:3}:{}),tm);th.renderOrder=2;scene.add(th);
  const black=new THREE.ShaderMaterial({vertexShader:'void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(.02,.02,.02,1.);}'});
nb=await buildNeighbours(scene,extParts,{S,thatch:tm,makeMat,black,low:isTouch});tick();
  const RS={name:'M',uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null}},vertexShader:`uniform mat4 textureMatrix;varying vec4 q;void main(){q=textureMatrix*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform vec3 color;uniform sampler2D tDiffuse;varying vec4 q;void main(){gl_FragColor=vec4(texture2DProj(tDiffuse,q).rgb*vec3(.95,.965,.955),1.);}`};
  const mk=(w,h,p,tw,thh)=>{const r=new Reflector(new THREE.PlaneGeometry(w,h),{textureWidth:tw,textureHeight:thh,clipBias:.002,shader:RS,multisample:isTouch||WEAK?0:2});const rt=r.getRenderTarget();rt.texture.type=THREE.UnsignedByteType;rt.scissorTest=true;r.rotation.y=-Math.PI/2;r.position.copy(p);r.userData.nomask=true;scene.add(r);mirrors.push(r);return r};
  const lo=isTouch||scale<1;mk(1.57*S,.445*S,V(3.682,-.46,1.1225),lo?768:1024,lo?432:576);mk(.592*S,1.862*S,V(1.969,2.07,1.0),lo?512:768,lo?320:512);
  // a mirror redraws the room, so it skips what it cannot show and draws only the rectangle that is on screen
  const q=new THREE.Vector4();
  mirrors.forEach((r,i)=>{const f=r.onBeforeRender,h=inner.filter(o=>o.userData.z===(i?'bath':'none')),rt=r.getRenderTarget(),W=rt.width,H=rt.height,g=r.geometry.parameters,half=isTouch||WEAK,mg=half?.05:.004;let drawn=false;
    r.onBeforeRender=(a,b,c)=>{if(drawn&&((lite&&frame%3)||(half&&(frame+i)%2)))return;
      let x0=1,x1=0,y0=1,y1=0;for(let k=0;k<4;k++){q.set((k&1?.5:-.5)*g.width,(k&2?.5:-.5)*g.height,0,1).applyMatrix4(r.matrixWorld).applyMatrix4(c.matrixWorldInverse).applyMatrix4(c.projectionMatrix);
        if(q.w<.02){x0=y0=0;x1=y1=1;break}const u=.5-.5*q.x/q.w,v=.5+.5*q.y/q.w;x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v)}
      x0=Math.floor(Math.max(0,x0-mg)*W);y0=Math.floor(Math.max(0,y0-mg)*H);x1=Math.ceil(Math.min(1,x1+mg)*W);y1=Math.ceil(Math.min(1,y1+mg)*H);if(x1<=x0||y1<=y0)return;
      rt.scissor.set(x0,y0,x1-x0,y1-y0);nb.show(false);for(const o of h)o.visible=false;f.call(r,a,b,c);for(const o of h)o.visible=true;nb.show(true);drawn=true}});
  UI.progress(.95,'Catching the light');await pause_();
  scene.updateMatrixWorld(true);applyView();tick();
  resize();await renderer.compileAsync(scene,camera);
  // draw every room behind the loading screen: nothing stutters later, and two picture sizes show how sharp this graphics card can go at 60 fps
  const keep=[pos.x,pos.y];if(!TEST){const rooms=[[0,-6.3,0],[0,-4.3,0],[0,1.3,0],[.1,4.6,3.14],[2.4,1,-1.3],[2.6,.4,-2.6],[-.3,6.6,3],[2.8,5.7,-1.8]],s1=scale,s2=s1*.6,full=innerWidth*innerHeight*Math.min(devicePixelRatio||1,1.5)**2;
    const go=async s=>{scale=s;resize();const o=[];if(frameCost()<120)for(let i=0;i<14;i++)frameCost();for(const [x,y,a] of rooms){mode='walk';pos.set(x,y);yaw=vyaw=a;apply(.016);const c=frameCost();if(c>1500||o.at(-1)>120){o.push(c);continue}const t=[frameCost(),frameCost(),frameCost(),frameCost()].sort((a,b)=>a-b);o.push((t[1]+t[2])/2);await pause_()}return o};
    const A1=await go(s1);if(A1[1]>120)scale=.5;else{const A2=await go(s2),d=full*(s1*s1-s2*s2);const best=rooms.map((_,i)=>{const per=Math.max((A1[i]-A2[i])/d,1e-7),fix=Math.max(A1[i]-per*full*s1*s1,.3);return Math.sqrt(Math.max(14.6-fix,1)/(per*full))}).sort((a,b)=>a-b);
      scale=Math.max(.5,Math.min(1,best[1]));if(scale>.95)scale=1;window.__cost=[A1,A2].map(a=>a.map(v=>+v.toFixed(1)))}resize()}
  mode='idle';yaw=vyaw=0;pos.set(...keep);tick();UI.progress(1,'Ready')}
let PRO=.80,cubes=[];
function probes(){const old=cubes;cubes=[]; // what each room reflects
  const vis=[];scene.traverse(o=>{if(o.isMesh&&(mirrors.includes(o)||o===flames||glassMats.includes(o.material))&&o.visible){o.visible=false;vis.push(o)}});
  G.uLin.value=1;G.uOut.value=G.uIn.value=1;const blank=new THREE.WebGLCubeRenderTarget(4);for(const p of Object.values(PROBE))p.env.value=blank.texture;
  for(const pass of [0,1])for(const z of ['out','deck','bath','bed','sea']){if(z==='sea'&&!pass)continue;const p=PROBE[z];G.uOut.value=z==='out'||z==='sea'||z==='deck'?1:PRO;
    const rt=new THREE.WebGLCubeRenderTarget(256,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});cubes.push(rt);
    const c=new THREE.CubeCamera(.05,1500,rt);c.position.copy(p.pos);c.updateMatrixWorld(true);c.update(renderer,scene);p.next=rt.texture;if(pass||z)p.env.value=rt.texture}
  G.uLin.value=0;vis.forEach(o=>o.visible=true);cubes.slice(0,4).forEach(r=>r.dispose());cubes=cubes.slice(4);blank.dispose();old.forEach(r=>r.dispose())}

/* ---------- sunset and honeymoon : loaded when first asked for ---------- */
let hmRoot=null,flames=null,HB=[];
async function buildHM(){ // props with their own light per vertex, for day and for sunset
  const u=await bytes('hm.bin'),dec=(t,n,s,[o,l],m,f)=>{const b=new Uint8Array(n*s);MeshoptDecoder.decodeGltfBuffer(b,n,s,u.subarray(o,o+l),m,f);return new t(b.buffer)};await MeshoptDecoder.ready;hmRoot=new THREE.Group();
  for(const g of HMH.groups){const G_=new THREE.BufferGeometry(),n=g.nv,q=dec(Uint16Array,n,8,g.pos,'ATTRIBUTES'),p=new Float32Array(n*3),e=g.box;for(let i=0;i<n;i++)for(let k=0;k<3;k++)p[i*3+k]=e[k]+q[i*4+k]*e[k+3]/65535;
    G_.setAttribute('position',new THREE.BufferAttribute(p,3));G_.setAttribute('normal',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(dec(Int8Array,n,4,g.nrm,'ATTRIBUTES'),4),3,0,true));
    if(g.uv){const w=dec(Uint16Array,n,4,g.uv,'ATTRIBUTES'),f=new Float32Array(n*2);for(let i=0;i<n;i++){f[i*2]=g.ub[0]+w[i*2]*g.ub[2]/65535;f[i*2+1]=g.ub[1]+w[i*2+1]*g.ub[3]/65535}G_.setAttribute('uv',new THREE.BufferAttribute(f,2))}
    G_.setIndex(new THREE.BufferAttribute(n>65535?dec(Uint32Array,g.ni,4,g.idx,'TRIANGLES'):dec(Uint16Array,g.ni,2,g.idx,'TRIANGLES'),1));
    let m;const Z={hbed:'bed',hbath:'bath',hout:'deck'}[g.z];
    if(g.m==='tubwater'){const P=PROBE.bath;m=new THREE.ShaderMaterial({uniforms:{...pick(),uEnv:P.env,uB0:{value:P.box[0]},uB1:{value:P.box[1]},uBP:{value:P.pos},uAm:{value:new THREE.Vector3()},uK:{value:1}},vertexShader:VERT.replace('uniform vec2 uRep;','const vec2 uRep=vec2(1.);'),fragmentShader:TUB_F,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});m.name='tubwater'}
    else if(g.m==='flute')m=glassMat('deck',{a:.03,f0:.05,k:1.1});
    else{m=makeMat(g.m,g.z,{vl:1,k:'h'});G_.userData.L=['ld','ls'].map(k=>new THREE.BufferAttribute(dec(Uint8Array,n,4,g[k],'ATTRIBUTES'),4,true))}
    const o=new THREE.Mesh(G_,m);o.userData={z:Z==='deck'?'out':Z,at:{hbed:'furn',hbath:'bath',hout:'extf'}[g.z],hm:1};if(!G_.userData.L){o.renderOrder=g.m==='tubwater'?9.5:9.6;o.userData.nomask=true}else inner.push(o);hmRoot.add(o)}
  // flames, lit bulbs and halos
  const L=[],K=[];for(const [x,y,z,s] of HMH.flames){const out=y>5.1*S?1:0;L.push(x,z,-y,s);K.push(0,1,out);L.push(x,z+.012,-y,s);K.push(2,1,out)}for(const [x,y,z] of HMH.bulbs){L.push(x,z,-y,1);K.push(1,1,1);L.push(x,z,-y,1);K.push(3,1,1)}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('aP',new THREE.InstancedBufferAttribute(new Float32Array(L),4));g.setAttribute('aK',new THREE.InstancedBufferAttribute(new Float32Array(K),3));g.instanceCount=K.length/3;
  flames=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{...pick(),uFl:{value:1},uBu:{value:0}},vertexShader:FLAME_V,fragmentShader:FLAME_F,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor}));flames.frustumCulled=false;flames.renderOrder=20;flames.userData.nomask=true;hmRoot.add(flames);
  scene.add(hmRoot);hmRoot.updateMatrixWorld(true)}
function applyView(){
  const q=+VIEW.dusk,h=VIEW.hm;SUN.copy(SUNS[q]);for(const k in LITS[q])G[k].value.set(...LITS[q][k]);G.uSky.value=TEX[q?'sky2':'sky'];EX=EXS[q];
  for(const m of Object.values(mats)){const d=m.userData,u=m.uniforms;if(d.lm){u.uLmap.value=LMT(d.at);u.uLM.value=LMX(d.at)}u.uRef.value=REF(d.zone);u.uSunK.value=q&&d.zone!=='out'?.36:1;if(m.name==='frost'){const k=q?.13:1;u.uTint.value.set(.672*k,.791*k,.730*k)}u.uEmit.value.set(...EMIT(m.name,d.zone,d.d));
    const t=h&&d.lm&&TEX['hx_'+d.at];if(!!t!==('HX'in m.defines)){if(t){m.defines.HX='';u.uHx={value:t};u.uHxK={value:0}}else delete m.defines.HX;m.needsUpdate=true}if(t)u.uHxK.value=(HMH.glow[d.at]||0)*(q?d.zone==='out'?1:.55:d.zone==='out'?.12:.30)}
  if(hmRoot){hmRoot.visible=h;for(const o of hmRoot.children){const L=o.geometry.userData.L;if(L){o.geometry.setAttribute('aL',L[q]);o.material.uniforms.uVL.value=HMH.lmax[q]}else if(o.material.name==='tubwater')o.material.uniforms.uAm.value.set(...HMH.tub[q])}flames.material.uniforms.uFl.value=q?.9:1.1;flames.material.uniforms.uBu.value=q?1:0}
  HB=h?HMH.col.map(c=>c.map(v=>v/S)):[];scene.updateMatrixWorld(true);waterMask();probes();UI.view(VIEW);lastZ='';
  if(isTouch||WEAK)for(const n in TEX)if((q?/^(lm_|sky$)/:/^(ls_|sky2)/).test(n))TEX[n].dispose();      // keep only one set of light maps on small graphics cards
  if(!TEST)try{const w=[q&&'sunset',h&&'honeymoon'].filter(Boolean).join(',');history.replaceState(null,'',location.pathname+(w?'?view='+w:'')+location.hash)}catch{}}
async function needSet(k){if(have[k])return;const l=ALL.filter(f=>LAZY[k].test(f));let n=0;UI.busy(0);await loadTextures(l.filter(f=>!f.endsWith('.bin')),()=>UI.busy(++n/l.length));if(k==='hm')await buildHM();have[k]=true}
let switching=false;
async function setView(v){ // fade out, change the light, fade in
  if(switching||(v.dusk===VIEW.dusk&&v.hm===VIEW.hm))return;switching=true;
  try{await needSet(v.dusk?'dusk':'day');if(v.hm)await needSet('hm');UI.fade(true);await new Promise(r=>setTimeout(r,320));VIEW.dusk=v.dusk;VIEW.hm=v.hm;applyView();if(mode==='walk')unstick();await renderer.compileAsync(scene,camera);lastZ='';apply(9);render();best.length=win.length=0;rest=1500}
  catch(e){console.error(e)}finally{UI.busy();UI.fade(false);switching=false}}

/* ---------- picture size : follows the graphics card, so walking stays smooth ---------- */
let scale=WEAK&&!TEST?.8:1,cap=1;
function resize(){const w=innerWidth,h=innerHeight,base=Math.min(devicePixelRatio||1,isTouch?1.5:1.5);renderer.setPixelRatio(TEST?1:base*scale);renderer.setSize(w,h);renderer.getDrawingBufferSize(G.uRes.value);camera.aspect=w/h;camera.fov=w/h<1?74:64;camera.updateProjectionMatrix()}
addEventListener('resize',resize);
const PX=new Uint8Array(4);function frameCost(){const gl=renderer.getContext(),t=performance.now();render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,PX);return performance.now()-t}   // true cost of one frame, ms
let good=0,bad=0,lite=false,span=0,rest=0;const win=[],best=[];
function govern(ms){ // called with every real frame time; works on the median, so a single hiccup changes nothing
  if(document.hidden||ms>3000){win.length=0;span=0;return}if((rest-=ms)>0)return;win.push(ms);span+=ms;if(span<900||win.length<4)return;
  const a=[...win].sort((x,y)=>x-y)[win.length>>1];win.length=0;span=0;best.push(a);if(best.length>30)best.shift();
  const goal=Math.min(17,Math.max(6.5,Math.min(...best)));            // the screen's own pace, 60 Hz or faster
  if(a>goal*1.25&&a>17.5){good=0;if(frameCost()<goal*.6){rest=4000;return}if(scale>.5){cap=Math.min(cap,scale);scale=Math.max(.5,scale*Math.max(.82,Math.sqrt(goal*1.02/a)));rest=600;resize()}else if(++bad>2)lite=true}
  else{bad=0;if(++good>9&&scale<cap*.94){scale=Math.min(cap*.94,scale*1.1);good=0;rest=600;resize()}}}

/* phone-like auto exposure, by where the visitor stands */
const EXS=[{bed:{ev:14.2,out:.195},bath:{ev:13.6,out:.195},porch:{ev:3.3,out:.52,in:3.4},deck:{ev:3.35,out:.455,in:2.5},sun:{ev:1.28,out:.88,in:5.2},jetty:{ev:.88,out:.86,in:6.5}},
 {bed:{ev:11.5,out:.23},bath:{ev:13,out:.25},porch:{ev:4.6,out:.86,in:2.4},deck:{ev:3.1,out:1,in:2.2},sun:{ev:2.9,out:1,in:2.4},jetty:{ev:2.8,out:1,in:2.4}}];let EX=EXS[+VIEW.dusk];
export function zoneAt(x,y){
  if(y>1.0&&y<5.1&&x<2.03&&x>-2.3)return'bed';if(y>.40&&y<=1&&x>-.42&&x<.5)return'bed';
  if(x>=1.0&&x<3.7&&y>-1.3&&y<2.38&&(x>2.0||y<.43))return'bath';
  if(y>5.1&&x<2.3)return'deck';if(y>2.38&&x>2.0)return'sun';if(y>-1.35&&y<=.40&&x>-.8&&x<.92)return'porch';return y<-1.3?'jetty':'sun'}
/* drawing order: what is close and covers the most comes first, so hidden surfaces cost nothing */
const ORDER={bed:{furn:0,bed:1,ext:2,bath:3,extf:3,jet:4},bath:{bath:0,ext:1,bed:2,furn:3,extf:3,jet:4},deck:{extf:0,ext:1,bed:2,furn:3,bath:3,jet:4},sun:{extf:0,ext:1,bed:2,bath:2,furn:3,jet:4},porch:{ext:0,bed:1,furn:2,bath:3,jet:3,extf:4},jetty:{ext:0,jet:1,bed:2,bath:2,furn:3,extf:4}};let lastZ='';
let ev=1,outK=1,inK=1;

/* ---------- movement ---------- */
const pos=new THREE.Vector2(.06,-4.3);let yaw=0,pitch=-.04,vyaw=0,vpitch=-.04;const vel=new THREE.Vector2();   // plan units
const R=.15;
const yc=x=>-6.02+3*Math.sin(.06*x);
const WALK=[[-1.65,2.02,1,5.12],[-.24,.43,.15,1.1],[-.79,.88,-1.42,.36],[-.5,.62,-5.5,-1.3],[-1.2,1.36,5,5.35],[-2.3,2.26,5.2,7.1],[1.9,4.95,5.2,6.5],[2.2,4.95,2.46,6.5],[4.18,4.93,6.3,7.24],[2.05,3.6,-1.24,2.33],[1.9,2.2,1.03,1.74],[1.0,2.1,-1.24,.4],[2.17,2.64,2.2,2.6]];
const CB=COL.map(c=>c.map(v=>v/S));
function free(x,y){
  let ok=false;for(const w of WALK)if(x>w[0]&&x<w[1]&&y>w[2]&&y<w[3]){ok=true;break}
  if(!ok&&Math.abs(x)<30&&Math.abs(y-yc(x))<.70)ok=true;if(!ok)return false;
  for(const c of HB.length?CB.concat(HB):CB){const dx=x-Math.max(c[0],Math.min(x,c[1])),dy=y-Math.max(c[2],Math.min(y,c[3]));if(dx*dx+dy*dy<R*R)return false}return true}
const key={};let joy=new THREE.Vector2(),run=false;
let mode='idle',tourT=0,tourPaused=false,started=false;
const KM={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'};
addEventListener('keydown',e=>{if(KM[e.code]){key[KM[e.code]]=1;if(mode==='tour'&&started)exitTour();e.preventDefault()}if(e.shiftKey)run=true;if(e.code==='Space'&&mode==='tour'){pauseTour();e.preventDefault()}});
addEventListener('keyup',e=>{if(KM[e.code])key[KM[e.code]]=0;if(!e.shiftKey)run=false});addEventListener('blur',()=>{for(const k in key)key[k]=0});
const cv=renderer.domElement;let drag=null,moved=0;
cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,id:e.pointerId};moved=0;cv.setPointerCapture?.(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(document.pointerLockElement===cv){look(e.movementX,e.movementY,.0021);return}if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;moved+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY;if(mode==='tour')exitTour();look(-dx,-dy,isTouch?.0048:.0034)});
const up=e=>{if(drag&&drag.id===e.pointerId){if(moved<5&&mode==='walk'&&!isTouch&&document.pointerLockElement!==cv)try{const p=cv.requestPointerLock();p?.catch?.(()=>{})}catch{}drag=null}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',()=>drag=null);
let zoom=0;cv.addEventListener('wheel',e=>{zoom=Math.max(0,Math.min(28,zoom-e.deltaY*.02));e.preventDefault()},{passive:false});
function look(dx,dy,k){if(mode!=='walk')return;yaw-=dx*k*(1-zoom/45);pitch=Math.max(-1.35,Math.min(1.3,pitch-dy*k*(1-zoom/45)))}

/* ---------- guided tour : the reference video's own route ---------- */
const TP=PATH.map(p=>new THREE.Vector3(p[0]/S,p[1]/S,0)),TD=PATH.map(p=>new THREE.Vector3(p[2],p[3],p[4]));
TP.forEach(p=>{if(p.y<-5.2||free(p.x,p.y))return;for(let k=1;k<900;k++){const a=k*2.39996,r=.012*Math.sqrt(k)*1.0;const x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;if(free(x,y)){p.set(x,y,0);break}}});
const curve=new THREE.CatmullRomCurve3(TP,false,'centripetal');const TLEN=150;
const CAP=[[0,'The jetty','A timber walkway over the lagoon'],[.13,'Arrival','Slatted siding and hand-laid thatch'],[.185,'The desk','Leather chair behind the headboard'],[.235,'The day bed','Carved swirl panel in a lit alcove'],[.275,'Glass floor','A window to the reef at the foot of the bed'],[.33,'The bed','Mosaic-timber wardrobes behind'],[.42,'The bathroom','Free-standing tub by the blinds'],[.50,'Shower','Rain shower on a glass-mosaic spine'],[.62,'Back through the suite',''],[.745,'The covered terrace','Day bed under the rafters'],[.86,'The sun deck','Loungers, and steps into the sea'],[.965,'The lagoon','']];
const CAPH={'The bed':['Honeymoon turndown','Rose petals, towel swans and a palm-leaf greeting'],'The bathroom':['The petal bath','Rose petals, frangipani and candlelight'],'The covered terrace':['Champagne for two','Fresh roses and a bottle on ice']},CAPD={'The lagoon':['Sunset over the lagoon',''],'The sun deck':['The sun deck','Last light on the water']};
function startTour(from=0){mode='tour';tourT=from;tourPaused=false;started=false;setTimeout(()=>started=true,400);UI.mode('tour');UI.paused(false);document.exitPointerLock?.()}
function pauseTour(){tourPaused=!tourPaused;UI.paused(tourPaused)}
function exitTour(){if(mode!=='tour')return;mode='walk';yaw=vyaw;pitch=vpitch;UI.mode('walk');UI.caption();unstick()}
function unstick(){for(let k=0;k<60&&!free(pos.x,pos.y);k++){const a=k*2.4,r=.03*k/3;if(free(pos.x+Math.cos(a)*r,pos.y+Math.sin(a)*r)){pos.x+=Math.cos(a)*r;pos.y+=Math.sin(a)*r}}}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function tourAt(u){const n=TP.length-1,f=Math.min(n-1e-4,u*n),i=f|0,k=f-i;const p=curve.getPoint(Math.min(u,1));
  const g=j=>TD[Math.max(0,Math.min(n,j))];const d=new THREE.Vector3();const w=[(1-k)**3/6,(3*k**3-6*k*k+4)/6,(-3*k**3+3*k*k+3*k+1)/6,k**3/6];for(let j=0;j<4;j++)d.addScaledVector(g(i-1+j),w[j]);d.normalize();
  return{p,yaw:Math.atan2(-d.x,d.y),pitch:Math.asin(d.z)*.75}}

/* ---------- hotspots ---------- */
const HS=[['bed','The Bed','King bed on a floating timber plinth, dressed in satin-stripe linen with a velvet runner.',.11,3.0,.5,0],
['bed','Honeymoon Turndown','Two towel swans inside a heart of rose petals, and a greeting in palm leaf.',.11,2.98,.70,1],['bath','The Petal Bath','Rose petals and frangipani on the water, candles at the foot of the tub.',3.06,1.35,.5,1],['deck','Champagne at Sunset','A bottle on ice, fresh roses and two glasses at the rail.',1.17,6.42,.80,1],
['bed','Day Bed & Swirl Panel','A deep sofa set in an alcove, against a carved panel of overlapping spirals.',-1.9,3.2,.62],
['bed','Glass Floor','A framed glass panel looks straight down to the lagoon.',.07,4.05,.03],
['bed','Writing Desk','Slatted luggage benches on both sides; leather chair and brass lamp.',.1,1.9,.66],
['bed','Wardrobe','Three doors faced in raised mosaic timber.',1.2,1.02,1.05],
['bed','Minibar','Lit shelves for glasses, coffee machine and wine.',-.82,.95,1.0],
['bed','Media Corner','Television on a walnut console, angled to the bed.',1.38,4.3,.8],
['bath','Free-standing Tub','Set beneath a wide window with timber blinds.',3.06,1.35,.5,0],
['bath','Twin Vanity','Two vessel basins on dark timber, with travertine behind.',3.45,-.45,.72],
['bath','Rain Shower','Walk-in shower with a glass-mosaic spine.',1.35,-.85,1.1],
['deck','Terrace Day Bed','Shaded outdoor sofa behind a timber privacy screen.',-1.75,5.95,.55],
['deck','Dining for Two','Round teak table with woven chairs.',1.17,6.42,.62,0],
['sun','Sun Loungers','Two woven loungers inside a louvred privacy fence.',3.9,4.2,.38],
['sun','Steps to the Lagoon','Private stairs lead down into the water.',3.4,6.9,.25],
['jetty','Your Front Door','Wooden bowl for rinsing sandy feet; the villa door stands open.',.1,.1,1.1]];
HS.forEach(h=>h.w=V(h[3],h[4],h[5]));UI.hotspots(HS,i=>UI.info(HS[i]));
function drawHS(z){const v=new THREE.Vector3();const jet=pos.y<-.9;HS.forEach((h,i)=>{let on=mode==='walk'&&UI.hsOn&&(h[6]===undefined||h[6]===+VIEW.hm)&&(jet?h[0]==='jetty':(h[0]===z||(h[0]==='deck'&&z==='sun'&&pos.y>5)||(h[0]==='sun'&&z==='deck'&&pos.x>1.4)));
  if(on){const d=h.w.distanceTo(camera.position);v.copy(h.w).project(camera);on=d<7.5&&d>.5&&v.z<1&&Math.abs(v.x)<.95&&Math.abs(v.y)<.92;if(on)UI.place(i,(v.x*.5+.5)*innerWidth,(-v.y*.5+.5)*innerHeight,Math.max(.75,1.15-d*.06))}UI.showHS(i,on)})}

/* ---------- loop ---------- */
let bob=0;
function step(dt){
  if(mode==='tour'){if(!tourPaused){const e=Math.min(1,Math.min(tourT*60+.15,(1-tourT)*50+.12));tourT=Math.min(1,tourT+dt/TLEN*e)}
    const a=tourAt(tourT);pos.set(a.p.x,a.p.y);const k=1-Math.exp(-dt*5);vyaw+=wrap(a.yaw-vyaw)*k;vpitch+=(a.pitch-vpitch)*k;
    let c=CAP[0];for(const q of CAP)if(tourT>=q[0])c=q;if(VIEW.hm&&CAPH[c[1]])c=[0,...CAPH[c[1]]];if(VIEW.dusk&&CAPD[c[1]])c=[0,...CAPD[c[1]]];UI.caption(c[1],c[2],tourT);if(tourT>=1&&!tourPaused){exitTour()}}
  else if(mode==='walk'){
    let f=(key.f||0)-(key.b||0)+joy.y,s=(key.r||0)-(key.l||0)+joy.x;const l=Math.hypot(f,s);if(l>1){f/=l;s/=l}
    const sp=(run?2.0:1.15)/S*1.15;const tx=(-Math.sin(yaw)*f+Math.cos(yaw)*s)*sp,ty=(Math.cos(yaw)*f+Math.sin(yaw)*s)*sp;
    const k=1-Math.exp(-dt*(l>.01?8:10));vel.x+=(tx-vel.x)*k;vel.y+=(ty-vel.y)*k;
    const n=Math.max(1,Math.ceil(vel.length()*dt/.04));for(let i=0;i<n;i++){const dx=vel.x*dt/n,dy=vel.y*dt/n;if(free(pos.x+dx,pos.y+dy)){pos.x+=dx;pos.y+=dy}else if(free(pos.x+dx,pos.y))pos.x+=dx,vel.y*=.5;else if(free(pos.x,pos.y+dy))pos.y+=dy,vel.x*=.5;else vel.multiplyScalar(.3)}
    const q=1-Math.exp(-dt*32);vyaw+=wrap(yaw-vyaw)*q;vpitch+=(pitch-vpitch)*q}
  else{const t=G.uTime.value;vyaw=.02+.05*Math.sin(t*.12);vpitch=-.03;pos.set(.05,-6.25+.2*Math.sin(t*.1))}
}
function apply(dt){
  const sp=mode==='walk'?vel.length():mode==='tour'&&!tourPaused?.35:0;bob+=dt*sp*7.2;
  camera.position.copy(V(pos.x,pos.y,0));camera.position.y=EYE+Math.sin(bob)*.011*Math.min(1,sp*1.6);
  camera.rotation.set(vpitch,vyaw,0,'YXZ');const fov=(camera.aspect<1?74:64)-zoom;if(Math.abs(camera.fov-fov)>.05){camera.fov+=(fov-camera.fov)*Math.min(1,dt*8);camera.updateProjectionMatrix()}
  const z=zoneAt(pos.x,pos.y),E=EX[z],k=TEST?1:1-Math.exp(-dt*1.9);ev*=Math.pow(E.ev/ev,k);outK*=Math.pow(E.out/outK,k);G.uOut.value=outK;inK*=Math.pow((E.in||1)/inK,k);G.uIn.value=inK;
  mirrors[0].visible=z==='bath';mirrors[1].visible=z==='bed'||z==='deck';if(z!==lastZ){lastZ=z;const t=ORDER[z];for(const o of inner)o.renderOrder=t[o.userData.at]}camera.updateMatrixWorld();
  G.uCamOut.value=z==='bed'||z==='bath'?0:1;Sound.zone(z);drawHS(z);return z}
let frame=0;function render(){frame++;renderer.info.reset();G.uEV.value=ev;nb.cull(camera,lite?15:-1);renderer.render(scene,camera)}
let last=0,sdt=.0167;
function loop(now){requestAnimationFrame(loop);const ms=last?now-last:16.7;last=now;govern(ms);const raw=Math.min(.1,ms/1000);sdt+=(raw-sdt)*.35;const dt=raw>.05?raw:sdt;G.uTime.value+=dt;step(dt);apply(dt);render()}

/* ---------- ui wiring ---------- */
UI.wire({tour:()=>{startTour(0);Sound.start()},walk:()=>{mode='walk';pos.set(.06,-4.3);yaw=pitch=vyaw=0;pitch=vpitch=-.03;UI.mode('walk');Sound.start()},pause:pauseTour,exit:exitTour,
  reset:()=>{if(mode==='tour'){startTour(0);return}pos.set(.06,-4.3);yaw=vyaw=0;pitch=vpitch=-.03;zoom=0;vel.set(0,0);mode='walk';UI.mode('walk')},home:()=>{mode='idle';UI.mode('idle');document.exitPointerLock?.()},
  go:(x,y,a)=>{UI.flash();setTimeout(()=>{pos.set(x,y);yaw=vyaw=a;pitch=vpitch=-.05;vel.set(0,0);mode='walk';UI.mode('walk')},260)},sound:()=>Sound.toggle(),dusk:()=>setView({...VIEW,dusk:!VIEW.dusk}),light:d=>setView({...VIEW,dusk:d}),hm:()=>setView({...VIEW,hm:!VIEW.hm}),full:()=>{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{})},joy:(x,y)=>joy.set(x,y),touch:isTouch});
window.__v={set PRO(v){PRO=v;probes()},VIEW,setView,applyView,LITS,EXS,EMIT,get hm(){return hmRoot},get flames(){return flames},resize,govern,get scale(){return scale},get lite(){return lite},PROBE,scene,camera,renderer,V,free,zoneAt,EX,G,HS,get mode(){return mode},get pos(){return pos},get tourT(){return tourT},key,
  startTour,exitTour,pauseTour,step:(dt)=>{step(dt);apply(dt)},mats,
  shot(x,y,a,p,fov){mode='walk';pos.set(x,y);yaw=vyaw=a;pitch=vpitch=p||0;vel.set(0,0);apply(.016);if(fov){camera.fov=fov;camera.updateProjectionMatrix()}render()},
  shotAt(u){const a=tourAt(u);mode='walk';pos.set(a.p.x,a.p.y);yaw=vyaw=a.yaw;pitch=vpitch=a.pitch;apply(.016);render()},setEV(z,e,o){EX[z]={ev:e,out:o}}};
build().then(()=>{window.__ready=true;if(TEST){step(.016);apply(.016);render()}else requestAnimationFrame(loop);UI.ready()}).catch(e=>{console.error(e);UI.fail(e)});
