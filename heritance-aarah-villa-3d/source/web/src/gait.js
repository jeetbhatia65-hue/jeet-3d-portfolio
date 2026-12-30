/* walking without sliding : one small engine for everybody who walks.
   A person only ever moves forward, in the direction of the hips, and only with steps. The foot on the ground stays where it was put
   (two-bone solution for hip, knee and ankle), and a standing person who turns or shifts takes real steps to do so. */
export const clamp=(x,a,b)=>x<a?a:x>b?b:x,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const PAR=[-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,16,0,18,19,20];
export const qmul=(a,ai,b,bi,o,oi)=>{const x=a[ai],y=a[ai+1],z=a[ai+2],w=a[ai+3],X=b[bi],Y=b[bi+1],Z=b[bi+2],W=b[bi+3];o[oi]=w*X+x*W+y*Z-z*Y;o[oi+1]=w*Y-x*Z+y*W+z*X;o[oi+2]=w*Z+x*Y-y*X+z*W;o[oi+3]=w*W-x*X-y*Y-z*Z};
export const qrot=(q,i,x,y,z,o,k)=>{const a=q[i],b=q[i+1],c=q[i+2],w=q[i+3],tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x);o[k]=x+w*tx+b*tz-c*ty;o[k+1]=y+w*ty+c*tx-a*tz;o[k+2]=z+w*tz+a*ty-b*tx};
const V3=()=>new Float32Array(3),Q4=()=>new Float32Array(4),tq=Q4();
export const qarc=(a,b,o)=>{const x=a[1]*b[2]-a[2]*b[1],y=a[2]*b[0]-a[0]*b[2],z=a[0]*b[1]-a[1]*b[0],w=1+a[0]*b[0]+a[1]*b[1]+a[2]*b[2],l=1/Math.max(Math.hypot(x,y,z,w),1e-6);o[0]=x*l;o[1]=y*l;o[2]=z*l;o[3]=w*l};      // shortest turn from one unit vector to another
const qax=(n,a,o)=>{const s=Math.sin(a/2);o[0]=n[0]*s;o[1]=n[1]*s;o[2]=n[2]*s;o[3]=Math.cos(a/2)};
const sub=(P,a,b,o)=>{o[0]=P[a]-P[b];o[1]=P[a+1]-P[b+1];o[2]=P[a+2]-P[b+2]},len=v=>Math.hypot(v[0],v[1],v[2]),nrm=v=>{const l=1/Math.max(len(v),1e-9);v[0]*=l;v[1]*=l;v[2]*=l;return v};
/* read a motion at a moment: quaternions of all joints and the place of the hips */
export function sample(c,t,q,p){const n=c.n,m=c.j*4;let f=(t*c.fps)%n;if(f<0)f+=n;const i=Math.min(n-1,f|0),k=f-i,j=c.once&&i===n-1?i:(i+1)%n,a=i*m,b=j*m,A=c.Q;for(let o=0;o<m;o+=4){const d=A[a+o]*A[b+o]+A[a+o+1]*A[b+o+1]+A[a+o+2]*A[b+o+2]+A[a+o+3]*A[b+o+3],s=d<0?-k:k,r=1-k;let x=A[a+o]*r+A[b+o]*s,y=A[a+o+1]*r+A[b+o+1]*s,z=A[a+o+2]*r+A[b+o+2]*s,w=A[a+o+3]*r+A[b+o+3]*s;const l=1/Math.sqrt(x*x+y*y+z*z+w*w);q[o]=x*l;q[o+1]=y*l;q[o+2]=z*l;q[o+3]=w*l}
  for(let h=0;h<3;h++)p[h]=c.P[i*3+h]*(1-k)+c.P[j*3+h]*k}
