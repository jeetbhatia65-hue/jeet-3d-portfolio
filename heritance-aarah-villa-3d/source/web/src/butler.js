/* the butler: body, face, hands, light and shadow. What he does and says is decided in escort.js */
import * as THREE from 'three';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {COMMON} from './glsl.js';
import {BTLH,LPR} from './data.js';
import {clamp,wrap,sst,sample,mixq,contacts,qmul,Body,Walker} from './gait.js';
import {Arm,VM} from './arms.js';

const NJ=52;
const B_V=/* glsl */`attribute vec4 aN,aJ,aW;uniform vec4 uBn[156];varying vec3 vWP,vN,vNg;varying vec2 vUv,vK;
void main(){vec4 w=vec4(aW.xyz,0.);w.w=max(0.,1.-w.x-w.y-w.z);ivec4 j=ivec4(aJ+.5)*3;vec4 q=vec4(position,1.);
  vec4 a=uBn[j.x]*w.x+uBn[j.y]*w.y+uBn[j.z]*w.z+uBn[j.w]*w.w,b=uBn[j.x+1]*w.x+uBn[j.y+1]*w.y+uBn[j.z+1]*w.z+uBn[j.w+1]*w.w,c=uBn[j.x+2]*w.x+uBn[j.y+2]*w.y+uBn[j.z+2]*w.z+uBn[j.w+2]*w.w;
  vWP=vec3(dot(a,q),dot(b,q),dot(c,q));vN=vec3(dot(a.xyz,aN.xyz),dot(b.xyz,aN.xyz),dot(c.xyz,aN.xyz));vUv=uv;vK=vec2(aN.w,aW.w);gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}`;
/* sunlight that the villa lets through: one picture of depths as seen from the sun */
const SUNV=/* glsl */`uniform sampler2D uSD;uniform mat4 uSM;
float sunv(vec3 p){vec4 q=uSM*vec4(p,1.);vec3 u=q.xyz*.5+.5;if(u.x<.002||u.x>.998||u.y<.002||u.y>.998)return 1.;float s=0.;for(int i=0;i<4;i++){vec2 o=(vec2(i&1,i>>1)-.5)*.0011;s+=step(u.z-.0009,textureLod(uSD,u.xy+o,0.).r);s+=step(u.z-.0009,textureLod(uSD,u.xy+o.yx*vec2(1.9,-1.9),0.).r);}return s*.125;}`;
const B_F=COMMON+SUNV+/* glsl */`uniform sampler2D uMap,uNrm;uniform samplerCube uEnv;uniform vec3 uSH[9],uB0,uB1,uBP;uniform float uKx,uFd,uBox,uNy;varying vec3 vWP,vN;varying vec2 vUv,vK;
vec3 irr(vec3 n){return max(uSH[0]+uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x+uSH[4]*(n.x*n.y)+uSH[5]*(n.y*n.z)+uSH[6]*(3.*n.z*n.z-1.)+uSH[7]*(n.x*n.z)+uSH[8]*(n.x*n.x-n.y*n.y),vec3(0.));}
void main(){
  if(uFd<1.&&hsh(gl_FragCoord.xy)>uFd)discard;
  vec4 t=texture2D(uMap,vUv);vec3 nm=texture2D(uNrm,vUv).xyz;float m=floor(vK.y*5.+.5),skin=clamp(t.a*2.-1.,0.,1.),gl=nm.z,eye=step(2.5,m)*step(m,3.5),mou=step(3.5,m);
  vec3 N0=normalize(vN);if(!gl_FrontFacing)N0=-N0;vec3 P=vWP-cameraPosition;float D=length(P);vec3 V=-P/D;
  // relief of skin and cloth
  vec2 g=nm.xy*2.-1.;g.y*=uNy;vec3 dx=dFdx(vWP),dy=dFdy(vWP);vec2 ux=dFdx(vUv),uy=dFdy(vUv);vec3 c1=cross(dy,N0),c2=cross(N0,dx);vec3 T=c1*ux.x+c2*uy.x,B=c1*ux.y+c2*uy.y;float iv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));
  vec3 N=normalize(N0+(T*g.x-B*g.y)*iv*mix(1.05,.80,skin)*(1.-eye));
  float ao=clamp(vK.x,0.,1.);ao=mix(ao,1.,eye*.35);float ao2=mix(ao*ao*(1.25-.25*ao),ao,.35);
  vec3 al=t.rgb;float lum=dot(al,vec3(.3,.59,.11));
  // light from the rooms, the sky and the sun. Skin lets a little red light through
  vec3 Nr=normalize(mix(N,N0,.65*skin)),ia=irr(N),ib=irr(Nr);vec3 E=mix(ia,vec3(ib.r,mix(ib.g,ia.g,.5),ia.b),skin)*mix(vec3(ao2),pow(vec3(ao2),vec3(.72,1.,1.12)),skin);
  float nl=dot(N,uSun),sv=nl>-.4?sunv(vWP+N0*.018+uSun*.02):0.;vec3 wr=vec3(.26,.10,.05)*skin;vec3 L=clamp((vec3(nl,mix(nl,nl,1.),nl)+wr)/(1.+wr),0.,1.)*sv*mix(1.,smoothstep(.05,.55,ao),.6);
  float nv=max(dot(N,V),.02);E+=uSH[0]*(.10+.34*nv)*ao2;      // a little light from the side of the guest, so that the face can always be read
  vec3 c=al*(E+uSunC*L);
  c*=1.+(1.-skin)*(1.-step(.3,gl))*.30*pow(1.-nv,3.);
  // shine
  float hair=(1.-skin)*step(2.5,1000.*uBox*0.+3.)*smoothstep(.16,.05,lum)*uHead;
  float r=mix(mix(.92,.28,gl),mix(.74,.46,gl),skin);r=mix(r,.52,hair);r=mix(r,.07,eye);r=mix(r,.22,mou);float f0=mix(.035,.028,skin);f0=mix(f0,.045,hair);f0=mix(f0,.040,eye);
  float ks=mix(mix(.30,1.,smoothstep(.1,.5,gl)),1.,max(skin*.85,max(eye,mou)));vec3 Ns=mix(N,N0,.25*skin);
  vec3 R=reflect(-V,Ns);vec3 Q=R;if(uBox>.5){vec3 a=(uB1-vWP)/R,b=(uB0-vWP)/R,mx=max(a,b);Q=vWP+R*max(min(min(mx.x,mx.y),mx.z),0.)-uBP;}
  float fr=f0+(1.-f0)*pow(1.-max(dot(Ns,V),0.),5.)*(1.-.80*r);vec3 env=textureLod(uEnv,Q,7.*pow(r,.72)).rgb;float le=dot(env,vec3(.33)),li=dot(ib,vec3(.33))*mix(3.,14.,eye)+.02;env*=1./(1.+le/li);
  c+=env*fr*ks*mix(ao,1.,eye*.5)*(1.-.45*hair)*mix(1.,smoothstep(.0,.38,max(dot(N0,V),0.)),.85);
  if(sv>0.){vec3 H=normalize(uSun+V);float nh=max(dot(Ns,H),0.),a2=r*r*r*r+1e-3,d=nh*nh*(a2-1.)+1.;c+=uSunC*.58*sv*min(a2/(d*d)*.35*(f0+(1.-f0)*pow(1.-max(dot(H,V),0.),5.)),4.)*step(0.,nl)*ks*smoothstep(.05,.5,ao);}
  if(eye>.5)c+=ib*.9*pow(max(dot(reflect(-V,N0),normalize(vec3(.25,.75,.35))),0.),180.)*.8;
  gl_FragColor=vec4(fin(c*uKx),1.);}`;
