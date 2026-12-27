export const COMMON=/* glsl */`
uniform float uEV,uOut,uIn,uLin,uTime;uniform vec2 uRes;uniform vec3 uSun,uSunC,uAmb0,uAmb1,uSkyK;
float hsh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 fin(vec3 c){ // exposure, filmic tone curve, sRGB – done in the material, so no extra full-screen passes
  if(uLin>.5)return min(max(c,0.),vec3(30.));
  vec2 q=gl_FragCoord.xy/uRes-.5;c=max(c*uEV*(1.-dot(q,q)*.30),0.);
  vec3 a=c*(2.51*c+.05)/(c*(2.30*c+.62)+.16);float l=max(dot(c,vec3(.2126,.7152,.0722)),1e-5),t=l*(2.51*l+.05)/(l*(2.30*l+.62)+.16);
  c=clamp(mix(a,c/l*t,.30),0.,1.);c=mix(c,c*c*(3.-2.*c),.16);
  c=mix(12.92*c,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));
  return c+(hsh(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.010;}
uniform sampler2D uSky;
vec3 skyTex(vec3 d,float lod){float v=asin(clamp(d.y,0.,1.))*.63662;float u=atan(d.z,d.x)*.159155+.5;vec3 c=textureLod(uSky,vec2(u,1.-v*.998-.001),lod).rgb;return c*c*uSkyK;}
`;
export const VERT=/* glsl */`
varying vec3 vWP,vN;varying vec2 vUv,vUv1;varying vec3 vC;uniform vec2 uRep;
#ifdef USE_LM
attribute vec2 uv1;
#endif
#ifdef USE_COLOR
attribute vec3 color;
#endif
#ifdef USE_VL
attribute vec4 aL;varying vec4 vL;uniform float uVL;
#endif
void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
vec4 w=modelMatrix*p;vWP=w.xyz;vN=mat3(modelMatrix)*n;vUv=uv*uRep;vUv1=vec2(0.);vC=vec3(1.);
#ifdef USE_LM
vUv1=uv1;
#endif
#ifdef USE_COLOR
vC=color;
#endif
#ifdef USE_VL
vL=vec4(aL.rgb*aL.rgb*uVL,aL.a);
#endif
gl_Position=projectionMatrix*viewMatrix*w;}`;
export const FRAG=COMMON+/* glsl */`
varying vec3 vWP,vN;varying vec2 vUv,vUv1;varying vec3 vC;
uniform vec3 uTint,uEmit,uDom,uB0,uB1,uBP;uniform float uRough,uMetal,uSpec,uFuzz,uNk,uOp,uLM,uSunK,uRef,uDomK,uEnvK,uCn;
uniform samplerCube uEnv;
#ifdef ENV2
uniform samplerCube uEnv2;uniform float uZs;
#endif
#ifdef WR
uniform sampler2D uWr;uniform vec2 uWk;
#endif
#ifdef HX
uniform sampler2D uHx;uniform float uHxK;
#endif
#ifdef USE_TEX
uniform sampler2D uMap;
#endif
#ifdef USE_NRM
uniform sampler2D uNrm;
#endif
#ifdef USE_LM
uniform sampler2D uLmap;
#endif
#ifdef USE_VL
varying vec4 vL;
#endif
void main(){
  vec3 N=normalize(vN);
  #ifdef DBL
  if(!gl_FrontFacing)N=-N;
  #endif
  vec3 P=vWP-cameraPosition;float D=length(P);vec3 V=-P/D;
  vec3 al=uTint;float r=uRough;
  #ifdef USE_TEX
  al*=texture2D(uMap,vUv).rgb;
  #endif
  vec3 Np=N,Ns=N;
  #ifdef USE_NRM
  vec3 q=texture2D(uNrm,vUv).xyz;q.xy=q.xy*2.-1.;r*=q.z;
  vec3 dx=dFdx(vWP),dy=dFdy(vWP);vec2 ux=dFdx(vUv),uy=dFdy(vUv);vec3 c1=cross(dy,N),c2=cross(N,dx);
  vec3 T=c1*ux.x+c2*uy.x,B=c1*ux.y+c2*uy.y;float iv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));
  vec2 gq=q.xy*uNk;
  #ifdef WR
  gq+=(texture2D(uWr,vUv*uWk.x).xy*2.-1.)*uWk.y;      // soft creases in the cloth
  #endif
  vec3 gv=T*gq.x-B*gq.y;Np=normalize(N+gv*iv);Ns=normalize(N+gv*iv*uCn);   // lacquer is smoother than the wood under it
  #endif
  vec3 irr=vec3(0.);float sun=1.;
  #ifdef USE_LM
  vec4 lm=texture2D(uLmap,vUv1);
  #ifdef PREMUL
  lm.rgb*=pow(max(lm.a,.2),-2.2);
  #endif
  irr=lm.rgb*uLM;sun=max(lm.a*1.5-.5,0.);
  #ifdef HX
  vec4 hx=texture2D(uHx,vUv1);irr=irr*hx.a+hx.rgb*hx.rgb*uHxK;sun*=hx.a;
  #endif
  #elif defined(USE_VL)
  irr=vL.rgb;sun=vL.a;
  #else
  irr=mix(uAmb0,uAmb1,N.y*.5+.5);sun=max(dot(N,uSun),0.);
  #endif
  float g=dot(irr,vec3(.33));float occ=clamp(g/uRef,0.,1.);occ*=2.-occ;
  irr*=clamp(1.+dot(Np-N,uDom)*uDomK,.30,2.);
  float nl=dot(N,uSun),np=dot(Np,uSun);
  vec3 S=uSunC*sun*uSunK*clamp(np/max(nl,.12),0.,1.7);
  float nv=max(dot(Ns,V),.001);
  vec3 c=al*(1.-uMetal)*(irr+S);
  c*=1.+uFuzz*pow(1.-nv,3.);                       // soft halo of fibres on cloth
  #ifndef NOSPEC
  vec3 F0=mix(vec3(.04),al,uMetal);
  vec4 k=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a4=min(k.x*k.x,exp2(-9.28*nv))*k.x+k.y;vec2 AB=vec2(-1.04,1.04)*a4+k.zw;
  vec3 R=reflect(-V,Ns);
  #ifdef BOXP
  vec3 ba=(uB1-vWP)/R,bb=(uB0-vWP)/R,mx=max(ba,bb);R=vWP+R*max(min(min(mx.x,mx.y),mx.z),0.)-uBP;
  #endif
  float ld=7.*pow(r,.72);
  #ifdef ENV2
  vec3 E=vWP.z<uZs?textureLod(uEnv2,R,ld).rgb:textureLod(uEnv,R,ld).rgb;
  #else
  vec3 E=textureLod(uEnv,R,ld).rgb;
  #endif
  float ins=1.;
  #ifdef INB
  vec3 ob=max(uB0-vWP,vWP-uB1);ins=1.-.88*smoothstep(.05,.45,max(ob.x,max(ob.y,ob.z)));   // corners the room probe cannot see
  #endif
  c+=E*(F0*AB.x+AB.y)*uSpec*uEnvK*mix(.25,1.,occ)*ins;
  #ifdef SUNSPEC
  vec3 H=normalize(uSun+V);float nh=max(dot(Ns,H),0.),a2=r*r*r*r+1e-3,d=nh*nh*(a2-1.)+1.;c+=uSunC*.58*sun*uSunK*min(a2/(d*d)*.35*(.04+.96*pow(1.-max(dot(H,V),0.),5.)),6.)*uSpec;
  #endif
  #endif
  c+=uEmit;c*=ZONEK;
  gl_FragColor=vec4(fin(c),uOp);}`;
