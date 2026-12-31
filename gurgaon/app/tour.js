// the guided tour: walks from room to room, says what is there, looks around
const D=Math.PI/180;
export const STOPS=[
 {id:'hello',at:[8.62,.62],look:[[90,-2,3.2]],jump:true,t:'Welcome. This is a three-bedroom floor, built in 3D from one drawing: Category B, type one. It is an unofficial concept.'},
 {id:'living',at:[9.35,3.05],look:[[38,-6,3.4],[62,-7,3],[14,-5,3.2]],open:'main',t:'The living and dining room is about 20 feet long and 15 feet wide at the dining table. The sofa faces the television wall, and daylight comes in from the balcony.'},
 {id:'balcony',at:[15.02,5.3],look:[[4,-9,3.4],[-34,-8,2.4],[32,-4,2.4]],t:'A sliding glass door leads to the front balcony. Two chairs fit here, and a narrow strip for plants runs along the kitchen side.'},
 {id:'kitchen',at:[14.97,3.74],look:[[-66,-14,3.2],[-116,-6,2.6]],t:'The kitchen is about 6 by 10 feet. The sink is under the window, the hob is in the middle, and the washing machine has its own balcony behind the glass door.'},
 {id:'bed3',at:[12.15,2.72],look:[[-62,-11,3.2],[-118,-6,2.4]],t:'Next to the kitchen is the first bedroom, about 10 by 11 feet. It suits guests or parents.'},
 {id:'toilet1',at:[6.78,4.12],look:[[42,-15,3.2],[88,-8,2]],t:'The passage keeps the other rooms private. This toilet serves the living room and the first bedroom.'},
 {id:'bed2',at:[4.32,4.02],look:[[140,-11,3.2],[196,-8,2.6]],t:'The second bedroom is about 10 by 10 feet. There is space for a study table, and it has its own toilet.'},
 {id:'toilet2',at:[4.98,5.12],look:[[4,-12,2.4],[24,-15,2.2],[76,-7,2]],t:'This is that toilet, with a glass screen for the shower.'},
 {id:'master',at:[4.32,2.72],look:[[-125,-11,3.4],[-162,-7,2.6]],t:'The master bedroom is the largest: about 10½ by 11 feet, with a sliding wardrobe along one side.'},
 {id:'toilet3',at:[1.62,1.05],look:[[188,-16,2.8],[219,-9,2.4]],t:'It has its own toilet too.'},
 {id:'rear',at:[.80,3.05],look:[[118,-6,3.2],[168,-7,2.4]],t:'The rear balcony opens from the master bedroom and runs along the second bedroom.'},
 {id:'evening',at:[9.75,3.55],look:[[34,-5,3.6],[8,-4,3.4],[64,-4,3]],jump:true,eve:true,t:'And this is the living room in the evening. Now look around yourself. Doors, lights, fans, taps and the television all work.'}];
