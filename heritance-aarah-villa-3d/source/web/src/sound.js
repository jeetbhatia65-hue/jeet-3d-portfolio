/* gentle lagoon ambience made on the fly, plus the water, doors and drawers (small files made by snd/synth.py) */
let ctx,g,lp,on=true,z='sun',fx,vx,mx,dk=1,get=null;const buf={},loops={},want={};
const gainOf=v=>{const n=ctx.createGain();n.gain.value=v;return n};
async function load(n){if(buf[n])return buf[n];if(!get||!ctx)return null;const u=await get('snd_'+n+'.mp3');buf[n]=await ctx.decodeAudioData(u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength));return buf[n]}
function seamless(b){ // cut the padding of the file format and blend the end into the start
  const c=Math.floor(b.sampleRate*.06),f=Math.floor(b.sampleRate*.35),s=b.getChannelData(0),n=s.length-2*c-f,o=ctx.createBuffer(1,n,b.sampleRate),d=o.getChannelData(0);for(let i=0;i<n;i++)d[i]=s[c+i];for(let i=0;i<f;i++){const k=i/f;d[i]=d[i]*Math.sqrt(k)+s[c+n+i]*Math.sqrt(1-k)}return o}
const VOL={tap:.55,tub:.60,shower:.62,under:.55,cart:.30},SHOT={drawer:.55,door:.6,slide:.6,fridge:.55,glass:.5,splash:.7,stroke:.5,bell:.35};
export const Sound={init(f){get=f},
 start(){if(ctx){if(ctx.state==='suspended')ctx.resume?.().catch?.(()=>{});return}if(!on)return;try{ctx=new(window.AudioContext||window.webkitAudioContext)()}catch{return}
  const n=ctx.sampleRate*6,b=ctx.createBuffer(2,n,ctx.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);let l=0;for(let i=0;i<n;i++){l=.985*l+.015*(Math.random()*2-1);d[i]=l*9}for(let i=0;i<9000;i++){const k=i/9000;d[i]=d[i]*k+d[n-9000+i]*(1-k)}}
  g=gainOf(0);lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1400;lp.connect(g);g.connect(ctx.destination);fx=gainOf(1);fx.connect(ctx.destination);mx=gainOf(1);mx.connect(ctx.destination);vx=gainOf(1);{const l=ctx.createDynamicsCompressor();l.threshold.value=-9;l.knee.value=4;l.ratio.value=14;l.attack.value=.002;l.release.value=.12;vx.connect(l);l.connect(ctx.destination)}
  [[.11,.5,1],[.073,.4,.83],[.19,.22,1.7]].forEach(([f,a,r])=>{const s=ctx.createBufferSource();s.buffer=b;s.loop=true;s.loopEnd=5.8;s.playbackRate.value=r;const v=ctx.createGain();v.gain.value=a*.6;const o=ctx.createOscillator();o.frequency.value=f;const m=ctx.createGain();m.gain.value=a*.4;o.connect(m);m.connect(v.gain);o.start();s.connect(v);v.connect(lp);s.start()});this.apply();for(const k in want)if(want[k])this.loop(k,want[k])},
 zone(v){if(v!==z){z=v;this.apply()}},apply(){if(!ctx)return;const i=z==='bed'||z==='bath',t=ctx.currentTime;g.gain.setTargetAtTime(on?(z==='under'?0:i?.10:z==='air'?.17:.26)*dk:0,t,z==='under'?.12:.4);lp.frequency.setTargetAtTime(i?520:z==='air'?900:1700,t,.5);fx.gain.setTargetAtTime(on?.35+.65*dk:0,t,.12);vx.gain.setTargetAtTime(on?1.45:0,t,.06);mx.gain.setTargetAtTime(on?.10+.90*dk:0,t,on&&dk<1?.10:.35)},
 /* quieter sea while somebody speaks */
 duck(v){if(v!==dk){dk=v;this.apply()}},get ctx(){return ctx},get out(){return vx},get music(){return mx},
 /* v = loudness 0..1 at the listener; 0 stops it */
 async loop(n,v,rate=1){want[n]=v;if(!ctx)return;let l=loops[n];if(!l){if(v<=.002)return;l=loops[n]={g:gainOf(0)};l.g.connect(fx);const b=await load(n).catch(()=>null);if(!b){delete loops[n];return}l.s=ctx.createBufferSource();l.s.buffer=seamless(b);l.s.loop=true;l.s.connect(l.g);l.s.start()}
  const w=(want[n]||0)*(VOL[n]??.5);l.g.gain.setTargetAtTime(w,ctx.currentTime,.12);if(l.s)l.s.playbackRate.setTargetAtTime(rate,ctx.currentTime,.2);if(w<=.001){const s=l.s;if(s){s.stop(ctx.currentTime+.8);delete loops[n]}}},
 async play(n,open=true,v=1){if(!ctx||!n||!on)return;const b=await load(n).catch(()=>null);if(!b)return;const s=ctx.createBufferSource();s.buffer=b;s.playbackRate.value=(open?1:.93)*(.96+Math.random()*.08);const q=gainOf((SHOT[n]??.5)*v);s.connect(q);q.connect(fx);s.start()},
 toggle(){on=!on;if(on)this.start();this.apply();return on},get on(){return on}};
