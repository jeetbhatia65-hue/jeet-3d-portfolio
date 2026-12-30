/* the television: two short films made in this villa. They run without sound while a guest is in the room; whoever wants to watch sits down in front of it */
import * as THREE from 'three';
export const FILMS=[['tvf1','This villa, by J3D'],['tvf2','Under the sea']];
export function makeTV({mesh,u,files,bytes,ver,web,Sound,S}){
  const v=document.createElement('video');Object.assign(v,{muted:true,loop:true,playsInline:true,preload:'auto'});v.setAttribute('playsinline','');v.setAttribute('muted','');
  const kind=['mp4','webm'].filter(k=>files.includes(FILMS[0][0]+'.'+k)&&v.canPlayType(k==='mp4'?'video/mp4; codecs="avc1.4D401F, mp4a.40.2"':'video/webm; codecs="vp9, opus"'))[0];
  /* where the screen is, which way it looks, and the seat in front of it */
  mesh.updateWorldMatrix(true,false);const g=mesh.geometry,a=g.attributes.position,uv=g.attributes.uv,n=new THREE.Vector3(),c=new THREE.Vector3(),p=new THREE.Vector3(),P=[];for(let i=0;i<a.count;i++)P.push([p.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).clone(),uv.getX(i),uv.getY(i)]);
  n.fromBufferAttribute(g.attributes.normal,0).transformDirection(mesh.matrixWorld);const box=new THREE.Box3().setFromPoints(P.map(q=>q[0]));box.getCenter(c);const side=new THREE.Vector3(-n.z,0,n.x).normalize(),W=2*Math.max(...P.map(q=>Math.abs(q[0].clone().sub(c).dot(side)))),H=box.max.y-box.min.y;
  const eye=c.clone().addScaledVector(n,1.62).setY(c.y+.10),q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(eye,c.clone().setY(c.y-.02),new THREE.Vector3(0,1,0)));
  let i=0,url={},tex=null,want=false,ok=false,dead=!kind,watch=false,off=9,busy=false,fail=0;
  async function src(k){if(url[k])return url[k];const f=FILMS[k][0]+'.'+kind;if(web)return url[k]='assets/'+f+'?v='+ver;const b=await bytes(f);return url[k]=URL.createObjectURL(new Blob([b],{type:'video/'+kind}))}
  /* the first picture is tried on a small canvas: a browser that does not hand out the pixels keeps the still picture on the screen */
  function first(){if(ok||dead||v.readyState<2)return;try{const k=document.createElement('canvas');k.width=k.height=4;const x=k.getContext('2d');x.drawImage(v,0,0,4,4);x.getImageData(0,0,1,1)}catch{dead=true;return}tex=new THREE.VideoTexture(v);tex.flipY=false;tex.colorSpace=THREE.NoColorSpace;tex.generateMipmaps=true;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;tex.anisotropy=2;u.tV.value=tex;ok=true}
  v.addEventListener('loadeddata',first);v.addEventListener('error',()=>{if(++fail>1)dead=true});
  async function go(){if(dead||busy)return;busy=true;try{const s=await src(i);if(v.dataset.k!==String(i)){v.dataset.k=String(i);v.src=s}const r=v.play();if(r)await r.catch(()=>{})}catch(e){console.warn('tv',e);dead=true}finally{busy=false}}
  const sound=()=>{v.muted=!(watch&&Sound.on);v.volume=.85};
  return{eye,q,c,n,W,H,box,FILMS,video:v,get film(){return i},get ok(){return ok},get dead(){return dead},get watch(){return watch},
    /* opening angle that lets the screen fill most of the window, whatever its shape */
    fov(asp){const h=H/2/.70,w=W/2/.92/asp;return 2*Math.atan(Math.max(h,w)/1.62)*57.2958},
    set watch(o){if(o===watch)return;watch=o;if(o&&ok)try{v.currentTime=0}catch{}want=true;off=0;sound();go()},
    next(){i=(i+1)%FILMS.length;ok=ok;go().then(sound);return FILMS[i][1]},sound,
    /* on: the guest can see the set */
    step(dt,on){u.uW.value+=((watch?1:0)-u.uW.value)*Math.min(1,dt*3);if(dead){u.uV.value=0;return}const need=on||watch;off=need?0:off+dt;if(need&&!want){want=true;go()}else if(!need&&want&&off>1.2){want=false;v.pause()}u.uV.value=ok&&v.readyState>=2?1:u.uV.value*(ok?1:0)}}}
