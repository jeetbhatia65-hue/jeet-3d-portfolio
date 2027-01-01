/* what only shows from the air or far away: the island with its palms, the other jetties with their villas, boats. Metres, X right, Z south, the villa at 0,0 */
import * as THREE from 'three';
import {COMMON} from './glsl.js';
import {P as ROOF} from './outside.js';
let seed=21;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
/* light, a little haze with distance, the shadow of the villas and trees on the ground, clouds passing over */
export const AIRC=COMMON+/* glsl */`uniform sampler2D uNoise,uMask2;uniform mat4 uMask2M;uniform vec3 uNs;
float cloud(vec2 p){float a=texture2D(uNoise,p*.00105+uTime*vec2(.00135,.0005)).r*.62+texture2D(uNoise,p*.0031+uTime*vec2(.0019,.0011)).g*.38;return 1.-.40*smoothstep(.50,.64,a)*smoothstep(110.,210.,length(p));}
float shw(vec3 p){vec4 q=uMask2M*vec4(p,1.);vec2 u=q.xy*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return 1.;return textureLod(uMask2,u,mix(2.,.6,smoothstep(.1,.5,uSun.y))).r;}
vec3 air(vec3 c,vec3 v,float D){float h=smoothstep(160.,1150.,D)*mix(.42,.13,smoothstep(3.,16.,cameraPosition.y+2.33));float dn=smoothstep(3.,16.,cameraPosition.y+2.33)*smoothstep(.10,.55,-v.y);return mix(c,mix(skyTex(normalize(vec3(v.x,.012,v.z)),3.)*.95,uAmb1*1.15,dn)*min(uNs,vec3(1.)),min(h,.92));}`;
const VS=/* glsl */`attribute vec4 aC;varying vec3 vW,vN,vL;varying vec4 vC;varying vec2 vU;
void main(){vec4 p=vec4(position,1.);vec3 n=normal;vL=abs(n.y)>.7?vec3(p.x*7.,1.,0.):vec3(p.y*6.5,1.,0.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
vec4 w=modelMatrix*p;vW=w.xyz;vN=mat3(modelMatrix)*n;vC=aC;vU=uv;gl_Position=projectionMatrix*viewMatrix*w;}`;
/* kind (alpha of the colour): 0 plain, .5 water, 1 thatch */
const FS=AIRC+/* glsl */`varying vec3 vW,vN,vL;varying vec4 vC;varying vec2 vU;uniform sampler2D uMap;
void main(){vec3 N=normalize(vN),v=vW-cameraPosition;float D=length(v);v/=D;float bk=gl_FrontFacing?0.:1.;if(bk>.5)N=-N;vec3 a=vC.rgb*vC.rgb;
  if(vC.a>.75){vec2 q=vec2(vU.x,vU.y/.58),g=vec2(q.x,.10+.88*fract(q.y));float h=hsh(vec2(floor(q.y),floor(q.x*.7)));g.x+=h*3.;vec3 t=textureGrad(uMap,g,dFdx(q),dFdy(q)).rgb;a*=mix(t,t*vec3(.50,.40,.26),bk)*(.90+.20*h)*mix(.86,1.05,fract(q.y))*mix(1.32,1.,bk);}
  else if(vC.a<.25){float w=fwidth(vL.x),b=hsh(vec2(floor(vL.x),3.)),e=abs(fract(vL.x)-.5);a*=mix(1.,.80+.36*b,clamp(1.4-w,0.,1.))*(1.-.45*smoothstep(.5-.06-w,.5,e)*clamp(1.-w*1.6,0.,1.));}
  float nl=clamp(dot(N,uSun)*.9+.1,0.,1.);vec3 L=uSunC*nl*(1.-bk*.9)*cloud(vW.xz)+mix(uAmb0*.72,uAmb1*1.04,N.y*.5+.5);vec3 c=a*L;
  if(vC.a>.25&&vC.a<.75){float f=.02+.98*pow(1.-max(dot(-v,N),0.),5.);vec2 w=vec2(texture2D(uNoise,vW.xz*.19+uTime*.03).r,texture2D(uNoise,vW.xz*.23-uTime*.025).g)-.5;vec3 r=reflect(v,normalize(vec3(w.x*.25,1.,w.y*.25)));r.y=abs(r.y);c=mix(c,skyTex(normalize(r),2.5),f);}
  gl_FragColor=vec4(fin(air(c,v,D)*uOut),1.);}`;
