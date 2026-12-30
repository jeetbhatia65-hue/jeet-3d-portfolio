# several takes of every line; the best one by naturalness, clear words and a lively melody is kept
import sys,os,json,re,time,numpy as np,soundfile as sf,librosa
sys.path[:0]=['/home/claude/voice6','/home/claude/voice'];os.chdir('/home/claude/voice');from check import asr;import st,nat
os.chdir('/home/claude/voice6');os.makedirs('tk',exist_ok=True);TAG=os.environ.get('TAG','')
SC=json.load(open('script6.json'));ids=sys.argv[1].split(',') if len(sys.argv)>1 and sys.argv[1]!='all' else list(SC);N=int(sys.argv[2]) if len(sys.argv)>2 else 7;SID=8
R=json.load(open('takes.json')) if os.path.exists('takes.json') else {}
tts_text=lambda t:t.replace('Aarah','Ah-rah').replace('Nespresso','Nespresso')
norm=lambda s:re.sub(r'[^a-z0-9 ]','',s.lower().replace('-',' ').replace("'",'').replace('three d','3d').replace('j 3d','j3d')).split()
def wer(a,b):
    a,b=norm(a),norm(b);d=np.arange(len(b)+1)
    for i,x in enumerate(a,1):
        p=d.copy();d[0]=i
        for j,y in enumerate(b,1): d[j]=min(p[j]+1,d[j-1]+1,p[j-1]+(x!=y))
    return d[-1]
def melody(a,sr):
    x=librosa.resample(a,orig_sr=sr,target_sr=16000);f,_,_=librosa.pyin(x,fmin=65,fmax=330,sr=16000,frame_length=1024,hop_length=256);g=f[~np.isnan(f)]
    if len(g)<10: return 0,0
    s=12*np.log2(g/np.median(g));return float(np.percentile(s,95)-np.percentile(s,5)),float(np.median(g))
def pauses(a,sr):
    e=librosa.feature.rms(y=a,frame_length=int(.03*sr),hop_length=int(.01*sr))[0];db=20*np.log10(e/e.max()+1e-6);on=np.nonzero(db>-34)[0];q=db[on[0]:on[-1]]<-34;m=n=0
    for v in q: n=n+1 if v else 0;m=max(m,n)
    return m*.01
T=st.tts(int(os.environ.get('TH','1')))
if __name__=='__main__':
    for k in ids:
      for ci,txt in enumerate(SC[k].split('~')):
        txt=txt.strip();key=f'{k}.{ci}'
        if any(v and v[0].get('t')==txt and len(v)>=N for v in R.values()): continue
        o=[]
        for i in range(N):
            sp=[1.0,.97,1.02,.95,1.0,.98,1.03,.96,1.0,.99][i%10];a,sr=st.say(T,tts_text(txt),SID,16,sp);p=f'tk/{key}_{i}{TAG}.wav';sf.write(p,a,sr);h=asr(a,sr);w=wer(txt,h);m,f0=melody(a,sr);u=nat.nat(a,sr);pm=pauses(a,sr)
            o.append(dict(p=p,t=txt,u=round(u,3),w=int(w),mel=round(m,1),f0=round(f0),d=round(len(a)/sr,2),pm=round(pm,2),h=h))
        base=min(x['w'] for x in o)
        for x in o: x['s']=round(x['u']-.12*(x['w']-base)+.018*min(x['mel'],14)-.5*max(0,x['pm']-1.0),3)
        o.sort(key=lambda x:-x['s']);R[key]=o;json.dump(R,open('takes.json','w'),indent=0);b=o[0];print(key,'|',b['p'],'nat',b['u'],'off',b['w'],'mel',b['mel'],b['d'],'s pause',b['pm'],'|',b['h'][:120],flush=True)