/* his shadow: soft lozenges where the sun reaches the floor, and a dark touch under the soles everywhere */
const S_V=/* glsl */`uniform vec4 uBx;varying vec2 vP;void main(){vP=uBx.xy+position.xz*uBx.zw;gl_Position=projectionMatrix*viewMatrix*vec4(vP.x,.0062,vP.y,1.);}`;
const S_F=/* glsl */`varying vec2 vP;uniform float uK,uC;uniform vec3 uTi;uniform vec4 uS[12],uQ[12],uF,uG;`+SUNV+/* glsl */`
float cap(vec2 a,vec2 b,vec2 r,vec2 w){vec2 d=b-a;float t=clamp(dot(vP-a,d)/max(dot(d,d),1e-5),0.,1.),R=mix(r.x,r.y,t),W=mix(w.x,w.y,t);return smoothstep(R+W,max(R-W,0.),length(vP-a-d*t));}
void main(){vec2 u=vec2(vP.x,-vP.y)/1.33;if(u.y<-1.36){float yc=-6.02+3.*sin(.06*u.x),d=.18*cos(.06*u.x),o=(u.y-yc)*inversesqrt(1.+d*d)*1.33;if(!(abs(o)<1.0||(u.x>-.5&&u.x<.62&&u.y>yc)))discard;}else if(u.x<-2.32||u.x>4.95||u.y>7.1)discard;
  float k=1.;if(uK>.01){float s=sunv(vec3(vP.x,.012,vP.y));if(s>.01)for(int i=0;i<12;i++)k*=1.-cap(uS[i].xy,uS[i].zw,uQ[i].xy,uQ[i].zw)*.97*s;}
  vec2 p=vP-(uF.xy+uF.zw)*.5;float c=.62*cap(uF.xy,uG.xy,vec2(.046,.040),vec2(.050,.050))+.62*cap(uF.zw,uG.zw,vec2(.046,.040),vec2(.050,.050))+.34*exp(-dot(p,p)*7.5)+.12*exp(-dot(p,p)*1.9);
  gl_FragColor=vec4(mix(vec3(1.),uTi,clamp(1.-k,0.,1.)*uK)*(1.-clamp(c,0.,.86)*uC),1.);}`;

/* light in the rooms, measured once at many places: which place counts how much */
const DOORS=[[.1,.36],[2.03,1.38],[.15,5.1],[2.42,2.42],[2.08,3.4]];
export const zoneB=(x,y)=>y<.36?(x>=1.0&&y>-1.3?'bath':'out'):x>2.03&&y<2.42?'bath':y>5.1||x>2.06?'deck':x>=1.0&&y<.43?'bath':'bed';
function lights(q,x,y,out){out.fill(0);const z=zoneB(x,y);let d=9;for(const p of DOORS)d=Math.min(d,Math.hypot(p[0]-x,p[1]-y));const lk=1-sst(.08,.75,d);let W=0,o=0;const L=LPR.sh[q];
  LPR.p.forEach((p,i)=>{const r=Math.hypot(p[0]-x,p[1]-y),s=p[2]===z?1:lk;if(s<=0)return;const w=s/(Math.pow(r,4)+.0045);W+=w;if(p[2]==='out'||p[2]==='deck')o+=w;for(let k=0;k<27;k++)out[k]+=L[i][k]*w});for(let k=0;k<27;k++)out[k]/=W;return o/W}

