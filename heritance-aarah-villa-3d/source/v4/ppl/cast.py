import sys;sys.path.insert(0,'/home/claude/ppl')
from mkppl import *
C={}
def reg(f): C[f.__name__]=f;return f
def race(c=1.,a=0.,f=0.): return {k:v for k,v in dict(caucasian=c,asian=a,african=f).items() if v}
LM,LM2,LM3,DM='young_lightskinned_male_diffuse','young_lightskinned_male_diffuse2','young_lightskinned_male_diffuse3','young_darkskinned_male_diffuse';LF,LF2,LF3,DF='young_lightskinned_female_diffuse','young_lightskinned_female_diffuse2','young_lightskinned_female_diffuse3','young_darkskinned_female_diffuse';OM,OF='middleage_lightskinned_male_diffuse','middleage_lightskinned_female_diffuse'
def over(bot,cb,top,ct): # shorts and a shirt on the same pattern : the shirt hangs over the shorts
    return np.where(ct[...,None],top,bot),cb|ct
def sar(base,cols,n,r,seed,leaf=None,px=224,hem=(244,240,230)):
    f=flowers(base,cols,n,r,seed,leaf);f=f[:px].copy();f[-7:]=V3(*hem);f[-12:-10]=V3(*hem);y=np.linspace(0,1,px)[:,None,None];xx=np.arange(512)[None,:,None];return f*(1+.10*np.sin(xx/512*6.283*9+y*3)*y)*(1+.05*nz2(px,512,.7,seed))
