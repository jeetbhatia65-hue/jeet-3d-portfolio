/* what the butler does and says: the guided visit from the jetty to the sea, and his company when a guest explores alone */
import * as THREE from 'three';
import {clamp,wrap,sst} from './gait.js';
import {Voice} from './voice.js';
import {zoneB} from './butler.js';

export function makeEscort({btl:B,parts,V,S,VIEW,camera,UI,walls,EYE,Sound,free,low,flash}){
  const v3=(x,y,z)=>new THREE.Vector3(x,y,z),by=parts.by;let dt=0,time=0;
  /* ----- finding the way: a small map of the floor, with the distance to the nearest wall or chair ----- */
  const h=.07,gx=-2.35,gy=-7.0,nx=106,ny=206,N=nx*ny,cl=new Float32Array(N);
  (()=>{for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)cl[j*nx+i]=walls(gx+i*h,gy+j*h)?9:0;const a=h,b=h*1.4142,g=(i,j)=>i<0||j<0||i>=nx||j>=ny?0:cl[j*nx+i];
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*nx+i;if(cl[k])cl[k]=Math.min(cl[k],g(i-1,j)+a,g(i,j-1)+a,g(i-1,j-1)+b,g(i+1,j-1)+b)}for(let j=ny-1;j>=0;j--)for(let i=nx-1;i>=0;i--){const k=j*nx+i;if(cl[k])cl[k]=Math.min(cl[k],g(i+1,j)+a,g(i,j+1)+a,g(i+1,j+1)+b,g(i-1,j+1)+b)}})();
  const room=(x,y)=>{const i=Math.round((x-gx)/h),j=Math.round((y-gy)/h);return i<0||j<0||i>=nx||j>=ny?0:cl[j*nx+i]};
  const near=(x,y,r)=>{let i=clamp(Math.round((x-gx)/h),0,nx-1),j=clamp(Math.round((y-gy)/h),0,ny-1);if(cl[j*nx+i]>=r)return j*nx+i;for(let q=1;q<26;q++){let b=-1,d=1e9;for(let e=-q;e<=q;e++)for(const [u,v] of [[i+e,j-q],[i+e,j+q],[i-q,j+e],[i+q,j+e]]){if(u<0||v<0||u>=nx||v>=ny||cl[v*nx+u]<r)continue;const l=(u-i)**2+(v-j)**2;if(l<d){d=l;b=v*nx+u}}if(b>=0)return b}return j*nx+i};
  /* doors that stand open right now: nobody walks through them */
  const LEAF={wcdoor:[2.06,.41,2.73,.50],shdoor:[2.06,-.49,2.46,-.43],d1:[.62,1.0,.60,1.39],d2:[1.42,1.0,1.44,1.40],d3:[1.82,1.0,1.84,1.40],fridge:[-.46,.93,-.43,1.29],dL:[-1.60,1.0,-1.61,1.39]};let open_=[];
  const leaf=(x,y)=>{for(const l of open_){const dx=l[2]-l[0],dy=l[3]-l[1],t=clamp(((x-l[0])*dx+(y-l[1])*dy)/(dx*dx+dy*dy),0,1);if(Math.hypot(l[0]+dx*t-x,l[1]+dy*t-y)<.115)return true}return false};
  const gc=new Float32Array(N),from=new Int32Array(N),shut=new Uint8Array(N);
  function path(a,b,r=.12,av=null){open_=Object.keys(LEAF).filter(k=>by[k]?.on).map(k=>LEAF[k]);const s=near(a[0],a[1],r),t=near(b[0],b[1],r);gc.fill(1e9);shut.fill(0);const H=[],push=(k,f)=>{H.push([f,k]);let i=H.length-1;while(i){const p=(i-1)>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p}},pop=()=>{const o=H[0],l=H.pop();if(H.length){H[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[i][0]<=H[c][0])break;[H[c],H[i]]=[H[i],H[c]];i=c}}return o[1]};
    const tx=t%nx,ty=t/nx|0,he=k=>Math.hypot(k%nx-tx,(k/nx|0)-ty)*h;gc[s]=0;push(s,he(s));let ok=false;while(H.length){const k=pop();if(shut[k])continue;shut[k]=1;if(k===t){ok=true;break}const i=k%nx,j=k/nx|0;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){if(!u&&!v)continue;const x=i+u,y=j+v;if(x<0||y<0||x>=nx||y>=ny)continue;const q=y*nx+x,c=cl[q];if(c<r||shut[q])continue;const p=Math.max(0,(.34-c)/.34),m=av?Math.max(0,1-Math.hypot(gx+x*h-av[0],gy+y*h-av[1])/av[2]):0,w=(u&&v?1.4142:1)*h*(1+2.6*p*p+(m?3+22*m*m:0)+(open_.length&&leaf(gx+x*h,gy+y*h)?60:0)),g=gc[k]+w;if(g<gc[q]){gc[q]=g;from[q]=k;push(q,g+he(q))}}}
    if(!ok)return[b];const L=[];for(let k=t;;k=from[k]){L.push([gx+(k%nx)*h,gy+(k/nx|0)*h]);if(k===s)break}L.reverse();
    // pull the line tight, then round the corners
    const hit=(p,q)=>{if(!av)return false;const dx=q[0]-p[0],dy=q[1]-p[1],l=dx*dx+dy*dy||1,t=clamp(((av[0]-p[0])*dx+(av[1]-p[1])*dy)/l,0,1);return Math.hypot(p[0]+dx*t-av[0],p[1]+dy*t-av[1])};const tight=(p,q,m)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.ceil(l/.05);for(let i=1;i<n;i++)if(room(p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n)<m||open_.length&&leaf(p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n))return false;return true};const O=[L[0]];let i=0;while(i<L.length-1){let j=Math.min(L.length-1,i+70);for(;j>i+1;j--){let m=9,e=9;for(let k=i;k<=j;k+=2){m=Math.min(m,room(...L[k]));if(av)e=Math.min(e,Math.hypot(L[k][0]-av[0],L[k][1]-av[1]))}if((!av||hit(L[i],L[j])>=Math.min(av[2]*.8,e-.02))&&tight(L[i],L[j],Math.min(.23,m-.005)))break}O.push(L[j]);i=j}
    O[0]=a;if(room(b[0],b[1])>=r-.03)O[O.length-1]=b;let R=O;for(let k=0;k<3;k++){const q=[R[0]];for(let i=0;i<R.length-1;i++){const[p,s]=[R[i],R[i+1]],l=Math.hypot(s[0]-p[0],s[1]-p[1]),f=Math.min(.25,.32/Math.max(l,.01));if(i)q.push([p[0]+(s[0]-p[0])*f,p[1]+(s[1]-p[1])*f]);if(i<R.length-2)q.push([s[0]-(s[0]-p[0])*f,s[1]-(s[1]-p[1])*f])}q.push(R.at(-1));R=q}return R}
  const plen=(p,a)=>{let l=0,q=a;for(const s of p){l+=Math.hypot(s[0]-q[0],s[1]-q[1]);q=s}return l};
  /* ----- places and things he talks about ----- */
  const bar=V(-.82,.80,1.0),T={red:V(-1.128,.735,.80),white:V(-1.048,.80,.80),brut:V(-.938,.745,.86),spirits:V(-.68,.66,1.22),coffee:V(-.67,.74,.80),fridge:V(-.62,.92,.42),robes:V(1.18,.72,1.0),safe:V(1.62,.75,.80),basins:V(3.42,-.45,.74),tub:V(3.2,1.32,.42),shower:V(1.32,-.80,1.35),wc:V(1.50,.30,.50),bed:V(.11,3.05,.52),sea:V(.2,11,.55),daybed:V(-1.9,3.2,.5),tv:V(1.42,4.34,.82),speaker:V(1.48,4.28,.36),glass:V(.08,4.05,.0),table:V(1.17,6.42,.58),lagoon:V(.6,13,.2),beds:V(3.88,4.1,.35),steps:V(3.5,6.9,-.35),water:V(2.2,8.6,-1.6),mask:V(4.87,6.80,.48),desk:V(.1,1.9,.62),linen:V(-1.40,.85,.95),snack:V(-1.0,1.1,.33),villa:V(.1,.3,1.25),inn:V(.05,1.6,.95)};
  /* handles that move with their door: where the hand goes, how the fingers point */
  const grip=(p,part,dir)=>{const b=p.clone(),f=dir.clone(),F=v3(),q=new THREE.Quaternion(),fn=o=>{const m=parts.P[part]?.m;o.copy(b);F.copy(f);if(m){o.applyMatrix4(m);q.setFromRotationMatrix(m);F.applyQuaternion(q)}return o};return{fn,F}},down=v3(0,-1,0);
  const HD={entry:grip(V(.488,-.215,.704),'entry',v3(-1,-.15,0)),fridge:grip(V(-.655,.972,.572),'fridge',v3(0,-.2,1)),edge:grip(V(-.835,.955,.655),'fridge',v3(-.3,-.25,1)),d2:grip(V(1.03,1.03,.70),'d2',v3(0,-.1,1)),d3:grip(V(1.452,1.03,.70),'d3',v3(0,-.1,1)),sh:grip(V(2.247,-.807,.66),'shdoor',v3(-.91,-.15,.41)),wc:grip(V(2.251,-.09,.66),'wcdoor',v3(-.96,-.15,.28))};
  const hold=(g,s,o={})=>{B.touch(g.fn,s,{f:g.F,n:down,...o})};
  const set=(id,on)=>{const t=by[id];if(t&&!!t.on!==on&&(!t.show||parts.loaded))parts.act(t)};
  /* ----- small steps of the play ----- */
  let lookAt=null,gz='butler';const guest=()=>camera.position,look=t=>{lookAt=t};
  function* wait(s){for(let c=0;c<s;c+=dt)yield}
  function* arrive(max=16){for(let c=0;c<max&&!(B.st.arrived&&!B.w.on);c+=dt)yield}
  function* say(id,cues={}){const c=Voice.say(id);if(!c)return;B.st.talking=true;const L=Object.entries(cues).map(([w,f])=>{const[k,n]=w.split(':');return[k[0]==='#'?+k.slice(1):Math.max(0,Voice.word(k,+n||1)-.28),f]}).sort((a,b)=>a[0]-b[0]);while(!c.done&&Voice.now===c){while(L.length&&c.t>=L[0][0])L.shift()[1]();yield}for(const l of L)l[1]();B.st.talking=false;yield*wait(.28)}
  const heart=v=>{if(v){B.touch(V(0,0,1),1,{mode:'heart'});B.bow(.20)}else{B.touch(null,1);B.bow(0)}};
  const eve=()=>VIEW.dusk?'hello_eve':'hello_day',hm=k=>VIEW.hm?k+'_hm':k;
  const go=(p,f,v)=>B.go(path([B.x,B.y],p,.12,[cam.x,cam.y,.72]),{face:f,v});
  function*both(...g){const d=g.map(()=>false);let n=g.length;while(n){for(let i=0;i<g.length;i++)if(!d[i]&&g[i].next().done){d[i]=true;n--}if(n)yield}}
  /* ----- the guest's eyes during the guided visit ----- */
  const cam={x:.06,y:-4.35,yaw:0,pitch:-.03,eye:EYE,v:0,P:null,s:0,L:0,C:null,vy:0,vp:0,oy:0,op:0,idle:9,want:EYE};
  const cgo=(x,y,t,via)=>{const p=[[cam.x,cam.y]];for(const q of [...via||[],[x,y]])p.push(...path(p.at(-1),q,.15,t?[...t,.62]:null).slice(1));cam.bl=0;const C=[0];for(let i=1;i<p.length;i++)C.push(C[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));cam.P=p;cam.C=C;cam.L=C.at(-1);cam.s=0;if(cam.L<.05)cam.P=null};
  const cat=s=>{const P=cam.P,C=cam.C;let i=1;while(i<P.length-1&&C[i]<s)i++;const k=clamp((s-C[i-1])/Math.max(C[i]-C[i-1],1e-6),0,1);return[P[i-1][0]+(P[i][0]-P[i-1][0])*k,P[i-1][1]+(P[i][1]-P[i-1][1])*k]};
  const gv=v3(),hv=v3();
  function eyes(){const bx=B.x-cam.x,by_=B.y-cam.y,db=Math.hypot(bx,by_)*S;
    if(held)cam.v=0;else if(cam.P){const rem=cam.L-cam.s;let v=Math.min(1.12,Math.sqrt(2*.75*Math.max(rem*S-.01,0))+.04);const p=cat(Math.min(cam.L,cam.s+.35)),ah=(p[0]-cam.x)*bx+(p[1]-cam.y)*by_;if(ah>0&&db<1.9&&B.w.on)v=Math.min(v,Math.max(0,(db-1.05)*1.15));      // stay a few steps behind him
      let bl=9;for(let e=.1;e<1.15&&cam.s+e<cam.L+.1;e+=.12){const q=cat(Math.min(cam.L,cam.s+e));if(Math.hypot(q[0]-B.x,q[1]-B.y)<(B.w.on||B.st.path?.43:.27)){bl=e*S;break}}if(bl<9&&cam.bl<5){v=Math.min(v,Math.max(0,(bl-.62)*1.3));if(cam.v<.05)cam.bl+=dt}      // and wait when he stands in the way
      cam.v+=clamp(v-cam.v,-dt*1.6,dt*.95);cam.s+=cam.v*dt/S;if(rem<.012||cam.s>=cam.L){cam.s=cam.L;[cam.x,cam.y]=cat(cam.L);cam.P=null;cam.v=0}else[cam.x,cam.y]=cat(cam.s)}else cam.v=0;
    let t=gz;if(t==='butler')gv.copy(B.head).setY(B.head.y-.12);else if(t==='way'&&cam.P){const p=cat(Math.min(cam.L,cam.s+1.5));gv.copy(V(p[0],p[1],0)).setY(1.30);const nr=stop?.near||1.2;if(cam.L-cam.s<nr&&stop?.look)gv.lerp(stop.look==='butler'?hv.copy(B.head):stop.look,1-sst(nr*.35,nr,cam.L-cam.s));else if(db<4.5&&(p[0]-cam.x)*bx+(p[1]-cam.y)*by_>0)gv.lerp(hv.copy(B.head).setY(1.36),.55)}else if(t==='way')gv.copy(stop?.look&&stop.look!=='butler'?stop.look:B.head);else gv.copy(t);
    if(camera.aspect<1&&t!=='way'&&t!=='butler'&&db<3.2)gv.lerp(hv.copy(B.head).setY(1.25),.20);      // a phone shows a narrow picture: turn a little towards him
    const X=cam.x*S,Z=-cam.y*S,dx=gv.x-X,dy=gv.y-cam.eye,dz=gv.z-Z,ty=Math.atan2(-dx,-dz),tp=Math.atan2(dy,Math.max(Math.hypot(dx,dz),.25));const e=cam.err=wrap(ty-cam.yaw),k=Math.min(1,dt*3.4);
    cam.vy+=(clamp(e*2.1,-1.30,1.30)-cam.vy)*k;cam.yaw=wrap(cam.yaw+cam.vy*dt);cam.vp+=(clamp((clamp(tp,-1.05,.5)-cam.pitch)*2.1,-.95,.95)-cam.vp)*k;cam.pitch+=cam.vp*dt;cam.eye+=(cam.want-cam.eye)*(1-Math.exp(-dt*1.8));
    if(!held)cam.idle+=dt;if(cam.idle>2.2){const q=Math.exp(-dt*1.3);cam.oy*=q;cam.op*=q}}
  /* ----- the stops ----- */
  const face=()=>{B.st.face=guest()};
  const ST=[
  {id:'jetty',t:'Welcome',b:[.40,-2.95],g:[.06,-4.35],look:'butler',*run(){look('guest');face();yield*wait(.35);heart(1);yield*wait(.55);yield*say(eve(),{to:()=>heart(0),villa:()=>B.show(T.villa),butler:()=>B.show(null),show:()=>B.show(T.villa),please:()=>B.show(null)})}},
  {id:'door',jump(){parts.snap('entry',true)},t:'Your front door',b:[-.36,-.06],f:V(.02,.42,0),g:[.02,-1.55],look:V(-.02,.3,.92),*run(){look(HD.entry.fn(v3()).clone());set('entry',true);hold(HD.entry,1);yield*wait(.75);yield*say('door',{'#.25':()=>set('entry',false),entrance:()=>look('guest'),'#1.65':()=>B.touch(null),please:()=>{B.show(T.inn,1)}});B.show(null)},end(){set('entry',false)}},
  {id:'bar',near:1.9,t:'Mini bar',b:[-1.46,1.38],g:[-1.03,2.42],look:bar,*run(){look('guest');face();set('entry',false);yield*say('bar1',{mini:()=>{B.show(bar);look(bar)},every:()=>look('guest'),wine:()=>B.show(T.brut),red:()=>{B.show(T.red);look(T.red);gz=V(-1.0,.8,.88)},white:()=>{B.show(T.white);look(T.white)}});
      yield*say('bar2',{sparkling:()=>{B.show(T.brut);look(T.brut)},welcome:()=>look('guest'),up:()=>{B.show(T.spirits);look(T.spirits);gz=V(-.85,.7,1.12)},which:()=>look('guest')});
      B.show(null);gz=V(-.80,.85,.80);go([-1.10,1.37],T.fridge);look(T.fridge);yield*wait(.2);yield*arrive(6);hold(HD.fridge,0);B.bow(.52);yield*wait(.85);set('fridge',true);yield*say('bar3',{'#.7':()=>{B.touch(null,0);B.bow(0);B.st.face=V(.4,1.80,0)},there:()=>B.show(T.fridge),juices:()=>look('guest')});
      yield*say('bar4',{here:()=>{B.show(T.coffee);look(T.coffee);gz=V(-.80,.80,.94)},with:()=>look('guest'),we:()=>{B.show(null);face()}})},end(){}},
  {id:'robe',near:2.7,via:[[-1.06,3.55],[0,4.28],[1.14,3.95]],t:'Wardrobe',      // the guest strolls round the bed while he opens the wardrobe
    b:[1.82,1.64],f:V(.9,1.45,0),g:[1.40,2.66],look:V(1.36,.95,1.0),*pre(){go([1.21,1.40],V(1.23,.7,0));if(by.fridge?.on){let k=0;for(let c=0;c<4&&B.x<-.30;c+=dt){if(!k&&B.x>-.92){k=1;hold(HD.edge,1)}if(k===1&&B.x>-.66){k=2;set('fridge',false)}yield}set('fridge',false);B.touch(null,1)}      // he shuts the fridge in passing
        yield*arrive(8);look(V(1.24,1.02,.75));hold(HD.d2,1);hold(HD.d3,0);B.bow(.13);yield*wait(.75);set('d2',true);set('d3',true);yield*wait(.22);B.shift(1.21,1.74);B.bow(0);yield*wait(.42);B.touch(null,0);yield*wait(.25);B.touch(null,1);yield*wait(.12);look(null)},
      *run(){set('d2',true);set('d3',true);look('guest');yield*say('robe',{wardrobe:()=>B.show(T.robes,0),bathrobes:()=>{B.show(T.robes,0);look(T.robes)},there:()=>{B.show(T.safe,0);look(T.safe)},valuables:()=>look('guest')});B.show(null);look(HD.d3.fn(v3()).clone());hold(HD.d3,0);yield*wait(.6);set('d3',false);set('d2',false);yield*wait(.30);B.touch(null,0)},end(){set('fridge',false);set('d1',false);set('d2',false);set('d3',false)}},
  {id:'basin',t:'Wash basins',b:[2.92,-.32],f:V(3.6,-.20,0),g:[2.44,.74],look:V(3.30,-.42,.80),*run(){look('guest');yield*say('basin',{bathroom:()=>B.show(T.basins),here:()=>{B.show(T.basins);look(T.basins)},the:()=>{B.show(null);B.shift(3.02,-.28);B.bow(.40);B.touch(V(3.585,-.10,.775),0,{f:v3(.93,-.18,0),n:down});look(V(3.6,-.1,.74));gz=V(3.42,-.22,.76)},open:()=>set('tapA',true),with:()=>look(V(3.5,-.1,.70))});yield*wait(1.3);set('tapA',false);yield*wait(.5);B.touch(null,0);B.bow(0);B.shift(2.92,-.32);look('guest');yield*wait(.3)},end(){set('tapA',false)}},
  {id:'shower',t:'Rain shower',b:[2.56,-.88],f:V(2.0,-.84,0),g:[2.99,-.02],look:V(2.0,-.78,1.08),*run(){look(HD.sh.fn(v3()).clone());hold(HD.sh,1);B.bow(.14);yield*wait(.7);yield*say('shower',{'#.15':()=>set('shdoor',true),'#1.25':()=>{B.touch(null,1);B.bow(0)},rain:()=>{B.show(T.shower);look(T.shower);gz=V(1.75,-.80,1.16)},one:()=>look('guest'),touch:()=>set('shk',true),falls:()=>look(T.shower)});yield*wait(2.2);set('shk',false);B.show(null);yield*wait(.5);hold(HD.sh,1);look(HD.sh.fn(v3()).clone());yield*wait(.6);set('shdoor',false);yield*wait(.7);B.touch(null,1);look('guest')},end(){set('shk',false);set('shdoor',false)}},
  {id:'wc',t:'Washroom',b:[2.38,-.42],f:V(2.0,-.06,0),g:[3.00,.10],look:V(1.8,-.18,.95),*run(){look(HD.wc.fn(v3()).clone());hold(HD.wc,1);B.bow(.16);yield*wait(.7);set('wcdoor',true);yield*wait(.35);yield*say('wc',{'#.6':()=>{B.touch(null,1);B.bow(0);look('guest')},washroom:()=>{B.show(T.wc);gz=V(1.62,-.14,.88)}});yield*wait(.7);B.show(null);hold(HD.wc,1);look(HD.wc.fn(v3()).clone());yield*wait(.6);set('wcdoor',false);yield*wait(.7);B.touch(null,1);look('guest')},end(){set('wcdoor',false)}},
  {id:'tub',t:'Bath tub',b:[2.60,1.42],f:V(3.4,1.40,0),g:[2.56,.34],look:V(3.0,1.38,.74),*run(){look('guest');if(VIEW.hm){yield*say('tub_hm',{bath:()=>{B.show(T.tub);look(T.tub)},petals:()=>look('guest')})}else{yield*say('tub',{tub:()=>{B.show(T.tub);look(T.tub)},window:()=>look('guest'),'#3.0':()=>{B.show(null);B.shift(2.75,1.40)},i:()=>{B.bow(.66);B.touch(V(3.35,1.40,.70),0,{f:v3(.95,-.25,0),n:down});look(V(3.4,1.4,.6))},run:()=>set('tapT',true)});yield*wait(1.7);set('tapT',false);yield*wait(.45)}B.show(null);B.touch(null,0);B.bow(0);B.shift(2.60,1.42);look('guest');yield*wait(.35)},end(){set('tapT',false)}},
  {id:'bed',t:'Bedroom',b:[-.74,4.10],g:[.50,4.62],look:V(-.40,3.3,.76),*run(){look('guest');face();if(VIEW.hm)yield*say('bed_hm',{bed:()=>{B.show(T.bed);look(T.bed)},rose:()=>gz=V(-.12,3.2,.60),swans:()=>look('guest')});else yield*say('bed',{king:()=>{B.show(T.bed);look(T.bed);gz=V(-.40,3.3,.74)},straight:()=>{B.show(T.sea);look(T.sea);gz=V(.15,7.5,.95)},the:()=>look('guest'),first:()=>{B.show(null);look('guest')},morning:()=>gz=V(-.40,3.3,.76)});
      yield*say('daybed',{daybed:()=>{B.show(T.daybed);look(T.daybed);gz=V(-1.55,3.25,.76)},good:()=>look('guest')});yield*say('tv',{here:()=>{B.show(T.tv);look(T.tv);gz=V(1.36,4.28,.72)},speaker:()=>{B.show(T.speaker)},music:()=>look('guest')});B.show(null)}},
  {id:'glass',t:'Glass floor',b:[-.74,4.10],g:[.30,4.72],look:V(.07,4.02,.0),*run(){look('guest');face();cam.want=1.40;yield*say('glass',{look:()=>{B.show(T.glass);look(T.glass)},floor:()=>look('guest'),wait:()=>{B.show(null);look(T.glass);cam.want=1.22},stingray:()=>look('guest')});yield*wait(3.2);cam.want=EYE},end(){cam.want=EYE}},
  {id:'terrace',t:'Terrace',b:[.34,6.42],g:[-.42,5.62],look:V(1.0,6.9,.85),*run(){look('guest');face();yield*say(hm('terrace'),VIEW.hm?{terrace:()=>{B.show(T.table);look(T.table);gz=V(.98,6.4,.72)},roses:()=>look('guest'),congratulations:()=>heart(1),both:()=>heart(0)}:{terrace:()=>{B.show(T.table);look(T.table)},table:()=>gz=V(.98,6.4,.72),whole:()=>{B.show(T.lagoon);look(T.lagoon);gz=V(.45,10,.80)},you:()=>look('guest')});yield*wait(.6);B.show(null)}},
  {id:'deck',t:'Sun deck',b:[4.05,5.42],g:[2.66,5.86],look:V(3.86,4.55,.72),*run(){look('guest');face();yield*say('deck',{private:()=>{B.show(T.beds);look(T.beds)},two:()=>look('guest')});yield*wait(.5);B.show(null)}},
  {id:'steps',t:'Your own jetty',b:[4.52,6.92],g:[4.02,5.55],look:V(4.2,7.6,.72),*run(){look('guest');face();yield*say('jetty',{here:()=>{B.show(T.water);look(T.water);gz=V(3.7,8.6,-.1)},these:()=>{B.show(T.steps);look(T.steps);gz=V(3.85,7.0,.12)},mask:()=>{B.show(T.mask);look(T.mask);gz=V(4.72,6.85,.66)},ready:()=>look('guest')});B.show(null)}},
  {id:'bye',t:'Welcome to your villa',b:[4.52,6.92],g:[4.02,5.55],look:'butler',*run(){look('guest');face();yield*say('bye',{'if':()=>heart(0),enjoy:()=>heart(1)});yield*wait(.7);heart(0)}}];
  /* ----- running the visit ----- */
  let run=null,stop=null,no=0,held=false,hvm=1.02,on=false,said=new Set();
  function*leg(s,jump){stop=s;gz='way';if(jump){s.jump?.();B.place(s.b[0],s.b[1],0);const f=s.f?.isVector3?s.f:V(s.g[0],s.g[1],0);B.w.yaw=Math.atan2(f.x-B.w.x,f.z-B.w.z);cam.x=s.g[0];cam.y=s.g[1];cam.P=null;cam.v=0;const g=s.look==='butler'?B.head.clone().set(B.w.x,1.5,B.w.z):s.look;cam.yaw=Math.atan2(-(g.x-cam.x*S),-(g.z+cam.y*S));cam.pitch=clamp(Math.atan2(g.y-EYE,Math.hypot(g.x-cam.x*S,g.z+cam.y*S)),-1,.4);cam.eye=EYE;cam.oy=cam.op=0;UI.stop(no,ST.length,s.t)}
    else{const f=s.f??V(s.g[0],s.g[1],0),a0=[B.x,B.y],still=!s.pre&&Math.hypot(B.x-s.b[0],B.y-s.b[1])<.15;if(!still)look(null);let L=0;
      yield*both((function*(){if(s.pre)yield*s.pre();if(Math.hypot(B.x-s.b[0],B.y-s.b[1])>.12)go(s.b,f);else B.st.face=f;yield*arrive(24)})(),
        (function*(){const G=Math.hypot(s.g[0]-cam.x,s.g[1]-cam.y);if(G<.06){UI.stop(no,ST.length,s.t);return}gz='butler';for(let c=0;c<4&&!still;c+=dt){const q=Math.hypot(B.x-cam.x,B.y-cam.y),m=Math.hypot(B.x-a0[0],B.y-a0[1]);if(q*S>1.45&&(c>.55&&m>.25||c>1.2))break;yield}gz='way';cgo(...s.g,s.pre?null:s.b,s.via);let tt=false;for(let c=0;c<26&&cam.P&&cam.L-cam.s>.34;c+=dt){if(!tt&&cam.L-cam.s<1.3){tt=true;UI.stop(no,ST.length,s.t)}yield}if(!tt)UI.stop(no,ST.length,s.t)})())}
    gz=s.look;yield;for(let c=0;c<2.5&&Math.abs(cam.err)>.5;c+=dt)yield;      // he begins when the guest looks his way
    yield*s.run();for(let c=0;c<4&&cam.P;c+=dt)yield;s.end?.();for(const k of[s.id,...COVERS[s.id]||[]])said.add(k)}
  function*visit(i,jump){for(no=i;no<ST.length;no++){Voice.ahead(CL_[ST[no].id]||[]);if(ST[no+1])Voice.ahead(CL_[ST[no+1].id]||[]);yield*leg(ST[no],jump&&no===i)}}
  const COVERS={jetty:['free','walk'],bar:['cold','coffee'],bed:['daybed','tv']};
  const CL_={jetty:['hello_day','hello_eve'],door:['door'],bar:['bar1','bar2','bar3','bar4'],robe:['robe'],basin:['basin'],tub:['tub','tub_hm'],shower:['shower'],wc:['wc'],bed:['bed','bed_hm','daybed','tv'],glass:['glass'],terrace:['terrace','terrace_hm'],deck:['deck'],steps:['jetty'],bye:['bye']};
  const quiet=()=>{Voice.stop();B.st.talking=false;B.rest();B.bow(0);look(null)};
  const tour={get on(){return on},get no(){return no},n:ST.length,stops:ST,
    start(i=0,from=null){quiet();for(const t of parts.T)if(t.p.length&&t.on)parts.snap(t.id,false);if(i<1)parts.snap('entry',true);B.hide(false);on=true;held=false;fr.on=false;if(from){cam.x=from.x;cam.y=from.y;cam.yaw=from.yaw;cam.pitch=from.pitch;cam.P=null;cam.v=cam.vy=cam.vp=cam.oy=cam.op=0;cam.eye=cam.want=EYE;B.place(...ST[0].b,0);look('guest')}run=visit(i,!from)},
    jump(i){if(!on)return;stop?.end?.();quiet();held=false;run=visit(clamp(i,0,ST.length-1),true)},
    hold(v){if(v===held)return;held=v;Voice.hold(v);if(v){hvm=B.st.vmax;B.st.vmax=0}else B.st.vmax=hvm},get held(){return held},
    end(){if(!on)return;on=false;run=null;stop?.end?.();quiet();cam.want=EYE;B.st.path=null;B.st.arrived=true}};
  /* ----- company for a guest who explores alone ----- */
  const fr={on:false,act:null,last:0,q:null,dw:{},step:0,home:0};
  const inR=(p,x,y,r)=>Math.hypot(p.x-x,p.y-y)<r;
  /* each subject: where the guest has to be, where the butler stands, what he shows */
  const TP={
   free:{b:[.42,-2.95],r:30,*run(){look('guest');heart(1);yield*wait(.5);yield*say('free',{please:()=>heart(0),around:()=>B.show(T.villa),i:()=>B.show(null)})}},
   walk:{in:(p,z)=>z==='jetty'&&p.y<-1.9&&p.y>-5,wait:7,*run(){look('guest');yield*say('walk',{villa:()=>B.show(T.villa),door:()=>B.show(null)})}},
   door:{in:(p,z)=>z==='porch',wait:.5,b:[-.52,-.28],*run(){look('guest');yield*say('door',{please:()=>B.show(T.inn)});B.show(null)}},
   bar:{in:(p,z)=>z==='bed'&&p.y>1.0&&inR(p,-.85,1.5,.72),wait:.7,b:[-1.40,1.46],alt:[-.18,1.24],*run(){look('guest');yield*say('bar1',{mini:()=>{B.show(bar);look(bar)},every:()=>look('guest'),red:()=>{B.show(T.red);look(T.red)},white:()=>{B.show(T.white);look(T.white)}});yield*say('bar2',{sparkling:()=>{B.show(T.brut);look(T.brut)},welcome:()=>look('guest'),up:()=>{B.show(T.spirits);look(T.spirits)},which:()=>look('guest')});B.show(null)}},
   cold:{part:'fridge',b:[-.18,1.24],alt:[-1.40,1.46],*run(){yield*say('bar3',{there:()=>{B.show(T.fridge);look(T.fridge)},juices:()=>{look('guest');B.show(null)}})}},
   coffee:{part:'dr3',b:[-.18,1.24],alt:[-1.40,1.46],*run(){yield*say('bar4',{here:()=>{B.show(T.coffee);look(T.coffee)},with:()=>look('guest'),we:()=>B.show(null)})}},
   snack:{part:'dr2',b:[-1.40,1.46],alt:[-.18,1.24],*run(){look('guest');yield*say('snack')}},
   linen:{part:'dL',b:[-1.0,1.62],alt:[-.18,1.24],*run(){yield*say('linen',{fresh:()=>{B.show(T.linen);look(T.linen)},for:()=>{look('guest');B.show(null)}})}},
   desk:{in:(p,z)=>z==='bed'&&inR(p,.3,1.3,.5),wait:3.2,*run(){look('guest');yield*say('desk',{desk:()=>B.show(T.desk),paper:()=>B.show(null)})}},
   robe:{in:(p,z)=>z==='bed'&&inR(p,1.25,1.55,.55),part:['d1','d2','d3'],wait:1.0,b:[.62,1.40],alt:[1.62,2.2],*run(){look('guest');yield*say('robe',{wardrobe:()=>B.show(T.robes),there:()=>{B.show(T.safe);look(T.safe)},valuables:()=>{look('guest');B.show(null)}})}},
   basin:{in:(p,z)=>z==='bath'&&p.x>2.05&&(p.y<.55||p.y>.75&&p.y<1.7&&p.x<2.6),part:['tapA','tapB','va00','va01','va10','va11'],wait:.9,b:[2.40,.60],alt:[2.92,-.95],*run(){look('guest');yield*say('basin',{here:()=>{B.show(T.basins);look(T.basins)},the:()=>look('guest'),with:()=>B.show(null)})}},
   tub:{in:(p,z)=>z==='bath'&&p.x>2.1&&p.y>.6,part:'tapT',wait:1.3,b:[2.36,1.86],alt:[2.36,.30],*run(){look('guest');yield*say(hm('tub'),{tub:()=>{B.show(T.tub);look(T.tub)},bath:()=>{B.show(T.tub)},window:()=>look('guest'),i:()=>B.show(null),petals:()=>look('guest')});B.show(null)}},
   shower:{in:(p,z)=>z==='bath'&&p.y<-.45,part:['shk','shdoor'],wait:1.4,b:[2.42,.05],alt:[2.92,-.95],*run(){look('guest');yield*say('shower',{glass:()=>{B.show(T.shower);look(T.shower)},one:()=>{look('guest');B.show(null)}})}},
   wc:{part:'wcdoor',b:[2.52,-.55],alt:[2.44,.86],*run(){yield*say('wc',{washroom:()=>{B.show(T.wc);look(T.wc)},door:()=>{look('guest');B.show(null)}})}},
   bed:{in:(p,z)=>z==='bed'&&p.y>4.15,wait:.9,b:[-.72,4.46],alt:[.95,4.02],*run(){look('guest');yield*say(hm('bed'),{bed:()=>{B.show(T.bed);look(T.bed)},straight:()=>{B.show(T.sea);look(T.sea)},first:()=>{B.show(null);look('guest')},rose:()=>look('guest')});B.show(null)}},
   daybed:{in:(p,z)=>z==='bed'&&p.x<-.85&&p.y>2.2,wait:1.2,b:[-1.02,4.02],alt:[-1.16,1.9],*run(){look('guest');yield*say('daybed',{daybed:()=>{B.show(T.daybed);look(T.daybed)},good:()=>{look('guest');B.show(null)}})}},
   tv:{in:(p,z)=>z==='bed'&&inR(p,.95,4.35,.55),part:['tv1','tv2'],wait:2.2,b:[-.10,4.72],alt:[-.72,4.46],*run(){look('guest');yield*say('tv',{television:()=>{B.show(T.tv);look(T.tv)},speaker:()=>{B.show(T.speaker);look('guest')}});B.show(null)}},
   glass:{in:(p,z)=>z==='bed'&&p.y>4.2&&said.has('bed'),part:'glass',wait:1.6,b:[-.72,4.46],alt:[.95,4.02],*run(){look('guest');yield*say('glass',{look:()=>{B.show(T.glass);look(T.glass)},wait:()=>{B.show(null);look('guest')}})}},
   terrace:{in:(p,z)=>z==='deck',wait:.8,b:[-.66,6.05],alt:[1.0,5.5],*run(){look('guest');yield*say(hm('terrace'),{terrace:()=>{B.show(T.table);look(T.table)},whole:()=>{B.show(T.lagoon);look('guest')},roses:()=>look('guest')});B.show(null)}},
   deck:{in:(p,z)=>z==='sun'&&p.y<6.3,wait:.8,b:[2.82,5.30],alt:[4.1,5.45],*run(){look('guest');yield*say('deck',{private:()=>{B.show(T.beds);look(T.beds)},two:()=>look('guest')});B.show(null)}},
   steps:{in:(p,z)=>z==='sun'&&p.y>5.55&&p.x>3.7,wait:1.0,b:[4.60,6.55],alt:[3.9,5.6],*run(){look('guest');yield*say('jetty',{here:()=>{B.show(T.water);look(T.water)},these:()=>B.show(T.steps),mask:()=>{B.show(T.mask);look(T.mask)},ready:()=>look('guest')});B.show(null)}},
   swim:{in:(p,z,l)=>l==='sea'&&z!=='under',wait:1.6,b:[4.05,6.20],r:30,*run(){look('guest');yield*say('swim')}},
   back:{*run(){look('guest');yield*say('back',{towels:()=>heart(1)});heart(0)}},
   help:{*run(){look('guest');face();yield*say('help')}}};
  const seen_=(x,y)=>{hv.copy(V(x,y,0)).setY(1.1);const d=hv.distanceTo(camera.position);if(d>16)return false;hv.project(camera);return hv.z<1&&Math.abs(hv.x)<1.15&&Math.abs(hv.y)<1.5};
  /* he walks to his place; if that is far away and nobody looks, he takes a short cut */
  function come(p){fr.bt=0;const L=path([B.x,B.y],p,.12,[me_.x,me_.y,.72]),l=plen(L,[B.x,B.y]);if(l>3.4&&!seen_(B.x,B.y)){let a=l-2.4,q=[B.x,B.y];for(const s of L){const e=Math.hypot(s[0]-q[0],s[1]-q[1]);if(e>=a){const k=a/e,x=q[0]+(s[0]-q[0])*k,y=q[1]+(s[1]-q[1])*k;if(!seen_(x,y)&&room(x,y)>.12){B.place(x,y,Math.atan2((s[0]-x),-(s[1]-y)));go(p,null,1.25);return}break}a-=e;q=s}if(!seen_(...p)){B.place(p[0],p[1],0);face();return}}go(p,null,l>3?1.45:l>1.6?1.25:1.08)}
  /* the place beside the subject that he reaches first without pushing past the guest */
  const spot=(t,me,f)=>{let o=null,m=1e9;for(const[b,e] of [[t.b,0],[t.alt,.35]]){if(!b)continue;const q=Math.hypot(b[0]-me.x,b[1]-me.y);if(q<.70||f&&q>2.6)continue;const l=plen(path([B.x,B.y],b,.12,[me.x,me.y,.72]),[B.x,B.y])+e;if(l<m){m=l;o=b}}
    if(o)return m>2.2&&m>2.2*Math.hypot(o[0]-B.x,o[1]-B.y)&&Math.hypot(B.x-me.x,B.y-me.y)<1.9?null:o;const L=path([B.x,B.y],[me.x,me.y]),l=plen(L,[B.x,B.y]);if(l<2.1)return null;return along(L,l-1.25)};
  const along=(L,a)=>{let q=[B.x,B.y];for(const s of L){const e=Math.hypot(s[0]-q[0],s[1]-q[1]);if(e>=a){const t=[q[0]+(s[0]-q[0])*a/e,q[1]+(s[1]-q[1])*a/e];return room(...t)>.13?t:null}a-=e;q=s}return null};
  const left=t=>{if(!t.b)return false;let d=9;for(const b of [t.b,t.alt])if(b)d=Math.min(d,Math.hypot(b[0]-me_.x,b[1]-me_.y));return d>(t.r||2.1)};
  function*topic(k,me,first){const t=TP[k];fr.k=k;look(null);const b=spot(t,me,first);let away=0;if(b){come(b);for(let c=0;c<9&&!(B.st.arrived&&!B.w.on);c+=dt){away=left(t)?away+dt:0;if(away>.6&&!first){B.halt();fr.last=time-1.2;return}const d=Math.hypot(B.x-me_.x,B.y-me_.y);if(c>1.2&&d<2.6&&Math.hypot(B.x-b[0],B.y-b[1])<.85)break;yield}}
    B.st.face=guest();yield*wait(.15);if(left(t)&&!first){fr.last=time-1.2;return}said.add(k);const r=t.run();away=0;for(;;){if(r.next().done)break;away=left(t)&&!first?away+dt:0;if(away>.9){Voice.finish();if(!Voice.now)break}yield}
    B.show(null);B.st.talking=false;fr.last=time-(away>.9?.9:0)}
  function ask(k,first){if(!fr.on||!TP[k]||(said.has(k)&&!first))return;if(fr.act&&!first){fr.q=k;return}Voice.stop();B.st.talking=false;B.rest();B.bow(0);fr.k=k;fr.act=topic(k,me_,first);fr.q=null}
  const PART={};for(const k in TP)for(const p of [].concat(TP[k].part||[]))PART[p]=k;let me_={x:0,y:0},wasSea=false;
  function company(p,z,l){me_=p;if(!fr.on)return;cam.x=p.x;cam.y=p.y;
    if(l==='sea')wasSea=true;else if(wasSea&&l==='deck'){wasSea=false;said.delete('back');fr.q='back'}
    if(fr.act){if(fr.act.next().done){fr.act=null;look('guest')}}
    else{const calm=time-fr.last>1.3;if(calm&&fr.q){const k=fr.q;fr.q=null;if(!said.has(k)||k==='back')fr.act=topic(k,p)}
      if(!fr.act)for(const k in TP){const t=TP[k];if(!t.in||said.has(k)){continue}if(t.in(p,z,l)){fr.dw[k]=(fr.dw[k]||0)+dt;if(fr.dw[k]>t.wait&&calm&&!fr.act){Voice.ahead([k]);fr.act=topic(k,p)}}else fr.dw[k]=0}}
    // never in the way: a step aside when the guest walks towards him or stands very close; he follows when the guest is far
    const K=Math.min(1,dt*8);fr.vx=(fr.vx||0)+((dt>0?(p.x-(fr.px??p.x))/dt:0)-(fr.vx||0))*K;fr.vy=(fr.vy||0)+((dt>0?(p.y-(fr.py??p.y))/dt:0)-(fr.vy||0))*K;fr.px=p.x;fr.py=p.y;
    const rx=B.x-p.x,ry=B.y-p.y,d=Math.hypot(rx,ry),sp=Math.hypot(fr.vx,fr.vy),nx_=sp>.3?-fr.vy/sp:0,ny_=sp>.3?fr.vx/sp:0,ahead=sp>.3?(rx*fr.vx+ry*fr.vy)/sp:0,side=rx*nx_+ry*ny_;fr.step-=dt;
    if(l!=='sea'&&B.st.arrived&&!B.w.on&&fr.step<0){const way=sp>.3&&ahead>.1&&ahead<1.6&&Math.abs(side)<.44;
      if(way||d<.44){let best=null,m=1e9;for(let i=0;i<32;i++){const a=i*.19635,q=.16+.12*(i%4),x=B.x+Math.cos(a)*q,y=B.y+Math.sin(a)*q,ux=x-p.x,uy=y-p.y,c=room(x,y);if(c<.15||room(B.x+Math.cos(a)*q*.5,B.y+Math.sin(a)*q*.5)<.12)continue;const w=way?Math.abs(ux*nx_+uy*ny_):Math.hypot(ux,uy),e=Math.max(0,(way?.50:.62)-w)*4+q*.6+Math.max(0,.24-c);if(e<m){m=e;best=[x,y]}}if(best&&m<1.6){B.shift(...best);fr.step=.75}else fr.step=.3}
      else if(!fr.act&&d>2.6&&time-fr.last>1.0){const L=path([B.x,B.y],[p.x,p.y]),q=plen(L,[B.x,B.y]);if(q>2.8){const t=along(L,q-1.5);if(t)come(t)}fr.step=1.4}}
    if(B.w.on||B.st.path){const a=B.w.yaw,fx=Math.sin(a),fy=-Math.cos(a),u=(p.x-B.x)*fx+(p.y-B.y)*fy,q=Math.abs((p.x-B.x)*fy-(p.y-B.y)*fx);if(!fr.vm)fr.vm=B.st.vmax||1.1;if(u>0&&u<.80&&q<.34){B.st.vmax=0;fr.wt=(fr.wt||0)+dt;fr.bt=(fr.bt||0)+dt;if(fr.bt>1.7&&!B.w.on)B.halt();else if(fr.wt>.9&&B.st.path&&!B.w.on){fr.wt=0;const e=B.st.path.at(-1),E=[e[0]/S,-e[1]/S],L=path([B.x,B.y],E,.12,[p.x,p.y,.8]),q=plen(L,[B.x,B.y]);B.st.vmax=fr.vm;if(q>1.7*Math.hypot(E[0]-B.x,E[1]-B.y)+.3)B.halt();else B.go(L,{face:B.st.face,v:fr.vm})}}else{B.st.vmax=fr.vm;fr.wt=0}}else fr.vm=0;
    if(!fr.act&&B.st.arrived&&!B.w.on){B.st.face=guest();look(d<5?'guest':null)}}
  /* doors open for him */
  function doors(){const x=B.x,y=B.y,n=(a,b,r)=>Math.hypot(a-x,b-y)<r;if(!B.w.on)return;if(by.deck.on&&n(.15,5.1,1.0))parts.act(by.deck);if(by.mirr.on&&n(2.0,1.4,.9))parts.act(by.mirr);if(by.bdoor.on&&n(2.42,2.4,.9))parts.act(by.bdoor);if(by.entry.on&&n(.1,.33,.95)&&!(on&&stop?.id==='door'))parts.act(by.entry)}
  function step(d,mode,p,z,l){dt=d;time+=d;if(on&&mode==='tour'){if(!held&&run){if(run.next().done){run=null;tour.done?.()}}if(on)eyes()}else if(fr.on&&mode==='walk')company(p,z,l);
    if(!B.st.hidden)doors();if(lookAt==='guest')B.look(guest());else B.look(lookAt);
    const C=Voice.now;Voice.step(held?0:d,B.head,camera,z==='bed'||z==='bath'?1:0);B.st.vis=Voice.shapes();UI.line(C&&!B.st.hidden?Voice.line():'')}
  return{tour,cam,step,path,room,TP,said,fr,ask,
    get busy(){return!!(on||fr.act)},look(dx,dy){cam.oy=clamp(cam.oy+dx,-2.4,2.4);cam.op=clamp(cam.op+dy,-1.1,.9);cam.idle=0},
    /* the guest goes alone: the butler waits by the jetty, or stays where the tour ended */
    alone(fresh,p){tour.end();fr.on=true;fr.act=null;fr.q=null;fr.last=time;fr.dw={};wasSea=false;B.hide(false);if(fresh){said.clear();if(Math.hypot(B.x-.40,B.y+2.95)>.2)B.place(.42,-2.95,0);fr.act=topic('free',p);Voice.ahead(['free','walk','door','bar1','bar2'])}else{look('guest')}},
    leave(){tour.end();fr.on=false;fr.act=null;quiet();B.hide(true)},
    /* sent somewhere by the map: he follows without being seen */
    moved(p){if(!fr.on)return;Voice.stop();fr.act=null;fr.q=null;B.rest();B.bow(0);B.st.talking=false;fr.last=time-1;let best=null,s=-1;for(let i=0;i<40;i++){const a=i*2.4,r=.9+.03*i,x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;if(room(x,y)<.17||zoneB(x,y)!==zoneB(p.x,p.y))continue;const f=-Math.sin(p.yaw)*(x-p.x)+Math.cos(p.yaw)*(y-p.y),e=-Math.abs(f/r-.75)-r*.15;if(plen(path([p.x,p.y],[x,y]),[p.x,p.y])>r*1.6)continue;if(best===null||e>s){s=e;best=[x,y]}}if(best){B.place(best[0],best[1],Math.atan2(p.x-best[0],best[1]-p.y))}},
    used(id,on_){if(fr.on&&on_!==false&&PART[id])ask(PART[id])},
    /* a tap on the butler himself: he repeats what belongs here, or offers his help */
    tap(p,z,l){if(!fr.on)return;const k=fr.act?null:Object.keys(TP).find(k=>k!=='walk'&&TP[k].in?.(p,z,l)&&said.has(k));ask(k||'help',true)}}}
