/* the butler: body, face, hands, light and shadow. What he does and says is decided in escort.js */
import * as THREE from 'three';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {COMMON} from './glsl.js';
import {BTLH,LPR} from './data.js';
import {clamp,wrap,sst,sample,mixq,contacts,twoBone,qmul,qrot,qarc,Body,Walker} from './gait.js';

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
  /* how the hands lie in the rest pose */
  const v3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),jv=i=>v3(J[i*3],J[i*3+1],J[i*3+2]),HB=[[9,28,25,34,-1],[13,43,40,49,1]].map(([h,mid,ixf,pin,sx])=>{const f=jv(mid).sub(jv(h)).normalize(),a=jv(ixf).sub(jv(pin)).normalize(),n=f.clone().cross(a).normalize();if(n.x*sx<0)n.negate();const s=f.clone().cross(n);return new THREE.Matrix4().makeBasis(f,n,s).transpose()});
  const hM=new THREE.Matrix4(),hQ=new THREE.Quaternion();
  const handQ=(side,f,n,o)=>{const F=v3().copy(f).normalize(),N=v3().copy(n).addScaledVector(F,-n.dot(F)).normalize(),s=F.clone().cross(N);hM.makeBasis(F,N,s).multiply(HB[side]);hQ.setFromRotationMatrix(hM);o[0]=hQ.x;o[1]=hQ.y;o[2]=hQ.z;o[3]=hQ.w};
  const ARM=[[6,7,8,9,...Array.from({length:15},(_,i)=>22+i)],[10,11,12,13,...Array.from({length:15},(_,i)=>37+i)]],MIR=Array.from({length:NJ},(_,i)=>i<6?i:i<10?i+4:i<14?i-4:i<18?i+4:i<22?i-4:i<37?i+15:i-15);
  const still=(k,t)=>{const q=new Float32Array(NJ*4),p=new Float32Array(3);sample(CL[k],t,q,p);return q},mirror=q=>{const o=new Float32Array(NJ*4);for(let i=0;i<NJ;i++){const a=i*4,b=MIR[i]*4;o[a]=q[b];o[a+1]=-q[b+1];o[a+2]=-q[b+2];o[a+3]=q[b+3]}return o};
  const SHOW_R=still('show',.35),GRIP_R=still('grip',.12),REST=still('idle',0),SHOW=[mirror(SHOW_R),SHOW_R],GRIP=[mirror(GRIP_R),GRIP_R];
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
  const L={a:{k:'idle',t:0},b:null,w:1,f:.6};const play=(k,t=0,f=.6)=>{L.b=L.a;L.a={k,t};L.w=0;L.f=f};
  const arm=[0,1].map(()=>({w:0,to:0,mode:'show',t:v3(),fn:null,f:null,n:null,sp:2.6})),LK={y:0,p:0,vy:0,vp:0,w:0,ey:0,ep:0,t:v3(),on:false},BW={v:0,to:0},RC={v:0,s:1},ALEN=[6,10].map(i=>Math.hypot(J[i*3+6]-J[i*3+3],J[i*3+7]-J[i*3+4],J[i*3+8]-J[i*3+5])+Math.hypot(J[i*3+9]-J[i*3+6],J[i*3+10]-J[i*3+7],J[i*3+11]-J[i*3+8])+.082);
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
  function place(x,y,yaw){st.slip=null;w.x=x*S;w.z=-y*S;w.yaw=yaw;w.on=false;w.v=0;w.s=0;w.w=0;st.path=null;st.arrived=true;st.face=null;fresh=true;arm.forEach(a=>{a.w=a.to=0});L.a={k:'idle',t:Math.random()*8};L.b=null;L.w=1}
  function travel(dt){let vx=0,vz=0;if(st.path&&!st.arrived){let best=9e9,bs=st.s;for(let s=st.s;s<=Math.min(st.len,st.s+.6);s+=.04){at(s,tq);const d=Math.hypot(tq[0]-w.x,tq[1]-w.z);if(d<best){best=d;bs=s}}st.s=bs;const rem=st.len-st.s,la=Math.min(st.len,st.s+clamp(.30+.22*w.v,.3,.55));at(la,tq);let dx=tq[0]-w.x,dz=tq[1]-w.z;const d=Math.hypot(dx,dz)||1,sp=Math.min(st.vmax,Math.sqrt(2*.85*Math.max(rem-.02,0))+.05);
      if(rem<.09||(la===st.len&&d<.09)){st.arrived=true;st.path=null}else{vx=dx/d*sp;vz=dz/d*sp}}
    let f=st.face;if(f&&f.isVector3)f=Math.atan2(f.x-w.x,f.z-w.z);w.drive(dt,vx,vz,f,body.busy);
    if(st.slip){if(w.on||st.path)st.slip=null;else{const dx=st.slip.x-w.x,dz=st.slip.z-w.z,d=Math.hypot(dx,dz);st.slip.v=Math.min(st.slip.v+dt*1.1,.42,Math.sqrt(1.3*d)+.02);const k=Math.min(1,st.slip.v*dt/Math.max(d,1e-4));w.x+=dx*k;w.z+=dz*k;if(d<.012)st.slip=null}}}
  /* ----- talking hands ----- */
  const UNITS=[['talk',.2,6.9],['talk',7.0,12.2],['talk',12.3,20.0],['talk',20.1,25.0],['talk2',0,4.6],['talk2',4.7,9.4],['hands',.1,6.1],['hands',6.2,10.6],['hands',11.4,17.6]];let uend=0;
  function gestures(dt){const busy=arm[0].to>0||arm[1].to>0||w.on||w.s>.05;if(st.talking&&!busy){if(L.a.k==='idle'||L.a.k==='nod'||L.a.t>uend){let i=Math.random()*UNITS.length|0;if(i===st.unit)i=(i+1)%UNITS.length;st.unit=i;const[k,a,b]=UNITS[i];play(k,a,.75);uend=b}}else if(L.a.k!=='idle'&&L.a.k!=='nod')play('idle',Math.random()*10,busy?.45:.9);
    if(L.a.k==='nod'&&L.a.t>CL.nod.len-.5)play('idle',0,.5)}
  /* ----- one moment of the body ----- */
  const T3=new Float32Array(3),dA=new Float32Array(3),dB=new Float32Array(3),PQ=new Float32Array(NJ*4),fv=v3(),nv=v3(),tv=v3();
  function pose(dt){const c=L.a;c.t+=dt;if(L.b){L.b.t+=dt;L.w=Math.min(1,L.w+dt/L.f);if(L.w>=1)L.b=null}sample(CL[c.k],c.t,q1,p1);if(L.b){sample(CL[L.b.k],L.b.t,q2,p2);mixq(q1,q2,1-L.w*L.w*(3-2*L.w),p1,p2)}
    const m=w.mix;if(m>.001){sample(CL.walk,w.t,q2,p2);mixq(q1,q2,m,p1,p2)}
    // where he looks: eyes first, then the head, a little of the chest
    let ty=0,tp=0;if(LK.on){const P=body.P,hx=P[15],hy=P[16]+.09,hz=P[17],dx=LK.t.x-hx,dy=LK.t.y-hy,dz=LK.t.z-hz;ty=wrap(Math.atan2(dx,dz)-w.yaw);tp=Math.atan2(dy,Math.hypot(dx,dz));if(Math.abs(ty)>2.2)ty=0}
    const hyT=clamp(ty,-1.15,1.15),hpT=clamp(tp,-.62,.42);LK.w+=((LK.on?1:0)-LK.w)*(1-Math.exp(-dt*3.2));const k1=1-Math.exp(-dt*5.2);LK.vy+=(clamp((hyT-LK.y)*5.5,-3.4,3.4)-LK.vy)*Math.min(1,dt*11);LK.y+=LK.vy*dt;LK.p+=(hpT-LK.p)*k1;LK.ey=clamp((ty-LK.y*.92)/.50,-1,1)*LK.w;LK.ep=clamp((tp-LK.p*.85)/.40,-1,1)*LK.w;
    const turnJ=(j,ay,ap,keep)=>{const o=j*4;setQ(qy,0,1,0,ay);setQ(qz,1,0,0,-ap);qmul(qy,0,qz,0,qy,0);for(let i=0;i<4;i++)q0[i]=q1[o+i];const s=q0[3]<0?-1:1;let x=q0[0]*s*keep,y=q0[1]*s*keep,z=q0[2]*s*keep,v=1-keep+q0[3]*s*keep;const l=1/Math.hypot(x,y,z,v);qz[0]=x*l;qz[1]=y*l;qz[2]=z*l;qz[3]=v*l;qmul(qy,0,qz,0,qy,0);slerpTo(q1,j,qy,0,LK.w)};
    setQ(qz,0,1,0,LK.y*.10*LK.w);for(let j=3;j<NJ;j++)if(j<14||j>21)pre(qz,j,q1);turnJ(4,LK.y*.40,LK.p*.35,.6);turnJ(5,LK.y*.90,LK.p*.85,.42);
    // something is a little out of reach: he leans over and turns that shoulder forward until the hand is there
    {let far=-1,on=false;for(let s=0;s<2;s++){const a=arm[s],i=ARM[s][1]*3;if(a.mode!=='touch'||a.to<=0)continue;on=true;const d=Math.hypot(a.t.x-body.P[i],a.t.y-body.P[i+1],a.t.z-body.P[i+2])-ALEN[s];if(d>far){far=d;if(RC.v<.03)RC.s=s?1:-1}}
      if(on&&!fresh&&!w.on){if(far>0)RC.v=Math.min(.46,RC.v+Math.min(far*5.5,1.1)*dt);else if(far<-.05)RC.v=Math.max(0,RC.v-.25*dt)}else RC.v*=Math.exp(-dt*4);if(fresh)RC.v=0}
    BW.v+=(BW.to-BW.v)*(1-Math.exp(-dt*4.2));const lean=BW.v+RC.v;if(lean>.002)for(let j=1;j<NJ;j++){if(j>13&&j<22)continue;setQ(qz,1,0,0,lean*(j===1?.35:j===2?.72:j===5?1.12-.5*RC.v:1));pre(qz,j,q1)}
    if(RC.v>.002){for(let j=2;j<NJ;j++){if(j===4||j===5||j>13&&j<22)continue;setQ(qz,0,1,0,RC.s*RC.v*(j===2?.45:.95));pre(qz,j,q1)}}
    lift.set(w.x,0,w.z);body.fk(lift,w.yaw,q1,p1);const W=body.W,P=body.P,X=body.X;
    for(let s=0;s<2;s++){const a=arm[s];a.w+=clamp(a.to-a.w,-dt*2.0,dt*a.sp*.72);if(a.w<.001)continue;const k=a.w*a.w*(3-2*a.w),I=ARM[s],ua=I[1],fa=I[2],ha=I[3],sy=Math.sin(w.yaw/2),cy=Math.cos(w.yaw/2);if(a.fn)a.fn(a.t);
      const src=a.mode==='show'?SHOW[s]:GRIP[s];qy[0]=0;qy[1]=sy;qy[2]=0;qy[3]=cy;for(const j of I)qmul(qy,0,src,j*4,PQ,j*4);
      // the arm of the example pose, hung on his own shoulder
      const cl=I[0]*4,off=(j,p,o)=>{qrot(PQ,p*4,J[j*3]-J[p*3],J[j*3+1]-J[p*3+1],J[j*3+2]-J[p*3+2],o,0)};const S0=ua*3;
      if(a.mode==='show'){off(fa,ua,dA);off(ha,fa,dB);dA[0]+=dB[0];dA[1]+=dB[1];dA[2]+=dB[2];let l=Math.hypot(dA[0],dA[1],dA[2]);for(let i=0;i<3;i++)dA[i]/=l;dB[0]=a.t.x-P[S0];dB[1]=a.t.y-P[S0+1];dB[2]=a.t.z-P[S0+2];l=Math.hypot(dB[0],dB[1],dB[2]);
        for(let i=0;i<3;i++)dB[i]/=l;const cx=Math.cos(w.yaw)*dB[0]-Math.sin(w.yaw)*dB[2],sg=s?-1:1;if(cx*sg<-.35){const f=(-.35-cx*sg)*sg;dB[0]+=Math.cos(w.yaw)*f;dB[2]-=Math.sin(w.yaw)*f}dB[1]=clamp(dB[1],-.86,.62);l=Math.hypot(dB[0],dB[1],dB[2]);for(let i=0;i<3;i++)dB[i]/=l;qarc(dA,dB,qz);for(const j of I)pre(qz,j,PQ);for(const j of I)slerpTo(W,j,PQ,j*4,j===I[0]?k*.35:k)}
      else{const yw=w.yaw,wd=(x,y,z,o)=>o.set(x*Math.cos(yw)+z*Math.sin(yw),y,z*Math.cos(yw)-x*Math.sin(yw));let R=.088;
        if(a.mode==='heart'){const o=9;const b=BW.v;tv.set(.052,.052,.158);wd(tv.x,tv.y,tv.z,tv);a.t.set(P[o]+tv.x,P[o+1]+tv.y-.16*b,P[o+2]+tv.z);a.t.x+=Math.sin(yw)*.05*b;a.t.z+=Math.cos(yw)*.05*b;wd(s?.88:-.88,.44,.10,fv);wd(0,-.05,-1,nv)}else{if(a.f)fv.copy(a.f);else fv.set(a.t.x-P[S0],-.05,a.t.z-P[S0+2]).normalize();if(a.n)nv.copy(a.n);else nv.set(0,-1,0)}
        handQ(s,fv,nv,qz);fv.normalize();T3[0]=a.t.x-fv.x*R-nv.x*.028;T3[1]=a.t.y-fv.y*R-nv.y*.028;T3[2]=a.t.z-fv.z*R-nv.z*.028;
        const c1=W.slice(ua*4,ua*4+4),c2=W.slice(fa*4,fa*4+4);slerpTo(W,ua,PQ,ua*4,.45);slerpTo(W,fa,PQ,fa*4,.45);for(const j of[ua,fa,ha])body.one(j);T3p[0]=Math.cos(yw)*(s?-1:1);T3p[1]=0;T3p[2]=-Math.sin(yw)*(s?-1:1);twoBone(P,W,ua,fa,ha,T3,T3p);const g=[...W.slice(ua*4,ua*4+4)],e=[...W.slice(fa*4,fa*4+4)];for(let i=0;i<4;i++){W[ua*4+i]=c1[i];W[fa*4+i]=c2[i]}slerpTo(W,ua,g,0,k);slerpTo(W,fa,e,0,k);
        // fingers keep their shape on the turned hand
        q0[0]=-PQ[ha*4];q0[1]=-PQ[ha*4+1];q0[2]=-PQ[ha*4+2];q0[3]=PQ[ha*4+3];qmul(qz,0,q0,0,qy,0);const rs=a.mode==='heart'?REST:null;if(rs){qy[0]=0;qy[1]=sy;qy[2]=0;qy[3]=cy;for(const j of I)qmul(qy,0,rs,j*4,PQ,j*4);q0[0]=-PQ[ha*4];q0[1]=-PQ[ha*4+1];q0[2]=-PQ[ha*4+2];q0[3]=PQ[ha*4+3];qmul(qz,0,q0,0,qy,0)}
        for(let i=4;i<I.length;i++){pre(qy,I[i],PQ);slerpTo(W,I[i],PQ,I[i]*4,k)}slerpTo(W,ha,qz,0,k)}
      for(const j of I)body.one(j)}
    body.feet(dt,w.yaw,w.on?{c:CL.walk,t:w.t}:null,fresh);fresh=false;body.write(uB.value)}
  const T3p=new Float32Array(3);
  /* ----- mouth, eyes, brows ----- */
  const VIS=['SIL','PP','FF','TH','DD','KK','CH','SS','NN','RR','AA','E','I','O','U'],AMP={PP:1,FF:.95,TH:.8,DD:.62,KK:.6,CH:.9,SS:.75,NN:.62,RR:.75,AA:.64,E:.70,I:.72,O:.86,U:1};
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
  function step(dt,q=0){time+=dt;const d=Math.min(dt,.1);travel(d);gestures(d);if(st.hidden){root.visible=false;fresh=true;return}
    sp.center.set(w.x,.9,w.z);sp.radius=1.5;fm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);fr.setFromProjectionMatrix(fm);const D=Math.hypot(camera.position.x-w.x,camera.position.z-w.z);st.seen=D<1.6||fr.intersectsSphere(sp);st.d=D;
    pose(d);const near=D<(low?3.2:6);mimic(d);M.head.geometry=GE.head[near?0:1];M.body.geometry=GE.body[near?0:1];light(d,q);const f=sst(.34,.62,D);uFd.value=f;root.visible=f>.02&&D<60;sh.visible=f>.5}
  const sv=v3();
  return{root,w,body,st,arm,LK,L,CL,step,go,place,sun,play,M,uFd,face:{SHP},rig,shift,halt,uSH,uKx,uNy,
    get x(){return w.x/S},get y(){return-w.z/S},get yaw(){return w.yaw},get head(){return sv.set(body.P[15],body.P[16]+.08,body.P[17])},
    look(t){if(!t){LK.on=false;return}LK.on=true;LK.t.copy(t)},bow(a){BW.to=a},
    /* show something with an open hand; the arm on that side is chosen by itself */
    show(t,s){if(!t){for(const a of arm)if(a.mode==='show')a.to=0;return}const rel=Math.cos(w.yaw)*(t.x-w.x)-Math.sin(w.yaw)*(t.z-w.z),k=s??(rel>0?0:1);arm[1-k].to=arm[1-k].mode==='show'?0:arm[1-k].to;const a=arm[k];if(a.mode!=='show'&&a.w>.05){a.to=0}a.mode='show';a.fn=null;a.t.copy(t);a.to=1;a.sp=2.6;return k},
    /* put a hand on something: place, direction of the fingers, direction of the palm. fn gives a moving place */
    touch(t,s=1,o={}){const a=arm[s];if(!t){a.to=0;a.fn=null;return}a.mode=o.mode||'touch';if(typeof t==='function'){a.fn=t;t(a.t)}else{a.fn=null;a.t.copy(t)}a.f=o.f||null;a.n=o.n||null;a.to=1;a.sp=o.sp||3.0},
    rest(){for(const a of arm){a.to=0;a.fn=null}},hide(v){st.hidden=v}}}