def paisley(base,c1,c2,seed,px=224):
    im=Image.new('RGB',(1024,px*2),base);d=ImageDraw.Draw(im);g=np.random.default_rng(seed)
    for iy in range(px//24):
        for ix in range(22):
            x=ix*48+(24 if iy%2 else 0);y=iy*48+22;s=1 if (ix+iy)%2 else -1
            for r,c in((17,c1),(12,base),(8,c2)):
                d.ellipse((x-r,y-r*.8,x+r,y+r*.8),fill=c);d.polygon([(x+s*r*.4,y-r*.7),(x+s*r*1.0,y-r*.1),(x+s*r*1.35,y-r*1.55)],fill=c)
            d.ellipse((x+22,y+20,x+27,y+25),fill=c2)
    d.rectangle((0,px*2-44,1024,px*2),fill=c1);d.rectangle((0,px*2-36,1024,px*2-30),fill=c2);d.rectangle((0,px*2-14,1024,px*2-8),fill=c2)
    return np.asarray(im.resize((512,px),Image.LANCZOS)).astype(np.float32)/255*(1+.05*nz2(px,512,.7,seed))
def dots(base,c,per=.42,r=.10):
    a=((PX/per+np.floor(PY/per)%2*.5)%1-.5)*per;b=((PY/per)%1-.5)*per;return np.where((np.hypot(a,b)<r)[...,None],V3(*c),V3(*base))
@reg
def de_m(): c=cut_trunks();return person('de_m','male',dict(race=race(),muscle=.68,weight=.45,height=.72),skin(LM2,(.94,.84,.76)),'short02','short02_diffuse_golden_blond',waist(weave(flowers((18,58,92),[(236,240,240),(120,190,210)],26,15,3,leaf=(30,96,120)),2),(14,44,72)),c,brow='eyebrow010',browc=(150,112,70),eye=(70,110,140),infl=.24)
@reg
def de_f(): c=cut_onepiece();return person('de_f','female',dict(race=race(),muscle=.5,weight=.42,height=.55),skin(LF2,(.95,.85,.78)),'ponytail01','ponytail01_diffuse_golden_blond',trim(weave(solid((232,96,74)),4),c,(250,238,226),4),c,brow='eyebrow001',browc=(140,104,66),eye=(84,120,96))
@reg
def gb_m(): 
    a,ca=waist(weave(stripes((244,242,236),(34,62,110),.62),7),(34,62,110)),cut_trunks(-1.7);b,cb=weave(solid((240,238,232)),8),cut_tee(low=.35,neck=4.9,sl=.60);t,ct=over(a,ca,b,cb);return person('gb_m','male',dict(race=race(),age=.42,muscle=.52,weight=.66,height=.60),skin(OM,(1.03,.90,.84)),'short02','short02_diffuse_med_brown_70_grey',t,ct,brow='eyebrow011',browc=(120,96,74),eye=(88,116,120),infl=.24,sleeve=.60,tinfl=.10,hat=(38,46,64))
@reg
def gb_f(): c=cut_onepiece(high=.8,neck=4.1);return person('gb_f','female',dict(race=race(),age=.38,muscle=.45,weight=.58,height=.48),skin(OF,(1.02,.91,.85)),'bob01','bob01_diffuse_chocolate_brown',trim(weave(dots((26,40,84),(246,244,238)),9),c,(246,244,238),3),c,brow='eyebrow003',browc=(110,72,46),eye=(96,120,84),wrap=dict(low=-3.5,top=1.25,px=170,tex=sar((238,244,246),[(38,72,140),(70,120,190),(24,44,96)],28,17,12,leaf=(140,176,196),px=170,hem=(38,72,140))),glasses=True,hat='wide')
@reg
def in_m(): c=cut_trunks(-2.1);return person('in_m','male',dict(race=race(.62,.18,.20),muscle=.60,weight=.50,height=.60),skin(LM,(.93,.80,.68),1.0,blend=(DM,.36),beard=((30,20,16),.80)),'short04','short04_diffuse_natural_black',waist(weave(flowers((20,118,116),[(248,196,88),(250,240,220)],22,16,13,leaf=(14,86,90)),14),(12,80,82)),c,brow='eyebrow012',browc=(26,18,14),eye=(58,34,20),infl=.25)
@reg
def in_f(): c=cut_onepiece(high=.75,back=4.1,neck=4.5);return person('in_f','female',dict(race=race(.64,.18,.18),muscle=.46,weight=.48,height=.50),skin(LF3,(.95,.82,.70),1.0,blend=(DF,.30)),'long01','long01_diffuse_natural_black',trim(weave(solid((196,30,96)),15),c,(246,186,70),3),c,brow='eyebrow002',browc=(26,18,14),eye=(56,32,18),wrap=dict(low=-3.7,top=1.45,px=176,tex=paisley((206,38,104),(250,184,60),(24,140,146),16,px=176)))
@reg
def ea_m(): 
    a,ca=waist(weave(solid((150,186,206)),17),(120,158,182)),cut_trunks(-1.75);b,cb=weave(stripes((246,246,244),(70,90,120),.95)*0+solid((250,248,244)),18),cut_tank(.5);b=np.where(((PY%.55)<.07)[...,None],V3(70,96,130),b);t,ct=over(a,ca,b,cb);return person('ea_m','male',dict(race=race(0,1.),muscle=.52,weight=.42,height=.56),skin(LM3,(1.0,.90,.78)),'short01','short01_diffuse_off_black',t,ct,brow='eyebrow010',browc=(30,24,22),eye=(44,28,20),infl=.24,tinfl=.10,glasses=True)
@reg
def ea_f(): c=cut_onepiece(high=.9);return person('ea_f','female',dict(race=race(0,1.),muscle=.45,weight=.38,height=.46),skin(LF2,(1.02,.94,.84)),'bob02','bob02_diffuse_natural_black',trim(weave(flowers((250,206,84),[(255,252,244)],30,13,19,leaf=(238,178,60)),20),c,(255,250,238),3),c,brow='eyebrow004',browc=(34,26,24),eye=(44,28,20),wrap=dict(low=-2.9,top=1.3,px=150,tex=sar((252,250,244),[(250,190,70),(240,150,90)],26,14,21,leaf=(214,226,190),px=150,hem=(250,206,84))),hat='wide')
@reg
def af_m(): c=cut_trunks(-1.8);t=waist(weave(solid((206,44,40)),22),(168,30,30));t=np.where(((AX_>2.02)&(AX_<2.40))[...,None],V3(248,246,240),t);return person('af_m','male',dict(race=race(0,0,1.),muscle=.72,weight=.46,height=.74),skin(DM,(1.18,1.10,1.06),.86,beard=((14,10,9),.55)),None,None,t,c,brow='eyebrow012',browc=(16,12,11),eye=(40,24,16),infl=.24)
@reg
def af_f(): c=cut_onepiece(high=.95);return person('af_f','female',dict(race=race(0,0,1.),muscle=.55,weight=.44,height=.58),skin(DF,(1.22,1.16,1.12),.84),'afro01','afro_diffuse_natural_black',trim(weave(solid((250,248,242)),23),c,(228,176,74),4),c,brow='eyebrow002',browc=(16,12,11),eye=(40,24,16),wrap=dict(low=-3.3,top=1.35,px=160,tex=sar((18,132,120),[(250,214,90),(250,246,232)],24,16,24,leaf=(12,98,92),px=160,hem=(250,214,90))))
@reg
def cy_f(): 
    a,ca=waist(weave(solid((240,134,112)),25),(224,112,92)),cut_shorts(-1.2);b,cb=weave(solid((250,249,245)),26),cut_tank(1.1);t,ct=over(a,ca,b,cb);return person('cy_f','female',dict(race=race(.9,.1),muscle=.58,weight=.42,height=.55),skin(LF,(.97,.86,.76)),'ponytail01','ponytail01_diffuse_natural_black',t,ct,brow='eyebrow001',browc=(60,40,28),eye=(80,56,34),infl=.12,tinfl=.05,glasses=True,fing=(48,66,44))
@reg
def pa_m(): 
    a,ca=waist(weave(solid((222,206,176)),27),(200,184,152)),cut_trunks(-2.0);b=weave(solid((176,208,226)),28);b=np.where((((PX%.5)<.045)&(PY>0))[...,None],V3(240,246,248),b);cb=cut_tee(low=.30,neck=5.0,sl=.70,v=1.1);t,ct=over(a,ca,b,cb);return person('pa_m','male',dict(race=race(.8,.1,.1),age=.18,muscle=.55,weight=.55,height=.58),skin(LM,(.96,.84,.72),blend=(DM,.10),beard=((44,32,26),.35)),'short04','short04_diffuse_medium_brown',t,ct,brow='eyebrow011',browc=(58,42,30),eye=(70,46,28),infl=.24,sleeve=.70,tinfl=.13,hat=(150,60,44),glasses=True)
@reg
def pa_f(): 
    f=flowers((248,240,226),[(222,92,80),(240,160,120)],40,13,29,leaf=(150,180,140));c=cut_onepiece(high=.6,back=4.3,neck=4.4);return person('pa_f','female',dict(race=race(.85,.15),age=.12,muscle=.46,weight=.46,height=.52),skin(LF3,(.98,.88,.78)),'long01','long01_diffuse_golden_brown',weave(f,30),c,brow='eyebrow003',browc=(84,58,38),eye=(70,96,80),wrap=dict(low=-5.2,top=1.6,px=224,tex=sar((248,240,226),[(222,92,80),(240,160,120)],40,14,31,leaf=(150,180,140),hem=(222,92,80))),hat='wide')
@reg
def sw_m(): c=cut_trunks();return person('sw_m','male',dict(race=race(.66,.16,.18),muscle=.66,weight=.45,height=.62),skin(LM3,(.95,.82,.70),blend=(DM,.24),beard=((34,24,18),.5)),'short01','short01_diffuse_off_black',waist(weave(solid((240,130,40)),32),(210,104,26)),c,brow='eyebrow012',browc=(28,20,16),eye=(58,34,20),infl=.22)
@reg
def sw_f(): c=cut_onepiece(neck=4.2);return person('sw_f','female',dict(race=race(.68,.16,.16),muscle=.48,weight=.44,height=.52),skin(LF,(.96,.84,.72),blend=(DF,.20)),'braid01','braid01_diffuse_natural_black',trim(weave(solid((22,150,160)),33),c,(248,244,232),3),c,brow='eyebrow002',browc=(28,20,16),eye=(58,34,20))
@reg
def fa_m(): c=cut_trunks();return person('fa_m','male',dict(race=race(),age=.12,muscle=.58,weight=.55,height=.66),skin(LM,(1.0,.92,.86),beard=((70,46,30),.55)),'short01','short01_diffuse_chocolate_brown',waist(weave(stripes((28,86,150),(20,62,112),.9),34),(14,44,84)),c,brow='eyebrow011',browc=(64,44,32),eye=(88,110,120),infl=.22)
@reg
def fa_f(): c=cut_onepiece(high=.8);return person('fa_f','female',dict(race=race(),age=.10,muscle=.48,weight=.48,height=.52),skin(LF2,(1.0,.93,.87)),'long01','long01_diffuse_auburn',trim(weave(flowers((120,40,110),[(250,220,235),(250,180,120)],26,13,35),36),c,(250,226,236),3),c,brow='eyebrow004',browc=(120,72,46),eye=(90,124,96))
if __name__=='__main__':
    from prevp import show
    n=sys.argv[2].split(',') if len(sys.argv)>2 else list(C);L=[]
    for k in n: L.append(C[k]());print(k,len(L[-1]['t']),flush=True)
    show(L,sys.argv[1],views=((.35,.08,1),(-.5,.05,-1)),W=260,H=560) if len(sys.argv)<4 else show(L,sys.argv[1],views=((.0,.02,1),(.7,.02,.7)),W=300,H=380,crop=(.905,.22))
