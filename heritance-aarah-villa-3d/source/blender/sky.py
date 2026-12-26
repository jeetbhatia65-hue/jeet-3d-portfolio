import numpy as np,cv2,OpenEXR,json
f=OpenEXR.File('dl/ph/kloofendal_48d_partly_cloudy_puresky__4k.exr');c=f.channels();print(list(c),{k:v.pixels.shape for k,v in c.items()})
a=c['RGB'].pixels if 'RGB' in c else c['RGBA'].pixels[...,:3] if 'RGBA' in c else np.stack([c[k].pixels for k in'RGB'],-1)
a=a.astype(np.float32);H,W=a.shape[:2];l=a.sum(-1);y,x=np.unravel_index(l.argmax(),l.shape);print('sun px',x,y,'elev',90-(y+.5)/H*180,'az',x/W*360,'max',a.max());np.save('b2/sky.npy',a.astype(np.float16))
top=a[:H//2];print('upper mean',top.mean((0,1)),'horizon',a[H//2-40:H//2-4].mean((0,1)))
t=np.clip(top*.9,0,None);t=t/(1+t*.25);cv2.imwrite('ref/sky.jpg',(np.clip(t,0,1)**(1/2.2)*255)[...,::-1].astype(np.uint8)[::2,::2])
