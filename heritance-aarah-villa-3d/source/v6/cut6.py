# puts titles, crossfades and our own music on the two television films: cut6.py <1|2>
import sys,glob,subprocess,math,os
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
N=sys.argv[1];W,H,FPS=960,540,24;D=f'/home/claude/f6/{N}/';T='/home/claude/b2/tex/';F='/home/claude/dl/fonts/'
font=lambda n,s:ImageFont.truetype(F+n+'.ttf',s)
SER='cormorant-garamond-latin-600-normal';JO='jost-latin-500-normal'
PLAN={'1':[('a_jetty',[(.35,2.25,'This is not a photo'),(2.45,4.5,'It is a 3D website')]),('b_room',[(.5,4.2,'Walk through every room')]),('c_bath',[(.4,3.2,'Open the doors, run a bath')]),('d_butler',[(.5,4.8,'A butler shows you round')]),('e_octo',[(.4,3.6,'Look into the sea')]),('f_cart',[(.5,4.6,'Take a ride along the jetty')]),('g_dusk',[(.5,4.4,'Stay for the sunset')])],
 '2':[('a_school',[(.6,4.2,'Under the sea')]),('b_turtle',[(.6,3.2,'Green turtles')]),('c_jelly',[(.6,3.2,'Moon jellyfish')]),('d_clown',[(.6,3.2,'Clownfish at home')]),('e_octo',[(.6,3.2,'Day octopus')])]}[N]
CARD=7.6 if N=='1' else 5.4;XF=.5
def title(txt,size=54):
    im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im);f=font(SER,size);x,y=46,H-46-size;s=Image.new('L',(W,H),0);ImageDraw.Draw(s).text((x,y+2),txt,font=f,fill=235);s=s.filter(ImageFilter.GaussianBlur(9));sh=np.zeros((H,W,4),np.float32);sh[...,3]=np.clip(np.asarray(s)/255*1.5,0,.72);d.text((x,y),txt,font=f,fill=(255,253,247,255));a=np.asarray(im).astype(np.float32)/255;al=a[...,3:]+sh[...,3:]*(1-a[...,3:]);return np.dstack([a[...,:3]*a[...,3:],al])      # premultiplied, dark halo
def cube(q,cx,cy,e,K):
    ay,ax=math.radians(32),math.radians(24)
    def P(x,y,z): x,z=x*math.cos(ay)+z*math.sin(ay),-x*math.sin(ay)+z*math.cos(ay);y,z=y*math.cos(ax)-z*math.sin(ax),y*math.sin(ax)+z*math.cos(ax);return(cx+x*e,cy-y*e,z)
    C=[(a,b,c) for a in(-1,1) for b in(-1,1) for c in(-1,1)]
    for s,a in zip([[(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)],[(1,-1,1),(1,-1,-1),(1,1,-1),(1,1,1)],[(-1,1,1),(1,1,1),(1,1,-1),(-1,1,-1)]],(46,30,70)): q.polygon([P(*v)[:2] for v in s],fill=(214,232,255,a))
    for u,v in sorted([(u,v) for i,u in enumerate(C) for v in C[i+1:] if sum(abs(p-r) for p,r in zip(u,v))==2],key=lambda t:P(*t[0])[2]+P(*t[1])[2]):
        a,b=P(*u),P(*v);k=.62+.38*((a[2]+b[2])/2+1.4)/2.8;w=e*.15
        for ww,c in((w,(int(28*k),int(78*k),int(196*k))),(w*.62,(int(48*k),int(112*k),int(245*k))),(w*.24,(int(132*k),int(178*k),255))):
            q.line((a[0],a[1],b[0],b[1]),fill=c+(255,),width=int(max(1,ww)))
            for t in(a,b): q.ellipse((t[0]-ww/2,t[1]-ww/2,t[0]+ww/2,t[1]+ww/2),fill=c+(255,))
    bx,by,_=P(1,1,1);r=e*.29
    for k in range(24): t=k/23;rr=r*(1-t*.82);o=(-r*.30*t,-r*.34*t);q.ellipse((bx+o[0]-rr,by+o[1]-rr,bx+o[0]+rr,by+o[1]+rr),fill=(255,int(120+100*t),int(44+130*t),255))
