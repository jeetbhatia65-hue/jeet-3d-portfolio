/* arms that move like arms.
   A gesture is a pose of the hand, seen from his chest: where the wrist is, how the palm is turned, how far the elbow swings out, how the fingers are bent.
   Gestures lie on top of each other like sheets, and each one comes in with the smooth start and the soft end of a real movement, so there is never a jump.
   The elbow always bends the way an elbow bends, the upper arm stays in front of the shoulders, and the wrist never folds further than a wrist can. */
import {clamp,sst,qmul,qrot} from './gait.js';
const v3=()=>new Float32Array(3),q4=()=>new Float32Array([0,0,0,1]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2]);
const cross=(a,b,o)=>{const x=a[1]*b[2]-a[2]*b[1],y=a[2]*b[0]-a[0]*b[2],z=a[0]*b[1]-a[1]*b[0];o[0]=x;o[1]=y;o[2]=z;return o};
const nrm=a=>{const l=1/Math.max(len(a),1e-9);a[0]*=l;a[1]*=l;a[2]*=l;return a};
const set=(o,x,y,z)=>{o[0]=x;o[1]=y;o[2]=z;return o};
const conj=(q,o)=>{o[0]=-q[0];o[1]=-q[1];o[2]=-q[2];o[3]=q[3];return o};
const turn=(q,a,o)=>{qrot(q,0,a[0],a[1],a[2],o,0);return o};
const axis=(n,a,o)=>{const s=Math.sin(a/2);o[0]=n[0]*s;o[1]=n[1]*s;o[2]=n[2]*s;o[3]=Math.cos(a/2);return o};
export const slerp=(a,ai,b,bi,k,o,oi)=>{let d=a[ai]*b[bi]+a[ai+1]*b[bi+1]+a[ai+2]*b[bi+2]+a[ai+3]*b[bi+3];const g=d<0?-1:1;d=Math.min(1,d*g);let p=1-k,q=k*g;if(d<.9995){const t=Math.acos(d),s=1/Math.sin(t);p=Math.sin((1-k)*t)*s;q=Math.sin(k*t)*s*g}
  const x=a[ai]*p+b[bi]*q,y=a[ai+1]*p+b[bi+1]*q,z=a[ai+2]*p+b[bi+2]*q,w=a[ai+3]*p+b[bi+3]*q,l=1/Math.hypot(x,y,z,w);o[oi]=x*l;o[oi+1]=y*l;o[oi+2]=z*l;o[oi+3]=w*l};
/* turn that carries the unit vectors x,y,z onto these three */
const basis=(x,y,z,o)=>{const a=x[0],b=y[1],c=z[2],t=a+b+c;let s;if(t>0){s=Math.sqrt(t+1)*2;o[3]=s/4;o[0]=(y[2]-z[1])/s;o[1]=(z[0]-x[2])/s;o[2]=(x[1]-y[0])/s}
  else if(a>b&&a>c){s=Math.sqrt(1+a-b-c)*2;o[3]=(y[2]-z[1])/s;o[0]=s/4;o[1]=(y[0]+x[1])/s;o[2]=(z[0]+x[2])/s}else if(b>c){s=Math.sqrt(1+b-a-c)*2;o[3]=(z[0]-x[2])/s;o[0]=(y[0]+x[1])/s;o[1]=s/4;o[2]=(z[1]+y[2])/s}
  else{s=Math.sqrt(1+c-a-b)*2;o[3]=(x[1]-y[0])/s;o[0]=(z[0]+x[2])/s;o[1]=(z[1]+y[2])/s;o[2]=s/4}return o};
/* the curve of a natural movement: slow start, fast middle, slow end */
export const mj=x=>{x=clamp(x,0,1);return x*x*x*(10-15*x+6*x*x)};
/* fingers: bend of the three joints from the knuckle outwards, thumb first; last number: how far they spread */
const D=Math.PI/180,FG={
  open:[[0,0,0],[-3,0,0],[-1,2,1],[2,5,2],[5,9,4],6],                 // offered palm: easy, not stretched (a hand at rest is already a little curved)
  soft:[[8,10,8],[16,24,12],[20,29,14],[24,33,16],[27,36,18],2],
  pre:[[-4,8,6],[24,34,16],[26,36,17],[28,38,18],[30,40,18],3],     // just before taking hold
  bar:[[26,24,20],[58,74,34],[61,77,36],[64,79,36],[67,80,36],0],   // round a rod
  hook:[[12,16,12],[30,62,34],[33,64,36],[36,66,36],[39,67,36],0],  // in a flat pull
  tip:[[8,12,8],[-7,-5,-2],[2,6,3],[26,36,18],[33,43,21],1],         // finger tips on a lever or a button
  flat:[[2,4,2],[-2,1,1],[-1,2,1],[1,4,2],[3,7,3],2]};              // hand laid on the chest, or on a door