/* sand: pale and dry, darker where the waves reach, roots and dry leaves under the trees */
const LAND_V=`attribute float aD;varying vec3 vW,vN;varying float vD;void main(){vW=position;vN=normal;vD=aD;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
const LAND_F=AIRC+/* glsl */`varying vec3 vW,vN;varying float vD;uniform sampler2D uSand;uniform float uSeaY;
void main(){vec3 v=vW-cameraPosition;float D=length(v);v/=D;vec2 p=vW.xz;float n1=texture2D(uNoise,p*.021).r,n2=texture2D(uNoise,p*.11).g,n3=texture2D(uNoise,p*.47).b;
  vec3 s=texture2D(uSand,p*.13).rgb;s=mix(vec3(dot(s,vec3(.33))),s,.75)*vec3(1.32,1.22,1.10)*mix(.88,1.08,n2);
  float tr=vD+(n1-.5)*9.+(n2-.5)*5.;float veg=smoothstep(-13.5,-18.,tr);s=mix(s,mix(vec3(.13,.105,.060),vec3(.050,.070,.022),smoothstep(.40,.62,n2*.6+n3*.4))*mix(.7,1.2,n3),veg);
  float wl=.35*sin(uTime*.55+n1*9.)+.5*(n2-.5),h=vW.y-uSeaY-wl*.06;float wet=smoothstep(.34,.10,h);s*=mix(vec3(1.),vec3(.66,.63,.58),wet);
  s*=1.-.10*smoothstep(.52,.60,n3)*(1.-veg);
  float sh=shw(vW)*cloud(p);vec3 N=normalize(vN);vec3 L=uSunC*max(dot(N,uSun),0.)*sh+mix(uAmb0,uAmb1,.95)*mix(1.,.62,smoothstep(-10.,-20.,vD));vec3 c=s*L;
  float fm=smoothstep(.075,.0,abs(h-.02-.05*(n3-.5)))*smoothstep(.34,.60,n2+.25*n3);c=mix(c,(uSunC*.55*sh+uAmb1)*.86,fm*.8);
  gl_FragColor=vec4(fin(air(c,v,D)*uOut),1.);}`;
/* the other trees: one skin over all the crowns */
const CAN_V=`varying vec3 vW;varying vec2 vU;void main(){vW=position;vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
const CAN_F=AIRC+/* glsl */`varying vec3 vW;varying vec2 vU;uniform sampler2D uMap,uNrm;uniform float uGy;
void main(){vec3 v=vW-cameraPosition;float D=length(v);v/=D;vec3 t=texture2D(uMap,vU).rgb,q=texture2D(uNrm,vU).rgb;vec3 gn=normalize(cross(dFdx(vW),dFdy(vW)));float st=smoothstep(.62,.30,abs(gn.y));{vec2 u=vec2(.40+.2*abs(fract((vW.x*.8+vW.z*.6)/110.)*2.-1.),.42+.16*abs(fract((vW.y+vW.x*.13)/22.)*2.-1.));t=mix(t,texture2D(uMap,u).rgb,st);q=mix(q,texture2D(uNrm,u).rgb,st*.8);}
  vec2 m=q.xy*2.-1.;vec3 N=normalize(vec3(m.x*1.35,sqrt(max(1.-dot(m,m),.05)),m.y*1.35));
  float a=texture2D(uNoise,vW.xz*.9+vW.y*.21).r,b=texture2D(uNoise,vW.xz*2.3-vW.y*.4).g;t*=mix(1.,.55+.95*a*.6+.95*b*.4,smoothstep(260.,60.,D));
  float d=dot(N,uSun),back=pow(max(dot(v,uSun),0.),3.);vec3 L=uSunC*(clamp(d*.85+.15,0.,1.)*mix(.45,1.,q.b)+back*.25)*cloud(vW.xz)+mix(uAmb0*.55,uAmb1,N.y*.5+.5)*mix(.35,1.05,q.b);vec3 c=t*L*1.18*mix(.16,1.,smoothstep(.2,4.6,vW.y-uGy))+uSunC*pow(max(dot(normalize(uSun-v),N),0.),18.)*.022*q.b;
  gl_FragColor=vec4(fin(air(c,v,D)*uOut),1.);}`;
/* coconut palms: one shape, many places. iP: x, z, height, lean; iQ: direction of the lean, size, turn, tint. aT: how far up the trunk, aF: along the leaf (0 = no leaf), which side */
const PALM_V=/* glsl */`attribute vec4 iP,iQ;attribute float aT;attribute vec3 aF;attribute vec4 aC;varying vec3 vW,vN,vC;varying vec2 vF;varying float vA;uniform float uTime,uGy;
void main(){float cr=cos(iQ.z),sr=sin(iQ.z);mat3 Y=mat3(cr,0.,sr,0.,1.,0.,-sr,0.,cr);vec3 p=Y*position,n=Y*normal;float h=iP.z,l=iP.w;vec2 d=vec2(cos(iQ.x),sin(iQ.x));
  float sw=sin(uTime*.9+iP.x*.3+iP.y*.2)*.014+sin(uTime*1.9+iP.x)*.006;float t=aT;vec3 b=vec3(iP.x,uGy,iP.y);vec2 o=d*(l*h*.62*t*t*(1.6-.6*t))+vec2(.7,.4)*sw*h*t*t;b.xz+=o;b.y+=h*t*(1.-.20*l*t);
  if(t>.999){p*=iQ.y;p.xz+=d*p.y*-.25*l;p+=normalize(vec3(p.x,.001,p.z))*0.;float q=aF.x;p.y+=sin(uTime*1.5+q*3.+iQ.z*5.+position.x*2.)*.07*q*q;}else p.xz*=mix(1.,.6,t);
  vec3 w=b+p;vW=w;vN=n;vC=aC.rgb*mix(vec3(.80,.86,.8),vec3(1.16,1.10,.95),iQ.w);vF=aF.xy;vA=aC.a;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const PALM_F=AIRC+/* glsl */`varying vec3 vW,vN,vC;varying vec2 vF;varying float vA;uniform sampler2D uMap;
void main(){vec3 v=vW-cameraPosition;float D=length(v);v/=D;vec3 N=normalize(vN);if(dot(N,v)>0.)N=-N;vec3 a=vC*vC;
  if(vF.x>0.){vec2 u=vec2(vF.x,.5+.5*vF.y);float l=log2(max(length(fwidth(u)*vec2(512.,192.)),1.));vec4 t=texture2D(uMap,u);if(t.a<mix(.46,.17,clamp(l/3.2,0.,1.)))discard;a*=t.rgb*t.rgb;}
  float d=dot(N,uSun);vec3 L=uSunC*(max(d,0.)*.95+max(-d,0.)*.48*step(.001,vF.x))*cloud(vW.xz)*mix(.55,1.,vA)+mix(uAmb0*.6,uAmb1,N.y*.5+.5)*vA;vec3 c=a*L+uSunC*pow(max(dot(normalize(uSun-v),N),0.),22.)*.05*step(.001,vF.x);
  gl_FragColor=vec4(fin(air(c,v,D)*uOut),1.);}`;

/* white terns that circle over the lagoon: mostly gliding, now and then a few beats. iA: middle x z, width of the circle, height; iB: speed, start, size, how flat the circle is */
const BIRD_V=/* glsl */`attribute vec4 iA,iB;attribute float aK;varying vec3 vW,vN;varying float vK;uniform float uTime;
void main(){float a=uTime*iB.x/iA.z+iB.y*6.2832;vec2 c=iA.xy+vec2(sin(uTime*.021+iB.y*19.),cos(uTime*.017+iB.y*23.))*16.;vec2 q=c+iA.z*vec2(cos(a),sin(a)*iB.w),d=normalize(vec2(-sin(a),cos(a)*iB.w)*sign(iB.x));
  float beat=smoothstep(.25,.75,sin(uTime*.31+iB.y*41.)),f=sin(uTime*11.+iB.y*77.)*beat;vec3 p=position*iB.z;float w=abs(position.z);p.y+=w*iB.z*(.16+.55*f)+max(w-.28,0.)*iB.z*(-.30+.5*f);
  float ro=.38*sign(iB.x);p.yz=mat2(cos(ro),sin(ro),-sin(ro),cos(ro))*p.yz;vec3 n=normalize(vec3(0.,1.,-sign(position.z)*(.16+.55*f)));vec3 b=vec3(q.x,iA.w+2.2*sin(uTime*.19+iB.y*9.),q.y);
  vW=b+vec3(d.x*p.x-d.y*p.z,p.y,d.y*p.x+d.x*p.z);vN=vec3(d.x*n.x-d.y*n.z,n.y,d.y*n.x+d.x*n.z);vK=aK;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
const BIRD_F=AIRC+/* glsl */`varying vec3 vW,vN;varying float vK;void main(){vec3 v=vW-cameraPosition;float D=length(v);v/=D;vec3 N=normalize(vN);float top=step(dot(N,v),0.);if(top<.5)N=-N;
  vec3 a=mix(vec3(.80,.81,.82),vec3(.34,.35,.37),vK*.8);vec3 c=a*(uSunC*(max(dot(N,uSun),0.)+.35*(1.-top)*max(-dot(N,uSun),0.))+mix(uAmb0*1.3,uAmb1,N.y*.5+.5));gl_FragColor=vec4(fin(air(c,v,D)*uOut),1.);}`;
function birdGeo(){const p=[],k=[],ix=[];const P=(x,y,z,t)=>{p.push(x,y,z);k.push(t);return p.length/3-1};const n=P(.25,0,0,.1),l=P(.02,0,-.055,0),r=P(.02,0,.055,0),t=P(-.30,0,0,.3),u=P(0,.05,0,0);ix.push(n,u,l,n,r,u,l,u,t,u,r,t);
  for(const s of[-1,1]){const a=P(.10,.02,s*.03,0),b=P(-.06,.02,s*.03,0),c=P(.16,.02,s*.28,0),d=P(-.01,.02,s*.28,.1),e=P(-.02,.02,s*.60,1);ix.push(a,c,b,b,c,d,c,e,d)}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aK',new THREE.Float32BufferAttribute(k,1));g.setIndex(ix);return g}

/* a small builder for plain shapes */
const B=()=>{const p=[],n=[],u=[],c=[],ix=[];const q=c=>c.map(v=>Math.sqrt(Math.max(v,0)));
  const o={p,ix,tri(a,b,d,col,k=0,uv){const i=p.length/3,e=[0,1,2].map(j=>b[j]-a[j]),f=[0,1,2].map(j=>d[j]-a[j]);let m=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];const l=Math.hypot(...m)||1;m=m.map(v=>v/l);[a,b,d].forEach((w,j)=>{p.push(...w);n.push(...m);u.push(...(uv?uv[j]:[0,0]));c.push(...q(col),k)});ix.push(i,i+1,i+2)},
    quad(a,b,d,e,col,k=0,uv){o.tri(a,b,d,col,k,uv&&[uv[0],uv[1],uv[2]]);o.tri(a,d,e,col,k,uv&&[uv[0],uv[2],uv[3]])},
    /* block between two corners, x y z in metres; no: faces to leave out */
    box(x0,x1,y0,y1,z0,z1,col,no=''){const A=(x,y,z)=>[x,y,z];if(!no.includes('t'))o.quad(A(x0,y1,z1),A(x1,y1,z1),A(x1,y1,z0),A(x0,y1,z0),col);if(!no.includes('b'))o.quad(A(x0,y0,z0),A(x1,y0,z0),A(x1,y0,z1),A(x0,y0,z1),col);o.quad(A(x0,y0,z1),A(x1,y0,z1),A(x1,y1,z1),A(x0,y1,z1),col);o.quad(A(x1,y0,z0),A(x0,y0,z0),A(x0,y1,z0),A(x1,y1,z0),col);o.quad(A(x1,y0,z1),A(x1,y0,z0),A(x1,y1,z0),A(x1,y1,z1),col);o.quad(A(x0,y0,z0),A(x0,y0,z1),A(x0,y1,z1),A(x0,y1,z0),col)},
    /* thatched roof with four slopes: half sizes, height of the edge and of the ridge, half length of the ridge (along x) */
    hip(cx,cz,a,b,y0,y1,r,col=[1,1,1]){const sl=Math.hypot(b,y1-y0),se=Math.hypot(a-r,y1-y0),E=[[cx-a,y0,cz-b],[cx+a,y0,cz-b],[cx+a,y0,cz+b],[cx-a,y0,cz+b]],P=[cx-r,y1,cz],Q=[cx+r,y1,cz];
      o.quad(E[3],E[2],Q,P,col,1,[[0,sl],[2*a,sl],[a+r,0],[a-r,0]]);o.quad(E[1],E[0],P,Q,col,1,[[0,sl],[2*a,sl],[a+r,0],[a-r,0]]);o.tri(E[2],E[1],Q,col,1,[[0,se],[2*b,se],[b,0]]);o.tri(E[0],E[3],P,col,1,[[0,se],[2*b,se],[b,0]]);
      for(let i=0;i<4;i++){const m=E[i],w=E[(i+1)%4];o.quad([w[0],w[1],w[2]],[m[0],m[1],m[2]],[m[0],m[1]-.30,m[2]],[w[0],w[1]-.30,w[2]],[.62,.6,.56],1,[[0,0],[3,0],[3,.5],[0,.5]])}},
    cone(cx,cz,r,y0,y1,n=14,col=[1,1,1]){const s=Math.hypot(r,y1-y0);for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832;o.tri([cx+Math.cos(b)*r,y0,cz+Math.sin(b)*r],[cx+Math.cos(a)*r,y0,cz+Math.sin(a)*r],[cx,y1,cz],col,1,[[i*.9,s],[(i+1)*.9,s],[(i+.5)*.9,0]])}},
    disc(cx,cz,r,y,col,n=24){for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832;o.tri([cx+Math.cos(b)*r,y,cz+Math.sin(b)*r],[cx+Math.cos(a)*r,y,cz+Math.sin(a)*r],[cx,y,cz],col)}},
    geo(){const g=new THREE.BufferGeometry(),f=(a,k)=>new THREE.Float32BufferAttribute(a,k);g.setAttribute('position',f(p,3));g.setAttribute('normal',f(n,3));g.setAttribute('uv',f(u,2));g.setAttribute('aC',f(c,4));g.setIndex(ix);return g}};return o};
