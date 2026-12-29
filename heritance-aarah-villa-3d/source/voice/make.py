# the butler's voice: Kokoro (Apache 2.0) -> mp3 files, word times, mouth shapes
import json,re,sys,os,subprocess,numpy as np,soundfile as sf,librosa
from g2p import G
from tts import say,SR
from scipy.signal import butter,sosfilt
VOICE='bm_george:.6+bm_lewis:.4';SPEED=.93;OUT='/home/claude/b2/tex/'
SC=json.load(open('script.json'));ONLY=sys.argv[1].split(',') if len(sys.argv)>1 else list(SC)
FIX={'Aarah':'[Aarah](/ˈɑːɹɑː/)','Nespresso':'[Nespresso](/nɛspɹˈɛsQ/)','washroom':'[washroom](/wˈɒʃɹuːm/)'}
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
    out=[]
    for r in R:
        if out and out[-1][2]==r[2]: out[-1][1]=r[1]
        else: out.append(r)
    return out
def words(ps,tk,tm):
    # position of every token in the phoneme string, then its first and last sound
    i=0;keep=[];pos=[];ti=0;from_={}
    from tts import VOC
    seq=[(k,c) for k,c in enumerate(ps) if c in VOC];assert len(seq)==len(tm),(len(seq),len(tm));at={k:tm[j] for j,(k,c) in enumerate(seq)}
    W=[]
    for t in tk:
        p=t.phonemes or '';n=len(p);ks=[k for k in range(i,i+n) if k in at]
        if ks and re.search(r'\w',t.text): W.append([t.text,at[ks[0]][1],at[ks[-1]][2]])
        i+=n+len(t.whitespace)
    assert i==len(ps),(i,len(ps));return W
meta=json.load(open('voice.json')) if os.path.exists('voice.json') else {}
for k in ONLY:
    T=SC[k];src=T
    for a,b in FIX.items(): src=re.sub(rf'\b{a}\b',b,src)
    ps,tk=G(src);a,tm=say(ps,VOICE,SPEED);W=words(ps,tk,tm);V=visemes(tm)
    # quiet ends off
    e=librosa.feature.rms(y=a,frame_length=480,hop_length=120)[0];on=np.nonzero(e>e.max()*.018)[0];s0=max(0,on[0]*120/SR-.05);s1=min(len(a)/SR,on[-1]*120/SR+.16);a=a[int(s0*SR):int(s1*SR)].copy();f=int(.012*SR);a[:f]*=np.linspace(0,1,f);g=int(.07*SR);a[-g:]*=np.linspace(1,0,g)
    sh=lambda t:round(max(0,t-s0),3)
    a=sosfilt(butter(2,70,'hp',fs=SR,output='sos'),a);wav=f'/tmp/v_{k}.wav';sf.write(wav,a/np.abs(a).max()*.7,SR)
    mp3=f'{OUT}vo_{k}.mp3';subprocess.run(['ffmpeg','-y','-loglevel','error','-i',wav,'-af','equalizer=f=190:t=q:w=1:g=1.6,equalizer=f=3200:t=q:w=1.2:g=-1.2,equalizer=f=7600:t=q:w=1.4:g=-1.5,acompressor=threshold=-20dB:ratio=2.2:attack=8:release=140:makeup=1,loudnorm=I=-18:TP=-2:LRA=7,aresample=24000','-ac','1','-c:a','libmp3lame','-b:a','56k',mp3],check=True)
    # sentences for the text line
    S=[];pp=0
    for m in re.finditer(r'[^.!?]+[.!?]+',T): S.append(m.group(0).strip())
    L=[];wi=0
    for s in S:
        n=len(re.findall(r"[A-Za-z'\-]+",s));q=[];
        while wi<len(W) and len(q)<n:
            q.append(W[wi]);wi+=1
        L.append([sh(q[0][1]) if q else 0,s])
    b,_=librosa.load(mp3,sr=SR);d0=sh(len(a)/SR+s0)
    meta[k]=dict(d=round(len(a)/SR,2),s=L,w=[[w[0].lower(),sh(w[1])] for w in W],v=''.join('%s%s'%(chr(48+VI.index(v)),'%03x'%int(round(sh(x)*100))) for x,y,v in V))
    print(k,meta[k]['d'],'s',os.path.getsize(mp3)//1024,'KB mp3 %.2f s'%(len(b)/SR),[l[0] for l in L],flush=True)
json.dump(meta,open('voice.json','w'));print('total',round(sum(m['d'] for m in meta.values()),1),'s',sum(os.path.getsize(f'{OUT}vo_{k}.mp3') for k in meta)//1024,'KB',len(json.dumps(meta)))
