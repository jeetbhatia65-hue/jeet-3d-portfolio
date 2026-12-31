// One small shader draws nearly everything: the light is already baked, the shader adds relief, shine and reflections.
export const COMMON=/* glsl */`
uniform float uEV,uLin,uTime;uniform vec2 uRes;uniform vec3 uWB;
float hsh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 ton(vec3 c){ // exposure, filmic curve, sRGB, a trace of grain against banding
  vec2 q=gl_FragCoord.xy/uRes-.5;c=max(c*uWB*uEV*(1.-dot(q,q)*.26),0.);
  vec3 a=c*(2.51*c+.05)/(c*(2.30*c+.62)+.16);float l=max(dot(c,vec3(.2126,.7152,.0722)),1e-5),t=l*(2.51*l+.05)/(l*(2.30*l+.62)+.16);
  c=clamp(mix(a,c/l*t,.34),0.,1.);c=mix(c,c*c*(3.-2.*c),.14);
  c=mix(12.92*c,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));
  return c+(hsh(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.0095;}
vec3 fin(vec3 c){return uLin>.5?min(max(c,0.),vec3(24.)):ton(c);}
`;
export const VERT=/* glsl */`
attribute vec2 oct;attribute vec2 uv1;attribute vec4 col;
uniform vec3 uLo,uUv;uniform float uRg;
varying vec3 vWP,vN;varying vec2 vUv,vUv1;varying vec4 vC;
#ifdef PLANAR
uniform mat4 uPM;varying vec4 vPl;
#endif
#ifdef SWAY
uniform float uTime;
#endif
vec3 dec(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));float t=max(-n.z,0.);n.x+=n.x>=0.?-t:t;n.y+=n.y>=0.?-t:t;return normalize(n);}
void main(){
  vec3 p=uLo+position*uRg;
  vec4 w=modelMatrix*vec4(p,1.);
  #ifdef SWAY
  float s=sin(uTime*.9+w.x*3.1+w.z*2.3)*.5+sin(uTime*1.7+w.x*5.3)*.25;w.xz+=s*.006*SWAY*max(w.y-.35,0.);
  #endif
  vWP=w.xyz;vN=mat3(modelMatrix)*dec(oct);vUv=uUv.xy+uv*uUv.z;vUv1=uv1;
  vec3 t=col.rgb*1.33333;vC=vec4(mix(t/12.92,pow((t+.055)/1.055,vec3(2.4)),step(.04045,t)),col.a*2.);
  #ifdef PLANAR
  vPl=uPM*w;
  #endif
  gl_Position=projectionMatrix*viewMatrix*w;}`;
