// everything on top of the picture: names, buttons, plan, captions
const $=s=>document.querySelector(s),el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const SIZE={F:'1.80 m wide',U:'1.80 m wide',R:'1.20 m wide',L:'6.19 × 4.63 m',K:'1.90 × 3.10 m',M:'3.25 × 3.40 m',S:'3.10 × 3.13 m',A:'3.04 × 3.30 m',T1:'1.60 × 2.18 m',T2:'1.65 × 1.98 m',T3:'1.50 × 2.25 m'};
const SHORT={L:'Living, dining',P:'Entrance',K:'Kitchen',A:'Bedroom 3',M:'Master bedroom',S:'Bedroom 2',T1:'Toilet',T2:'Toilet',T3:'Toilet',F:'Front balcony',U:'Utility',R:'Rear balcony',H:'Lift lobby'};
let api,tour,measure,Sound,PL=null,big=false,me,meBig,turned=false;
const path=(p,f)=>'M'+p.map(q=>f(...q).map(v=>v.toFixed(3)).join(' ')).join('L')+'Z';
function planSVG(turn,labels){ // walls dark, floors light, doors as gaps
  const f=turn?(x,y)=>[y,x]:(x,y)=>[x,-y],[W,H]=turn?[7.2,17.6]:[17.6,7.2],vb=turn?`-.3 -.3 ${W} ${H}`:`-.3 -6.9 ${W} ${H}`;
  let s=`<svg viewBox="${vb}" aria-hidden="true"><g class="walls">`;for(const k in PL.rooms)s+=`<path d="${path(PL.rooms[k],f)}" class="${/^[FUR]$/.test(k)?'rail':''}"/>`;s+=`<path d="${path(PL.stairs,f)}"/></g><g class="floors">`;
  for(const k in PL.rooms)s+=`<path data-r="${k}" d="${path(PL.rooms[k],f)}"/>`;s+=`<path d="${path(PL.stairs,f)}" class="st"/>`;
  for(let i=1;i<9;i++){const[a,b]=f(5.9+i*.24,.05),[c,d]=f(5.9+i*.24,1.85);s+=`<path class="step" d="M${a} ${b}L${c} ${d}"/>`}
  for(const k in PL.op){const[x0,x1,y0,y1]=PL.op[k];if(k==='lift')continue;const w=/^(win|v)/.test(k),g=.03;s+=`<path class="${w?'win':'gap'}" d="${path(w?[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]:[[x0-g,y0],[x1+g,y0],[x1+g,y1],[x0-g,y1]],f)}"/>`}
  s+='</g>';if(labels)for(const k in PL.rooms){const p=PL.rooms[k],xs=p.map(q=>q[0]),ys=p.map(q=>q[1]);let c=[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2];if(k==='P')c=[6.5,2.7];if(k==='F')c=[15.2,5.75];if(k==='R')c=[.66,4.4];if(k==='L')c=[11.0,5.0];if(k==='S')c=[2.9,5.1];const[a,b]=f(...c);s+=`<g class="lb" data-r="${k}" transform="translate(${a} ${b})">${label(k,turn)}</g>`}
  return s+`<g class="me"><path d="M0 0L2.1 -.95A2.3 2.3 0 0 1 2.1 .95Z" class="cone"/><circle r=".2"/></g></svg>`}
function label(k,turn){const n=SHORT[k].split(/ (?=\S)/),sm=/^(T\d|F|U|R|H|P)$/.test(k),z=turn?(sm?.27:.36):(sm?.24:.36);const L=/^[AS]$/.test(k)?[SHORT[k]]:k==='L'?['Living','and dining']:k==='R'?['Rear','balcony']:k==='F'?['Front','balcony']:k==='H'?['Lift','lobby']:n;const t=L.map((w,i)=>`<text y="${((i-(L.length-1)/2)*z*1.15+z*.34-(SIZE[k]&&!sm?z*.45:0)).toFixed(2)}" font-size="${z}">${w}</text>`).join('');return t+(SIZE[k]&&!sm?`<text class="sz" y="${(L.length*z*.62+z*.55).toFixed(2)}" font-size="${(z*.72).toFixed(2)}">${SIZE[k]}</text>`:'')}
function put(g,turn,p,yaw){if(!g)return;const[x,y]=turn?[p.y,p.x]:[p.x,-p.y],a=turn?90-yaw*57.2958:-yaw*57.2958;g.setAttribute('transform',`translate(${x.toFixed(3)} ${y.toFixed(3)}) rotate(${a.toFixed(1)})`)}
const plan=fetch('assets/plan.json').then(r=>r.json()).then(J=>{PL=J; // the drawing appears line by line while the rooms load
  const f=(x,y)=>[x,-y],d=$('#draw');if(d){let h='';for(const k in J.rooms)h+=`<path pathLength="1" class="${/^[FUR]$/.test(k)?'o':''}" d="${path(J.rooms[k],f)}"/>`;h+=`<path pathLength="1" d="${path(J.stairs,f)}"/>`;d.innerHTML=h}return J});
