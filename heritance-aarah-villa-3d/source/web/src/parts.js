/* everything a visitor can open, close, switch on or tap */
import * as THREE from 'three';
const R=Math.PI/180;
export function makeParts({scene,S,V,move,camera,inner,Sound,UI,onWater,link,zoneNow,actions}){
  const MV={...move,deckL:['s',.33,0],deckR:['s',-.50,0],side:['s',0,-.69],mirr:['s',0,-.70],bdoor:['s',-.48,0],entry:['h',.43,.33,0,-90],shdoor:['h',2.05,-.49,-23.2,68],wcdoor:['h',2.055,.405,-15.4,77],      /* hinge, angle at rest, angle when used: the front door rests open on the porch, the glass doors rest shut */
   
    tapA:['l',3.632,.722,-19],tapB:['l',3.632,.722,-19],tapT:['l',3.438,.618,-24],shk:['l',1.0575,.822,-70]};
  const P={},M=new THREE.Matrix4(),A=new THREE.Matrix4(),B=new THREE.Matrix4();
  const mat=(n,t)=>{const m=MV[n];if(!m)return M.identity();
    if(m[0]==='s')return M.makeTranslation(m[1]*S*t,0,-m[2]*S*t);
    if(m[0]==='h'){const x=m[1]*S,z=-m[2]*S,a=m.length>4?m[3]+(m[4]-m[3])*t:m[3]*t;return M.makeTranslation(x,0,z).multiply(A.makeRotationY(a*R)).multiply(B.makeTranslation(-x,0,-z))}
    const x=m[1]*S,y=m[2]*S;return M.makeTranslation(x,y,0).multiply(A.makeRotationZ(m[3]*R*t)).multiply(B.makeTranslation(-x,-y,0))};
  const part=n=>P[n]||(P[n]={n,o:[],t:0,to:0,dur:.8,m:new THREE.Matrix4(),box:new THREE.Box3()});
  const add=(n,o)=>{const p=part(n);o.updateMatrixWorld(true);o.userData.base=o.matrixWorld.clone();if(o.parent!==scene)scene.add(o);o.matrixAutoUpdate=false;p.o.push(o);if(!o.userData.nobox){const b=new THREE.Box3().setFromObject(o);p.box.union(b)}o.matrix.copy(o.matrixWorld);place(p)};
  const place=p=>{const e=p.t*p.t*(3-2*p.t);p.m.copy(mat(p.n,e));for(const o of p.o){o.matrix.multiplyMatrices(p.m,o.userData.base);o.matrixWorld.copy(o.matrix);o.userData.relight?.(e)}};
  /* list of things: parts that move together, words for closed / open, where they can be used from, sound */
  const T=[],it=(id,p,l,z,o={})=>T.push({id,p,l,z,on:false,reach:2.6,pad:.012,ic:'hand',...o});
  it('deck',['deckL','deckR'],['Slide the doors shut','Slide the doors open'],['bed','deck'],{dur:1.7,snd:'slide',reach:3.4,ic:'door'});
  it('side',['side'],['Slide the door open','Slide the door shut'],['bed','sun'],{dur:1.6,snd:'slide',reach:2.6,ic:'door'});
  it('mirr',['mirr'],['Close the bathroom','Open the bathroom'],['bed','bath'],{dur:1.5,snd:'slide',reach:2.2,ic:'door'});
  it('bdoor',['bdoor'],['Slide the door shut','Slide the door open'],['bath','sun'],{dur:1.4,snd:'slide',reach:2.4,ic:'door'});
  it('entry',['entry'],['Close the front door','Open the front door'],['porch','bed'],{dur:1.7,snd:'door',reach:2.4,ic:'door'});
  it('shdoor',['shdoor'],['Open the shower door','Close the shower door'],['bath'],{dur:1.3,snd:'glass',reach:2.1,ic:'door'});
  it('wcdoor',['wcdoor'],['Open the toilet door','Close the toilet door'],['bath'],{dur:1.4,snd:'glass',reach:2.1,ic:'door'});
  it('fridge',['fridge'],['Open the mini bar fridge','Close the fridge'],['bed'],{dur:1,snd:'fridge',show:['cabF'],face:'z'});
  [4,3,2,1].forEach((k,i)=>it('dr'+k,['dr'+k],['Open the drawer','Close the drawer'],['bed'],{dur:.75,snd:'drawer',show:['dr'+k],face:'z'}));
  it('dL',['dL'],['Open the cupboard','Close the cupboard'],['bed'],{dur:1.1,snd:'door',show:['cabL']});
  for(const k of ['d1','d2','d3'])it(k,[k],['Open the wardrobe','Close the wardrobe'],['bed'],{dur:1.1,snd:'door',show:['cabW']});
  for(const k of ['ns1','ns2'])it(k,[k],['Open the bedside drawer','Close the drawer'],['bed'],{dur:.7,snd:'drawer',show:[k],face:'z'});
  for(const k of ['tv1','tv2'])it(k,[k],['Open the drawer','Close the drawer'],['bed'],{dur:.7,snd:'drawer',show:[k]});
  for(const k of ['va10','va11','va00','va01'])it(k,[k],['Open the drawer','Close the drawer'],['bath'],{dur:.75,snd:'drawer',show:[k],face:'x'});
  it('tapA',['tapA'],['Turn on the tap','Turn off the tap'],['bath'],{dur:.35,water:'A',pad:.07,reach:2.3,ic:'tap'});
  it('tapB',['tapB'],['Turn on the tap','Turn off the tap'],['bath'],{dur:.35,water:'B',pad:.07,reach:2.3,ic:'tap'});
  it('tapT',['tapT'],['Run the bath','Stop the water'],['bath'],{dur:.4,water:'T',pad:.10,reach:2.5,ic:'tap',grow:[-.16,-.05,-.06,.03,.06,.10]});
  it('shk',['shk'],['Turn on the shower','Turn off the shower'],['bath'],{dur:.5,water:'S',pad:.05,reach:2.7,ic:'tap',grow:[-.02,-.06,-.12,.10,1.22,.12]});
  const fixed=(id,l,z,box,o)=>it(id,[],l,z,{box:new THREE.Box3().setFromPoints(box),fixed:true,...o});
  const tv=new THREE.Vector3();
  fixed('glass',['Look into the sea','Stand up'],['bed'],[V(-.36,3.86,-.02),V(.51,4.24,.03)],{ic:'eye',reach:3.6,act:'glass'});
  fixed('tv',['Watch TV'],['bed'],[V(1.14,4.06,.58),V(1.70,4.62,1.0)],{ic:'play',reach:6.5,act:'tv',at:V(1.42,4.32,.79)});
  fixed('tvj',['Chat with J3D on WhatsApp'],['bed'],[V(1.63,4.05,.93),V(1.67,4.09,.97)],{ic:'chat',reach:6.5,act:'link',at:V(1.655,4.065,.975)});
  fixed('stereo',['Next song'],['bed'],[V(1.24,4.10,.29),V(1.60,4.46,.445)],{ic:'note',reach:3.6,act:'stereo',at:V(1.40,4.24,.375)});
  fixed('cart',['Sit in the golf cart'],['jetty','porch'],[V(2,-7,0),V(3,-6,1)],{ic:'cart',reach:4.2,act:'cart',at:V(2.6,-7,.8)});
  fixed('sign',['Chat with J3D on WhatsApp'],['jetty','porch'],[V(1.40,-1.60,.48),V(3.20,-1.36,1.56)],{ic:'chat',reach:11,act:'link',at:V(3.30,-1.42,.47)});
  fixed('sea',['Go down into the sea'],['sun','deck'],[V(3.70,6.58,-.55),V(4.18,7.22,.05)],{ic:'wave',reach:3.6,act:'sea',at:V(3.95,6.92,.02)});
  const by=Object.fromEntries(T.map(t=>[t.id,t]));let loaded=false;
  const shown=n=>P[n]&&P[n].o;const vis=(n,v)=>{for(const o of P[n]?.o||[])if(o.userData.v4)o.visible=v};
  function refresh(){for(const t of T)for(const n of t.show||[]){const any=T.some(q=>(q.show||[]).includes(n)&&q.p.some(k=>P[k]&&(P[k].t>.002||P[k].to>0)));vis(n,any)}}
  const local=new THREE.Matrix4(),ray=new THREE.Ray(),hit=new THREE.Vector3(),bx=new THREE.Box3();
  const boxOf=t=>{if(t.fixed)return[[t.box,t.m||null]];return t.p.map(n=>{const p=P[n];if(!p||p.box.isEmpty())return null;bx.copy(p.box);if(t.grow){bx.min.x+=t.grow[0]*S;bx.min.y+=t.grow[1]*S;bx.min.z+=t.grow[2]*S;bx.max.x+=t.grow[3]*S;bx.max.y+=t.grow[4]*S;bx.max.z+=t.grow[5]*S}bx.expandByScalar(t.pad);return[bx.clone(),p.m]}).filter(Boolean)};
  const usable=t=>t.z.includes(zoneNow())&&(t.fixed||loaded||!t.show)&&(!t.when||t.when());
  const rc=new THREE.Raycaster(),nd=new THREE.Vector2();
  function pick(x,y,solid=true){nd.set(x,y);rc.setFromCamera(nd,camera);let best=null,bd=1e9;
    for(const t of T){if(!usable(t))continue;for(const [b,m] of boxOf(t)){ray.copy(rc.ray);if(m)ray.applyMatrix4(local.copy(m).invert());if(!ray.intersectBox(b,hit))continue;const d=hit.distanceTo(ray.origin);if(d<Math.min(bd,t.reach+.6)){bd=d;best=t}}}
    if(best&&solid&&best.id!=='glass'){rc.far=bd-.10;rc.near=.05;const own=new Set(best.p.flatMap(n=>P[n].o));const h=rc.intersectObjects(inner.filter(o=>o.visible&&!own.has(o)&&!o.isInstancedMesh),false);rc.far=1e9;if(h.length&&bd-h[0].distance>.16)return null}
    return best&&{t:best,d:bd}}
  const words=t=>t.txt?t.txt():t.l[t.on&&t.l[1]?1:0];
  function act(t){
    if(t.act==='link'){link();return}
    if(t.act){actions[t.act]?.(t);return}
    t.on=!t.on;if(t.water){onWater(t.water,t.on)}else Sound.play(t.snd,t.on);
    for(const n of t.p){const p=part(n);p.to=t.on?1:0;p.dur=t.dur}refresh()}
  /* at once, without movement or sound */
  function snap(id,on){const t=by[id];if(!t||!!t.on===on)return;t.on=on;if(t.water)onWater(t.water,on);for(const n of t.p){const p=part(n);p.to=p.t=on?1:0;p.dur=t.dur;place(p)}refresh()}
  function step(dt,pos){let mv=false;for(const n in P){const p=P[n];if(p.t===p.to)continue;mv=true;const d=dt/p.dur;p.t=p.t<p.to?Math.min(p.to,p.t+d):Math.max(p.to,p.t-d);place(p);if(p.t===p.to&&!p.to)refresh()}
    // drawers and cupboard doors close behind the visitor
    for(const t of T)if(t.on&&t.show){const c=center(t);if(Math.hypot(pos.x*S-c.x,-pos.y*S-c.z)>6.6)act(t)}return mv}
  const cc=new THREE.Vector3();function center(t){if(t.at)return cc.copy(t.at);const [b,m]=boxOf(t)[0]||[t.box];if(!b)return cc.set(0,-99,0);b.getCenter(cc);if(t.face==='z')cc.z=b.min.z;else if(t.face==='x')cc.x=b.min.x;if(m)cc.applyMatrix4(m);return cc}
  /* what stands in the way while doors are shut (plan units: x0 x1 y0 y1) */
  function blocks(){const o=[],e=n=>P[n]?P[n].t:0;const L=e('deckL'),Rr=e('deckR');if(P.deckL){o.push([-.95+.33*L,-.27+.33*L,5.03,5.19],[.56-.50*Rr,1.24-.50*Rr,5.03,5.19])}
    {const k=e('side');if(k>0){o.push([2.0,2.16,2.38,3.20])}else o.push([2.0,2.16,2.38,3.92])}
    {const k=e('mirr');if(k>.02)o.push([1.94,2.02,1.72-.70*k,2.42-.70*k])}
    {const k=e('bdoor');if(k>.02)o.push([2.62-.48*k,3.12-.48*k,2.33,2.42])}
    o.push(e('entry')>.5?[-.24,.43,.30,.38]:[.385,.46,-.31,.33]);      // front door: shut in its frame, or standing on the porch
    o.push(e('shdoor')<.5?[2.03,2.07,-1.0,-.49]:[2.05,2.40,-.505,-.475]);o.push(e('wcdoor')<.5?[2.03,2.07,-.30,.40]:[2.05,2.47,.385,.425]);      // the last bit of an open glass door does not stop anybody
    o.push([2.035,2.065,-1.26,-.98]);return o}
  return{P,T,by,add,part,pick,act,snap,step,words,center,usable,blocks,refresh,vis,place,set loaded(v){loaded=v;refresh()},get loaded(){return loaded}}}