/* only for the workshop (?test): measures the light at the places in the list, see lightprobes.py */
export function measure(renderer,scene,pts,S,hide){const rt=new THREE.WebGLCubeRenderTarget(32,{type:THREE.FloatType,generateMipmaps:false}),cam=new THREE.CubeCamera(.05,1500,rt),out=[],buf=new Float32Array(32*32*4),DIR=[(a,b)=>[1,-b,-a],(a,b)=>[-1,-b,a],(a,b)=>[a,1,b],(a,b)=>[a,-1,-b],(a,b)=>[a,-b,1],(a,b)=>[-a,-b,-1]];hide(true);
  for(const[x,y] of pts){const C=new Float64Array(27);for(const h of[1.25]){cam.position.set(x*S,h,-y*S);cam.updateMatrixWorld(true);cam.update(renderer,scene);for(let f=0;f<6;f++){renderer.readRenderTargetPixels(rt,0,0,32,32,buf,f);for(let j=0;j<32;j++)for(let i=0;i<32;i++){const a=(i+.5)/16-1,b=(j+.5)/16-1;let[dx,dy,dz]=DIR[f](a,b);const l2=1+a*a+b*b,l=Math.sqrt(l2),dw=4/(32*32*l2*l);dx/=l;dy/=l;dz/=l;const Y=[.282095,.488603*dy,.488603*dz,.488603*dx,1.092548*dx*dy,1.092548*dy*dz,.315392*(3*dz*dz-1),1.092548*dx*dz,.546274*(dx*dx-dy*dy)],o=(j*32+i)*4;for(let k=0;k<9;k++)for(let c=0;c<3;c++)C[k*3+c]+=Math.min(buf[o+c],5)*Y[k]*dw}}}
    const F=[.282095,.488603*2/3,.488603*2/3,.488603*2/3,1.092548/4,1.092548/4,.315392/4,1.092548/4,.546274/4];out.push([...C].map((v,i)=>+(v*F[i/3|0]).toFixed(5)))}hide(false);rt.dispose();return out}
