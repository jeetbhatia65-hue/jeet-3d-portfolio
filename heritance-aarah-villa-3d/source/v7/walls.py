# the villa as the page draws it, with the doors open: triangles -> points for measuring the distance to the walls (metres)
import sys,base64,numpy as np
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);pg=b.new_page(viewport=dict(width=320,height=200));pg.goto('file:///home/claude/web/index.html?test'+(sys.argv[1] if len(sys.argv)>1 else ''));pg.wait_for_function('window.__later===true',timeout=900000)
    n=pg.evaluate("""()=>{const v=window.__v,P=v.parts;for(const [k,o] of [['entry',false],['deck',false],['bdoor',false],['mirr',false],['side',false],['wcdoor',true],['shdoor',true]])P.snap(k,o);v.shot(.1,2.5,0,0);v.scene.updateMatrixWorld(true);
      const skip=new Set();for(const r of [v.ppl?.root,v.btl?.root,v.air?.root,v.hm&&!v.VIEW.hm?v.hm:null])r?.traverse(o=>skip.add(o));const out=[],names=[];const e=new Float32Array(16);
      v.scene.traverse(o=>{if(!o.isMesh||skip.has(o)||!o.geometry.attributes.position||o.userData.hm&&!v.VIEW.hm)return;if(!o.visible&&!o.userData.v4)return;const g=o.geometry,a=g.attributes.position,nm=o.material.name||o.name||o.material.type;if(g.isInstancedBufferGeometry)return;{const a=g.attributes.position;if(a.count<4000&&Math.abs(a.getY(0))===10)return}g.computeBoundingBox();const bb=g.boundingBox;if(bb.max.y-bb.min.y>19.9&&bb.max.y-bb.min.y<20.1&&o.material.type==='ShaderMaterial')return;if(bb.max.x-bb.min.x<1.01&&bb.max.z-bb.min.z<.001&&o.material.type==='ShaderMaterial')return;
        const ix=g.index?g.index.array:null,n=ix?ix.length:a.count,k=o.isInstancedMesh?o.count:1;if(n/3*k>900000)return;const m=o.matrixWorld.clone();
        for(let q=0;q<k;q++){const M=m.clone();if(o.isInstancedMesh){const t=m.clone();o.getMatrixAt(q,t);M.multiply(t)}const E=M.elements,w=new Float32Array(n*3);let keep=0;for(let i=0;i<n;i++){const j=ix?ix[i]:i,x=a.getX(j),y=a.getY(j),z=a.getZ(j);w[i*3]=E[0]*x+E[4]*y+E[8]*z+E[12];w[i*3+1]=E[1]*x+E[5]*y+E[9]*z+E[13];w[i*3+2]=E[2]*x+E[6]*y+E[10]*z+E[14];if(Math.abs(w[i*3])<16&&Math.abs(w[i*3+2])<16)keep++}if(keep){out.push(w);names.push([nm,n/3])}}});
      let t=0;for(const w of out)t+=w.length;const all=new Float32Array(t);let o=0;for(const w of out){all.set(w,o);o+=w.length}window.__tri=new Uint8Array(all.buffer);window.__nm=names;return [all.length/9,names.length]}""")
    print('triangles, meshes',n);nm=pg.evaluate('window.__nm');raw=b'';L=pg.evaluate('window.__tri.length');c=12_000_000
    for i in range(0,L,c): raw+=base64.b64decode(pg.evaluate("([i,c])=>{const u=window.__tri.subarray(i,i+c);let s='';for(let k=0;k<u.length;k+=32768)s+=String.fromCharCode.apply(null,u.subarray(k,k+32768));return btoa(s)}",[i,c]))
    b.close()
T=np.frombuffer(raw,np.float32).reshape(-1,3,3).copy();ids=np.concatenate([np.full(int(k),i,np.int32) for i,(_,k) in enumerate(nm)])
np.savez_compressed('/home/claude/dr/geo/tri.npz',T=T,ids=ids,names=np.array([a for a,_ in nm]));print(T.shape,T.min((0,1)),T.max((0,1)))
# points every 3 cm on all triangles inside the box that the camera can reach
S=1.33;c=T.mean(1);ok=(T[:,:,0].max(1)>-4*S)&(T[:,:,0].min(1)<7*S)&(T[:,:,2].max(1)>-11*S)&(T[:,:,2].min(1)<8.2*S);T=T[ok];ids=ids[ok]
e1=T[:,1]-T[:,0];e2=T[:,2]-T[:,0];l=np.maximum(np.linalg.norm(e1,axis=1),np.maximum(np.linalg.norm(e2,axis=1),np.linalg.norm(e2-e1,axis=1)));n=np.minimum(np.ceil(l/.035).astype(int),420);P=[T.reshape(-1,3)];I=[np.repeat(ids,3)]
for k in np.unique(n):
    if k<2: continue
    q=np.where(n==k)[0];u,w=np.meshgrid(np.arange(k+1),np.arange(k+1));m=(u+w)<=k;u=u[m]/k;w=w[m]/k
    for s in range(0,len(q),2000):
        r=q[s:s+2000];pts=T[r,0][:,None]+u[None,:,None]*e1[r][:,None]+w[None,:,None]*e2[r][:,None];pts=pts.reshape(-1,3);g=(np.abs(pts[:,0]-1.5*S)<5.6*S)&(pts[:,2]>-11*S)&(pts[:,2]<8.2*S);P.append(pts[g]);I.append(np.repeat(ids[r],len(u))[g])
P=np.concatenate(P).astype(np.float32);I=np.concatenate(I);g=np.round(P/.02).astype(np.int64);key=(g[:,0]+4096)*(1<<26)+(g[:,1]+4096)*(1<<13)+(g[:,2]+4096);_,f=np.unique(key,return_index=True);np.savez('/home/claude/dr/geo/pts.npz',P=P[f],I=I[f]);print('points',len(f))
