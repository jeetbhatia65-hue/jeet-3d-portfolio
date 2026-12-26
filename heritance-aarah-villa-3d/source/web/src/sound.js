/* gentle lagoon ambience, synthesised so no audio file is needed */
let ctx,g,lp,on=true,z='sun';
export const Sound={start(){if(ctx||!on)return;try{ctx=new(window.AudioContext||window.webkitAudioContext)()}catch{return}
  const n=ctx.sampleRate*6,b=ctx.createBuffer(2,n,ctx.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);let l=0;for(let i=0;i<n;i++){l=.985*l+.015*(Math.random()*2-1);d[i]=l*9}for(let i=0;i<9000;i++){const k=i/9000;d[i]=d[i]*k+d[n-9000+i]*(1-k)}}
  g=ctx.createGain();g.gain.value=0;lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1400;lp.connect(g);g.connect(ctx.destination);
  [[.11,.5,1],[.073,.4,.83],[.19,.22,1.7]].forEach(([f,a,r])=>{const s=ctx.createBufferSource();s.buffer=b;s.loop=true;s.loopEnd=5.8;s.playbackRate.value=r;const v=ctx.createGain();v.gain.value=a*.6;const o=ctx.createOscillator();o.frequency.value=f;const m=ctx.createGain();m.gain.value=a*.4;o.connect(m);m.connect(v.gain);o.start();s.connect(v);v.connect(lp);s.start()});this.apply()},
 zone(v){if(v!==z){z=v;this.apply()}},apply(){if(!ctx)return;const i=z==='bed'||z==='bath';g.gain.setTargetAtTime(on?(i?.10:.26):0,ctx.currentTime,.5);lp.frequency.setTargetAtTime(i?520:1700,ctx.currentTime,.5)},
 toggle(){on=!on;if(on)this.start();this.apply();return on}};