export function mixq(q1,q2,w,p1,p2,from=0,to=q1.length){for(let o=from;o<to;o+=4){const d=q1[o]*q2[o]+q1[o+1]*q2[o+1]+q1[o+2]*q2[o+2]+q1[o+3]*q2[o+3],s=d<0?-w:w,r=1-w;let x=q1[o]*r+q2[o]*s,y=q1[o+1]*r+q2[o+1]*s,z=q1[o+2]*r+q2[o+2]*s,k=q1[o+3]*r+q2[o+3]*s;const l=1/Math.sqrt(x*x+y*y+z*z+k*k);q1[o]=x*l;q1[o+1]=y*l;q1[o+2]=z*l;q1[o+3]=k*l}if(p1)for(let j=0;j<3;j++)p1[j]=p1[j]*(1-w)+p2[j]*w}
/* two-bone solution. H K A: joints (indices x3 in P); T: where the end joint should be; W: turns of upper and lower bone are corrected in place */
const u=V3(),v=V3(),n=V3(),w=V3(),qa=Q4(),qb=Q4(),qt=Q4(),e=V3();
export function twoBone(P,W,h,k,a,T,pole){const H=h*3,K=k*3,A=a*3;sub(P,K,H,u);sub(P,A,K,v);const l1=len(u),l2=len(v);w[0]=T[0]-P[H];w[1]=T[1]-P[H+1];w[2]=T[2]-P[H+2];const d=clamp(len(w),Math.abs(l1-l2)+.02,(l1+l2)*.9992);
  n[0]=u[1]*v[2]-u[2]*v[1];n[1]=u[2]*v[0]-u[0]*v[2];n[2]=u[0]*v[1]-u[1]*v[0];if(len(n)<1e-3*l1*l2&&pole){n[0]=pole[0];n[1]=pole[1];n[2]=pole[2]}nrm(n);
  const c0=clamp((u[0]*v[0]+u[1]*v[1]+u[2]*v[2])/(l1*l2),-1,1),c1=clamp((d*d-l1*l1-l2*l2)/(2*l1*l2),-1,1),s=Math.sign((u[1]*v[2]-u[2]*v[1])*n[0]+(u[2]*v[0]-u[0]*v[2])*n[1]+(u[0]*v[1]-u[1]*v[0])*n[2])||1;
  qax(n,Math.acos(c1)-Math.acos(c0)*s,qa);qrot(qa,0,v[0],v[1],v[2],v,0);      // bend the knee
  e[0]=u[0]+v[0];e[1]=u[1]+v[1];e[2]=u[2]+v[2];nrm(e);nrm(w);qarc(e,w,qb);      // swing the whole leg
  qmul(qb,0,qa,0,qt,0);const x=W[k*4],y=W[k*4+1],z=W[k*4+2],r=W[k*4+3];e[0]=x;e[1]=y;e[2]=z;tq[0]=x;tq[1]=y;tq[2]=z;tq[3]=r;qmul(qt,0,tq,0,W,k*4);for(let i=0;i<4;i++)tq[i]=W[h*4+i];qmul(qb,0,tq,0,W,h*4);
  qrot(qb,0,u[0],u[1],u[2],u,0);qrot(qb,0,v[0],v[1],v[2],v,0);for(let i=0;i<3;i++){P[K+i]=P[H+i]+u[i];P[A+i]=P[K+i]+v[i]}}
/* walking motions were recorded while really moving: take that movement out (the walker adds it back, metre by metre) and point them straight ahead */
export function level(c){if(!(c.v>0)||c.lv)return c;const n=c.n,P=c.P,sl=k=>(2*P[(n-1)*3+k]-P[(n-2)*3+k]-P[k])/n,sx=sl(0),sz=sl(2),a=-Math.atan2(sx,sz),C=Math.cos(a),S=Math.sin(a),r=[0,Math.sin(a/2),0,Math.cos(a/2)],o=Q4();let mx=0,mz=0;
  for(let i=0;i<n;i++){const x=P[i*3]-sx*i,z=P[i*3+2]-sz*i;P[i*3]=x*C+z*S;P[i*3+2]=-x*S+z*C;mx+=P[i*3]/n;mz+=P[i*3+2]/n;for(let b=0;b<c.j;b++){const k=(i*c.j+b)*4;for(let q=0;q<4;q++)tq[q]=c.Q[k+q];qmul(r,0,tq,0,o,0);for(let q=0;q<4;q++)c.Q[k+q]=o[q]}}
  for(let i=0;i<n;i++){P[i*3]-=mx;P[i*3+2]-=mz}c.v=Math.hypot(sx,sz)*c.fps;c.lv=1;return c}
