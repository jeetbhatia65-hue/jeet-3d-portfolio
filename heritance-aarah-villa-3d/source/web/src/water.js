/* running water: two basins, the bath and the rain shower */
import * as THREE from 'three';
import {COMMON} from './glsl.js';
const VS=`varying vec3 vW,vN;varying vec2 vU;uniform float uTime;`;
const ENV=/* glsl */`uniform samplerCube uEnv;uniform vec3 uB0,uB1,uBP,uAm;
vec3 bx(vec3 p,vec3 R){vec3 a=(uB1-p)/R,b=(uB0-p)/R,m=max(a,b);return p+R*max(min(min(m.x,m.y),m.z),0.)-uBP;}`;
/* a falling stream : gets thinner and faster on its way down, with small waves running along it */
const ST_V=VS+/* glsl */`uniform float uH,uR,uV0,uK,uA,uZ;uniform vec3 uO;uniform vec2 uX;varying float vV;
void main(){float v=position.y,a=position.x*6.28318;float d=uH*v,sp=sqrt(uV0*uV0+19.6*d),t=(sp-uV0)/9.8;float r=uR*sqrt(uK)*sqrt(uV0/sp)*(1.+.10*sin(d*95.-uTime*46.)*v+.09*sin(a*2.+d*60.-uTime*31.)+.05*sin(a*3.-uTime*17.+d*140.));
  vec3 p=uO+vec3(uX.x*t+cos(a)*r+.0009*sin(uTime*9.+d*30.)*v,-d,uX.y*t+sin(a)*r+.0009*sin(uTime*7.3+d*26.)*v);vN=vec3(cos(a),.12*sin(d*95.-uTime*46.),sin(a));vW=p;vU=vec2(position.x,d);vV=v;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const ST_F=COMMON+ENV+/* glsl */`varying vec3 vW,vN;varying vec2 vU;varying float vV;uniform float uK,uF,uT,uFoam;uniform sampler2D uNoise;
