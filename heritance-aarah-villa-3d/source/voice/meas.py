import sys,numpy as np,soundfile as sf,librosa
sys.path.insert(0,'/home/claude/voice');import os;os.chdir('/home/claude/voice')
from check import mos,asr
def feat(a,sr):
    a=librosa.resample(a.astype(np.float32),orig_sr=sr,target_sr=16000);sr=16000
    f,v,_=librosa.pyin(a,fmin=60,fmax=420,sr=sr,frame_length=1024,hop_length=160);g=f[~np.isnan(f)];st=12*np.log2(g/np.median(g))
    e=librosa.feature.rms(y=a,frame_length=400,hop_length=160)[0];db=20*np.log10(e/e.max()+1e-6);voiced=db>-32
    # pauses, change of pitch per second, loudness movement
    p=[];n=0
    for q in voiced:
        if not q: n+=1
        else:
            if n>12:p.append(n*.01)
            n=0
    d=np.abs(np.diff(st));d=d[d<2]
    return dict(f0=np.median(g),rng=np.percentile(st,95)-np.percentile(st,5),sd=st.std(),mv=d.mean()*100,edb=db[voiced].std(),pauses=len(p),pmean=np.mean(p) if p else 0,dur=len(a)/sr)
if __name__=='__main__':
    for p in sys.argv[1:]:
        a,sr=sf.read(p)
        if a.ndim>1:a=a.mean(1)
        m=mos(a,sr);q=feat(a,sr);print(os.path.basename(p)[:-4].ljust(22),'sig %.2f ovr %.2f'%(m[0],m[2]),'f0 %3.0f range %4.1f sd %.2f move %4.1f st/s loud sd %.1f pauses %d x %.2f dur %.1f'%tuple(q.values()),'|',asr(a,sr)[:150],flush=True)
