# how natural does it sound? UTMOS (MIT): learned from thousands of listeners' marks, 1 to 5
import sys,torch,numpy as np,soundfile as sf,librosa,os
sys.path.insert(0,'/home/claude/voice6/smos');torch.set_num_threads(2)
from speechmos.utmos22.strong.model import UTMOS22Strong
_M=None
def nat(a,sr):
    global _M
    if _M is None: _M=UTMOS22Strong();_M.load_state_dict(torch.load('/home/claude/voice6/utmos.pt',map_location='cpu',weights_only=True));_M.eval()
    if sr!=16000: a=librosa.resample(np.asarray(a,np.float32),orig_sr=sr,target_sr=16000)
    with torch.no_grad(): return float(_M(torch.from_numpy(np.asarray(a,np.float32))[None],16000)[0])
if __name__=='__main__':
    for p in sys.argv[1:]:
        a,sr=sf.read(p,dtype='float32');a=a if a.ndim<2 else a.mean(1);print(os.path.basename(p)[:-4].ljust(26),'%.2f'%nat(a,sr),flush=True)
