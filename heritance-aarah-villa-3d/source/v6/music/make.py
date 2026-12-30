# three soft tunes for the villa, written for this project. Notes -> MIDI -> FluidSynth with the FluidR3 instruments (MIT) -> mp3
import mido,random,subprocess,os,re,numpy as np
NN={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def P(s): m=re.match(r'([A-G])([#b]?)(-?\d)',s);return NN[m[1]]+{'#':1,'b':-1,'':0}[m[2]]+12*(int(m[3])+1)
class Song:
    def __init__(s,bpm,seed): s.bpm=bpm;s.ev=[];s.r=random.Random(seed);s.pg={}
    def inst(s,ch,prog,vol=100,pan=64,rev=60,cho=0): s.pg[ch]=(prog,vol,pan,rev,cho)
    def n(s,ch,beat,dur,pitch,vel,hum=.012):
        p=P(pitch) if isinstance(pitch,str) else pitch;b=max(0,beat+s.r.gauss(0,hum)*s.bpm/60);v=int(max(8,min(118,vel+s.r.gauss(0,3.5))));s.ev.append((b,1,ch,p,v));s.ev.append((b+max(.1,dur),0,ch,p,0))
    def cc(s,ch,beat,c,v): s.ev.append((beat,2,ch,c,v))
    def save(s,f):
        mf=mido.MidiFile(ticks_per_beat=480);t=mido.MidiTrack();mf.tracks.append(t);t.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(s.bpm)))
        for ch,(p,v,pan,rev,cho) in s.pg.items():
            if ch!=9: t.append(mido.Message('program_change',channel=ch,program=p))
            for c,x in((7,v),(10,pan),(91,rev),(93,cho)): t.append(mido.Message('control_change',channel=ch,control=c,value=x))
        last=0
        for b,k,ch,a,v in sorted(s.ev,key=lambda e:(e[0],e[1])):
            tk=int(round(b*480));d=tk-last;last=tk
            t.append(mido.Message('note_on',channel=ch,note=a,velocity=v,time=d) if k==1 else mido.Message('note_off',channel=ch,note=a,velocity=0,time=d) if k==0 else mido.Message('control_change',channel=ch,control=a,value=v,time=d))
        mf.save(f)
