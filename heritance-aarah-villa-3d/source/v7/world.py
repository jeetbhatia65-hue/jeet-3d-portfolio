# the world round the villa, seen from the air: lagoon, house reef, deep sea, island, other jetties. Metres, X to the right, Z towards the viewer (south); the villa stands at 0,0
import numpy as np
S=1.33
yc=lambda x:-6.02+3*np.sin(.06*x)                                  # middle of the villa's own jetty, plan units
jz=lambda X:-yc(X/S)*S
def bez(p0,p1,p2,p3,n=80):
    t=np.linspace(0,1,n)[:,None];p0,p1,p2,p3=[np.array(p,float) for p in(p0,p1,p2,p3)];return (1-t)**3*p0+3*(1-t)**2*t*p1+3*(1-t)*t*t*p2+t**3*p3
XL,XR=-41.2*S,42.2*S
def arc(p,h,turns,step=1.):                                        # walk along a line whose heading changes: [(metres, degrees to turn over them)]
    P=[np.array(p,float)];a=h
    for L,d in turns:
        n=int(round(L/step))
        for i in range(n): a+=np.radians(d)/n;P.append(P[-1]+step*np.array([np.cos(a),np.sin(a)]))
    return np.array(P),a
hR=np.arctan2(-.18*np.cos(.06*XR/S),1);hL=np.arctan2(.18*np.cos(.06*XL/S),-1)
ISL=dict(c=(-268.,118.),a=152.,b=74.,rot=np.radians(14))
east,he=arc((XR,jz(XR)),hR,[(40,16),(120,58),(110,44)])
west=bez((XL,jz(XL)),(XL+34*np.cos(hL),jz(XL)+34*np.sin(hL)),(-132,42),(-181,87),110)
west2,hw=arc((-388,146),np.radians(165),[(74,-16),(104,-50),(66,-34)])
LAG=dict(c=(-150.,112.),a=560.,b=372.)
if __name__=='__main__':
    print('east end',east[-1],np.degrees(he),'west link',west[-1],'west2 end',west2[-1],'headings',np.degrees([hR,hL]))
def lines():
    l=bez((-318,194),(-320,212),(-322,232),(-323,252),58)
    return dict(east=[[round(float(a),2) for a in p] for p in east],west=[[round(float(a),2) for a in p] for p in west],west2=[[round(float(a),2) for a in p] for p in west2],land=[[round(float(a),2) for a in p] for p in l])