export function makeTour({api,UI,Sound}){
  let on=false,i=-1,s=0,L=0,P=null,C=null,v=0,yaw=0,yv=0,pit=0,pv=0,phase='',tl=0,li=0,voice=0,said=0,tok=0,free=0,lead=0,now=0;
  const wrap=a=>a-Math.round(a/(2*Math.PI))*2*Math.PI;
  function at(d){d=Math.max(0,Math.min(L,d));let k=1;while(k<C.length-1&&C[k]<d)k++;const a=P[k-1],b=P[k],t=(d-C[k-1])/Math.max(1e-6,C[k]-C[k-1]);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
  function soft(d){let x=0,y=0,w=0;for(let k=-4;k<=4;k++){const q=at(d+k*.075),g=5-Math.abs(k);x+=q[0]*g;y+=q[1]*g;w+=g}return[x/w,y/w]}
  function arrive(){phase='look';li=0;tl=0}
  async function leg(n){const S=STOPS[n];i=n;const my=++tok;UI.caption(S.t,n,STOPS.length);said=now;voice=1e9;phase='wait';
    const go=()=>{ // set off
      if(S.jump){yaw=S.look[0][0]*D;pit=S.look[0][1]*D;yv=pv=0;api.pos.x=S.at[0];api.pos.y=S.at[1];P=[S.at,S.at];C=[0,0];L=0;s=0;lead=.4;arrive();if(S.id==='hello')for(const k of['main','slide','bed3','t1','bed2','t2','mas','t3','rear','util']){const m=api.MV[k];m.to=m.t=0;m.near=k!=='main'?false:true;m.held=k==='main';}return}
      if(S.open){const m=api.MV[S.open];m.held=false;api.swing(m,1)}
      if(S.id==='balcony'){const m=api.MV.main;m.held=true;api.swing(m,0)} // the entrance door shuts behind the visitor
      P=api.nav.path(api.pos.x,api.pos.y,...S.at)||[[api.pos.x,api.pos.y],S.at];C=[0];for(let k=1;k<P.length;k++)C.push(C[k-1]+Math.hypot(P[k][0]-P[k-1][0],P[k][1]-P[k-1][1]));L=C[C.length-1];s=0;v=0;lead=S.open?.75:0;phase='go'};
    if(S.jump){if(S.eve&&!api.tod){await api.evening(1);await new Promise(r=>setTimeout(r,240));if(my!==tok||!on)return;go()}else await new Promise(r=>UI.fade(()=>{if(on&&my===tok)go();r()}))}else go();
    if(my!==tok||!on)return;const d=await Sound.say(S.id);if(my!==tok||!on){return}voice=d?d*1000+500:Math.max(3600,S.t.length*58);said=now}
  const self={get on(){return on},get stop_(){return i},
    start(){if(on)return;UI.closeAll();on=true;api.stopWalk();yaw=api.ctl.yaw;pit=api.ctl.pitch;const day=()=>leg(0);if(api.tod){api.evening(0).then(()=>setTimeout(()=>on&&day(),260))}else day()},
    stop(q){if(!on)return;on=false;tok++;Sound.hush();UI.caption(null);api.ctl.set(api.ctl.yaw,api.ctl.pitch)},
    next(){if(!on)return;Sound.hush();if(i+1<STOPS.length)leg(i+1);else self.stop()},
    look(){free=2.6},
    step(dt){now+=dt*1000;const S=STOPS[i];if(!S||!P)return;const n=now;lead=Math.max(0,lead-dt);let ty=yaw,tp=pit;
      if(phase==='go'){
        if(!lead){const rem=L-s;v+=(Math.min(1.28,.16+rem*1.15)-v)*(1-Math.exp(-dt*3.2));s=Math.min(L,s+v*dt)}const p=soft(s);api.pos.x=p[0];api.pos.y=p[1];const q=at(Math.min(L,s+1.0)),far=L-s;
        const a=Math.hypot(q[0]-p[0],q[1]-p[1])>.15?Math.atan2(q[1]-p[1],q[0]-p[0]):yaw,k=Math.max(0,Math.min(1,(1.5-far)/1.2));ty=yaw+wrap(a-yaw);const e=yaw+wrap(S.look[0][0]*D-yaw);ty=ty+(e-ty)*k;tp=-.075+(S.look[0][1]*D+.075)*k;if(far<.02)arrive()}
      else if(phase==='look'){const w=S.look[Math.min(li,S.look.length-1)];ty=yaw+wrap(w[0]*D-yaw);tp=w[1]*D;tl+=dt;if(tl>w[2]&&li<S.look.length-1){li++;tl=0}
        if(li===S.look.length-1&&tl>1.6&&n-said>voice){if(i+1<STOPS.length)leg(i+1);else self.stop()}}
      if(free>0){free-=dt;yaw=api.ctl.yaw;pit=api.ctl.pitch;yv=pv=0;return}
      const w0=phase==='go'?2.5:1.75,h=Math.min(dt,.05);yv+=((ty-yaw)*w0*w0-2*w0*yv)*h;yaw+=yv*h;pv+=((tp-pit)*w0*w0-2*w0*pv)*h;pit+=pv*h;api.ctl.set(yaw,pit)}};
  return self}
