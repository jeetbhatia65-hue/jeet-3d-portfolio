import numpy as np,cv2,json
G=9.81;O='b2/tex/'
def spec(L,n,F,T,lmin,lmax,wind,wdir,seed,sprd,slope_rms):
    r=np.random.default_rng(seed);k=np.fft.fftfreq(n,1/n)*2*np.pi/L;kx,ky=np.meshgrid(k,k);K=np.hypot(kx,ky);K[0,0]=1
    Lw=wind**2/G;P=np.exp(-1/(K*Lw)**2)/K**4*np.exp(-(K*lmin/6.28*.55)**2)
    c=(kx*np.cos(wdir)+ky*np.sin(wdir))/K;P*=(.12+np.abs(c)**sprd)*np.where(c<0,.18,1)
    P[(K<2*np.pi/lmax)|(K>2*np.pi/lmin)]=0;P[0,0]=0
    h0=np.sqrt(P/2)*(r.standard_normal((n,n))+1j*r.standard_normal((n,n)))
    w0=2*np.pi/T;w=np.maximum(1,np.round(np.sqrt(G*K*np.tanh(K*2.2))/w0))*w0
    hc=np.conj(np.roll(h0[::-1,::-1],(1,1),(0,1)));out=[]
    for f in range(F):
        t=f/F*T;H=h0*np.exp(1j*w*t)+hc*np.exp(-1j*w*t);H[0,0]=0
        out.append([np.real(np.fft.ifft2(x)) for x in (H,1j*kx*H,1j*ky*H,-kx*kx*H,-ky*ky*H,-kx*ky*H)])
    A=np.array(out);s=A[:,1:3].std();return A*(slope_rms/s)
def pack(name,A,L,F,T,caus=None):
    n=A.shape[-1];sx,sy=A[:,1],A[:,2];m=float(np.percentile(np.abs(A[:,1:3]),99.95));B=caus if caus is not None else np.clip(A[:,0]/(np.abs(A[:,0]).max())*.5+.5,0,1)
    fr=np.stack([np.clip(sx/m*.5+.5,0,1),np.clip(sy/m*.5+.5,0,1),B],-1);rows=F//8;S=np.zeros((rows*n,8*n,3),np.uint8)
    for f in range(F):S[f//8*n:(f//8+1)*n,f%8*n:(f%8+1)*n]=(fr[f]*255+.5).astype(np.uint8)
    cv2.imwrite(O+name+'.webp',S[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,93]);import os;print(name,os.path.getsize(O+name+'.webp')//1000,'KB max slope',m,'h rms cm',A[:,0].std()*100);return dict(L=L,F=F,T=T,m=m,n=n)
M={}
A=spec(26,256,48,8,.9,13,5.0,.55,3,2,.085);M['seaA']=pack('seaA',A,26,48,8)
B=spec(5.7,256,48,4,.16,2.0,3.2,.25,5,1.2,.125)
# caustics: refraction focusing on a floor 1.6 m below, two wavelengths of light path sums
d=1.6*.25;C=[]
for f in range(48):
    J=(1+d*B[f,3])*(1+d*B[f,4])-(d*B[f,5])**2;I=1/np.maximum(np.abs(J),.10);px=np.arange(256);X,Y=np.meshgrid(px,px);q=256/5.7
    u=(X+d*B[f,1]*q)%256;v=(Y+d*B[f,2]*q)%256;acc=np.zeros((256,256));
    up=4;Bx=cv2.resize(np.pad(B[f,1],1,mode='wrap').astype(np.float32),None,fx=up,fy=up,interpolation=cv2.INTER_LINEAR)[up:-up,up:-up];By=cv2.resize(np.pad(B[f,2],1,mode='wrap').astype(np.float32),None,fx=up,fy=up)[up:-up,up:-up]
    p=(np.arange(256*up)+.5)/up;XX,YY=np.meshgrid(p,p);U=((XX-d*Bx*q)%256).astype(int)%256;W_=((YY-d*By*q)%256).astype(int)%256
    acc=np.bincount((W_*256+U).ravel(),minlength=65536).reshape(256,256)/up**2;acc=cv2.GaussianBlur(np.pad(acc,8,mode='wrap').astype(np.float32),(0,0),.8)[8:-8,8:-8];C.append(acc)
C=np.array(C);print('caustic',C.mean(),np.percentile(C,[1,50,99]));M['seaB']=pack('seaB',B,5.7,48,4,np.clip(C/4,0,1))
json.dump(M,open('b2/sea.json','w'))
