/* guests on the jetty (walking, cycling, riding in the golf cart with the butler), a second cart for the visitor, and families in the lagoon.
   One skeleton of 22 joints for everybody; a guest is a small mesh, a picture and 66 numbers x 4 per frame. */
import * as THREE from 'three';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {COMMON,UW_V,UW_F} from './glsl.js';
import {PPLH} from './data.js';
import {PAR,qmul,clamp,wrap,sst,sample,mixq,contacts,Body,Walker} from './gait.js';

const SKIN=/* glsl */`attribute vec4 aN,aJ,aW;uniform vec4 uBn[66];varying vec3 vWP,vN;varying vec2 vUv,vK;
void skin(){vec4 w=vec4(aW.xyz,0.);w.w=max(0.,1.-w.x-w.y-w.z);ivec4 j=ivec4(aJ+.5)*3;vec4 q=vec4(position,1.);
  vec4 a=uBn[j.x]*w.x+uBn[j.y]*w.y+uBn[j.z]*w.z+uBn[j.w]*w.w,b=uBn[j.x+1]*w.x+uBn[j.y+1]*w.y+uBn[j.z+1]*w.z+uBn[j.w+1]*w.w,c=uBn[j.x+2]*w.x+uBn[j.y+2]*w.y+uBn[j.z+2]*w.z+uBn[j.w+2]*w.w;
  vWP=vec3(dot(a,q),dot(b,q),dot(c,q));vN=vec3(dot(a.xyz,aN.xyz),dot(b.xyz,aN.xyz),dot(c.xyz,aN.xyz));vUv=uv;vK=vec2(aN.w,aW.w);}`;
const SHD=/* glsl */`uniform sampler2D uMask;uniform mat4 uMaskM;float shd(vec3 p){vec4 q=uMaskM*vec4(p,1.);vec2 u=q.xy*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return 1.;return textureLod(uMask,u,.0).r;}`;
const PPL_V=SKIN+/* glsl */`void main(){skin();gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}`;
const PPL_F=COMMON+SHD+/* glsl */`uniform sampler2D uMap;uniform float uShd,uWet,uWl,uSeaY,uFd;varying vec3 vWP,vN;varying vec2 vUv,vK;
void main(){
  if(uUw>.5&&vWP.y<uSeaY+uWl)discard;if(uFd<1.&&hsh(gl_FragCoord.xy)>uFd)discard;
  vec4 t=texture2D(uMap,vUv);float m=floor(vK.y*5.+.5);float hair=step(1.5,m)*step(m,2.5),cut=mix(.45,.30,hair),a=clamp((t.a-cut)/max(fwidth(t.a),.001)+.5,0.,1.);if(a<.08)discard;
  vec3 N=normalize(vN);if(!gl_FrontFacing&&hair<.5)N=-N;
  float cloth=step(.5,m)*step(m,1.5),mixd=step(4.5,m),gls=step(3.5,m)*step(m,4.5),sk=max(step(m,.5),mixd*smoothstep(.10,.30,(t.r-t.b)/(t.r+.02))),ao=max(clamp(vK.x,0.,1.),gls);
  vec3 V=normalize(cameraPosition-vWP);float nv=max(dot(N,V),.02),nl=dot(N,uSun),sv=uShd>.5?shd(vWP):1.;
  vec3 wr=vec3(.30,.13,.07)*sk+.22*hair;vec3 D=clamp((nl+wr)/(1.+wr),0.,1.)*mix(1.,smoothstep(.10,.60,ao),.75);     // light creeps a little way round skin, reddest last
  vec3 am=mix(uAmb0*.95,uAmb1,N.y*.5+.5)*pow(ao,1.2);
  vec3 c=t.rgb*(am+uSunC*D*sv*mix(1.,.72,step(.5,uShd)*(1.-uWet)));c*=1.+(cloth+mixd*.4)*.32*pow(1.-nv,3.);
  float r=m<.5?mix(.47,.27,uWet):cloth>.5?mix(.92,.55,uWet):hair>.5?mix(.40,.26,uWet):m<3.5?.09:m<4.5?.20:.55,f0=m<.5?.030:cloth>.5?.018:hair>.5?.046:gls>.5?.15:.04,ks=cloth>.5?mix(.35,1.,uWet):1.;
  vec3 H=normalize(uSun+V);float nh=max(dot(N,H),0.),a2=r*r*r*r+1e-3,d=nh*nh*(a2-1.)+1.;
  c+=uSunC*.58*sv*min(a2/(d*d)*.35*(f0+(1.-f0)*pow(1.-max(dot(H,V),0.),5.)),5.)*step(0.,nl)*ks*smoothstep(.10,.50,ao)*(hair>.5?1.6*t.g+.18:1.);
  vec3 R=reflect(-V,N);float fr=(f0+(1.-f0)*pow(1.-nv,5.)*(1.-.82*r))*ks*ao*(1.-.55*hair);c+=mix(uAmb0*.7,skyTex(normalize(vec3(R.x,max(R.y,.03),R.z)),5.5-3.*gls)*.85,smoothstep(-.25,.30-.22*gls,R.y))*fr;
  gl_FragColor=vec4(fin(c*uOut),a);}`;
const PUW_V=UW_V+SKIN+/* glsl */`varying float vPa;void main(){skin();gl_Position=uwp(vWP,vPa);}`;
const PUW_F=`precision highp sampler2DArray;`+UW_F+/* glsl */`uniform sampler2D uMap;uniform float uWl;varying vec3 vWP,vN;varying vec2 vUv,vK;varying float vPa;
void main(){if(vWP.y>uSeaY+uWl+.01)discard;vec4 t=texture2D(uMap,vUv);if(t.a<.42)discard;vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;gl_FragColor=uwl(t.rgb*(.45+.55*vK.x),N,vWP,vPa,.07);}`;
/* bicycles, cart, swim ring, ball : colour per point */
const VEH_V=/* glsl */`attribute vec4 aN,aC;varying vec3 vWP,vN;varying vec4 vC;varying float vA;void main(){vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;vN=mat3(modelMatrix)*aN.xyz;vA=aN.w;vC=aC;gl_Position=projectionMatrix*viewMatrix*w;}`;
const VEH_F=COMMON+SHD+/* glsl */`uniform vec3 uPaint;uniform float uShd,uFd,uLamp,uWl,uSeaY;varying vec3 vWP,vN;varying vec4 vC;varying float vA;
void main(){if(uUw>.5&&vWP.y<uSeaY+uWl)discard;if(uFd<1.&&hsh(gl_FragCoord.xy)>uFd)discard;float m=floor(vC.a*9.107+.5);vec3 al=vC.rgb;al=al*(al*(al*.305306+.682171)+.012523);if(m>.5&&m<1.5)al=uPaint;
  vec3 N=normalize(vN),V=normalize(cameraPosition-vWP);if(dot(N,V)<0.)N=-N;float nv=max(dot(N,V),.02),nl=max(dot(N,uSun),0.),sv=(uShd>.5?shd(vWP):1.)*smoothstep(.12,.55,vA);
  float chrome=step(1.5,m)*step(m,2.5),gloss=max(step(.5,m)*step(m,1.5),step(5.5,m)*step(m,6.5)),satin=step(2.5,m)*step(m,3.5);
  vec3 am=mix(uAmb0,uAmb1,N.y*.5+.5)*pow(vA,1.15);vec3 c=al*(1.-chrome)*(am+uSunC*nl*sv);if(m>3.5&&m<4.5)c+=al*uSunC*max(-dot(N,uSun),0.)*.10*sv;
  float r=chrome>.5?.24:gloss>.5?.20:satin>.5?.48:.95;vec3 F0=chrome>.5?al:vec3(gloss>.5?.045:satin>.5?.035:.012);
  vec3 H=normalize(uSun+V);float nh=max(dot(N,H),0.),a2=r*r*r*r+1e-3,d=nh*nh*(a2-1.)+1.;c+=uSunC*.58*sv*min(a2/(d*d)*.35,7.)*(F0+(1.-F0)*pow(1.-max(dot(H,V),0.),5.))*step(.001,nl);
  vec3 R=reflect(-V,N);vec3 E=mix(uAmb0*vec3(.80,.74,.70),skyTex(normalize(vec3(R.x,max(R.y,.02),R.z)),1.+5.*r),smoothstep(-.06,.10,R.y));c+=E*(F0+(1.-F0)*pow(1.-nv,5.)*(1.-r))*mix(.3,1.,vA);
  if(m>4.5&&m<5.5)c+=vec3(1.,.90,.70)*uLamp;if(m>6.5&&m<7.5)c+=vec3(.9,.05,.03)*uLamp*.35;
  gl_FragColor=vec4(fin(c*uOut),1.);}`;
