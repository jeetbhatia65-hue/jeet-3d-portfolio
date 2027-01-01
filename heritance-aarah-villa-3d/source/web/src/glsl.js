export const COMMON=/* glsl */`
uniform float uEV,uOut,uIn,uLin,uTime,uUw;uniform vec3 uFogA,uFogC;uniform vec2 uRes;uniform vec3 uSun,uSunC,uAmb0,uAmb1,uSkyK;
float hsh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 ton(vec3 c){ // exposure, filmic tone curve, sRGB
  vec2 q=uRes.x<0.?vec2(0.):gl_FragCoord.xy/uRes-.5;c=max(c*uEV*(1.-dot(q,q)*.30),0.);
  vec3 a=c*(2.51*c+.05)/(c*(2.30*c+.62)+.16);float l=max(dot(c,vec3(.2126,.7152,.0722)),1e-5),t=l*(2.51*l+.05)/(l*(2.30*l+.62)+.16);
  c=clamp(mix(a,c/l*t,.30),0.,1.);c=mix(c,c*c*(3.-2.*c),.16);
  c=mix(12.92*c,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));
  return c+(hsh(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.010;}
vec3 fin(vec3 c){ // done in the material, so no extra full-screen passes
  if(uUw>.5){float d=1./gl_FragCoord.w;c=c*exp(-uFogA*d)+uFogC*(1.-exp(-.17*d));}      // under water: colours fade and turn blue-green with distance
  if(uLin>.5)return min(max(c,0.),vec3(30.));
  return ton(c);}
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
void main(){if(uUw>.5){gl_FragColor=vec4(ton(uFogC),1.);return;}vec3 d=normalize(vD);vec3 c=skyTex(d,0.)*(uLin>.5?vec3(1.):uNd);
  float a=atan(d.x,-d.z);float is=texture2D(uNoise,vec2(a*.31,.21)).r*.6+texture2D(uNoise,vec2(a*1.1,.6)).g*.4;float h=smoothstep(.53,.66,is)*.0048*(.8+.4*texture2D(uNoise,vec2(a*7.,.1)).r);c=mix(c,uIsl,step(d.y,h)*step(0.,d.y)*.7);
  float s=max(dot(d,uSun),0.);c+=uHalo*(pow(s,40.)*.35+pow(s,900.)*3.)+uDisc*smoothstep(.99985,.99995,s);
  gl_FragColor=vec4(fin(c*uOut),1.);}`;
