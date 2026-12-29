# honey-blond hair with real light and dark strands for the woman in the red swimsuit (her own hair was as pale as her skin)
import numpy as np
from PIL import Image
f='/home/claude/build/ppl/de_f.png';a=np.asarray(Image.open(f).convert('RGBA')).astype(np.float32).copy();h=a[1024:1536,0:512];m=h[...,3]>60;l=(h[...,:3]*[.3,.59,.11]).sum(-1);lo,hi=np.percentile(l[m],[4,97]);t=np.clip((l-lo)/(hi-lo),0,1)[...,None]
A,B,C=[np.array(c,np.float32) for c in((84,54,28),(156,112,64),(222,184,124))];g=np.where(t<.55,A+(B-A)*(t/.55),B+(C-B)*((t-.55)/.45));h[...,:3]=g;a[1024:1536,0:512]=h
im=Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA');im.save('/home/claude/build/ppl/de_f_hair.png');im.save('/home/claude/b2/tex/ppl_de_f_c.webp',quality=72,alpha_quality=80,method=6)
b=Image.new('RGB',(512,512),(90,90,90));q=im.crop((0,1024,512,1536));b.paste(q,(0,0),q);b.save('/home/claude/work/def.jpg')
