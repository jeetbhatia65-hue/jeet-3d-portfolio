# labels for the bottles and the notice on the front door: invented, generic words only
from PIL import Image,ImageDraw,ImageFont
import numpy as np,math
F=lambda n,s:ImageFont.truetype(f'/home/claude/dl/fonts/{n}.ttf',s)
J5='jost-latin-500-normal';J6='jost-latin-600-normal';J4='jost-latin-400-normal';CG='cormorant-garamond-latin-600-normal';CI='cormorant-garamond-latin-500-italic'
C=512;K=4;S=Image.new('RGB',(C*K,C*K),(240,236,226))
def ct(d,y,t,f,fill,sp=0,x=C/2):
    w=sum(d.textlength(c,font=f)+sp for c in t)-sp;q=x-w/2
    for c in t: d.text((q,y),c,font=f,fill=fill);q+=d.textlength(c,font=f)+sp
def palm(d,cx,cy,r,col): # a small palm over two waves
    for a in(-158,-128,-96,-62,-28):
        P=[];a=math.radians(a)
        for t in np.linspace(0,1,14): q=r*t;P.append((cx+math.cos(a)*q,cy+math.sin(a)*q+r*.55*t*t-6*math.sin(math.pi*t)))
        for t in np.linspace(1,0,14): q=r*t;P.append((cx+math.cos(a)*q,cy+math.sin(a)*q+r*.55*t*t+8*math.sin(math.pi*t)))
        d.polygon(P,fill=col)
    d.polygon([(cx-3,cy),(cx+4,cy),(cx+13,cy+r*1.15),(cx+3,cy+r*1.15)],fill=col)
    for k in(0,1):
        y=cy+r*1.25+k*13;d.line([(cx-r*.9+i*r*1.8/40,y+4*math.sin(i*.75+k*2)) for i in range(41)],fill=col,width=4)
def lab(i,bg,ink,acc,name,kind,l3,l4,frame=True):
    im=Image.new('RGB',(C,C),bg);d=ImageDraw.Draw(im)
    if frame: d.rectangle((20,20,C-20,C-20),outline=acc,width=5);d.rectangle((33,33,C-33,C-33),outline=acc,width=1)
    palm(d,C/2,100,58,acc);ct(d,208,name,F(CG,96),ink,1);d.line((150,322,362,322),fill=acc,width=3);ct(d,338,kind,F(J6,38),ink,8);ct(d,398,l3,F(CI,34),ink);ct(d,446,l4,F(J5,22),ink,3);S.paste(im,(i%K*C,i//K*C))
lab(0,(244,238,222),(96,18,30),(140,42,46),'Maison','RED WINE','for our guests','75 cl');lab(1,(248,246,234),(44,74,46),(150,132,70),'Maison','WHITE WINE','for our guests','75 cl')
lab(2,(20,38,44),(232,206,138),(214,180,102),'Maison','BRUT','sparkling wine','75 cl');lab(3,(232,240,243),(26,74,106),(58,120,150),'Reef','GIN','distilled dry','70 cl');lab(4,(236,214,170),(84,40,16),(140,72,24),'Atoll','AGED RUM','rested in oak','70 cl')
# the plan on the inside of the front door: two cells wide
im=Image.new('RGB',(C*2,C),(250,249,246));d=ImageDraw.Draw(im);g=(120,124,128)
d.rectangle((14,14,C*2-14,C-14),outline=(196,170,110),width=6);d.text((44,34),'Your way out',font=F(J6,46),fill=(60,64,68));d.text((44,90),'Please read this plan when you arrive',font=F(J4,26),fill=(110,114,118))
P=[(70+i*26,300-70*math.sin(i*.13)) for i in range(33)]
for o in(-7,7): d.line([(x,y+o) for x,y in P],fill=g,width=4)
for i in range(2,32,3):
    x,y=P[i];s=-1 if i%2 else 1;d.rectangle((x-15,y+s*36-15,x+15,y+s*36+15),outline=g,width=4,fill=(232,234,236));d.line((x,y+s*7,x,y+s*21),fill=g,width=4)
x,y=P[14];d.ellipse((x-13,y+23,x+13,y+49),fill=(200,42,40))
for k in(17,20,23,26): x,y=P[k];d.polygon([(x-10,y-6),(x+6,y-6),(x+6,y-12),(x+17,y),(x+6,y+12),(x+6,y+6),(x-10,y+6)],fill=(30,140,80))
d.text((44,430),'In an emergency, follow the green arrows.',font=F(J4,24),fill=(110,114,118));d.rectangle((C*2-150,404,C*2-50,468),fill=(30,140,80));d.text((C*2-128,414),'EXIT',font=F(J6,34),fill=(255,255,255));S.paste(im,(0,2*C))
a=np.asarray(S.resize((1024,1024),Image.LANCZOS)).astype(np.float32);n=np.random.default_rng(1).normal(0,1.4,a.shape[:2])[...,None];S=Image.fromarray(np.clip(a+n,0,255).astype(np.uint8));S.save('/home/claude/b2/tex/tags_c.webp',quality=88);S.save('/home/claude/work/tags.png')