export const FRAG=COMMON+/* glsl */`
varying vec3 vWP,vN;varying vec2 vUv,vUv1;varying vec4 vC;
uniform vec3 uSun,uSunC,uDK,uEK,uB0,uB1,uBP,uDom,uGlow;uniform float uDM,uEM,uSpec,uFuzz,uNk,uOp,uRef,uEnvK;
uniform sampler2D uD,uE;uniform samplerCube uEnv;
#ifdef MOV
uniform sampler2D uD2,uE2;uniform float uDM2,uEM2,uOpen;
#endif
#ifdef USE_MAP_
uniform sampler2D uMap;
#endif
#ifdef USE_NRM
uniform sampler2D uNrm;
#endif
#ifdef PLANAR
uniform sampler2D uPl;uniform float uPlK;varying vec4 vPl;
#endif
void main(){
  vec3 N=normalize(vN);
  #ifdef DBL
  if(!gl_FrontFacing)N=-N;
  #endif
  vec3 V=cameraPosition-vWP;float D=length(V);V/=D;
  vec3 al=vC.rgb;float r=vC.a;
  #ifdef USE_MAP_
  vec4 mp=texture2D(uMap,vUv);
  #ifdef CUT
  {float w=max(fwidth(mp.a),.08);mp.a=clamp((mp.a-.45)/w+.5,0.,1.);if(mp.a<.35)discard;}
  #endif
  al*=mp.rgb;
  #endif
  vec3 Np=N,Ns=N;
  #ifdef USE_NRM
  vec3 q=texture2D(uNrm,vUv).xyz;q.xy=q.xy*2.-1.;
  #ifdef RTEX
  r*=q.z;
  #endif
  vec3 dx=dFdx(vWP),dy=dFdy(vWP);vec2 ux=dFdx(vUv),uy=dFdy(vUv);vec3 c1=cross(dy,N),c2=cross(N,dx);
  vec3 T=c1*ux.x+c2*uy.x,B=c1*ux.y+c2*uy.y;float iv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));
  vec2 gq=q.xy*uNk;vec3 gv=T*gq.x-B*gq.y;Np=normalize(N+gv*iv);Ns=normalize(N+gv*iv*COAT);
  #endif
  {vec3 nx=dFdx(Ns),ny=dFdy(Ns);r=sqrt(r*r+min((dot(nx,nx)+dot(ny,ny))*.35,.30));}
  r=clamp(r,.045,1.);
  vec4 d=texture2D(uD,vUv1);
  #ifdef PREMUL
  d.rgb*=pow(max(d.a,.2),-2.2);
  #endif
  vec3 e=texture2D(uE,vUv1).rgb*uEM;vec3 irr=d.rgb*uDM;float sun=max(d.a*1.5-.5,0.);
  #ifdef MOV
  vec4 d2=texture2D(uD2,vUv1);
  #ifdef PREMUL
  d2.rgb*=pow(max(d2.a,.2),-2.2);
  #endif
  irr=mix(irr,d2.rgb*uDM2,uOpen);e=mix(e,texture2D(uE2,vUv1).rgb*uEM2,uOpen);sun=mix(sun,max(d2.a*1.5-.5,0.),uOpen);
  #endif
  irr=irr*uDK+e*uEK;
  float g=dot(irr,vec3(.33));float occ=clamp(g/uRef,0.,1.);occ*=2.-occ;
  irr*=clamp(1.+dot(Np-N,uDom)*1.2,.30,2.);
  float nl=dot(N,uSun),np=dot(Np,uSun);
  vec3 S=uSunC*sun*clamp(np/max(nl,.12),0.,1.7);
  float nv=max(dot(Ns,V),.001);
  vec3 c=al*(1.-METAL)*(irr+S);
  c*=1.+uFuzz*pow(1.-nv,3.);                              // soft halo of fibres on cloth
  #ifdef THRU
  c+=al*uGlow;                                            // light that comes through leaves and curtains
  #endif
  #ifndef NOSPEC
  vec3 F0=mix(vec3(.04),al,METAL);
  vec4 k=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a4=min(k.x*k.x,exp2(-9.28*nv))*k.x+k.y;vec2 AB=vec2(-1.04,1.04)*a4+k.zw;
  vec3 R=reflect(-V,Ns);
  #ifdef BOXP
  vec3 wb=clamp(vWP,uB0+.02,uB1-.02),ba=(uB1-wb)/R,bb=(uB0-wb)/R,mx=max(ba,bb);vec3 Rc=wb+R*max(min(min(mx.x,mx.y),mx.z),0.)-uBP;
  #else
  vec3 Rc=R;
  #endif
  vec3 E=textureLod(uEnv,Rc,ENVL*pow(r,.72)).rgb;float ok=mix(.22,1.,occ);
  #ifdef PLANAR
  float fl=step(.9,N.y)*step(vWP.y,.06)*uPlK;
  if(fl>.0){vec2 su=vPl.xy/vPl.w+(Ns.xz-N.xz)*.055/(1.+D*.25);vec3 pr=textureLod(uPl,su,clamp(r*9.,0.,4.6)).rgb;E=mix(E,pr,fl*(1.-smoothstep(.42,.75,r)));ok=mix(ok,1.,fl);}
  #endif
  c+=E*(F0*AB.x+AB.y)*uSpec*uEnvK*ok;
  #ifdef SUNSPEC
  vec3 H=normalize(uSun+V);float nh=max(dot(Ns,H),0.),a2=r*r*r*r+1e-3,dn=nh*nh*(a2-1.)+1.;c+=uSunC*.58*sun*min(a2/(dn*dn)*.35*(.04+.96*pow(1.-max(dot(H,V),0.),5.)),6.)*uSpec;
  #endif
  #endif
  float op=uOp;
  #ifdef SHEER
  op=1.-pow(1.-uOp,1./max(abs(dot(normalize(vN),V)),.16)); // thin cloth is denser where it turns away
  #endif
  gl_FragColor=vec4(fin(c),op);}`;
// light sources and screens
export const EMF=COMMON+/* glsl */`
varying vec2 vUv;varying vec3 vN,vWP;uniform vec3 uC,uOC;uniform float uK,uOff;
#ifdef USE_MAP_
uniform sampler2D uMap;
#endif
void main(){vec3 c=uC;
#ifdef USE_MAP_
c*=texture2D(uMap,vUv).rgb;
#endif
{vec3 n=normalize(vN),v=normalize(cameraPosition-vWP);float f=.60+.40*(n.y*.5+.5)+.35*pow(1.-abs(dot(n,v)),3.);c=mix(c,uOC*f,uOff);}
gl_FragColor=vec4(uLin>.5?min(c*uK,vec3(24.)):ton(c*uK),1.);}`;
export const GLASSF=COMMON+/* glsl */`
varying vec3 vWP,vN;uniform samplerCube uEnv;uniform vec3 uB0,uB1,uBP,uTintG;uniform float uA,uF0,uLv,uK;
void main(){vec3 v=normalize(vWP-cameraPosition),n=normalize(vN);if(dot(n,v)>0.)n=-n;float f=uF0+(1.-uF0)*pow(1.-max(dot(-v,n),0.),5.);vec3 R=reflect(v,n);
  #ifdef BOXP
  vec3 wb=clamp(vWP,uB0+.02,uB1-.02),ba=(uB1-wb)/R,bb=(uB0-wb)/R,mx=max(ba,bb);R=wb+R*max(min(min(mx.x,mx.y),mx.z),0.)-uBP;
  #endif
  vec3 c=min(textureLod(uEnv,R,uLv).rgb,vec3(8.))*f*uK+uTintG*uA;
  float a=min(f*.9+uA,1.);gl_FragColor=vec4(uLin>.5?c:max(ton(c)-.006,0.),a);}`;