const VUW_V=UW_V+/* glsl */`attribute vec4 aN,aC;varying vec3 vWP,vN;varying vec4 vC;varying float vPa;void main(){vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;vN=mat3(modelMatrix)*aN.xyz;vC=aC;gl_Position=uwp(vWP,vPa);}`;
const VUW_F=`precision highp sampler2DArray;`+UW_F+/* glsl */`uniform float uWl;varying vec3 vWP,vN;varying vec4 vC;varying float vPa;void main(){if(vWP.y>uSeaY+uWl+.01)discard;gl_FragColor=uwl(vC.rgb*vC.rgb,normalize(vN),vWP,vPa,.10);}`;
const GL_F=COMMON+/* glsl */`varying vec3 vWP,vN;varying vec4 vC;varying float vA;uniform float uFd;void main(){if(uFd<1.&&hsh(gl_FragCoord.xy)>uFd)discard;vec3 N=normalize(vN),V=normalize(cameraPosition-vWP);if(dot(N,V)<0.)N=-N;vec3 R=reflect(-V,N);float f=.045+.955*pow(1.-max(dot(N,V),0.),5.);vec3 c=skyTex(normalize(vec3(R.x,max(R.y,.03),R.z)),1.5)*f*uOut;gl_FragColor=vec4(fin(c),clamp(f+.05,0.,1.));}`;
/* shadows on the planks, worked out from the joints: soft lozenges for limbs, a side view for the bicycle, boxes for the cart */
const SH_V=/* glsl */`uniform vec4 uBox;varying vec2 vP;void main(){vP=uBox.xy+position.xz*uBox.zw;gl_Position=projectionMatrix*viewMatrix*vec4(vP.x,.0065,vP.y,1.);}`;
const SH_H=/* glsl */`varying vec2 vP;uniform float uK,uC,uJ;uniform vec3 uTi;const float S=1.33;
float edge(){vec2 q=vec2(vP.x,-vP.y)/S;float yc=-6.02+3.*sin(.06*q.x),dy=.18*cos(.06*q.x);float o=(q.y-yc)*inversesqrt(1.+dy*dy)*S;float on=smoothstep(1.015,.995,abs(o)),xf=q.x+dy*inversesqrt(1.+dy*dy)*o/S;on=max(on,step(.77,xf)*step(xf,7.48)*step(-2.56,o)*step(o,-.95));return max(on,step(-.5,q.x)*step(q.x,.62)*step(yc,q.y)*step(q.y,-1.3));}
void put(float s,float c){float e=edge();if(e<=0.)discard;gl_FragColor=vec4(mix(vec3(1.),uTi,clamp(s,0.,1.)*uK*e)*(1.-clamp(c,0.,1.)*uC*e),1.);}`;
const SH_F=SH_H+/* glsl */`uniform vec4 uS[10];uniform vec4 uQ[10];uniform vec4 uF;
void main(){float k=1.;if(uK>.01)for(int i=0;i<10;i++){vec2 a=uS[i].xy,b=uS[i].zw,d=b-a;float t=clamp(dot(vP-a,d)/max(dot(d,d),1e-5),0.,1.),r=mix(uQ[i].x,uQ[i].y,t),w=mix(uQ[i].z,uQ[i].w,t),q=length(vP-a-d*t);k*=1.-smoothstep(r+w,max(r-w,0.),q)*.97;}
  float f=.75*exp(-dot(vP-uF.xy,vP-uF.xy)*62.)+.75*exp(-dot(vP-uF.zw,vP-uF.zw)*62.);vec2 m=(uF.xy+uF.zw)*.5;f+=.34*exp(-dot(vP-m,vP-m)*9.);put(1.-k,f);}`;
const SV_F=SH_H+/* glsl */`uniform vec4 uM;uniform vec2 uL;uniform float uCart; // uM: place and heading, uL: how far a point one metre up throws its shadow (sideways, forward)
float seg(vec2 p,vec2 a,vec2 b,float r,float w){vec2 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);return smoothstep(r+w,max(r-w,0.),length(p-a-d*t));}
float bx(vec2 p,vec2 c,vec2 h,float w){vec2 d=abs(p-c)-h;return smoothstep(w,-w,max(d.x,d.y));}
void main(){vec2 d=vP-uM.xy;vec2 p=vec2(d.x*uM.w-d.y*uM.z,d.x*uM.z+d.y*uM.w);                 // x to the left, y forward
  float s=0.,c;
  if(uCart>.5){for(int i=0;i<4;i++){float h=.12+.17*float(i);s=max(s,bx(p-uL*h,vec2(0.,mix(-.05,-.10,float(i)/3.)),vec2(.575,mix(1.38,1.30,float(i)/3.)),.03+.05*h));}s=max(s,bx(p-uL*.95,vec2(0.,-.36),vec2(.54,.70),.10)*.9);s=max(s,bx(p-uL*1.90,vec2(0.,-.245),vec2(.60,1.08),.13)*.95);c=bx(p,vec2(0.,-.04),vec2(.50,1.36),.28);}
  else{float y=abs(uL.x)>.05?p.x/uL.x:-9.;vec2 q=vec2(p.y-uL.y*y,y);float w=.012+.018*max(y,0.);
    if(abs(uL.x)>.05&&y>-.1&&y<1.4){float r1=length(q-vec2(-.46,.335)),r2=length(q-vec2(.66,.335));s=max(smoothstep(.040+w,.012,abs(r1-.312)),smoothstep(.040+w,.012,abs(r2-.312)));s=max(s,.22*max(step(r1,.3),step(r2,.3)));
      s=max(s,seg(q,vec2(.425,.655),vec2(0.,.29),.02,w));s=max(s,seg(q,vec2(.378,.80),vec2(-.094,.535),.02,w));s=max(s,seg(q,vec2(0.,.29),vec2(-.22,.845),.02,w));s=max(s,seg(q,vec2(0.,.29),vec2(-.46,.335),.05,w));s=max(s,seg(q,vec2(-.17,.70),vec2(-.46,.335),.012,w));s=max(s,seg(q,vec2(.345,.985),vec2(.66,.335),.018,w));s=max(s,seg(q,vec2(-.36,.87),vec2(-.13,.87),.035,w));s=max(s,bx(q,vec2(.565,.95),vec2(.12,.11),w));}
    s=max(s,smoothstep(.034,.012,abs(p.x-uL.x*.02))*step(abs(p.y),.60)*0.);c=.8*exp(-dot(p-vec2(0.,-.46),p-vec2(0.,-.46))*vec2(420.,60.).y)*exp(-p.x*p.x*300.)+.8*exp(-dot(p-vec2(0.,.66),p-vec2(0.,.66))*60.)*exp(-p.x*p.x*300.);}
  put(s,c);}`;
const DROP_V=/* glsl */`attribute float aS;uniform vec2 uRes;varying float vS;void main(){vS=aS;vec4 p=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=max(aS>0.?aS*projectionMatrix[1][1]*uRes.y*.5/-p.z:0.,0.);if(aS<=0.)gl_Position=vec4(2.);}`;
const DROP_F=COMMON+/* glsl */`varying float vS;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;vec3 c=skyTex(normalize(vec3(q.x,.35-q.y*.5,-.4)),4.)*.75+uSunC*.35*smoothstep(.5,0.,length(q+vec2(.3,.4)));gl_FragColor=vec4(fin(c*uOut),.62*(1.-r*.6));}`;