CH=lambda s:[P(x) for x in s.split()]
def check(name,ch,mel,per):
    bad=[(b,p) for b,d,p in mel if d>=1.4 and P(p)%12 not in {x%12 for x in ch[int(b//per)%len(ch)]}];print(name,'long notes outside the chord:',bad)
# ---------------------------------------------------------------- 1 Lagoon Morning
def lagoon():
    s=Song(66,3);s.inst(0,24,96,54,70,10);s.inst(1,89,58,64,90,30);s.inst(2,32,84,64,40);s.inst(3,11,74,78,95);s.inst(4,108,52,40,90);s.inst(5,48,44,64,90,20)
    C=[CH('D3 A3 E4 F#4 A4 C#5'),CH('B2 F#3 D4 E4 A4 C#5'),CH('G2 D3 B3 D4 F#4 A4'),CH('A2 E3 B3 D4 E4 G4'),CH('D3 A3 E4 F#4 A4 C#5'),CH('F#2 C#3 A3 C#4 E4 A4'),CH('G2 D3 B3 D4 F#4 A4'),CH('A2 E3 B3 D4 E4 G4')]
    B=['D2','B1','G2','A1','D2','F#2','G2','A1'];pat=[0,1,2,4,3,5,4,2,1,3,2,4,5,4,3,2]
    A=[(1,1.5,'F#5'),(2.5,.5,'E5'),(3,2.5,'A5'),(6,1,'F#5'),(7,1,'E5'),(8.5,1.5,'D5'),(10,.5,'E5'),(10.5,2.5,'F#5'),(13.5,1,'A4'),(14.5,1.4,'B4'),(16.5,1,'D5'),(17.5,.5,'E5'),(18,2.5,'B5'),(21,1,'A5'),(22,1.5,'F#5'),(24.5,1.5,'G5'),(26,1,'F#5'),(27,1,'E5'),(28,3.5,'E5')]
    B2=[(33,1,'A5'),(34,1,'F#5'),(35,2.5,'E5'),(38,.5,'D5'),(38.5,1.3,'E5'),(41,1.5,'C#5'),(42.5,.5,'D5'),(43,2.5,'A4'),(46,1,'C#5'),(47,1,'E5'),(49,1.5,'D5'),(50.5,.5,'B4'),(51,2.5,'D5'),(54,1,'F#5'),(55,1,'G5'),(57,2,'D5'),(59,1,'B4'),(60,3.6,'E5')]
    check('lagoon',C,A+B2,8);T=0
    for rep in range(2):
        for i,c in enumerate(C):
            b=T+i*8
            for j in range(16):
                q=pat[j] if (j+i+rep)%7 else pat[(j+3)%16];s.n(0,b+j*.5,1.7,c[q],58+(8 if j%8==0 else 0)-(5 if j%2 else 0))
            for p in c[1:5]: s.n(1,b+.05,7.8,p,46)
            s.n(2,b,3.3,B[i],60);s.n(2,b+3.5,.6,P(B[i])+7,40);s.n(2,b+4,3.4,B[i],50)
            if rep or i>=4:
                for p in(c[2]+12,c[4]+12): s.n(5,b+.2,7.4,p,34)
        for b,d,p in (A+B2 if rep else [x for x in A+B2 if x[0]>=32]): s.n(3,T+b,d*1.2,p,56);(s.n(3,T+b,d,P(p)-12,30) if d>=2 else None)
        for k in range(18): b=T+s.r.uniform(2,62);c=C[int((b-T)//8)];s.n(4,round(b*2)/2+.25,.8,s.r.choice(c[2:])+12,34)
        T+=64
    for p in CH('D3 A3 E4 F#4 A4 D5'): s.n(0,T+s.r.uniform(0,.3),6,p,52)
    s.n(2,T,6,'D2',50);[s.n(1,T,6,p,40) for p in CH('A3 E4 F#4')];s.n(3,T+1,4,'D5',46);return s,T+8
# ---------------------------------------------------------------- 2 Palm Shade (a slow bossa)
def palm():
    s=Song(84,5);s.inst(0,24,92,50,60,10);s.inst(1,32,88,64,35);s.inst(2,11,72,80,85);s.inst(3,73,58,60,90,10);s.inst(4,89,42,64,90,20);s.inst(9,0,60,70,60)
    C=[CH('A3 C4 E4 G4'),CH('A3 C4 E4 G4'),CH('Bb3 D4 F4 A4'),CH('Bb3 D4 E4 A4'),CH('G3 C4 E4 A4'),CH('A3 C4 Eb4 F#4'),CH('Bb3 D4 F4 A4'),CH('Bb3 C4 F4 G4')];R=['F2','F2','G2','C2','A2','D2','G2','C2'];F5={'F2':'C3','G2':'D3','C2':'G2','A2':'E3','D2':'A2'}
    M=[(.5,.5,'A4'),(1,.5,'C5'),(1.5,1.6,'E5'),(3.5,.5,'D5'),(4,1,'C5'),(5.5,2,'A4'),(8.5,.5,'Bb4'),(9,.5,'D5'),(9.5,1.6,'F5'),(11.5,.5,'E5'),(12,1.5,'D5'),(13.5,2,'A4'),(16.5,.5,'G4'),(17,.5,'C5'),(17.5,1.6,'E5'),(19.5,.5,'D5'),(20,1,'C5'),(21,.5,'A4'),(21.5,2,'F#4'),(24.5,.5,'G4'),(25,.5,'Bb4'),(25.5,1.6,'D5'),(27.5,.5,'C5'),(28,3,'G4')]
    V=[(2,.5,'C5'),(2.5,1.5,'A4'),(6,.5,'G4'),(6.5,1.4,'E5'),(10,.5,'D5'),(10.5,1.5,'Bb4'),(14,.5,'A4'),(14.5,1.4,'E5'),(18,.5,'E5'),(18.5,1.5,'C5'),(22,.5,'C5'),(22.5,1.4,'A4'),(26,.5,'A4'),(26.5,1.5,'F5'),(29,2.6,'G4')]
    check('palm',C,M+V,4);T=0
    for rep in range(4):
        for i,c in enumerate(C):
            b=T+i*4
            for h,d in(((0,.9),(1.5,.8),(3,.7)) if i%2==0 else ((.5,.8),(2,.9),(3.5,.6))):
                for k,p in enumerate(c): s.n(0,b+h+k*.012,d,p,50 if h else 56,.006)
            s.n(1,b,1.4,R[i],62);s.n(1,b+1.5,.45,R[i],42);s.n(1,b+2,1.4,F5[R[i]],54);s.n(1,b+3.5,.45,F5[R[i]],40)
            if rep:
                for e in range(8): s.n(9,b+e*.5,.2,82,(30 if e%2 else 20)+(6 if e in(3,6) else 0),.006)
            if rep in(1,3): [s.n(4,b,3.9,p,38) for p in c]
        if rep==1 or rep==3: [s.n(2,T+b,d*1.15,p,56) for b,d,p in M]
        if rep==2: [s.n(3,T+b,d,P(p)+12,48) for b,d,p in V]
        if rep==3: [s.n(3,T+b+.02,d,P(p)+12,30) for b,d,p in M if d>1.4]
        T+=32
    for k,p in enumerate(CH('F2 C3 A3 C4 E4 G4 C5')): s.n(0,T+k*.09,5,p,48)
    s.n(2,T+1,4,'A5',42);return s,T+7
# ---------------------------------------------------------------- 3 Evening Tide
def tide():
    s=Song(58,8);s.inst(0,0,88,60,85,0);s.inst(1,49,56,64,95,15);s.inst(2,46,62,84,95);s.inst(3,32,66,64,40);s.inst(4,89,44,64,95,20)
    C=[CH('F2 C3 G3 A3 C4 E4'),CH('E2 C3 G3 B3 C4 E4'),CH('D2 A2 F3 A3 C4 E4'),CH('A2 E3 G3 B3 C4 E4'),CH('F2 C3 G3 A3 C4 E4'),CH('G2 D3 G3 A3 C4 D4'),CH('C2 G2 E3 G3 B3 D4'),CH('C2 G2 E3 G3 B3 D4')]
    M=[(0,2,'E5'),(2,1,'G5'),(3,1,'A5'),(4,3,'G5'),(7,1,'E5'),(8,2,'F5'),(10,1,'E5'),(11,1,'D5'),(12,3.5,'C5'),(16,1.5,'A4'),(17.5,.5,'C5'),(18,2,'E5'),(20,1.5,'D5'),(21.5,.5,'C5'),(22,2,'D5'),(24,3,'E5'),(27,1,'G5'),(28,3.5,'B4')]
    W=[(1,1,'C5'),(2,2,'A5'),(5,1,'G5'),(6,2,'E5'),(9,1,'D5'),(10,2,'F5'),(13,1,'E5'),(14,2,'B4'),(17,1,'G4'),(18,1,'A4'),(19,1.3,'C5'),(21,1,'D5'),(22,2,'G5'),(25,1,'E5'),(26,2,'D5'),(28,3.6,'G4')]
    check('tide',C,M+W,4);T=0
    for rep in range(3):
        for i,c in enumerate(C):
            b=T+i*4;s.cc(0,b,64,0);s.cc(0,b+.05,64,100)
            for j,q in enumerate((0,1,2,3,4,5,3,2)): s.n(0,b+j*.5,1.2,c[q],(44 if j==0 else 34)+rep*2)
            for p in c[2:5]: s.n(4,b,3.95,p,36);(s.n(1,b,3.95,p,36) if rep else None)
            s.n(3,b,3.6,c[0] if c[0]>=38 else c[0]+12,42)
            if rep and i%2==0: [s.n(2,b+2+k*.25,2,p+12,34) for k,p in enumerate(c[2:6])]
        for b,d,p in (M if rep!=1 else W): s.n(0,T+b,d*1.1,p,52+rep*2)
        T+=32
    s.cc(0,T,64,0);s.cc(0,T+.05,64,110);[s.n(0,T+k*.12,6,p,40) for k,p in enumerate(CH('F2 C3 A3 E4 G4 C5'))];[s.n(1,T,6,p,30) for p in CH('A3 C4 E4')];return s,T+8
os.makedirs('w',exist_ok=True)
for name,f in(('lagoon',lagoon),('palm',palm),('tide',tide)):
    s,T=f();sec=T*60/s.bpm;s.save(f'w/{name}.mid');subprocess.run(['fluidsynth','-ni','-q','-g','.55','-r','44100','-R','1','-C','1','-o','synth.reverb.room-size=.72','-o','synth.reverb.damp=.35','-o','synth.reverb.width=.9','-o','synth.reverb.level=.55','-F',f'w/{name}.wav','/usr/share/sounds/sf2/FluidR3_GM.sf2',f'w/{name}.mid'],check=True)
    pre='highpass=f=45,lowpass=f=9500,equalizer=f=2800:t=q:w=1:g=-1.8,equalizer=f=220:t=q:w=1:g=1,acompressor=threshold=-22dB:ratio=1.7:attack=30:release=300'
    r=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',f'w/{name}.wav','-af',pre+',ebur128=framelog=quiet','-f','null','-'],capture_output=True,text=True).stderr;I=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',r)[-1]);gain=-20.5-I;print(name,'loudness',I,'gain %.1f dB'%gain)
    out=f'/home/claude/b2/tex/mu_{name}.mp3';subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'w/{name}.wav','-t',f'{sec:.2f}','-af',pre+f',volume={gain:.2f}dB,alimiter=limit=.75:level=false,afade=t=in:d=1.2,afade=t=out:st={sec-4.5:.2f}:d=4.4,aresample=44100','-c:a','libmp3lame','-b:a','72k','-joint_stereo','1',out],check=True);print(name,round(sec,1),'s',os.path.getsize(out)//1024,'KB')
