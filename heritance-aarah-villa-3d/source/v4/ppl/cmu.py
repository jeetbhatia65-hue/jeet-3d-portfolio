import numpy as np,math
def bvh(p):
    L=open(p).read().split('\n');J=[];st=[];i=0;cur=None
    while not L[i].startswith('MOTION'):
        q=L[i].split()
        if q and q[0] in('ROOT','JOINT'): J.append(dict(n=q[1],p=st[-1] if st else -1,o=None,c=[]));cur=len(J)-1
        elif q and q[0]=='End': J.append(dict(n=J[st[-1]]['n']+'_end',p=st[-1],o=None,c=[]));cur=len(J)-1
        elif q and q[0]=='{': st.append(cur)
        elif q and q[0]=='}': st.pop()
        elif q and q[0]=='OFFSET': J[st[-1]]['o']=np.array(list(map(float,q[1:4])))
        elif q and q[0]=='CHANNELS': J[st[-1]]['c']=q[2:]
        i+=1
    n=int(L[i+1].split()[1]);dt=float(L[i+2].split()[2]);M=np.array([list(map(float,l.split())) for l in L[i+3:i+3+n]]);return J,dt,M
def rx(a): c,s=np.cos(a),np.sin(a);o=np.zeros_like(a);e=np.ones_like(a);return np.stack([e,o,o,o,c,-s,o,s,c],-1).reshape(-1,3,3)
def ry(a): c,s=np.cos(a),np.sin(a);o=np.zeros_like(a);e=np.ones_like(a);return np.stack([c,o,s,o,e,o,-s,o,c],-1).reshape(-1,3,3)
def rz(a): c,s=np.cos(a),np.sin(a);o=np.zeros_like(a);e=np.ones_like(a);return np.stack([c,-s,o,s,c,o,o,o,e],-1).reshape(-1,3,3)
def fk(J,M):
    n=len(M);k=0;R=[];P=[]
    for j in J:
        r=np.tile(np.eye(3),(n,1,1));t=np.tile(j['o'],(n,1)).astype(float)
        for c in j['c']:
            v=M[:,k];k+=1
            if c[1:]=='position': t[:,'XYZ'.index(c[0])]=v if j['p']<0 else t[:,'XYZ'.index(c[0])]*0+v
            else: r=r@dict(X=rx,Y=ry,Z=rz)[c[0]](np.radians(v))
        if j['p']<0: R.append(r);P.append(t)
        else: R.append(R[j['p']]@r);P.append(P[j['p']]+np.einsum('nij,nj->ni',R[j['p']],np.tile(j['o'],(n,1))))
    return np.array(R).transpose(1,0,2,3),np.array(P).transpose(1,0,2)
if __name__=='__main__':
    import glob
    from PIL import Image,ImageDraw
    fs=sorted(glob.glob('/home/claude/repos2/cmu/data/125/*.bvh')+glob.glob('/home/claude/repos2/cmu/data/126/*.bvh'));S=Image.new('RGB',(1800,len(fs)*92),'white');d=ImageDraw.Draw(S)
    for k,f in enumerate(fs):
        J,dt,M=bvh(f);R,P=fk(J,M);n=len(M);nm=[j['n'] for j in J]
        if k==0: print(nm)
        print(f[-10:-4],n,round(dt,4),'travel',(P[-1,0]-P[1,0]).round(1).tolist(),'hips y',P[:,0,1].min().round(1),P[:,0,1].max().round(1))
        for a in range(12):
            t=int(n*(.25+.5*a/12));q=P[t]-P[t,0];x0,y0=150*a+75,92*k+50
            for i,j in enumerate(J):
                if j['p']>=0: u,v=q[j['p']],q[i];d.line((x0+u[2]*2.4+u[0]*1.0,y0-u[1]*2.4,x0+v[2]*2.4+v[0]*1.0,y0-v[1]*2.4),fill=(200,40,40) if 'Left' in j['n'] else (30,60,180),width=2)
        d.text((2,92*k+2),f[-10:-4],fill=(0,0,0))
    S.save('/home/claude/work/cmu.jpg',quality=85)
