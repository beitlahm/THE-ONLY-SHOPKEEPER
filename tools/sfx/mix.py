import subprocess, numpy as np, os, sys, json
SR=44100
D='/tmp/dl/'
V=D+'vcsl/Idiophones/Struck Idiophones/'
VF=D+'vcsl/Idiophones/Friction Idiophones/Wine Glasses/Sustains/'
VP=D+'vcsl/Idiophones/Plucked Idiophones/'
VM=D+'vcsl/Membranophones/Struck Membranophones/'
VO=D+'vcsl/Membranophones/Other Membranophones/'
K=D+'kenney/kenney_'
C=D+'cyb/sounds/'
USED={}
def L(path, ss=0.0, dur=None, semis=0.0, af=None, trim=True, norm=None):
    """decode mono; trim leading silence; optional pitch shift (varispeed) and ffmpeg filter"""
    flt=[]
    if semis: flt.append(f"asetrate={SR*2**(semis/12):.1f},aresample={SR}")
    if af: flt.append(af)
    cmd=['ffmpeg','-v','error','-i',path,'-ac','1','-ar',str(SR)]
    if flt: cmd+=['-af',','.join(flt)]
    cmd+=['-f','f32le','-']
    a=np.frombuffer(subprocess.run(cmd,capture_output=True,check=True).stdout,dtype=np.float32).astype(np.float64)
    if trim:
        th=abs(a).max()*0.03
        i=np.argmax(abs(a)>th); a=a[max(0,i-int(0.002*SR)):]
    s=int(ss*SR); a=a[s:]
    if dur: a=a[:int(dur*SR)]
    if norm is not None: a=a/ (abs(a).max()+1e-12) * 10**(norm/20)
    USED.setdefault(CUR,set()).add(path.replace(D,''))
    return a
def fade(a, fin=0.0, fout=0.05):
    a=a.copy(); n=int(fin*SR); m=int(fout*SR)
    if n: a[:n]*=np.linspace(0,1,n)
    if m: a[-m:]*=np.linspace(1,0,m)**2
    return a
def mix(layers, length):
    out=np.zeros(int(length*SR))
    for a,t,g in layers:
        s=int(t*SR); a=a*10**(g/20); e=min(len(out),s+len(a))
        if e>s: out[s:e]+=a[:e-s]
    return out
def rms_db(a):
    # loudness over the active part (above -40 dB of peak) so tails don't skew it
    w=441; n=len(a)//w; r=np.array([np.sqrt(np.mean(a[i*w:(i+1)*w]**2)) for i in range(n)])
    return 20*np.log10(np.sqrt(np.mean(a**2))+1e-12)
CUR=None
OUT='/tmp/build/out'; os.makedirs(OUT,exist_ok=True)
def save(name, a, target_mean, fout=0.04, peak=-1.0):
    a=fade(a,0,fout)
    a=a*10**((target_mean-rms_db(a))/20)
    pk=20*np.log10(abs(a).max()+1e-12)
    if pk>peak: a=a*10**((peak-pk)/20)
    wav=f'{OUT}/{name}.wav'
    subprocess.run(['ffmpeg','-v','error','-y','-f','f64le','-ar',str(SR),'-ac','1','-i','-',wav],input=a.astype(np.float64).tobytes(),check=True)
    subprocess.run(['ffmpeg','-v','error','-y','-i',wav,'-c:a','libmp3lame','-b:a','96k',f'{OUT}/{name}.mp3'],check=True)
def S(name): 
    global CUR; CUR=name
