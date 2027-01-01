/* soft music from the little speaker under the television: three tunes written for this villa (music/make.py, played with the FluidR3 instruments) */
import * as THREE from 'three';
import {Sound} from './sound.js';
export const SONGS=[['lagoon','Lagoon Morning'],['palm','Palm Shade'],['tide','Evening Tide']];
export function makeMusic({bytes,at,low}){                                      // at: the speaker, in metres
  const buf={},busy={};let i=0,on=true,begun=false,node=null,G=null,F=null,P=null,D=null,t0=0,pos=0,vol=0,zero=0,gap=0,tok=0,hush=false,calls=0,film=false;
  /* 24 000 points a second are plenty for this music and take half the memory */
  async function load(k){if(buf[k])return buf[k];if(busy[k])return busy[k];return busy[k]=(async()=>{try{const u=await bytes('mu_'+SONGS[k][0]+'.mp3'),raw=u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength);let b=null;try{const O=window.OfflineAudioContext||window.webkitOfflineAudioContext;b=await new O(2,1,24000).decodeAudioData(raw.slice(0))}catch{b=await Sound.ctx.decodeAudioData(raw)}for(const q in buf)if(+q!==i&&+q!==k)delete buf[q];buf[k]=b}catch(e){console.warn('music',k,e)}finally{delete busy[k]}return buf[k]})()}
  function graph(){const c=Sound.ctx;G=c.createGain();G.gain.value=0;F=c.createBiquadFilter();F.type='lowpass';F.frequency.value=6000;F.Q.value=.2;D=c.createGain();D.gain.value=.62;const E=c.createGain();E.gain.value=.55;P=c.createPanner();P.panningModel='equalpower';P.distanceModel='inverse';P.refDistance=1.4;P.rolloffFactor=.55;P.maxDistance=30;
    if(P.positionX){P.positionX.value=at.x;P.positionY.value=at.y;P.positionZ.value=at.z}else P.setPosition(at.x,at.y,at.z);G.connect(D);G.connect(E);E.connect(P);D.connect(F);P.connect(F);F.connect(Sound.music)}
  const halt=()=>{if(node){node.onended=null;try{node.stop()}catch{}node=null}};
  async function start(from=0){const c=Sound.ctx,me=++tok;if(!c)return;if(!G)graph();const k=i,b=await load(k);if(!b||me!==tok||!on)return;halt();const s=c.createBufferSource();s.buffer=b;s.connect(G);s.start(0,Math.min(from,b.duration-.5));t0=c.currentTime-from;node=s;pos=from;s.onended=()=>{if(node!==s)return;node=null;pos=0;i=(i+1)%SONGS.length;gap=1.6};load((k+1)%SONGS.length)}
  return{SONGS,get on(){return on},get song(){return i},get begun(){return begun},get vol(){return vol},get playing(){return !!node},
    /* fetch the first tune before it is needed */
    ahead(){if(Sound.ctx&&!calls++)load(i)},
    /* a tap on the speaker: the next tune, after the last one silence, then from the start again */
    tap(){begun=true;gap=0;if(!on){on=true;i=0;start(0);return SONGS[i][1]}if(i<SONGS.length-1){i++;start(0);return SONGS[i][1]}on=false;tok++;const c=Sound.ctx;if(G&&c){G.gain.setTargetAtTime(0,c.currentTime,.25);const n=node;node=null;if(n){n.onended=null;n.stop(c.currentTime+1.2)}}return null},
    next(){return on?i<SONGS.length-1?'Next song':'Turn the music off':'Play music'},
    /* the television has the word */
    hush(v){hush=v},
    /* the drone film: the tune plays everywhere, not only near the speaker */
    film(v){film=v},
    /* every frame. z: where the guest is; mirr, deck: how far those doors are open, 0..1 */
    step(dt,z,mirr,deck,front){const c=Sound.ctx;if(!c)return;const in_=z==='bed'||z==='bath';if(!begun){if((in_||film)&&Sound.on){begun=true;if(on)start(0)}else return}
      let v=0,f=9000;if(z==='bed')v=1;else if(z==='bath'){v=.30+.30*mirr;f=900+3800*mirr}else if(z==='deck'){v=.10+.32*deck;f=700+4200*deck}else if(z==='sun'){v=.07+.10*deck;f=650+1500*deck}else if(z==='porch'){v=.10+.24*front;f=600+2600*front}
      if(film){v=1;f=9000}if(hush||!on)v=0;v*=.42;vol+=(v-vol)*Math.min(1,dt*2.2);if(vol<.0015&&v===0)vol=0;if(G){G.gain.setTargetAtTime(vol,c.currentTime,.12);F.frequency.setTargetAtTime(f,c.currentTime,.4)}
      if(!on)return;if(vol===0){zero+=dt;if(zero>1.5&&node){pos=c.currentTime-t0;tok++;halt()}}else{zero=0;if(!node){if(gap>0){gap-=dt;if(gap<=0)start(0)}else if(!busy[i]&&tok>=0&&!this.w_){this.w_=true;start(pos).finally(()=>this.w_=false)}}}}}}
