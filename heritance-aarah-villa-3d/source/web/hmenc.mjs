import fs from 'fs';import {MeshoptEncoder as E} from 'meshoptimizer';await E.ready;const B='../build/',h=JSON.parse(fs.readFileSync(B+'hmh_raw.json')),raw=fs.readFileSync(B+'hm.raw');const out=[];let n=0;
const put=b=>{const r=[n,b.length];out.push(Buffer.from(b));n+=b.length;const p=(4-n%4)%4;if(p){out.push(Buffer.alloc(p));n+=p}return r};
for(const g of h.groups){const S={pos:8,nrm:4,uv:4,ld:4,ls:4};let idx=new Uint32Array(raw.buffer.slice(raw.byteOffset+g.idx[0],raw.byteOffset+g.idx[0]+g.idx[1]));const [map,u]=E.reorderMesh(idx,true,true);g.nv=u;
  for(const k in S)if(g[k]){const s=S[k],src=raw.subarray(g[k][0],g[k][0]+g[k][1]),d=new Uint8Array(u*s);for(let i=0;i<src.length/s;i++){const t=map[i];if(t!==0xffffffff)d.set(src.subarray(i*s,i*s+s),t*s)}g[k]=put(E.encodeGltfBuffer(d,u,s,'ATTRIBUTES'))}
  const big=u>65535,ib=big?idx:Uint16Array.from(idx);g.idx=put(E.encodeGltfBuffer(new Uint8Array(ib.buffer),idx.length,big?4:2,'TRIANGLES'))}
fs.writeFileSync(B+'hm.bin',Buffer.concat(out));fs.writeFileSync(B+'hmh.json',JSON.stringify(h));console.log('hm.bin KB',(n/1e3).toFixed(0),'groups',h.groups.length)