def card(bg):
    K=2;im=bg.resize((W*K,H*K)).filter(ImageFilter.GaussianBlur(26));a=np.asarray(im).astype(np.float32);v=np.linspace(0,1,H*K)[:,None,None];a=a*(.34-.10*v)+np.array([8,24,42])*(.55+.1*v);im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)).convert('RGBA');q=ImageDraw.Draw(im,'RGBA')
    ask='Want a website like this?' if N=='1' else 'Filmed in this 3D villa'
    f=font(SER,64*K);w=q.textlength(ask,font=f);q.text(((W*K-w)/2,64*K),ask,font=f,fill=(255,253,247))
    lay=Image.new('RGBA',im.size,(0,0,0,0));cube(ImageDraw.Draw(lay),218*K,292*K,66*K,K);im.alpha_composite(lay);q=ImageDraw.Draw(im,'RGBA');x=338*K
    q.text((x,206*K),'Made by J3D',font=font('cinzel-800',58*K),fill=(255,255,255));y=290*K;bx,by,r=x+26*K,y+31*K,25*K;q.ellipse((bx-r,by-r,bx+r,by+r),fill=(38,196,106));q.polygon([(bx-r*.86,by+r*.35),(bx-r*1.02,by+r*1.08),(bx-r*.20,by+r*.92)],fill=(38,196,106))
    for k in(-1,0,1): q.ellipse((bx+k*13*K-4*K,by-4*K,bx+k*13*K+4*K,by+4*K),fill=(255,255,255))
    q.text((x+64*K,y-6*K),'+91 84470 84908',font=font('space-grotesk-latin-700-normal',58*K),fill=(255,255,255))
    t='Tap the screen to chat on WhatsApp';f=font(JO,33*K);w=q.textlength(t,font=f);q.rounded_rectangle(((W*K-w)/2-34*K,412*K,(W*K+w)/2+34*K,476*K),6*K,fill=(246,242,234));q.text(((W*K-w)/2,421*K),t,font=f,fill=(18,32,31));return np.asarray(im.convert('RGB').resize((W,H),Image.LANCZOS)).astype(np.float32)/255
load=lambda f:np.asarray(Image.open(f).convert('RGB').resize((W,H),Image.LANCZOS)).astype(np.float32)/255
S=[];t=0
for name,tx in PLAN: L=sorted(glob.glob(D+name+'_*.jpg'));S.append((t,L,[(a,b,title(x)) for a,b,x in tx]));t+=len(L)/FPS-XF
end=t;last=S[-1][1][-1];CD=card(Image.open(last).convert('RGB'));TOT=end+CARD;n=int(TOT*FPS);print('length',round(TOT,2),'s',n,'pictures')
wav=f'/home/claude/f6/m{N}.wav';fo=max(0,TOT-2.2)
if N=='1': subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/home/claude/b2/tex/mu_lagoon.mp3','-t',f'{TOT:.3f}','-af',f'volume=5dB,alimiter=limit=0.85:level=false,afade=t=in:d=0.3,afade=t=out:st={fo:.2f}:d=2.1','-ar','44100',wav],check=True)
else: subprocess.run(['ffmpeg','-y','-loglevel','error','-ss','18','-i','/home/claude/b2/tex/mu_tide.mp3','-stream_loop','-1','-i','/home/claude/b2/tex/snd_under.mp3','-filter_complex',f'[0:a]volume=5dB[a];[1:a]aformat=channel_layouts=stereo,volume=-9dB[b];[a][b]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.85:level=false,afade=t=in:d=0.8,afade=t=out:st={fo:.2f}:d=2.1','-t',f'{TOT:.3f}','-ar','44100',wav],check=True)
mp4=f'{T}tvf{N}.mp4';raw=f'/home/claude/f6/c{N}.mkv';p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-qp','8','-preset','ultrafast','-pix_fmt','yuv444p',raw],stdin=subprocess.PIPE)
sm=lambda a,b,x:(lambda q:q*q*(3-2*q))(min(1,max(0,(x-a)/(b-a))))
for i in range(n):
    t=i/FPS;im=np.zeros((H,W,3),np.float32)
    for st,L,tx in S:
        d=len(L)/FPS;u=t-st
        if u<0 or u>=d: continue
        a=sm(0,XF,u) if st>0 else sm(0,.4,u);q=load(L[min(len(L)-1,int(u*FPS+1e-6))])
        for x0,x1,ti in tx:
            k=sm(x0,x0+.45,u)*sm(x1,x1-.40,u)
            if k>0: q=q*(1-ti[...,3:]*k)+ti[...,:3]*k
        im=im*(1-a)+q*a
    if t>=end: a=sm(0,XF+.2,t-end);im=im*(1-a)+CD*a
    if t>TOT-.35: im*=sm(TOT,TOT-.35,t)*.98+.02
    p.stdin.write((np.clip(im,0,1)*255+.5).astype(np.uint8).tobytes())
p.stdin.close();p.wait()
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',raw,'-i',wav,'-c:v','libx264','-profile:v','main','-crf','25','-preset','slow','-tune','film','-g','48','-pix_fmt','yuv420p','-c:a','aac','-b:a','96k','-movflags','+faststart','-shortest',mp4],check=True)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',raw,'-i',wav,'-c:v','libvpx-vp9','-crf','37','-b:v','0','-row-mt','1','-cpu-used','2','-g','96','-pix_fmt','yuv420p','-c:a','libopus','-b:a','80k','-shortest',mp4[:-3]+'webm'],check=True)
print({f:os.path.getsize(f)//1024 for f in(mp4,mp4[:-3]+'webm')})
Image.fromarray((CD*255).astype(np.uint8)).save(f'/tmp/card{N}.jpg',quality=92)
