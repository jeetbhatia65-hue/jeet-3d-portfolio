# guests, vehicles and motions -> build/pplr_raw (then web/pplenc.mjs makes ppl.bin)
import sys,os,json;sys.path.insert(0,'/home/claude/ppl')
from rig import *
from PIL import Image
B_='/home/claude/build/';T_='/home/claude/b2/tex/';raw=bytearray();H=dict(ch=[],veh=[],clips={},raw=[])
def put(a): 
    b=a.tobytes();o=len(raw);raw.extend(b);raw.extend(b'\0'*((4-len(b)%4)%4));return [o,len(b)]
ORDER='de_m de_f gb_m gb_f in_m in_f ea_m ea_f af_m af_f cy_f cy_m butler pa_m pa_f sw_m sw_f fa_m fa_f boy girl dog'.split()
Q={};
def clip(name,q,p,fps,speed=0.,loop=True): Q[name]=(np.asarray(q),np.asarray(p),fps,speed,loop)
for k in('mw1','mw2','mw3','fw1','fw2','fw3','mlook','flook','mtalk','ftalk','flaugh','mlaugh','fwave','mwave','fpic','midle','fidle','crawl','breast'): c=CL[k];clip(k,c['q'],c['p'],c['fps'],c['speed'],c['loop'])
for n in('cy_f','cy_m'): q,p,_=cycle(n);clip('ride_'+n,q,p,24)
q,p,_=seated('butler','msit',.79,(.12,.30,.44),hands=[(.170,1.03,.46),(-.170,1.03,.46)],lean=.05);clip('drive',q,p,CL['msit']['fps'])
q,p,_=seated('pa_m','msit',.79,(.09,.30,.42));clip('sit_m',q,p,CL['msit']['fps']);q,p,_=seated('pa_f','fsit',.79,(.07,.30,.42));clip('sit_f',q,p,CL['fsit']['fps'])
for n,s,w in(('tr_m','mtalk',.75),('tr_f','ftalk',.75),('tr_l','flaugh',.55),('tr_ml','mlaugh',.55),('tr_wf','fwave',0),('tr_wm','mwave',0)): q,p=tread(s,w);clip(n,q,p,CL[s]['fps'])
q,p=dogpad();clip('pad',q,p,18/.62)
for k,(q,p,fps,sp,lo) in Q.items():
    q=q/np.linalg.norm(q,axis=-1,keepdims=True);H['clips'][k]=dict(n=len(q),fps=round(float(fps),3),v=round(float(sp),4),q=put(np.round(q*32767).astype('<i2')),p=put(np.round(np.c_[p,np.zeros(len(p))]*8192).astype('<i2')))
WALK=dict(m=('mw1','mw2','mw3','mlook','mtalk','mlaugh','mwave','midle'),f=('fw1','fw2','fw3','flook','ftalk','flaugh','fwave','fpic','fidle'))
tot=0
for n in ORDER:
    d=np.load(O+n+'.npz',allow_pickle=True);c=char(n);p,nr,uv,w,m,t,a=[d[k] for k in('p','n','uv','w','m','t','ao')];lo,hi=p.min(0),p.max(0);e=hi-lo
    ix=np.argsort(-w,1)[:,:4];wt=np.take_along_axis(w,ix,1);wt/=np.maximum(wt.sum(1,keepdims=True),1e-9);wq=np.floor(wt*255+.5).astype(int);wq[:,0]+=255-wq.sum(1)
    J4=ix.astype(np.uint8);W4=np.c_[wq[:,:3],np.array([0,51,102,153,204,255])[m]].astype(np.uint8)
    g=dict(n=n,sex=str(d['sex']),nv=len(p),nt=len(t),box=[*lo.round(5).tolist(),*e.round(5).tolist()],pos=put(p.astype('<f4')),nrm=put(nr.astype('<f4')),uv=put(uv.astype('<f4')),ao=put(a.astype('<f4')),jnt=put(J4),wgt=put(W4),idx=put(t.astype('<u4')),J=np.round(c['J'],4).ravel().tolist(),A=np.round(quat(c['A']),5).ravel().tolist(),hip=round(c['hip'],4),par=c['par'].tolist())
    if n!='dog': g['dy']={k:round(foot_shift(c,Q[k][0],Q[k][1]),4) for k in WALK[g['sex']] }
    H['ch'].append(g)
    im=Image.open(O+n+'.png').convert('RGBA');s=(1024,1536) if n!='dog' else (512,512);im=im.resize(s,Image.LANCZOS) if im.size!=s else im
    if n in('sw_m','sw_f','fa_m','fa_f','boy','girl','cy_m','butler','pa_m','pa_f'): im=im.resize((768,1152),Image.LANCZOS)
    im.save(f'{T_}ppl_{n}_c.webp',quality=72,alpha_quality=80,method=6);tot+=os.path.getsize(f'{T_}ppl_{n}_c.webp')
V=np.load(O+'veh.npy',allow_pickle=True).item()
for k,(p,q,c,t,a) in V.items():
    lo,hi=p.min(0),p.max(0);e=np.maximum(hi-lo,1e-4);col=np.c_[c[:,:3],c[:,3]*28].round().astype(np.uint8);H['veh'].append(dict(n=k,nv=len(p),nt=len(t),box=[*lo.round(5).tolist(),*e.round(5).tolist()],pos=put(p.astype('<f4')),nrm=put(q.astype('<f4')),ao=put(a.astype('<f4')),col=put(col),idx=put(t.astype('<u4'))))
json.dump(H,open(B_+'pplr.json','w'));open(B_+'pplr.raw','wb').write(raw);print('raw MB',len(raw)/1e6,'pictures KB',tot//1000,'clips',len(Q))
for g in H['ch'][:4]: print(g['n'],g['dy'])