const WOOD=[.235,.130,.078],DECK=[.155,.092,.060],DARK=[.030,.026,.024],WHITE=[.66,.64,.60],POST=[.40,.37,.31],GREY=[.52,.49,.45];
/* a villa for the far jetties: the same roof, plain walls */
function farVilla(S){const b=B(),W=(x,y,z)=>[x*S,z*S,-y*S];const box=(x0,x1,y0,y1,z0,z1,c,no)=>b.box(x0*S,x1*S,z0*S,z1*S,-y1*S,-y0*S,c,no);
  for(const q of ROOF){const [dx,dy]=q.d,e=.01,x=q.p[0][0]-dx*.3,y=q.p[0][1]-dy*.3,g=(q.z(x,y)-q.z(x+dx*e,y+dy*e))/e,L=Math.hypot(1,g);const T=THREE.ShapeUtils.triangulateShape(q.p.map(p=>new THREE.Vector2(...p)),[]),uv=p=>[(dx?p[1]:p[0])*S/1.15,-(dx?p[0]*dx:p[1]*dy)*L*S*-1];
    for(const t of T){const v=t.map(i=>W(...q.p[i],q.z(...q.p[i])+.05)),u=t.map(i=>uv(q.p[i]));const nx=(v[1][1]-v[0][1])*(v[2][2]-v[0][2])-(v[1][2]-v[0][2])*(v[2][1]-v[0][1]),ny=(v[1][2]-v[0][2])*(v[2][0]-v[0][0])-(v[1][0]-v[0][0])*(v[2][2]-v[0][2]);if(ny>0)b.tri(v[0],v[1],v[2],[1,1,1],1,u);else b.tri(v[0],v[2],v[1],[1,1,1],1,[u[0],u[2],u[1]])}}
  const fr=(a,c,z0,z1,o)=>{const d=.24;b.quad(W(...a,z0+.05),W(...c,z1+.05),W(c[0]+o[0]*.1,c[1]+o[1]*.1,z1-d),W(a[0]+o[0]*.1,a[1]+o[1]*.1,z0-d),[.66,.64,.60],1,[[0,0],[4,0],[4,.5],[0,.5]])};
  fr([-2.42,-1.0],[-2.42,7.75],1.64,1.64,[-1,0]);fr([2.42,2.47],[2.42,7.75],1.985,1.985,[1,0]);fr([-2.42,-1.05],[.86,-1.05],1.55,1.55,[0,-1]);fr([4.64,-1.98],[4.64,3.1],1.5,1.5,[1,0]);fr([-2.42,7.75],[.15,7.75],1.64,4.6,[0,1]);fr([2.42,7.75],[.15,7.75],1.985,4.6,[0,1]);fr([0,-1.98],[2.32,-1.98],1.5,3.95,[0,-1]);fr([4.64,-1.98],[2.32,-1.98],1.5,3.95,[0,-1]);fr([4.64,3.1],[2.32,3.1],1.5,3.95,[0,1]);
  box(-1.86,2.1,.36,5.1,-.3,2.1,WOOD,'t');box(-1.86,-.8,-1.1,.36,-.3,1.75,WOOD,'t');box(.94,3.76,-1.36,2.4,-.3,1.9,WOOD,'t');box(-.3,.6,5.06,5.13,0,1.7,DARK,'b');box(-1.6,1.9,5.08,5.12,.1,1.8,[.16,.15,.14],'b');
  b.tri(W(-2.2,5.12,1.7),W(2.3,5.12,1.9),W(.15,5.12,4.4),WHITE);b.tri(W(.94,-1.38,1.8),W(3.7,-1.38,1.8),W(2.32,-1.38,3.6),WHITE);b.tri(W(3.7,2.42,1.8),W(.98,2.42,1.8),W(2.32,2.42,3.6),WHITE);
  box(-2.38,4.98,2.42,7.28,-.16,0,DECK);box(-.8,.92,-1.4,.36,-.16,0,DECK);box(-.52,.64,-5.9,-1.4,-.14,0,GREY);
  for(const [x0,x1,y0,y1] of[[-2.38,2.3,7.2,7.26],[4.9,4.96,2.5,7.26],[-2.38,-2.32,5.2,7.26]]){box(x0,x1,y0,y1,.66,.73,WOOD);box(x0,x1,y0,y1,.30,.35,WOOD)}box(4.90,4.95,2.5,5.6,0,1.25,WOOD);box(3.1,3.7,3.4,4.8,.12,.28,WHITE);box(4.1,4.68,3.4,4.8,.12,.28,WHITE);box(-2.25,-1.15,5.3,6.8,.1,.42,[.30,.36,.48]);
  for(const x of[-2.1,.1,2.3,4.7])for(const y of[7.05,4.6,2.0,-.9])if(!(x<-2&&y<0))box(x-.07,x+.07,y-.07,y+.07,-2.9,-.16,POST,'tb');box(-.1,.02,-4.1,-4.0,-2.9,-.14,POST,'tb');return b.geo()}
