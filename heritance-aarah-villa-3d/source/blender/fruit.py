# one texture sheet for the scanned fruit
import bpy,numpy as np,cv2
exec("import sys\nfrom PIL import Image\n"+"O='b2/tex/'\n"+"def jn"+open('tex3.py').read().split("def jn")[1].split("def col")[0])
C=np.zeros((1024,1536,3),np.float32);N=np.zeros((1024,1536,2),np.float32);R=np.full((1024,1536),.4,np.float32)
def px(i): a=np.empty(i.size[0]*i.size[1]*4,np.float32);i.pixels.foreach_get(a);return a.reshape(i.size[1],i.size[0],4)
for (n,(c,r),ro) in(('food_apple_01',(0,0),.34),('bananas',(1,0),.46),('food_pomegranate_01',(2,0),.36),('food_lychee_01',(0,1),.55),('food_kiwi_01',(1,1),.85),('food_lime_01',(2,1),.34)):
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=f'dl/m/{n}.glb');im=[i for i in bpy.data.images if i.size[0]];d=[i for i in im if 'diff' in i.name][0];q=[i for i in im if 'nor' in i.name][0]
    a=cv2.resize(px(d)[...,:3],(496,500),interpolation=cv2.INTER_AREA);b=cv2.resize(px(q)[...,:3],(496,500),interpolation=cv2.INTER_AREA)     # bottom-up, like uv
    x0,y0=int(c*512+.004*1536),int(r*512+.006*1024);a=cv2.copyMakeBorder(a,6,6,6,6,cv2.BORDER_REPLICATE);b=cv2.copyMakeBorder(b,6,6,6,6,cv2.BORDER_REPLICATE);ya,xa=y0-6,x0-6;hh,ww=a.shape[:2];y1,x1=max(0,ya),max(0,xa);y2,x2=min(1024,ya+hh),min(1536,xa+ww)
    C[y1:y2,x1:x2]=a[y1-ya:y2-ya,x1-xa:x2-xa];N[y1:y2,x1:x2]=b[y1-ya:y2-ya,x1-xa:x2-xa,:2]*2-1;R[y1:y2,x1:x2]=ro
C,N,R=C[::-1],N[::-1],R[::-1];cv2.imwrite(O+'fruit_c.webp',(np.clip(C,0,1)*255+.5).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,88]);jn('fruit',N,R,86);print(C.mean((0,1)))
