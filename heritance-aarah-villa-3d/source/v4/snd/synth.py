# every sound is made here from noise and bubbles; no recordings
import numpy as np,subprocess,os
from scipy.signal import butter,sosfilt,fftconvolve
SR=32000;rng=np.random.default_rng(3)
def bp(x,a,b,o=2): return sosfilt(butter(o,[a/(SR/2),min(b/(SR/2),.98)],'band',output='sos'),x)
def lp(x,a,o=2): return sosfilt(butter(o,a/(SR/2),'low',output='sos'),x)
def hp(x,a,o=2): return sosfilt(butter(o,a/(SR/2),'high',output='sos'),x)
nz=lambda n:rng.normal(0,1,n)
def slow(n,f,lo,hi):
    k=max(4,int(n/SR*f)+3);v=rng.uniform(lo,hi,k);return np.interp(np.linspace(0,k-1,n),np.arange(k),np.convolve(np.pad(v,1,mode='edge'),[.25,.5,.25],'valid'))
def bubbles(n,rate,fmed,spread,amp=1.,rise=.10):
    """drops and bubbles: short damped tones that rise slightly in pitch"""
    y=np.zeros(n+SR//4)
    for t in np.cumsum(rng.exponential(1/rate,int(n/SR*rate*1.3))):
        i=int(t*SR)
        if i>=n: break
        f=fmed*np.exp(rng.normal(0,spread));r=3./f;d=.13/r*.001+.0072*(r**-1.5)*.001*.0+f*.030;m=int(min(SR*.12,SR*5/d));tt=np.arange(m)/SR;a=rng.uniform(.15,1)**2.2*(fmed/f)**.7;y[i:i+m]+=a*np.exp(-d*tt)*np.sin(2*np.pi*f*tt*(1+rise*d*tt*.5))*np.minimum(1,tt*SR/12)
    return y[:n]*amp
def room(x,s=.18,mix=.16):
    m=int(SR*s*3);ir=nz(m)*np.exp(-np.arange(m)/SR/s);ir=bp(ir,250,6000,1);ir/=np.sqrt((ir**2).sum());return x+mix*fftconvolve(x,ir)[:len(x)]
def loop(x,f=.5): # seamless: the end is blended into the start
    m=int(SR*f);k=np.linspace(0,1,m);b=x[-m:].copy();x=x[:-m].copy();x[:m]=x[:m]*np.sqrt(k)+b*np.sqrt(1-k);return x
def save(n,x,g=.5,br=48):
    x=x/np.abs(x).max()*g;p=(np.clip(x,-1,1)*32767).astype(np.int16).tobytes();subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a',f'{br}k',f'/home/claude/b2/tex/snd_{n}.mp3'],input=p,check=True);print(n,round(len(x)/SR,2),'s',os.path.getsize(f'/home/claude/b2/tex/snd_{n}.mp3')//1000,'KB')
N=int(SR*7.5)
tap=bp(nz(N),900,5200,1)*slow(N,5,.75,1.1)*.20+bubbles(N,150,1650,.38,.55)+bubbles(N,34,900,.30,.42);save('tap',loop(room(lp(tap,6500),.16,.20)),.42)
tub=bp(nz(N),350,3200,1)*slow(N,4,.7,1.1)*.26+bubbles(N,170,760,.42,.60)+bubbles(N,44,430,.30,.70)+bubbles(N,60,1900,.3,.16);save('tub',loop(room(lp(tub,5200),.22,.24)),.46)
sh=hp(bp(nz(N),1200,9000,1),900)*slow(N,3,.85,1.05)*.34+bubbles(N,420,2700,.35,.26)+bubbles(N,90,1300,.3,.20)+bp(nz(N),250,900,1)*.10;save('shower',loop(room(lp(sh,8200),.20,.22)),.40,56)
un=lp(nz(N),260,2)*slow(N,1.2,.6,1.2)*1.6+bubbles(N,7,520,.35,.10)+bp(nz(N),2500,5000,1)*(rng.random(N)<.002)*2.0;save('under',loop(lp(un,1800)),.40,40)
def env(n,pts): return np.interp(np.arange(n)/SR,[p[0] for p in pts],[p[1] for p in pts])
def thud(n,at,f=95,a=1.,d=28): t=np.arange(n)/SR-at;return np.where(t>0,a*np.exp(-t*d)*np.sin(2*np.pi*f*t*(1-.8*np.minimum(t,.05))),0)
def tick(n,at,f=1800,a=.4,d=160): t=np.arange(n)/SR-at;return np.where(t>0,a*np.exp(-t*d)*np.sin(2*np.pi*f*t),0)
n=int(SR*.95);dr=bp(nz(n),260,2300,1)*env(n,[(0,0),(.05,.9),(.30,.8),(.55,.35),(.66,0),(.95,0)])*slow(n,40,.6,1.2)*.42+lp(nz(n),180)*env(n,[(0,0),(.06,1),(.5,.6),(.66,0)])*.9+thud(n,.62,120,.55)+tick(n,.62,900,.12);save('drawer',room(dr,.12,.12),.34,40)
n=int(SR*1.2);do=bp(nz(n),160,900,1)*env(n,[(0,0),(.2,.5),(.8,.25),(1,0)])*.25+thud(n,.05,140,.30,40)+tick(n,.03,2100,.16)+thud(n,.98,92,.75,24)+tick(n,.98,1500,.10);save('door',room(do,.20,.18),.36,40)
n=int(SR*1.9);sl=lp(nz(n),340)*env(n,[(0,0),(.15,1),(1.2,.9),(1.6,.3),(1.68,0)])*slow(n,26,.7,1.2)*1.0+bp(nz(n),700,3200,1)*env(n,[(0,0),(.15,.8),(1.2,.6),(1.62,0)])*slow(n,60,.4,1.2)*.16+thud(n,1.62,78,.95,20)+tick(n,1.63,1100,.12);save('slide',room(sl,.18,.14),.40,40)
n=int(SR*.9);fr=bp(nz(n),200,1500,1)*env(n,[(0,0),(.02,1),(.10,.25),(.4,0)])*.40+thud(n,.015,85,.8,30)+bp(nz(n),110,130,1)*env(n,[(0,0),(.2,.1),(.9,.05)])*.4+sum(tick(n,.10+.07*k+rng.uniform(0,.03),rng.uniform(2600,4200),.05,60) for k in range(4));save('fridge',room(fr,.12,.12),.34,40)
n=int(SR*.9);gl=tick(n,.02,2350,.28,38)+tick(n,.02,3720,.14,50)+tick(n,.62,1980,.20,30)+tick(n,.62,3170,.10,44)+bp(nz(n),500,2400,1)*env(n,[(0,0),(.08,.5),(.55,.2),(.62,0)])*.08+thud(n,.62,170,.35,40);save('glass',room(gl,.18,.2),.28,40)
n=int(SR*1.6);sp=lp(nz(n),1400)*env(n,[(0,0),(.03,1),(.18,.55),(.6,.12),(1.4,0)])+bp(nz(n),1500,6500,1)*env(n,[(0,0),(.05,.7),(.3,.28),(1.2,0)])*.6+bubbles(n,90,900,.45,.7)*env(n,[(0,0),(.1,.3),(.35,1),(1.2,.3),(1.6,0)]);save('splash',room(sp,.10,.08),.42,40)
n=int(SR*1.3);sw=lp(nz(n),900)*env(n,[(0,0),(.25,.7),(.6,.35),(1.2,0)])*.8+bp(nz(n),900,4000,1)*env(n,[(0,0),(.3,.5),(.7,.1),(1.2,0)])*.35+bubbles(n,60,800,.4,.5)*env(n,[(0,0),(.3,.8),(1.2,0)]);save('stroke',sw,.26,40)
n=int(SR*1.1);t=np.arange(n)/SR;be=sum(a*np.exp(-t*d)*np.sin(2*np.pi*f*t) for f,a,d in((2090,1,5),(2093.5,.8,5),(4310,.45,8),(6120,.22,12)));be2=np.zeros(n);k=int(.17*SR);be2[k:]=be[:-k];save('bell',(be+be2*.85)*env(n,[(0,1),(.9,1),(1.1,0)]),.16,40)
n=int(SR*4);ca=(np.sin(2*np.pi*96*np.arange(n)/SR+1.2*np.sin(2*np.pi*3*np.arange(n)/SR))*.20+np.sin(2*np.pi*768*np.arange(n)/SR)*.030+lp(nz(n),240)*.8*slow(n,12,.6,1.2)+bp(nz(n),300,1200,1)*.07);save('cart',loop(ca),.30,40)
