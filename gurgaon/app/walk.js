// walking: where one may stand, sliding along furniture, finding a way to a spot, keys, joystick, drag to look
const un=(r,n)=>{const a=new Uint8Array(n);let i=0;for(const[v,k]of r){a.fill(v,i,i+k);i+=k}return a};
export class Nav{
  constructor(J){Object.assign(this,{c:J.c,x0:J.x0,y0:J.y0,w:J.w,h:J.h,rooms:J.rooms,see:J.see});const n=J.w*J.h;this.g=un(J.grid,n);this.area=un(J.area,n);
    // distance to the nearest place one cannot stand (two sweeps)
    const d=this.d=new Float32Array(n),w=J.w,h=J.h,B=1e3;for(let i=0;i<n;i++)d[i]=this.g[i]?B:0;const m=(i,j,k)=>{const v=d[j]+k;if(v<d[i])d[i]=v};
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!d[i])continue;if(x)m(i,i-1,1);else d[i]=0;if(y){m(i,i-w,1);if(x)m(i,i-w-1,1.414);if(x<w-1)m(i,i-w+1,1.414)}}
    for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;if(!d[i])continue;if(x<w-1)m(i,i+1,1);if(y<h-1){m(i,i+w,1);if(x<w-1)m(i,i+w+1,1.414);if(x)m(i,i+w-1,1.414)}}
    for(let i=0;i<n;i++)d[i]*=J.c}
  ix(x,y){const i=Math.floor((x-this.x0)/this.c),j=Math.floor((y-this.y0)/this.c);return i<0||j<0||i>=this.w||j>=this.h?-1:j*this.w+i}
  room(x,y){const i=this.ix(x,y);const v=i<0?0:this.area[i];return v?this.rooms[v-1]:null}
  dist(x,y){ // smooth
    const u=(x-this.x0)/this.c-.5,v=(y-this.y0)/this.c-.5,i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>=this.w-1||j>=this.h-1)return 0;const a=u-i,b=v-j,k=j*this.w+i,d=this.d;
    return(d[k]*(1-a)+d[k+1]*a)*(1-b)+(d[k+this.w]*(1-a)+d[k+this.w+1]*a)*b}
  grad(x,y){const e=.05,a=this.dist(x+e,y)-this.dist(x-e,y),b=this.dist(x,y+e)-this.dist(x,y-e),l=Math.hypot(a,b)||1;return[a/l,b/l]}
  move(p,dx,dy){ // p is changed; slides along what is in the way
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.02));dx/=n;dy/=n;
    for(let s=0;s<n;s++){let x=p.x+dx,y=p.y+dy;const lo=.012;
      if(this.dist(x,y)<lo){const[gx,gy]=this.grad(p.x,p.y),k=dx*gx+dy*gy;x=p.x+dx-gx*Math.min(k,0);y=p.y+dy-gy*Math.min(k,0);
        if(this.dist(x,y)<lo){if(this.dist(p.x+dx,p.y)>=lo){x=p.x+dx;y=p.y}else if(this.dist(p.x,p.y+dy)>=lo){x=p.x;y=p.y+dy}else return}}
      p.x=x;p.y=y}}
  near(x,y,r=1.2){let b=null,bd=r;const n=Math.ceil(r/this.c),i0=Math.floor((x-this.x0)/this.c),j0=Math.floor((y-this.y0)/this.c);
    for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){const u=i0+i,v=j0+j;if(u<0||v<0||u>=this.w||v>=this.h)continue;const k=v*this.w+u;if(this.d[k]<.03)continue;const d=Math.hypot(i,j)*this.c;if(d<bd){bd=d;b=[this.x0+(u+.5)*this.c,this.y0+(v+.5)*this.c]}}return b}
  sight(ax,ay,bx,by,g=this.area){const n=Math.ceil(Math.hypot(bx-ax,by-ay)/this.c*1.5);for(let i=1;i<n;i++){const k=this.ix(ax+(bx-ax)*i/n,ay+(by-ay)*i/n);if(k<0||!g[k])return false}return true}
  clear(ax,ay,bx,by,m=.05){const n=Math.ceil(Math.hypot(bx-ax,by-ay)/.03);for(let i=0;i<=n;i++)if(this.dist(ax+(bx-ax)*i/n,ay+(by-ay)*i/n)<m)return false;return true}
  path(ax,ay,bx,by){ // A* with a liking for the middle of the way, then pulled straight
    const s=this.near(ax,ay,.8),t=this.near(bx,by,1.6);if(!s||!t)return null;const w=this.w,N=w*this.h,G=new Float32Array(N).fill(1e9),P=new Int32Array(N).fill(-1),S=this.ix(...s),E=this.ix(...t),ex=E%w,ey=(E/w)|0,H=[];
    const push=(i,f)=>{H.push([f,i]);let k=H.length-1;while(k){const p=(k-1)>>1;if(H[p][0]<=H[k][0])break;[H[p],H[k]]=[H[k],H[p]];k=p}},pop=()=>{const r=H[0],l=H.pop();if(H.length){H[0]=l;let k=0;for(;;){let c=2*k+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[c][0]>=H[k][0])break;[H[c],H[k]]=[H[k],H[c]];k=c}}return r};
    G[S]=0;push(S,0);const D=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
    while(H.length){const[f,i]=pop();if(i===E)break;const x=i%w,y=(i/w)|0,g=G[i];if(f>g+Math.hypot(x-ex,y-ey)+1e-3)continue;for(const[a,b,l]of D){const u=x+a,v=y+b;if(u<0||v<0||u>=w||v>=this.h)continue;const j=v*w+u,d=this.d[j];if(d<.02)continue;const q=g+l*(1+.9*Math.max(0,1-d/.30));if(q<G[j]-1e-4){G[j]=q;P[j]=i;push(j,q+Math.hypot(u-ex,v-ey))}}}
    if(P[E]<0&&E!==S)return null;let R=[],i=E;while(i>=0){R.push([this.x0+(i%w+.5)*this.c,this.y0+(((i/w)|0)+.5)*this.c]);i=P[i]}R.reverse();
    const O=[R[0]];let a=0;while(a<R.length-1){let b=Math.min(R.length-1,a+90);while(b>a+1&&!this.clear(...R[a],...R[b],.07))b--;O.push(R[b]);a=b}O[0]=[ax,ay];return O}
}
export class Controls{
  constructor(el,hooks){Object.assign(this,{el,hooks,yaw:0,pitch:0,vx:0,vy:0,ty:0,tp:0,keys:{},joy:null,enabled:true});const P=this.P=new Map();
    const k=(e,v)=>{if(e.target.closest?.('input,textarea,button,a')&&v&&/^(Enter| )$/.test(e.key))return;const c=e.code;if(/^(Key[WASDQE]|Arrow\w+|Shift\w*)$/.test(c)){this.keys[c]=v;if(v&&!/Shift/.test(c)){hooks.manual();if(/Arrow/.test(c))e.preventDefault()}}else if(v)hooks.key?.(e)};
    addEventListener('keydown',e=>k(e,true));addEventListener('keyup',e=>k(e,false));addEventListener('blur',()=>{this.keys={}});
    el.addEventListener('pointerdown',e=>{if(e.button>1)return;try{el.setPointerCapture(e.pointerId)}catch{}P.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now(),far:0});hooks.touch?.()});
    el.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p){hooks.hover?.(e.clientX,e.clientY);return}const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;p.far=Math.max(p.far,Math.hypot(p.x-p.x0,p.y-p.y0));if(!this.enabled)return;
      if(P.size===2){const a=[...P.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(this.pin)hooks.zoom?.(this.pin/d);this.pin=d;return}
      if(p.far>6){hooks.look?.();const s=(e.pointerType==='touch'?.0056:.0034)*hooks.fov()/66;this.ty+=dx*s;this.tp+=dy*s;this.tp=Math.max(-1.25,Math.min(1.1,this.tp))}});
    const up=e=>{const p=P.get(e.pointerId);P.delete(e.pointerId);this.pin=0;if(p&&e.type==='pointerup'&&p.far<8&&performance.now()-p.t<450)hooks.tap(e.clientX,e.clientY)};
    el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('wheel',e=>{e.preventDefault();hooks.zoom?.(Math.exp(e.deltaY*.0008))},{passive:false});el.addEventListener('contextmenu',e=>e.preventDefault())}
  stick(box,knob){ // joystick for the thumb
    let id=null,cx,cy;const R=44,set=(x,y)=>{const l=Math.hypot(x,y),k=l>R?R/l:1;x*=k;y*=k;knob.style.transform=`translate(${x}px,${y}px)`;const m=Math.min(1,l/R);this.joy=m<.12?null:[x/R,y/R]};
    box.addEventListener('pointerdown',e=>{id=e.pointerId;box.setPointerCapture(id);const r=box.getBoundingClientRect();cx=r.left+r.width/2;cy=r.top+r.height/2;set(e.clientX-cx,e.clientY-cy);this.hooks.manual();box.classList.add('on');this.hooks.touch?.();e.preventDefault()});
    box.addEventListener('pointermove',e=>{if(e.pointerId===id)set(e.clientX-cx,e.clientY-cy)});const up=e=>{if(e.pointerId===id){id=null;this.joy=null;knob.style.transform='';box.classList.remove('on')}};box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up)}
  set(yaw,pitch=0){this.yaw=this.ty=yaw;this.pitch=this.tp=pitch}
  step(dt){const K=this.keys;if(K.KeyQ||K.ArrowLeft)this.ty-=-1.7*dt;if(K.KeyE||K.ArrowRight)this.ty+=-1.7*dt;const s=1-Math.exp(-dt*16);this.yaw+=(this.ty-this.yaw)*s;this.pitch+=(this.tp-this.pitch)*s;
    let f=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0),r=(K.KeyD?1:0)-(K.KeyA?1:0),v=K.ShiftLeft||K.ShiftRight?2.1:1.25;if(this.joy){r=this.joy[0];f=-this.joy[1];v=1.45}else{const l=Math.hypot(f,r)||1;f/=Math.max(1,l);r/=Math.max(1,l)}
    if(!this.enabled)f=r=0;const c=Math.cos(this.yaw),n=Math.sin(this.yaw),wx=(c*f+n*r)*v,wy=(n*f-c*r)*v,a=1-Math.exp(-dt*(f||r?7:10));this.vx+=(wx-this.vx)*a;this.vy+=(wy-this.vy)*a;return[this.vx*dt,this.vy*dt]}
}