/* wooden jetty along a line of points */
function jettyGeo(L,w,y,S){const b=B(),T=[],N=[];for(let i=0;i<L.length;i++){const a=L[Math.max(0,i-1)],c=L[Math.min(L.length-1,i+1)],l=Math.hypot(c[0]-a[0],c[1]-a[1]);N.push([-(c[1]-a[1])/l,(c[0]-a[0])/l])}
  let s=0;const at=(i,o,h)=>[L[i][0]+N[i][0]*o,y(i)+h,L[i][1]+N[i][1]*o];for(let i=0;i+1<L.length;i++){const d=Math.hypot(L[i+1][0]-L[i][0],L[i+1][1]-L[i][1]),t=.92+.16*R(),c=GREY.map(v=>v*1.12*t);b.quad(at(i,-w,0),at(i,w,0),at(i+1,w,0),at(i+1,-w,0),c);for(const e of[-1,1]){const A=at(i,e*w,0),C=at(i+1,e*w,0),D=at(i+1,e*w,-.24),E=at(i,e*w,-.24);e<0?b.quad(A,C,D,E,[.30,.28,.25]):b.quad(C,A,E,D,[.30,.28,.25])}s+=d;if(s>3){s=0;for(const e of[-1,1]){const q=at(i,e*(w-.12),0);b.box(q[0]-.1,q[0]+.1,-4.2,q[1]-.2,q[2]-.1,q[2]+.1,POST,'tb')}}}return b.geo()}
