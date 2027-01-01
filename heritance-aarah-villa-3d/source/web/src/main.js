import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {MD,LMAX,LMAX2,COL,SEAD,DUSK,HMH,V4H,V6H,LIFEH,LIFE6H,AIRH} from './data.js';
import {COMMON,VERT,FRAG,THATCH_F,SKY_F,SEA_V,SEA_F,FLAME_V,FLAME_F,TUB_F} from './glsl.js';
import {thatchGeo,buildNeighbours,bayGeo} from './outside.js';
import {UI} from './ui.js';
import {Sound} from './sound.js';
import {makeParts} from './parts.js';
import {makeWater} from './water.js';
import {makeSea} from './sealife.js';
import {lifeSpots} from './life6.js';
import {makePeople,BAY} from './people.js';
import {makeMusic} from './music.js';
import {makeTV} from './tv.js';
import {makeButler,measure} from './butler.js';
import {makeEscort} from './escort.js';
import {makeAir} from './air.js';
import {SHOTS} from './drone.js';
import {Voice} from './voice.js';

const S=1.33, Q=new URLSearchParams(location.search);
export const V=(x,y,z=0)=>new THREE.Vector3(x*S,z*S,-y*S);      // villa plan units -> world
const isTouch=matchMedia('(pointer:coarse)').matches||Q.has('touch');
const VIEW={dusk:/sunset|dusk/i.test(Q.get('view')||''),hm:/honeymoon/i.test(Q.get('view')||'')},AUTO=/drone/i.test(Q.get('view')||'');       // ?view=sunset,honeymoon opens the page that way; ?view=drone starts the drone film by itself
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
const ALL=window.FILES||Object.keys(A),LAZY={day:/^(lm_|sky\.)/,dusk:/^(ls_|sky2)/,hm:/^(hx_|petal|leaf|lantern|hm\.)/,snd:/^snd_/,sea:/^life/,box:/^(v4b\.|goods)/,btl:/^(ppl_)?btl/,vo:/^vo_/,ppl:/^ppl(?!_btl)/,mu:/^mu_/,vid:/^tvf/,air:/^air/},have={day:!VIEW.dusk,dusk:VIEW.dusk,hm:VIEW.hm,snd:false,sea:false,box:false,btl:false,vo:false,ppl:false,mu:false,vid:false,air:false};   // the other light and the honeymoon props load when they are first asked for
const keys=ALL.filter(k=>Object.keys(LAZY).every(s=>!LAZY[s].test(k)||have[s]));let done=0;const total=keys.length+5;
const tick0=()=>{done++;UI.progress(done/total)},tick=tick0;
const b64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const TEX={};
async function bytes(k){ // embedded in the offline file, separate files on the web
  if(A[k]){const u=b64(A[k]);if(!/^mu_/.test(k))delete A[k];return u}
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
    if(small&&/^ppl_/.test(n))bmp=await createImageBitmap(bmp,{resizeWidth:bmp.width/2,resizeHeight:bmp.height/2,resizeQuality:'high',...o});
    if(small&&bmp.width>1024&&!/^(l[ms]_|tv_)/.test(n))bmp=await createImageBitmap(bmp,{resizeWidth:bmp.width/2,resizeHeight:bmp.height/2,resizeQuality:'high',...o});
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


const G={uRp:{value:new Float32Array(48)},uRg:{value:new Float32Array(8)},uUW:{value:null},uUWK:{value:0},uPV:{value:new THREE.Matrix4()},uGf:{value:new THREE.Vector4(.09,-4.45,4.2,1)},uGfC:{value:new THREE.Vector3()},uGz:{value:0},uUw:{value:0},uFogA:{value:new THREE.Vector3(.185,.072,.054)},uFogC:{value:new THREE.Vector3()},uTime:{value:0},uSun:{value:SUN},uEV:{value:1},uOut:{value:1},uIn:{value:1},uLin:{value:0},uRes:{value:new THREE.Vector2(1,1)},uSky:{value:null},uNoise:{value:null},uMask:{value:null},uMaskM:{value:new THREE.Matrix4()},uA:{value:null},uB:{value:null},uSand:{value:null},uReef:{value:null},uSl:{value:new THREE.Vector2()},uCamOut:{value:0},uSeaMap:{value:null},uMask2:{value:null},uMask2M:{value:new THREE.Matrix4()},uAirK:{value:0},uWake:{value:new THREE.Vector4()}};
const v3=(...a)=>({value:new THREE.Vector3(...a)});
const LITS=[{uSunC:[1.75,1.66,1.50],uAmb0:[.288,.302,.302],uAmb1:[.612,.706,.864],uSkyK:[3.22,3.46,3.84],uHalo:[1,.93,.82],uDisc:[18,16,13],uIsl:[.42,.55,.62],uSeaL:[1.155,1.10,1.012],uSeaA:[.34,.42,.50],uScat:[.060,.130,.182],uFar:[.088,.158,.228],uGl:[1,.95,.86],uNd:[1,1,1],uNs:[1.05,1.05,1.05],uGfC:[.30,.305,.285],uFogC:[.050,.250,.335],uDeep:[.020,.082,.170]},
 {uSunC:[.40,.196,.080],uAmb0:[.085,.066,.062],uAmb1:[.200,.172,.180],uSkyK:DUSK.K,uHalo:[1.5,.60,.15],uDisc:[26,11.5,2.9],uIsl:[.085,.060,.075],uSeaL:[.24,.13,.07],uSeaA:[.075,.072,.098],uScat:[.012,.030,.046],uFar:[.020,.032,.058],uGl:[.62,.27,.08],uNd:[.60,.525,.55],uNs:[.86,.82,.84],uGfC:[.36,.50,.50],uFogC:[.030,.105,.150],uDeep:[.010,.022,.046]}];
const LMT=at=>TEX[(VIEW.dusk?'ls_':'lm_')+at],LMX=at=>(VIEW.dusk?LMAX2:LMAX)[at];
for(const k in LITS[0]){const v=v3(...LITS[+VIEW.dusk][k]);if(G[k])G[k].value.copy(v.value);else G[k]=v}
const SHARED=['uUw','uFogA','uFogC','uTime','uSun','uEV','uOut','uIn','uLin','uRes','uSky','uSunC','uAmb0','uAmb1','uSkyK'];

/* ---------- materials : baked light + one small shader ---------- */
const ZONE={vbed:'bed',vbath:'bath',vout:'out',bed:'bed',furn:'bed',bath:'bath',ext:'out',extf:'out',jet:'out',hbed:'bed',hbath:'bath',hout:'out'};
const PROBE={bed:{pos:V(.1,3.0,1.05),box:[V(-1.75,5.15,0),V(2.05,.95,2.6)],dom:new THREE.Vector3(.05,.45,-1)},
             bath:{pos:V(2.75,.6,1.05),box:[V(2.02,2.4,0),V(3.64,-1.28,2.22)],dom:new THREE.Vector3(.75,.35,-.65)},
             shw:{pos:V(1.66,-.80,1.28),box:[V(1.005,-.46,0),V(2.05,-1.26,2.22)],dom:new THREE.Vector3(1,.35,.1)},
             wc:{pos:V(1.72,.10,1.02),box:[V(1.005,.42,0),V(2.05,-.45,2.22)],dom:new THREE.Vector3(1,.45,-.1)},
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
  if(VIEW.dusk){if(n==='lamp6')return[4.2,3.2,2.05];if(d.e)return[2.0,1.15,.50];if(n==='shade')return[.17,.105,.048];if(n==='lampglass')return[.42,.29,.165];if(n==='lampout')return[2.4,1.45,.68];if(n==='bulb')return[2.2,1.35,.62];
    if(n==='blind')return[.0022,.0011,.0005];if(n==='curtain'&&zone==='bed')return[.0055,.0030,.0016];if(n==='sheer')return[.018,.0105,.0060];return[0,0,0]}
  if(n==='lamp6')return[5.2,4.5,3.4];  if(d.e)return[3.2,2.0,.95];if(n==='blind')return[.0042,.0026,.0019];if(n==='curtain'&&zone==='bed')return[.006,.0058,.0054];if(n==='sheer')return[.03,.03,.031];if(n==='shade')return[.012,.010,.007];return[0,0,0]}
export function makeMat(name,atlas,o={}){
  const key=name+'|'+atlas+(o.k||'');if(mats[key])return mats[key];
  const d=MD[name]||{c:[128,128,128]},zone=ZONE[atlas]||'out',P=PROBE[o.probe||zone],[su,sv]=d.s||[1,1];
  const lm=o.lm!==false&&!Q.has('nolm')&&!d.e&&LMT(atlas)||null,fab=FAB.test(name),matt=MATT.test(name);
  const c=new THREE.Color().setRGB(...(d.c||[255,255,255]).map(v=>v/255),THREE.SRGBColorSpace);const n=d.tex||d.n;
  const u={uTint:{value:new THREE.Vector3(c.r,c.g,c.b)},uEmit:{value:new THREE.Vector3()},uRep:{value:new THREE.Vector2(1/su,1/sv)},uRough:{value:d.tex&&TEX[d.tex+'_n']?1:d.r??.8},uMetal:{value:d.metal?1:0},
    uSpec:{value:fab?0:matt?.12:COAT[name]?SPEC[name]||1:name==='stile'?.10:name==='rattan'?1.15:name==='blackmetal'?.6:name==='ceramic6'?1.4:name==='seat6'?1.2:d.metal?1:.9},uCn:{value:COAT[name]??1},uFuzz:{value:fab?(/velvet|terry|navy/.test(name)?1.1:.38):0},uNk:{value:NK[name]??.8},uOp:{value:d.op||1},
    uLM:{value:lm?LMX(atlas):1},uSunK:{value:1},uRef:{value:REF(zone)},uDom:{value:P.dom},uDomK:{value:zone==='out'?.9:1.25},uEnvK:{value:1},uEnv:P.env,uLmap:{value:lm},uMap:{value:d.tex?TEX[d.tex+'_c']:null},uNrm:{value:n?TEX[n+'_n']||null:null}};
  for(const k of SHARED)u[k]=G[k];
  if(P.box){u.uB0={value:P.box[0]};u.uB1={value:P.box[1]};u.uBP={value:P.pos}}
  if(d.e)u.uTint.value.set(0,0,0);u.uEmit.value.set(...EMIT(name,zone,d));
  const D={ZONEK:zone==='out'?'uOut':'uIn'};if(lm)D.USE_LM='';if(o.vl){D.USE_VL='';u.uVL={value:1}}if(atlas==='hout')u.uEnv=PROBE.deck.env;if(atlas==='vout')u.uEnv=PROBE.out.env;if(lm&&PREMUL)D.PREMUL='';if(u.uMap.value)D.USE_TEX='';if(u.uNrm.value)D.USE_NRM='';if(P.box)D.BOXP='';if(zone==='bath'&&!o.probe)D.INB='';if(d.dbl)D.DBL='';if(zone==='out'&&!fab)D.SUNSPEC='';if(fab||/plaster|stucco|ceil|paper|aqua|conc|pile/.test(name))D.NOSPEC='';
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
/* frosted glass : light from both sides, a blurred idea of what stands behind it, green edges */
function frostMat(){const P=PROBE.bath,a=74*Math.PI/180;return new THREE.ShaderMaterial({uniforms:{...pick(),env:P.env,uB0:{value:P.box[0]},uB1:{value:P.box[1]},uBP:{value:P.pos},uN0:{value:new THREE.Vector3(Math.sin(a),0,-Math.cos(a))}},
  vertexShader:`uniform vec3 uN0;varying vec3 vW,vN;varying float vE,vH;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;vE=1.-abs(dot(normalize(normal),uN0));vH=position.y;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:COMMON+`uniform samplerCube env;uniform vec3 uB0,uB1,uBP;varying vec3 vW,vN;varying float vE,vH;
   vec3 far(vec3 d,float l){vec3 a=(uB1-vW)/d,b=(uB0-vW)/d,m=max(a,b);float t=max(min(min(m.x,m.y),m.z),.2);return min(textureLod(env,vW+d*t-uBP,l).rgb,vec3(1.5));}
   void main(){vec3 v=normalize(vW-cameraPosition),n=normalize(vN);if(dot(n,v)>0.)n=-n;float nv=max(dot(-v,n),0.),f=.04+.96*pow(1.-nv,5.);
     vec3 a=far(normalize(n+vec3(0.,.25,0.)),6.2),b=far(normalize(v-n*.35),5.0),c=vec3(.70,.80,.745)*(a*.50+b*.42)*mix(.90,1.04,smoothstep(.1,2.2,vH));
     c=mix(c,vec3(.16,.36,.27)*(a*.7+b*.5),smoothstep(.6,.9,vE));c+=far(reflect(v,n),2.6)*f*.55;gl_FragColor=vec4(fin(c*uIn),1.);}`})}
const uWin={value:0},signD={value:1};const pick=()=>{const u={};for(const k of SHARED)u[k]=G[k];return u};

/* ---------- sea & sky ---------- */
const SEA=-1.75*S;
function buildSea(){
  const nr=isTouch||WEAK?60:96,na=isTouch||WEAK?104:160,p=[],ix=[];p.push(0,0,0);for(let i=1;i<=nr;i++){const t=i/nr,r=t<.85?62*Math.pow(t/.85,1.35):62*Math.pow(30000/62,(t-.85)/.15);for(let j=0;j<na;j++){const a=j/na*Math.PI*2;p.push(Math.cos(a)*r,0,Math.sin(a)*r)}}
  for(let j=0;j<na;j++)ix.push(0,1+(j+1)%na,1+j);for(let i=0;i<nr-1;i++)for(let j=0;j<na;j++){const a=1+i*na+j,b=1+i*na+(j+1)%na;ix.push(a,b,a+na,b,b+na,a+na)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);
  const o=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:G,vertexShader:SEA_V,fragmentShader:SEA_F}));o.position.y=SEA;o.renderOrder=8;o.frustumCulled=false;scene.add(o);return o}
function buildSky(){
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:G,vertexShader:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,fragmentShader:SKY_F});
  const o=new THREE.Mesh(new THREE.SphereGeometry(10,48,24),m);o.frustumCulled=false;o.renderOrder=9;scene.add(o);return o}
/* the villas as plain shapes: for their shadow on the lagoon, and (seen from the sun, with depth) for sunlight on the butler */
function silhouettes(rt,cam,more){const hid=[];scene.traverse(o=>{if(o.isMesh&&(o===sea||o===sky||o.userData.nomask||(more&&more(o)))&&o.visible){o.visible=false;hid.push(o)}});
  scene.overrideMaterial=new THREE.MeshBasicMaterial({color:0,side:THREE.DoubleSide});scene.background=new THREE.Color(1,1,1);
  renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,cam);renderer.setRenderTarget(null);scene.overrideMaterial=null;scene.background=null;hid.forEach(o=>o.visible=true)}
const clearThings=o=>glassMats.includes(o.material)||/^(sheer|frost)/.test(o.material?.name||'')||o.material?.transparent;
let maskRT=null,mask2=null,air=null;
/* the same for the whole lagoon: shadows of the other villas, of the palms and the trees */
function wideMask(){if(!air)return;const cam=new THREE.OrthographicCamera(-1,1,1,-1,1,1700),c=new THREE.Vector3(-150,0,130);cam.position.copy(c).addScaledVector(SUN,800);cam.lookAt(c);cam.updateMatrixWorld();const v=new THREE.Vector3(),I=cam.matrixWorldInverse;let a=1e9,b=-1e9,d=1e9,e=-1e9;
  for(const x of[-525,222])for(const z of[-58,362])for(const y of[-2.4,17]){v.set(x,y,z).applyMatrix4(I);a=Math.min(a,v.x);b=Math.max(b,v.x);d=Math.min(d,v.y);e=Math.max(e,v.y)}cam.left=a;cam.right=b;cam.bottom=d;cam.top=e;cam.updateProjectionMatrix();
  const lo=isTouch||WEAK;mask2||=new THREE.WebGLRenderTarget(lo?2048:4096,lo?1024:2048,{format:THREE.RedFormat,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false});
  const hid=[],vis=[air.isle,...air.far].map(g=>[g,g.visible]);for(const [g] of vis)g.visible=true;scene.traverse(o=>{if(o.isMesh&&o.visible&&(o===sea||o===sky||o.userData.nocast||o.userData.nomask&&!o.userData.air||clearThings(o))){o.visible=false;hid.push(o)}});for(const r of[ppl?.root,btl?.root])if(r?.visible){r.visible=false;hid.push(r)}nb.cull(cam,-1);
  scene.overrideMaterial=new THREE.MeshBasicMaterial({color:0,side:THREE.DoubleSide});scene.background=new THREE.Color(1,1,1);renderer.setRenderTarget(mask2);renderer.clear();renderer.render(scene,cam);scene.overrideMaterial=null;scene.background=null;
  const ac=renderer.autoClear;renderer.autoClear=false;renderer.render(air.palms,cam);renderer.autoClear=ac;renderer.setRenderTarget(null);hid.forEach(o=>o.visible=true);for(const [g,q] of vis)g.visible=q;
  G.uMask2.value=mask2.texture;G.uMask2M.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)}
function waterMask(){ // silhouette of the villas seen from the sun: their shadow on the lagoon
  const cam=new THREE.OrthographicCamera(-40,40,26,-26,1,300);const c=V(1.2,2,0);cam.position.copy(c).addScaledVector(SUN,120);cam.lookAt(c);cam.updateMatrixWorld();
  const rt=maskRT||=new THREE.WebGLRenderTarget(2048,1332,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  silhouettes(rt,cam);
  G.uMask.value=rt.texture;G.uMaskM.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)}

/* ---------- scene ---------- */
let sea,sky,nb,mirrors=[];const extParts=[],inner=[],MOVERS=[];let parts,water,life,ppl,btl,escort,music,tv;
/* three old bottles make room for the wine, the ice bucket and the spirits (plan units) */
const OLDB=[[-1.125,-1.055,.665,.735,.672,.918],[-.990,-.910,.660,.740,.672,.935],[-.735,-.585,.595,.665,1.128,1.300],
  [1.13,1.62,-.06,.28,-.01,.67],[1.135,1.151,.04,.18,.69,.79],[1.55,1.81,.28,.405,.55,.78],[1.28,1.58,4.12,4.42,.29,.41]];      // and the first toilet, its paper and the plain speaker make room for the new ones
function cut(o,mn){if(!/^(wine|red|white|paper|bottleglass|ceramic|blackplastic|chrome|speaker|gold)$/.test(mn)||!o.geometry.index)return;const p=o.geometry.attributes.position,ix=o.geometry.index,v=new THREE.Vector3(),k=[],inb=i=>{v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);const x=v.x/S,y=-v.z/S,z=v.y/S;return OLDB.findIndex(b=>x>b[0]&&x<b[1]&&y>b[2]&&y<b[3]&&z>b[4]&&z<b[5])};
  for(let i=0;i<ix.count;i+=3){const a=inb(ix.getX(i));if(a>=0&&inb(ix.getX(i+1))===a&&inb(ix.getX(i+2))===a)continue;k.push(ix.getX(i),ix.getX(i+1),ix.getX(i+2))}if(k.length<ix.count)o.geometry.setIndex(k)}
/* the bedroom's wall panel ran on into the toilet room and hid its tiled wall: it ends where the tiles begin */
function slab(o,X=1.0){const g=o.geometry,p=g.attributes.position,ix=g.index,T=['uv','uv1'].map(n=>g.attributes[n]).filter(Boolean),v=new THREE.Vector3(),inv=o.matrixWorld.clone().invert(),P=i=>{v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);return[v.x/S,-v.z/S,v.y/S]},k=[],Q=new Map();
  for(let i=0;i<ix.count;i+=3){const t=[0,1,2].map(j=>ix.getX(i+j)),q=t.map(P),x=q.map(a=>a[0]),y=q.map(a=>a[1]),x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y);
    if(y0>.325&&y1<.4305&&x1>X+.2&&x1<2.2){if(x0>X+.2){if(y0<.335)continue}else if(y0<.335||y1-y0>.05)t.forEach((a,j)=>Q.set(a,q[j]))}k.push(...t)}
  const L=[...Q],R=L.filter(([,a])=>a[0]>X+.2);for(const [i,a] of R){const w=L.filter(([,b])=>b[0]<X-.2).sort((b,c)=>Math.hypot(b[1][1]-a[1],b[1][2]-a[2])-Math.hypot(c[1][1]-a[1],c[1][2]-a[2]))[0];if(!w)continue;const j=w[0],f=(X-w[1][0])/(a[0]-w[1][0]);
    v.set(X*S,a[2]*S,-a[1]*S).applyMatrix4(inv);p.setXYZ(i,v.x,v.y,v.z);for(const u of T)u.setXY(i,u.getX(j)+(u.getX(i)-u.getX(j))*f,u.getY(j)+(u.getY(i)-u.getY(j))*f)}
  g.setIndex(k);p.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();return R.length}
function gate(o){const p=o.geometry.attributes.position,ix=o.geometry.index,v=new THREE.Vector3(),k=[],q=i=>{v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);const x=v.x/S,y=-v.z/S,d=.18*Math.cos(.06*x),l=Math.hypot(1,d),e=(y-yc(x))*S/l,f=x+d/l*e/S;return e<-.9&&f>BAY.x0-.01&&f<BAY.x1+.01};for(let i=0;i<ix.count;i+=3)if(!(q(ix.getX(i))&&q(ix.getX(i+1))&&q(ix.getX(i+2))))k.push(ix.getX(i),ix.getX(i+1),ix.getX(i+2));o.geometry.setIndex(k)}
const pause_=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>r();c.port2.postMessage(0)});
let tvMesh=null,bay=null;
async function build(){
  UI.progress(0,'Unpacking materials');await loadTextures();
  G.uNoise.value=noiseTex();G.uSky.value=TEX[VIEW.dusk?'sky2':'sky'];G.uA.value=TEX.seaA;G.uB.value=TEX.seaB;G.uSand.value=TEX.sand_c;G.uReef.value=TEX.reef_c;G.uSl.value.set(SEAD.seaA.m,SEAD.seaB.m);
  const L=new GLTFLoader();L.setMeshoptDecoder(MeshoptDecoder);
  UI.progress(done/total,'Raising the villa');
  for(const file of['villa.glb','props.glb']){
  const g=await L.parseAsync((await bytes(file)).buffer,'');tick();
  const root=g.scene;scene.add(root);root.updateMatrixWorld(true);
  const gone=[];root.traverse(o=>{if(!o.isMesh)return;let n=o;while(n.parent!==root)n=n.parent;const [at,part]=n.name.split('~'),mn=o.material.name;if(part==='entry'){gone.push(o);return}if(part)MOVERS.push([part,o]);cut(o,mn);if(at==='bed'&&mn==='plaster')window.__slab=slab(o);if(at==='jet'&&mn==='jettyedge')gate(o);
    if(at.startsWith('G_')){
      o.userData.nomask=at!=='G_frost';if(mn==='mirror'){o.visible=false;return}
      if(mn==='frost'){o.material=frostMat();MOVERS.push(['wcdoor',o]);return}
      if(mn==='tvscreen'){o.material=new THREE.ShaderMaterial({uniforms:{...pick(),t:{value:TEX.tv_c},tV:{value:TEX.tv_c},uV:{value:0},uW:{value:0},env:PROBE.bed.env},vertexShader:`varying vec2 vU;varying vec3 vW,vN;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
        fragmentShader:COMMON+`uniform sampler2D t,tV;uniform float uV,uW;uniform samplerCube env;varying vec2 vU;varying vec3 vW,vN;void main(){vec3 v=normalize(vW-cameraPosition),n=normalize(vN);if(dot(n,v)>0.)n=-n;float f=.04+.96*pow(1.-max(dot(-v,n),0.),5.);vec3 s=texture2D(tV,vU).rgb,p=mix(texture2D(t,vU).rgb,s*(s*(s*.305306+.682171)+.012523),uV),r=textureLod(env,reflect(v,n),1.5).rgb*f*.8;
          vec3 c=fin(p*.105*mix(1.,1.0,uV)+r);gl_FragColor=vec4(mix(c,mix(c,min(s+fin(r)*.35,1.),uV),uW*(1.-uLin)),1.);}`});tvMesh=o;return}
      o.material=mn==='glassfloor'?glassMat('bed',{tint:[.7,.95,.9],a:.012,k:.30}):mn==='bowlwater'?glassMat('out',{tint:[.5,.55,.55],a:.25}):mn==='bottleglass'?glassMat('bed',{a:.10,f0:.10,k:1.6}):glassMat('bed',{a:.02,k:.22});
      o.renderOrder=3;return}
    o.material=makeMat(mn,at);o.userData.z=ZONE[at];o.userData.at=at;inner.push(o);if(at==='ext')extParts.push(o)});for(const o of gone)o.parent.remove(o)}
  parts=makeParts({scene,S,V,move:V4H.move,camera,inner,Sound,UI,onWater:(id,on)=>water.set(id,on),link:openChat,zoneNow:()=>lastZ,actions:{glass:kneel,sea:walkIn,tv:watchTV,cart:sitIn,stereo:()=>{const n=music?.tap();UI.note(n?'Playing '+n:'Music off')}}});parts.by.stereo.txt=()=>music?.next()||'Play music';parts.by.cart.when=()=>!!ppl?.mine&&!ride;
  {const p=[],n=[],t=[],l=[],ix=[];for(const [x0,x1,y0,y1] of [[-1.18,-.455,.88,1.002],[.616,1.824,.94,1.002],[-1.598,-1.203,.94,1.002]]){const k=p.length/3;for(const [x,y,q] of [[x0,y0,.42],[x1,y0,.42],[x1,y1,1],[x0,y1,1]]){p.push(x*S,-.0012,-y*S);n.push(0,1,0);t.push(x*S,y*S);l.push(q,q*.96,q*.9,0)}ix.push(k,k+1,k+2,k,k+2,k+3)}
   const g=new THREE.BufferGeometry(),f=(a,c)=>new THREE.Float32BufferAttribute(a,c);g.setAttribute('position',f(p,3));g.setAttribute('normal',f(n,3));g.setAttribute('uv',f(t,2));g.setIndex(ix);g.userData.L=[f(l,4),f(l,4)];const o=new THREE.Mesh(g,makeMat('floor','vbed',{vl:1,k:'gap'}));o.userData={z:'bed',at:'furn',lx:[.030,.016]};V4O.push(o);inner.push(o);scene.add(o)}      // the strip of floor in front of the cupboards
  {// the lay-by for the golf cart
   bay=bayGeo(S,BAY);const lx=[1.1,.32],put=(g,m,at)=>{const o=new THREE.Mesh(g,makeMat(m,'vout',{vl:1,k:'bay'}));o.userData={z:'out',at,lx};V4O.push(o);inner.push(o);scene.add(o)};put(bay.deck.geo(lx),'jetty','jet');put(bay.edge.geo(lx),'jettyedge','jet');
   const pg=new THREE.CylinderGeometry(1,1,1,18,1,true),P_=[],N_=[],U_=[],I_=[];const D_=[],E_=[];for(const [x,y,r] of bay.posts){const k=P_.length/3,a=pg.attributes;for(let i=0;i<a.position.count;i++){const h=a.position.getY(i)+.5,nx=a.normal.getX(i),nz=a.normal.getZ(i);P_.push(x*S+a.position.getX(i)*r*S,-.2-(1-h)*2.25,-y*S+a.position.getZ(i)*r*S);N_.push(nx,0,nz);U_.push(a.uv.getX(i)*.6,(1-h)*1.6);const s=Math.max(0,nx*SUNS[0].x+nz*SUNS[0].z)>0?.75:0,o=.55+.45*(1-h);D_.push(Math.sqrt(.42*o/1.1),Math.sqrt(.46*o/1.1),Math.sqrt(.50*o/1.1),s*(1-h));E_.push(Math.sqrt(.10*o/.32),Math.sqrt(.105*o/.32),Math.sqrt(.135*o/.32),0)}for(let i=0;i<pg.index.count;i++)I_.push(k+pg.index.getX(i))}
   const g=new THREE.BufferGeometry(),f=(a,c)=>new THREE.Float32BufferAttribute(a,c);g.setAttribute('position',f(P_,3));g.setAttribute('normal',f(N_,3));g.setAttribute('uv',f(U_,2));g.setIndex(I_);g.userData.L=[f(D_,4),f(E_,4)];put(g,'pile','jet')}
  tv=tvMesh&&makeTV({mesh:tvMesh,u:tvMesh.material.uniforms,files:ALL,bytes,ver:VER,web:!!window.FILES,Sound,S});UI.films=tv?.FILMS;
  UI.marks(parts.T);await buildV4(0);await buildV4(2);for(const [n,o] of MOVERS){if(/^G_/.test(o.name)||o.material?.name==='glass')o.userData.nobox=false;parts.add(n,o)}
  {// the soft shadow that the sign board throws on the wall behind it
   const g=new THREE.PlaneGeometry(1,1),q=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{uD:signD},vertexShader:'varying vec2 p;void main(){p=vec2(2.3+position.x*2.3,.95+position.y*1.5);gl_Position=projectionMatrix*viewMatrix*vec4(p.x*1.33,p.y*1.33,1.8128,1.);}',
     fragmentShader:'varying vec2 p;uniform float uD;float sd(vec2 q){vec2 d=abs(q-vec2(2.3,.95))-vec2(.875,.445);return length(max(d,0.))+min(max(d.x,d.y),0.);}void main(){float k=(1.-uD*.40*smoothstep(.014,-.010,sd(p-vec2(-.016,-.040))))*(1.-.26*exp(-max(sd(p),0.)/.050));gl_FragColor=vec4(vec3(k),1.);}',transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8}));q.frustumCulled=false;q.renderOrder=5;q.userData.nomask=true;scene.add(q)}
  water=makeWater({scene,S,V,pick,G,PROBE,Sound,low:isTouch||WEAK});
  if(VIEW.hm){UI.progress(done/total,'Laying out the petals');await buildHM();tick()}
  UI.progress(done/total,'Laying the thatch');await pause_();
  sky=buildSky();sea=buildSea();life=makeSea({scene,renderer,S,SEA,G,TEX,unpack,LIFEH,LIFE6H,bytes,yc,low:isTouch,WEAK,seaMesh:sea,more:bay.posts});life.stairs(V4O.filter(o=>o.userData.v4==='sea'));
  const tm=new THREE.ShaderMaterial({uniforms:{...pick(),uMap:{value:TEX.thatchcard_a},uCard:{value:1},uRep:{value:new THREE.Vector2(1,1)}},defines:{USE_COLOR:''},vertexShader:VERT.replace('attribute vec3 color;',''),fragmentShader:THATCH_F,side:THREE.DoubleSide});tm.vertexColors=true;tm.alphaToCoverage=true;
  const th=new THREE.Mesh(thatchGeo(S,isTouch?{step:.26,seg:1.6,fr:3}:{}),tm);th.renderOrder=2;scene.add(th);
  // the windows of the villas next door: dark glass that mirrors sky and sea, a curtain behind it, and lamp light after sunset
  const black=new THREE.ShaderMaterial({uniforms:{...pick(),uWin},vertexShader:`varying vec3 vW,vN,vL;varying float vI;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(instanceMatrix)*normal;vL=position;vI=fract(sin(instanceMatrix[3].x*12.99+instanceMatrix[3].z*7.23)*4375.5);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:COMMON+`uniform float uWin;varying vec3 vW,vN,vL;varying float vI;void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);float nv=max(dot(N,V),0.),F=.045+.955*pow(1.-nv,5.);vec3 R=reflect(-V,N);R.y=abs(R.y)+.015;
      float a=abs(N.x)>abs(N.z)?vL.z:vL.x;float fold=.5+.5*sin(a*46.+sin(a*13.)*1.4),part=smoothstep(.34,.40,abs(fract(a*.62+vI)-.5));vec3 cur=vec3(.58,.54,.47)*(.35+.65*fold)*(.55+.45*smoothstep(-.4,1.6,vL.y));
      vec3 am=mix(uAmb0,uAmb1,.5),room=vec3(.030,.026,.022)*am*3.;vec3 c=mix(room,cur*am*.34,part*.8);float lit=step(.35,vI)*uWin;c+=(mix(vec3(.30,.155,.06),cur*vec3(.75,.42,.17),part)*(.55+.45*smoothstep(1.9,.3,abs(vL.y-1.5))))*lit;
      c+=skyTex(normalize(R),2.2)*F*1.1;gl_FragColor=vec4(fin(c*uOut),1.);}`});
nb=await buildNeighbours(scene,extParts,{S,thatch:tm,makeMat,black,low:isTouch});tick();
  const RS={name:'M',uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null}},vertexShader:`uniform mat4 textureMatrix;varying vec4 q;void main(){q=textureMatrix*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform vec3 color;uniform sampler2D tDiffuse;varying vec4 q;void main(){gl_FragColor=vec4(texture2DProj(tDiffuse,q).rgb*vec3(.95,.965,.955),1.);}`};
  const mk=(w,h,p,tw,thh)=>{const r=new Reflector(new THREE.PlaneGeometry(w,h),{textureWidth:tw,textureHeight:thh,clipBias:.002,shader:RS,multisample:isTouch||WEAK?0:2});const rt=r.getRenderTarget();rt.texture.type=THREE.UnsignedByteType;rt.scissorTest=true;r.rotation.y=-Math.PI/2;r.position.copy(p);r.userData.nomask=true;scene.add(r);mirrors.push(r);return r};
  const lo=isTouch||WEAK;mk(1.57*S,.445*S,V(3.682,-.46,1.1225),lo?768:1024,lo?432:576);mk(.592*S,1.862*S,V(1.969,2.07,1.0),lo?512:768,lo?320:512);
  mirrors[1].updateMatrixWorld(true);parts.add('mirr',mirrors[1]);mirrors[0].updateMatrixWorld(true);
  // a mirror redraws the room, so it skips what it cannot show and draws only the rectangle that is on screen
  const q=new THREE.Vector4();
  mirrors.forEach((r,i)=>{const f=r.onBeforeRender,h=inner.filter(o=>o.userData.z===(i?'bath':'none')),rt=r.getRenderTarget(),W=rt.width,H=rt.height,g=r.geometry.parameters,half=isTouch||WEAK;let had=null;      // had: the part of the picture that was drawn last
    r.onBeforeRender=(a,b,c)=>{const mg=half||lite?.05:.004;
      let x0=1,x1=0,y0=1,y1=0;for(let k=0;k<4;k++){q.set((k&1?.5:-.5)*g.width,(k&2?.5:-.5)*g.height,0,1).applyMatrix4(r.matrixWorld).applyMatrix4(c.matrixWorldInverse).applyMatrix4(c.projectionMatrix);
        if(q.w<.02){x0=y0=0;x1=y1=1;break}const u=.5-.5*q.x/q.w,v=.5+.5*q.y/q.w;x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v)}
      if(had&&((lite&&frame%3)||(half&&(frame+i)%2))&&Math.max(0,x0)>=had[0]&&Math.max(0,y0)>=had[1]&&Math.min(1,x1)<=had[2]&&Math.min(1,y1)<=had[3])return;      // slow computers: not every time, but never with an empty edge
      had=[x0-mg,y0-mg,x1+mg,y1+mg];x0=Math.floor(Math.max(0,x0-mg)*W);y0=Math.floor(Math.max(0,y0-mg)*H);x1=Math.ceil(Math.min(1,x1+mg)*W);y1=Math.ceil(Math.min(1,y1+mg)*H);if(x1<=x0||y1<=y0)return;
      rt.scissor.set(x0,y0,x1-x0,y1-y0);nb.show(false);ppl?.show(false);const hv=h.filter(o=>o.visible);for(const o of hv)o.visible=false;const uk=G.uUWK.value,ur=G.uRes.value.x;G.uUWK.value=0;G.uRes.value.x=-1;f.call(r,a,b,c);G.uUWK.value=uk;G.uRes.value.x=ur;for(const o of hv)o.visible=true;nb.show(true);ppl?.show(true)}});
  UI.progress(.95,'Catching the light');await pause_();
  setLoads();scene.updateMatrixWorld(true);applyView();tick();
  resize();await renderer.compileAsync(scene,camera);
  // draw every room behind the loading screen: nothing stutters later, and two picture sizes show how sharp this graphics card can go
  const keep=[pos.x,pos.y];if(!TEST)await tune([[0,-6.3,0],[0,-4.3,0],[0,1.3,0],[.1,4.6,3.14],[2.4,1,-1.3],[2.6,.4,-2.6],[-.3,6.6,3],[2.8,5.7,-1.8]]);
  mode='idle';yaw=vyaw=0;pos.set(...keep);tick();UI.progress(1,'Ready')}
let PRO=.80,cubes=[];
function probes(){const old=cubes;cubes=[]; // what each room reflects
  const vis=[];scene.traverse(o=>{if(o.isMesh&&(mirrors.includes(o)||o===flames||o.userData.nomask||glassMats.includes(o.material))&&o.visible){o.visible=false;vis.push(o)}});
  G.uLin.value=1;G.uUWK.value=0;G.uOut.value=G.uIn.value=1;const blank=new THREE.WebGLCubeRenderTarget(4);for(const p of Object.values(PROBE))p.env.value=blank.texture;
  for(const pass of [0,1])for(const z of ['out','deck','bath','shw','wc','bed','sea']){if(z==='sea'&&!pass)continue;const p=PROBE[z];G.uOut.value=z==='out'||z==='sea'||z==='deck'?1:PRO;
    const rt=new THREE.WebGLCubeRenderTarget(256,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});cubes.push(rt);
    const c=new THREE.CubeCamera(.05,1500,rt);c.position.copy(p.pos);c.updateMatrixWorld(true);c.update(renderer,scene);p.next=rt.texture;if(pass||z)p.env.value=rt.texture}
  G.uLin.value=0;vis.forEach(o=>o.visible=true);cubes.slice(0,6).forEach(r=>r.dispose());cubes=cubes.slice(6);blank.dispose();old.forEach(r=>r.dispose())}

/* packed meshes: positions, normals, maps, colours and two sets of light per point */
const dec=(u,t,n,s,[o,l],m,f)=>{const b=new Uint8Array(n*s);MeshoptDecoder.decodeGltfBuffer(b,n,s,u.subarray(o,o+l),m,f);return new t(b.buffer)};
function unpack(u,g){const G_=new THREE.BufferGeometry(),n=g.nv,q=dec(u,Uint16Array,n,8,g.pos,'ATTRIBUTES'),p=new Float32Array(n*3),e=g.box;for(let i=0;i<n;i++)for(let k=0;k<3;k++)p[i*3+k]=e[k]+q[i*4+k]*e[k+3]/65535;
  G_.setAttribute('position',new THREE.BufferAttribute(p,3));G_.setAttribute('normal',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(dec(u,Int8Array,n,4,g.nrm,'ATTRIBUTES'),4),3,0,true));
  const f=new Float32Array(n*2);if(g.uv){const w=dec(u,Uint16Array,n,4,g.uv,'ATTRIBUTES');for(let i=0;i<n;i++){f[i*2]=g.ub[0]+w[i*2]*g.ub[2]/65535;f[i*2+1]=g.ub[1]+w[i*2+1]*g.ub[3]/65535}}if(g.uv||g.ld)G_.setAttribute('uv',new THREE.BufferAttribute(f,2));
  if(g.col)G_.setAttribute('aC',new THREE.BufferAttribute(dec(u,Uint8Array,n,4,g.col,'ATTRIBUTES'),4,true));if(g.jnt)G_.setAttribute('aJ',new THREE.BufferAttribute(dec(u,Uint8Array,n,4,g.jnt,'ATTRIBUTES'),4));if(g.wgt)G_.setAttribute('aW',new THREE.BufferAttribute(dec(u,Uint8Array,n,4,g.wgt,'ATTRIBUTES'),4,true));
  G_.setIndex(new THREE.BufferAttribute(n>65535?dec(u,Uint32Array,g.ni,4,g.idx,'TRIANGLES'):dec(u,Uint16Array,g.ni,2,g.idx,'TRIANGLES'),1));const set=q=>q.map(k=>new THREE.BufferAttribute(dec(u,Uint8Array,n,4,g[k],'ATTRIBUTES'),4,true));if(g.ld)G_.userData.L=set(['ld','ls']);if(g.ld2)G_.userData.L2=set(['ld2','ls2']);return G_}
const V4O=[];
async function buildV4(b){ // taps, shower, sign, sea stairs (b=0), everything inside drawers and cupboards (b=1), the ceramic toilet, the shower button and the speaker (b=2)
  const u=await bytes(['v4a.bin','v4b.bin','v6a.bin'][b]);await MeshoptDecoder.ready;const SH=['shower','shk'];
  for(const g of (b===2?V6H:V4H).groups){if(g.b!==b)continue;const geo=unpack(u,g),z=ZONE[g.z],pr=SH.includes(g.n)?'shw':g.n==='wc6'||g.n==='wclamp'?'wc':undefined;const m=makeMat(g.m,g.z,{vl:1,k:'v'+g.n,probe:pr});const o=new THREE.Mesh(geo,m);o.userData={z:z==='out'?'out':z,at:{vbed:'furn',vbath:'bath',vout:'ext'}[g.z],v4:g.n,lx:g.lx};if(geo.userData.L2){const G2=geo.userData,mix=G2.L.map(a=>a.clone());G2.M=mix;o.userData.relight=t=>mix.forEach((m,q)=>{const a=G2.L[q].array,b=G2.L2[q].array,c=m.array;for(let i=0;i<c.length;i++)c[i]=a[i]+(b[i]-a[i])*t;m.needsUpdate=true})}
    V4O.push(o);scene.add(o);if(g.n!=='sea')inner.push(o);else o.userData.at='extf';
    if(['taps','shower','cabF','cabL','cabW','cabfr','sea','sign','bar5','snork','wc6','shbtn','stereo','wclamp'].includes(g.n)){(parts.P[g.n]||=parts.part(g.n)).o.push(o);o.matrixAutoUpdate=false}else parts.add(g.n,o)}
  if(b===2)return;if(b){parts.loaded=true}else for(const n of ['sea'])life&&life.stairs(V4O.filter(o=>o.userData.v4===n))}

/* ---------- sunset and honeymoon : loaded when first asked for ---------- */
let hmRoot=null,flames=null,HB=[];
async function buildHM(){ // props with their own light per vertex, for day and for sunset
  const u=await bytes('hm.bin');await MeshoptDecoder.ready;hmRoot=new THREE.Group();
  for(const g of HMH.groups){const G_=unpack(u,g);
    let m;const Z={hbed:'bed',hbath:'bath',hout:'deck'}[g.z];
    if(g.m==='tubwater'){const P=PROBE.bath;m=new THREE.ShaderMaterial({uniforms:{...pick(),uEnv:P.env,uB0:{value:P.box[0]},uB1:{value:P.box[1]},uBP:{value:P.pos},uAm:{value:new THREE.Vector3()},uK:{value:1},uRip:water.hmRip},vertexShader:VERT.replace('uniform vec2 uRep;','const vec2 uRep=vec2(1.);'),fragmentShader:TUB_F,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});m.name='tubwater'}
    else if(g.m==='flute')m=glassMat('deck',{a:.03,f0:.05,k:1.1});
    else{m=makeMat(g.m,g.z,{vl:1,k:'h'})}
    const o=new THREE.Mesh(G_,m);o.userData={z:Z==='deck'?'out':Z,at:{hbed:'furn',hbath:'bath',hout:'extf'}[g.z],hm:1};if(!G_.userData.L){o.renderOrder=g.m==='tubwater'?9.5:9.6;o.userData.nomask=true}else inner.push(o);hmRoot.add(o)}
  // flames, lit bulbs and halos
  const L=[],K=[];for(const [x,y,z,s] of HMH.flames){const out=y>5.1*S?1:0;L.push(x,z,-y,s);K.push(0,1,out);L.push(x,z+.012,-y,s);K.push(2,1,out)}for(const [x,y,z] of HMH.bulbs){L.push(x,z,-y,1);K.push(1,1,1);L.push(x,z,-y,1);K.push(3,1,1)}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('aP',new THREE.InstancedBufferAttribute(new Float32Array(L),4));g.setAttribute('aK',new THREE.InstancedBufferAttribute(new Float32Array(K),3));g.instanceCount=K.length/3;
  flames=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{...pick(),uFl:{value:1},uBu:{value:0}},vertexShader:FLAME_V,fragmentShader:FLAME_F,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor}));flames.frustumCulled=false;flames.renderOrder=20;flames.userData.nomask=true;hmRoot.add(flames);
  scene.add(hmRoot);hmRoot.updateMatrixWorld(true)}
const setLight=(o,q)=>{const L=o.geometry.userData.M||o.geometry.userData.L;if(L){o.geometry.setAttribute('aL',L[q]);o.material.uniforms.uVL.value=o.userData.lx[q]}};
function applyView(){
  const q=+VIEW.dusk,h=VIEW.hm;SUN.copy(SUNS[q]);for(const k in LITS[q])G[k].value.set(...LITS[q][k]);G.uSky.value=TEX[q?'sky2':'sky'];EX=EXS[q];
  for(const m of Object.values(mats)){const d=m.userData,u=m.uniforms;if(d.lm){u.uLmap.value=LMT(d.at);u.uLM.value=LMX(d.at)}u.uRef.value=REF(d.zone);u.uSunK.value=q&&d.zone!=='out'?.36:1;u.uEmit.value.set(...EMIT(m.name,d.zone,d.d));
    const t=h&&d.lm&&TEX['hx_'+d.at];if(!!t!==('HX'in m.defines)){if(t){m.defines.HX='';u.uHx={value:t};u.uHxK={value:0}}else delete m.defines.HX;m.needsUpdate=true}if(t)u.uHxK.value=(HMH.glow[d.at]||0)*(q?d.zone==='out'?1:.55:d.zone==='out'?.12:.30)}
  for(const o of V4O)setLight(o,q);uWin.value=q?.36:0;signD.value=q?0:1;if(water)water.view(HMH.tub[q],h);if(ppl)ppl.view(q);
  if(hmRoot){hmRoot.visible=h;for(const o of hmRoot.children){const L=o.geometry.userData.L;if(L){o.geometry.setAttribute('aL',L[q]);o.material.uniforms.uVL.value=HMH.lmax[q]}else if(o.material.name==='tubwater')o.material.uniforms.uAm.value.set(...HMH.tub[q])}flames.material.uniforms.uFl.value=q?.9:1.1;flames.material.uniforms.uBu.value=q?1:0}
  HB=h?HMH.col.map(c=>c.map(v=>v/S)):[];scene.updateMatrixWorld(true);waterMask();wideMask();probes();btl?.sun(SUN);UI.view(VIEW);lastZ='';
  if(isTouch||WEAK)for(const n in TEX)if((q?/^(lm_|sky$)/:/^(ls_|sky2)/).test(n))TEX[n].dispose();      // keep only one set of light maps on small graphics cards
  if(!TEST)try{const w=[q&&'sunset',h&&'honeymoon',AUTO&&'drone'].filter(Boolean).join(',');history.replaceState(null,'',location.pathname+(w?'?view='+w:'')+location.hash)}catch{}}
async function needSet(k){if(have[k])return;const l=ALL.filter(f=>LAZY[k].test(f));let n=0;UI.busy(0);await loadTextures(l.filter(f=>!f.endsWith('.bin')),()=>UI.busy(++n/l.length));if(k==='hm')await buildHM();have[k]=true}
/* people, fish, sounds and what lies in the drawers arrive once the villa is open, so the first picture is not held up */
function setLoads(){Sound.init(bytes);music=makeMusic({bytes,at:V(1.43,4.27,.35),low:isTouch});parts.refresh();for(const n of ['cabF','cabL','cabW'])parts.vis(n,false)}
async function later(){const get=async(k,f)=>{try{const l=ALL.filter(x=>LAZY[k].test(x)&&!/\.(bin|mp3)$/.test(x));if(l.length)await loadTextures(l,()=>{});await f();have[k]=true}catch(e){console.error(k,e)}};
  await get('btl',async()=>{btl=await makeButler({scene,renderer,S,V,G,TEX,bytes,unpack,pick,camera,low:isTouch||WEAK,PROBE,mask:(rt,cam)=>silhouettes(rt,cam,clearThings)});btl.sun(SUN);Voice.init(bytes);escort=makeEscort({btl,parts,V,S,VIEW,camera,UI,walls:floorAt,EYE,Sound,free,low:isTouch||WEAK,flash:()=>UI.flash(),cart:{where:()=>{const c=ppl?.mine;return c&&!ride?{x:c.p.x/S,y:-c.p.z/S}:null}}});escort.rate=rate;escort.tour.done=()=>exitTour(true);btl.place(.36,-2.98,0);btl.look(camera.position);await renderer.compileAsync(btl.root,camera,scene);window.__btl=true;whenHere?.()});
  await get('air',async()=>{const a=await makeAir({scene,renderer,S,SEA,G,TEX,bytes,pick,H:AIRH,low:isTouch||WEAK,yc});await renderer.compileAsync(a.root,camera,scene);air=a;G.uSeaMap.value=TEX.air_sea;wideMask();G.uAirK.value=1;await pause_();whenAir?.()});
  await get('box',async()=>{await buildV4(1);for(const o of V4O)setLight(o,+VIEW.dusk);scene.updateMatrixWorld(true);await pause_()});
  await get('sea',async()=>{await life.load();await pause_()});
  await get('ppl',async()=>{ppl=await makePeople({scene,renderer,life,S,V,SEA,G,TEX,bytes,unpack,yc,pick,Sound,low:isTouch||WEAK,camera});ppl.view(+VIEW.dusk);{const c=ppl.mine,t=parts.by.cart;t.m=c.m;t.box=new THREE.Box3(new THREE.Vector3(-.74,.10,-1.50),new THREE.Vector3(.74,1.98,1.50));t.at=c.mk=new THREE.Vector3()}await pause_();await renderer.compileAsync(ppl.root,camera,scene);await renderer.compileAsync(life.U,camera)});
  window.__later=true}
let switching=false;
async function setView(v){ // fade out, change the light, fade in
  if(switching||(v.dusk===VIEW.dusk&&v.hm===VIEW.hm))return;switching=true;
  try{await needSet(v.dusk?'dusk':'day');if(v.hm)await needSet('hm');UI.fade(true);await new Promise(r=>setTimeout(r,320));VIEW.dusk=v.dusk;VIEW.hm=v.hm;applyView();if(mode==='walk')unstick();await renderer.compileAsync(scene,camera);lastZ='';apply(9);render();span=cnt=0;trial=null;rest=Math.max(rest,1500)}
  catch(e){console.error(e)}finally{UI.busy();UI.fade(false);switching=false}}

/* ---------- picture size : follows the graphics card. One size for walking (always smooth) and one for standing still (as sharp as possible) ---------- */
const BASE=()=>Math.min(devicePixelRatio||1,1.5),TOP=Math.max(1,Math.min(devicePixelRatio||1,2)/BASE());      // size 1 = 1.5 dots per CSS pixel at most; TOP = up to 2
const PS={walk:{s:1,max:1,top:1,ok:18.6,aim:15.6},still:{s:1,max:TOP,top:TOP,ok:isTouch?23:36,aim:isTouch?18:29}};let ps=PS.walk,scale=1;
function resize(){const w=innerWidth,h=innerHeight;renderer.setPixelRatio(TEST?1:BASE()*scale);renderer.setSize(w,h);renderer.getDrawingBufferSize(G.uRes.value);camera.aspect=w/h;camera.fov=w/h<1?74:64;camera.updateProjectionMatrix()}
addEventListener('resize',resize);
const PX=new Uint8Array(4);
/* what one frame really costs, ms: a few frames in a row, timed to the last one, because processor and graphics card work side by side */
function frameCost(n=4){const gl=renderer.getContext(),wait=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,PX);wait();const t=performance.now();for(let i=0;i<n;i++)render();wait();return(performance.now()-t)/n}
async function tune(rooms){
  let slow=false;const go=async s=>{scale=s;resize();const o=[];for(const [x,y,a] of rooms){mode='walk';pos.set(x,y);yaw=vyaw=a;apply(.016);let c=frameCost(1);await pause_();if(!slow){c=frameCost(1);slow=c>110}if(!slow){if(!o.length)frameCost(12);c=Math.min(frameCost(5),frameCost(4))}o.push(c)}return o};      // the first frame of a room loads its pictures and is not counted
  const s1=isTouch&&WEAK?.8:1,s2=s1*.6,A=await go(s1);window.__cost=[A];
  if(slow){PS.walk.s=PS.still.s=.5}
  else{const B=await go(s2);window.__cost.push(B);
    const fit=(aim,q)=>rooms.map((_,i)=>{const per=Math.max((A[i]-B[i])/(s1*s1-s2*s2),.02),fix=Math.max(A[i]-per*s1*s1,.2);return Math.sqrt(Math.max(aim-fix,.3)/per)}).sort((a,b)=>a-b)[q];
    let w=fit(13,1);w=w>=1&&isTouch?Math.max(1,Math.min(TOP,fit(9.5,1))):Math.min(1,w);if(isTouch)PS.walk.top=PS.walk.max=Math.max(1,w);
    PS.walk.s=Math.max(.5,w>.88&&w<1?1:w);PS.still.s=Math.max(PS.walk.s,Math.min(TOP,fit(isTouch?14:23,1)))}
  scale=ps.s;resize();window.__cost=window.__cost.map(a=>a.map(v=>+v.toFixed(1)))}
const moving=()=>mode==='drone'?!dr.hold&&!dr.over:seat||blend?!!blend:ride?Math.abs(ppl.mine.v)>.03||Math.abs(yaw-vyaw)+Math.abs(pitch-vpitch)>.002:mode==='tour'?!tourPaused&&(escort.cam.v>.02||Math.abs(escort.cam.vy)>.05):mode==='walk'&&!!(glide||auto||key.f||key.b||key.l||key.r||joy.lengthSq()>.001||vel.lengthSq()>4e-4||Math.abs(yaw-vyaw)+Math.abs(pitch-vpitch)>.002);
let quiet=0,rest=2500,span=0,cnt=0,good=0,bad=0,lite=false,trial=null,tries=0;
const size_=s=>{scale=ps.s=s;span=cnt=0;resize()};
function govern(ms){ // called with every real frame time
  if(document.hidden||ms>3000){span=cnt=0;return}
  quiet=moving()?0:quiet+ms;const w=quiet>280&&PS.still.s>PS.walk.s*1.07?PS.still:PS.walk;
  if(w!==ps){ps=w;trial=null;good=bad=span=cnt=0;rest=Math.max(rest,300);if(Math.abs(w.s-scale)>.004){scale=w.s;resize()}return}
  if((rest-=ms)>0||(!window.__later&&performance.now()<4e4))return;         // the guests, fish and goods are still arriving
  span+=ms;if(++cnt<8||span<900)return;const a=span/cnt;span=cnt=0;
  if(trial){const t=trial;trial=null;if(a>t.a*.94){ps.max=t.max;size_(t.s);rest=15000*2**Math.min(tries++,4);return}tries=0}       // the smaller picture did not help, so the sharp one comes back
  if(a>ps.ok){good=0;if(lite)return;
    if(frameCost()<a*.70){rest=5000*2**Math.min(tries++,4);return}          // the graphics card is quick enough; something else holds the screen back
    if(scale>.5){trial={s:scale,max:ps.max,a};ps.max=Math.max(.5,scale*.97);size_(Math.max(.5,scale*Math.max(.68,Math.sqrt(ps.aim/a))));rest=400}
    else if(++bad>2)lite=true}
  else{bad=0;if(++good%60===0)ps.max=Math.min(ps.top,ps.max*1.12);if(good>4&&a<ps.aim*1.12&&scale<ps.max*.985){good=0;size_(Math.min(ps.max,scale*1.09));rest=400;if(scale>.62)lite=false}}}

/* phone-like auto exposure, by where the visitor stands */
const EXS=[{bed:{ev:14.2,out:.195},bath:{ev:13.6,out:.195},porch:{ev:3.3,out:.52,in:3.4},deck:{ev:3.35,out:.455,in:2.5},sun:{ev:1.28,out:.88,in:5.2},jetty:{ev:.88,out:.86,in:6.5},swim:{ev:.96,out:.86,in:6.5},under:{ev:1.42,out:1,in:1},air:{ev:.84,out:.86,in:6.5}},
 {bed:{ev:11.5,out:.23},bath:{ev:13,out:.25},porch:{ev:4.6,out:.86,in:2.4},deck:{ev:3.1,out:1,in:2.2},sun:{ev:2.9,out:1,in:2.4},jetty:{ev:2.8,out:1,in:2.4},swim:{ev:2.9,out:1,in:2.4},under:{ev:4.6,out:1,in:1},air:{ev:2.65,out:1,in:2.4}}];let EX=EXS[+VIEW.dusk];
export function zoneAt(x,y){
  if(y>1.0&&y<5.1&&x<2.03&&x>-2.3)return'bed';if(y>.40&&y<=1&&x>-.42&&x<.5)return'bed';
  if(x>=1.0&&x<3.7&&y>-1.3&&y<2.38&&(x>2.0||y<.43))return'bath';
  if(y>5.1&&x<2.3)return'deck';if(y>2.38&&x>2.0)return'sun';if(y>-1.35&&y<=.40&&x>-.8&&x<.92)return'porch';return y<-1.3?'jetty':'sun'}
/* drawing order: what is close and covers the most comes first, so hidden surfaces cost nothing */
const ORDER={bed:{furn:0,bed:1,ext:2,bath:3,extf:3,jet:4},bath:{bath:0,ext:1,bed:2,furn:3,extf:3,jet:4},deck:{extf:0,ext:1,bed:2,furn:3,bath:3,jet:4},sun:{extf:0,ext:1,bed:2,bath:2,furn:3,jet:4},porch:{ext:0,bed:1,furn:2,bath:3,jet:3,extf:4},jetty:{ext:0,jet:1,bed:2,bath:2,furn:3,extf:4}};ORDER.swim=ORDER.under=ORDER.sun;ORDER.air=ORDER.jetty;let lastZ='';
/* the same with the height, for the drone (h: metres) */
const zone3=(x,y,h)=>{const z=zoneAt(x,y);if(z==='bed')return h<4.2?z:'air';if(z==='bath')return h<2.95?z:'air';if(z==='porch')return h<2.2?z:'air';if(z==='deck')return x>-2.5&&y<7.5&&h<3.3?z:'air';if(z==='sun')return x<5&&y<7.4&&y>2.3&&h<2.9?z:'air';return h<3.1&&x>-9&&x<9&&y>-9?'jetty':'air'};
/* how bright the drone's camera must be: in front of the shaded terrace it opens up bit by bit */
const mixE=(a,b,k)=>({ev:a.ev**(1-k)*b.ev**k,out:a.out**(1-k)*b.out**k,in:(a.in||1)**(1-k)*(b.in||1)**k}),eye3=q=>{const z=zone3(q.x,q.y,q.h),E=EX[z];if(z!=='air'&&z!=='jetty'||q.y<7.3)return E;return mixE(E,EX.deck,.80*sm(13.5,8.2,q.y)*sm(7.5,3,q.h)*sm(5,2.2,Math.abs(q.x)))};
let ev=1,outK=1,inK=1;

/* ---------- movement ---------- */
const pos=new THREE.Vector2(.06,-4.3);let yaw=0,pitch=-.04,vyaw=0,vpitch=-.04;const vel=new THREE.Vector2();   // plan units
const R=.15;
const yc=x=>-6.02+3*Math.sin(.06*x);
const WALK=[[-1.65,2.02,1,5.12],[-.24,.43,.15,1.1],[-.79,.88,-1.42,.36],[-.5,.62,-5.5,-1.3],[-1.2,1.36,5,5.35],[-2.3,2.26,5.2,7.1],[1.9,4.95,5.2,6.5],[2.2,4.95,2.46,6.5],[4.18,4.93,6.3,7.24],[2.05,3.6,-1.24,2.33],[1.9,2.2,1.03,1.74],[1.0,2.1,-1.24,.4],[2.17,2.64,2.2,2.6],[1.9,2.35,3.24,3.84]];
const isBox=(c,q)=>c.every((v,i)=>Math.abs(v-q[i])<.006),GONE=[[-1.15,-.27,5.03,5.19],[.56,1.31,5.03,5.19],[2.0,2.16,2.38,3.92],[1.94,2.02,1.72,2.42],[4.12,4.2,6.5,7.3]];
const CB=COL.map(c=>c.map(v=>v/S)).map(c=>isBox(c,[-.07,.27,1.32,1.66])?[-.03,.23,1.39,1.66]:c).filter(c=>!GONE.some(q=>isBox(c,q))&&!isBox(c,[1.05,2.0,3.95,5.0])).concat([[-1.15,-.50,5.03,5.19],[.62,1.31,5.03,5.19]],[[1.42,1.9,4.56,5.0],[1.72,2.0,4.1,5.0]],[-.34,-.17,0,.17,.34].map(t=>{const x=1.42+t*.695,y=4.34-t*.719;return[x-.13,x+.13,y-.13,y+.13]}));let DB=[];          // walls and furniture, and what the doors block just now
const clear=(L,x,y,r=R)=>{for(const c of L){const dx=x-Math.max(c[0],Math.min(x,c[1])),dy=y-Math.max(c[2],Math.min(y,c[3]));if(dx*dx+dy*dy<r*r)return false}return true};
function free(x,y){
  let ok=false;for(const w of WALK)if(x>w[0]&&x<w[1]&&y>w[2]&&y<w[3]){ok=true;break}
  if(!ok&&Math.abs(x)<30&&Math.abs(y-yc(x))<.70)ok=true;if(!ok&&x>BAY.x0+.12&&x<BAY.x1-.12&&y-yc(x)<-.5&&y-yc(x)>-1.80)ok=true;return ok&&clear(CB,x,y)&&clear(HB,x,y)&&clear(DB,x,y)}
/* floor for the butler (and for the guest who follows him): no walls, no furniture, the side door counts as shut */
const EXTRA=[[-.95,-.27,5.10,5.19],[.56,1.24,5.10,5.19],[2.0,2.16,2.38,3.92],[1.94,2.02,1.72,2.42],[2.02,2.08,-1.26,.43],[.385,.46,-.31,.33]];
const floorAt=(x,y)=>{let ok=false;for(const w of WALK)if(x>w[0]&&x<w[1]&&y>w[2]&&y<w[3]){ok=true;break}if(!ok&&Math.abs(x)<30&&Math.abs(y-yc(x))<.70)ok=true;return ok&&clear(CB,x,y,.01)&&clear(EXTRA,x,y,.01)};
/* the stairs into the lagoon and the water itself (plan units; heights in metres) */
let lev='deck',eyeY=EYE,dive=false,dy_=-.9,kneeling=false,glide=null;const ST=[.92,4.16,6.645,7.175],inST=(x,y)=>x>ST[0]&&x<=ST[1]+.02&&y>ST[2]&&y<ST[3],stz=x=>-(ST[1]-x)*.85*S;
function wet(x,y){const ex=(x-1)/15.2,ey=(y-5.5)/11;if(ex*ex+ey*ey>1)return false;if(y>6.45&&y<7.38&&x>1.80&&x<4.3)return false;if(life)for(const p of life.PL){const dx=x-p[0],dz=y-p[1];if(dx*dx+dz*dz<(p[2]+.17)**2)return false}return true}
function may(x,y){
  if(ppl&&ppl.block(x,y,pos.x,pos.y))return false;
  if(lev==='deck')return free(x,y)||(inST(x,y)&&x>3.9);
  if(lev==='stairs')return inST(x,y)||(x>4.05&&free(x,y))||(x<1.78&&wet(x,y));
  return wet(x,y)||(inST(x,y)&&x<1.80)}
function level(){ // which of the three the visitor is on now
  const o=lev;if(lev==='deck'){if(inST(pos.x,pos.y)&&pos.x<4.15&&!free(pos.x,pos.y))lev='stairs'}
  else if(lev==='stairs'){if(pos.x>4.15)lev='deck';else if(!inST(pos.x,pos.y))lev='sea'}
  else if(inST(pos.x,pos.y)&&pos.x>1.30&&vel.x>.05&&!dive)lev='stairs';
  if(o!==lev){if(lev==='sea'||(o==='sea'))Sound.play('splash',true,lev==='sea'?.8:.4);UI.sea(lev==='sea',dive)}}
const key={};let joy=new THREE.Vector2(),run=false;
let mode='idle',tourPaused=false,started=false;
const KM={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'};
addEventListener('keydown',e=>{if(mode==='drone'){if(!e.repeat&&!e.ctrlKey&&!e.metaKey){if(e.code==='Space')holdDrone();else if(e.code==='ArrowRight')nextShot(1);else if(e.code==='ArrowLeft')nextShot(-1);else if(e.code==='Escape'||e.code==='KeyF')endDrone();else if(e.shiftKey&&(e.code==='Period'||e.code==='Comma')){const i=RATES.indexOf(rate)+(e.code==='Period'?1:-1);if(RATES[i])setRate(RATES[i])}else return;e.preventDefault()}return}if(e.code==='KeyF'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!seat&&!ride){startDrone();return}if(seat){if(KM[e.code]||e.code==='Escape'){leaveTV();e.preventDefault()}return}if(e.shiftKey&&(e.code==='Period'||e.code==='Comma')&&mode!=='idle'){const i=RATES.indexOf(rate)+(e.code==='Period'?1:-1);if(RATES[i])setRate(RATES[i])}if(e.code==='KeyB'&&!e.repeat&&mode!=='idle')butler();if(ride&&!e.repeat){if(e.code==='KeyT')turnRound();if(e.code==='KeyE'||e.code==='Enter'&&e.target===document.body){getOut();return}if(e.code==='Space'){ride.auto=!ride.auto;UI.riding(ride.auto);e.preventDefault();return}}if(KM[e.code]){key[KM[e.code]]=1;if(mode==='tour'&&started)exitTour();e.preventDefault()}if(e.shiftKey)run=true;if((e.code==='KeyE'||(e.code==='Enter'&&e.target===document.body))&&mode==='walk'&&!e.repeat){const lk=document.pointerLockElement===cv,ax=lk||!mp.on?0:mp.x,ay=lk||!mp.on?0:mp.y,h=parts?.pick(ax,ay),m=man(ax,ay);if(m&&(!h||m<h.d))escort.tap({x:pos.x,y:pos.y,yaw},lastZ,lev);else if(h)use(h.t)}if((e.code==='KeyC'||e.code==='KeyQ')&&lev==='sea'&&!e.repeat)setDive(!dive);if(e.code==='Space'&&mode==='walk'){if(dive)setDive(false);e.preventDefault()}if(e.code==='Space'&&mode==='tour'){pauseTour();e.preventDefault()}});
addEventListener('keyup',e=>{if(KM[e.code])key[KM[e.code]]=0;if(!e.shiftKey)run=false});addEventListener('blur',()=>{for(const k in key)key[k]=0});
const cv=renderer.domElement;let drag=null,moved=0;const mp={x:0,y:0,on:false};
cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,id:e.pointerId};moved=0;cv.setPointerCapture?.(e.pointerId)});
cv.addEventListener('pointermove',e=>{mp.x=e.clientX/innerWidth*2-1;mp.y=1-e.clientY/innerHeight*2;mp.on=e.pointerType==='mouse';if(seat)return;if(document.pointerLockElement===cv){look(e.movementX,e.movementY,.0021);return}if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;moved+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY;const k=isTouch?.0048:.0034;if(mode==='tour'){escort.look(dx*k,dy*k);return}if(mode==='drone'){dr.oy=Math.max(-2.6,Math.min(2.6,dr.oy+dx*k));dr.op=Math.max(-1.3,Math.min(1.2,dr.op+dy*k));dr.look=1.5;return}look(-dx,-dy,k)});
const up=e=>{if(drag&&drag.id===e.pointerId)drag=null};
/* a tap or click: first whatever is there to be used, otherwise lock the mouse for looking around */
cv.addEventListener('click',e=>{if(moved>=6||mode==='idle'||mode==='drone')return;if(seat){mn.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);mr.setFromCamera(mn,camera);if(mr.ray.intersectsBox(tv.box))openChat();return}if(ride){if(!isTouch&&document.pointerLockElement!==cv)try{const p=cv.requestPointerLock();p?.catch?.(()=>{})}catch{}return}const lk=document.pointerLockElement===cv;const mx=lk?0:e.clientX/innerWidth*2-1,my=lk?0:1-e.clientY/innerHeight*2,h=parts?.pick(mx,my),m=man(mx,my);if(mode==='walk'&&m&&(!h||m<h.d)){escort.tap({x:pos.x,y:pos.y,yaw},lastZ,lev);return}if(h&&(mode==='walk'||mode==='tour'&&/^(link|tv|stereo|cart)$/.test(h.t.act||''))){use(h.t);return}
  if(!lk&&mode==='walk'&&!isTouch)try{const p=cv.requestPointerLock();p?.catch?.(()=>{})}catch{}});
function use(t){if(kneeling&&t.act!=='glass')standUp();if(mode==='tour'&&t.act==='link'&&!tourPaused)pauseTour();parts.act(t);UI.used?.();escort?.used(t.id,t.on)}
/* is the pointer on the butler? distance, or nothing */
const mr=new THREE.Raycaster(),mn=new THREE.Vector2(),mp3=new THREE.Vector3(),mq=new THREE.Vector3(),mo=new THREE.Vector3();
function man(x,y){if(!btl||!escort?.fr.on||!btl.root.visible)return 0;mn.set(x,y);mr.setFromCamera(mn,camera);mp3.set(btl.w.x,.25,btl.w.z);mq.set(btl.w.x,1.72,btl.w.z);const d=mr.ray.distanceSqToSegment(mp3,mq,mo),l=mo.distanceTo(camera.position);return d<.055&&l<5.5?l:0}
const WA='https://wa.me/918447084908';function openChat(){document.exitPointerLock?.();window.__wa=(window.__wa||0)+1;if(!TEST)window.open(WA,'_blank','noopener')}
const ease=k=>k*k*(3-2*k);
/* a soft change from one point of view to the next: sitting down, getting up */
let blend=null,seat=false,ride=null,tvBack=false;const bQ=new THREE.Quaternion(),from_=dur=>{blend={t:0,dur,p:camera.position.clone(),q:camera.quaternion.clone(),f:camera.fov}};
/* ---------- the television: a seat in front of it ---------- */
function watchTV(){if(!tv||seat||ride)return;document.exitPointerLock?.();document.activeElement?.blur?.();if(kneeling)standUp();glide=auto=null;vel.set(0,0);tvBack=mode==='tour'&&!tourPaused;if(tvBack)pauseTour();from_(1.5);seat=true;tv.watch=true;music?.hush(true);UI.tv(true)}
function leaveTV(now){if(!seat)return;if(!now)from_(1.2);seat=false;tv.watch=false;music?.hush(false);UI.tv(false);if(tvBack&&mode==='tour'&&tourPaused)pauseTour();tvBack=false}
/* ---------- the golf cart: sit in, drive along the jetty, turn round, get out anywhere ---------- */
function sitIn(){const c=ppl?.mine;if(!c||ride||seat||lev!=='deck')return;if(mode==='tour')exitTour();if(kneeling)standUp();document.activeElement?.blur?.();glide=auto=null;vel.set(0,0);from_(1.5);c.enter();ride={auto:false,out:false,tw:false,end:false};yaw=vyaw=wrap(c.yaw+Math.PI);pitch=vpitch=-.07;UI.end(false);UI.ride(true);Sound.play('drawer',true,.35);escort?.riding(true)}
function getOut(){if(ride){ride.auto=false;ride.out=true;UI.riding(false)}}
function outNow(){const c=ppl.mine,q=c.side();from_(1.2);c.leave();ride=null;pos.set(q[0],q[1]);eyeY=EYE;vel.set(0,0);UI.ride(false);escort?.riding(false)}
function turnRound(){if(!ride||ride.tw||ride.out)return;ride.tw=true;UI.flash();setTimeout(()=>{if(!ride)return;yaw=wrap(yaw+ppl.mine.turn());vyaw=yaw;ride.tw=ride.end=false},260)}
/* ---------- how fast the butler shows everything, and sending him away ---------- */
const RATES=[1,1.25,1.5,1.75,2];let rate=1;
function setRate(v){rate=v;if(escort)escort.rate=v;UI.rate(v)}
function butler(){if(!escort||mode==='idle'||seat)return;const p={x:pos.x,y:pos.y,yaw};if(escort.gone){escort.recall(p,lev)}else{if(mode==='tour')exitTour();UI.end(false);escort.dismiss(p)}}
function glideTo(o,dur=1.1){glide={x0:pos.x,y0:pos.y,a0:yaw,p0:pitch,e0:eyeY,t:0,dur,...o,da:Math.atan2(Math.sin(o.a-yaw),Math.cos(o.a-yaw))}}
function kneel(t){if(kneeling){standUp();return}if(mode==='tour')exitTour();kneeling=true;parts.by.glass.on=true;const s=pos.y>4.05?1:-1;glideTo({x:.08,y:4.34,a:Math.PI,p:-1.12,e:.72})}
function standUp(){if(!kneeling)return;kneeling=false;parts.by.glass.on=false;glideTo({x:pos.x,y:Math.max(pos.y,4.44),a:yaw,p:-.18,e:EYE},.8)}
let auto=null;function walkIn(){if(mode==='tour')exitTour();if(lev!=='deck')return;auto=[[4.34,6.92],[1.35,6.92],[1.25,8.6]];}
function leaveSea(){UI.flash();setTimeout(()=>{lev='deck';dive=false;auto=null;pos.set(4.52,6.55);yaw=vyaw=-.6;pitch=vpitch=-.05;vel.set(0,0);eyeY=EYE;UI.sea(false,false)},260)}
function setDive(v){if(lev!=='sea')return;dive=v;dy_=v?-.85:0;if(v&&pitch>-.1)pitch=-.12;UI.sea(true,dive);Sound.play('splash',true,.6)}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',()=>drag=null);
let zoom=0;cv.addEventListener('wheel',e=>{zoom=Math.max(0,Math.min(28,zoom-e.deltaY*.02));e.preventDefault()},{passive:false});
function look(dx,dy,k){if(mode!=='walk'||glide||seat)return;yaw-=dx*k*(1-zoom/45);pitch=Math.max(-1.35,Math.min(1.3,pitch-dy*k*(1-zoom/45)))}

/* ---------- the visit with the butler ---------- */
function dry(){if(seat)leaveTV(true);if(ride){ppl.mine.leave();ride=null;UI.ride(false);escort?.riding(false)}blend=null;UI.end(false);lev='deck';dive=false;kneeling=false;glide=null;auto=null;eyeY=EYE;if(parts)parts.by.glass.on=false;UI.sea(false,false)}
let whenHere=null;
function startTour(from=0){ // a guest in a hurry waits a moment for the butler
  const near=mode==='idle'&&!from?{x:pos.x,y:pos.y,yaw:vyaw,pitch:vpitch}:null;
  if(!escort){UI.busy(null,'Your butler is on his way');whenHere=()=>{whenHere=null;UI.busy();startTour(from)};return}
  dry();mode='tour';tourPaused=false;started=false;setTimeout(()=>started=true,400);UI.mode('tour');UI.paused(false);document.exitPointerLock?.();if(!near)UI.flash();escort.tour.start(Math.round(from*(escort.tour.n-1)),near)}
function pauseTour(){if(mode!=='tour')return;tourPaused=!tourPaused;escort.tour.hold(tourPaused);UI.paused(tourPaused)}
function nextStop(d){if(mode!=='tour')return;const n=escort.tour.no+d;if(n>=escort.tour.n){exitTour(true);return}if(tourPaused)pauseTour();UI.flash();setTimeout(()=>escort.tour.jump(Math.max(0,n)),240)}
function exitTour(done){if(mode!=='tour')return;if(seat)leaveTV(true);if(done===true)UI.end(true);mode='walk';yaw=vyaw;pitch=vpitch;eyeY=EYE;vel.set(0,0);UI.mode('walk');UI.stop();escort?.alone(false,{x:pos.x,y:pos.y});unstick()}
/* a door that swings through the place where the guest stands pushes him gently aside */
function aside(){for(let r=.03;r<.9;r+=.03)for(let i=0;i<16;i++){const a=i*.3927,x=pos.x+Math.cos(a)*r,y=pos.y+Math.sin(a)*r;if(free(x,y)){glideTo({x,y,a:yaw,p:pitch,e:EYE},.35);return}}}
function unstick(){for(let k=0;k<60&&!free(pos.x,pos.y);k++){const a=k*2.4,r=.03*k/3;if(free(pos.x+Math.cos(a)*r,pos.y+Math.sin(a)*r)){pos.x+=Math.cos(a)*r;pos.y+=Math.sin(a)*r}}}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/* ---------- the drone: one flight after the other, or a single one from the list ---------- */
let dr=null,whenAir=null;const sm=(a,b,x)=>{const k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*(3-2*k)};
const atRest=()=>{for(const t of parts.T)if(t.on&&(t.p.length||t.water))parts.snap(t.id,false)};
function startDrone(i=0,film=true){
  if(!air){UI.busy(null,'The drone is getting ready');whenAir=()=>{whenAir=null;UI.busy();startDrone(i,film)};return}
  Sound.start();if(mode==='tour')exitTour();dry();document.exitPointerLock?.();document.activeElement?.blur?.();vel.set(0,0);zoom=0;const from=mode==='drone'?dr.from:{x:pos.x,y:pos.y,idle:mode==='idle'};if(escort&&escort.gone!=='out')escort.leave();
  UI.flash();const k=fly.k=(fly.k||0)+1;setTimeout(()=>{if(k===fly.k)fly(i,film,from)},mode==='drone'||TEST?240:200)}
function fly(i,film,from){const s=SHOTS[i];mode='drone';dr={i,s,film,from,t:0,ev:0,hold:false,over:false,cut:false,oy:0,op:0,look:0,roll:0,v:0};atRest();UI.mode('drone');UI.paused(false);UI.stop(i,SHOTS.length,s.t);music?.film(true);
  if(btl&&escort.gone!=='out'){if(s.man){btl.hide(false);btl.place(.36,-2.98,0);btl.look(camera.position)}else btl.hide(true)}
  droneStep(0);const E=eye3(dr.q);ev=E.ev;outK=E.out;inK=E.in||1;apply(.001)}
function droneStep(dt){const s=dr.s,d=dr.hold?0:dt*rate;dr.t+=d;while(dr.ev<(s.act||[]).length&&s.act[dr.ev][0]<=dr.t){const a=s.act[dr.ev++],t=parts.by[a[1]];if(t&&!!t.on!==!!a[2])dr.t<.1?parts.snap(a[1],!!a[2]):parts.act(t)}
  const q=s.at(dr.t),a=s.at(dr.t+.06),b=s.at(Math.max(0,dr.t-.06)),e=dr.t<.06?.06+dr.t:.12,v=Math.hypot(a.x-b.x,a.y-b.y)*S/e,out=sm(2.4,6,q.h),T=G.uTime.value,as=camera.aspect;dr.v=dr.hold?0:v;
  const want=Math.max(-.17,Math.min(.17,(a.a-b.a)/e*v*.032))*out;dr.roll+=(want-dr.roll)*(1-Math.exp(-d*2.2));
  if(s.man&&btl)btl.look(camera.position);
  const w=.003+.030*out,wa=.0008+.0022*out;q.x+=w*(Math.sin(T*.63)+.6*Math.sin(T*1.13+2));q.y+=w*(Math.sin(T*.71+1)+.6*Math.sin(T*1.31));q.h+=w*.8*Math.sin(T*.83+4);      // a breath of wind
  if(as<1){const k=sm(-1.15,-1.5,q.p);q.h*=1+.16*sm(120,420,q.h);q.a+=k*Math.PI/2*sm(200,520,q.h)}else if(as<1.5)q.h*=1+(1.5-as)*.5*sm(120,420,q.h);      // upright screens: the lagoon turns to fit
  if(drag)dr.look=1.5;else if((dr.look-=dt)<0){const k=Math.exp(-dt*1.7);dr.oy*=k;dr.op*=k}
  dr.q=q;pos.set(q.x,q.y);eyeY=q.h;vyaw=q.a+dr.oy+wa*Math.sin(T*.9);vpitch=Math.max(-1.553,Math.min(1.3,q.p+dr.op+wa*Math.sin(T*1.1+1)));UI.along((dr.i+Math.min(1,dr.t/s.dur))/SHOTS.length);
  if(dr.t>=s.dur&&!dr.over){if(dr.film&&dr.i<SHOTS.length-1){if(!dr.cut){dr.cut=true;const k=fly.k=(fly.k||0)+1;UI.flash();setTimeout(()=>{if(mode==='drone'&&k===fly.k)fly(dr.i+1,true,dr.from)},250)}}else{dr.over=true;UI.again()}}}
function holdDrone(){if(mode!=='drone')return;if(dr.over){startDrone(dr.film?0:dr.i,dr.film);return}dr.hold=!dr.hold;UI.paused(dr.hold)}
function nextShot(d){if(mode!=='drone')return;const n=dr.i+d;if(n>=SHOTS.length){endDrone();return}startDrone(Math.max(0,n),dr.film)}
/* the visitor gets out where the drone is, if one can stand there; otherwise back on the jetty */
function endDrone(to){if(mode!=='drone')return;fly.k=(fly.k||0)+1;music?.film(false);const q=dr.q,f=dr.from,here=q.h<2.6&&free(q.x,q.y);atRest();mode='walk';UI.mode('walk');UI.stop();vel.set(0,0);if(to)return;
  if(!here){UI.flash();pos.set(f.idle?.06:f.x,f.idle?-4.3:f.y);yaw=vyaw=0;pitch=vpitch=-.03;eyeY=EYE;if(!free(pos.x,pos.y))pos.set(.06,-4.3)}else{yaw=vyaw;pitch=vpitch=Math.max(-.5,vpitch)}camera.near=.06;
  if(escort){escort.alone(false,{x:pos.x,y:pos.y});escort.moved({x:pos.x,y:pos.y,yaw})}}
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
['jetty','Your Front Door','The villa door stands open. Come in.',.1,.1,1.1]];
/* the animals by the other villas: a dot on the water for those on foot, a word at the right moment for those in the golf cart */
const LS=lifeSpots(yc);for(const s of LS)HS.push(['jetty',s.n,s.t,s.p[0],s.p[1],-1.70]);
function lookOut(){const c=ppl.mine;for(const s of LS){const d=Math.hypot(s.p[0]-c.p.x/S,s.p[1]+c.p.z/S);if(d>7)s.on=false;else if(d<4.6&&!s.on&&Math.abs(c.v)>.2){s.on=true;const x=s.p[0]*S-c.p.x,z=-s.p[1]*S-c.p.z,l=x*Math.cos(c.yaw)-z*Math.sin(c.yaw)>0;UI.note((l?'On your left: ':'On your right: ')+s.s,4200)}}}
const HT={'The Bed':'bed','Honeymoon Turndown':'bed','The Petal Bath':'tub','Champagne at Sunset':'terrace','Day Bed & Swirl Panel':'daybed','Glass Floor':'glass','Writing Desk':'desk',Wardrobe:'robe',Minibar:'bar','Media Corner':'tv','Free-standing Tub':'tub','Twin Vanity':'basin','Rain Shower':'shower','Terrace Day Bed':'terrace','Dining for Two':'terrace','Sun Loungers':'deck','Your Front Door':'door'};      // what the butler says about it
HS.forEach(h=>h.w=V(h[3],h[4],h[5]));UI.hotspots(HS,i=>{UI.info(HS[i]);escort?.ask(HT[HS[i][1]],true)});
function drawHS(z){const v=new THREE.Vector3();const jet=pos.y<-.9;HS.forEach((h,i)=>{let on=mode==='walk'&&!ride&&!seat&&UI.hsOn&&(h[6]===undefined||h[6]===+VIEW.hm)&&(jet?h[0]==='jetty':(h[0]===z||(h[0]==='deck'&&z==='sun'&&pos.y>5)||(h[0]==='sun'&&z==='deck'&&pos.x>1.4)));
  if(on){const d=h.w.distanceTo(camera.position);v.copy(h.w).project(camera);on=d<7.5&&d>.5&&v.z<1&&Math.abs(v.x)<.95&&Math.abs(v.y)<.92;if(on)UI.place(i,(v.x*.5+.5)*innerWidth,(-v.y*.5+.5)*innerHeight,Math.max(.75,1.15-d*.06))}UI.showHS(i,on)})}

/* ---------- loop ---------- */
let bob=0,stroke=0;
function step(dt){
  escort?.step(dt,mode,{x:pos.x,y:pos.y,yaw},lastZ,ride?'ride':lev);UI.man(!escort||mode==='idle'?'none':escort.gone?Math.abs(pos.x)>6?'none':'gone':ride||Math.abs(pos.x)>9?'none':'here');
  if(mode==='drone')droneStep(dt);
  else if(mode==='tour'){const c=escort.cam;pos.set(c.x,c.y);vyaw=c.yaw+c.oy;vpitch=Math.max(-1.3,Math.min(1.2,c.pitch+c.op))}
  else if(ride){
    const c=ppl.mine,cl=v=>Math.max(-1,Math.min(1,v));let f=cl((key.f||0)-(key.b||0)+joy.y);const s=cl((key.r||0)-(key.l||0)+joy.x);if(ride.auto){if(f<-.3){ride.auto=false;UI.riding(false)}else f=Math.max(f,.92)}if(ride.out||ride.tw)f=0;c.held=ride.out||ride.tw;c.man=btl&&escort&&!escort.gone?{x:btl.x,y:btl.y}:null;yaw=wrap(yaw+c.drive(dt,f,s,run));
    const q=1-Math.exp(-dt*32);vyaw+=wrap(yaw-vyaw)*q;vpitch+=(pitch-vpitch)*q;pos.set(c.eye.x/S,-c.eye.z/S);eyeY=c.eye.y;
    lookOut();if(c.why==='end'&&Math.abs(c.v)<.25){if(ride.auto)turnRound();else if(!ride.end){ride.end=true;UI.note('End of the ride. Turn round to drive back.',4200)}}if(ride.out&&Math.abs(c.v)<.06)outNow()}
  else if(mode==='walk'){
    let f=(key.f||0)-(key.b||0)+joy.y,s=(key.r||0)-(key.l||0)+joy.x;const l=Math.hypot(f,s);if(l>1){f/=l;s/=l}
    if(l>.05){auto=null;if(kneeling&&!glide)standUp()}
    if(glide){const q=glide;q.t=Math.min(1,q.t+dt/q.dur);const k=ease(q.t);pos.set(q.x0+(q.x-q.x0)*k,q.y0+(q.y-q.y0)*k);yaw=vyaw=q.a0+q.da*k;pitch=vpitch=q.p0+(q.p-q.p0)*k;eyeY=q.e0+(q.e-q.e0)*k;vel.set(0,0);if(q.t>=1)glide=null;return}
    if(auto){const w=auto[0],dx=w[0]-pos.x,dy=w[1]-pos.y,d=Math.hypot(dx,dy);if(d<.12){auto.shift();if(!auto.length)auto=null}else{const a=Math.atan2(-dx,dy);yaw+=wrap(a-yaw)*(1-Math.exp(-dt*3));pitch+=((lev==='deck'?-.22:lev==='stairs'?-.30:-.12)-pitch)*(1-Math.exp(-dt*2));f=Math.max(0,Math.cos(wrap(a-yaw)))*.72;s=0}}
    if(kneeling)f=s=0;
    const sea_=lev==='sea',sp=(run?2.0:1.15)/S*1.15*1.40*(sea_?dive?.62:.52:lev==='stairs'?.62:1),cp=dive?Math.max(.25,Math.cos(pitch)):1;const tx=(-Math.sin(yaw)*f*cp+Math.cos(yaw)*s)*sp,ty=(Math.cos(yaw)*f*cp+Math.sin(yaw)*s)*sp;      // walking pace, 40 % quicker than in version 3
    const k=1-Math.exp(-dt*(sea_?2.2:l>.01?8:10));vel.x+=(tx-vel.x)*k;vel.y+=(ty-vel.y)*k;if(dive){dy_+=Math.sin(pitch)*f*sp*S*dt*1.05;const y0=life?life.bed(pos.x*S,-pos.y*S)-SEA+.38:-1;if(dy_<y0)dy_+=(y0-dy_)*Math.min(1,dt*6);if(dy_>-.10&&pitch>.12&&f>.1)setDive(false);dy_=Math.min(dy_,-.12)}
    const n=Math.max(1,Math.ceil(vel.length()*dt/.04));for(let i=0;i<n;i++){const dx=vel.x*dt/n,dy=vel.y*dt/n;if(may(pos.x+dx,pos.y+dy)){pos.x+=dx;pos.y+=dy}else if(may(pos.x+dx,pos.y))pos.x+=dx,vel.y*=.5;else if(may(pos.x,pos.y+dy))pos.y+=dy,vel.x*=.5;else vel.multiplyScalar(.3);level()}
    if(sea_){stroke+=vel.length()*dt;if(stroke>(dive?1.5:.95)){stroke=0;Sound.play('stroke',true,dive?.35:.7)}}
    const q=1-Math.exp(-dt*32);vyaw+=wrap(yaw-vyaw)*q;vpitch+=(pitch-vpitch)*q;
    const wv=life?life.wave(pos.x*S,-pos.y*S,G.uTime.value):0;let e=kneeling?.72:EYE;if(lev==='stairs')e=Math.max(stz(pos.x)+EYE,SEA+.24+wv);else if(sea_)e=dive?SEA+dy_:SEA+.24+wv*.95;eyeY+=(e-eyeY)*(1-Math.exp(-dt*(sea_?4.5:lev==='stairs'?9:12)))}
  else{const t=G.uTime.value,as=camera.aspect;vyaw=.03+.17*Math.max(0,Math.min(1,(as-1.15)/.5))+.035*Math.sin(t*.12);vpitch=as<1?-.17:-.03;pos.set(.05,-6.785+.02*Math.sin(t*.1))}
}
function apply(dt){
  const sp=mode==='walk'?vel.length():mode==='tour'?escort.cam.v*.62:0;bob+=dt*sp*5.6;
  const fl=mode==='drone';if(mode==='tour')eyeY=escort.cam.eye;else if(mode!=='walk'&&!fl)eyeY=EYE;camera.position.copy(V(pos.x,pos.y,0));camera.position.y=eyeY+(lev==='sea'||kneeling?0:Math.sin(bob)*.011*Math.min(1,sp*1.6));
  camera.rotation.set(vpitch,vyaw,fl?dr.roll:lev==='sea'?.016*Math.sin(G.uTime.value*.8)+.010*Math.sin(G.uTime.value*1.7):0,'YXZ');let fov=(camera.aspect<1?74:64)-zoom;{const h=eyeY,n=fl?.06+.55*sm(3,13,h):.06,f=fl?40000:1400;if(fl)fov=Math.min(84,dr.q.f*(camera.aspect<1?1.22:camera.aspect<1.4?1.08:1))-zoom;if(Math.abs(camera.near-n)>.004||camera.far!==f){camera.near=n;camera.far=f;camera.updateProjectionMatrix()}}
  if(seat){camera.position.copy(tv.eye);camera.quaternion.copy(tv.q);fov=tv.fov(camera.aspect)}else if(ride){const c=ppl.mine;camera.position.copy(c.eye);camera.rotation.set(vpitch+c.rp,vyaw,c.rr*.6,'YXZ')}
  if(blend){blend.t=Math.min(1,blend.t+Math.min(dt,.05)/blend.dur);const e=ease(blend.t);bQ.copy(camera.quaternion);camera.position.lerpVectors(blend.p,camera.position,e);camera.quaternion.slerpQuaternions(blend.q,bQ,e);camera.fov=blend.f+(fov-blend.f)*e;camera.updateProjectionMatrix();if(blend.t>=1)blend=null}
  else if(Math.abs(camera.fov-fov)>(fl?.001:.05)){camera.fov+=(fov-camera.fov)*(fl?1:Math.min(1,dt*8));camera.updateProjectionMatrix()}
  const uw=lev==='sea'&&life&&camera.position.y<SEA+life.wave(camera.position.x,camera.position.z,G.uTime.value);if(life&&uw!==life.dive){life.setDive(!!uw);ev=EX[uw?'under':'swim'].ev;nb.show(true)}
  const z=uw?'under':lev==='sea'||(lev==='stairs'&&pos.x<2.6)?'swim':fl?zone3(pos.x,pos.y,eyeY):zoneAt(pos.x,pos.y),k=TEST&&!window.__soft?1:1-Math.exp(-dt*(fl?2.3*Math.max(1,rate*.8):1.9));let E=EX[z];if(fl&&!dr.hold)E=eye3(dr.s.at(dr.t+.45*rate));      // the drone's camera gets ready for the light behind the next door
  if(z==='deck'){const q=Math.max(0,Math.min(1,(pos.y-5.7)/1.1))*Math.max(0,Math.min(1,Math.cos(vyaw)*2)),s=EX.sun,m=(a,b)=>(a||1)**(1-q)*(b||1)**q;if(q>0)E={ev:m(E.ev,s.ev),out:m(E.out,s.out),in:m(E.in,s.in)}}      // at the rail, looking out, the eye gets used to the bright lagoon
  ev*=Math.pow(E.ev/ev,k);outK*=Math.pow(E.out/outK,k);G.uOut.value=outK;inK*=Math.pow((E.in||1)/inK,k);G.uIn.value=inK;
  mirrors[0].visible=z==='bath';mirrors[1].visible=z==='bed'||z==='deck';if(z!==lastZ){lastZ=z;const t=ORDER[z],sg=z==='jetty'||z==='porch'||z==='swim'||z==='under'||z==='air';for(const o of inner){o.renderOrder=t[o.userData.at];if(o.userData.v4==='sign')o.visible=sg}}camera.updateMatrixWorld();
  G.uCamOut.value=z==='bed'||z==='bath'?0:1;Sound.zone(z);Sound.loop('under',uw?1:0);drawHS(z);
  {const o=n=>1-(parts?.P[n]?.t||0);music?.step(dt,z,o('mirr'),o('deckL'),o('entry'));if(z==='porch'||z==='bed'||mode==='tour'&&escort?.tour.no>0)music?.ahead();if(tv){let on=false;if(z==='bed'||z==='deck'){mv_.copy(tv.c).project(camera);on=mv_.z<1&&Math.abs(mv_.x)<1.25&&Math.abs(mv_.y)<1.3&&(z==='bed'||o('deckL')>.5)&&tv.c.distanceTo(camera.position)<9}tv.step(dt,on)}}
  if(parts){if(parts.step(dt*(mode==='tour'||fl?rate:1),pos)||!DB.length){DB=parts.blocks();if(mode==='walk'&&lev==='deck'&&!glide&&!ride&&!seat&&!free(pos.x,pos.y)&&clear(CB,pos.x,pos.y))aside()}water.step(dt,pos,z==='bath'||(z==='sun'&&pos.y<3.2));marks(z)}if(ppl)ppl.step(dt,pos,fl&&z!=='bath'&&z!=='bed'?'swim':z,mode);if(btl)btl.step(dt*rate,+VIEW.dusk);if(ppl){const c=ppl.mine,k=c.p;c.mk.set(k.x+.30*Math.cos(c.yaw)+.02*Math.sin(c.yaw),1.06,k.z-.30*Math.sin(c.yaw)+.02*Math.cos(c.yaw))}return z}
/* small round buttons on the things that can be used, and the words next to the pointer */
const mv_=new THREE.Vector3();let mT=0,aim=null;const STOPS={tv:['tv','tvj','stereo'],bye:['sign','cart']};      // what can be tapped while the butler talks about it
function marks(z){const T=parts.T,only=mode==='tour'&&!seat&&escort?.cam.v<.06?STOPS[escort.tour.id]:null,show=mode==='walk'&&!glide&&!ride&&!seat&&!blend||!!only;const L=[];for(let i=0;i<T.length;i++){const t=T[i];if(!show||only&&!only.includes(t.id)||!UI.hsOn&&!t.fixed||!parts.usable(t))continue;const c=parts.center(t),d=c.distanceTo(camera.position);if(d>t.reach+(isTouch?.3:.2)||d<.25)continue;mv_.copy(c).project(camera);if(mv_.z>1||Math.abs(mv_.x)>.94||Math.abs(mv_.y)>.86)continue;L.push([Math.hypot(mv_.x*camera.aspect,mv_.y)+d*.12,i,mv_.x,mv_.y,d])}
  // where two buttons would lie on top of each other, only the nearer (or the open) one is shown
  for(let i=L.length-1;i>=0;i--){const q=L[i],o=T[q[1]].on;if(L.some(r=>r!==q&&Math.hypot((r[2]-q[2])*innerWidth/2,(r[3]-q[3])*innerHeight/2)<40&&(T[r[1]].on&&!o||(T[r[1]].on===o&&(r[4]<q[4]||(r[4]===q[4]&&r[1]<q[1]))))))L.splice(i,1)}
  L.sort((a,b)=>a[0]-b[0]);const n=isTouch?5:4,keep=L.slice(0,n);T.forEach((t,i)=>{const k=keep.find(q=>q[1]===i);UI.mark(i,k?[(k[2]*.5+.5)*innerWidth,(.5-k[3]*.5)*innerHeight,Math.max(.78,1.1-k[4]*.05)]:null,parts.words(t))});
  const now=performance.now();if(now-mT>140){mT=now;const lk=document.pointerLockElement===cv;aim=show&&(lk||(mp.on&&!drag))?parts.pick(lk?0:mp.x,lk?0:mp.y):null;const him=show&&(lk||(mp.on&&!drag))?man(lk?0:mp.x,lk?0:mp.y):0;if(him&&(!aim||him<aim.d))aim={him};UI.aim(aim?aim.him?'Ask the butler':parts.words(aim.t):'',lk);cv.style.cursor=aim&&!lk?'pointer':''}}
let frame=0,fdt=.016;const gv=new THREE.Vector3();
function render(){frame++;renderer.info.reset();G.uEV.value=ev;if(life){const z=lastZ;let on=z==='jetty'||z==='porch'||z==='deck'||z==='sun'||z==='swim'||z==='air'&&camera.position.y<30;G.uGz.value=z==='bed'?1:0;if(z==='bed'){gv.set(.10,-.05,-4.05*S);const d=gv.distanceTo(camera.position);gv.project(camera);on=d<4.6&&gv.z<1&&Math.abs(gv.x)<1.5&&Math.abs(gv.y)<1.5}renderer.getDrawingBufferSize(G.uRes.value);life.size(G.uRes.value.x,G.uRes.value.y,z==='bed');life.draw(camera,fdt,on,lite&&frame%2>0)}
  nb.cull(camera,life?.dive?0:lite&&!(mode==='drone'&&eyeY>4)?15:-1);if(air){air.step(G.uTime.value,camera.position.y);air.cull(camera,lastZ==='bed'||lastZ==='bath',!!life?.dive)}renderer.render(scene,camera)}
let last=0,sdt=.0167;
function loop(now){requestAnimationFrame(loop);const ms=last?now-last:16.7;last=now;govern(ms);const raw=Math.min(.1,ms/1000);sdt+=(raw-sdt)*.35;const dt=raw>.05?raw:sdt;G.uTime.value+=dt;fdt=dt;step(dt);apply(dt);render()}

/* ---------- ui wiring ---------- */
UI.wire({drone:{go:startDrone,hold:holdDrone,next:()=>nextShot(1),back:()=>nextShot(-1),end:()=>endDrone(),shots:SHOTS.map(s=>s.t),sec:Math.round(SHOTS.reduce((a,s)=>a+s.dur+.3,0))},tour:()=>{Sound.start();if(mode==='drone')endDrone(true);startTour(0)},walk:()=>{document.activeElement?.blur?.();dry();mode='walk';yaw=vyaw;pitch=vpitch;vel.set(0,0);glideTo({x:.06,y:-4.3,a:0,p:-.03,e:EYE},2.0);UI.mode('walk');Sound.start();if(escort)escort.alone(true,{x:pos.x,y:pos.y});else whenHere=()=>{whenHere=null;if(mode==='walk')escort.alone(true,{x:pos.x,y:pos.y})}},pause:pauseTour,exit:()=>exitTour(),next:()=>nextStop(1),back:()=>nextStop(-1),again:()=>nextStop(0),voice:()=>Voice.toggle(),rate:setRate,rates:RATES,butler,riding:{go:()=>{if(ride){ride.auto=!ride.auto;UI.riding(ride.auto)}},turn:turnRound,out:getOut},tv:{chat:openChat,next:()=>UI.film(tv.next()),stop:()=>leaveTV()},end:{chat:openChat,stay:()=>{UI.end(false);escort?.ask('stay',true)},go:()=>{UI.end(false);if(escort&&!escort.gone)butler()},again:()=>{UI.end(false);startTour(0)}},
  reset:()=>{if(mode==='drone'){startDrone(dr.i,dr.film);return}if(mode==='tour'){startTour(0);return}dry();pos.set(.06,-4.3);yaw=vyaw=0;pitch=vpitch=-.03;zoom=0;vel.set(0,0);mode='walk';UI.mode('walk');escort?.alone(true,{x:pos.x,y:pos.y})},home:()=>{if(mode==='tour')exitTour();if(mode==='drone')endDrone(true);dry();escort?.leave();if(btl){btl.hide(false);btl.place(.36,-2.98,0);btl.look(camera.position)}mode='idle';UI.mode('idle');UI.stop();document.exitPointerLock?.()},
  go:(x,y,a)=>{UI.flash();setTimeout(()=>{if(mode==='tour')exitTour();if(mode==='drone'){endDrone(true);escort?.alone(false,{x,y})}dry();pos.set(x,y);yaw=vyaw=a;pitch=vpitch=-.05;vel.set(0,0);mode='walk';UI.mode('walk');escort?.moved({x,y,yaw:a})},260)},sound:()=>{const v=Sound.toggle();tv?.sound();return v},dusk:()=>setView({...VIEW,dusk:!VIEW.dusk}),light:d=>setView({...VIEW,dusk:d}),hm:()=>setView({...VIEW,hm:!VIEW.hm}),full:()=>{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{})},joy:(x,y)=>joy.set(x,y),touch:isTouch});
UI.actions({mark:i=>{document.activeElement?.blur?.();use(parts.T[i])},dive:()=>setDive(!dive),leave:leaveSea,hs:HS});
window.__v={get air(){return air},get dr(){return dr},SHOTS,startDrone,holdDrone,nextShot,endDrone,zone3,fly,wideMask,get music(){return music},get tv(){return tv},get ride(){return ride},get seat(){return seat},get blend(){return blend},set blend(v){blend=v},watchTV,leaveTV,sitIn,getOut,turnRound,setRate,butler,get rate(){return rate},UI,get btl(){return btl},get escort(){return escort},Voice,floorAt,CB,man,measure:p=>measure(renderer,scene,p,S,h=>{G.uLin.value=h?1:0;G.uUWK.value=0;if(h){G.uOut.value=G.uIn.value=1}ppl?.show(!h);btl?.hide(true);if(btl)btl.root.visible=false;for(const m of mirrors)m.visible=!h}),get parts(){return parts},get water(){return water},get life(){return life},get ppl(){return ppl},use,setDive,leaveSea,walkIn,Sound,V4O,inner,get lev(){return lev},set lev(v){lev=v},get eyeY(){return eyeY},set eyeY(v){eyeY=v},get dy(){return dy_},set dy(v){dy_=v},get dive(){return dive},set dive(v){dive=v},vel,render,set yaw(v){yaw=vyaw=v},set pitch(v){pitch=vpitch=v},set PRO(v){PRO=v;probes()},VIEW,setView,applyView,LITS,EXS,EMIT,get hm(){return hmRoot},get flames(){return flames},resize,govern,PS,frameCost,moving,get scale(){return scale},get lite(){return lite},PROBE,scene,camera,renderer,V,free,zoneAt,EX,G,HS,get mode(){return mode},get pos(){return pos},get tourNo(){return escort?.tour.no},nextStop,key,
  startTour,exitTour,pauseTour,step:(dt)=>{step(dt);apply(dt)},mats,
  shot(x,y,a,p,fov){mode='walk';kneeling=false;glide=null;if(lev!=='sea')eyeY=EYE;pos.set(x,y);yaw=vyaw=a;pitch=vpitch=p||0;vel.set(0,0);apply(.016);if(fov){camera.fov=fov;camera.updateProjectionMatrix()}render()},
  shotQ(x,y,a,p){mode='walk';kneeling=false;glide=null;if(lev!=='sea')eyeY=EYE;pos.set(x,y);yaw=vyaw=a;pitch=vpitch=p||0;vel.set(0,0);apply(.001)},
  setEV(z,e,o){EX[z]={ev:e,out:o}}};
build().then(()=>{window.__ready=true;if(TEST){step(.016);apply(.016);render()}else requestAnimationFrame(loop);UI.ready();if(AUTO){addEventListener('pointerdown',()=>Sound.start(),{capture:true});addEventListener('keydown',()=>Sound.start(),{capture:true});startDrone(0,true)}setTimeout(()=>later(),TEST?10:700)}).catch(e=>{console.error(e);UI.fail(e)});
