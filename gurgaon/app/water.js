// taps and showers that run
import * as THREE from 'three';
import {WATERF} from './shaders.js';
export function makeWater({root,G,Sound,cam}){
  const VS=`varying vec2 vUv;varying vec3 vWP;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const list=[],spots=[];
  const mat=()=>new THREE.ShaderMaterial({uniforms:{uTime:G.uTime,uEV:G.uEV,uLin:G.uLin,uRes:G.uRes,uWB:G.uWB,uOn:{value:0},uW:{value:new THREE.Vector3(.05,.05,.05)}},vertexShader:VS,fragmentShader:WATERF,transparent:true,depthWrite:false,side:THREE.DoubleSide});
  const add=(r,geo,m,kind,x,y)=>{const o=new THREE.Mesh(geo,m);o.visible=false;o.renderOrder=6;root.add(o);const w={r,o,m,on:0,v:0,kind,x,y};list.push(w);return w};
  const stream=(r,x,y,z1,z0,rad,sx,sy,sz)=>{const g=new THREE.CylinderGeometry(rad*.78,rad,z1-z0,12,1,true);g.rotateX(Math.PI/2);g.translate(x,y,(z0+z1)/2);const w=add(r,g,mat(),'tap',x,y);spots.push({r,p:[sx??x,sy??y,sz??z1+.05],s:.13,t:'Tap',f:()=>flip(w)})};
  const rain=(r,x,y,z1,sx,sy)=>{const P=[],U=[],I=[];for(let g=1;g<6;g++)for(let k=0;k<g*6;k++){const a=k/(g*6)*6.2832+g*.3,px=x+.0185*g*Math.cos(a),py=y+.0185*g*Math.sin(a),qx=x+.026*g*Math.cos(a),qy=y+.026*g*Math.sin(a);for(const[c,s]of[[1,0],[0,1]]){const b=P.length/3,h=.0016;P.push(px-c*h,py-s*h,z1,px+c*h,py+s*h,z1,qx+c*h,qy+s*h,.0,qx-c*h,qy-s*h,.0);const o=Math.random();U.push(o,o+2.2,o+1,o+2.2,o+1,o,o,o);I.push(b,b+1,b+2,b,b+2,b+3)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeBoundingSphere();const w=add(r,g,mat(),'shower',x,y);spots.push({r,p:[sx,sy,1.10],s:.16,t:'Shower',f:()=>flip(w)},{r,p:[x,y,1.96],s:.16,t:'Shower',f:()=>flip(w)})};
  const flip=(w,v)=>{w.on=v??(w.on?0:1);Sound.click()};
  stream('K',15.893,1.84,1.052,.665,.0085,16.06,1.84,1.10);
  stream('T1',7.655,4.645,.975,.815,.0075,7.79,4.645,.98);stream('T2',5.957,4.9275,.975,.815,.0075,6.09,4.9275,.98);stream('T3',.74,.365,.975,.815,.0075,.60,.365,.98);
  rain('T1',7.49,5.40,1.925,7.80,5.42);rain('T2',4.862,6.22,1.925,4.55,6.20);rain('T3',.51,1.84,1.925,.20,1.82);
  return{spots,list,flip,set(r,kind,v){const w=list.find(w=>w.r===r&&w.kind===kind);if(w)flip(w,v)},
    step(dt){const c=cam.position;let t=0,s=0;for(const w of list){w.v+=(w.on-w.v)*(1-Math.exp(-dt*7));w.o.visible=w.v>.02;w.m.uniforms.uOn.value=w.v;if(w.o.visible){const d=Math.hypot(c.x-w.x,-c.z-w.y),a=w.v*Math.min(1,1.1/Math.max(.6,d))*(d>5?0:1);if(w.kind==='tap')t=Math.max(t,a);else s=Math.max(s,a);const e=G.uEV.value;w.m.uniforms.uW.value.setScalar(.42/e)}}Sound.loop('tap',t);Sound.loop('shower',s)}}}
