import * as THREE from 'three';
import {MeshoptSimplifier} from 'three/addons/libs/meshopt_simplifier.module.js';
let seed=11;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
const zBath=x=>3.95-Math.abs(x-2.32)*2.45/2.32,k=3.05/2.65,kh=3.05/3.95;
/* roof planes, plan units: outline, height, direction of fall */
export const P=[
 {p:[[-2.42,-.95],[-2.42,7.75],[.15,7.75],[.15,2.9]],z:(x)=>1.55+(x+2.5)*k,d:[-1,0]},
 {p:[[2.42,2.47],[2.42,7.75],[.15,7.75],[.15,2.9],[1.46,.95],[2.12,.95],[2.12,2.47]],z:(x)=>1.55+(2.8-x)*k,d:[1,0]},
 {p:[[-2.42,-1.05],[.90,-1.05],[.90,.44],[1.33,.44],[1.46,.95],[.15,2.9]],z:(x,y)=>1.55+(y+1.05)*kh,d:[0,-1]},
 {p:[[0,-1.98],[0,-1.08],[.05,-1.04],[.9,.115],[1.12,.42],[1.5,.94],[2.32,.94],[2.32,-1.98]],z:zBath,d:[-1,0]},{p:[[1.47,.90],[1.47,3.1],[2.32,3.1],[2.32,.90]],z:zBath,d:[-1,0]},
 {p:[[4.64,-1.98],[4.64,3.1],[2.32,3.1],[2.32,-1.98]],z:zBath,d:[1,0]}];
const EAVE=[[[-2.42,-1.0],[-2.42,7.75],1.64,1.64,[-1,0]],[[2.42,2.47],[2.42,7.75],1.985,1.985,[1,0]],[[-2.42,-1.05],[.86,-1.05],1.55,1.55,[0,-1]],[[0,-1.98],[0,-.98],1.5,1.5,[-1,0]],[[4.64,-1.98],[4.64,3.1],1.5,1.5,[1,0]],
 [[-2.42,7.75],[.15,7.75],1.64,4.6,[0,1]],[[2.42,7.75],[.15,7.75],1.985,4.6,[0,1]],[[0,-1.98],[2.32,-1.98],1.5,3.95,[0,-1]],[[4.64,-1.98],[2.32,-1.98],1.5,3.95,[0,-1]],[[4.64,3.1],[2.32,3.1],1.5,3.95,[0,1]],[[1.47,3.1],[2.32,3.1],3.05,3.95,[0,1]]];
