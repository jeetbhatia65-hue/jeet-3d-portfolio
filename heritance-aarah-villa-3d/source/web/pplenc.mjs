// build/pplr.json + pplr.raw -> build/ppl.bin + pplh.json : two levels of detail for every guest and vehicle, packed small
import fs from 'fs';import {MeshoptEncoder as E,MeshoptSimplifier as Z} from 'meshoptimizer';await E.ready;await Z.ready;Z.useExperimentalFeatures=true;const B='../build/',h=JSON.parse(fs.readFileSync(B+'pplr.json')),raw=fs.readFileSync(B+'pplr.raw'),out=[];let n=0;
const put=b=>{const r=[n,b.length];out.push(Buffer.from(b));n+=b.length;const p=(4-n%4)%4;if(p){out.push(Buffer.alloc(p));n+=p}return r};
const arr=(T,[o,l])=>new T(raw.buffer.slice(raw.byteOffset+o,raw.byteOffset+o+l));
const R={ch:[],veh:[],clips:{}};let T0=0,T1=0;
function lod(g,idx,target,err,w,keep){ // simplified triangles, then only the points they use
  const P=arr(Float32Array,g.pos),N=arr(Float32Array,g.nrm),U=g.uv&&arr(Float32Array,g.uv),A=arr(Float32Array,g.ao),nv=g.nv,at=new Float32Array(nv*5);
  for(let i=0;i<nv;i++){at[i*5]=N[i*3];at[i*5+1]=N[i*3+1];at[i*5+2]=N[i*3+2];at[i*5+3]=U?U[i*2]:0;at[i*5+4]=U?U[i*2+1]:0}
  let lk=null;if(keep){const q=arr(Uint8Array,g.wgt);lk=new Uint8Array(nv);for(let i=0;i<nv;i++)lk[i]=q[i*4+3]===204?1:0}      // sunglasses keep their shape
  let ix=idx;if(target<idx.length/3){const [r,e]=Z.simplifyWithAttributes(idx,P,3,at,5,w,lk,target*3,err,[]);ix=r}
  ix=new Uint32Array(ix);const [map,u]=E.reorderMesh(ix,true,true);const e=g.box,pos=new Uint16Array(u*4),nrm=new Int8Array(u*4),uv=U&&new Uint16Array(u*2),o={nv:u,ni:ix.length,box:e};
  const src={jnt:g.jnt&&arr(Uint8Array,g.jnt),wgt:g.wgt&&arr(Uint8Array,g.wgt),col:g.col&&arr(Uint8Array,g.col)},dst={};for(const k in src)if(src[k])dst[k]=new Uint8Array(u*4);
  for(let i=0;i<nv;i++){const t=map[i];if(t===0xffffffff)continue;for(let k=0;k<3;k++){pos[t*4+k]=Math.round(Math.min(1,Math.max(0,(P[i*3+k]-e[k])/e[k+3]))*65535);nrm[t*4+k]=Math.round(N[i*3+k]*127)}nrm[t*4+3]=Math.round(Math.min(1,A[i])*127);if(uv){uv[t*2]=Math.round(Math.min(1,Math.max(0,U[i*2]))*65535);uv[t*2+1]=Math.round(Math.min(1,Math.max(0,U[i*2+1]))*65535)}for(const k in dst)dst[k].set(src[k].subarray(i*4,i*4+4),t*4)}
  const pk=(a,s)=>put(E.encodeGltfBuffer(new Uint8Array(a.buffer),u,s,'ATTRIBUTES'));o.pos=pk(pos,8);o.nrm=pk(nrm,4);if(uv){o.uv=pk(uv,4);o.ub=[0,0,1,1]}for(const k in dst)o[k]=pk(dst[k],4);
  const big=u>65535,ib=big?ix:Uint16Array.from(ix);o.idx=put(E.encodeGltfBuffer(new Uint8Array(ib.buffer),ix.length,big?4:2,'TRIANGLES'));return o}
for(const g of h.ch){const idx=arr(Uint32Array,g.idx),d=g.n==='dog',sw=/^(sw|fa)/.test(g.n),o={n:g.n,sex:g.sex,J:g.J,A:g.A,hip:g.hip,par:g.par,dy:g.dy,h:g.box[1]+g.box[4],lod:[lod(g,idx,sw?5200:6800,.02,[.35,.35,.35,.9,.9],!d),lod(g,idx,d?900:1900,.06,[.25,.25,.25,.5,.5])]};T0+=o.lod[0].ni/3;T1+=o.lod[1].ni/3;R.ch.push(o);console.log(g.n,g.nt,'->',o.lod.map(l=>l.ni/3+' t '+l.nv+' v').join(' , '))}
for(const g of h.veh){const idx=arr(Uint32Array,g.idx),t=g.nt;R.veh.push({n:g.n,lod:[lod(g,idx,t,.0,[.3,.3,.3,0,0]),lod(g,idx,Math.round(t*.28),.05,[.2,.2,.2,0,0])]});console.log(g.n,t,'->',R.veh.at(-1).lod.map(l=>l.ni/3).join(' '))}
for(const k in h.clips){const c=h.clips[k];const q=arr(Int16Array,c.q);R.clips[k]={n:c.n,fps:c.fps,v:c.v,q:put(E.encodeGltfBuffer(new Uint8Array(q.buffer),q.length/4,8,'ATTRIBUTES')),p:put(new Uint8Array(arr(Int16Array,c.p).buffer))}}
fs.writeFileSync(B+'ppl.bin',Buffer.concat(out));fs.writeFileSync(B+'pplh.json',JSON.stringify(R));console.log('ppl.bin KB',(n/1e3).toFixed(0),'json KB',(JSON.stringify(R).length/1e3).toFixed(0),'tris',T0,T1)