export const UI={
  progress(p){const b=$('#bar i');if(b)b.style.transform=`scaleX(${p.toFixed(3)})`;const d=$('#draw');if(d)d.style.setProperty('--p',p.toFixed(3));const t=$('#pct');if(t)t.textContent=Math.round(p*100)+'%'},
  fail(m){const e=$('#load');e.hidden=false;e.classList.remove('gone');$('#msg').textContent=m;$('#bar').hidden=true;$('#pct').hidden=true},
  ready(){this.progress(1);const l=$('#load');$('#go').hidden=false;$('#go2').hidden=false;$('#bar').hidden=true;$('#pct').hidden=true;$('#msg').textContent='Walk around, or let the tour show you every room.';
    const open=t=>{Sound.start();l.classList.add('gone');setTimeout(()=>l.hidden=true,700);document.body.classList.add('in');if(t)tour.start()};$('#go').onclick=()=>open(true);$('#go2').onclick=()=>open(false);if(new URLSearchParams(location.search).has('test')){l.hidden=true;document.body.classList.add('in')}},
  async init(o){({api,tour,measure,Sound}=o);await plan;$('#mini').innerHTML=planSVG(false,false);me=$('#mini .me');
    if(api.touch)document.body.classList.add('touch');api.ctl.stick($('#joy'),$('#joy i'));
    $('#mini').onclick=()=>this.toggle('plan');$('#b-tod').onclick=()=>api.evening(!api.todT);$('#b-lamp').onclick=()=>api.lamps(api.cur);$('#b-dim').onclick=()=>measure.toggle();$('#b-tour').onclick=()=>tour.on?tour.stop():tour.start();
    $('#b-snd').onclick=()=>{const v=Sound.toggle();$('#b-snd').setAttribute('aria-pressed',v);$('#b-snd').classList.toggle('off',!v)};$('#b-info').onclick=()=>this.toggle('info');$('#t-next').onclick=()=>tour.next();$('#t-stop').onclick=()=>tour.stop();
    $('#tvoff').onclick=()=>{api.tv(!api.tvOn);$('#tvoff').textContent=api.tvOn?'Turn the television off':'Turn the television on';this.closeAll()};for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>this.closeAll();this.size();this.room(api.cur)},
  size(){if(!PL)return;const t=innerWidth<innerHeight;if(t!==turned||!meBig){turned=t;$('#planbox').innerHTML=planSVG(t,true);meBig=$('#planbox .me');$('#plan').classList.toggle('tall',t);for(const e of $('#planbox').querySelectorAll('[data-r]')){e.addEventListener('click',()=>{this.closeAll();api.jump(e.dataset.r)})}this.room(this.k||'L')}},
  room(k){this.k=k;const R=api?.ROOMS[k];if(!R)return;$('#rn').textContent=R.n;$('#rs').textContent=SIZE[k]||'';for(const e of document.querySelectorAll('.floors [data-r]'))e.classList.toggle('here',e.dataset.r===k)},
  frame(p,yaw,dt){put(me,false,p,yaw);if(big)put(meBig,turned,p,yaw)},
  lamp(k,on){$('#b-lamp').classList.toggle('lit',on);$('#b-lamp').setAttribute('aria-pressed',on)},
  tod(v){$('#b-tod').classList.toggle('eve',v);$('#b-tod').setAttribute('aria-label',v?'Show daylight':'Show evening');$('#b-tod span').textContent=v?'Day':'Evening'},
  measure(v){$('#b-dim').classList.toggle('lit',v);$('#b-dim').setAttribute('aria-pressed',v)},
  busy(v){document.body.classList.toggle('busy',v)},
  toggle(n){const e=$('#'+n),v=e.hidden;this.closeAll();if(v){e.hidden=false;if(n==='plan'){big=true;put(meBig,turned,api.pos,api.ctl.yaw)}requestAnimationFrame(()=>e.classList.add('up'))}},
  closeAll(){let c=false;for(const e of document.querySelectorAll('.sheet'))if(!e.hidden){c=true;e.classList.remove('up');e.hidden=true}big=false;return c},
  fade(f){const v=$('#veil');v.classList.add('on');setTimeout(()=>{try{f()}finally{setTimeout(()=>v.classList.remove('on'),60)}},230)},
  mark(x,y){const m=el('i','mark');m.style.left=x+'px';m.style.top=y+'px';document.body.append(m);setTimeout(()=>m.remove(),700)},
  caption(t,i,n){const c=$('#cap');if(t==null){c.classList.remove('up');document.body.classList.remove('touring');$('#b-tour').classList.remove('lit');return}document.body.classList.add('touring');$('#b-tour').classList.add('lit');c.classList.add('up');$('#cap p').textContent=t;$('#cap .dots').innerHTML=Array.from({length:n},(_,k)=>`<i class="${k<i?'d':k===i?'n':''}"></i>`).join('')}};