export function thatchGeo(S,{step=.17,seg=1.1,fr=3}={}){
  const pos=[],nor=[],uv=[],col=[],ix=[];const W=(x,y,z)=>new THREE.Vector3(x*S,z*S,-y*S);
  const quad=(a,b,c,d,n,u0,u1,v0,v1,t0,t1)=>{const i=pos.length/3;for(const p of[a,b,c,d])pos.push(p.x,p.y,p.z);for(let j=0;j<4;j++)nor.push(n.x,n.y,n.z);uv.push(u0,v0,u1,v0,u1,v1,u0,v1);col.push(t0,1,1,t0,1,1,t1,1,1,t1,1,1);ix.push(i,i+1,i+2,i,i+2,i+3)};
  for(const q of P){const [dx,dy]=q.d,along=dx?1:0;       // across = x or y
    const e=.01,x0=q.p[0][0]+dx*-.3,y0=q.p[0][1]+dy*-.3;const g=(q.z(x0,y0)-q.z(x0+dx*e,y0+dy*e))/e,L=Math.hypot(1,g);
    const n=W(dx*g,dy*g,1).normalize(),a=q.p.map(p=>dx?p[0]*dx:p[1]*dy),lo=Math.max(...a),hi=Math.min(...a);
    const at=(s,t,l)=>{const x=dx?s*dx:t,y=dx?t:s*dy;return W(x,y,q.z(x,y)).addScaledVector(n,l)};
    for(let s=lo,row=0;s>hi+.02;s-=step/L,row++){  // courses, eave to ridge
      const cut=m=>{const xs=[];for(let i=0,j=q.p.length-1;i<q.p.length;j=i++){const A=a[i],B=a[j];if((A>m)!==(B>m)){const p=q.p[i],o=q.p[j],f=(m-A)/(B-A);xs.push(p[along]+(o[along]-p[along])*f)}}return xs.sort((u,v)=>u-v)};
      const xs=cut(s-.004);for(let i=0;i+1<xs.length;i+=2){const l0=xs[i],l1=xs[i+1],W0=l1-l0;if(W0<.02)continue;
        const len0=Math.max(.44,step+.13)/L,xt=cut(Math.max(s-len0,hi+.004));const same=xt.length===xs.length,h0=same?xt[i]:l0,h1=same?xt[i+1]:l1;
        let t=0;while(t<1-1e-4){const w=Math.min(1-t,seg*(.6+R()*.8)/W0),j=(R()-.5)*.05,top=Math.max(s-len0,hi);
        const u=R(),f=R()<.5?-1:1,uw=f*w*W0*S/1.15,ut=f*w*(h1-h0)*S/1.15,tn=.92+R()*.26,lf=.035+R()*.045,X=(f,l,h)=>l+(h-l)*f,t1=Math.min(1,t+w);
        const k0=pos.length/3;quad(at(top,X(t,h0,h1),.004),at(top,X(t1,h0,h1),.004),at(s+j,X(t1,l0,l1),lf),at(s+j*.5,X(t,l0,l1),lf),n,u,u+uw,.02,1,tn*(step>.3?.88:.72),tn*(step>.3?.97:1));
        const u0=u+(l0-h0)*0,sh=f*(h0-l0+(h1-h0-W0)*t)*S/1.15;uv[k0*2]+=sh;uv[k0*2+2]=uv[k0*2]+ut;t+=w}}}}
  // hips
  for(const [a,b,na,nb] of [[[-2.42,-1.05,1.60],[.15,2.9,4.62],[-1,0],[0,-1]],[[1.46,.95,3.13],[.15,2.9,4.62],[1,0],[0,-1]]]){const A=W(...a),B=W(...b),Lh=A.distanceTo(B);for(const [nx,ny] of[na,nb])for(let l=0;l<2;l++)for(let t=0;t<1;){const w=Math.min(1-t,(.7+R()*.5)/Lh),u=R(),h=.26+R()*.08;
    const n=W(nx,ny,1).normalize(),p=t=>A.clone().lerp(B,t).addScaledVector(new THREE.Vector3(0,1,0),.07-l*.02),dn=W(nx*h*.8,ny*h*.8,-h*.86);dn.addScaledVector(B.clone().sub(A).normalize(),-.18);quad(p(t),p(t+w),p(t+w).add(dn),p(t).add(dn),n,u,u+w*Lh/1.05,.15,1,.92,1.08);t+=w*.95}}
  for(const [A,B,z0,z1,d] of EAVE){const len=Math.hypot(B[0]-A[0],B[1]-A[1],z1-z0),rake=z0!==z1;
    for(let l=0;l<fr;l++)for(let t=0;t<1;){const w=Math.min(1-t,(.8+R()*.6)/len),h=(.20+R()*.10)*(rake?.85:1),o=.05-l*.035,sl=.42-l*.16;
      const c=(f,dn,ou)=>W(A[0]+(B[0]-A[0])*f+d[0]*ou,A[1]+(B[1]-A[1])*f+d[1]*ou,z0+(z1-z0)*f+dn);const u=R(),uw=(R()<.5?-1:1)*w*len*S/1.0,n=W(d[0],d[1],.55).normalize(),tn=.95+R()*.2-l*.18;
      quad(c(t,.045-l*.03,o),c(t+w,.045-l*.03,o),c(t+w,-h,o+h*sl),c(t,-h,o+h*sl),n,u,u+uw,.12,1,tn*.8,tn);t+=w*.94}}
  for(const [x,y0,y1,z] of [[.15,2.8,7.80,4.6],[2.32,-2.02,3.14,3.95]])for(const s of[-1,1])for(let l=0;l<2;l++)for(let y=y0;y<y1;){const w=Math.min(y1-y,.8+R()*.5),u=R(),h=.30+R()*.1+l*.06,n=W(s,0,1).normalize();
    quad(W(x-s*.03,y,z+.06-l*.02),W(x-s*.03,y+w,z+.06-l*.02),W(x+s*h,y+w,z-h*1.08+.05-l*.02),W(x+s*h,y,z-h*1.08+.05-l*.02),n,u,u+w*S/1.05,.15,1,.95,1.1);y+=w*.95}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeBoundingSphere();return g}