export async function makeButler({scene,renderer,S,V,G,TEX,bytes,unpack,pick,camera,low,PROBE,mask}){
  const H=BTLH,u=await bytes('btl.bin');await MeshoptDecoder.ready;
  const geo=g=>{const o=unpack(u,g);o.setAttribute('aN',new THREE.InterleavedBufferAttribute(o.attributes.normal.data,4,0,true));o.deleteAttribute('normal');return o};
  const GE={body:[],head:[]};for(const g of H.geo)GE[g.n][g.lod]=geo(g);
  const hg=H.geo.find(g=>g.n==='head'&&g.lod===0),SHP={};for(const m of hg.mor){const b=new Uint8Array(hg.nv*4);MeshoptDecoder.decodeGltfBuffer(b,hg.nv,4,u.subarray(m.d[0],m.d[0]+m.d[1]),'ATTRIBUTES');const a=new Int8Array(b.buffer),ix=[];for(let i=0;i<hg.nv;i++)if(a[i*4]||a[i*4+1]||a[i*4+2])ix.push(i);const d=new Float32Array(ix.length*3);ix.forEach((v,i)=>{for(let k=0;k<3;k++)d[i*3+k]=a[v*4+k]/127*m.s});SHP[m.n]={ix:Uint16Array.from(ix),d,w:0,v:0}}
  const face=GE.head[0].attributes.position,face0=face.array.slice(),touched=new Uint8Array(hg.nv);face.setUsage(THREE.DynamicDrawUsage);let faceOn=false;
  const CL={};for(const k in H.clips){const c=H.clips[k],b=new Uint8Array(c.n*NJ*8);MeshoptDecoder.decodeGltfBuffer(b,c.n*NJ,8,u.subarray(c.q[0],c.q[0]+c.q[1]),'ATTRIBUTES');const q=new Int16Array(b.buffer),Q=new Float32Array(q.length);for(let i=0;i<q.length;i++)Q[i]=q[i]/32767;const p=new Int16Array(u.slice(c.p[0],c.p[0]+c.p[1]).buffer),P=new Float32Array(c.n*3);for(let i=0;i<c.n;i++)for(let j=0;j<3;j++)P[i*3+j]=p[i*4+j]/8192;CL[k]={n:c.n,fps:c.fps,v:c.v,Q,P,len:c.n/c.fps,j:NJ}}
  const A=new Float32Array(NJ*4);for(let i=0;i<NJ;i++)A[i*4+3]=1;const rig={J:Float32Array.from(H.J),A,par:H.par.map((p,i)=>i===6||i===10?3:i===14||i===18?0:p),hip:H.hip},J=rig.J;contacts(CL.walk,rig);
  const v3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
  /* ----- drawing ----- */
  const root=new THREE.Group();root.matrixAutoUpdate=false;const uB={value:new Float32Array(NJ*12)},uSH={value:Array.from({length:9},()=>v3())},uFd={value:1},uKx={value:1},uBox={value:0},uSD={value:null},uSM={value:new THREE.Matrix4()},uEnv={value:null},uB0={value:v3()},uB1={value:v3()},uBP={value:v3()},uNy={value:1};
  const mat=(n,head)=>{const m=new THREE.ShaderMaterial({uniforms:{...pick(),uMap:{value:TEX[`ppl_btl_${n}_c`]},uNrm:{value:TEX[`ppl_btl_${n}_n`]},uBn:uB,uSH,uFd,uKx,uBox,uSD,uSM,uEnv,uB0,uB1,uBP,uNy,uHead:{value:head}},vertexShader:B_V,fragmentShader:B_F.replace('uniform float uKx','uniform float uHead,uKx'),side:THREE.DoubleSide});m.name='butler_'+n;return m};
  const M={body:new THREE.Mesh(GE.body[0],mat('body',0)),head:new THREE.Mesh(GE.head[0],mat('head',1))};for(const m of Object.values(M)){m.frustumCulled=false;m.matrixAutoUpdate=false;m.renderOrder=1.5;m.userData.nomask=true;root.add(m)}
  const uK={value:0},uC={value:.6},sh=new THREE.Mesh(new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:{uBx:{value:new THREE.Vector4()},uK,uC,uTi:{value:v3(.50,.53,.60)},uS:{value:new Float32Array(48)},uQ:{value:new Float32Array(48)},uF:{value:new THREE.Vector4()},uG:{value:new THREE.Vector4()},uSD,uSM},vertexShader:S_V,fragmentShader:S_F,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor}));sh.frustumCulled=false;sh.matrixAutoUpdate=false;sh.renderOrder=5;sh.userData.nomask=true;root.add(sh);
  root.visible=false;scene.add(root);root.updateMatrixWorld(true);
  const SEG=[[16,15,.050,.060],[15,14,.062,.088],[20,19,.050,.060],[19,18,.062,.088],[0,2,.140,.145],[2,3,.150,.160],[3,4,.150,.060],[4,5,.062,.098],[7,8,.054,.046],[8,9,.044,.040],[11,12,.054,.046],[12,13,.044,.040]];
  /* depth picture from the sun */
  let rt=null;function sun(dir,hide){const n=low?1024:2048;if(!rt){rt=new THREE.WebGLRenderTarget(n,n,{depthBuffer:true,generateMipmaps:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});rt.depthTexture=new THREE.DepthTexture(n,n,THREE.UnsignedIntType);rt.depthTexture.minFilter=rt.depthTexture.magFilter=THREE.NearestFilter}
    const c=V(1.0,.6,.6),cam=new THREE.OrthographicCamera(-10.5,10.5,10.5,-10.5,1,62);cam.position.copy(c).addScaledVector(dir,34);cam.lookAt(c);cam.updateMatrixWorld(true);mask(rt,cam,hide);uSD.value=rt.depthTexture;uSM.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)}
  /* ----- state ----- */
  const w=new Walker(0,0,0,CL.walk,{hip:rig.hip,acc:1.0,dec:1.35,rate:2.5}),body=new Body(rig),q1=new Float32Array(NJ*4),q2=new Float32Array(NJ*4),p1=new Float32Array(3),p2=new Float32Array(3),q0=new Float32Array(4),qz=new Float32Array(4),qy=new Float32Array(4),lift=v3();
  /* recorded motions, one laid over the other: whatever is still fading goes on underneath, so nothing ever jumps */
  const L=[{k:'idle',t:0,x:1,T:1}],play=(k,t=0,T=.6)=>{L.push({k,t,x:0,T});if(L.length>6)L.splice(0,1)};
  const arm=[0,1].map(i=>new Arm(body,J,i)),LK={y:0,p:0,vy:0,vp:0,w:0,ey:0,ep:0,t:v3(),on:false},BW={v:0,to:0},RC={v:0,s:1},TW={v:0,d:0},DP={v:0,to:0};
  const st={path:null,s:0,len:0,vmax:1.02,slip:null,face:null,arrived:true,talking:false,unit:0,hidden:false,vis:null,emo:.12,blink:2,bl:0,brow:0,fade:1};let time=0,fresh=true,zoneK='bed',seen=0;
  const setQ=(o,x,y,z,a)=>{const s=Math.sin(a/2);o[0]=x*s;o[1]=y*s;o[2]=z*s;o[3]=Math.cos(a/2)},pre=(q,j,k)=>{for(let i=0;i<4;i++)q0[i]=k[j*4+i];qmul(q,0,q0,0,k,j*4)};
  const slerpTo=(W,j,q,qi,k)=>{const o=j*4;let d=W[o]*q[qi]+W[o+1]*q[qi+1]+W[o+2]*q[qi+2]+W[o+3]*q[qi+3];const s=d<0?-k:k,r=1-k;let x=W[o]*r+q[qi]*s,y=W[o+1]*r+q[qi+1]*s,z=W[o+2]*r+q[qi+2]*s,v=W[o+3]*r+q[qi+3]*s;const l=1/Math.sqrt(x*x+y*y+z*z+v*v);W[o]=x*l;W[o+1]=y*l;W[o+2]=z*l;W[o+3]=v*l};
  /* ----- moving about ----- */
  const cum=pt=>{let a=[0];for(let i=1;i<pt.length;i++)a.push(a[i-1]+Math.hypot(pt[i][0]-pt[i-1][0],pt[i][1]-pt[i-1][1]));return a};
  const at=(s,o)=>{const P=st.path,C=st.cum;let i=1;while(i<P.length-1&&C[i]<s)i++;const k=clamp((s-C[i-1])/Math.max(C[i]-C[i-1],1e-6),0,1);o[0]=P[i-1][0]+(P[i][0]-P[i-1][0])*k;o[1]=P[i-1][1]+(P[i][1]-P[i-1][1])*k;return o},tq=[0,0];
  function go(pts,o={}){const P=[[w.x,w.z],...pts.map(p=>[p[0]*S,-p[1]*S])].filter((p,i,a)=>!i||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>.02);st.face=o.face??null;if(P.length<2){st.path=null;st.arrived=true;return}st.path=P;st.cum=cum(P);st.len=st.cum.at(-1);st.s=0;st.vmax=o.v||1.02;st.arrived=st.len<.14}
  /* a short step back or aside, without turning round */
  function halt(){st.path=null;st.arrived=true}
  function shift(x,y){st.slip={x:x*S,z:-y*S,v:0}}
  function place(x,y,yaw){st.slip=null;w.x=x*S;w.z=-y*S;w.yaw=yaw;w.on=false;w.v=0;w.s=0;w.w=0;st.path=null;st.arrived=true;st.face=null;fresh=true;arm.forEach(a=>a.clear());BW.v=BW.to=0;DP.v=DP.to=0;TW.v=0;L.length=0;L.push({k:'idle',t:Math.random()*8,x:1,T:1});hush=9}
  function travel(dt){let vx=0,vz=0;if(st.path&&!st.arrived){let best=9e9,bs=st.s;for(let s=st.s;s<=Math.min(st.len,st.s+.6);s+=.04){at(s,tq);const d=Math.hypot(tq[0]-w.x,tq[1]-w.z);if(d<best){best=d;bs=s}}st.s=bs;const rem=st.len-st.s,la=Math.min(st.len,st.s+clamp(.30+.22*w.v,.3,.55));at(la,tq);let dx=tq[0]-w.x,dz=tq[1]-w.z;const d=Math.hypot(dx,dz)||1,sp=Math.min(st.vmax,Math.sqrt(2*.85*Math.max(rem-.02,0))+.05);
      if(rem<.09||(la===st.len&&d<.09)){st.arrived=true;st.path=null}else{vx=dx/d*sp;vz=dz/d*sp}}
    let f=st.face;if(f&&f.isVector3)f=Math.atan2(f.x-w.x,f.z-w.z);w.drive(dt,vx,vz,f,body.busy);
    if(st.slip){if(w.on||st.path)st.slip=null;else{const dx=st.slip.x-w.x,dz=st.slip.z-w.z,d=Math.hypot(dx,dz);st.slip.v=Math.min(st.slip.v+dt*1.1,.42,Math.sqrt(1.3*d)+.02);const k=Math.min(1,st.slip.v*dt/Math.max(d,1e-4));w.x+=dx*k;w.z+=dz*k;if(d<.012)st.slip=null}}}
  /* ----- talking hands ----- */
  const UNITS=[['talk',.2,6.9],['talk',7.0,12.2],['talk',12.3,20.0],['talk',20.1,25.0],['talk2',0,4.6],['talk2',4.7,9.4],['hands',.1,6.1],['hands',6.2,10.6],['hands',11.4,17.6]];let uend=0;
  let hush=9;function gestures(dt){const busy=arm[0].busy||arm[1].busy||w.on||w.s>.05,c=L.at(-1);hush=st.talking?0:hush+dt;      // between two sentences the hands do not drop at once
    if(st.talking&&!busy){if(c.k==='idle'||c.k==='nod'||c.t>uend){let i=Math.random()*UNITS.length|0;if(i===st.unit)i=(i+1)%UNITS.length;st.unit=i;const[k,a,b]=UNITS[i];play(k,a,.80);uend=b}}else if(c.k!=='idle'&&c.k!=='nod'&&(busy||hush>.55||c.t>uend))play('idle',Math.random()*10,busy?.60:.95);
    if(c.k==='nod'&&c.t>CL.nod.len-.5)play('idle',0,.5)}
  /* ----- one moment of the body ----- */
  const gA=VM.v3(),gB=VM.v3(),gC=VM.v3(),gD=VM.v3();
  /* how far the thing in his hand is from the wrist: along the fingers, and out of the palm */
  const GRIP={bar:[.080,.021],hook:[.124,.040],tip:[.168,.034],flat:[.105,.024]};
  function goal(m,a){const g=m.g,P=body.P,U=a.u*3,sg=a.sg;
    if(m.k==='heart'){VM.set(g.p,.185*(-sg),-.100,.178);VM.set(gA,.88*(-sg),.44,.10);VM.set(gB,0,-.05,-1);a.palm(gA,gB,g.q);g.a=0;g.f.set(a.FP.flat);return}
    if(m.k==='show'){const t=m.t;a.loc(t.x-P[U],t.y-P[U+1],t.z-P[U+2],gA);const D=Math.max(VM.len(gA),.2);let az=Math.atan2(gA[0]*sg,gA[2]),el=Math.asin(clamp(gA[1]/D,-1,1));if(az<-2)az+=6.2832;
      if(m.sweep)az-=m.sweep*(1-sst(.35,1.25,m.x));      // a hand that invites comes from the middle and opens outwards
      az=az>.72?.72+.32*(1-Math.exp((.72-az)/.32)):az<-.28?-.28-.15*(1-Math.exp((az+.28)/.15)):az;el=clamp(el*.60-.27+(m.up||0),-.95,.20);
      const far=clamp((D-.9)/1.6,0,1),R=Math.min(a.L*(.70+.15*far),Math.max(a.L*.60,D-.27)),ce=Math.cos(el),b=beat*.012;
      VM.set(g.p,Math.sin(az)*ce*R*sg+.004*Math.sin(time*1.3+a.s),Math.sin(el)*R+.005*Math.sin(time*1.9)-b,Math.cos(az)*ce*R+.004*Math.cos(time*1.1));
      VM.set(gB,gA[0]-g.p[0],gA[1]-g.p[1],gA[2]-g.p[2]);VM.nrm(gB);gB[1]=clamp(gB[1],-.62,.55);VM.nrm(gB);a.loc(0,1,0,gC);if(a.s)VM.cross(gC,gB,gD);else VM.cross(gB,gC,gD);VM.nrm(gD);const r=m.roll??.95,c=Math.cos(r),q=Math.sin(r);VM.set(gC,gD[0]*c+gC[0]*q,gD[1]*c+gC[1]*q,gD[2]*c+gC[2]*q);a.palm(gB,gC,g.q);g.a=.10*sg;g.f.set(a.FP.open);return}
    // a hand on something: the place, where the fingers point, where the palm looks
    if(m.fn)m.fn(m.t);const[R,O]=GRIP[m.grip],pre=1-sst(.50,.98,m.x);a.loc(m.f.x,m.f.y,m.f.z,gA);VM.nrm(gA);a.loc(m.n.x,m.n.y,m.n.z,gB);const d=VM.dot(gA,gB);for(let i=0;i<3;i++)gB[i]-=gA[i]*d;VM.nrm(gB);
    a.loc(m.t.x-P[U],m.t.y-P[U+1],m.t.z-P[U+2],gC);for(let i=0;i<3;i++)g.p[i]=gC[i]-gA[i]*(R+.050*pre)-gB[i]*(O+.050*pre);a.need=VM.len(g.p)-a.L*.955;a.palm(gA,gB,g.q);g.a=m.a||0;g.f.set(a.FP[m.grip])}
  let beat=0;const fv=v3();
  function pose(dt){for(const c of L){c.t+=dt;c.x=Math.min(1,c.x+dt/c.T)}for(let i=L.length-1;i>0;i--)if(L[i].x>=1){L.splice(0,i);break}sample(CL[L[0].k],L[0].t,q1,p1);for(let i=1;i<L.length;i++){const c=L[i];sample(CL[c.k],c.t,q2,p2);mixq(q1,q2,c.x*c.x*(3-2*c.x),p1,p2)}
    const m=w.mix;if(m>.001){sample(CL.walk,w.t,q2,p2);mixq(q1,q2,m,p1,p2)}
    // where he looks: eyes first, then the head, a little of the chest
    let ty=0,tp=0;if(LK.on){const P=body.P,hx=P[15],hy=P[16]+.09,hz=P[17],dx=LK.t.x-hx,dy=LK.t.y-hy,dz=LK.t.z-hz;ty=wrap(Math.atan2(dx,dz)-w.yaw);tp=Math.atan2(dy,Math.hypot(dx,dz));if(Math.abs(ty)>2.2)ty=0}
    const hyT=clamp(ty,-1.15,1.15),hpT=clamp(tp,-.62,.42);LK.w+=((LK.on?1:0)-LK.w)*(1-Math.exp(-dt*3.2));const k1=1-Math.exp(-dt*5.2);LK.vy+=(clamp((hyT-LK.y)*5.5,-3.4,3.4)-LK.vy)*Math.min(1,dt*11);LK.y+=LK.vy*dt;LK.p+=(hpT-LK.p)*k1;LK.ey=clamp((ty-LK.y*.92)/.50,-1,1)*LK.w;LK.ep=clamp((tp-LK.p*.85)/.40,-1,1)*LK.w;
    const turnJ=(j,ay,ap,keep)=>{const o=j*4;setQ(qy,0,1,0,ay);setQ(qz,1,0,0,-ap);qmul(qy,0,qz,0,qy,0);for(let i=0;i<4;i++)q0[i]=q1[o+i];const s=q0[3]<0?-1:1;let x=q0[0]*s*keep,y=q0[1]*s*keep,z=q0[2]*s*keep,v=1-keep+q0[3]*s*keep;const l=1/Math.hypot(x,y,z,v);qz[0]=x*l;qz[1]=y*l;qz[2]=z*l;qz[3]=v*l;qmul(qy,0,qz,0,qy,0);slerpTo(q1,j,qy,0,LK.w)};
    setQ(qz,0,1,0,LK.y*.10*LK.w);for(let j=3;j<NJ;j++)if(j<14||j>21)pre(qz,j,q1);turnJ(4,LK.y*.40,LK.p*.35,.6);turnJ(5,LK.y*.90,LK.p*.85,.42);
    // something is a little out of reach: he leans over and turns that shoulder forward until the hand is there
    {let far=-1,on=false,tw=0;for(let i=0;i<2;i++){const a=arm[i],m=a.top;if(!m||m.x<-.2)continue;if(m.k==='touch'){on=true;const d=a.need??-1;if(d>far){far=d;if(RC.v<.03)RC.s=i?1:-1}}else if(m.k==='show')tw=clamp(wrap(Math.atan2(m.t.x-w.x,m.t.z-w.z)-w.yaw)*.30,-.36,.36)}
      if(on&&!fresh&&!w.on){if(far>0)RC.v=Math.min(.42,RC.v+Math.min(far*5.5,1.0)*dt);else if(far<-.05)RC.v=Math.max(0,RC.v-.25*dt)}else RC.v*=Math.exp(-dt*3.2);if(fresh)RC.v=0;
      TW.d+=(clamp((tw-TW.v)*4.2,-.9,.9)-TW.d)*Math.min(1,dt*7);TW.v+=TW.d*dt}
    BW.d=(BW.d||0)+(clamp((BW.to-BW.v)*4.4,-1.1,1.1)-(BW.d||0))*Math.min(1,dt*7);BW.v+=BW.d*dt;DP.d=(DP.d||0)+(clamp((DP.to-DP.v)*4.4,-.30,.30)-(DP.d||0))*Math.min(1,dt*7);DP.v+=DP.d*dt;
    const lean=BW.v+RC.v;if(lean>.002)for(let j=1;j<NJ;j++){if(j>13&&j<22)continue;const hang=j>21||(j>6&&j<10)||(j>10&&j<14);setQ(qz,1,0,0,lean*(hang?.18:j===1?.35:j===2?.72:j===5?1.12-.5*RC.v:1));pre(qz,j,q1)}      // arms that do nothing hang straight down, also when he bends
    const tn=RC.s*RC.v+TW.v;if(Math.abs(tn)>.002){for(let j=2;j<NJ;j++){if(j===5||j>13&&j<22)continue;setQ(qz,0,1,0,tn*(j===2?.45:j===4?.40:.95));pre(qz,j,q1)}}
    // who bends down moves the hips back a little, or he would fall over
    const hb=.16*Math.sin(Math.max(0,lean))*(1-w.mix);body.dip=DP.v*(1-w.mix);lift.set(w.x-Math.sin(w.yaw)*hb,-body.dip,w.z-Math.cos(w.yaw)*hb);body.fk(lift,w.yaw,q1,p1);
    for(const a of arm){a.step(dt);a.apply(goal)}
    body.feet(dt,w.yaw,w.on?{c:CL.walk,t:w.t}:null,fresh);fresh=false;body.write(uB.value)}
  /* ----- mouth, eyes, brows ----- */
  const VIS=['SIL','PP','FF','TH','DD','KK','CH','SS','NN','RR','AA','E','I','O','U'],AMP={PP:1,FF:.95,TH:.8,DD:.62,KK:.6,CH:.9,SS:.75,NN:.62,RR:.75,AA:.47,E:.58,I:.66,O:.78,U:.95};
  function mimic(dt){const want={};if(st.vis)for(const [i,x] of st.vis)if(i){const n=VIS[i];want[n]=Math.max(want[n]||0,x*AMP[n])}
    st.blink-=dt;if(st.blink<0){st.blink=1.9+Math.random()*3.4;st.bl=1}if(st.bl>0){st.bl-=dt/.15;const q=1-Math.abs(st.bl*2-1);want.blink=clamp(q*1.35,0,1)}
    st.brow+=((st.talking?.22+.20*Math.sin(time*1.7)*Math.sin(time*.63):0)-st.brow)*Math.min(1,dt*3);want.browIn=st.brow*.6;want.browOut=st.brow*.7;want.smile=st.emo*(st.vis&&st.vis.length?.75:1);want.cheek=st.emo*.35;
    if(LK.ey>0)want.lookL=LK.ey;else want.lookR=-LK.ey;if(LK.ep>0)want.lookU=LK.ep;else want.lookD=-LK.ep;
    const arr=face.array;let any=false;for(const n in SHP){const s=SHP[n],t=want[n]||0,f=n==='blink'?60:/^(look|brow|smile|cheek)/.test(n)?9:24;s.w+=(t-s.w)*Math.min(1,dt*f);if(s.w<.004&&t===0)s.w=0;if(s.w>0)any=true}
    if(!any&&!faceOn)return;arr.set(face0);for(const n in SHP){const s=SHP[n];if(!s.w)continue;const ix=s.ix,d=s.d,k=s.w;for(let i=0,j=0;i<ix.length;i++,j+=3){const v=ix[i]*3;arr[v]+=d[j]*k;arr[v+1]+=d[j+1]*k;arr[v+2]+=d[j+2]*k}}face.needsUpdate=true;faceOn=any}
  /* ----- light and shadow of the place where he stands ----- */
  const L27=new Float32Array(27),LS=new Float32Array(27);let lk0=true,oz=0;
  function light(dt,q){const x=w.x/S,y=-w.z/S,o=lights(q,x,y,L27),k=lk0?1:1-Math.exp(-dt*7);lk0=false;for(let i=0;i<27;i++)LS[i]+=(L27[i]-LS[i])*k;oz+=(o-oz)*k;for(let i=0;i<9;i++)uSH.value[i].set(LS[i*3],LS[i*3+1],LS[i*3+2]);
    {const u=uSH.value[0],e=(u.x*.3+u.y*.59+u.z*.11)*G.uOut.value;uKx.value=G.uIn.value*(1-oz)+G.uOut.value*oz*clamp(Math.pow((.41-.27*q)/Math.max(e,.02),.42),1,1.75)}const z=zoneB(x,y),p=PROBE[z==='out'?'out':z==='deck'?'deck':z];uEnv.value=p.env.value;uBox.value=p.box?1:0;if(p.box){uB0.value.copy(p.box[0]);uB1.value.copy(p.box[1]);uBP.value.copy(p.pos)}zoneK=z;
    const sy=G.uSun.value,day=sy.y>.2,P=body.P,U=sh.material.uniforms;uK.value=day?.84:.0;uC.value=.40+.32*(1-oz);const kx=day?-sy.x/sy.y:0,kz=day?-sy.z/sy.y:0;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;const s=U.uS.value,r=U.uQ.value;SEG.forEach(([a,b,r0,r1],i)=>{const A=a*3,B=b*3,ya=Math.max(P[A+1],0),yb=Math.max(P[B+1]+(i===7?.10:0),0),o=i*4;s[o]=P[A]+kx*ya;s[o+1]=P[A+2]+kz*ya;s[o+2]=P[B]+kx*yb;s[o+3]=P[B+2]+kz*yb;r[o]=r0;r[o+1]=r1;r[o+2]=.012+.028*ya;r[o+3]=.012+.028*yb;x0=Math.min(x0,s[o],s[o+2]);x1=Math.max(x1,s[o],s[o+2]);z0=Math.min(z0,s[o+1],s[o+3]);z1=Math.max(z1,s[o+1],s[o+3])});
    U.uF.value.set(P[48],P[50],P[60],P[62]);U.uG.value.set(P[51]+(P[51]-P[48])*.35,P[53]+(P[53]-P[50])*.35,P[63]+(P[63]-P[60])*.35,P[65]+(P[65]-P[62])*.35);const cx=(P[48]+P[60])/2,cz=(P[50]+P[62])/2;x0=Math.min(x0,cx-1.0);x1=Math.max(x1,cx+1.0);z0=Math.min(z0,cz-1.0);z1=Math.max(z1,cz+1.0);U.uBx.value.set((x0+x1)/2,(z0+z1)/2,(x1-x0)/2+.2,(z1-z0)/2+.2)}
  const fr=new THREE.Frustum(),fm=new THREE.Matrix4(),sp=new THREE.Sphere();
  function step(dt,q=0){time+=dt;const d=Math.min(dt,.1);travel(d);gestures(d);beat*=Math.exp(-d*5.5);if(st.hidden){root.visible=false;fresh=true;return}
    sp.center.set(w.x,.9,w.z);sp.radius=1.5;fm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);fr.setFromProjectionMatrix(fm);const D=Math.hypot(camera.position.x-w.x,camera.position.z-w.z);st.seen=D<1.6||fr.intersectsSphere(sp);st.d=D;
    pose(d);const near=D<(low?3.2:6);mimic(d);M.head.geometry=GE.head[near?0:1];M.body.geometry=GE.body[near?0:1];light(d,q);const f=sst(.34,.62,D)*st.fade;uFd.value=f;root.visible=f>.02&&D<60;sh.visible=f>.5}
  const sv=v3();
  return{root,w,body,st,arm,LK,L,CL,step,go,place,sun,play,M,uFd,face:{SHP},rig,shift,halt,uSH,uKx,uNy,
    /* how far he still has to turn */
    off(){let f=st.face;if(f===null||f===undefined)return 0;if(f.isVector3)f=Math.atan2(f.x-w.x,f.z-w.z);return Math.abs(wrap(f-w.yaw))},get x(){return w.x/S},get y(){return-w.z/S},get yaw(){return w.yaw},get head(){return sv.set(body.P[15],body.P[16]+.08,body.P[17])},
    look(t){if(!t){LK.on=false;return}LK.on=true;LK.t.copy(t)},bow(a){BW.to=a},
    /* show something with an open hand. First he turns so that he has both in front of him, the guest and the thing; then the arm on that side comes up */
    show(t,o={}){if(!t){for(const a of arm)if(a.kind==='show')a.put('free',{T:.95});return}if(typeof o==='number')o={side:o};
      const td=Math.atan2(t.x-w.x,t.z-w.z);let fy=w.yaw;
      if(o.turn!==false&&!w.on&&!st.path&&!st.slip){const e=st.eye;if(o.face!==undefined)fy=o.face;else if(e){const gd=Math.atan2(e.x-w.x,e.z-w.z),a=wrap(td-gd),m=Math.abs(a),rel=Math.abs(wrap(td-w.yaw)),rg=Math.abs(wrap(gd-w.yaw));fy=m<.87?gd+a*.36:m<1.95?gd+a*.52:td-Math.sign(a)*1.24;if(rel<.95&&rg<1.30)fy=w.yaw}else if(Math.abs(wrap(td-w.yaw))>1.1)fy=td-Math.sign(wrap(td-w.yaw))*.9;st.face=wrap(fy)}
      const rel=wrap(td-fy),on=arm[0].kind==='show'?0:arm[1].kind==='show'?1:-1,k=o.side??(Math.abs(rel)<.22&&on>=0?on:Math.abs(rel)<.12?1:rel>0?0:1),A=arm[k],B=arm[1-k];if(B.kind==='show')B.put('free',{T:.95});
      const tn=Math.abs(wrap(fy-w.yaw)),m=A.kind==='show'&&A.top;if(m&&m.t.distanceTo(t)<.02)return k;A.put('show',{T:o.T||(m?.72:.86),w:clamp((tn-.5)*.32,0,.42),t:v3().copy(t),sweep:o.sweep||0,up:o.up||0,roll:o.roll,arc:m?.05:.15,lim:.62});return k},
    /* put a hand on something: place, direction of the fingers, direction of the palm, kind of grip. A function gives a place that moves */
    touch(t,s=1,o={}){const a=arm[s];if(!t){const m=a.top;if(!m||m.k==='free'||m.k==='show')return;const p={T:o.T||.90,arc:.08};if(m.k==='touch'){const q=VM.v3(),r=VM.v3();a.loc(m.f.x,m.f.y,m.f.z,q);a.loc(m.n.x,m.n.y,m.n.z,r);p.off=[-.05*q[0]-.035*r[0],-.05*q[1]-.035*r[1],-.05*q[2]-.035*r[2]]}a.put('free',p);return}
      if(o.mode==='heart'){a.put('heart',{T:.95,arc:.02,lim:1.0});return}const q={T:o.T||.80,grip:o.grip||'bar',f:o.f||fv.set(0,0,1).clone(),n:o.n||v3(0,-1,0),t:v3(),fn:null,lim:1.0,a:o.a||0,arc:.12};if(typeof t==='function'){q.fn=t;t(q.t)}else q.t.copy(t);a.need=-1;a.put('touch',q)},
    /* how surely the hand is on the thing, 0 to 1, and how far it still is from it (metres) */
    held(s){const m=arm[s].top;return m&&m.k==='touch'?clamp(m.x,0,1):0},gap(s){return arm[s].miss},
    crouch(a){DP.to=a},beat(k=1){beat=Math.max(beat,k)},
    rest(){for(const a of arm)a.put('free',{T:.95});DP.to=0},hide(v){st.hidden=v}}}

