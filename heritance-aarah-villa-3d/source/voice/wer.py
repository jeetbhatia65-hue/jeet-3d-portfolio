import json,re,librosa,sys
from check import asr,mos,pitch
S=json.load(open('script.json'));bad=0;ms=[]
def n(t): return re.sub(r"[^a-z ]",'',t.lower().replace('-',' ')).split()
def ed(a,b):
    d=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        p=d[:];d[0]=i
        for j,y in enumerate(b,1): d[j]=min(p[j]+1,d[j-1]+1,p[j-1]+(x!=y))
    return d[-1]
for k,t in S.items():
    a,sr=librosa.load(f'/home/claude/b2/tex/vo_{k}.mp3',sr=24000);h=asr(a,sr);e=ed(n(t),n(h));m=mos(a,sr);ms.append(m[2]);print(k,'errors',e,'of',len(n(t)),'quality %.2f'%m[2],'' if e==0 else '| '+h)
print('mean quality',sum(ms)/len(ms))