function dhoni(){ // the wooden boat of the Maldives, with a high bow
  const b=B(),L=[];const n=14;for(let i=0;i<=n;i++){const t=i/n,x=-7+14*t,w=1.75*Math.pow(Math.sin(Math.PI*Math.min(1,.16+t*.84)),.62)*(t>.98?0:1),h=.95+1.9*Math.pow(Math.max(0,t-.62)/.38,2.4)+.35*Math.pow(Math.max(0,.2-t)/.2,2);L.push([x,w,h])}
  const H=[.62,.66,.66],K=[.055,.16,.19];for(let i=0;i<n;i++){const [x,w,h]=L[i],[X,W_,H_]=L[i+1];for(const s of[-1,1]){const A=[x,-.5,s*w*.55],C=[X,-.5,s*W_*.55],D=[X,H_*.55,s*W_*.98],E=[x,h*.55,s*w*.98],F=[X,H_,s*W_],G=[x,h,s*w];if(s>0){b.quad(A,C,D,E,K);b.quad(E,D,F,G,H)}else{b.quad(C,A,E,D,K);b.quad(D,E,G,F,H)}}if(i>0&&i<n-1)b.quad([x,.62,-w],[x,.62,w],[X,.62,W_],[X,.62,-W_],[.34,.20,.11])}
  b.box(-5.2,2.6,2.55,2.72,-1.75,1.75,[.72,.72,.69]);for(const x of[-5,-2.4,0,2.4])for(const z of[-1.6,1.6])b.box(x-.05,x+.05,.6,2.55,z-.05,z+.05,[.6,.6,.58],'tb');b.box(-5.,-3.2,.6,2.5,-1.2,1.2,[.60,.58,.54]);b.box(-2.8,2.2,.62,1.05,-1.5,-1.0,[.10,.28,.36]);b.box(-2.8,2.2,.62,1.05,1.0,1.5,[.10,.28,.36]);return b.geo()}
function speedboat(){const b=B(),n=12,L=[];for(let i=0;i<=n;i++){const t=i/n;L.push([-4.6+9.6*t,1.42*Math.pow(1-Math.pow(Math.max(0,t-.30)/.70,2.3),.8),.78+.42*t*t])}const H=[.78,.78,.77],K=[.045,.10,.20];
  for(let i=0;i<n;i++){const [x,w,h]=L[i],[X,W_,H_]=L[i+1];for(const s of[-1,1]){const A=[x,-.35,s*w*.5],C=[X,-.35+.5*Math.pow(i/n,3),s*W_*.5],E=[x,h*.42,s*w*.96],D=[X,H_*.42,s*W_*.96],G=[x,h,s*w],F=[X,H_,s*W_];if(s>0){b.quad(A,C,D,E,K);b.quad(E,D,F,G,H)}else{b.quad(C,A,E,D,K);b.quad(D,E,G,F,H)}}const k=i>6?0:-.32;b.quad([x,h+k,-w*.92],[x,h+k,w*.92],[X,H_+(i>5?0:-.32),W_*.92],[X,H_+(i>5?0:-.32),-W_*.92],i>6?H:[.42,.36,.28])}
  b.box(-1.6,2.,2.25,2.36,-1.15,1.15,[.80,.80,.78]);for(const x of[-1.5,1.8])for(const z of[-1.05,1.05])b.box(x-.04,x+.04,.7,2.25,z-.04,z+.04,[.5,.5,.5],'tb');b.box(-3.9,-.2,.5,.95,-1.1,-.55,[.70,.68,.62]);b.box(-3.9,-.2,.5,.95,.55,1.1,[.70,.68,.62]);b.box(.6,1.5,.5,1.35,-.8,.8,[.72,.72,.70]);for(const z of[-.55,.55])b.box(-5.25,-4.6,-.1,1.25,z-.22,z+.22,DARK);return b.geo()}
