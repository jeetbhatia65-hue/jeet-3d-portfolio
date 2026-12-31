// room sizes from the plan, drawn on the floor
import * as THREE from 'three';
const FT=m=>{const i=Math.round(m/.0254),f=Math.floor(i/12);return `${f}′ ${i%12}″`};
// [room, [x0,y0,x1,y1] of a line on the floor]; the lengths are the ones printed on the drawing; null = measured on the drawing
const LINES={L:[[7.95,4.02,14.138,4.02,6.188],[9.72,2.0,9.72,6.625,4.625],[13.0,3.40,13.0,6.625,null]],K:[[14.238,3.56,16.138,3.56,1.90],[14.92,1.46,14.92,4.56,3.10]],M:[[1.75,2.86,5.0,2.86,3.25],[4.18,0,4.18,3.40,3.40]],S:[[1.30,4.22,4.402,4.22,3.102],[3.62,3.50,3.62,6.625,3.125]],A:[[11.098,2.36,14.138,2.36,3.04],[11.95,0,11.95,3.30,3.30]],T1:[[6.25,4.52,7.85,4.52,1.60],[6.72,3.50,6.72,5.675,2.175]],T2:[[4.502,5.40,6.152,5.40,1.65],[5.05,4.65,5.05,6.625,1.975]],T3:[[.15,1.36,1.65,1.36,1.50],[1.38,0,1.38,2.25,2.25]],P:[[5.10,2.62,7.95,2.62,null]],F:[[14.238,5.30,16.038,5.30,1.80],[16.238,3.66,16.988,3.66,.75]],U:[[14.238,1.0,16.038,1.0,1.80]],R:[[.0,4.0,1.20,4.0,1.20],[.36,2.35,.36,6.625,null]]};
export function makeMeasure({scene,G,api,UI}){
  let on=false;const grp=new THREE.Group();grp.matrixAutoUpdate=true;scene.add(grp);const labels=[],w=new THREE.Vector3();
  const mat=new THREE.ShaderMaterial({uniforms:{uLin:G.uLin},vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float uLin;void main(){if(uLin>.5)discard;gl_FragColor=vec4(1.,.56,.20,.95);}',transparent:true,depthTest:true});
  const box=document.getElementById('dims');
  function build(k){for(const c of[...grp.children]){grp.remove(c);c.geometry.dispose()}labels.length=0;box.textContent='';if(!on)return;
    for(const[x0,y0,x1,y1,len]of LINES[k]||[]){const L=Math.hypot(x1-x0,y1-y0),h=Math.abs(x1-x0)>Math.abs(y1-y0),t=.007,z=.016;const b=(a,c,d,e)=>{const g=new THREE.BoxGeometry(d-a,.002,e-c);g.translate((a+d)/2,z,-(c+e)/2);const m=new THREE.Mesh(g,mat);m.renderOrder=4;m.updateMatrixWorld();grp.add(m)};
      if(h){b(x0,y0-t,x1,y0+t);b(x0,y0-.09,x0+2*t,y0+.09);b(x1-2*t,y0-.09,x1,y0+.09)}else{b(x0-t,y0,x0+t,y1);b(x0-.09,y0,x0+.09,y0+2*t);b(x0-.09,y1-2*t,x0+.09,y1)}
      const e=document.createElement('div');e.className='dim';const m=len??L;e.innerHTML=`<b>${len==null?'about ':''}${m.toFixed(2)} m</b><span>${FT(m)}</span>`;box.append(e);labels.push({e,a:[x0,y0],b:[x1,y1]})}}
  let k0='';
  return{get on(){return on},toggle(v){on=v??!on;k0='';box.hidden=!on;UI.measure(on);if(!on)build('')},
    step(){if(!on)return;if(api.cur!==k0){k0=api.cur;build(k0)}const c=api.cam;for(const l of labels){ // the label sits at the visible part of its line
      let best=null,bd=1e9;for(let i=1;i<16;i++){const t=i/16,x=l.a[0]+(l.b[0]-l.a[0])*t,y=l.a[1]+(l.b[1]-l.a[1])*t;w.copy(api.V(x,y,.03)).project(c);const px=(w.x+1)/2*innerWidth,py=(1-w.y)/2*innerHeight;if(w.z>1||Math.abs(w.x)>.86||w.y<-.80||w.y>.9||py>innerHeight-175&&(px>innerWidth-215||api.touch&&px<195)||py<130)continue;const d=Math.abs(w.x)+Math.abs(t-.5)*.9+(w.y<-.55?.4:0);if(d<bd){bd=d;best=[w.x,w.y]}}
      l.e.style.opacity=best?1:0;if(best)l.e.style.transform=`translate(-50%,-50%) translate(${((best[0]+1)/2*innerWidth).toFixed(1)}px,${((1-best[1])/2*innerHeight).toFixed(1)}px)`}}}}