class Pose{constructor(){this.p=v3();this.q=q4();this.a=0;this.f=new Float32Array(60);this.on=0}
  copy(o){this.p.set(o.p);this.q.set(o.q);this.a=o.a;this.f.set(o.f);this.on=o.on;return this}}

export class Arm{
  constructor(body,J,s){this.b=body;this.s=s;this.sg=s?-1:1;const c=6+4*s;this.c=c;this.u=c+1;this.f=c+2;this.h=c+3;this.k0=22+15*s;
    const jv=(a,b)=>set(v3(),J[a*3]-J[b*3],J[a*3+1]-J[b*3+1],J[a*3+2]-J[b*3+2]);const b1=jv(this.f,this.u),b2=jv(this.h,this.f);this.l1=len(b1);this.l2=len(b2);this.L=this.l1+this.l2;nrm(b1);nrm(b2);this.b2=b2;
    const h=nrm(cross(b1,b2,v3()));this.U=conj(basis(b1,h,cross(b1,h,v3()),q4()),q4());this.F=conj(basis(b2,h,cross(b2,h,v3()),q4()),q4());
    // the hand at rest: along the fingers, out of the palm, and across it
    const k=this.k0,f=nrm(jv(k+6,this.h)),a=nrm(jv(k+3,k+12)),n=nrm(cross(f,a,v3()));if(n[0]*this.sg>0)for(let i=0;i<3;i++)n[i]=-n[i];this.f0=f;this.n0=n;this.H=conj(basis(f,n,cross(f,n,v3()),q4()),q4());
    // axes round which each finger joint closes
    this.fx=[];for(let i=0;i<5;i++)for(let j=0;j<3;j++){const m=k+i*3+j,d=nrm(j<2?jv(m+1,m):jv(m,m-1));let e;if(i)e=nrm(cross(d,n,v3()));else{const t=nrm(cross(d,nrm(set(v3(),n[0]*.55-a[0]*.85,n[1]*.55-a[1]*.85,n[2]*.55-a[2]*.85)),v3()));e=t}this.fx.push({m,e})}
    this.sp=n;this.FP={};for(const g in FG){const o=this.FP[g]=new Float32Array(60),t=q4(),r=q4(),w=q4();for(let i=0;i<5;i++){r.set([0,0,0,1]);axis(n,(i-2)*FG[g][5]*D*.5*this.sg*(i?1:0),w);qmul(w,0,r,0,r,0);for(let j=0;j<3;j++){axis(this.fx[i*3+j].e,FG[g][i][j]*D,t);qmul(r,0,t,0,r,0);o.set(r,(i*3+j)*4)}}}
    this.S=[];this.free=new Pose();this.out=new Pose();this.tmp=new Pose();this.act=0;this.miss=0;this.end=v3()}
  get busy(){return this.S.length>0&&!(this.S.length===1&&this.S[0].k==='free')}
  get top(){return this.S.at(-1)}
  get kind(){const t=this.S.at(-1);return t?t.k:'free'}
  /* a new movement on top of what the arm does now. T: seconds, w: wait before it starts */
  put(k,o={}){const t=this.S.at(-1);if(k==='free'&&(!t||t.k==='free'))return null;const m={k,T:.8,x:0,w:0,g:new Pose(),...o};if(m.w)m.x=-m.w/m.T;m.g.on=k==='free'?0:1;this.S.push(m);if(this.S.length>9)this.S.splice(0,1);return m}
  /* a direction or a distance of the world, seen from his chest */
  loc(x,y,z,o){const W=this.b.W;for(let i=0;i<4;i++)cl[i]=W[12+i];conj(cl,cl);qrot(cl,0,x,y,z,o,0);return o}
  clear(){this.S.length=0;this.act=0}
  /* where the arm of the recorded motion is, seen from the chest */
  measure(){const{b,free:g}=this,P=b.P,W=b.W,U=this.u*3,E=this.f*3,H=this.h*3;for(let i=0;i<4;i++)ci[i]=W[12+i];conj(ci,ci);set(t1,P[H]-P[U],P[H+1]-P[U+1],P[H+2]-P[U+2]);turn(ci,t1,g.p);set(t2,P[E]-P[U],P[E+1]-P[U+1],P[E+2]-P[U+2]);turn(ci,t2,t2);
    nrm(set(ax,...g.p));this.pole(ax,er);const d=dot(t2,ax);set(t3,t2[0]-ax[0]*d,t2[1]-ax[1]*d,t2[2]-ax[2]*d);if(len(t3)<.004)g.a=0;else{nrm(t3);cross(er,t3,t1);g.a=Math.atan2(dot(t1,ax),dot(er,t3))}
    qmul(ci,0,W,this.h*4,g.q,0);conj(set4(qa,W,this.h*4),qa);for(let i=0;i<15;i++)qmul(qa,0,W,(this.k0+i)*4,g.f,i*4)}
  /* the side on which an elbow hangs: down, a little out and a little back */
  pole(a,o){set(o,.42*this.sg,-.80,-.42);const d=dot(o,a);o[0]-=a[0]*d;o[1]-=a[1]*d;o[2]-=a[2]*d;if(len(o)<1e-3)set(o,this.sg,0,0);return nrm(o)}
  /* bones for a pose of the hand. p: wrist seen from the shoulder, in the chest's own directions */
  solve(g,U,F,lim){const d0=len(g.p),d=clamp(d0,this.L*.30,this.L*.992);nrm(set(ax,...g.p));this.pole(ax,er);if(g.a){axis(ax,g.a,qa);turn(qa,er,er)}
    const c=(this.l1*this.l1+d*d-this.l2*this.l2)/(2*this.l1*d),s=Math.sqrt(Math.max(0,1-c*c));for(let i=0;i<3;i++){t1[i]=ax[i]*c+er[i]*s;t2[i]=(ax[i]*d-t1[i]*this.l1)/this.l2;this.end[i]=ax[i]*d}nrm(t2);nrm(cross(er,ax,t3));
    // what a wrist can do: at most `lim` away from the line of the forearm
    if(lim){turn(g.q,this.f0,t4);const a=Math.acos(clamp(dot(t4,t2),-1,1));if(a>lim){nrm(cross(t4,t2,t5));axis(t5,a-lim,qa);qmul(qa,0,g.q,0,g.q,0)}}
    cross(t1,t3,t4);basis(t1,t3,t4,qa);qmul(qa,0,this.U,0,U,0);cross(t2,t3,t4);basis(t2,t3,t4,qa);qmul(qa,0,this.F,0,F,0);
    // half of the turn of the hand happens in the forearm
    conj(F,qa);qmul(qa,0,g.q,0,qb,0);let a=2*Math.atan2(qb[0]*this.b2[0]+qb[1]*this.b2[1]+qb[2]*this.b2[2],qb[3]);a=Math.atan2(Math.sin(a),Math.cos(a));axis(this.b2,clamp(a,-1.9,1.9)*.55,qa);qmul(F,0,qa,0,F,0);return d0-d}
  /* between two poses: the wrist swings round the shoulder in an arc and stays nearer to the body on its way */
  mix(a,b,x,m,o){const k=mj(x);if(k<=0){o.copy(a);return}if(k>=1){o.copy(b);o.on=b.on;return}const ra=len(a.p),rb=len(b.p);nrm(set(t1,...a.p));nrm(set(t2,...b.p));let c=clamp(dot(t1,t2),-1,1),th=Math.acos(c);const r=ra+(rb-ra)*k-this.L*(m.arc??.15)*clamp(th/1.5,0,1)*Math.sin(Math.PI*k);
    if(th<1e-3)set(t3,...t2);else{const s=1/Math.sin(th),p=Math.sin((1-k)*th)*s,q=Math.sin(k*th)*s;for(let i=0;i<3;i++)t3[i]=t1[i]*p+t2[i]*q}
    for(let i=0;i<3;i++)o.p[i]=t3[i]*r;if(m.off){const w=Math.sin(Math.PI*clamp(x*1.7,0,1));for(let i=0;i<3;i++)o.p[i]+=m.off[i]*w}
    slerp(a.q,0,b.q,0,mj((x-.05)/.95),o.q,0);let da=b.a-a.a;da=Math.atan2(Math.sin(da),Math.cos(da));o.a=a.a+da*k;const kf=m.k==='free'?sst(0,.45,x):m.grip?0:mj((x-.12)/.80);for(let i=0;i<60;i+=4)slerp(a.f,i,b.f,i,kf,o.f,i);
    if(m.grip){const p=this.FP.pre,e=sst(.12,.62,x),q=sst(.80,1,x);for(let i=0;i<60;i+=4){slerp(a.f,i,p,i,e,o.f,i);slerp(o.f,i,b.f,i,q,o.f,i)}}o.on=a.on+(b.on-a.on)*k}
  step(dt){for(const m of this.S)m.x+=dt/m.T;for(let i=this.S.length-1;i>0;i--)if(this.S[i].x>=1){this.S.splice(0,i);break}if(this.S.length===1&&this.S[0].k==='free'&&this.S[0].x>=1)this.S.length=0}
  /* goal(m,arm): fills m.g for this moment. Returns how far the hand stays short of its goal */
  apply(goal){const b=this.b;if(!this.S.length){this.act=0;this.miss=0;return 0}const W=b.W;this.measure();const o=this.out.copy(this.free);let lim=0;
    for(const m of this.S){if(m.x<=0)continue;if(m.k==='free')m.g.copy(this.free);else goal(m,this);this.mix(o,m.g,m.x,m,this.tmp);o.copy(this.tmp);lim+=((m.lim??.62)-lim)*mj(m.x)}
    this.act=o.on;if(o.on<=0){this.miss=0;return 0}
    for(let i=0;i<4;i++)cw[i]=W[12+i];conj(cw,ci);
    // the collar bone helps a little: forward when he reaches, up when the arm goes up
    const r=len(o.p)/this.L,e=o.p[1]/Math.max(len(o.p),1e-6);axis(set(t1,0,1,0),-this.sg*.24*sst(.84,1.02,r)*sst(-.2,.5,o.p[2]/this.L)*o.on,qa);axis(set(t1,0,0,1),this.sg*.17*sst(-.35,.75,e)*o.on,qb);qmul(qa,0,qb,0,qa,0);qmul(cw,0,qa,0,qa,0);qmul(qa,0,ci,0,qa,0);set4(qb,W,this.c*4);qmul(qa,0,qb,0,W,this.c*4);b.one(this.c);
    {const P=b.P,U=this.u*3;set(t1,P[U],P[U+1],P[U+2]);b.one(this.u);set(t1,P[U]-t1[0],P[U+1]-t1[1],P[U+2]-t1[2]);turn(ci,t1,t1);for(let i=0;i<3;i++)o.p[i]-=t1[i]*o.on}      // the hand stays where it is while the shoulder moves
    // the recorded pose, seen through the same sum, tells how far the bones are turned about their own length; that is kept while the gesture comes in
    this.solve(this.tmp.copy(this.free),fu,ff,0);conj(fu,fu);conj(ff,ff);set4(qb,W,this.u*4);qmul(ci,0,qb,0,qb,0);qmul(fu,0,qb,0,fu,0);set4(qb,W,this.f*4);qmul(ci,0,qb,0,qb,0);qmul(ff,0,qb,0,ff,0);
    this.miss=this.solve(o,ou,of,o.on>.5?Math.max(lim,.4):0);slerp(I4,0,fu,0,1-o.on,fu,0);slerp(I4,0,ff,0,1-o.on,ff,0);qmul(ou,0,fu,0,ou,0);qmul(of,0,ff,0,of,0);
    qmul(cw,0,ou,0,W,this.u*4);qmul(cw,0,of,0,W,this.f*4);qmul(cw,0,o.q,0,W,this.h*4);for(let i=0;i<15;i++){set4(qa,W,this.h*4);qmul(qa,0,o.f,i*4,W,(this.k0+i)*4)}
    b.one(this.u);b.one(this.f);b.one(this.h);for(let i=0;i<15;i++)b.one(this.k0+i);return this.miss}
  /* hand turned so that the fingers point along f and the palm looks along n (both seen from the chest) */
  palm(f,n,o){nrm(f);const d=dot(f,n);set(t4,n[0]-f[0]*d,n[1]-f[1]*d,n[2]-f[2]*d);nrm(t4);cross(f,t4,t5);basis(f,t4,t5,qa);qmul(qa,0,this.H,0,o,0);return o}}
const t1=v3(),t2=v3(),t3=v3(),t4=v3(),t5=v3(),ax=v3(),er=v3(),qa=q4(),qb=q4(),ci=q4(),cw=q4(),cl=q4(),fu=q4(),ff=q4(),ou=q4(),of=q4(),I4=q4();
const set4=(o,a,i)=>{o[0]=a[i];o[1]=a[i+1];o[2]=a[i+2];o[3]=a[i+3];return o};
export const VM={v3,q4,dot,len,cross,nrm,set,conj,turn,axis,basis,set4};