void main(){if(vV>uF||vV<uT)discard;vec3 v=normalize(vW-cameraPosition),n=normalize(vN);if(dot(n,v)>0.)n=-n;float nv=max(dot(-v,n),0.);
  float s1=texture2D(uNoise,vec2(vU.x*1.0,vU.y*1.1-uTime*1.9)).r,s2=texture2D(uNoise,vec2(vU.x*2.+.3,vU.y*2.3-uTime*2.6)).g;float st=smoothstep(.46,.72,s1*.55+s2*.45);
  n=normalize(n+vec3(s1-.5,0.,s2-.5)*.7);float F=.03+.97*pow(1.-nv,4.);vec3 refl=textureLod(uEnv,bx(vW,reflect(v,n)),1.2).rgb,rfr=textureLod(uEnv,bx(vW,refract(v,n,.75)),2.2).rgb;
  float foam=uFoam*(.35+.65*st);vec3 c=mix(rfr*vec3(.86,.95,.95),refl*1.25,F);c=mix(c,uAm*vec3(1.55,1.62,1.62),foam*.62);
  float al=clamp(.26+F*.75+foam*.55,0.,.94)*smoothstep(0.,.02,vV+.02);gl_FragColor=vec4(fin(c*uIn),al);}`;
/* water surface of the tub and the little pools in the basins, with rings spreading from where the stream lands */
const SU_V=/* glsl */`varying vec3 vWP;varying float vR;void main(){vWP=position;vR=uv.x;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
export const RIP=/* glsl */`uniform vec4 uRip;vec2 rip(vec2 p,float t){vec2 d=p-uRip.xy;float r=length(d)+1e-4;float a=uRip.z*exp(-r*uRip.w)*(sin(r*78.-t*15.)+.6*sin(r*131.-t*23.+1.)+.4*sin(r*47.-t*9.));return d/r*a;}`;
const SU_F=COMMON+ENV+RIP+/* glsl */`varying vec3 vWP;varying float vR;uniform float uAl,uFm;uniform vec3 uTi;uniform sampler2D uNoise;
void main(){vec3 v=normalize(vWP-cameraPosition);vec2 p=vWP.xz;float t=uTime;vec2 s=vec2(sin(p.x*31.+t*.9)+sin(p.y*23.-t*.7+p.x*9.),cos(p.y*29.+t*.8)+sin(p.x*17.+t*.6+p.y*13.))*.0035+rip(p,t)*.5;vec3 n=normalize(vec3(s.x,1.,s.y));
  float f=.02+.98*pow(1.-max(dot(-v,n),0.),5.);vec3 c=textureLod(uEnv,bx(vWP,reflect(v,n)),1.).rgb;vec2 q=p-uRip.xy;float r=length(q);float nn=texture2D(uNoise,q*9.+vec2(t*.21,-t*.17)).r*.6+texture2D(uNoise,q*23.-vec2(t*.3,t*.13)).g*.4;
  float fm=uFm*smoothstep(.42,.66,nn+.30*exp(-r*r*900.))*exp(-r*r*330.);float k=dot(s,vec2(.8,.6))*7.;
  gl_FragColor=vec4(fin((c*f+uTi*uAm*(.16+.10*k)*uAl*4.+uAm*1.5*fm)*uIn),clamp(f+uAl*(1.-f)+fm*.8,0.,1.));}`;
/* drops thrown up where water lands */
const DR_V=/* glsl */`attribute vec4 aR;uniform float uTime,uK,uSz,uRate;uniform vec3 uO;uniform vec2 uSp;varying vec2 vU;varying float vA;
void main(){float t0=uTime*uRate*(.8+.4*aR.w)+aR.x*7.,n=floor(t0),t=fract(t0)/uRate;float h1=fract(sin(n*12.9+aR.x*78.2)*43758.5),h2=fract(sin(n*39.3+aR.y*11.1)*24634.6),h3=fract(sin(n*73.1+aR.z*51.7)*13758.3);float a=h1*6.283;vec3 p=uO+vec3(cos(a),0.,sin(a))*(uSp.x*h2+(.10+.25*h3)*t*uSp.y)+vec3(0.,(.35+.65*h3)*uSp.y*t-4.9*t*t,0.);
  float al=step(h2*.999,uK)*step(uO.y-.001,p.y)*(1.-smoothstep(.75,1.,fract(t0)));vA=al;vU=position.xy;vec4 q=viewMatrix*vec4(p,1.);q.xy+=position.xy*uSz*(.5+h2)*al;gl_Position=projectionMatrix*q;}`;
const DR_F=COMMON+/* glsl */`varying vec2 vU;varying float vA;uniform vec3 uAm;void main(){float r=length(vU);if(r>1.||vA<.02)discard;float hi=smoothstep(.45,.1,length(vU-vec2(-.3,.35)));gl_FragColor=vec4(fin(uAm*(1.1+3.2*hi)*uIn),vA*(.30+.55*hi+.25*smoothstep(.6,1.,r)));}`;
/* rain from the shower head: each nozzle gives a thin jet that breaks into drops */
const RN_V=/* glsl */`attribute vec4 aR;uniform float uTime,uH;uniform vec3 uO;varying vec2 vU;varying float vD,vI;
void main(){float d=(1.-position.y)*.5*uH;float dr=1.+.10*d/uH;vec3 p=uO+vec3(aR.x*dr,-d,aR.y*dr);p.xz+=.0022*vec2(sin(uTime*13.+aR.z*50.+d*9.),cos(uTime*11.+aR.z*31.+d*8.))*d;vec4 q=viewMatrix*vec4(p,1.);q.x+=position.x*mix(.0010,.0017,smoothstep(.1,.8,d))*max(1.,-q.z*.75);vU=vec2(position.x,d);vD=d;vI=aR.z;gl_Position=projectionMatrix*q;}`;
const RN_F=COMMON+/* glsl */`varying vec2 vU;varying float vD,vI;uniform float uF,uT;uniform vec3 uAm;
void main(){float v0=1.9,t=(sqrt(v0*v0+19.6*vD)-v0)/9.8;if(t>uF||t<uT)discard;float rate=11.+vI*5.,ph=fract((uTime-t)*rate+vI*17.);float duty=mix(1.05,.34,smoothstep(.10,.75,vD));float on=smoothstep(0.,.10,ph)*smoothstep(duty,duty-.12,ph);if(duty>1.)on=1.;
  float e=1.-abs(vU.x);float g=.55+.45*sin(ph*6.28+vI*40.);gl_FragColor=vec4(fin(uAm*(1.05+2.4*g*e)*uIn),on*smoothstep(0.,.45,e)*mix(.62,.40,smoothstep(.1,1.,vD)));}`;
/* wet floor and mist */
const WF_F=COMMON+ENV+/* glsl */`varying vec3 vW;uniform float uW,uK;uniform sampler2D uNoise;
float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec2 p=vW.xz;vec2 s=vec2(0.);float L=0.;for(int k=0;k<3;k++){float sc=9.+4.*float(k);vec2 g=p*sc+float(k)*7.3,i=floor(g);for(int a=0;a<4;a++){vec2 o=i+vec2(a&1,a>>1)-.5*step(fract(g),vec2(.5));vec2 c=floor(o+.5);float t=uTime*(2.4+hh(c)*1.6)+hh(c+3.)*9.,n=floor(t),f=t-n;vec2 q=c+vec2(hh(c+n),hh(c+n+5.))-g;float r=length(q);float w=sin((r-f*1.1)*34.)*exp(-abs(r-f*1.1)*15.)*(1.-f);s+=q/max(r,.01)*w;L+=w*w;}}
  s*=.05*uK;vec3 n=normalize(vec3(s.x+(texture2D(uNoise,p*1.7).r-.5)*.05,1.,s.y+(texture2D(uNoise,p*1.7+.4).g-.5)*.05)),v=normalize(vW-cameraPosition);float f=.025+.975*pow(1.-max(dot(-v,n),0.),5.);vec3 c=textureLod(uEnv,bx(vW,reflect(v,n)),.6).rgb;float pool=smoothstep(.36,.52,texture2D(uNoise,p*.9+.2).r*.7+texture2D(uNoise,p*4.).b*.3);
  gl_FragColor=vec4(fin((c*f+uAm*L*.35*uK)*uIn),clamp(f*1.3+.16+L*.3*uK,0.,1.)*uW*mix(.55,1.,pool));}`;
const MI_V=/* glsl */`attribute vec4 aR;uniform float uTime;uniform vec3 uO;varying vec2 vU;varying float vA;void main(){float t=fract(uTime*.055*(.7+aR.w*.6)+aR.x);vec3 p=uO+vec3((aR.y-.5)*.85,t*1.9,(aR.z-.5)*.60);p.x+=.10*sin(uTime*.3+aR.w*9.);vA=sin(t*3.1416);vU=position.xy;vec4 q=viewMatrix*vec4(p,1.);q.xy+=position.xy*(.32+.30*t);gl_Position=projectionMatrix*q;}`;
const MI_F=COMMON+/* glsl */`varying vec2 vU;varying float vA;uniform vec3 uAm;uniform float uK;uniform sampler2D uNoise;void main(){float r=length(vU);float n=texture2D(uNoise,vU*.16+vec2(uTime*.010,-uTime*.021)+vA).r;float a=(1.-smoothstep(.15,1.,r))*smoothstep(.30,.75,n)*vA*uK*.17;if(a<.003)discard;gl_FragColor=vec4(fin(uAm*1.5*uIn),a);}`;
export function makeWater({scene,S,V,pick,G,PROBE,Sound,low}){
  const P=PROBE.bath,Q=PROBE.shw,am={value:new THREE.Vector3(.35,.35,.34)},root=new THREE.Group();root.visible=true;scene.add(root);
  const u=(p,o)=>({...pick(),uNoise:G.uNoise,uEnv:p.env,uB0:{value:p.box[0]},uB1:{value:p.box[1]},uBP:{value:p.pos},uAm:am,...o});
  const mesh=(g,vs,fs,un,order=12)=>{const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:un,vertexShader:vs,fragmentShader:fs,transparent:true,depthWrite:false,side:THREE.DoubleSide}));m.frustumCulled=false;m.renderOrder=order;m.userData.nomask=true;m.visible=false;root.add(m);return m};
  const tubeGeo=(()=>{const na=low?10:16,nv=low?14:22,p=[],ix=[];for(let j=0;j<=nv;j++)for(let i=0;i<=na;i++)p.push(i/na,j/nv,0);for(let j=0;j<nv;j++)for(let i=0;i<na;i++){const a=j*(na+1)+i;ix.push(a,a+1,a+na+1,a+1,a+na+2,a+na+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);return g})();
  const inst=n=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const a=new Float32Array(n*4);for(let i=0;i<n*4;i++)a[i]=Math.random();g.setAttribute('aR',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;return g};
  const F={};
  const flow=(id,o,h,r,v0,foam,x,snd,sp,n)=>{const rip={value:new THREE.Vector4(o.x+x[0]*.12,o.z+x[1]*.12,0,9)};const f=F[id]={id,on:false,k:0,front:0,tail:0,o,h,snd,rip,vol:0,
    st:mesh(tubeGeo,ST_V,ST_F,u(P,{uH:{value:h},uR:{value:r},uV0:{value:v0},uK:{value:1},uO:{value:o},uX:{value:new THREE.Vector2(...x)},uF:{value:0},uT:{value:0},uFoam:{value:foam}}),13),
    dr:mesh(inst(n),DR_V,DR_F,{...pick(),uAm:am,uK:{value:0},uSz:{value:.0021},uRate:{value:3.4},uO:{value:o.clone()},uSp:{value:new THREE.Vector2(...sp)}},14)};return f};
  const disc=(cx,cz,y,rx,rz,nr=5,na=36,e=1)=>{const p=[cx,y,cz],q=[0,0],ix=[];for(let i=1;i<=nr;i++)for(let j=0;j<na;j++){const a=j/na*Math.PI*2,c=Math.cos(a),s=Math.sin(a);p.push(cx+Math.sign(c)*Math.abs(c)**e*rx*i/nr,y,cz+Math.sign(s)*Math.abs(s)**e*rz*i/nr);q.push(i/nr,0)}for(let j=0;j<na;j++)ix.push(0,1+(j+1)%na,1+j);for(let i=0;i<nr-1;i++)for(let j=0;j<na;j++){const a=1+i*na+j,b=1+i*na+(j+1)%na;ix.push(a,b,a+na,b,b+na,a+na)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(q,2));g.setIndex(ix);return g};
  const surf=(g,rip,al,ti)=>mesh(g,SU_V,SU_F,u(P,{uRip:rip,uAl:{value:al},uFm:{value:0},uTi:{value:new THREE.Vector3(...ti)}}),9.4);
  for(const [id,y] of [['A',-.10],['B',-.80]]){const o=V(3.5025,y,.6800),f=flow(id,o,.1090,.0086,1.15,.55,[-.10,0],'tap',[.010,.62],22);const lv=.5985;f.pool=surf(disc(3.452*S,-y*S,lv*S,.052*S,.074*S,5,34,.85),f.rip,.10,[.75,.92,.92]);f.pool.renderOrder=12.5}
  const T=flow('T',V(3.2730,1.35,.6130),.5,.0112,1.2,.50,[-.16,0],'tub',[.016,.95],low?26:40);
  /* tub: the outline of the inside at any height, as it was modelled */
  const lv0=.088,lv1=.330;T.level=0;T.full=false;const tubOutline=(z,a)=>{const t=Math.max(0,Math.min(1,(z-.085)/.345)),q=.55+.45*t**.8-.25*(1-t),n=.032+.012*(1-t),L=.42+.22*q-n,W=.165+.115*q-n,c=Math.cos(a),s=Math.sin(a);return[3.06+W*Math.sign(c)*Math.abs(c)**.72,1.35+L*Math.sign(s)*Math.abs(s)**.72]};
  T.surf=surf(disc(3.06*S,-1.35*S,lv0*S,.1,.1,low?7:11,64),T.rip,.13,[.62,.90,.90]);
  const setLevel=l=>{const z=lv0+(lv1-lv0)*l,p=T.surf.geometry.attributes.position,q=T.surf.geometry.attributes.uv;p.setXYZ(0,3.06*S,z*S,-1.35*S);for(let i=1;i<p.count;i++){const a=((i-1)%64)/64*Math.PI*2,[x,y]=tubOutline(z,a),k=q.getX(i);p.setXYZ(i,(3.06+(x-3.06)*k)*S,z*S,-(1.35+(y-1.35)*k)*S)}p.needsUpdate=true;T.z=z};setLevel(0);
  /* shower */
  const H={id:'S',on:false,k:0,front:0,tail:0,wet:0,mist:0,snd:'shower',vol:0};F.S=H;{const n=low?150:252,g=inst(n),a=g.attributes.aR.array;let i=0;const all=[];for(let r=1;r<=8;r++)for(let k=0;k<r*7;k++){const w=k/(r*7)*6.2832+r*.37;all.push([.016*r*Math.cos(w),-.016*r*Math.sin(w)])}for(;i<n;i++){const p=all[Math.floor(i*all.length/n)];a[i*4]=p[0];a[i*4+1]=p[1]}
    const o=V(1.350,-.865,1.6855);H.o=o;H.rn=mesh(g,RN_V,RN_F,{...pick(),uAm:am,uO:{value:o},uH:{value:o.y-.004},uF:{value:0},uT:{value:0}},14);
    H.dr=mesh(inst(low?60:120),DR_V,DR_F,{...pick(),uAm:am,uK:{value:0},uSz:{value:.0024},uRate:{value:4.2},uO:{value:new THREE.Vector3(o.x,.006,o.z)},uSp:{value:new THREE.Vector2(.165,1.0)}},14.5);
    const pg=new THREE.PlaneGeometry(1.03*S,.79*S);pg.rotateX(-Math.PI/2);pg.translate(1.53*S,.0024,.862*S);H.fl=mesh(pg,`varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,WF_F,u(Q,{uW:{value:0},uK:{value:0}}),6);
    H.mi=mesh(inst(low?6:10),MI_V,MI_F,{...pick(),uNoise:G.uNoise,uAm:am,uK:{value:0},uO:{value:new THREE.Vector3(1.50*S,.05,.86*S)}},15)}
  const near=(p,c)=>{const d=Math.hypot(p.x*S-c.x,-p.y*S-c.z);return Math.max(0,1/(1+d*d*.22)-.03)};
  let hm=false,active=false;
  return{F,root,am,hmRip:{value:new THREE.Vector4(0,0,0,9)},
    set(id,on){const f=F[id];f.on=on;if(on){f.front=0;f.tail=0;if(f.tail1)f.tail1=0}else f.tail=1e-4;active=true},
    view(a,h){am.value.set(...a);hm=h},
    empty(){T.level=0;setLevel(0)},get level(){return T.level},
    step(dt,pos,inBath){if(!active)return;let any=false;
      for(const id of ['A','B','T']){const f=F[id],un=f.st.material.uniforms;f.k+=((f.on?1:0)-f.k)*(1-Math.exp(-dt*(f.on?5:9)));if(f.on)f.front=Math.min(1.02,f.front+dt*4.2);else if(f.tail>0)f.tail=Math.min(1.05,f.tail+dt*5);
        if(id==='T'){if(f.on&&f.front>1&&!hm)f.level=Math.min(1,f.level+dt/42);const z=hm?.332:lv0+(lv1-lv0)*f.level;if(!hm&&Math.abs(z-f.z)>.0004)setLevel(f.level);f.h=(.6130-z)*S;un.uH.value=f.h;f.surf.visible=inBath&&!hm&&f.level>.002;f.surf.material.uniforms.uFm.value=f.k;f.surf.material.uniforms.uAl.value=.05+.13*Math.min(1,f.level*3)}
        const run=f.on||(f.tail>0&&f.tail<1.02);f.st.visible=run&&inBath;un.uF.value=f.front;un.uT.value=f.on?0:f.tail;un.uK.value=Math.max(.35,f.k);
        const hitz=f.o.y-f.h,land=f.on&&f.front>=1?1:0;f.land=(f.land||0)+(land-(f.land||0))*(1-Math.exp(-dt*6));f.dr.visible=f.land>.03&&inBath;const tt=(Math.sqrt(1.35+19.6*f.h)-1.16)/9.8;f.dr.material.uniforms.uO.value.set(f.o.x-(id==='T'?.16:.10)*tt,hitz+.002,f.o.z);f.dr.material.uniforms.uK.value=f.land;f.rip.value.set(f.o.x-(id==='T'?.16:.10)*tt,f.o.z,f.land*(id==='T'?.16:.24),id==='T'?5.5:20);
        if(f.pool){f.pw=(f.pw||0)+(f.land-(f.pw||0))*(1-Math.exp(-dt*(f.land>(f.pw||0)?2.5:.8)));f.pool.visible=f.pw>.02&&inBath;f.pool.material.uniforms.uFm.value=f.land;f.pool.material.uniforms.uAl.value=.12*f.pw}
        const v=f.k*near(pos,f.o)*(inBath?1:.35);if(Math.abs(v-f.vol)>.015||(v<.01&&f.vol>0)){f.vol=v<.01?0:v;Sound.loop(id==='B'?'tap':f.snd,id==='A'||id==='B'?Math.max(F.A.vol,F.B.vol):f.vol,id==='T'?1+.16*f.level:1)}
        any=any||run||f.land>.02||(f.pw||0)>.02||f.level>0}
      this.hmRip.value.copy(T.rip.value);
      const h=H;h.k+=((h.on?1:0)-h.k)*(1-Math.exp(-dt*4));if(h.on){h.front=Math.min(1.2,h.front+dt);h.tail=0}else if(h.tail>0)h.tail=Math.min(1.2,h.tail+dt);const wet=h.on&&h.front>.5?1:0;h.wet+=(wet-h.wet)*(1-Math.exp(-dt*(wet?.9:.12)));h.mist+=(wet-h.mist)*(1-Math.exp(-dt*(wet?.10:.16)));
      h.rn.visible=inBath&&(h.on||(h.tail>0&&h.tail<.8));h.rn.material.uniforms.uF.value=h.front;h.rn.material.uniforms.uT.value=h.on?0:h.tail;h.dr.visible=inBath&&h.on&&h.front>.5;h.dr.material.uniforms.uK.value=h.k;h.fl.visible=inBath&&h.wet>.01;h.fl.material.uniforms.uW.value=h.wet;h.fl.material.uniforms.uK.value=wet?h.k:0;h.mi.visible=inBath&&h.mist>.02;h.mi.material.uniforms.uK.value=h.mist;
      const v=h.k*near(pos,h.o)*(inBath?1.1:.4);if(Math.abs(v-h.vol)>.015||(v<.01&&h.vol>0)){h.vol=v<.01?0:v;Sound.loop('shower',h.vol)}
      active=any||h.on||h.wet>.005||h.mist>.01||h.vol>0}}}