/* the sea : two looping FFT wave spectra (swell + chop) with matching caustics */
export const SEA_V=/* glsl */`precision highp sampler2DArray;uniform sampler2DArray uA;uniform float uTime;varying vec3 vW;
vec4 fr(sampler2DArray s,vec2 p,float T){float f=fract(uTime/T)*48.,i=floor(f);return mix(textureLod(s,vec3(p,i),0.),textureLod(s,vec3(p,mod(i+1.,48.)),0.),f-i);}
void main(){vec4 w=modelMatrix*vec4(position,1.);float d=length(w.xz);w.y+=(fr(uA,w.xz/26.,8.).b-.5)*.30*(1.-smoothstep(28.,55.,d));vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const SEA_F=`precision highp sampler2DArray;`+COMMON+/* glsl */`
uniform sampler2DArray uA,uB;uniform sampler2D uNoise,uSand,uReef,uMask,uUW;uniform mat4 uMaskM,uPV;uniform float uUWK,uAirK;uniform sampler2D uSeaMap,uMask2;uniform mat4 uMask2M;uniform vec4 uWake;uniform vec3 uDeep;uniform vec4 uGf,uRp[12],uRg[2];uniform vec3 uGfC;uniform float uGz;uniform vec2 uSl;uniform vec3 uSeaL,uSeaA,uScat,uFar,uGl,uNs;varying vec3 vW;
vec3 frL(sampler2DArray s,vec2 p,float T,float o,float l){float f=fract(uTime/T+o)*48.,i=floor(f);return mix(textureLod(s,vec3(p,i),l).xyz,textureLod(s,vec3(p,mod(i+1.,48.)),l).xyz,f-i);}
vec3 fr(sampler2DArray s,vec2 p,float T,float o){float f=fract(uTime/T+o)*48.,i=floor(f);return mix(texture(s,vec3(p,i)).xyz,texture(s,vec3(p,mod(i+1.,48.))).xyz,f-i);}
float fb(vec2 p){return .5+(texture2D(uNoise,p).r-.5)*.70;}
float shade(vec3 p){vec4 q=uMaskM*vec4(p,1.);vec2 u=q.xy*.5+.5;float m1=texture2D(uMask,u).r;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.){if(uAirK<.5)return 1.;q=uMask2M*vec4(p,1.);u=q.xy*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return 1.;return mix(1.,textureLod(uMask2,u,mix(2.3,1.,smoothstep(.1,.5,uSun.y))).r,mix(.72,1.,smoothstep(.1,.5,uSun.y)));}return m1;}
vec3 seaMap(vec2 p){vec2 m=(p-vec2(-150.,110.))/1600.+.5;vec3 c=texture2D(uSeaMap,m).rgb;float k=smoothstep(.0,.012,min(min(m.x,1.-m.x),min(m.y,1.-m.y)));return mix(vec3(.985,0.,0.),c,k);}
float cloud(vec2 p){float a=texture2D(uNoise,p*.00105+uTime*vec2(.00135,.0005)).r*.62+texture2D(uNoise,p*.0031+uTime*vec2(.0019,.0011)).g*.38;return 1.-.40*smoothstep(.50,.64,a)*smoothstep(110.,210.,length(p));}
void main(){
  float up=smoothstep(3.,16.,cameraPosition.y+2.33);      // how much the picture is taken from the air
  vec3 v=vW-cameraPosition;float D=length(v);v/=D;vec2 p=vW.xz;
  const mat2 R=mat2(.8,.6,-.6,.8);vec2 pr=R*p;
  float gust=.72+.55*smoothstep(.36,.66,fb(p*.0045+uTime*vec2(.0008,.0005)));      // wind patches
  vec2 a=(fr(uA,p/26.,8.,0.).xy*2.-1.)*uSl.x,b=(fr(uB,p/5.7,4.,0.).xy*2.-1.)*uSl.y;
  vec2 c=vec2(0.),e=((fr(uA,pr/71.,13.,.2).xy*2.-1.)*uSl.x)*R;
  vec2 gx=dFdx(p),gy=dFdy(p);float lm=.25*log2(max(dot(gx,gx),1e-9)*max(dot(gy,gy),1e-9))+8.;   // metres per pixel -> mip level; allows real branching below
  if(D<95.)c=((frL(uB,pr/2.3,2.6,.4,lm-1.2).xy*2.-1.)*uSl.y)*R*(1.-smoothstep(60.,95.,D));
  vec2 s=a*.42+e*.34+(b*.52+c*.52)*gust;
  float fo=0.;for(int g=0;g<2;g++){vec2 q0=p-uRg[g].xy;if(dot(q0,q0)<uRg[g].z){for(int i=0;i<6;i++){vec4 rr=uRp[g*6+i];if(rr.z<=0.)continue;vec2 dd=p-rr.xy;float l=length(dd)+1e-3,w=l*10.-uTime*5.4+rr.w;s+=dd/l*rr.z*exp(-l*1.05)*(sin(w)+.55*sin(w*1.9+1.3))*smoothstep(.06,.30,l);fo+=rr.z*smoothstep(.50,.18,l);}}}      // rings round the bathers
  float gz=uGz*exp(-dot(p-uGf.xy,p-uGf.xy)/9.);s*=1.-.84*gz;       // calm, clear water under the glass floor
  float fd=1./(1.+D*.010);
  vec3 n=normalize(vec3(-s.x,1.,-s.y));
  vec3 rv=refract(v,normalize(vec3(-s.x*.7,1.,-s.y*.7)),.752);
  float far=smoothstep(60.,420.,length(p-vec2(0.,-20.))),kW=uAirK*smoothstep(48.,104.,length(p*vec2(.82,1.15)));vec3 sm=uAirK>.5?seaMap(p):vec3(0.);      // close to the villa the sea stays as it was; further out the map of the lagoon takes over
  float depth=mix(1.15,2.7,smoothstep(.42,.62,fb(p*.0021+.13)))+far*10.*(1.-kW);depth=mix(depth,sm.r*sm.r*64.,kW);far=mix(far,smoothstep(5.,36.,depth),kW);
  {vec2 mq=p-vec2(.09,-4.20);depth=mix(depth,1.30,exp(-dot(mq,mq)/8.));}      // the sand rises a little under the glass floor
  float path=depth/max(-rv.y,.22);vec2 q=p+rv.xz*path;
  float n1=fb(q*.012),n2=fb(q*.05+.3),n3=fb(q*.19);
  float reef=smoothstep(.55,.66,n1*.55+n2*.45)*smoothstep(.30,.52,n3+.1);if(kW>0.){float g=seaMap(q).g;reef=mix(reef,clamp(g*(.70+.9*(n3-.35)),0.,1.),kW);}
  vec3 sand=texture2D(uSand,q*.14).rgb*mix(.86,1.05,n3)*vec3(.93,.80,.77);float uk=max(up,kW);sand=mix(sand,dot(sand,vec3(.36,.36,.28))*vec3(1.30,1.27,1.14),uk);      // from the air: white coral sand under clear water
  vec3 rf=texture2D(uReef,q*.10).rgb*mix(.45,1.1,n2);
  vec3 bed=mix(sand,rf,reef*.9);
  float cl=mix(1.,cloud(p),up),sh=shade(vec3(q.x,vW.y-min(depth,6.),q.y))*cl,shs=shade(vW)*cl;
  float cs=1.;if(D<140.){float k1=frL(uB,q/5.7+.13,4.,0.,lm-2.5).z*4.,k2=frL(uB,(R*q)/4.1,4.4,.5,lm-2.).z*4.;cs=mix(1.,min(k1,k2)*1.25,exp(-D*.018)*exp(-(depth-1.15)*.35)*(1.-smoothstep(100.,140.,D)));}
  float side=mix(mix(.42,1.,smoothstep(3.,-7.,q.y)),1.,up);bed*=side;
  float gl=exp(-dot(q-uGf.xy,q-uGf.xy)/uGf.z)*uGf.w;vec3 L=uSeaL*(sh*(.30+.78*cs))+uSeaA*(1.-.62*gz)+uGfC*gl*(.40+.85*cs)/side;
  vec3 ab=mix(vec3(.205,.080,.060),vec3(.33,.072,.052),uk);
  vec3 col=bed*L*exp(-ab*(path+depth)*.90);
  float sc=(1.-exp(-.115*path))*mix(.8,1.,side)*(1.-.70*gz);
  col+=uScat*sc*(.60+.32*shs)*(1.+.9*dot(s,normalize(uSun.xz)))+uScat*uGfC*sc*gl*.9;
  if(uUWK>.5){vec3 of=vec3(-s.x,0.,-s.y)*.13*min(path,2.4);vec4 a1=uPV*vec4(vW,1.),a2=uPV*vec4(vW+of,1.);vec4 f=texture2D(uUW,clamp(gl_FragCoord.xy/uRes+(a2.xy/a2.w-a1.xy/a1.w)*.5,.001,.999));f.rgb=max(mix(vec3(dot(f.rgb,vec3(.3,.6,.1))),f.rgb,1.+.55*gz),0.);col=col*(1.-f.a)+f.rgb;}      // fish, piles and bathers, bent by the waves
  col=mix(col,mix(uFar,uDeep,up)*(.5+.4*shs),far*mix(.80,.94,up));
  float nv=max(dot(-v,n),0.);float F=.02+.98*pow(1.-nv,4.45);F=F/(1.+1.1*smoothstep(8.,160.,D)*F);F*=1.-.94*gz;       // below the villa the water mirrors the dark floor, not the sky

  vec3 r=reflect(v,n);r.y=abs(r.y)+.015;r=normalize(r);vec3 sky=skyTex(r,3.2+2.5*smoothstep(10.,220.,D));
  col=mix(col,sky*uNs,F);
  vec3 h=normalize(uSun-v);float nh=max(dot(n,h),0.);col+=uGl*(pow(nh,900.)*14.+pow(nh,120.)*.5)*shs*(.02+.98*pow(1.-max(dot(h,-v),0.),5.)+.05)*fd*4.;
  if(fo>0.){float fn=texture2D(uNoise,p*1.9+uTime*vec2(.035,-.02)).r*.6+texture2D(uNoise,p*4.7-uTime*.05).g*.4;col=mix(col,(uSeaL*(.35+.35*shs)+uSeaA*.9),clamp(fo*5.,0.,1.)*smoothstep(.50,.66,fn)*.55);}
  if(uAirK>.5){ // breakers on the reef, the wash on the beach, small white caps outside, the track of the speedboat
    float w1=texture2D(uNoise,p*.045+uTime*vec2(.006,.009)).r,w2=texture2D(uNoise,p*.31-uTime*vec2(.02,.013)).g;float f=sm.b*smoothstep(.34,.62,w1*.7+w2*.3+.10*sin(uTime*.5+w1*9.))*1.5;
    f=max(f,smoothstep(.34,.06,depth)*kW*smoothstep(.55,.95,sin(depth*34.+uTime*.75+n1*11.)*.5+.5)*(.35+.9*w2)*.9);f=max(f,up*smoothstep(8.,24.,depth)*smoothstep(.655,.72,w1*.52+w2*.48)*.55);
    if(uWake.w>.5){vec2 d=p-uWake.xy,e=vec2(cos(uWake.z),sin(uWake.z));float u=-dot(d,e),w=abs(d.x*e.y-d.y*e.x);if(u>-4.&&u<330.){float k=max(u,0.);f=max(f,(smoothstep(1.3+.022*k,.2,w)*exp(-k/75.)*1.25+exp(-pow((w-.9-.17*k)/(.55+.016*k),2.))*exp(-k/60.)*.6)*(.45+.9*w2)*smoothstep(-4.,1.,u));}}
    col=mix(col,(uSeaL*(.30+.45*shs)+uSeaA*.9),clamp(f,0.,.92));}
  if(up>0.&&D>900.){const vec4 A[8]=vec4[8](vec4(1750.,-2300.,420.,240.),vec4(-2900.,-1700.,560.,300.),vec4(3900.,-700.,700.,380.),vec4(-700.,-5200.,900.,420.),vec4(-4600.,1900.,620.,420.),vec4(2300.,3100.,520.,300.),vec4(-1500.,4300.,760.,360.),vec4(5200.,-5600.,1200.,600.));
    float m=texture2D(uNoise,p*.00071).r,m2=texture2D(uNoise,p*.0036).g;vec3 Lw=uSeaL*.9+uSeaA;for(int i=0;i<8;i++){vec2 o=(p-A[i].xy)/A[i].zw;if(dot(o,o)>2.2)continue;float k=length(o)+(m-.5)*.75+(m2-.5)*.16;float t=smoothstep(1.04,.90,k);vec3 w=mix(vec3(.050,.33,.37),vec3(.30,.56,.50),smoothstep(.95,.45,k+(m2-.5)*.7));w=mix(w,vec3(.16,.20,.15),smoothstep(.10,.02,abs(k-.90))*.75);w=mix(w,vec3(.72,.67,.56),smoothstep(.30,.26,k));w=mix(w,vec3(.045,.085,.028),smoothstep(.245,.215,k));col=mix(col,w*Lw,t*up);}}
  float hz=smoothstep(160.,1150.,D),dn=up*smoothstep(.10,.55,-v.y);col=mix(col,mix(skyTex(normalize(vec3(v.x,.012,v.z)),3.)*.95,uAmb1*1.15,dn)*(uLin>.5?vec3(1.):min(uNs,vec3(1.))),min(hz*mix(.42,.13,up)+smoothstep(1100.,9000.,D)*.55*up,.92));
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
export const TUB_F=COMMON+/* glsl */`uniform vec4 uRip;varying vec3 vWP,vN;varying vec2 vUv;uniform samplerCube uEnv;uniform vec3 uB0,uB1,uBP,uAm;uniform float uK;
void main(){vec3 v=normalize(vWP-cameraPosition);vec2 p=vWP.xz;float t=uTime;vec2 s=vec2(sin(p.x*31.+t*.9)+sin(p.y*23.-t*.7+p.x*9.),cos(p.y*29.+t*.8)+sin(p.x*17.+t*.6+p.y*13.))*.0045;{vec2 d=p-uRip.xy;float r=length(d)+1e-4;s+=d/r*uRip.z*exp(-r*uRip.w)*(sin(r*78.-t*15.)+.6*sin(r*131.-t*23.+1.))*.5;}vec3 n=normalize(vec3(s.x,1.,s.y));
  float f=.02+.98*pow(1.-max(dot(-v,n),0.),5.);vec3 R=reflect(v,n);vec3 ba=(uB1-vWP)/R,bb=(uB0-vWP)/R,mx=max(ba,bb);R=vWP+R*max(min(min(mx.x,mx.y),mx.z),0.)-uBP;
  vec3 c=textureLod(uEnv,R,1.).rgb*uK;gl_FragColor=vec4(fin((c*f+vec3(.20,.46,.46)*uAm*.16)*uIn),f+.16*(1.-f));}`;

/* ---------- life under water ---------- */
export const UW_V=/* glsl */`uniform float uSeaY,uRefr;
vec4 uwp(vec3 p,out float path){ // seen from above the picture of a thing under water is lifted by refraction: find where its light leaves the surface
  if(uRefr<.5){path=distance(p,cameraPosition);return projectionMatrix*viewMatrix*vec4(p,1.);}
  float h=max(cameraPosition.y-uSeaY,.02),d=max(uSeaY-p.y,0.);vec2 v=p.xz-cameraPosition.xz;float r=length(v),xs=r*h/(h+d),x=mix(xs,r,.40);
  for(int i=0;i<4;i++){float y=r-x,a=inversesqrt(x*x+h*h),b=inversesqrt(y*y+d*d+1e-6);x=clamp(x-(x*a-1.33*y*b)/max(h*h*a*a*a+1.33*d*d*b*b*b,1e-4),xs,r);}
  vec2 di=v/max(r,1e-4);vec3 X=vec3(cameraPosition.x+di.x*x,uSeaY,cameraPosition.z+di.y*x);path=sqrt((r-x)*(r-x)+d*d);return projectionMatrix*viewMatrix*vec4(X+normalize(X-cameraPosition)*path,1.);}`;
export const UW_F=COMMON+/* glsl */`uniform sampler2DArray uB;uniform sampler2D uMask;uniform mat4 uMaskM;uniform vec3 uSeaL,uSeaA,uScat,uGfC;uniform vec4 uGf;uniform float uSeaY,uRefr,uGz;
float shd(vec3 p){vec4 q=uMaskM*vec4(p,1.);vec2 u=q.xy*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return 1.;return texture2D(uMask,u).r;}
float caus(vec2 q){float f=fract(uTime*.25)*48.,i=floor(f),g=fract(uTime/4.4+.5)*48.,j=floor(g);vec2 a=q/5.7+.13,b=vec2(.8*q.x-.6*q.y,.6*q.x+.8*q.y)/4.1;return min(mix(textureLod(uB,vec3(a,i),2.).z,textureLod(uB,vec3(a,mod(i+1.,48.)),2.).z,f-i),mix(textureLod(uB,vec3(b,j),2.).z,textureLod(uB,vec3(b,mod(j+1.,48.)),2.).z,g-j))*5.;}
vec4 uwl(vec3 al,vec3 n,vec3 w,float path,float sp){ // the same light and water as the sea bed next to it
  float dep=max(uSeaY-w.y,0.),sh=shd(w),cs=mix(1.,caus(w.xz+uSun.xz/max(uSun.y,.2)*w.y*.75),smoothstep(.05,.5,dep));float side=mix(.55,1.,smoothstep(3.,-7.,w.z));
  float gl=exp(-dot(w.xz-uGf.xy,w.xz-uGf.xy)/uGf.z)*uGf.w;vec3 ld=normalize(vec3(uSun.x*.55,1.,uSun.z*.55));float nl=dot(n,ld);
  vec3 S=uSeaL*sh*(.34+.80*cs)*side+uGfC*gl*(.42+.88*cs);vec3 L=S*(max(nl,0.)*.92+.12+.10*max(nl+.4,0.))+(uSeaA*side*(1.-.62*uGz*gl)+uGfC*gl*.22)*(.60+.40*n.y)+S*vec3(.34,.30,.24)*max(.5-.5*n.y,0.)*.62;
  vec3 v=normalize(cameraPosition-w);L*=1.;vec3 c=al*L+S*sp*pow(max(dot(n,normalize(ld+v)),0.),26.)*.55;
  const vec3 ab=vec3(.205,.080,.060);if(uRefr>.5){c=c*exp(-ab*(path+dep)*.90)+(uScat*(.60+.32*sh)*mix(.8,1.,side)+uScat*uGfC*gl*.9)*(1.-exp(-.115*path))*(1.-.70*uGz*gl);return vec4(c,1.);}
  return vec4(fin(c*exp(-ab*dep*.9)*uOut),1.);}`;
export const FISH_V=UW_V+/* glsl */`attribute vec4 iP,iQ;uniform vec4 uAn;varying vec3 vW,vN;varying vec2 vU;varying float vPa;
void main(){vec3 p=position,n=normal;float L=uAn.w;
  if(uAn.x<.5){float s=clamp(.5-p.x/L,0.,1.),w=s*uAn.y-iQ.z,am=iQ.w*L*(.012+.10*s*s);p.z+=am*sin(w);float dz=-(am*cos(w)*uAn.y+iQ.w*L*.20*s*sin(w))/L;n=normalize(vec3(n.x-n.z*dz,n.y,n.z));}
  else if(uAn.x<1.5){float q=min(abs(p.z)/(L*.40),1.2),w=iQ.z+p.x*uAn.y,am=iQ.w*L*.13*q*q;p.y+=am*sin(w)+.012*L*q;n=normalize(vec3(n.x-n.y*am*cos(w)*uAn.y,n.y,n.z-n.y*sign(p.z)*iQ.w*.7*q*sin(w)));}
  else if(uAn.x<2.5){float q=abs(p.z)/.56,w=iQ.z+p.x*1.6-q*.9,am=iQ.w*.34;float th=am*sin(w)*pow(q,.6),c=cos(th),s=sin(th)*sign(p.z);if(p.x>-.24)p=vec3(p.x,p.y*c+abs(p.z)*sin(th)*.92,p.z*mix(1.,c,.9));else p.z+=.05*(-p.x-.24)*sin(iQ.z*.6+p.x*3.);n=vec3(n.x,n.y*c+n.z*s,n.z*c-n.y*s);}
  else{float c=cos(iQ.w),s=sin(iQ.w);p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);n=vec3(n.x,n.y*c-n.z*s,n.y*s+n.z*c);}
  p*=iP.w;float cp=cos(iQ.y),sp=sin(iQ.y),cy=cos(iQ.x),sy=sin(iQ.x);p=vec3(p.x*cp-p.y*sp,p.x*sp+p.y*cp,p.z);n=vec3(n.x*cp-n.y*sp,n.x*sp+n.y*cp,n.z);p=vec3(p.x*cy+p.z*sy,p.y,p.z*cy-p.x*sy);n=vec3(n.x*cy+n.z*sy,n.y,n.z*cy-n.x*sy);
  vW=p+iP.xyz;vN=n;vU=uv;gl_Position=uwp(vW,vPa);}`;
export const FISH_F=`precision highp sampler2DArray;`+UW_F+/* glsl */`uniform sampler2D uAt;uniform float uSpc;varying vec3 vW,vN;varying vec2 vU;varying float vPa;void main(){if(vW.y>uSeaY+.03)discard;vec3 a=texture2D(uAt,vU).rgb;gl_FragColor=uwl(a,normalize(vN),vW,vPa,uSpc);}`;
export const REEF_V=UW_V+/* glsl */`attribute vec4 aC;uniform float uTime;varying vec3 vW,vN;varying vec3 vC;varying vec2 vU;varying float vPa;void main(){vec4 w=modelMatrix*vec4(position,1.);float s=aC.a*.045;w.x+=s*(sin(uTime*.9+w.x*2.1+w.z*1.3)+.35*sin(uTime*2.3+w.z*5.));w.z+=s*.8*cos(uTime*.75+w.z*2.4+w.x);vW=w.xyz;vN=mat3(modelMatrix)*normal;vC=aC.rgb*aC.rgb;vU=uv;gl_Position=uwp(vW,vPa);}`;
/* corals: painted pictures; black points with see-through picture = the soft dark halo on the sand round the rocks */
export const REEF_F=`precision highp sampler2DArray;`+UW_F+/* glsl */`uniform sampler2D uRa,uNoise;varying vec3 vW,vN,vC;varying vec2 vU;varying float vPa;void main(){vec4 t=texture2D(uRa,vU);if(vC.r+vC.g+vC.b<1e-5){if(uRefr<.5)discard;gl_FragColor=vec4(0.,0.,0.,t.a);return;}if(t.a<.5)discard;float ed=1.;if(uRefr>.5){float dp=mix(1.15,2.7,smoothstep(.42,.62,.5+(texture2D(uNoise,vW.xz*.0021+.13).r-.5)*.70));vec2 mq=vW.xz-vec2(.09,-4.20);dp=mix(dp,1.30,exp(-dot(mq,mq)/8.));float hb=vW.y-uSeaY+dp;if(hb<-.004)discard;ed=smoothstep(-.004,.016,hb+(texture2D(uNoise,vW.xz*2.7).g-.5)*.012);}vec4 o=uwl(t.rgb*vC,normalize(vN),vW,vPa,.04);gl_FragColor=uRefr>.5?o*ed:o;}`;
export const PILE_V=UW_V+/* glsl */`varying vec3 vW,vN;varying vec2 vU;varying float vPa;
#ifdef USE_INSTANCING
#endif
void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
vec4 w=modelMatrix*p;vW=w.xyz;vN=n;vU=uv;gl_Position=uwp(vW,vPa);}`;
export const PILE_F=`precision highp sampler2DArray;`+UW_F+/* glsl */`uniform sampler2D uMap,uNoise;uniform vec3 uTint;uniform float uAlg;varying vec3 vW,vN;varying vec2 vU;varying float vPa;void main(){float d=max(uSeaY-vW.y,0.);if(uRefr>.5){if(vW.y>uSeaY+.02)discard;float dp=mix(1.15,2.7,smoothstep(.42,.62,.5+(texture2D(uNoise,vW.xz*.0021+.13).r-.5)*.70));vec2 mq=vW.xz-vec2(.09,-4.20);dp=mix(dp,1.30,exp(-dot(mq,mq)/8.));if(d>dp)discard;}vec3 a=texture2D(uMap,vU).rgb*uTint;float m=texture2D(uNoise,vU*vec2(1.3,.5)+vW.xz*.7).r;float g=uAlg*smoothstep(-.05,.35,d)*smoothstep(.30,.62,m+.18*smoothstep(1.4,.2,d));a=mix(a,mix(vec3(.15,.17,.085),vec3(.34,.29,.20),smoothstep(.35,.7,texture2D(uNoise,vU*3.7+vW.zx).g)),g*.88);gl_FragColor=uwl(a,normalize(vN),vW,vPa,.02);}`;
/* the sea bed as real ground, for divers */
export const BED_V=UW_V+/* glsl */`uniform sampler2D uNoise;varying vec3 vW;varying float vPa;float fb(vec2 p){return .5+(textureLod(uNoise,p,0.).r-.5)*.70;}void main(){vec3 w=position;float dp=mix(1.15,2.7,smoothstep(.42,.62,fb(w.xz*.0021+.13)));{vec2 mq=w.xz-vec2(.09,-4.20);dp=mix(dp,1.30,exp(-dot(mq,mq)/8.));}w.y=uSeaY-dp-.10*(fb(w.xz*.05+.3)-.5)-.04*(fb(w.xz*.31)-.5);vW=w;gl_Position=uwp(w,vPa);}`;
export const BED_F=`precision highp sampler2DArray;`+UW_F+/* glsl */`uniform sampler2D uNoise,uSand,uReef;varying vec3 vW;varying float vPa;float fb(vec2 p){return .5+(texture2D(uNoise,p).r-.5)*.70;}
void main(){vec2 q=vW.xz;float n1=fb(q*.012),n2=fb(q*.05+.3),n3=fb(q*.19);float reef=smoothstep(.55,.66,n1*.55+n2*.45)*smoothstep(.30,.52,n3+.1);vec3 sand=texture2D(uSand,q*.14).rgb*mix(.86,1.05,n3)*vec3(.93,.80,.77)*(.80+.40*texture2D(uSand,q*.71+.3).g*1.4);vec3 rf=texture2D(uReef,q*.10).rgb*mix(.45,1.1,n2)*(.6+1.2*texture2D(uReef,q*.57).g);
  vec3 n=normalize(vec3((texture2D(uNoise,q*.42).r-.5)*.8+(texture2D(uNoise,q*2.1).g-.5)*.35,1.,(texture2D(uNoise,q*.42+.5).b-.5)*.8));gl_FragColor=uwl(mix(sand,rf,reef*.9),n,vW,vPa,0.);}`;
/* the surface seen from below: a bright window straight above, a mirror further out */
export const SUB_F=`precision highp sampler2DArray;`+COMMON+/* glsl */`uniform sampler2DArray uA,uB;uniform sampler2D uNoise;uniform vec2 uSl;uniform vec3 uScat,uSeaL,uNs;varying vec3 vW;
vec3 fr(sampler2DArray s,vec2 p,float T,float o){float f=fract(uTime/T+o)*48.,i=floor(f);return mix(texture(s,vec3(p,i)).xyz,texture(s,vec3(p,mod(i+1.,48.))).xyz,f-i);}
void main(){vec3 v=vW-cameraPosition;float D=length(v);v/=D;vec2 p=vW.xz;const mat2 R=mat2(.8,.6,-.6,.8);vec2 s=(fr(uA,p/26.,8.,0.).xy*2.-1.)*uSl.x*.55+(fr(uB,p/5.7,4.,0.).xy*2.-1.)*uSl.y*.85+(fr(uB,R*p/2.3,2.6,.4).xy*2.-1.)*uSl.y*R*.6*exp(-D*.05);
  vec3 n=normalize(vec3(s.x,-1.,s.y));float c1=max(dot(-v,n),0.),k=1.-1.769*(1.-c1*c1);vec3 deep=uScat*3.1+uSeaL*vec3(.015,.050,.055);vec3 r=reflect(v,n);vec3 bed=mix(deep,uSeaL*vec3(.16,.27,.27),smoothstep(-.05,-.8,r.y));vec3 c;
  if(k<=0.)c=bed;else{vec3 t=refract(v,n,1.33);float F=.02+.98*pow(1.-sqrt(k),5.);vec3 sk=skyTex(normalize(vec3(t.x,max(t.y,.02),t.z)),2.)*uNs;float sn=pow(max(dot(normalize(t),uSun),0.),160.);c=mix(sk*vec3(.62,.86,.90)+uSeaL*sn*9.,bed,F);}
  gl_FragColor=vec4(fin(c*uOut),1.);}`;
export const SHAFT_V=/* glsl */`attribute vec4 aR;uniform float uTime,uSeaY;uniform vec3 uSun;varying vec2 vU;varying float vA;void main(){vec3 c=cameraPosition;vec2 o=(aR.xy-.5)*15.;vec2 g=mod(o-c.xz+7.5,15.)-7.5+c.xz;vec3 d=normalize(vec3(-uSun.x*.6,-1.,-uSun.z*.6));vec3 top=vec3(g.x,uSeaY,g.y);vec3 p=top+d*(1.-uv.y)*3.4;vec3 r=normalize(cross(d,normalize(p-c)));p+=r*position.x*(.07+.20*aR.z)*(1.+1.6*(1.-uv.y));vU=uv;float q=length(g-c.xz);vA=(.5+.5*sin(uTime*(.5+aR.w)+aR.z*20.))*smoothstep(7.4,4.5,q)*smoothstep(.4,1.6,q);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
export const SHAFT_F=COMMON+/* glsl */`uniform vec3 uSeaL;varying vec2 vU;varying float vA;void main(){float q=1.-abs(vU.x*2.-1.);float e=q*q*(3.-2.*q);e*=e*smoothstep(0.,.8,vU.y)*smoothstep(1.,.86,vU.y);vec3 c=uSeaL*vec3(.55,.86,.84)*e*vA*.060*uOut*uEV;gl_FragColor=vec4(c,0.);}`;
export const MOTE_V=/* glsl */`attribute vec4 aR;uniform float uTime,uSeaY;varying float vA;varying vec2 vU;void main(){vec3 c=cameraPosition;vec3 o=aR.xyz*6.+vec3(sin(uTime*.11+aR.w*30.),-uTime*.012+sin(uTime*.2+aR.w*9.)*.2,cos(uTime*.09+aR.w*17.))*.5;vec3 p=mod(o-c+3.,6.)-3.+c;p.y=min(p.y,uSeaY-.02);float d=length(p-c);vA=smoothstep(3.,1.6,d)*smoothstep(.15,.5,d)*(.4+.6*aR.w);vU=position.xy;vec4 q=viewMatrix*vec4(p,1.);q.xy+=position.xy*(.0016+.0024*aR.w);gl_Position=projectionMatrix*q;}`;
export const MOTE_F=COMMON+/* glsl */`uniform vec3 uSeaL;varying float vA;varying vec2 vU;void main(){float r=length(vU);if(r>1.)discard;gl_FragColor=vec4(fin(uSeaL*.55*uOut),vA*(1.-r*r)*.42);}`;