export const THATCH_F=COMMON+/* glsl */`
varying vec3 vWP,vN;varying vec2 vUv,vUv1;varying vec3 vC;uniform sampler2D uMap;uniform float uCard;
void main(){vec4 t=texture2D(uMap,vUv);
  if(uCard>.5){float w=fwidth(t.a)+1e-4;t.a=clamp((t.a-.40)/max(w,.12)+.5,0.,1.);if(t.a<.06)discard;}else t.a=1.;
  vec3 N=normalize(vN);float nl=clamp(dot(N,uSun)*.9+.1,0.,1.);float bk=step(dot(N,cameraPosition-vWP),0.);
  vec3 L=uSunC*nl*vC.y+mix(uAmb0*.72,uAmb1*1.04,N.y*.5+.5);
  L*=mix(vec3(1.),vec3(.50,.44,.30),bk);vec3 c=t.rgb*vC.x*L;c=mix(vec3(dot(c,vec3(.33))),c,.9);gl_FragColor=vec4(fin(c*uOut),t.a);}`;
export const SKY_F=COMMON+/* glsl */`varying vec3 vD;uniform sampler2D uNoise;uniform vec3 uHalo,uDisc,uIsl,uNd;
void main(){vec3 d=normalize(vD);vec3 c=skyTex(d,0.)*(uLin>.5?vec3(1.):uNd);
  float a=atan(d.x,-d.z);float is=texture2D(uNoise,vec2(a*.31,.21)).r*.6+texture2D(uNoise,vec2(a*1.1,.6)).g*.4;float h=smoothstep(.53,.66,is)*.0048*(.8+.4*texture2D(uNoise,vec2(a*7.,.1)).r);c=mix(c,uIsl,step(d.y,h)*step(0.,d.y)*.7);
  float s=max(dot(d,uSun),0.);c+=uHalo*(pow(s,40.)*.35+pow(s,900.)*3.)+uDisc*smoothstep(.99985,.99995,s);
  gl_FragColor=vec4(fin(c*uOut),1.);}`;
