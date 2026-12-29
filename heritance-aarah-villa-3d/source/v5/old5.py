# version 5: what leaves the finished villa: the front door that opened the wrong way, and three old bottles
from parts4 import faces,PARTS
OLDB=[(-1.125,-1.055,.665,.735,.672,.918),(-.990,-.910,.660,.740,.672,.935),(-.735,-.585,.595,.665,1.128,1.300)]      # plan units x0 x1 y0 y1 z0 z1
def without_old(objs):
    a,b,m,f=PARTS['entry'][0];drop(objs[a],faces(objs[a],b,m,f));n=0
    for bx in OLDB:
        for k in('furn','G_glass'):
            i=faces(objs[k],bx,('wine','red','white','paper','bottleglass'),None);n+=len(i);drop(objs[k],i)
    print('old faces gone',n)
