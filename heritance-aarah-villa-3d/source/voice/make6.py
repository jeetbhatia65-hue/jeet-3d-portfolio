# the butler's voice, version 6: best takes of Supertonic 3 (MIT) joined with natural pauses and soft breaths. Word and mouth times come from a
# Kokoro (Apache 2.0) reading of the same words, laid over the new recording (dynamic time warping)
import json,re,sys,os,subprocess,numpy as np,soundfile as sf,librosa
sys.path.insert(0,'/home/claude/voice');os.chdir('/home/claude/voice')
from g2p import G
from tts import say,SR as KR,VOC
os.chdir('/home/claude/voice6')
from scipy.signal import butter,sosfilt,lfilter
OUT='/home/claude/b2/tex/';SR=44100
SC=json.load(open('script6.new.json'));TK=json.load(open('takes.json'));ONLY=sys.argv[1].split(',') if len(sys.argv)>1 and sys.argv[1]!='all' else list(SC)
GAP={'shower.1':.92,'end.2':.75,'bye.1':.60,'tv.1':.62}
FIX={'Aarah':'[Aarah](/ˈɑːɹɑː/)','Nespresso':'[Nespresso](/nɛspɹˈɛsQ/)','washroom':'[washroom](/wˈɒʃɹuːm/)','J3D':'[Jaydee](/ʤˌAθɹˌidˈi/)','3D':'[Threedee](/θɹˌidˈi/)'}
BACK={'Jaydee':'J3D','Threedee':'3D'}
VI=['SIL','PP','FF','TH','DD','KK','CH','SS','NN','RR','AA','E','I','O','U'];M={}
for k,s in dict(PP='pbm',FF='fv',TH='θð',DD='td',KK='kɡŋ',CH='ʧʤʃʒ',SS='sz',NN='nl',RR='ɹ',AA='ɑaʌɐ',E='ɛeəɜæᵊ',I='ɪij',O='ɒɔ',U='ʊuw').items():
    for c in s: M[c]=k
DI=dict(A=('E','I'),I=('AA','I'),W=('AA','U'),Q=('E','U'),Y=('O','I'),O=('O','U'))
def visemes(tm):
    R=[];st=None
    for c,a,b in tm:
        if c in 'ˈˌ': st=a if st is None else st;continue
        if st is not None: a=st;st=None
        if c=='ː' and R: R[-1][1]=b;continue
        if c in DI: m=a+(b-a)*.58;R.append([a,m,DI[c][0]]);R.append([m,b,DI[c][1]])
        elif c in M: R.append([a,b,M[c]])
        elif c=='h': R.append([a,b,'E'])
        else: R.append([a,b,'SIL'])
    o=[]
    for r in R:
        if o and o[-1][2]==r[2]: o[-1][1]=r[1]
        else: o.append(r)
    return o
def words(ps,tk,tm):
    i=0;seq=[(k,c) for k,c in enumerate(ps) if c in VOC];assert len(seq)==len(tm);at={k:tm[j] for j,(k,c) in enumerate(seq)};W=[]
    for t in tk:
        p=t.phonemes or '';ks=[k for k in range(i,i+len(p)) if k in at]
        if ks and re.search(r'\w',t.text): W.append([BACK.get(t.text,t.text),at[ks[0]][1],at[ks[-1]][2]])
        i+=len(p)+len(t.whitespace)
    return W
def feat(a,sr):
    x=librosa.resample(a.astype(np.float32),orig_sr=sr,target_sr=16000);S=librosa.feature.melspectrogram(y=x,sr=16000,n_fft=512,hop_length=160,n_mels=40,fmin=80,fmax=7600);L=librosa.power_to_db(S+1e-9,top_db=60);c=librosa.feature.mfcc(S=L,n_mfcc=16);e=c[:1];c=np.concatenate([e*.35,c[1:]]);c=(c-c.mean(1,keepdims=True))/(c.std(1,keepdims=True)+1e-6);c[0]*=1.6;return np.concatenate([c,.6*librosa.feature.delta(c,width=5)])
def warp(k,kr,a,sr):
    X,Y=feat(k,kr),feat(a,sr);D,P=librosa.sequence.dtw(X,Y,metric='euclidean',step_sizes_sigma=np.array([[1,1],[0,1],[1,0],[1,2],[2,1]]),weights_mul=np.array([1.,1.25,1.25,1.5,1.5]));P=P[::-1];t=np.unique(P[:,0]);u=np.array([np.median(P[P[:,0]==i,1]) for i in t]);u=np.maximum.accumulate(u);c=D[-1,-1]/len(P);return (lambda x:float(np.interp(x,t*.01,u*.01))),c
def edges(a,sr,lo=-40):
    h=int(.005*sr);e=librosa.feature.rms(y=a,frame_length=int(.02*sr),hop_length=h)[0];db=20*np.log10(e/e.max()+1e-7);on=np.nonzero(db>lo)[0];return on[0]*h/sr,on[-1]*h/sr