function palmGeo(low){ // a bare trunk and a crown of long leaves, each one a thin roof shape that hangs down at the end
  const p=[],n=[],t=[],f=[],c=[],ix=[];const sd=low?4:5,sg=low?3:5;for(let i=0;i<=sg;i++)for(let j=0;j<=sd;j++){const a=j/sd*6.2832,r=.155;p.push(Math.cos(a)*r*(i===0?1.5:1),0,Math.sin(a)*r*(i===0?1.5:1));n.push(Math.cos(a),0,Math.sin(a));t.push(Math.min(.998,i/sg));f.push(0,0,0);c.push(.60,.545,.475,.55+.4*(1-i/sg))}
  for(let i=0;i<sg;i++)for(let j=0;j<sd;j++){const a=i*(sd+1)+j,b=a+sd+1;ix.push(a,b,a+1,a+1,b,b+1)}
  const N=low?12:17,K=low?3:4;for(let q=0;q<N;q++){const u=q/(N-1),ph=q*2.39996+.3*R(),el=1.18-1.75*Math.pow(u,.85)+.12*(R()-.5),L=2.75+1.15*Math.sin(Math.PI*Math.min(1,.28+u*.72))+.35*R(),dr=.30+.20*u,old=u>.86,tw=(R()-.5)*.5;
    const C=old?[1.34,1.04,1.25]:[.78+.20*u+.10*R(),.82+.08*u+.08*R(),.80+.15*R()],cp=Math.cos(ph),sp=Math.sin(ph);const i0=p.length/3;
    for(let k=0;k<=K;k++){const s=k/K,l=s*L;let a=el-dr*2.0*s*s*(1.1+.5*u);const r=Math.cos(el)*l*(1-.10*s)+.06,y=Math.sin(el)*l-dr*l*l*.34*(1+.4*u)+.10;const w=.80*(1-.22*s),dp=.30+.42*s;
      const x=cp*r,z=sp*r,tx=-sp,tz=cp;const lx=Math.cos(a)*cp,ly=Math.sin(a),lz=Math.cos(a)*sp,ux=-Math.sin(a)*cp,uy=Math.cos(a),uz=-Math.sin(a)*sp;
      for(const e of[-1,0,1]){const cw=Math.cos(dp),sw=Math.sin(dp);p.push(x+tx*w*e*cw-ux*w*Math.abs(e)*sw,y-uy*w*Math.abs(e)*sw,z+tz*w*e*cw-uz*w*Math.abs(e)*sw);const k2=e*.55+tw*.2;let nx=ux+tx*k2,ny=uy,nz=uz+tz*k2;const m=Math.hypot(nx,ny,nz);n.push(nx/m,ny/m,nz/m);t.push(1);f.push(.02+s*.98,e,1);const ao=Math.min(1,.42+.62*s+.22*(1-u)),tip=s*s*.08;c.push(C[0]+tip,C[1]+tip*.5,C[2],ao)}}
    for(let k=0;k<K;k++){const a=i0+k*3;ix.push(a,a+1,a+3,a+1,a+4,a+3,a+1,a+2,a+4,a+2,a+5,a+4)}}
  const g=new THREE.InstancedBufferGeometry(),F=(a,k)=>new THREE.Float32BufferAttribute(a,k);g.setAttribute('position',F(p,3));g.setAttribute('normal',F(n,3));g.setAttribute('aT',F(t,1));g.setAttribute('aF',F(f,3));g.setAttribute('aC',F(c,4));g.setIndex(ix);return g}

