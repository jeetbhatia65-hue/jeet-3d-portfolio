# soft cloth creases: warped ridges at several directions, tileable
import numpy as np,cv2
exec(open('tex3.py').read().split("AC='dl/acg/'")[0]);exec("def jn"+open('tex3.py').read().split("def jn")[1].split("def col")[0])
from PIL import Image
n=1024;H=np.zeros((n,n),np.float32);r=np.random.default_rng(5)
yy_,xx_=np.mgrid[0:n,0:n].astype(np.float32)
for k in range(7):
    a=noise(n,n,1.9,1+2.6*r.random(),1+2.6*r.random(),100+k);wx,wy=noise(n,n,2.1,1,1,200+k)*46,noise(n,n,2.1,1,1,300+k)*46
    b=cv2.remap(a,(xx_+wx)%n,(yy_+wy)%n,cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP);H+=np.exp(-(np.abs(b)/.20)**1.3)*(.5+.5*sm(-.6,.9,noise(n,n,2,1,1,400+k)))*r.uniform(.5,1)
H=cv2.GaussianBlur(np.pad(H,32,mode='wrap'),(0,0),4.2)[32:-32,32:-32]+.55*noise(n,n,2.4,1,1,9)
N=hn(H,1.0);N=N/np.percentile(np.abs(N),98)*.8;jn('crease',np.clip(N,-1,1),.8,86);import os;print(os.path.getsize('b2/tex/crease_n.jpg'))
