import numpy as np, sys
src,dst,ls,le,gain_db=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]),float(sys.argv[5])
sr=44100
x=np.fromfile(src,dtype=np.float32).reshape(-1,2)
LS,LE=int(round(ls*sr)),int(round(le*sr))
tail=x[LE:].copy(); T=len(tail)
f=np.linspace(1,0,T)**2; tail*=f[:,None]
head=x[LS:LS+T]+tail
y=np.concatenate([x[:LE],head])*(10**(gain_db/20))
pk=np.abs(y).max(); 
if pk>0.97: y*=0.97/pk
y.astype(np.float32).tofile(dst)
print(dst,"loopStart",(LS+T)/sr,"loopEnd",(LE+T)/sr,"len",len(y)/sr,"peak",pk)
