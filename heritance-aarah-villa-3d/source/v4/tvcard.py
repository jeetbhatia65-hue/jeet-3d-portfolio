# the picture on the television stays as it was ; a solid card with the maker's name and number is laid over it
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import math
W,H=1536,864;K=2;F='/home/claude/dl/fonts/'
bg=Image.open('/home/claude/build/v3/tex/tv_c.webp').convert('RGB').resize((W*K,H*K),Image.LANCZOS)
X0,Y0,X1,Y1=[v*K for v in(56,506,1168,826)]
sh=Image.new('L',bg.size,0);ImageDraw.Draw(sh).rounded_rectangle((X0-6,Y0+10,X1+6,Y1+22),34*K,fill=150);sh=sh.filter(ImageFilter.GaussianBlur(16*K));bg=Image.composite(Image.new('RGB',bg.size,(3,8,16)),bg,sh)
card=Image.new('RGB',bg.size,(8,24,42));g=Image.linear_gradient('L').resize(bg.size);card=Image.composite(Image.new('RGB',bg.size,(14,42,66)),card,g.point(lambda v:int(v*.8)))
m=Image.new('L',bg.size,0);ImageDraw.Draw(m).rounded_rectangle((X0,Y0,X1,Y1),30*K,fill=246);bg=Image.composite(card,bg,m);d=ImageDraw.Draw(bg);d.rounded_rectangle((X0+7*K,Y0+7*K,X1-7*K,Y1-7*K),24*K,outline=(196,160,98),width=2*K)
f=lambda n,s:ImageFont.truetype(F+n+'.ttf',s*K)
# cube logo
cx,cy,e=(56+166)*K,(506+162)*K,72*K;ay,ax=math.radians(32),math.radians(24)
def P(x,y,z):
    x,z=x*math.cos(ay)+z*math.sin(ay),-x*math.sin(ay)+z*math.cos(ay);y,z=y*math.cos(ax)-z*math.sin(ax),y*math.sin(ax)+z*math.cos(ax);return(cx+x*e,cy-y*e,z)
C=[(a,b,c) for a in(-1,1) for b in(-1,1) for c in(-1,1)];Fs=[[(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)],[(1,-1,1),(1,-1,-1),(1,1,-1),(1,1,1)],[(-1,1,1),(1,1,1),(1,1,-1),(-1,1,-1)]]
lay=Image.new('RGBA',bg.size,(0,0,0,0));q=ImageDraw.Draw(lay)
for s,a in zip(Fs,(46,30,70)): q.polygon([P(*v)[:2] for v in s],fill=(214,232,255,a))
E=sorted([(u,v) for i,u in enumerate(C) for v in C[i+1:] if sum(abs(p-r) for p,r in zip(u,v))==2],key=lambda t:P(*t[0])[2]+P(*t[1])[2])
for u,v in E:
    a,b=P(*u),P(*v);z=(a[2]+b[2])/2;k=.62+.38*(z+1.4)/2.8;w=11*K
    for ww,c in((w,(int(28*k),int(78*k),int(196*k))),(w*.62,(int(48*k),int(112*k),int(245*k))),(w*.24,(int(132*k),int(178*k),255))):
        q.line((a[0],a[1],b[0],b[1]),fill=c+(255,),width=int(ww))
        for t in(a,b): q.ellipse((t[0]-ww/2,t[1]-ww/2,t[0]+ww/2,t[1]+ww/2),fill=c+(255,))
bx,by,_=P(1,1,1);r=21*K
for k in range(24): t=k/23;rr=r*(1-t*.82);o=(-r*.30*t,-r*.34*t);q.ellipse((bx+o[0]-rr,by+o[1]-rr,bx+o[0]+rr,by+o[1]+rr),fill=(255,int(120+100*t),int(44+130*t),255))
bg.paste(lay,(0,0),lay)
tx=(56+318)*K
d.text((tx,(506+40)*K),'Made by J3D',font=f('cinzel-800',78),fill=(255,255,255))
# number with a chat bubble
y=(506+150)*K;bx,by,r=tx+34*K,y+40*K,33*K;d.ellipse((bx-r,by-r,bx+r,by+r),fill=(38,196,106));d.polygon([(bx-r*.86,by+r*.35),(bx-r*1.02,by+r*1.08),(bx-r*.20,by+r*.92)],fill=(38,196,106))
for k in(-1,0,1): d.ellipse((bx+k*17*K-5*K,by-5*K,bx+k*17*K+5*K,by+5*K),fill=(255,255,255))
d.text((tx+84*K,y-6*K),'+91 84470 84908',font=f('space-grotesk-latin-700-normal',78),fill=(255,255,255))
d.text((tx,(506+248)*K),'WhatsApp  \u00b7  tap the screen to chat',font=f('jost-latin-500-normal',37),fill=(244,208,140))
bg=bg.resize((W,H),Image.LANCZOS);bg.save('/home/claude/b2/tex/tv_c.webp',quality=88,method=6);bg.save('/home/claude/work/tv.jpg',quality=90)
import os;print(os.path.getsize('/home/claude/b2/tex/tv_c.webp'))