const yc=x=>-6.02+3*Math.sin(.06*x),th=x=>Math.atan(.18*Math.cos(.06*x));
/* thirteen more villas. Each frame only the ones in view are drawn (one shared list of positions). */
export async function buildNeighbours(scene,parts,{S,thatch,makeMat,black,low}){
  await MeshoptSimplifier.ready;
  const T=[];const place=(x,f)=>{const a=th(x),nx=-Math.sin(a),ny=Math.cos(a),y=yc(x),s=f?-1:1;T.push({x:x+s*nx*6.02,y:y+s*ny*6.02,rot:a+(f?Math.PI:0)})};
  for(const q of[-1,1,-2,2,-3,3,-4,4])place(q*10.2,false);for(const q of[14,24.5,35,-22,-33])place(q,true);
  const M=T.map(t=>new THREE.Matrix4().makeRotationY(t.rot).setPosition(t.x*S,0,-t.y*S));
  const C=new THREE.Vector3(1.0*S,1.0*S,-2.6*S),ball=M.map(m=>new THREE.Sphere(C.clone().applyMatrix4(m),8.6*S));
  const sets=[];const set=(ids)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(ids.length*16),16);a.setUsage(THREE.DynamicDrawUsage);ids.forEach((k,i)=>M[k].toArray(a.array,i*16));const s={ids,a,m:[],key:''};sets.push(s);return s};
  const all=set(M.map((_,i)=>i)),near=set([0,1]),far=set(M.map((_,i)=>i).slice(2));
  const inst=(g,m,s)=>{const im=new THREE.InstancedMesh(g,m,s.ids.length);im.instanceMatrix=s.a;im.frustumCulled=false;im.renderOrder=5;s.m.push(im);scene.add(im);return im};
  const O=(g,x,z,y)=>g.translate(x*S,z*S,-y*S);
  for(const p of parts){if(/glass|warm/.test(p.material.name))continue;p.updateWorldMatrix(true,false);
    const g=p.geometry.clone().applyMatrix4(p.matrixWorld),a=g.attributes.position,xyz=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){xyz[i*3]=a.getX(i);xyz[i*3+1]=a.getY(i);xyz[i*3+2]=a.getZ(i)}
    // drop bevels and hidden detail below 1.5 cm; nobody can see them from the next villa
    const idx=Uint32Array.from(g.index.array);const [o]=MeshoptSimplifier.simplify(idx,xyz,3,36,.015,['ErrorAbsolute']);g.setIndex(new THREE.BufferAttribute(a.count>65535?o:Uint16Array.from(o),1));inst(g,p.material.name==='sidingdark'?makeMat('sidingdark2','ext'):p.material,all)}
  inst(O(new THREE.BoxGeometry(3.7*S,2.1*S,4.4*S),.15,1.08,2.85),black,all);inst(O(new THREE.BoxGeometry(2.6*S,2.1*S,3.4*S),2.3,1.08,.5),black,all);
  const wg=new THREE.BoxGeometry(1.12*S,.05*S,4.3*S),uv=wg.attributes.uv,ps=wg.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,ps.getX(i),ps.getZ(i));
  inst(O(wg,.06,-.03,-3.5),makeMat('jetty','ext',{k:'w',lm:false}),all);
  inst(thatchGeo(S,low?{step:.42,seg:2.6,fr:2}:{step:.24,seg:1.4,fr:3}),thatch,near);inst(thatchGeo(S,{step:.42,seg:2.6,fr:2}),thatch,far);
  const F=new THREE.Frustum(),PM=new THREE.Matrix4();
  return{sets,cull(cam,mask=-1){F.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));let bits=0;for(let i=0;i<M.length;i++)if(mask>>i&1&&F.intersectsSphere(ball[i]))bits|=1<<i;
      for(const s of sets){let n=0,key=0;for(const k of s.ids)if(bits>>k&1)key|=1<<k;if(key===s.key)continue;s.key=key;for(const k of s.ids)if(key>>k&1)M[k].toArray(s.a.array,16*n++);if(n){s.a.clearUpdateRanges();s.a.addUpdateRange(0,n*16);s.a.needsUpdate=true}for(const m of s.m){m.count=n;m.visible=n>0}}},
    show(v){for(const s of sets)for(const m of s.m)m.visible=v&&(s.key===''||m.count>0)}}}