/* only for the workshop (?test): measures the light at the places in the list, see lightprobes.py */
export function measure(renderer,scene,pts,S,hide){const rt=new THREE.WebGLCubeRenderTarget(32,{type:THREE.FloatType,generateMipmaps:false}),cam=new THREE.CubeCamera(.05,1500,rt),out=[],buf=new Float32Array(32*32*4),DIR=[(a,b)=>[1,-b,-a],(a,b)=>[-1,-b,a],(a,b)=>[a,1,b],(a,b)=>[a,-1,-b],(a,b)=>[a,-b,1],(a,b)=>[-a,-b,-1]];hide(true);
  for(const[x,y] of pts){const C=new Float64Array(27);for(const h of[1.25]){cam.position.set(x*S,h,-y*S);cam.updateMatrixWorld(true);cam.update(renderer,scene);for(let f=0;f<6;f++){renderer.readRenderTargetPixels(rt,0,0,32,32,buf,f);for(let j=0;j<32;j++)for(let i=0;i<32;i++){const a=(i+.5)/16-1,b=(j+.5)/16-1;let[dx,dy,dz]=DIR[f](a,b);const l2=1+a*a+b*b,l=Math.sqrt(l2),dw=4/(32*32*l2*l);dx/=l;dy/=l;dz/=l;const Y=[.282095,.488603*dy,.488603*dz,.488603*dx,1.092548*dx*dy,1.092548*dy*dz,.315392*(3*dz*dz-1),1.092548*dx*dz,.546274*(dx*dx-dy*dy)],o=(j*32+i)*4;for(let k=0;k<9;k++)for(let c=0;c<3;c++)C[k*3+c]+=Math.min(buf[o+c],5)*Y[k]*dw}}}
    const F=[.282095,.488603*2/3,.488603*2/3,.488603*2/3,1.092548/4,1.092548/4,.315392/4,1.092548/4,.546274/4];out.push([...C].map((v,i)=>+(v*F[i/3|0]).toFixed(5)))}hide(false);rt.dispose();return out}