/* when is which foot on the ground?  worked out once per walking motion */
export function contacts(c,rig){level(c);const b=new Body(rig),q=new Float32Array(c.j*4),p=V3(),N=c.n,F=[[],[]],pos={x:0,y:0,z:0};let lo=9;
  for(let i=0;i<N;i++){sample(c,i/c.fps,q,p);pos.z=c.v*rig.hip*i/c.fps;b.fk(pos,0,q,p);[16,20].forEach((a,s)=>{const A=a*3,T=A+3,ha=b.P[A+1]-rig.J[A+1],ht=b.P[T+1]-rig.J[T+1];lo=Math.min(lo,ha,ht);F[s].push([ha,ht,b.P[A],b.P[A+2],b.P[T],b.P[T+2]])})}
  const V0=c.v*rig.hip,ct=[new Uint8Array(N),new Uint8Array(N)],stride=V0*N/c.fps;
  for(let s=0;s<2;s++)for(let i=0;i<N;i++){const a=F[s][i],m=F[s][(i+N-1)%N],o=F[s][(i+1)%N],dz=(i===0?stride:0)+(i===N-1?stride:0),va=Math.hypot(o[2]-m[2],o[3]-m[3]+dz)*c.fps/2,vt=Math.hypot(o[4]-m[4],o[5]-m[5]+dz)*c.fps/2;
    const heel=a[0]-lo<.035&&va<V0*.42,toe=a[1]-lo<.030&&vt<V0*.42;ct[s][i]=heel?1:toe?2:0}
  // fill single gaps
  for(let s=0;s<2;s++)for(let i=0;i<N;i++){const a=ct[s][(i+N-1)%N],o=ct[s][(i+1)%N];if(!ct[s][i]&&a&&o)ct[s][i]=a;else if(ct[s][i]&&!a&&!o)ct[s][i]=0}
  let best=[9,9],mid=[0,0];for(let i=0;i<N;i++){const d=Math.abs(F[0][i][3]-F[1][i][3]);for(let s=0;s<2;s++)if(ct[s][i]&&!ct[1-s][i]&&d<best[s]){best[s]=d;mid[s]=i/c.fps}}
  c.ct=ct;c.mid=mid;c.lo=lo;return c}
export const onGround=(c,s,t)=>{let f=(t*c.fps)%c.n;if(f<0)f+=c.n;return c.ct[s][Math.min(c.n-1,Math.round(f)%c.n)]};