rng=np.random.default_rng(5)
def breath(d,lev):
    """a soft breath in: noise through the shape of an open mouth, swelling slowly and stopping quickly"""
    n=int(d*SR);x=rng.standard_normal(n+SR//5);y=np.zeros_like(x)
    for f,bw,g in((560,260,.45),(1380,320,1.0),(2450,480,.72),(3700,800,.38),(5600,1500,.16)):
        r=np.exp(-np.pi*bw/SR);y+=g*lfilter([1-r],[1,-2*r*np.cos(2*np.pi*f/SR),r*r],x)*np.sqrt(bw/300)
    y=y[SR//5:];t=np.linspace(0,1,n);e=np.sin(np.pi*np.minimum(1,t/1.36))**1.7*np.clip((1-t)/.16,0,1)**.8*(1+.10*np.interp(t,np.linspace(0,1,9),rng.standard_normal(9)));y*=e;return y/np.sqrt((y**2).mean()+1e-12)*lev
meta=json.load(open('voice.json')) if os.path.exists('voice.json') else {}
for k in ONLY:
    A=np.zeros(0);W=[];V=[];S=[];cost=[]
    for ci,txt in enumerate(c.strip() for c in SC[k].split('~')):
        src=txt
        for a,b in FIX.items(): src=re.sub(rf'(?<![\w\[]){a}\b(?!\])',b,src)
        ps,tk=G(src);ka,tm=say(ps,'am_michael' if 0 else 'bm_george:.6+bm_lewis:.4',1.0);T=[x for q in TK.values() for x in q if x['t']==txt]
        if T:
            T.sort(key=lambda x:-x['s']);a,sr=sf.read(T[0]['p'],dtype='float32');assert sr==SR
        else: a=librosa.resample(ka,orig_sr=KR,target_sr=SR);print('  no take yet:',k,ci)
        s0,s1=edges(a,SR);k0,k1=edges(ka,KR);a=a[max(0,int((s0-.035)*SR)):int((s1+.13)*SR)].copy();ka=ka[max(0,int((k0-.035)*KR)):int((k1+.13)*KR)];ko=max(0,k0-.035);tm=[(c,max(0,x-ko),max(0,y-ko)) for c,x,y in tm]
        f=int(.012*SR);a[:f]*=np.linspace(0,1,f);g=int(.08*SR);a[-g:]*=np.linspace(1,0,g)**1.5;m,c=warp(ka,KR,a,SR);cost.append(c);a=a/np.sqrt((a**2).mean())*.09
        if ci:
            gap=GAP.get(f'{k}.{ci}',.36+.10*rng.random());d=.27+.10*rng.random();z=np.zeros(int(gap*SR));b=breath(d,.09*10**(-24/20));j=len(z)-len(b)-int(.03*SR);z[max(0,j):max(0,j)+len(b)]+=b[:len(z)-max(0,j)];A=np.concatenate([A,z])
        t0=len(A)/SR;A=np.concatenate([A,a]);w=words(ps,tk,tm);W+=[[q,t0+m(x),t0+m(y)] for q,x,y in w];V+=[[t0+m(x),t0+m(y),q] for x,y,q in visemes(tm)]+[[t0+len(a)/SR,t0+len(a)/SR+.1,'SIL']]
        ss=[x.group(0).strip() for x in re.finditer(r"[^.!?]+[.!?]+",txt)];wi=0
        for x in ss:
            n=len(re.findall(r"[A-Za-z0-9'\-]+",x));q=w[wi:wi+n];wi+=n;S.append([round(t0+(m(q[0][1]) if q else 0),3),x])
    A=np.concatenate([A,np.zeros(int(.10*SR))]);A=sosfilt(butter(2,65,'hp',fs=SR,output='sos'),A);wav=f'/tmp/v6_{k}.wav';sf.write(wav,A/np.abs(A).max()*.75,SR);mp3=f'{OUT}vo_{k}.mp3'
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',wav,'-af','equalizer=f=170:t=q:w=1:g=1.2,equalizer=f=6800:t=q:w=1.6:g=-1.5,acompressor=threshold=-21dB:ratio=1.9:attack=12:release=180:makeup=1,loudnorm=I=-18:TP=-2:LRA=9,aresample=44100','-ac','1','-c:a','libmp3lame','-b:a','64k',mp3],check=True)
    o=[]
    for x,y,v in sorted(V,key=lambda r:r[0]):      # shapes shorter than 35 ms are too quick to be seen
        if o and x-o[-1][0]<.035: o[-1]=[o[-1][0],v if v!='SIL' else o[-1][1]]
        elif not o or o[-1][1]!=v: o.append([x,v])
    meta[k]=dict(d=round(len(A)/SR,2),s=S,w=[[re.sub(r"[^\w']",'',q.lower()),round(x,3)] for q,x,y in W],v=''.join('%s%s'%(chr(48+VI.index(v)),'%03x'%int(round(x*100))) for x,v in o))
    print(k,meta[k]['d'],'s',os.path.getsize(mp3)//1024,'KB fit',' '.join('%.1f'%c for c in cost),[(round(t,2),x[:18]) for t,x in S],flush=True)
json.dump(meta,open('voice.json','w'));json.dump({k:meta[k] for k in SC if k in meta},open('/home/claude/voice/voice.json','w'));print('total',round(sum(m['d'] for m in meta.values()),1),'s',sum(os.path.getsize(f'{OUT}vo_{k}.mp3') for k in meta)//1024,'KB')
