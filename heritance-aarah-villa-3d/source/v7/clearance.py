import json,subprocess,sys,numpy as np,shutil,pickle,os
from scipy.spatial import cKDTree
shutil.copy('/home/claude/web/src/drone.js','/home/claude/dr/drone_copy.mjs')
o=json.loads(subprocess.run(['node','/home/claude/dr/clear.mjs']+sys.argv[1:2],capture_output=True,text=True,check=True).stdout)
d=np.load('/home/claude/dr/geo/pts.npz');P=d['P'];I=d['I'];nm=np.load('/home/claude/dr/geo/tri.npz')['names'];T=cKDTree(P)
for s in o:
    L=np.array(s['L']);p=L[:,1:4];k,j=T.query(p,workers=-1);v=np.linalg.norm(np.diff(p,axis=0),axis=1)/.05;yr=np.abs(np.diff(L[:,4]))/.05;pr=np.abs(np.diff(L[:,5]))/.05
    print(f"== {s['id']}: {L[-1,0]:.1f} s, nearest {k.min():.2f} m, top speed {v.max():.1f} m/s, turn up to {np.degrees(yr.max()):.0f} deg/s, tilt {np.degrees(pr.max()):.0f} deg/s")
    for a in np.arange(0,L[-1,0]-.9,1.0):
        q=(L[:,0]>=a-1e-6)&(L[:,0]<a+1);i=np.where(q)[0][k[q].argmin()];n=nm[I[j[i]]];c=P[j[i]]
        if k[i]<.55: print(f"   {a:4.0f}-{a+1:.0f}s  {k[i]:.2f} m from {n} at plan ({c[0]/1.33:.2f},{-c[2]/1.33:.2f}) h {c[1]:.2f}; camera ({p[i,0]/1.33:.2f},{-p[i,2]/1.33:.2f}) h {p[i,1]:.2f} at {L[i,0]:.2f}s  v {v[min(i,len(v)-1)]:.1f}")
