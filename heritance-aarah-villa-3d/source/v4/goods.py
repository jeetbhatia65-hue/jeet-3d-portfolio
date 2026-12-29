# labels for the mini bar and drawers: invented, generic names only
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,math,random
F=lambda n,s:ImageFont.truetype(f'/home/claude/dl/fonts/{n}.ttf',s)
SG='space-grotesk-latin-700-normal';J5='jost-latin-500-normal';J6='jost-latin-600-normal';J4='jost-latin-400-normal';CG='cormorant-garamond-latin-600-normal';CI='cinzel-700'
C=512;K=4;S=Image.new('RGB',(C*K,C*K),(240,236,226));rng=random.Random(4)
def cell(i): return Image.new('RGB',(C,C)),(i%K*C,i//K*C)
def ctext(d,y,t,f,fill,sp=0,x=C/2):
    if sp:
        w=sum(d.textlength(c,font=f)+sp for c in t)-sp;q=x-w/2
        for c in t: d.text((q,y),c,font=f,fill=fill);q+=d.textlength(c,font=f)+sp
    else: d.text((x-d.textlength(t,font=f)/2,y),t,font=f,fill=fill)
def grad(a,b): y=np.linspace(0,1,C)[:,None,None];return Image.fromarray(((np.array(a)*(1-y)+np.array(b)*y)*np.ones((C,C,1))).astype(np.uint8))
def leafs(d,cx,cy,n,r,col,w=26):
    for k in range(n):
        a=k/n*2*math.pi;P=[]
        for t in np.linspace(0,1,12): q=r*t;o=w*math.sin(math.pi*t);P.append((cx+math.cos(a)*q-math.sin(a)*o,cy+math.sin(a)*q+math.cos(a)*o))
        for t in np.linspace(1,0,12): q=r*t;o=-w*math.sin(math.pi*t);P.append((cx+math.cos(a)*q-math.sin(a)*o,cy+math.sin(a)*q+math.cos(a)*o))
        d.polygon(P,fill=col)
def can(i,a,b,t1,t2,ac):
    im,p=cell(i);im=grad(a,b);d=ImageDraw.Draw(im)
    for x in(128,384):
        leafs(d,x,150,9,78,ac,15);d.ellipse((x-20,130,x+20,170),fill=(250,246,236))
        ctext(d,262,t1,F(SG,50 if len(t1)<9 else 38),(252,250,244),x=x);ctext(d,322,t2,F(J5,26),(246,242,232),4,x=x);d.line((x-60,372,x+60,372),fill=(246,242,232),width=3);ctext(d,388,'250 ml',F(J4,24),(246,242,232),x=x)
    S.paste(im,p)
can(0,(20,132,140),(8,86,104),'COCONUT','WATER',(210,236,220));can(1,(236,140,38),(206,84,28),'MANGO','NECTAR',(255,214,120));can(2,(70,98,140),(36,52,88),'TONIC','INDIAN STYLE',(196,212,238));can(3,(66,120,70),(28,72,48),'GINGER','ALE',(226,190,92))
def label(i,bg,ink,t1,t2,t3,f1=CG,s1=70,band=None):
    im,p=cell(i);im.paste(bg,(0,0,C,C));d=ImageDraw.Draw(im);d.rectangle((18,18,C-18,C-18),outline=ink,width=4);d.rectangle((30,30,C-30,C-30),outline=ink,width=1)
    if band: d.rectangle((30,354,C-30,424),fill=band)
    leafs(d,C/2,130,7,60,ink,10);ctext(d,212,t1,F(f1,s1),ink);ctext(d,212+s1*1.25,t2,F(J5,30),ink,5);ctext(d,372 if band else 400,t3,F(J5,27),(250,246,236) if band else ink,2);S.paste(im,p)
label(4,(250,232,214),(156,52,40),'Passion','FRUIT JUICE','200 ml',band=(196,92,48));label(5,(238,246,248),(30,86,120),'Still','ISLAND WATER','500 ml');label(6,(232,242,236),(24,96,84),'Sparkling','ISLAND WATER','500 ml');label(7,(54,30,22),(222,178,104),'Dark 70','CHOCOLATE','90 g')
label(8,(24,72,104),(238,226,196),'Sea Salt','MILK CHOCOLATE','90 g');label(9,(226,190,120),(92,46,20),'Cashews','ROASTED','120 g');label(10,(248,206,72),(120,60,16),'Banana','CHIPS','75 g');label(11,(150,38,34),(246,222,170),'Ceylon','BREAKFAST TEA','')
label(12,(214,226,190),(46,86,44),'Jasmine','GREEN TEA','');label(13,(206,232,222),(20,98,86),'Mint','HERBAL TEA','');label(14,(246,240,226),(60,48,40),'In-villa menu','ALL DAY DINING','');label(15,(240,236,228),(70,60,54),'Vanity kit','WITH COMPLIMENTS','')
a=np.asarray(S.resize((1024,1024),Image.LANCZOS)).astype(np.float32);n=np.random.default_rng(1).normal(0,1.6,a.shape[:2])[...,None];S=Image.fromarray(np.clip(a+n,0,255).astype(np.uint8));S.save('/home/claude/b2/tex/goods_c.webp',quality=86);S.save('/home/claude/work/goods.jpg',quality=80)
