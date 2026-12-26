const $=s=>document.querySelector(s);let W={},hs=[],soundOn=true;
const I={tour:'<path d="M8 5.5v13l10.5-6.5z"/>',walk:'<circle cx="13" cy="4.5" r="1.8"/><path d="M12.5 8l-3 3.5M12.5 8l1.2 5.5-3 6.5M13.7 13.5l2.8 6.3M12.5 8l3.5 3.6 2.5.4"/>',full:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',reset:'<path d="M5 12a7 7 0 1 0 2.2-5.1M5 4v4h4"/>',snd:'<path d="M4 10v4h3.5L12 18V6L7.5 10zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',mute:'<path d="M4 10v4h3.5L12 18V6L7.5 10zM16 10l4 4M20 10l-4 4"/>',help:'<circle cx="12" cy="12" r="8.5"/><path d="M9.8 9.6a2.3 2.3 0 1 1 3.3 2.1c-.8.4-1.1.9-1.1 1.8M12 16.4v.1"/>',map:'<path d="M12 20s6-5.4 6-10a6 6 0 1 0-12 0c0 4.600 6 10 6 10z"/><circle cx="12" cy="10" r="2"/>',pause:'<path d="M9 6v12M15 6v12"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',dot:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/>'};
const ic=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
document.querySelectorAll('[data-i]').forEach(b=>b.insertAdjacentHTML('afterbegin',ic(b.dataset.i)));
const PLACES=[['Jetty',.06,-4.3,0],['Bedroom',-1.15,1.6,-.65],['Day bed',-.95,3.6,1.25],['Bathroom',2.45,-.35,-.35],['Terrace',-.3,5.55,-.95],['Sun deck',2.75,5.6,-2.35]];
export const UI={hsOn:true,
 progress(p,t){$('#bar i').style.transform=`scaleX(${Math.min(1,p)})`;$('#pct').textContent=Math.round(Math.min(1,p)*100)+'%';if(t)$('#ltxt').textContent=t},
 ready(){document.body.classList.add('ready');setTimeout(()=>$('#load').remove(),1600)},
 fail(e){$('#ltxt').textContent='This browser could not start the 3D view. Please update it, or switch on hardware acceleration.';$('#pct').textContent=''},
 mode(m){document.body.dataset.mode=m;if(m!=='walk')this.info();if(m==='walk'&&!this.seen){this.seen=1;$('#hint').classList.add('on');setTimeout(()=>$('#hint').classList.remove('on'),6500)}},
 paused(p){$('#bPause').innerHTML=ic(p?'tour':'pause')+`<span>${p?'Resume':'Pause'}</span>`},
 caption(a,b,u){const c=$('#cap');if(a===undefined){c.classList.remove('on');return}if(c.dataset.k!==a){c.dataset.k=a;c.classList.remove('on');clearTimeout(this.ct);this.ct=setTimeout(()=>{c.querySelector('b').textContent=a;c.querySelector('span').textContent=b;c.classList.add('on')},350)}$('#tp i').style.transform=`scaleX(${u})`},
 hotspots(list,cb){const h=$('#hs');list.forEach((q,i)=>{const b=document.createElement('button');b.className='h';b.setAttribute('aria-label',q[1]);b.innerHTML=`<i></i><em>${q[1]}</em>`;b.onclick=()=>cb(i);h.append(b);hs.push(b)})},
 place(i,x,y,s){hs[i].style.transform=`translate(${x}px,${y}px) scale(${s})`},showHS(i,on){if(hs[i].on!==on){hs[i].on=on;hs[i].classList.toggle('on',on)}},
 info(h){const c=$('#info');if(!h){c.classList.remove('on');return}document.exitPointerLock?.();c.querySelector('h3').textContent=h[1];c.querySelector('p').textContent=h[2];c.classList.add('on')},
 flash(){const f=$('#flash');f.classList.add('on');setTimeout(()=>f.classList.remove('on'),420)},
 wire(w){W=w;$('#sTour').onclick=w.tour;$('#sWalk').onclick=w.walk;$('#bTour').onclick=w.tour;$('#bPause').onclick=w.pause;$('#bExit').onclick=w.exit;$('#bReset').onclick=w.reset;$('#brand').onclick=w.home;
  document.querySelectorAll('.bFull').forEach(b=>b.onclick=w.full);
  const snd=()=>{soundOn=w.sound();document.querySelectorAll('.bSnd').forEach(b=>{b.querySelector('svg').outerHTML=ic(soundOn?'snd':'mute');b.setAttribute('aria-pressed',soundOn)})};document.querySelectorAll('.bSnd').forEach(b=>b.onclick=snd);
  const help=v=>{document.exitPointerLock?.();$('#help').classList.toggle('on',v)};document.querySelectorAll('.bHelp').forEach(b=>b.onclick=()=>help(true));$('#help').onclick=e=>{if(e.target.id==='help'||e.target.closest('.cl'))help(false)};
  $('#info .cl').onclick=()=>this.info();$('#bHs').onclick=()=>{this.hsOn=!this.hsOn;$('#bHs').setAttribute('aria-pressed',this.hsOn)};
  const pl=$('#places');PLACES.forEach(p=>{const b=document.createElement('button');b.textContent=p[0];b.onclick=()=>{w.go(p[1],p[2],p[3]);pl.classList.remove('on')};pl.append(b)});$('#bMap').onclick=e=>{pl.classList.toggle('on');e.stopPropagation()};
  addEventListener('keydown',e=>{if(e.code==='Escape'){help(false);this.info();pl.classList.remove('on')}if(e.code==='KeyH'&&document.body.dataset.mode==='walk')$('#bHs').click()});
  document.addEventListener('pointerlockchange',()=>document.body.classList.toggle('lock',!!document.pointerLockElement));
  if(w.touch){document.body.classList.add('touch');$('#hint .d').textContent='Left stick to walk, drag to look around';const j=$('#joy'),k=j.firstElementChild;let id=null,cx,cy;const mv=e=>{let x=(e.clientX-cx)/44,y=(e.clientY-cy)/44;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}k.style.transform=`translate(${x*36}px,${y*36}px)`;w.joy(x,-y)};
   j.addEventListener('pointerdown',e=>{id=e.pointerId;const r=j.getBoundingClientRect();cx=r.left+r.width/2;cy=r.top+r.height/2;j.setPointerCapture(id);mv(e)});j.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e)});const u=()=>{id=null;k.style.transform='';w.joy(0,0)};j.addEventListener('pointerup',u);j.addEventListener('pointercancel',u)}}};
