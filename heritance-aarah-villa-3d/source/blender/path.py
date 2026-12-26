import numpy as np,json
from ms import *
from scipy.ndimage import gaussian_filter1d as g
fr=[f for f in range(24,584) if f in A1['I'] or f in A2['I']]
P=[];D=[]
for f in fr:
    A=A1 if f<475 else A2;c=ray(f,800,450)[0];R=A['M']@A['I'][f].cam_from_world().rotation.matrix().T;P.append(c);D.append(R[:,2])
t=np.arange(24,584);P=np.array(P);D=np.array(D);P=np.stack([np.interp(t,fr,P[:,i]) for i in range(3)],1);D=np.stack([np.interp(t,fr,D[:,i]) for i in range(3)],1)
P=g(P,7,axis=0,mode='nearest');D=g(D,8,axis=0,mode='nearest');D/=np.linalg.norm(D,axis=1,keepdims=True)
sp=np.linalg.norm(np.diff(P,axis=0),axis=1);print('speed u/frame',sp.max(),sp.mean(),'pitch',np.degrees(np.arcsin(D[:,2])).min(),np.degrees(np.arcsin(D[:,2])).max())
print(P[::40].round(2))
out=[[round(float(v),3) for v in (*P[i][:2]*1.33,*D[i])] for i in range(0,len(t),6)];json.dump(out,open('build/path.json','w'));print(len(out))
