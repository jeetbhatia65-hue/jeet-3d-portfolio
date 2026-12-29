import sys;sys.path.insert(0,'/home/claude/ppl')
import numpy as np
import rig;from rig import *
from PIL import Image
def posed(n,q,p,off=(0,0,0),yaw=0):
    c=char(n);d=np.load(O+n+'.npz',allow_pickle=True);P,R=fk(c,mat(q),p*c['hip']);v=np.einsum('vb,bij,vbj->vi',d['w'],R,d['p'][:,None]-c['J'][None])+d['w']@P;v=v@ry(yaw).T+off;return dict(name=n,p=v,uv=d['uv'],t=d['t'],atlas=np.asarray(Image.open(O+n+'.png').convert('RGBA')).astype(np.float32)/255)
if __name__=='__main__':
    from prevp import show
    if len(sys.argv)>1 or 1:
        L=[];q,p,c=cycle('cy_f');L+=[posed('cy_f',q[2],p[2])];q,p,c=cycle('cy_m');L+=[posed('cy_m',q[4],p[4])];q,p,c=seated('butler','msit',.79,(.12,.28,.46),hands=[(.17,1.03,.46),(-.17,1.03,.46)],lean=.05);L+=[posed('butler',q[3],p[3])];q,p,c=seated('pa_m','msit',.79,(.10,.28,.42));L+=[posed('pa_m',q[3],p[3])]
        show(L,'/home/claude/work/pose.jpg',views=((.5,.12,.9),(1,.25,.02)),W=500,H=560)