/* the sea : two looping FFT wave spectra (swell + chop) with matching caustics */
export const SEA_V=/* glsl */`precision highp sampler2DArray;uniform sampler2DArray uA;uniform float uTime;varying vec3 vW;
vec4 fr(sampler2DArray s,vec2 p,float T){float f=fract(uTime/T)*48.,i=floor(f);return mix(textureLod(s,vec3(p,i),0.),textureLod(s,vec3(p,mod(i+1.,48.)),0.),f-i);}
void main(){vec4 w=modelMatrix*vec4(position,1.);float d=length(w.xz);w.y+=(fr(uA,w.xz/26.,8.).b-.5)*.30*(1.-smoothstep(28.,55.,d));vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const SEA_F=`precision highp sampler2DArray;`+COMMON+/* glsl */`
uniform sampler2DArray uA,uB;uniform sampler2D uNoise,uSand,uReef,uMask;uniform mat4 uMaskM;uniform vec2 uSl;uniform vec3 uSeaL,uSeaA,uScat,uFar,uGl,uNs;varying vec3 vW;
vec3 frL(sampler2DArray s,vec2 p,float T,float o,float l){float f=fract(uTime/T+o)*48.,i=floor(f);return mix(textureLod(s,vec3(p,i),l).xyz,textureLod(s,vec3(p,mod(i+1.,48.)),l).xyz,f-i);}
vec3 fr(sampler2DArray s,vec2 p,float T,float o){float f=fract(uTime/T+o)*48.,i=floor(f);return mix(texture(s,vec3(p,i)).xyz,texture(s,vec3(p,mod(i+1.,48.))).xyz,f-i);}
float fb(vec2 p){return .5+(texture2D(uNoise,p).r-.5)*.70;}
float shade(vec3 p){vec4 q=uMaskM*vec4(p,1.);vec2 u=q.xy*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return 1.;return texture2D(uMask,u).r;}
void main(){
  vec3 v=vW-cameraPosition;float D=length(v);v/=D;vec2 p=vW.xz;
  const mat2 R=mat2(.8,.6,-.6,.8);vec2 pr=R*p;
  float gust=.72+.55*smoothstep(.36,.66,fb(p*.0045+uTime*vec2(.0008,.0005)));      // wind patches
  vec2 a=(fr(uA,p/26.,8.,0.).xy*2.-1.)*uSl.x,b=(fr(uB,p/5.7,4.,0.).xy*2.-1.)*uSl.y;
  vec2 c=vec2(0.),e=((fr(uA,pr/71.,13.,.2).xy*2.-1.)*uSl.x)*R;
  vec2 gx=dFdx(p),gy=dFdy(p);float lm=.25*log2(max(dot(gx,gx),1e-9)*max(dot(gy,gy),1e-9))+8.;   // metres per pixel -> mip level; allows real branching below
  if(D<95.)c=((frL(uB,pr/2.3,2.6,.4,lm-1.2).xy*2.-1.)*uSl.y)*R*(1.-smoothstep(60.,95.,D));
  vec2 s=a*.42+e*.34+(b*.52+c*.52)*gust;
  float fd=1./(1.+D*.010);
  vec3 n=normalize(vec3(-s.x,1.,-s.y));
  vec3 rv=refract(v,normalize(vec3(-s.x*.7,1.,-s.y*.7)),.752);
  float far=smoothstep(60.,420.,length(p-vec2(0.,-20.)));
  float depth=mix(1.15,2.7,smoothstep(.42,.62,fb(p*.0021+.13)))+far*10.;
  float path=depth/max(-rv.y,.22);vec2 q=p+rv.xz*path;
  float n1=fb(q*.012),n2=fb(q*.05+.3),n3=fb(q*.19);
  float reef=smoothstep(.55,.66,n1*.55+n2*.45)*smoothstep(.30,.52,n3+.1);
  vec3 sand=texture2D(uSand,q*.14).rgb*mix(.86,1.05,n3)*vec3(.93,.80,.77);
  vec3 rf=texture2D(uReef,q*.10).rgb*mix(.45,1.1,n2);
  vec3 bed=mix(sand,rf,reef*.9);
  float sh=shade(vec3(q.x,vW.y-depth,q.y)),shs=shade(vW);
  float cs=1.;if(D<140.){float k1=frL(uB,q/5.7+.13,4.,0.,lm-2.5).z*4.,k2=frL(uB,(R*q)/4.1,4.4,.5,lm-2.).z*4.;cs=mix(1.,min(k1,k2)*1.25,exp(-D*.018)*exp(-(depth-1.15)*.35)*(1.-smoothstep(100.,140.,D)));}
  float side=mix(.42,1.,smoothstep(3.,-7.,q.y));bed*=side;
  vec3 L=uSeaL*(sh*(.30+.78*cs))+uSeaA;
  vec3 ab=vec3(.205,.080,.060);
  vec3 col=bed*L*exp(-ab*(path+depth)*.90);
  float sc=(1.-exp(-.115*path))*mix(.8,1.,side);
  col+=uScat*sc*(.60+.32*shs)*(1.+.9*dot(s,normalize(uSun.xz)));
  col=mix(col,uFar*(.5+.4*shs),far*.80);
  float nv=max(dot(-v,n),0.);float F=.02+.98*pow(1.-nv,4.45);F=F/(1.+1.1*smoothstep(8.,160.,D)*F);
  vec3 r=reflect(v,n);r.y=abs(r.y)+.015;r=normalize(r);vec3 sky=skyTex(r,3.2+2.5*smoothstep(10.,220.,D));
  col=mix(col,sky*uNs,F);
  vec3 h=normalize(uSun-v);float nh=max(dot(n,h),0.);col+=uGl*(pow(nh,900.)*14.+pow(nh,120.)*.5)*shs*(.02+.98*pow(1.-max(dot(h,-v),0.),5.)+.05)*fd*4.;
  float hz=smoothstep(160.,1150.,D);col=mix(col,skyTex(normalize(vec3(v.x,.012,v.z)),3.)*.95*(uLin>.5?vec3(1.):min(uNs,vec3(1.))),hz*.42);
  gl_FragColor=vec4(fin(col*uOut),1.);}`;

/* candle flames, bulbs and their soft halos : one draw call */
export const FLAME_V=/* glsl */`attribute vec4 aP;attribute vec3 aK;uniform float uTime,uIn,uOut;varying vec2 vU;varying float vT,vS;
void main(){float t=uTime*2.2+aP.x*37.+aP.z*19.;float fl=aK.x<.5?sin(t*3.1)*.5+sin(t*5.3+1.)*.3+sin(t*8.7)*.2:0.;vec3 c=aP.xyz;vec3 v=cameraPosition-c;vec3 r=normalize(vec3(v.z,0.,-v.x)),u=vec3(0.,1.,0.);
  if(aK.x>.5){vec3 f=normalize(v);r=normalize(cross(vec3(0.,1.,0.),f));u=cross(f,r);c+=f*.03;}
  float h=aK.x<.5?.019*aP.w*(1.+fl*.07):aK.x<1.5?.030:aK.x<2.5?.135*aP.w*(1.+fl*.05):.11;float w=aK.x<.5?.0085*aP.w*(1.-fl*.05):h;
  vec3 p=c+(aK.x<.5?u*h*(position.y+.92)+r*(w*position.x+fl*.0016*(position.y+1.)*(position.y+1.)):r*w*position.x+u*h*position.y);
  vU=position.xy;vT=aK.x;vS=aK.y*(1.+fl*.10)*mix(uIn,uOut,aK.z);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
export const FLAME_F=COMMON+/* glsl */`varying vec2 vU;varying float vT,vS;uniform float uFl,uBu;
void main(){vec3 c;float a;
  if(vT<.5){float y=vU.y*.5+.5;float w=.62*pow(max(1.-y,0.),.62)*pow(y+.02,.33)*2.1;float d=abs(vU.x)/max(w,1e-3);a=smoothstep(1.,.55,d)*smoothstep(0.,.06,y)*smoothstep(1.,.86,y);
    vec3 hot=mix(vec3(1.,.42,.10),vec3(1.,.80,.42),smoothstep(1.,.1,d)*smoothstep(1.,.35,y));c=mix(vec3(.10,.16,.55)*.35,hot,smoothstep(.02,.26,y))*uFl;a*=mix(.35,.95,smoothstep(.05,.3,y));}
  else{float r=length(vU);if(r>1.)discard;float k=(1.-r)*(1.-r);c=vec3(1.,.55,.22)*(vT<1.5||vT>2.5?uBu:uFl*.012)*(vT<1.5?k*k*1.5:k*k*k*.20);a=0.;}
  c*=vS;vec3 o=1.-exp(-c*uEV*1.6);gl_FragColor=vec4(pow(o,vec3(1./2.2))*(vT<.5?a:1.),a);}`;
export const TUB_F=COMMON+/* glsl */`varying vec3 vWP,vN;varying vec2 vUv;uniform samplerCube uEnv;uniform vec3 uB0,uB1,uBP,uAm;uniform float uK;
void main(){vec3 v=normalize(vWP-cameraPosition);vec2 p=vWP.xz;float t=uTime;vec2 s=vec2(sin(p.x*31.+t*.9)+sin(p.y*23.-t*.7+p.x*9.),cos(p.y*29.+t*.8)+sin(p.x*17.+t*.6+p.y*13.))*.0045;vec3 n=normalize(vec3(s.x,1.,s.y));
  float f=.02+.98*pow(1.-max(dot(-v,n),0.),5.);vec3 R=reflect(v,n);vec3 ba=(uB1-vWP)/R,bb=(uB0-vWP)/R,mx=max(ba,bb);R=vWP+R*max(min(min(mx.x,mx.y),mx.z),0.)-uBP;
  vec3 c=textureLod(uEnv,R,1.).rgb*uK;gl_FragColor=vec4(fin((c*f+vec3(.20,.46,.46)*uAm*.16)*uIn),f+.16*(1.-f));}`;
