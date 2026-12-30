/* the butler's voice: small recordings, played from where he stands; also gives the mouth shapes and the line of text for every moment */
import {VOICE} from './data.js';
import {Sound} from './sound.js';
const D={};for(const k in VOICE){const v=VOICE[k],L=[];for(let i=0;i<v.v.length;i+=4)L.push([v.v.charCodeAt(i)-48,parseInt(v.v.slice(i+1,i+4),16)/100]);D[k]={...v,vis:L}}
const buf={},busy={};let get=null,on=true,cur=null,node=null,G=null,P=null,W=null,muteT=0;
async function load(k){if(buf[k]||!Sound.ctx||!get)return buf[k]||null;if(busy[k])return busy[k];return busy[k]=(async()=>{try{const u=await get('vo_'+k+'.mp3');raw[k]=u;buf[k]=await Sound.ctx.decodeAudioData(u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength))}catch(e){console.warn('voice',k,e)}finally{delete busy[k]}return buf[k]})()}
/* quicker speech at the same pitch: short pieces of the recording are laid over each other at the place where they fit best */
const fast={};let rate=1;
async function quick(k,r){const b=buf[k],id=k+'|'+r;if(r===1||!b)return b;if(fast[id])return fast[id];const sr=b.sampleRate,x=b.getChannelData(0),n=x.length,H=Math.round(sr*.0145),N=H*2,K=Math.round(sr*.0105),m=Math.ceil(n/r)+N,o=Sound.ctx.createBuffer(1,m,sr),y=o.getChannelData(0),w=new Float32Array(N);for(let i=0;i<N;i++)w[i]=.5-.5*Math.cos(2*Math.PI*i/N);
  let p=0,t0=performance.now();for(let i=0;i<H&&i<n;i++)y[i]=x[i];for(let i=0;i<N&&i<n;i++)if(i>=H)y[i]+=x[i]*w[i];const S=4,fit=(a,c,st)=>{let s=0,e=1e-6;for(let i=0;i<N;i+=st){const v=x[a+i];s+=v*x[c+i];e+=v*v}return s/Math.sqrt(e)};
  for(let k=1;;k++){const a=Math.round(k*H*r),c=p+H;if(a+N+K>=n||c+N>=n||k*H+N>=m)break;let q=a,g=-1e9;for(let d=-Math.min(K,a);d<=K;d+=S){const v=fit(a+d,c,S*2);if(v>g){g=v;q=a+d}}const q0=q;g=-1e9;for(let d=-3;d<=3;d++){if(q0+d<0)continue;const v=fit(q0+d,c,S);if(v>g){g=v;q=q0+d}}for(let i=0;i<N;i++)y[k*H+i]+=x[q+i]*w[i];p=q;if(performance.now()-t0>11){await new Promise(z=>setTimeout(z,0));t0=performance.now()}}
  return fast[id]=o}
const raw={};
function graph(){const c=Sound.ctx;if(!c||P)return;P=c.createPanner();P.panningModel='equalpower';P.distanceModel='inverse';P.refDistance=1.6;P.rolloffFactor=.75;P.maxDistance=40;G=c.createGain();G.gain.value=1;
  // a short echo for the rooms
  const n=c.sampleRate*.42|0,ir=c.createBuffer(2,n,c.sampleRate);for(let h=0;h<2;h++){const d=ir.getChannelData(h);for(let i=0;i<n;i++){const t=i/n;d[i]=(Math.random()*2-1)*Math.pow(1-t,3.2)*(i<c.sampleRate*.006?0:1)*.5}}
  const cv=c.createConvolver();cv.buffer=ir;W=c.createGain();W.gain.value=0;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3600;P.connect(G);P.connect(cv);cv.connect(lp);lp.connect(W);W.connect(G);G.connect(Sound.out)}