/* the lay-by next to the jetty, for the visitor's golf cart: planks, edge boards, and the posts it stands on. w = [x along the jetty in plan units, metres from its middle, height] -> metres */
export function bayGeo(S,B){
  const pt=(x,o,h)=>{const d=.18*Math.cos(.06*x),k=Math.hypot(1,d);return[x*S-d/k*o,h,-(yc(x)*S+o/k)]},st=.75,L=[];const sv=x=>-62.297-(x-2.25)*1.016/.75;
  const mk=()=>{const p=[],n=[],u=[],l=[],m=[],ix=[];return{p,n,u,l,m,ix,quad(a,b,c,d,uv,day,dusk){const i=p.length/3,e=[0,1,2].map(q=>b[q]-a[q]),f=[0,1,2].map(q=>d[q]-a[q]);let N=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];const q=Math.hypot(...N);N=N.map(v=>v/q);[a,b,c,d].forEach((v,j)=>{p.push(...v);n.push(...N);u.push(...uv[j]);l.push(...day);m.push(...dusk)});ix.push(i,i+1,i+2,i,i+2,i+3)},
    geo(lx){const g=new THREE.BufferGeometry(),f=(a,c)=>new THREE.Float32BufferAttribute(a,c);g.setAttribute('position',f(p,3));g.setAttribute('normal',f(n,3));g.setAttribute('uv',f(u,2));g.setIndex(ix);const enc=(a,q)=>f(a.map((v,i)=>i%4===3?v:Math.sqrt(v/lx[q])),4);g.userData.L=[enc(l,0),enc(m,1)];return g}}};
  // light: open to the sky by day; at sunset the low sun misses the planks
  const TOP=[[.93,.91,1.03,.92],[.215,.22,.30,0]],SID=[[.36,.40,.42,.25],[.095,.10,.125,.0]],UND=[[.10,.13,.14,0],[.03,.034,.045,0]],i0=-1.035;
  const A=mk(),E=mk();for(let x=B.x0;x<B.x1-.01;x+=st){const y=x+st;
    A.quad(pt(x,B.out,0),pt(y,B.out,0),pt(y,i0,0),pt(x,i0,0),[[B.out,sv(x)],[B.out,sv(y)],[i0,sv(y)],[i0,sv(x)]],...TOP);
    A.quad(pt(x,B.out,-.2),pt(y,B.out,-.2),pt(y,B.out,0),pt(x,B.out,0),[[B.out-.2,sv(x)],[B.out-.2,sv(y)],[B.out,sv(y)],[B.out,sv(x)]],...SID);
    A.quad(pt(x,i0,-.2),pt(y,i0,-.2),pt(y,B.out,-.2),pt(x,B.out,-.2),[[i0,sv(x)],[i0,sv(y)],[B.out,sv(y)],[B.out,sv(x)]],...UND)}
  A.quad(pt(B.x1,B.out,-.2),pt(B.x1,i0,-.2),pt(B.x1,i0,0),pt(B.x1,B.out,0),[[B.out,-.2],[i0,-.2],[i0,0],[B.out,0]],...SID);A.quad(pt(B.x0,i0,-.2),pt(B.x0,B.out,-.2),pt(B.x0,B.out,0),pt(B.x0,i0,0),[[i0,-.2],[B.out,-.2],[B.out,0],[i0,0]],...SID);
  // edge boards on the three free sides
  const board=(a,b,w,hx)=>{const h0=-.0066,h1=.0598;const q=(P,o,h)=>[P[0]+o[0],h,P[2]+o[2]],l=Math.hypot(b[0]-a[0],b[2]-a[2]),u=l;const z=[0,0,0];E.quad(q(a,z,h1),q(b,z,h1),q(b,w,h1),q(a,w,h1),[[0,0],[u,0],[u,.095],[0,.095]],...TOP);E.quad(q(a,z,h0),q(b,z,h0),q(b,z,h1),q(a,z,h1),[[0,0],[u,0],[u,.07],[0,.07]],...SID);E.quad(q(b,w,h0),q(a,w,h0),q(a,w,h1),q(b,w,h1),[[0,0],[u,0],[u,.07],[0,.07]],...SID);
    E.quad(q(a,w,h0),q(a,z,h0),q(a,z,h1),q(a,w,h1),[[0,0],[.095,0],[.095,.07],[0,.07]],...SID);E.quad(q(b,z,h0),q(b,w,h0),q(b,w,h1),q(b,z,h1),[[0,0],[.095,0],[.095,.07],[0,.07]],...SID)};
  const sub=(a,b)=>[a[0]-b[0],0,a[2]-b[2]];for(let x=B.x0;x<B.x1-.01;x+=st){const a=pt(x+.004,B.out-.055,0),b=pt(x+st-.004,B.out-.055,0);board(a,b,sub(pt(x,B.out+.040,0),pt(x,B.out-.055,0)))}
  for(const [x,s] of [[B.x0,1],[B.x1,-1]]){const w=sub(pt(x+.095/S*s,-1.8,0),pt(x,-1.8,0)),e=sub(pt(x-.02*s/S,-1.8,0),pt(x,-1.8,0)),q=(P)=>[P[0]+e[0],0,P[2]+e[2]];if(s>0)board(q(pt(x,-1.04,0)),q(pt(x,B.out-.055,0)),w);else board(q(pt(x,B.out-.055,0)),q(pt(x,-1.04,0)),w)}
  const posts=[];for(const x of[B.x0+.25,B.x0+2.4,B.x1-2.4,B.x1-.25]){const q=pt(x,B.out+.14,0);posts.push([q[0]/S,-q[2]/S,.0835])}
  return{deck:A,edge:E,posts,pt}}
