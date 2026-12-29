import fs from 'fs';import {MeshoptEncoder as E} from 'meshoptimizer';await E.ready;const B='../build/',h=JSON.parse(fs.readFileSync(B+'btl_raw.json')),raw=fs.readFileSync(B+'btl.raw'),out=[];let n=0;
const put=b=>{const r=[n,b.length];out.push(Buffer.from(b));n+=b.length;const p=(4-n%4)%4;if(p){out.push(Buffer.alloc(p));n+=p}return r};
for(const g of h.geo){const idx=new Uint32Array(raw.buffer.slice(raw.byteOffset+g.idx[0],raw.byteOffset+g.idx[0]+g.idx[1]));const [map,u]=E.reorderMesh(idx,true,true),nv0=g.nv;g.nv=u;
  const st=(r,s)=>{const src=raw.subarray(r[0],r[0]+r[1]),d=new Uint8Array(u*s);for(let i=0;i<nv0;i++){const t=map[i];if(t!==0xffffffff)d.set(src.subarray(i*s,i*s+s),t*s)}return put(E.encodeGltfBuffer(d,u,s,'ATTRIBUTES'))};
  for(const [k,s] of [['pos',8],['nrm',4],['uv',4],['jnt',4],['wgt',4]])g[k]=st(g[k],s);if(g.mor)for(const m of g.mor)m.d=st(m.d,4);
  g.idx=put(E.encodeGltfBuffer(new Uint8Array(Uint16Array.from(idx).buffer),idx.length,2,'TRIANGLES'));console.log(g.n,g.lod,nv0,'->',u,idx.length/3)}
for(const k in h.clips){const c=h.clips[k];c.q=put(E.encodeGltfBuffer(new Uint8Array(raw.subarray(c.q[0],c.q[0]+c.q[1])),c.n*52,8,'ATTRIBUTES'));c.p=put(raw.subarray(c.p[0],c.p[0]+c.p[1]))}
fs.writeFileSync(B+'btl.bin',Buffer.concat(out));fs.writeFileSync(B+'btlh.json',JSON.stringify(h));console.log('btl.bin KB',(n/1e3).toFixed(0),'json KB',(JSON.stringify(h).length/1e3).toFixed(1))
