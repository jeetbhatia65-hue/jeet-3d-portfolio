import numpy as np,onnxruntime as rt,librosa,soundfile as sf,sys,glob,re
M=rt.InferenceSession('/home/claude/voice/mos/dns/DNSMOS/DNSMOS/sig_bak_ovr.onnx',providers=['CPUExecutionProvider'])
def mos(a,sr):
    a=librosa.resample(a.astype(np.float32),orig_sr=sr,target_sr=16000);n=int(9.01*16000)
    while len(a)<n: a=np.append(a,a)
    r=[]
    for i in range(max(1,int(np.floor(len(a)/16000)-9.01)+1)):
        s=a[i*16000:i*16000+n]
        if len(s)<n: break
        x=M.run(None,{'input_1':s[None].astype(np.float32)})[0][0];p=lambda c,x:np.polyval(c,x)
        r.append([p([-0.08397278,1.22083953,0.0052439],x[0]),p([-0.13166888,1.60915514,-0.39604546],x[1]),p([-0.06766283,1.11546468,0.04602535],x[2])])
    return np.mean(r,0)
_R=None
def asr(a,sr):
    global _R
    import sherpa_onnx
    if _R is None: d='/home/claude/voice/asr/sherpa-onnx-whisper-small.en/';_R=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=d+'small.en-encoder.int8.onnx',decoder=d+'small.en-decoder.int8.onnx',tokens=d+'small.en-tokens.txt',num_threads=4)
    s=_R.create_stream();s.accept_waveform(sr,a.astype(np.float32));_R.decode_stream(s);return s.result.text.strip()
def pitch(a,sr):
    f,v,_=librosa.pyin(a.astype(np.float32),fmin=60,fmax=300,sr=sr);f=f[~np.isnan(f)];return np.median(f),12*np.log2(np.percentile(f,90)/np.percentile(f,10))
if __name__=='__main__':
    for p in sys.argv[1:]:
        a,sr=sf.read(p);m=mos(a,sr);q=pitch(a,sr);print(p.split('/')[-1][:-4].ljust(28),'sig %.2f bak %.2f ovr %.2f'%tuple(m),'pitch %.0f Hz range %.1f st'%q,'|',asr(a,sr)[:170])