const bq=Q4(),o3=V3(),T3=V3(),yq=Q4();
export class Body{
  constructor(rig){this.r=rig;const k=this.n=rig.par.length;this.W=new Float32Array(k*4);this.X=new Float32Array(k*4);this.P=new Float32Array(k*3);this.sh=null;this.ft=[0,1].map(()=>({on:0,x:0,z:0,yaw:0,ox:0,oz:0,oa:0,w:0,toe:0,st:null}));this.busy=0}
  /* bones from turns */
  fk(pos,yaw,q,p){const r=this.r,W=this.W,X=this.X,P=this.P,J=r.J,A=r.A,pr=r.par;bq[0]=0;bq[1]=Math.sin(yaw/2);bq[2]=0;bq[3]=Math.cos(yaw/2);qrot(bq,0,p[0]*r.hip,p[1]*r.hip,p[2]*r.hip,o3,0);P[0]=pos.x+o3[0];P[1]=pos.y+o3[1]+(this.sh||0);P[2]=pos.z+o3[2];
    for(let b=0;b<this.n;b++)qmul(bq,0,q,b*4,W,b*4);this.chain(0)}
  chain(from=0){const r=this.r,W=this.W,X=this.X,P=this.P,J=r.J,A=r.A,pr=r.par;for(let b=from;b<this.n;b++){const o=b*4,j=b*3;qmul(W,o,A,o,X,o);if(b){const s=pr[b]*3;qrot(X,pr[b]*4,J[j]-J[s],J[j+1]-J[s+1],J[j+2]-J[s+2],o3,0);P[j]=P[s]+o3[0];P[j+1]=P[s+1]+o3[1];P[j+2]=P[s+2]+o3[2]}}}
  one(b){const o=b*4,j=b*3,r=this.r,s=r.par[b]*3,J=r.J;qmul(this.W,o,r.A,o,this.X,o);qrot(this.X,r.par[b]*4,J[j]-J[s],J[j+1]-J[s+1],J[j+2]-J[s+2],o3,0);for(let i=0;i<3;i++)this.P[j+i]=this.P[s+i]+o3[i]}
  /* keep the feet where they stand. walk: {c: motion, t: moment} or null when standing */
  feet(dt,yaw,walk,first){const P=this.P,W=this.W,J=this.r.J,g=this.ground||0,dip=this.dip||0;let low=9;      // dip: how far the hips are lowered on purpose, with bent knees
    for(const a of[16,20]){low=Math.min(low,P[a*3+1]-J[a*3+1]-g+dip,P[a*3+4]-J[a*3+4]-g+dip)}
    if(this.sh===null||first){this.sh=(this.sh||0)-low;for(let b=0;b<this.n;b++)P[b*3+1]-=low;low=0;for(const f of this.ft){f.on=0;f.w=0;f.st=null}}else this.sh+=-low*(1-Math.exp(-dt*13));
    const want=[];
    for(let s=0;s<2;s++){const a=(s?20:16)*3,f=this.ft[s],ax=P[a],az=P[a+2],tx=P[a+3],tz=P[a+5],fy=Math.atan2(tx-ax,tz-az),ha=P[a+1]-J[a+1]-g,ht=P[a+4]-J[a+4]-g,q=want[s]={ax,az,tx,tz,fy,ha,ht,lift:0};
      if(walk){const c=onGround(walk.c,s,walk.t);f.st=null;
        if(c&&!f.on){f.on=1;f.toe=0;f.yaw=fy+f.oa*f.w;f.x=ax+f.ox*f.w;f.z=az+f.oz*f.w}
        else if(!c&&f.on){f.on=0;f.ox=q.X===undefined?f.x-ax:0;f.oz=f.z-az;f.oa=wrap(f.yaw-fy);f.w=1;if(f.toe){const r=wrap(f.yaw-fy),C=Math.cos(r),S=Math.sin(r),dx=ax-tx,dz=az-tz;f.ox=f.tx+dx*C+dz*S-ax;f.oz=f.tz-dx*S+dz*C-az}f.toe=0}
        if(f.on&&!f.toe&&ha-ht>.018){const r=wrap(f.yaw-fy),C=Math.cos(r),S=Math.sin(r),dx=tx-ax,dz=tz-az;f.toe=1;f.tx=f.x+dx*C+dz*S;f.tz=f.z-dx*S+dz*C}      // the heel comes up: from now on the ball of the foot stays
      }else{f.toe=0;if(!f.on){f.on=1;f.x=ax+f.ox*f.w;f.z=az+f.oz*f.w;f.yaw=fy+f.oa*f.w;f.w=0}}
    }
    if(!walk){// standing: a foot that is no longer under the body is lifted and put down again
      const D=want.map((q,s)=>{const f=this.ft[s];return Math.hypot(q.ax-f.x,q.az-f.z)/.105+Math.abs(wrap(q.fy-f.yaw))/.40});const st=this.ft.findIndex(f=>f.st);
      if(st<0){const s=D[0]>=D[1]?0:1;if(D[s]>1){const f=this.ft[s];f.st={t:0,d:clamp(.27+.10*Math.min(D[s],2.4),.30,.52),x:f.x,z:f.z,yaw:f.yaw,h:.028+.016*Math.min(D[s],3)}}}
      this.busy=Math.max(D[0],D[1])}
    for(let s=0;s<2;s++){const f=this.ft[s],q=want[s],h=s?18:14,a=h+2;let x=q.ax,z=q.az,yw=q.fy,y=P[a*3+1];
      if(f.st){const k=f.st;k.t=Math.min(1,k.t+dt/k.d);const m=sst(.08,.95,k.t);f.x=k.x+(q.ax-k.x)*m;f.z=k.z+(q.az-k.z)*m;f.yaw=k.yaw+wrap(q.fy-k.yaw)*m;q.lift=Math.sin(Math.PI*k.t)*k.h;if(k.t>=1)f.st=null}
      if(f.on){const r=wrap(f.yaw-q.fy);let X=f.x,Z=f.z;if(f.toe){const C=Math.cos(r),S=Math.sin(r),dx=q.ax-q.tx,dz=q.az-q.tz;X=f.tx+dx*C+dz*S;Z=f.tz-dx*S+dz*C}
        const ex=X-q.ax,ez=Z-q.az,d=Math.hypot(ex,ez);if(d>.24&&walk){const k=.24/d;x+=ex*k;z+=ez*k;f.x-=ex*(1-k);f.z-=ez*(1-k);if(f.toe){f.tx-=ex*(1-k);f.tz-=ez*(1-k)}}else{x=X;z=Z}yw=f.yaw;f.w=1;
        y-=Math.min(q.ha,q.ht)*(f.st?0:1);y+=q.lift;if(!walk&&!f.st)y=Math.max(y,J[a*3+1]+g)}
      else{f.w=Math.max(0,f.w-dt/.17);const m=f.w*f.w*(3-2*f.w);x+=f.ox*m;z+=f.oz*m;yw+=f.oa*m;const lo=Math.min(q.ha,q.ht);if(lo<0)y-=lo}
      T3[0]=x;T3[1]=y;T3[2]=z;pl[0]=Math.cos(yaw);pl[1]=0;pl[2]=-Math.sin(yaw);twoBone(P,W,h,h+1,a,T3,pl);
      const r=wrap(yw-q.fy);if(Math.abs(r)>1e-4){yq[0]=yq[2]=0;yq[1]=Math.sin(r/2);yq[3]=Math.cos(r/2);for(const b of[a,a+1]){for(let i=0;i<4;i++)tq[i]=W[b*4+i];qmul(yq,0,tq,0,W,b*4)}}
      for(let b=h;b<h+4;b++){const o=b*4;qmul(W,o,this.r.A,o,this.X,o)}const j=(a+1)*3,i=a*3;qrot(this.X,a*4,J[j]-J[i],J[j+1]-J[i+1],J[j+2]-J[i+2],o3,0);for(let k=0;k<3;k++)P[j+k]=P[i+k]+o3[k];
      // the bones of hip, knee: places from the solved chain
    }}
  /* 3x4 matrices for the graphics card */
  write(B){const X=this.X,P=this.P,J=this.r.J;for(let b=0;b<this.n;b++){const o=b*4,j=b*3,x=X[o],y=X[o+1],z=X[o+2],w=X[o+3],a=J[j],e=J[j+1],f=J[j+2],xx=x*x,yy=y*y,zz=z*z,q=b*12;
      let r0=1-2*(yy+zz),r1=2*(x*y-z*w),r2=2*(x*z+y*w);B[q]=r0;B[q+1]=r1;B[q+2]=r2;B[q+3]=P[j]-(r0*a+r1*e+r2*f);r0=2*(x*y+z*w);r1=1-2*(xx+zz);r2=2*(y*z-x*w);B[q+4]=r0;B[q+5]=r1;B[q+6]=r2;B[q+7]=P[j+1]-(r0*a+r1*e+r2*f);r0=2*(x*z-y*w);r1=2*(y*z+x*w);r2=1-2*(xx+yy);B[q+8]=r0;B[q+9]=r1;B[q+10]=r2;B[q+11]=P[j+2]-(r0*a+r1*e+r2*f)}}}