export const Voice={
  init(f){get=f},data:D,get on(){return on},toggle(){on=!on;if(G)G.gain.setTargetAtTime(on?1:0,Sound.ctx.currentTime,.05);Sound.duck(on&&cur?.34:1);return on},
  /* fetch what will be needed soon */
  ahead(list){if(Sound.ctx)for(const k of list)if(D[k])load(k).then(()=>rate!==1&&quick(k,rate))},
  /* how fast he speaks: 1, 1.25, 1.5, 1.75 or 2. A sentence that is being said goes on in the new speed */
  get rate(){return rate},set rate(r){if(r===rate)return;rate=r;const me=cur;if(me?.b)quick(me.k,r).then(b=>{if(cur!==me||rate!==r)return;const go=me.at!==null&&!me.hold;if(go){try{node?.stop()}catch{}}me.b=b;me.r=r;if(go)this.start_(me,me.t)})},
  say(k){this.stop();if(G)G.gain.setTargetAtTime(on?1:0,Sound.ctx.currentTime,.01);const d=D[k];if(!d)return null;cur={k,d,t:0,at:null,done:false,hold:false};Sound.duck(on?.34:1);const me=cur;graph();
    // the text and the mouth start together with the sound; without sound they run by the clock
    if(Sound.ctx&&Sound.on){me.wait=.9;load(k).then(b=>b&&quick(k,rate)).then(b=>{if(cur!==me||me.at!==null&&me.t>.4||!b)return;me.b=b;me.r=rate;if(!me.hold)this.start_(me,me.t)})}return me},
  start_(me,from){const c=Sound.ctx;if(!c||!me.b)return;node=c.createBufferSource();node.buffer=me.b;node.connect(P);node.start(0,from/(me.r||1));me.at=c.currentTime-from/(me.r||1);me.wait=0},
  hold(v){if(!cur||cur.hold===v)return;cur.hold=v;if(v){try{node?.stop()}catch{}node=null;cur.at=null}else if(cur.b)this.start_(cur,cur.t)},
  stop(){if(node){try{node.stop()}catch{}node=null}cur=null;Sound.duck(1)},
  /* the listener walks away: end with this sentence, or fade out when the sentence is still long */
  finish(){if(!cur||cur.stopAt!==undefined)return;const n=cur.d.s.find(q=>q[0]>cur.t+.05);if((n?n[0]:cur.d.d)-cur.t<1.7){cur.stopAt=n?n[0]-.12:1e9;return}cur.stopAt=cur.t+.30;if(G)G.gain.setTargetAtTime(0,Sound.ctx.currentTime,.09)},
  get now(){return cur},
  /* one frame. pos: his mouth, cam: the ears, room: 0 outside .. 1 inside */
  step(dt,pos,cam,room){const c=Sound.ctx;if(c&&P){const t=c.currentTime,s=(p,v)=>p.setTargetAtTime?p.setTargetAtTime(v,t,.04):0;if(P.positionX){s(P.positionX,pos.x);s(P.positionY,pos.y);s(P.positionZ,pos.z)}else P.setPosition(pos.x,pos.y,pos.z);const l=c.listener,e=cam.matrixWorld.elements;
      if(l.positionX){s(l.positionX,e[12]);s(l.positionY,e[13]);s(l.positionZ,e[14]);s(l.forwardX,-e[8]);s(l.forwardY,-e[9]);s(l.forwardZ,-e[10]);s(l.upX,e[4]);s(l.upY,e[5]);s(l.upZ,e[6])}else{l.setPosition(e[12],e[13],e[14]);l.setOrientation(-e[8],-e[9],-e[10],e[4],e[5],e[6])}W.gain.setTargetAtTime(.02+.20*room,t,.3)}
    if(!cur||cur.hold)return;if(cur.wait>0){cur.wait-=dt;if(cur.wait>0)return}
    if(cur.at!==null&&c&&c.state==='running')cur.t=Math.max(cur.t,(c.currentTime-cur.at)*(cur.r||1));else cur.t+=dt;
    if(cur.t>=Math.min(cur.d.d+.05,cur.stopAt??1e9)){const d=cur;this.stop();d.done=true;d.end?.()}},
  /* mouth: up to three shapes with their weight */
  shapes(){if(!cur||cur.hold||cur.wait>0)return null;const L=cur.d.vis,t=cur.t+.03,o=[];let lo=0,hi=L.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(L[m][1]<=t)lo=m;else hi=m-1}for(let i=Math.max(0,lo-1);i<=Math.min(L.length-1,lo+1);i++){const a=L[i][1],b=i+1<L.length?L[i+1][1]:cur.d.d,s=(x,p,q)=>{x=Math.min(1,Math.max(0,(x-p)/(q-p)));return x*x*(3-2*x)},w=s(t,a-.055,a+.030)*(1-s(t,b-.035,b+.060));if(w>.02)o.push([L[i][0],w])}return o},
  line(){if(!cur)return'';let s='';for(const[t,x] of cur.d.s)if(cur.t>=t-.12)s=x;return s||cur.d.s[0]?.[1]||''},
  word(w,n=1){if(!cur)return 0;for(const[x,t] of cur.d.w)if(x===w&&--n===0)return t;return 0}};