export async function makeAir({scene,renderer,S,SEA,G,TEX,bytes,pick,H,low,yc}){
  const u=await bytes('air.bin'),root=new THREE.Group(),isle=new THREE.Group(),far=[new THREE.Group(),new THREE.Group()];root.add(isle,...far);scene.add(root);const palms=new THREE.Scene();
  const U=o=>({...pick(),uNoise:G.uNoise,uMask2:G.uMask2,uMask2M:G.uMask2M,uNs:G.uNs,...o});
  const mat=new THREE.ShaderMaterial({uniforms:U({uMap:{value:TEX.thatchcard_a}}),vertexShader:VS,fragmentShader:FS,side:THREE.DoubleSide});
  const put=(g,o,to=isle,m=mat)=>{const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.renderOrder=6;Object.assign(q.userData,{nomask:true,air:true},o);to.add(q);return q};
  const LY=SEA+1.9;                                                           // the ground on the island
  /* land */
  {const L=H.land,n=L.w*L.h,D=u.subarray(H.can.w*H.can.h),p=new Float32Array(n*3),d=new Float32Array(n),ix=[];
   const hy=v=>v>0?SEA-v*.10:-v<16?SEA+(-v)*.088+.25*Math.exp(-Math.pow((-v-13)/3,2)):SEA+1.42+Math.min(.5,(-v-16)*.05);
   for(let j=0;j<L.h;j++)for(let i=0;i<L.w;i++){const k=j*L.w+i,v=(D[k]-128)/2;d[k]=v;p[k*3]=L.x+i*L.s;p[k*3+1]=hy(v);p[k*3+2]=L.z+j*L.s}
   for(let j=0;j+1<L.h;j++)for(let i=0;i+1<L.w;i++){const a=j*L.w+i;if(Math.min(d[a],d[a+1],d[a+L.w],d[a+L.w+1])>3)continue;ix.push(a,a+L.w,a+1,a+1,a+L.w,a+L.w+1)}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('aD',new THREE.BufferAttribute(d,1));g.setIndex(ix);g.computeVertexNormals();
   put(g,{nocast:true},isle,new THREE.ShaderMaterial({uniforms:U({uSand:G.uSand,uSeaY:{value:SEA}}),vertexShader:LAND_V,fragmentShader:LAND_F}))}
  /* the crowns of the other trees */
  {const C=H.can,n=C.w*C.h,p=new Float32Array(n*3),t=new Float32Array(n*2),ix=[];for(let j=0;j<C.h;j++)for(let i=0;i<C.w;i++){const k=j*C.w+i;p[k*3]=C.x+(i+.5)*C.s;p[k*3+1]=LY-.5+u[k]*.05*1.12;p[k*3+2]=C.z+(j+.5)*C.s;t[k*2]=(i+.5)/C.w*C.u[0];t[k*2+1]=(j+.5)/C.h*C.u[1]}
   for(let j=0;j+1<C.h;j++)for(let i=0;i+1<C.w;i++){const a=j*C.w+i,z=[a,a+1,a+C.w,a+C.w+1].map(k=>u[k]);if(Math.max(...z)<6)continue;if(Math.abs(u[a]-u[a+C.w+1])<Math.abs(u[a+1]-u[a+C.w]))ix.push(a,a+C.w,a+C.w+1,a,a+C.w+1,a+1);else ix.push(a,a+C.w,a+1,a+1,a+C.w,a+C.w+1)}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('uv',new THREE.BufferAttribute(t,2));g.setIndex(ix);
   put(g,null,isle,new THREE.ShaderMaterial({uniforms:U({uMap:{value:TEX.air_can_c},uNrm:{value:TEX.air_can_n},uGy:{value:LY-.35}}),vertexShader:CAN_V,fragmentShader:CAN_F,side:THREE.DoubleSide}))}
  /* palms */
  {const q=H.palms,keep=q.filter((_,i)=>i<H.nb?!low||i%4<3:low?i%4<1:i%5<2),g=palmGeo(low),a=new Float32Array(keep.length*4),b=new Float32Array(keep.length*4);keep.forEach(([x,z,h,l,az,sz,r,t],i)=>{a.set([x,z,h,l],i*4);b.set([az,sz,r,t],i*4)});g.setAttribute('iP',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('iQ',new THREE.InstancedBufferAttribute(b,4));g.instanceCount=keep.length;
   const pu=U({uGy:{value:LY-.35},uMap:{value:TEX.air_frond}});const o=put(g,{nocast:true},isle,new THREE.ShaderMaterial({uniforms:pu,vertexShader:PALM_V,fragmentShader:PALM_F,side:THREE.DoubleSide}));const ms=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:pu,vertexShader:PALM_V,fragmentShader:'varying vec2 vF;uniform sampler2D uMap;void main(){if(vF.x>0.&&texture2D(uMap,vec2(vF.x,.5+.5*vF.y)).a<.2)discard;gl_FragColor=vec4(0.,0.,0.,1.);}',side:THREE.DoubleSide,depthTest:false}));ms.frustumCulled=false;palms.add(ms)}
  /* houses on the beach: 0 small villa, 1 main house, 2 roofs between the trees. Front (x) to the sea */
  {const K=[B(),B(),B()],y=LY-.1;let b=K[0];b.box(-3.1,2.1,0,2.7,-2.5,2.5,[.60,.56,.48],'b');b.box(2.1,2.16,.1,2.2,-1.7,1.7,DARK);b.box(2.1,5.,0,.22,-2.6,2.6,DECK,'b');b.hip(-.1,0,4.3,3.7,2.5,5.9,1.5);b.box(3.1,4.7,.22,.5,-1.9,-1.2,WHITE);b.box(3.1,4.7,.22,.5,1.2,1.9,WHITE);
   b=K[1];b.hip(-3,0,8.5,6.5,3.1,9.4,3.4);b.hip(-4,-12.5,5.5,5.,2.8,6.8,1.5);b.hip(-4,12.5,5.5,5.,2.8,6.8,1.5);for(const z of[-5.6,0,5.6])for(const x of[-10.5,4.6])b.box(x-.2,x+.2,0,3.1,z-.2,z+.2,WOOD,'tb');b.box(-10,3.6,0,.3,-6,6,[.50,.45,.38],'b');b.box(-8.5,-.5,.3,2.9,-4.6,4.6,[.34,.28,.22],'t');b.box(-8,0,0,2.8,-16.4,-8.8,[.52,.48,.42],'t');b.box(-8,0,0,2.8,8.8,16.4,[.52,.48,.42],'t');
   b=K[2];b.hip(0,0,7.2,5.,2.9,7.4,2.6);b.box(-5.6,5.6,0,3,-3.6,3.6,[.52,.48,.42],'t');
   for(let k=0;k<3;k++){const L=H.huts.filter(h=>h[3]===k);const im=new THREE.InstancedMesh(K[k].geo(),mat,L.length),M=new THREE.Matrix4();L.forEach(([x,z,a],i)=>im.setMatrixAt(i,M.makeRotationY(-a).setPosition(x,y,z)));im.frustumCulled=false;im.renderOrder=6;im.userData={nomask:true,air:true};isle.add(im)}
   /* pool with its stone edge, sun shades and beds along the beach, the landing jetty */
   b=B();const [px,pz,pa]=H.pool,c=Math.cos(pa),s=Math.sin(pa),Wp=(u_,w)=>[px+u_*c-w*s,pz+u_*s+w*c];const ring=(ru,rw,h,col,k)=>{const n=32,P_=[];for(let i=0;i<n;i++){const a=i/n*6.2832,ca=Math.cos(a),sa=Math.sin(a),q=.45;P_.push(Wp(Math.sign(ca)*Math.pow(Math.abs(ca),q)*ru,Math.sign(sa)*Math.pow(Math.abs(sa),q)*rw))}const m=Wp(0,0);for(let i=0;i<n;i++){const A=P_[i],C=P_[(i+1)%n];b.tri([C[0],h,C[1]],[A[0],h,A[1]],[m[0],h,m[1]],col,k)}};
   ring(6.6,15.5,LY+.02,[.62,.57,.48],0);ring(4.3,12.8,LY+.06,[.10,.46,.52],.5);for(let i=-3;i<=3;i++)for(const e of[-5.4,5.4]){const q=Wp(e,i*3.6+(e>0?1:0));b.box(q[0]-.9,q[0]+.9,LY,LY+.32,q[1]-.35,q[1]+.35,WHITE,'b')}
   const sh=(x,z)=>{b.cone(x,z,1.5,LY+1.35,LY+2.35,9);b.box(x-.05,x+.05,LY-1,LY+1.6,z-.05,z+.05,WOOD,'tb')};for(const [x,z,a,k] of H.huts)if(k===0)for(const e of(low?[1.8]:[-3.2,2.6])){const X=x+Math.cos(a)*15-Math.sin(a)*e,Z=z+Math.sin(a)*15+Math.cos(a)*e;sh(X,Z);for(const f of[-1,1]){const qx=X-Math.sin(a)*f*1.05,qz=Z+Math.cos(a)*f*1.05;b.box(qx-.85,qx+.85,LY-.5,LY-.06,qz-.33,qz+.33,WHITE,'b')}}
   put(b.geo())}
  /* the long jetties, their villas and the round pavilion at the end */
  const V_=farVilla(S),J=H.jet,half=1.04;const villas=(L,i0,i1,gap,both,to)=>{const M=[];const at=i=>{const a=L[Math.max(0,i-2)],c=L[Math.min(L.length-1,i+2)];return[L[i][0],L[i][1],Math.atan2(c[1]-a[1],c[0]-a[0])]};let k=0;for(let i=i0;i<=i1;i+=gap,k++)for(const s of both){const [x,z,h]=at(Math.min(L.length-1,Math.round(i+(s<0?0:gap*.5)))),rot=s<0?-h:-h+Math.PI,nx=-Math.sin(h)*s,nz=Math.cos(h)*s;M.push(new THREE.Matrix4().makeRotationY(rot).setPosition(x+nx*6.02*S,0,z+nz*6.02*S))}
    const im=new THREE.InstancedMesh(V_,mat,M.length);M.forEach((m,i)=>im.setMatrixAt(i,m));im.frustumCulled=false;im.renderOrder=6;im.userData={nomask:true,air:true};to.add(im);return M.length};
  let count=0;const flat=()=>0;put(jettyGeo(J.east,half,flat,S),null,far[0]);put(jettyGeo(J.west2,half,i=>i<16?-.55*Math.pow(1-i/16,2):0,S),null,far[1]);put(jettyGeo(J.west,half,i=>{const n=J.west.length-1;return i>n-16?-.55*Math.pow(1-(n-i)/16,2):0},S),null,isle);
  count+=villas(J.east,30,J.east.length-22,14.2,[-1,1],far[0]);count+=villas(J.west2,46,J.west2.length-22,14.2,[-1,1],far[1]);
  for(const [L,to] of[[J.east,far[0]],[J.west2,far[1]]]){const e=L[L.length-1],b=B();b.disc(e[0],e[1],9.5,.02,GREY.map(v=>v*.95),30);for(let i=0;i<30;i++){const a=i/30*6.2832,c=(i+1)/30*6.2832,A=[e[0]+Math.cos(a)*9.5,.02,e[1]+Math.sin(a)*9.5],C=[e[0]+Math.cos(c)*9.5,.02,e[1]+Math.sin(c)*9.5];b.quad(A,C,[C[0],-.35,C[2]],[A[0],-.35,A[2]],[.3,.28,.25]);if(i%3===0)b.box(A[0]-.12,A[0]+.12,-4.2,-.3,A[2]-.12,A[2]+.12,POST,'tb')}b.cone(e[0],e[1],6.4,2.5,7.2,22);for(let i=0;i<8;i++){const a=i/8*6.2832,x=e[0]+Math.cos(a)*5.4,z=e[1]+Math.sin(a)*5.4;b.box(x-.12,x+.12,0,2.8,z-.12,z+.12,WOOD,'tb')}b.disc(e[0],e[1],1.9,1.1,[.35,.22,.13],16);put(b.geo(),null,to)}
  /* landing jetty with boats, one speedboat on its way */
  const A_=J.land;put(jettyGeo(A_,1.5,i=>i<10?-.5*(1-i/10):0,S));const bo=(g,x,z,a,to=isle)=>{const m=put(g,null,to);m.position.set(x,SEA,z);m.rotation.y=-a;return m};const D=dhoni(),F=speedboat(),e=A_[A_.length-1],h=Math.atan2(e[1]-A_[0][1],e[0]-A_[0][0]),nx=-Math.sin(h),nz=Math.cos(h);
  const moor=[bo(D,e[0]-Math.cos(h)*8+nx*4.6,e[1]-Math.sin(h)*8+nz*4.6,h),bo(F,e[0]-Math.cos(h)*7-nx*4.2,e[1]-Math.sin(h)*7-nz*4.2,h),bo(F,e[0]-Math.cos(h)*19-nx*4.2,e[1]-Math.sin(h)*19-nz*4.2,h+Math.PI),bo(D,-96,196,.5)];
  const run=put(F,{nocast:true,on:false},root),RUN=[[-560,-330],[470,-395]],rl=Math.hypot(RUN[1][0]-RUN[0][0],RUN[1][1]-RUN[0][1]),ra=Math.atan2(RUN[1][1]-RUN[0][1],RUN[1][0]-RUN[0][0]);
  {const g=birdGeo(),n=low?9:16,a=new Float32Array(n*4),b=new Float32Array(n*4);for(let i=0;i<n;i++){const c=[[6,-34],[-34,30],[52,46],[-150,40]][i%4];a.set([c[0]+(R()-.5)*26,c[1]+(R()-.5)*26,13+R()*16,(i%4<1?9:13)+R()*13],i*4);b.set([(6.5+R()*2.5)*(R()<.5?-1:1),R(),1.0+R()*.35,.55+R()*.4],i*4)}
   g.setAttribute('iA',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('iB',new THREE.InstancedBufferAttribute(b,4));g.instanceCount=n;const q=put(g,{nocast:true},root,new THREE.ShaderMaterial({uniforms:U({}),vertexShader:BIRD_V,fragmentShader:BIRD_F,side:THREE.DoubleSide}));root.userData.birds=q}
  root.updateMatrixWorld(true);const Fr=new THREE.Frustum(),PM=new THREE.Matrix4(),sph=[[isle,new THREE.Sphere(new THREE.Vector3(-262,2,118),196)],[far[0],new THREE.Sphere(new THREE.Vector3(128,0,104),138)],[far[1],new THREE.Sphere(new THREE.Vector3(-470,0,242),135)]];
  return{root,isle,far,count,palms,
    cull(cam,inside,dive){Fr.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));for(const [g,s] of sph)g.visible=!inside&&!dive&&Fr.intersectsSphere(s);root.userData.birds.visible=!inside&&!dive;run.visible=!inside&&!dive&&!!run.userData.on},
    step(t,height){for(let i=0;i<moor.length;i++){const m=moor[i];m.position.y=SEA+.05*Math.sin(t*.9+i*2);m.rotation.x=.022*Math.sin(t*.8+i);m.rotation.z=.012*Math.sin(t*.6+i*3);m.updateMatrix();m.updateMatrixWorld(true)}
      const k=(t*13.5+380)%(rl+700)-350,on=k>-10&&k<rl+10&&height>6;run.userData.on=on;const x=RUN[0][0]+Math.cos(ra)*k,z=RUN[0][1]+Math.sin(ra)*k;if(on){run.position.set(x,SEA+.18+.06*Math.sin(t*3),z);run.rotation.set(0,-ra,.055,'YXZ');run.updateMatrix();run.updateMatrixWorld(true)}G.uWake.value.set(x,z,ra,height>6&&k>-300&&k<rl+350?1:0)}}}