const pl=V3();

/* where to go, how fast, which way to look: turned into steps. Places in metres, x and z on the floor, yaw 0 looks along +z */
export class Walker{
  constructor(x,z,yaw,c,o={}){this.x=x;this.z=z;this.yaw=yaw;this.c=c;this.hip=o.hip||1;this.v=0;this.s=0;this.t=0;this.on=false;this.amp=1;this.turning=false;this.acc=o.acc||1.15;this.dec=o.dec||1.7;this.rate=o.rate||2.3;this.still=0;this.w=0;this.side=0;this.min=o.min||.34;this.top=o.top||9}
  get v0(){return this.c.v*this.hip}
  /* (vx,vz): wish, metres per second. face: direction to look in while standing, or null */
  drive(dt,vx,vz,face,busy=0){const sp=Math.min(Math.hypot(vx,vz),this.top);
    if(!this.on){this.v=0;this.s=Math.max(0,this.s-dt/.32);this.still+=dt;let e=0;
      if(sp>this.min*.8){const h=Math.atan2(vx,vz);e=wrap(h-this.yaw);if(Math.abs(e)<.80&&this.s<.35){this.on=true;this.still=0;const m=this.c.mid;this.t=m[e>0?1:0]+.02;this.amp=.55;this.turning=false}else this.turning=true}
      else if(face!==null&&face!==undefined){e=wrap(face-this.yaw);if(Math.abs(e)>.24)this.turning=true;else if(Math.abs(e)<.03)this.turning=false}else this.turning=false;
      // turn no faster than the feet can follow
      if(this.turning){const k=clamp(1.75-busy*.55,0.12,1),w=clamp(e*3.2,-1.9,1.9)*k;this.w+=(w-this.w)*Math.min(1,dt*7);const d=this.w*dt;this.yaw+=Math.abs(d)>Math.abs(e)?e:d}else{this.w*=Math.exp(-dt*9);this.yaw+=this.w*dt}
      this.yaw=wrap(this.yaw);return}
    const h=sp>.02?Math.atan2(vx,vz):this.yaw,e=wrap(h-this.yaw),w=clamp(e*3.4,-this.rate,this.rate)*sst(0,.5,this.v+.18);this.w+=(w-this.w)*Math.min(1,dt*8);this.yaw=wrap(this.yaw+this.w*dt);
    let to=sp*Math.max(.25,Math.cos(e));const stop=sp<this.min*.55;if(!stop)to=Math.max(to,this.min);this.v+=clamp((stop?0:to)-this.v,-dt*this.dec,dt*this.acc);
    this.s=Math.min(1,this.s+dt/.30);const r=this.v/this.v0,want=clamp(Math.pow(Math.max(r,.02),.55),.46,1);this.amp+=(want-this.amp)*Math.min(1,dt*6);
    this.x+=Math.sin(this.yaw)*this.v*dt;this.z+=Math.cos(this.yaw)*this.v*dt;this.t+=this.v*dt/(this.v0*this.amp);this.dist=(this.dist||0)+this.v*dt;
    if(stop&&this.v<.16){this.on=false;this.v=0;this.turning=false}}
  /* how much of the walking motion shows */
  get mix(){return Math.min(1,this.s*this.s*(3-2*this.s)*Math.min(1,this.amp))}}