/* the lay-by where the visitor's cart waits: from..to along the jetty (plan units), its outer edge and the parked cart (metres from the middle of the jetty) */
export const BAY={x0:.75,x1:7.5,out:-2.60,o:-1.80,a:2.62,b:5.63};
export async function makePeople({scene,renderer,life,S,SEA,G,TEX,bytes,unpack,pick,Sound,low,camera}){
  const H=PPLH;if(!H)return{view(){},step(){},show(){},block:()=>false};
  const u=await bytes('ppl.bin');await MeshoptDecoder.ready;const root=new THREE.Group();root.matrixAutoUpdate=false;
  /* ----- motions ----- */
  const CL={};for(const k in H.clips){const c=H.clips[k],b=new Uint8Array(c.n*176);MeshoptDecoder.decodeGltfBuffer(b,c.n*22,8,u.subarray(c.q[0],c.q[0]+c.q[1]),'ATTRIBUTES');const q=new Int16Array(b.buffer),Q=new Float32Array(q.length);for(let i=0;i<q.length;i++)Q[i]=q[i]/32767;const p=new Int16Array(u.slice(c.p[0],c.p[0]+c.p[1]).buffer),P=new Float32Array(c.n*3);for(let i=0;i<c.n;i++)for(let j=0;j<3;j++)P[i*3+j]=p[i*4+j]/8192;CL[k]={n:c.n,fps:c.fps,v:c.v,Q,P,len:c.n/c.fps,j:22}}
  function smp(c,t,q,p){const n=c.n;let f=(t*c.fps)%n;if(f<0)f+=n;const i=Math.min(n-1,f|0),k=f-i,j=(i+1)%n,a=i*88,b=j*88,A=c.Q;for(let o=0;o<88;o+=4){const d=A[a+o]*A[b+o]+A[a+o+1]*A[b+o+1]+A[a+o+2]*A[b+o+2]+A[a+o+3]*A[b+o+3],s=d<0?-k:k,r=1-k;let x=A[a+o]*r+A[b+o]*s,y=A[a+o+1]*r+A[b+o+1]*s,z=A[a+o+2]*r+A[b+o+2]*s,w=A[a+o+3]*r+A[b+o+3]*s;const l=1/Math.sqrt(x*x+y*y+z*z+w*w);q[o]=x*l;q[o+1]=y*l;q[o+2]=z*l;q[o+3]=w*l}
    for(let j3=0;j3<3;j3++)p[j3]=c.P[i*3+j3]*(1-k)+c.P[j*3+j3]*k}
  const q1=new Float32Array(88),q2=new Float32Array(88),p1=new Float32Array(3),p2=new Float32Array(3);
  function blend(w){for(let o=0;o<88;o+=4){const d=q1[o]*q2[o]+q1[o+1]*q2[o+1]+q1[o+2]*q2[o+2]+q1[o+3]*q2[o+3],s=d<0?-w:w,r=1-w;let x=q1[o]*r+q2[o]*s,y=q1[o+1]*r+q2[o+1]*s,z=q1[o+2]*r+q2[o+2]*s,k=q1[o+3]*r+q2[o+3]*s;const l=1/Math.sqrt(x*x+y*y+z*z+k*k);q1[o]=x*l;q1[o+1]=y*l;q1[o+2]=z*l;q1[o+3]=k*l}for(let j=0;j<3;j++)p1[j]=p1[j]*(1-w)+p2[j]*w}
  /* ----- guests ----- */
  const geo=(g)=>{const o=unpack(u,g);o.setAttribute('aN',new THREE.InterleavedBufferAttribute(o.attributes.normal.data,4,0,true));o.deleteAttribute('normal');return o};
  const CH={};for(const c of H.ch){CH[c.n]={...c,J:Float32Array.from(c.J),A:Float32Array.from(c.A),g:c.lod.map(geo),par:c.par||PAR}}
  for(const k in CL)if(CL[k].v>0)contacts(CL[k],CH[k[0]==='m'?'de_m':'de_f']);
  const common=()=>({...pick(),uMask:G.uMask,uMaskM:G.uMaskM,uSeaY:{value:SEA}}),shade={value:0};
  const L0=low?5.2:9.5,FAR=low?62:80;
  const all=[];const fr=new THREE.Frustum(),fm=new THREE.Matrix4(),sp=new THREE.Sphere();
  class Guest{
    constructor(n,{sea=false,far=false}={}){const c=CH[n];this.c=c;this.n=n;this.sea=sea;this.far=far;this.uB={value:new Float32Array(264)};this.wl={value:0};this.fd={value:1};this.jp=new Float32Array(66);
      const uu={...common(),uMap:{value:TEX['ppl_'+n+'_c']},uBn:this.uB,uShd:sea?{value:1}:shade,uWet:{value:sea?1:0},uWl:this.wl,uFd:this.fd};
      const m=this.m=new THREE.Mesh(c.g[1],new THREE.ShaderMaterial({uniforms:uu,vertexShader:PPL_V,fragmentShader:PPL_F,side:THREE.DoubleSide}));m.material.alphaToCoverage=true;m.frustumCulled=false;m.matrixAutoUpdate=false;m.renderOrder=2;m.userData.nomask=true;m.visible=false;root.add(m);
      if(sea){const w=this.w=new THREE.Mesh(c.g[1],new THREE.ShaderMaterial({uniforms:life.sh({uMap:uu.uMap,uBn:this.uB,uWl:this.wl}),vertexShader:PUW_V,fragmentShader:PUW_F,side:THREE.DoubleSide}));w.frustumCulled=false;w.matrixAutoUpdate=false;life.U.add(w)}
      this.a={k:null,t:0};this.b=null;this.bw=1;this.pos=new THREE.Vector3();this.q=new Float32Array([0,0,0,1]);this.vis=true;all.push(this)}
    play(k,f=.5,t){if(this.a.k===k)return this;this.b=this.a.k?this.a:null;this.a={k,t:t??Math.random()*CL[k].len};this.bw=this.b?0:1;this.bf=f;return this}
    /* dt: time for standing motions, dw: how far the feet have gone (metres) for walking ones */
    step(dt,dw=0){for(const s of [this.a,this.b])if(s){const c=CL[s.k];s.t+=c.v>0?dw/(c.v*this.c.hip):dt*(s.r||1)}if(this.bw<1){this.bw=Math.min(1,this.bw+dt/this.bf);if(this.bw>=1)this.b=null}}
    turn(y,pitch=0){const a=Math.sin(y/2),b=Math.cos(y/2),c=Math.sin(pitch/2),d=Math.cos(pitch/2);this.q[0]=b*c;this.q[1]=a*d;this.q[2]=-a*c;this.q[3]=b*d}
    pose(){const c=this.c,A=c.A,J=c.J,q=this.q,B=this.uB.value,P=this.jp,h=c.hip;smp(CL[this.a.k],this.a.t,q1,p1);if(c.dy)p1[1]+=(c.dy[this.a.k]||0)/h;if(this.b){smp(CL[this.b.k],this.b.t,q2,p2);if(c.dy)p2[1]+=(c.dy[this.b.k]||0)/h;blend(1-this.bw*this.bw*(3-2*this.bw))}
      const R=pose_R;let x=p1[0]*h,y=p1[1]*h+(this.up||0),z=p1[2]*h;const[qx,qy,qz,qw]=q;let tx=2*(qy*z-qz*y),ty=2*(qz*x-qx*z),tz=2*(qx*y-qy*x);P[0]=this.pos.x+x+qw*tx+qy*tz-qz*ty;P[1]=this.pos.y+y+qw*ty+qz*tx-qx*tz;P[2]=this.pos.z+z+qw*tz+qx*ty-qy*tx;
      for(let b=0;b<22;b++){const o=b*4;qmul(q,0,q1,o,tq,0);qmul(tq,0,A,o,tq,4);const X=tq[4],Y=tq[5],Z=tq[6],W=tq[7],r=b*9,xx=X*X,yy=Y*Y,zz=Z*Z;
        R[r]=1-2*(yy+zz);R[r+1]=2*(X*Y-Z*W);R[r+2]=2*(X*Z+Y*W);R[r+3]=2*(X*Y+Z*W);R[r+4]=1-2*(xx+zz);R[r+5]=2*(Y*Z-X*W);R[r+6]=2*(X*Z-Y*W);R[r+7]=2*(Y*Z+X*W);R[r+8]=1-2*(xx+yy);
        const j=b*3,a=J[j],e=J[j+1],f=J[j+2];if(b){const p=c.par[b],s=p*3,v=p*9,da=a-J[s],de=e-J[s+1],df=f-J[s+2];P[j]=P[s]+R[v]*da+R[v+1]*de+R[v+2]*df;P[j+1]=P[s+1]+R[v+3]*da+R[v+4]*de+R[v+5]*df;P[j+2]=P[s+2]+R[v+6]*da+R[v+7]*de+R[v+8]*df}
        for(let k=0;k<3;k++){const v=r+k*3,w=b*12+k*4;B[w]=R[v];B[w+1]=R[v+1];B[w+2]=R[v+2];B[w+3]=P[j+k]-(R[v]*a+R[v+1]*e+R[v+2]*f)}}}
    /* somebody who walks: standing motion, walking motion on top, then the feet are put on the planks and stay there */
    legs(c,x,z,yaw){this.w_=new Walker(x,z,yaw,c,{hip:this.c.hip});this.body=new Body(this.c);this.jp=this.body.P;return this}
    tread(dt){const w=this.w_,b=this.body,fresh=!(this.seen>0);this.seen=.25;smp(CL[this.a.k],this.a.t,q1,p1);if(this.b){smp(CL[this.b.k],this.b.t,q2,p2);blend(1-this.bw*this.bw*(3-2*this.bw))}const m=w.mix;if(m>.001){smp(w.c,w.t,q2,p2);mixq(q1,q2,m,p1,p2)}
      this.pos.set(w.x,0,w.z);b.fk(this.pos,w.yaw,q1,p1);b.feet(dt,w.yaw,w.on?{c:w.c,t:w.t}:null,fresh);b.write(this.uB.value)}
    /* choose the level of detail, and leave out whoever cannot be seen */
    see(cam,on){sp.center.set(this.pos.x,this.pos.y+(this.sea?.2:.95),this.pos.z);sp.radius=1.25;const d=sp.center.distanceTo(cam.position);this.d=d;const v=on&&this.vis&&d<FAR&&(d<2||fr.intersectsSphere(sp));if(!this.cart&&!this.ride)this.fd.value=d<2.4?sst(.30,.62,Math.hypot(sp.center.x-cam.position.x,sp.center.z-cam.position.z)):1;this.m.visible=v;if(this.w)this.w.visible=v&&(d<26||life.dive);if(v){const g=this.c.g[d<L0&&!this.far?0:1];if(this.m.geometry!==g){this.m.geometry=g;if(this.w)this.w.geometry=g}}return v}}
  const pose_R=new Float32Array(198),tq=new Float32Array(8);
  /* ----- vehicles ----- */
  const VG={};for(const g of H.veh)VG[g.n]=g.lod.map(geo);
  const vmat=(paint,fd,lamp,wl)=>new THREE.ShaderMaterial({uniforms:{...common(),uPaint:{value:new THREE.Vector3(...paint)},uShd:shade,uFd:fd,uLamp:lamp,uWl:wl||{value:-9}},vertexShader:VEH_V,fragmentShader:VEH_F,side:THREE.DoubleSide}),lamp={value:0};
  const M1=new THREE.Matrix4(),M2=new THREE.Matrix4(),M3=new THREE.Matrix4();
  class Ride{constructor(kind,paint){this.kind=kind;this.fd={value:0};this.m=new THREE.Matrix4();this.parts=[];const mt=vmat(paint,this.fd,lamp);
      const add=(n,x,y,z,f,mat=mt)=>{const o=new THREE.Mesh(VG[n][1],mat);o.frustumCulled=false;o.matrixAutoUpdate=false;o.matrixWorldAutoUpdate=false;o.userData.nomask=true;o.renderOrder=2;o.visible=false;root.add(o);this.parts.push({o,n,x,y,z,f})};
      if(kind==='bike'){add('bk_frame',0,0,0);add('bk_fork',0,0,0);add('bk_wheel',0,.335,-.46,'w');add('bk_wheel',0,.335,.66,'w');add('bk_crank',0,.29,0,'c');this.R=.335}
      else{add('ct_body',0,0,0);for(const s of[1,-1]){add('ct_wheel',s*.47,.225,.98,s>0?'f':'fr');add('ct_wheel',s*.47,.225,-.97,s>0?'w':'wr')}add('ct_steer',.27,1.03,.56,'s');this.R=.225;
        const g=new THREE.ShaderMaterial({uniforms:{...common(),uFd:this.fd},vertexShader:VEH_V,fragmentShader:GL_F,side:THREE.DoubleSide,transparent:true,depthWrite:false});add('ct_glass',0,0,0,null,g);this.parts.at(-1).o.renderOrder=9.7}
      this.x=0;this.o=0;this.v=0;this.dist=Math.random()*3;this.yaw=0;this.st=0;this.lean=0;this.on=false}
    place(cam,vis){const px=this.p,a=this.dist/this.R;this.m.makeRotationY(this.yaw).multiply(M1.makeRotationZ(this.lean)).setPosition(px.x,px.y,px.z);sp.center.set(px.x,.9,px.z);sp.radius=2.1;const d=sp.center.distanceTo(cam.position);this.d=d;this.on=vis&&this.fd.value>.01&&d<95&&fr.intersectsSphere(sp);const l=d<(low?6:12)?0:1;
      for(const q of this.parts){q.o.visible=this.on;if(!this.on)continue;q.o.geometry=VG[q.n][l];M2.identity();if(q.f==='w')M2.makeRotationX(a);else if(q.f==='wr')M2.makeRotationY(Math.PI).multiply(M3.makeRotationX(-a));else if(q.f==='f')M2.makeRotationY(this.st).multiply(M3.makeRotationX(a));else if(q.f==='fr')M2.makeRotationY(this.st+Math.PI).multiply(M3.makeRotationX(-a));else if(q.f==='c')M2.makeRotationX(this.crank);else if(q.f==='s')M2.makeRotationX(.70).multiply(M3.makeRotationZ(-this.st*4));
        q.o.matrixWorld.copy(this.m).multiply(M1.makeTranslation(q.x,q.y,q.z)).multiply(M2);q.o.matrix.copy(q.o.matrixWorld)}}}
  const bikes=[new Ride('bike',[.165,.420,.385]),new Ride('bike',[.640,.150,.095])],cart=new Ride('cart',[1,1,1]),mine=new Ride('cart',[.70,.86,.83]);
  const riders=[new Guest('cy_f').play('ride_cy_f',0,0),new Guest('cy_m').play('ride_cy_m',0,0)],crew=[[new Guest('butler').play('drive'),.27,.10],[new Guest('pa_f').play('sit_f'),.265,-.86],[new Guest('pa_m').play('sit_m'),-.265,-.86]];
  for(const p of riders)p.ride=true;
  for(const [p] of crew){p.cart=true;p.fd=p.m.material.uniforms.uFd=cart.fd}
  /* ----- places along the jetty: x in villa units, o = metres to the lagoon side of the middle ----- */
  const yc=x=>-6.02+3*Math.sin(.06*x),dy=x=>.18*Math.cos(.06*x);
  const at=(x,o,v)=>{const d=dy(x),k=Math.hypot(1,d);return v.set(x*S-d/k*o,0,-(yc(x)*S+o/k))};
  const head=(x,s)=>{const d=dy(x),k=Math.hypot(1,d);return Math.atan2(s/k,-s*d/k)};                       // heading when moving along the jetty in direction s
  const onJ=p=>{const o=(p.y-yc(p.x))*S/Math.hypot(1,dy(p.x));return Math.abs(o)<1.15&&Math.abs(p.x)<44?o:null};
  let vis={x:0,o:null,w:.30};
  /* ----- couples out for a stroll ----- */
  const rnd=(a,b)=>a+Math.random()*(b-a),pickOf=a=>a[Math.random()*a.length|0];
  const toJ=(X,Z,p)=>{let x=X/S,o=0;for(let i=0;i<3;i++){const d=dy(x),k=Math.hypot(1,d);o=(-Z-yc(x)*S)*k;x=(X+d/k*o)/S}p.x=x;p.o=o};      // place on the jetty from metres
  const pair=(m,f,x0,x1,x,dir,vk)=>({a:[new Guest(m),new Guest(f)],x0,x1,x,dir,vk,st:'walk',t:rnd(9,16),v:0});
  const GR=[pair('de_m','de_f',-8.5,3.6,-5.2,1,[1,2]),pair('in_m','in_f',4.6,14,8.2,-1,[2,2]),pair('gb_m','gb_f',-20,-9.8,-13,1,[2,2]),pair('af_m','af_f',15.5,26,19,-1,[1,1]),pair('ea_m','ea_f',-34,-21.5,-25,1,[2,2])];
  for(const g of GR){g.a.forEach((p,i)=>{p.g=g;p.i=i;p.f=i===1;p.x=g.x;p.o=(i?-.25:-.72);p.wk=(p.f?'fw':'mw')+g.vk[i];const q=at(p.x,p.o,new THREE.Vector3());p.legs(CL[p.wk],q.x,q.z,head(p.x,g.dir));p.pos.copy(q);p.home=false;p.play(p.f?'fidle':'midle')});
    const[a,b]=g.a.map(p=>p.w_.v0);g.pace=clamp((a+b)/2,Math.max(a,b)*.72,Math.min(a,b)*1.28)}
  /* ----- traffic: two bicycles and the cart go one way, wait out of sight, and come back ----- */
  const V0=2.25,END=44.4;let cdir=1,cw=0;const line=[{r:bikes[0],w:.62},{r:bikes[1],w:.62},{r:cart,w:.90}];[-15,-18.4,-31].forEach((x,i)=>{line[i].r.x=x;line[i].r.o=.42;line[i].r.p=new THREE.Vector3();line[i].r.fd.value=1;line[i].r.crank=0});
  let bell=0;const tmp=new THREE.Vector3();
  function traffic(dt){let done=true;
    line.forEach((L,i)=>{const r=L.r,k=Math.hypot(1,dy(r.x)),half=i<2?.30:.58,mx=i<2?.62:.40;let v=V0,o=cdir*(i<2?.46:.40);
      if(i){const q=line[i-1].r,gap=(q.x-r.x)*cdir*S;if(Math.abs(q.x)<END&&gap<(i===2?5:3))v=Math.min(v,Math.max(0,(gap-(i===2?3.6:2.2))*1.2))}
      if(vis.o!==null){const g=(vis.x-r.x)*cdir*S*k-(i<2?.95:1.45)-(vis.w>.5?1.42:0);if(g>-4.5-(vis.w>.5?2:0)&&g<11){const need=half+vis.w;if(Math.abs(o-vis.o)<need){const alt=vis.o>0?-mx:mx;if(Math.abs(alt-vis.o)>=need&&i<2)o=alt;else if(Math.abs(alt-vis.o)>=need&&g>2)o=alt}
          if(g>-.2&&Math.abs(r.o-vis.o)<need)v=Math.min(v,Math.max(0,(g-.95)*.9));if(g<7&&g>1&&r.v>.5&&bell<=0&&Math.abs(r.x)<END){bell=i<2?9:7;Sound.play('bell',true,.5+.5*sst(8,2,g))}}}
      r.tg=o;r.hold=r.v<.05&&Math.abs(r.x)<END&&v>.2?(r.hold||0)+dt:r.v>.4?0:r.hold||0;const go=r.hold>5;{const len=i<2?.95:1.42;for(const g of GR)for(const p of g.a){if(go)break;const l=(p.x-r.x)*cdir*S*k,e=p.o-r.o;if(l<-len-.4||l>len+4.2)continue;       // brake for anybody still in the lane, and never swing into somebody alongside
        if(l>len-.1&&Math.abs(e)<half+.30)v=Math.min(v,Math.max(0,(l-len-.55)*1.1));if(l<len+1.1&&Math.abs(e)<half+.42&&(o-r.o)*e>0)o=r.o}}
      r.v+=clamp(v-r.v,-dt*2.6,dt*1.1);if(Math.abs(r.x)<END+3||r.x*cdir<0){done=false}
      r.x+=cdir*r.v*dt/(S*k);r.dist+=r.v*dt;const sl=.42*Math.max(.18,Math.min(1,r.v)),od=clamp(o-r.o,-dt*sl,dt*sl);r.o+=od;r.crank=r.dist/r.R/2.35;
      const ya=head(r.x,cdir)+cdir*Math.atan2(od/Math.max(dt,1e-3),Math.max(r.v,.6))*.9;r.yaw+=wrap(ya-r.yaw)*(1-Math.exp(-dt*5));r.st+=(clamp(wrap(head(r.x+cdir*1.5,cdir)-r.yaw)*1.2,-.3,.3)-r.st)*Math.min(1,dt*4);r.lean=i<2?clamp(-r.st*.25,-.08,.08)+.010*Math.sin(r.crank):.0025*Math.sin(r.dist*3.1)*Math.min(1,r.v);
      at(clamp(r.x,-END-.3,END+.3),r.o,r.p);if(i===2)r.p.y=.0035*Math.sin(r.dist*7.3)*Math.min(1,r.v);r.fd.value=sst(END+.2,END-1.6,Math.abs(r.x))*(r.go?Math.max(0,1-r.go/.8):1)});
    if(done){cw+=dt;if(cw>10&&!away()){cw=0;cdir=-cdir;[0,3.2,17].forEach((g,i)=>{const r=line[i].r;r.x=-cdir*(END+1+g);r.o=cdir*.42;r.v=V0;r.yaw=head(r.x,cdir)})}}
    bell-=dt}
  /* ----- the visitor's own cart: he drives it along the jetty, it keeps to its side and brakes for people. The others leave the jetty meanwhile ----- */
  const WB=1.95,E_=29.2,LAT=.50,me=Object.assign(mine,{x:BAY.a,o:BAY.o,dir:1,v:0,on_:false,p:new THREE.Vector3(),eye:new THREE.Vector3(),rp:0,rr:0,tg:BAY.o,held:false,why:''});me.fd.value=1;
  const inBay=()=>me.o<-.52,away=()=>me.on_||!inBay();
  const pose_=()=>{at(me.x,me.o,me.p);const j=.0030*Math.sin(me.dist*7.3)*Math.min(1,Math.abs(me.v)/1.5);me.p.y=j;me.lean=.0022*Math.sin(me.dist*3.1)*Math.min(1,Math.abs(me.v));me.rp=.0016*Math.sin(me.dist*5.1)*Math.min(1,Math.abs(me.v));me.rr=-me.lean;const s=Math.sin(me.yaw),c=Math.cos(me.yaw);me.eye.set(me.p.x+.27*c-.07*s,1.47+j,me.p.z-.27*s-.07*c)};
  me.yaw=head(me.x,1);pose_();
  /* f: -1 (back) .. 1 (forward), s: a little to the left or right on the jetty */
  me.drive=(dt,f,s,quick)=>{const k=Math.hypot(1,dy(me.x)),bay=inBay();let v=f>0?f*(quick?3.7:2.6):f*1.25;me.why='';me.f=me.held?0:Math.abs(f)>.1?Math.sign(f):0;let L=me.dir*.40;
    if(me.held)v=0;const way=Math.sign(Math.abs(me.v)>.05?me.v:v)||1,sg=me.dir*way,lim=(d,g=.9)=>{v=Math.sign(v)*Math.min(Math.abs(v),Math.max(0,d*g))};      // sg: the direction along x in which it moves
    if(v){lim((E_-me.x*sg)*S,.7);if((E_-me.x*sg)*S<.6)me.why='end';
      if(bay||me.o<-.45)lim(((sg>0?BAY.x1-me.x:me.x-BAY.x0)*S*k-1.50)-Math.max(0,-.45-me.o)/LAT*.86,1.3);      // out of the lay-by before its end
      for(const g of GR)for(const p of g.a){const l=(p.x-me.x)*sg*S*k,e=Math.abs(p.o-me.o);if(l>-1.2&&l<9&&(e<.93||bay&&p.o<.35)){const q=l-1.42-.75;if(q<3){lim(Math.max(0,q));if(q<.5)me.why='people'}}else if(l>-2&&l<10&&p.o*L>-.1&&!bay)L=me.o}      // somebody walks on that side: stay on this one until he is passed
      if(me.man){const l=(me.man.x-me.x)*sg*S*k,o=(me.man.y-yc(me.man.x))*S/k;if(l>-1.2&&l<8&&Math.abs(o)<1.2&&(Math.abs(o-me.o)<.93||bay&&o<.35))lim(Math.max(0,l-1.42-.75))}
      for(const {r} of line){if(r.fd.value<.4)continue;const l=(r.x-me.x)*sg*S*k,h=r===cart?1.45:.95;if(l>-3&&l<14&&(r===cart||Math.abs(r.o-me.o)<.86||bay)){const q=l-1.45-h-.8;if(q<4||bay){lim(Math.max(0,q),.7);if(q<1)me.why='cart'}}}}
    me.v+=clamp(v-me.v,-dt*(Math.abs(v)<Math.abs(me.v)||v*me.v<0?2.6:1.2),dt*(Math.abs(v)<Math.abs(me.v)||v*me.v<0?2.6:1.2));if(Math.abs(me.v)<.004&&!v)me.v=0;
    me.tg=bay&&Math.abs(me.v)<.02&&!f?me.o:clamp((bay?-.40:L)-s*me.dir*.34,-.43,.43);const od=clamp(me.tg-me.o,-dt*LAT*Math.abs(me.v),dt*LAT*Math.abs(me.v));me.o+=od;me.x+=me.dir*me.v*dt/(S*k);me.dist+=me.v*dt;
    const ya=head(me.x,me.dir)+me.dir*Math.sign(me.v||1)*Math.atan2(od/Math.max(dt,1e-3),Math.max(Math.abs(me.v),.4)),b=me.yaw;me.yaw+=wrap(ya-me.yaw)*(1-Math.exp(-dt*4.2*Math.min(1,.2+Math.abs(me.v))));if(!me.v)me.yaw=b;
    const w=wrap(me.yaw-b)/Math.max(dt,1e-3),st=Math.abs(me.v)>.12?clamp(Math.atan(WB*w/me.v)*1.5,-.5,.5):me.st;me.st+=(st-me.st)*Math.min(1,dt*5);pose_();return wrap(me.yaw-b)};
  me.enter=()=>{me.on_=true;me.v=0};me.leave=()=>{me.on_=false;me.v=me.f=0};
  /* turn round (the picture is dark for a moment) */
  me.turn=()=>{const y=me.yaw;me.dir=-me.dir;me.v=0;me.st=0;if(inBay()){me.x=me.dir>0?BAY.a:BAY.b;me.o=BAY.o}else me.o=me.dir*.40;me.yaw=head(me.x,me.dir);pose_();return wrap(me.yaw-y)};
  me.park=()=>{me.v=0;me.st=0;me.dir=1;me.x=BAY.a;me.o=BAY.o;me.yaw=head(me.x,1);pose_()};me.bay=inBay;
  /* where to stand after getting out: beside the cart, on the side with room */
  me.side=()=>{for(const l of[0,.4,-.4,.8,-.8,1.2,-1.2,1.7,-1.7,2.3,-2.3]){const x=me.x+l,o=inBay()?-.62:-Math.sign(me.o||1)*.64;at(x,o,tmp);const q=[tmp.x/S,-tmp.z/S];let ok=true;for(const p of all)if(!p.cart&&!p.sea&&p.fd.value>.5&&(p.pos.x-tmp.x)**2+(p.pos.z-tmp.z)**2<.64)ok=false;if(ok)return q}at(me.x,-Math.sign(me.o||1)*.64,tmp);return[tmp.x/S,-tmp.z/S]};
  me.back=0;const seen=(x,z)=>{sp.center.set(x,.9,z);sp.radius=2.2;return fr.intersectsSphere(sp)};
  function own(dt){me.tm=(me.tm||0)+dt;                                                  // the other cart and the bicycles leave as soon as nobody looks, the borrowed cart goes back to its place the same way
    if(away())for(const {r} of line){if(r.fd.value<=0||Math.abs(r.x)>END)continue;const d=Math.hypot(r.p.x-camera.position.x,r.p.z-camera.position.z);if(r.go||d>17||(d>4&&!seen(r.p.x,r.p.z))){r.go=(r.go||0)+dt;if(r.go>.8||!seen(r.p.x,r.p.z)){r.x=cdir*(END+4);r.v=0;r.go=0;r.fd.value=0}}}else for(const {r} of line)r.go=0;
    if(!me.on_&&!inBay()){const d=Math.hypot(me.p.x-camera.position.x,me.p.z-camera.position.z);if(d>15&&!seen(me.p.x,me.p.z)||d>34)me.park()}}
  let lane=1;const near=(x,m)=>{let b=null;if(me.on_&&(me.f||Math.abs(me.v)>.15)){const g=Math.sign(me.dir*(Math.abs(me.v)>.05?me.v:me.f)),d=(x-me.x)*g*S;if(d>-3.4&&d<m){b=d;lane=Math.sign(inBay()?-1:me.o)||1}}for(const {r} of line){if(r.fd.value<.05)continue;const d=(x-r.x)*cdir*S;if(d>-3.4&&d<m&&(b===null||d<b)){b=d;lane=Math.sign(r.v<.3?r.o:r.tg||r.o)||1}}return b};      // metres until the next wheels get here
  function stroll(g,dt){const c0=(g.a[0].x+g.a[1].x)/2,cm=near(c0,12.5),give=cm!==null,side=give?-lane:-cdir;g.t-=dt;
    const vd=vis.o===null?99:Math.abs(vis.x-g.x)*S;g.hi=(g.hi||0)-dt;
    if(g.st==='walk'){if((g.x>g.x1&&g.dir>0)||(g.x<g.x0&&g.dir<0)){g.dir=-g.dir;g.st='stop';g.t=rnd(5,9);g.act='look'}else if(g.t<0){g.st='stop';g.t=rnd(8,14);g.act=pickOf(['look','talk','laugh','pic'])}}
    else if(g.t<0&&!give){g.st='walk';g.t=rnd(11,20)}
    if(vd<3.6&&g.hi<=0&&vis.o!==null&&!give&&vis.w<.5){g.hi=45;g.st='stop';g.t=4.6;g.act='wave';g.wv=Math.random()<.6?1:0}
    const walk=g.st==='walk'&&!(give&&cm<6.5&&cm>-2.6);let v=walk?g.pace:0;
    if(vis.o!==null&&walk&&vis.w<.5){const ah=(vis.x-g.x)*g.dir*S;if(ah>-.3&&ah<1.7&&Math.abs(vis.o-g.a[0].o)<.62&&Math.abs(vis.o-g.a[1].o)<.9)v=0}
    if(v){let bh=0;for(const p of g.a)bh=Math.max(bh,(g.x-p.x)*g.dir*S-.75);v*=clamp(1-bh*.8,0,1)}      // nobody is left behind
    g.v+=clamp(v-g.v,-dt*1.6,dt*.9);const kk=Math.hypot(1,dy(g.x));g.x+=g.dir*g.v*dt/(S*kk);const T=[g.dir/kk,-g.dir*dy(g.x)/kk];
    g.a.forEach((p,i)=>{const w=p.w_;let lag,o,face=null;const sc=!inBay()&&Math.abs(me.v)<=.15&&!me.f&&Math.abs(me.x-g.x)*S<3.8,one=give||sc||(vis.o!==null&&vd<4&&Math.abs(vis.o)<.55);
      if(g.st==='stop'){lag=i?.46:-.46;o=side*(give?.74:g.act==='wave'?.50:.70);if(g.act==='talk'||g.act==='laugh'){face=Math.atan2(g.a[1-i].pos.x-p.pos.x,g.a[1-i].pos.z-p.pos.z);const out=head(p.x,1)+side*Math.PI/2;face+=wrap(out-face)*.22}else if(g.act==='wave'){face=Math.atan2(camera.position.x-p.pos.x,camera.position.z-p.pos.z)}else face=head(p.x,1)+side*Math.PI/2+(i?-.25:.2)}
      else if(one){lag=i?.52:-.52;o=(sc?-Math.sign(me.o||1):side)*.74}else{lag=i?.07:-.07;o=side*(i?.24:.75)}
      if(vis.o!==null&&vd<3&&!give&&!sc&&g.st==='walk'&&Math.abs(vis.o-o)<.62)o=vis.o>0?-.74:.74;
      at(g.x-g.dir*lag/S,o,tmp);const dx=tmp.x-w.x,dz=tmp.z-w.z,ds=Math.hypot(dx,dz);let vx=0,vz=0;
      // on the way together, or a few steps to one's own spot, or standing: never anything in between
      if(g.v>.10){p.home=false;vx=T[0]*g.v+dx*.85;vz=T[1]*g.v+dz*.85;const l=Math.hypot(vx,vz),m=Math.min(g.pace*1.35,w.v0*1.4);if(l>m){vx*=m/l;vz*=m/l}}
      else if(p.home?ds>.55:ds>.16){p.home=false;const q=clamp(ds*1.3,.42,g.pace)/ds;vx=dx*q;vz=dz*q}else p.home=true;
      w.drive(dt,vx,vz,face??head(p.x,g.dir),p.body.busy);toJ(w.x,w.z,p);if(Math.abs(p.o)>.88){p.o=clamp(p.o,-.88,.88);at(p.x,p.o,tmp);w.x=tmp.x;w.z=tmp.z}p.pos.set(w.x,0,w.z);p.v=w.v;p.yaw=w.yaw;p.seen-=dt;
      const a=g.st==='stop'&&p.home?g.act:'look';p.play(a==='wave'?(i===g.wv?(p.f?'fwave':'mwave'):(p.f?'fidle':'midle')):a==='pic'?(p.f?'fpic':'mlook'):a==='talk'?(p.f?'ftalk':'mtalk'):a==='laugh'?(p.f?'flaugh':'mlaugh'):w.on?(p.f?'fidle':'midle'):(p.f?'flook':'mlook'),.55);p.step(dt)})}
  /* ----- in the lagoon ----- */
  const SW=[],RP=new Float32Array(48),RG=new Float32Array(8);G.uRp.value=RP;G.uRg.value=RG;
  const sea=(n,o={})=>{const g=new Guest(n,{sea:true,...o});g.wa=0;SW.push(g);return g};
  const wl0={value:0},ringG=(()=>{const paint=(g,f,m)=>{g=g.toNonIndexed();const p=g.attributes.position,n=p.count,N=g.attributes.normal,a=new Int8Array(n*4),c=new Uint8Array(n*4);for(let i=0;i<n;i+=3){const q=f((p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3);for(let j=i;j<i+3;j++){a.set([N.getX(j)*127,N.getY(j)*127,N.getZ(j)*127,127],j*4);c.set([...q,m*28],j*4)}}const o=new THREE.BufferGeometry();o.setAttribute('position',p);o.setAttribute('aN',new THREE.BufferAttribute(a,4,true));o.setAttribute('aC',new THREE.BufferAttribute(c,4,true));return o};
    const t=new THREE.TorusGeometry(.275,.088,12,48);t.rotateX(-Math.PI/2);const b=new THREE.SphereGeometry(.165,30,18);return{ring:paint(t,(x,y,z)=>((Math.atan2(z,x)/6.2832+1)*8%1)<.5?[250,246,238]:[238,84,96],6),ball:paint(b,(x,y,z)=>{const k=((Math.atan2(z,x)/6.2832+1)*6|0)%6;return Math.abs(y)>.152?[250,250,246]:[[226,52,48],[250,248,242],[246,190,48],[250,248,242],[36,120,196],[250,248,242]][k]},6)}})();
  const floaty=g=>{const wl={value:0},fd={value:1},o=new THREE.Mesh(ringG[g],vmat([1,1,1],fd,lamp,wl)),w=new THREE.Mesh(ringG[g],new THREE.ShaderMaterial({uniforms:life.sh({uWl:wl}),vertexShader:VUW_V,fragmentShader:VUW_F}));o.material.uniforms.uShd={value:1};for(const q of[o,w]){q.frustumCulled=false;q.matrixAutoUpdate=false;q.matrixWorldAutoUpdate=false}o.userData.nomask=true;o.renderOrder=2;root.add(o);life.U.add(w);return{o,w,wl,set(x,y,z,a,b,c){M1.makeRotationY(b).multiply(M2.makeRotationX(a)).multiply(M3.makeRotationZ(c)).setPosition(x,y,z);for(const q of[o,w]){q.matrix.copy(M1);q.matrixWorld.copy(M1)}}}};
  const W3=(x,y)=>[x*S,-y*S];
  /* pair of swimmers: they talk and laugh, then swim a lap side by side with breast stroke */
  function lovers(a,b,x,y,r,t0=0,far){const[cx,cz]=W3(x,y);return{k:'pair',a:sea(a,{far}),b:sea(b,{far}),cx,cz,r,t:t0,st:'chat',ph:rnd(0,6)}}
  const LV=[lovers('sw_m','sw_f',-4.2,1.5,1.45,3)];if(!low)LV.push(lovers('fa_m','sw_f',18.4,12.6,1.9,9,true),lovers('sw_m','fa_f',-13.6,8.2,1.8,0,true));
  const FAM=(()=>{const[cx,cz]=W3(4.5,12.4);return{cx,cz,t:0,dad:sea('fa_m'),mum:sea('fa_f'),boy:sea('boy'),girl:sea('girl'),dog:sea('dog'),ring:floaty('ring'),ball:floaty('ball'),st:'play',s:14}})();
  const put=(p,x,z,yaw,up,t,rough=1)=>{const w=life.wave(x,z,t);p.wl.value=w;p.pos.set(x,SEA+w*.92,z);p.up=up;p.yaw=p.yaw===undefined?yaw:p.yaw+wrap(yaw-p.yaw)*.08;p.turn(p.yaw,.03*Math.sin(t*1.1+p.pos.x))};
  const DR=low?28:56,dp=new Float32Array(DR*3).fill(-99),ds=new Float32Array(DR),dv=new Float32Array(DR*4);let di=0;
  const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dp,3).setUsage(THREE.DynamicDrawUsage));dg.setAttribute('aS',new THREE.BufferAttribute(ds,1).setUsage(THREE.DynamicDrawUsage));const drops=new THREE.Points(dg,new THREE.ShaderMaterial({uniforms:pick(),vertexShader:DROP_V,fragmentShader:DROP_F,transparent:true,depthWrite:false}));drops.frustumCulled=false;drops.matrixAutoUpdate=false;drops.renderOrder=9.8;drops.userData.nomask=true;root.add(drops);
  function splash(x,y,z,n,vx=0,vz=0,s=1){for(let i=0;i<n;i++){const k=di=(di+1)%DR,a=Math.random()*6.28,h=rnd(.2,1)*s;dp[k*3]=x+rnd(-.05,.05);dp[k*3+1]=y;dp[k*3+2]=z+rnd(-.05,.05);dv[k*4]=vx+Math.cos(a)*h*.8;dv[k*4+1]=rnd(.8,2.1)*s;dv[k*4+2]=vz+Math.sin(a)*h*.8;dv[k*4+3]=1;ds[k]=rnd(.012,.030)}}
  function rain(dt){let any=false;for(let i=0;i<DR;i++)if(ds[i]>0){any=true;dv[i*4+1]-=9.8*dt;dp[i*3]+=dv[i*4]*dt;dp[i*3+1]+=dv[i*4+1]*dt;dp[i*3+2]+=dv[i*4+2]*dt;if(dp[i*3+1]<SEA-.12)ds[i]=0}drops.visible=any;if(any){dg.attributes.position.needsUpdate=dg.attributes.aS.needsUpdate=true}}
  let time=0;const ring=(gi,i,x,z,a,ph)=>{const o=(gi*6+i)*4;RP[o]=x;RP[o+1]=z;RP[o+2]=a;RP[o+3]=ph};
  function couple(L,dt,li,near_){L.t+=dt;const chat=L.st==='chat';if(L.t>(chat?17:21)){L.st=chat?'swim':'chat';L.t=0;L.lap=0;if(!chat)L.say=pickOf(['tr','lau'])}
    const f=chat?0:sst(0,2.4,L.t)*sst(21,18.2,L.t),t=time;L.ph+=dt*(.10+f*.36);const go=[];
    [L.a,L.b].forEach((p,i)=>{const s=i?1:-1;const cxz=[L.cx+Math.cos(L.ph*.7)*.42*s,L.cz+Math.sin(L.ph*.7)*.42*s];                                   // face to face
      const e=L.ph+(i?-.34:0),r=L.r*(i?.62:1);const sw=[L.cx+Math.cos(e)*r*1.25,L.cz+Math.sin(e)*r],sy=Math.atan2(-Math.sin(e)*1.25,Math.cos(e));p.f=(p.f??0)+(f-(p.f??0))*Math.min(1,dt*1.6);const k=p.f;const x=cxz[0]*(1-k)+sw[0]*k,z=cxz[1]*(1-k)+sw[1]*k;go.push([x,z]);
      const yaw=k>.35?sy:Math.atan2(L.cx-x,L.cz-z);const fem=/_f$/.test(p.n);p.play(k>.4?'breast':L.say==='lau'&&!fem?'tr_ml':L.say==='lau'?'tr_l':fem?'tr_f':'tr_m',1.5);if(p.a.k==='breast')p.a.r=.80;p.step(dt);
      put(p,x,z,yaw,up_(p),t);if(li===0)ring(0,i,x,z,.050+.07*k,p.ph??=rnd(0,6))});
    if(li===0){RG[0]=L.cx;RG[1]=L.cz;RG[2]=near_?26:0}}
  /* depth of the hips below the surface: standing motions carry the hips one hip-height up, swimming ones carry none */
  const lev=k=>k==='breast'?-.15:k==='crawl'?-.11:k==='pad'?-.12:null;
  function up_(p){const h=p.c.hip,w=k=>{const l=lev(k);return l!==null?l:-h-(p.n==='girl'?.17:p.n==='boy'?.24:.38)*1};const a=w(p.a.k);if(!p.b)return a;const b=w(p.b.k),s=p.bw*p.bw*(3-2*p.bw);return b*(1-s)+a*s}
  function family(dt,near_){const F=FAM,t=time;F.t+=dt;const ph=F.t*.12;
    const mum=[F.cx+.62*Math.cos(ph*.6),F.cz+.62*Math.sin(ph*.6)],girl=[mum[0]+.78*Math.cos(ph*.6+2.6),mum[1]+.78*Math.sin(ph*.6+2.6)];
    const cyc=F.t%34,out=sst(12,14.5,cyc)*sst(29,26.5,cyc),e=-F.t*.30;const dad=[(F.cx-1.05)*(1-out)+(F.cx+Math.cos(e)*2.5)*out,(F.cz+.95)*(1-out)+(F.cz+Math.sin(e)*2.0)*out],boy=[F.cx-1.55+.18*Math.sin(t*.3),F.cz-.20+.16*Math.cos(t*.37)];
    const D=F.dad;D.lx??=dad[0];const vx=dad[0]-(D.px??dad[0]),vz=dad[1]-(D.pz??dad[1]);D.px=dad[0];D.pz=dad[1];const swim=out>.45;D.play(swim?'crawl':cyc<6||cyc>31?'tr_ml':'tr_wm',1.3);D.step(dt);put(D,dad[0],dad[1],swim?Math.atan2(vx,vz):Math.atan2(boy[0]-dad[0],boy[1]-dad[1]),up_(D),t);
    F.mum.play((F.t%19)<11?'tr_l':'tr_f',.8);F.mum.step(dt);put(F.mum,...mum,Math.atan2(girl[0]-mum[0],girl[1]-mum[1]),up_(F.mum),t);
    F.girl.play((F.t%15)<5?'tr_wf':'tr_l',.7);F.girl.step(dt);put(F.girl,...girl,Math.atan2(mum[0]-girl[0],mum[1]-girl[1]),up_(F.girl),t);const gw=F.girl.wl.value;F.ring.wl.value=gw;F.ring.set(girl[0],SEA+gw*.92+.035,girl[1],.05*Math.sin(t*1.3),t*.12,.05*Math.cos(t*1.1));
    F.boy.play((F.t%13)<7?'tr_wm':'tr_ml',.6);F.boy.step(dt);put(F.boy,...boy,Math.atan2(dad[0]-boy[0],dad[1]-boy[1]),up_(F.boy),t);
    const de=F.t*.42,dx=F.cx-.35+Math.cos(de)*(1.95+.35*Math.sin(de*.53)),dz=F.cz+.15+Math.sin(de)*1.65;F.dog.play('pad',0);F.dog.step(dt);put(F.dog,dx,dz,Math.atan2(-Math.sin(de)*1.95,Math.cos(de)*1.65),0,t);F.dog.up=-.10;
    const bw=life.wave(F.cx-.55,F.cz-.65,t);F.ball.wl.value=bw;F.ball.set(F.cx-.62+.22*Math.sin(t*.21),SEA+bw*.92+.085+.012*Math.sin(t*2.1),F.cz-.72+.18*Math.cos(t*.17),t*.31,t*.13,t*.22);
    if(near_){RG[4]=F.cx;RG[5]=F.cz;RG[6]=24;[D,F.mum,F.girl,F.boy,F.dog].forEach((p,i)=>ring(1,i,p.pos.x,p.pos.z,(i===0&&swim?.15:i===4?.12:i===3?.09:.055),i*1.7));ring(1,5,F.ball.o.matrixWorld.elements[12],F.ball.o.matrixWorld.elements[14],.03,4);
      F.sp=(F.sp||0)-dt;if(F.sp<0){F.sp=rnd(.16,.45);if(swim){const h=Math.random()<.5?9:13;splash(D.jp[h*3],SEA+.04,D.jp[h*3+2],low?2:4,vx/dt*.6,vz/dt*.6,.7);const a=16*3;if(Math.random()<.6)splash(D.jp[a],SEA+.03,D.jp[a+2],low?1:3,0,0,.6)}else if(F.boy.a.k==='tr_wm'&&F.boy.jp[13*3+1]<SEA+.30)splash(F.boy.jp[39],SEA+.03,F.boy.jp[41],low?2:5,(dad[0]-boy[0])*.9,(dad[1]-boy[1])*.9,.9);else if(Math.random()<.3)splash(F.dog.jp[30],SEA+.02,F.dog.jp[32],2,0,0,.45)}}
    else RG[6]=0}
  /* ----- shadows ----- */
  const sq=new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2),ti={value:new THREE.Vector3(.50,.53,.60)},uK={value:1},uC={value:.5};const SHP=[],NS=low?6:12;
  const smat=(f,u_)=>{const m=new THREE.Mesh(sq,new THREE.ShaderMaterial({uniforms:{uBox:{value:new THREE.Vector4()},uK,uC,uTi:ti,...u_},vertexShader:SH_V,fragmentShader:f,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor}));m.frustumCulled=false;m.matrixAutoUpdate=false;m.renderOrder=5;m.visible=false;m.userData.nomask=true;root.add(m);return m};
  for(let i=0;i<NS;i++)SHP.push(smat(SH_F,{uS:{value:new Float32Array(40)},uQ:{value:new Float32Array(40)},uF:{value:new THREE.Vector4()}}));
  const SHC=[...line.map(l=>l.r),mine],SHV=SHC.map((L,i)=>smat(SV_F,{uM:{value:new THREE.Vector4()},uL:{value:new THREE.Vector2()},uCart:{value:i>1?1:0}}));
  const SEG=[[16,15,.050,.058],[15,14,.060,.082],[20,19,.050,.058],[19,18,.060,.082],[0,3,.135,.150],[4,5,.060,.095],[7,8,.050,.042],[8,9,.040,.036],[11,12,.050,.042],[12,13,.040,.036]];
  function shadows(cam){const L=G.uSun.value,day=L.y>.2;uK.value=day?.86:0;uC.value=day?.42:.50;const kx=day?-L.x/L.y:0,kz=day?-L.z/L.y:0;let n=0;
    const list=all.filter(p=>!p.sea&&p.m.visible&&p.d<(low?13:24)&&!p.cart).sort((a,b)=>a.d-b.d);
    for(const m of SHP)m.visible=false;for(const p of list){if(n>=NS)break;const m=SHP[n++],U=m.material.uniforms,s=U.uS.value,q=U.uQ.value,P=p.jp;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;const wide=/_f$/.test(p.n)&&/^(gb|in|af|ea)/.test(p.n)?.055:0;
      SEG.forEach(([a,b,r0,r1],i)=>{const A=a*3,B=b*3,ya=Math.max(P[A+1],0),yb=Math.max(P[B+1]+(i===5?.10:0),0),o=i*4;s[o]=P[A]+kx*ya;s[o+1]=P[A+2]+kz*ya;s[o+2]=P[B]+kx*yb;s[o+3]=P[B+2]+kz*yb;const w=i<4?wide:0;q[o]=r0+w;q[o+1]=r1+w;q[o+2]=.012+.030*ya;q[o+3]=.012+.030*yb;x0=Math.min(x0,s[o],s[o+2]);x1=Math.max(x1,s[o],s[o+2]);z0=Math.min(z0,s[o+1],s[o+3]);z1=Math.max(z1,s[o+1],s[o+3])});
      const f=U.uF.value;f.set(P[48],P[50],P[60],P[62]);x0=Math.min(x0,f.x,f.z)-.3;x1=Math.max(x1,f.x,f.z)+.3;z0=Math.min(z0,f.y,f.w)-.3;z1=Math.max(z1,f.y,f.w)+.3;U.uBox.value.set((x0+x1)/2,(z0+z1)/2,(x1-x0)/2,(z1-z0)/2);m.visible=true}
    SHC.forEach((r,i)=>{const m=SHV[i];m.visible=r.on&&r.d<(low?20:40)&&r.fd.value>.9;if(!m.visible)return;const U=m.material.uniforms,sy=Math.sin(r.yaw),cy=Math.cos(r.yaw);U.uM.value.set(r.p.x,r.p.z,sy,cy);U.uL.value.set(kx*cy-kz*sy,kx*sy+kz*cy);const h=i>1?1.6+1.9*Math.hypot(kx,kz):1.1+1.1*Math.hypot(kx,kz);U.uBox.value.set(r.p.x,r.p.z,h,h)})}
  /* ----- every frame ----- */
  let first=true,hidden=false;
  function step(dt,pos,zone,mode){time+=dt;const o=onJ(pos);vis.x=me.on_?me.x:pos.x;vis.o=zone==='swim'||zone==='under'?null:me.on_?inBay()?null:me.o:o;vis.w=me.on_?.58:.30;const jet=zone!=='bath',wet=zone!=='bath';if(!jet&&!wet){hidden=true;for(const p of all)p.m.visible=false;for(const r of [...bikes,cart,mine])for(const q of r.parts)q.o.visible=false;for(const m of[...SHP,...SHV])m.visible=false}
    const st=Math.min(dt,.1);traffic(st);own(st);for(const g of GR)stroll(g,st);
    const nl=Math.hypot(LV[0].cx-camera.position.x,LV[0].cz-camera.position.z)<30,nf=Math.hypot(FAM.cx-camera.position.x,FAM.cz-camera.position.z)<30;LV.forEach((L,i)=>couple(L,st,i,nl));family(st,nf);rain(st);
    if(!jet)return;fm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);fr.setFromProjectionMatrix(fm);
    line.forEach(({r},i)=>{r.place(camera,true);if(i<2){const p=riders[i];p.fd.value=r.fd.value;p.vis=r.on;p.a.t=r.crank/6.28318*CL[p.a.k].len;p.pos.copy(r.p);p.turn(r.yaw);const b=p.q,l=r.lean/2,s=Math.sin(l),c=Math.cos(l);const x=b[0],y=b[1],z=b[2],w=b[3];b[0]=x*c+y*s;b[1]=y*c-x*s;b[2]=z*c+w*s;b[3]=w*c-z*s}});
    me.place(camera,true);
    for(const [p,x,z] of crew){p.vis=cart.on;p.step(st);const s=Math.sin(cart.yaw),c=Math.cos(cart.yaw);p.pos.set(cart.p.x+x*c+z*s,cart.p.y,cart.p.z-x*s+z*c);p.turn(cart.yaw)}
    for(const p of all)if(p.see(camera,true)||first)p.body?p.tread(st):p.pose();first=false;shadows(camera);
    const dc=Math.hypot(cart.p.x-camera.position.x,cart.p.z-camera.position.z);const out=zone==='jetty'||zone==='porch'||zone==='sun'||zone==='deck';const cl=out&&Math.abs(cart.x)<END&&cart.fd.value>.1?sst(17,2,dc)*(.25+.75*Math.min(1,cart.v/2)):0,ml=me.on_?.20+.80*Math.min(1,Math.abs(me.v)/2):0;Sound.loop('cart',Math.max(cl,ml),ml>cl?.70+.42*Math.min(1.4,Math.abs(me.v)/2.6):.8+.25*Math.min(1,cart.v/2.2))}
  /* does somebody stand in the visitor's way? */
  function block(x,y,ox,oy){const X=x*S,Z=-y*S,A=ox*S,B=-oy*S;for(const ct of[cart,me])if(!(ct===me&&me.on_)&&ct.fd.value>.5&&zoneNear(X,Z,ct.p,2.2)){const f=(a,b)=>{const dx=a-ct.p.x,dz=b-ct.p.z,s=Math.sin(ct.yaw),c=Math.cos(ct.yaw),u=dx*c-dz*s,v=dx*s+dz*c;return[Math.max(Math.abs(u)-.60,0),Math.max(Math.abs(v+.04)-1.45,0)]},n=f(X,Z),q=f(A,B),dn=Math.hypot(...n),dq=Math.hypot(...q);if(dn<.24&&dn<=dq)return true}
    for(const p of all){if(p.cart||p.fd.value<.5)continue;const r=p.sea?.42:.36,dx=X-p.pos.x,dz=Z-p.pos.z,d=dx*dx+dz*dz;if(d<r*r){const e=(A-p.pos.x)**2+(B-p.pos.z)**2;if(d<e)return true}}return false}
  const zoneNear=(x,z,p,r)=>(x-p.x)**2+(z-p.z)**2<r*r;
  root.updateMatrixWorld(true);scene.add(root);
  return{root,all,GR,LV,FAM,line,cart,mine,bikes,crew,CL,CH,step,block,view(q){shade.value=q?1:0;lamp.value=q?2.6:0;ti.value.set(...(q?[.7,.7,.76]:[.50,.53,.60]))},show(v){root.visible=v},warp(s,pos={x:0,y:-4.3},z='jetty'){for(let i=0;i<s*20;i++)step(.05,pos,z,'walk')},get cdir(){return cdir}}}