export const MIRF=COMMON+/* glsl */`
varying vec3 vWP,vN;varying vec4 vPl;uniform samplerCube uEnv;uniform vec3 uB0,uB1,uBP;uniform sampler2D uPl;uniform float uPlK;
void main(){vec3 v=normalize(vWP-cameraPosition),n=normalize(vN),c;vec3 R=reflect(v,n);
  if(uPlK>.5&&uLin<.5){c=texture2D(uPl,vPl.xy/vPl.w).rgb;}
  else{
  #ifdef BOXP
  vec3 wb=clamp(vWP,uB0+.02,uB1-.02),ba=(uB1-wb)/R,bb=(uB0-wb)/R,mx=max(ba,bb);R=wb+R*max(min(min(mx.x,mx.y),mx.z),0.)-uBP;
  #endif
  c=textureLod(uEnv,R,0.).rgb;}
  gl_FragColor=vec4(fin(c*vec3(.90,.925,.915)),1.);}`;
// the view outside: one wide picture for the street, one for the lane, laid over ground and house fronts so that it shifts as you walk
export const OUTV=/* glsl */`varying vec3 vD;void main(){vec4 w=modelMatrix*vec4(position,1.);vD=w.xyz-cameraPosition;vec4 p=projectionMatrix*viewMatrix*w;gl_Position=p.xyww;}`;
export const OUTF=COMMON+/* glsl */`
varying vec3 vD;uniform sampler2D uF,uR;uniform vec3 uOK,uSkyLo;uniform float uHaveF,uHaveR,uPick;
const float G_=-6.62;
vec3 tapo(sampler2D t,float a,float e){vec2 u=vec2((110.-a)/220.,(50.-e)/112.);vec3 c=textureLod(t,clamp(u,vec2(.0012),vec2(.9988)),0.).rgb;return c*c;}
vec4 pano(sampler2D t,vec3 d,float yaw,vec2 lim){float a0=mod(atan(-d.z,d.x)*57.29578-yaw+180.,360.)-180.,a=clamp(a0,lim.x,lim.y);float e=asin(clamp(d.y,-1.,1.))*57.29578;
  if(abs(a-a0)<.01)return vec4(tapo(t,a,e),1.);
  vec3 c=vec3(0.);float s=sign(a);for(int i=0;i<12;i++){float f=float(i);c+=tapo(t,a+s*(mod(f,3.)*.6),e+(f-5.5)*.55);}return vec4(c/12.,1.);} // past the end of the picture: the neighbour's plain wall
vec3 hit(vec3 o,vec3 d,float wall,float top,vec3 cen,vec4 nb,float e2){ // where the ray meets the ground, the row of houses opposite or the houses next door
  float t=1e6;if(d.y<-.0005)t=(G_-o.y)/d.y;float x=d.x*sign(wall);if(x>.0005){float w=(wall-o.x)/d.x,y=o.y+d.y*w;if(w>0.&&w<t&&y<top)t=w;}
  if(abs(d.z)>.0005){float w=((d.z<0.?-nb.y:-nb.x)-o.z)/d.z;vec3 q=o+d*w;if(w>0.&&w<t&&q.y<nb.w&&q.x*sign(wall)<(d.z<0.?e2:nb.z))t=w;}
  t=min(t,400.);return normalize(o+d*t-cen);}
void main(){vec3 d=normalize(vD),o=cameraPosition,c;
  bool front=uPick>1.5||(uPick>-.5&&(uPick>.5?d.x>-.24:d.x>.24));
  if(front){vec3 k=vec3(16.7,1.55,-4.9);c=pano(uF,hit(o,d,57.0,9.6,k,vec4(-3.4,9.9,17.06,9.4),17.06),0.,vec2(-96.,98.)).rgb*uHaveF;}
  else{vec3 k=vec3(.45,1.55,-4.4);c=pano(uR,hit(o,d,-11.2,9.4,k,vec4(-.3,7.3,-99.,9.4),.11),180.,vec2(-81.5,109.7)).rgb*uHaveR;}
  gl_FragColor=vec4(fin(c*uOK),1.);}`;
export const WATERF=COMMON+/* glsl */`
varying vec2 vUv;varying vec3 vWP;uniform float uOn;uniform vec3 uW;
void main(){float n=hsh(vec2(floor(vUv.x*24.),floor(vUv.y*26.-uTime*46.)));float s=.35+.65*n;float a=uOn*s*(.32+.5*pow(abs(vUv.x*2.-1.),3.));gl_FragColor=vec4(uLin>.5?uW*s:ton(uW*(.6+.8*s)),a*.55);}`;
