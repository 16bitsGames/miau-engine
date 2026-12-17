"""Render original Lumina music and Foley. Run from project root with numpy, scipy and ffmpeg."""
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
import subprocess
from functools import lru_cache
R=32000
rng=np.random.default_rng(17)
def time(d):return np.arange(round(R*d))/R
def noise(t,lo,hi):
    return sosfilt(butter(2,[lo,hi],fs=R,btype='band',output='sos'),rng.normal(size=len(t)))
def save(name,x,peak=.68):
    x=x.astype('f')
    x*=peak/np.max(abs(x))
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(R),'-ac',str(x.shape[1]),'-i','-','-b:a','128k','public/audio/'+name+'.mp3'],input=x.tobytes(),check=True)
def room(x,loop=False):
    for i in range(2):
        t=time(2)
        impulse=noise(t,180,6500)*np.exp(-3.8*t)*(t>.024)
        wet=fftconvolve(x[:,i],impulse/np.linalg.norm(impulse))
        if loop:wet[:len(wet)-len(x)]+=wet[len(x):]
        x[:,i]+=.19*wet[:len(x)]
    return x
@lru_cache(None)
def instrument(kind,n,d):
    f=440*2**((n-69)/12)
    t=time(d+.65)
    p=2*np.pi*f*t
    release=np.exp(-np.maximum(t-d,0)*9)
    if kind=='harp':
        x=sum(np.sin(p*k*(1+.00009*k*k))*np.exp(-t*(1.8+k*.56))*np.sin(k*.83)/k**.94 for k in range(1,13))
        x+=noise(t,1100,6000)*np.exp(-90*t)*.13
        return x*release*(1-np.exp(-460*t))
    if kind=='reed':
        v=p+.12*np.sin(32*t)+.13*np.sin(19*t)+.18*np.exp(-32*t)
        x=(np.sin(v)+.25*np.sin(2*v)+.18*np.sin(3*v)+.04*np.sin(5*v)+.09*noise(t,900,3900))
        return x*(1-np.exp(-26*t))*np.exp(-np.maximum(t-d+.06,0)*17)*(.83+.06*np.sin(t*32))
    if kind=='bell':
        return sum(np.sin(p*k)*np.exp(-t*a)*g for k,a,g in [(1,2,1),(2.01,3,.4),(3.92,5,.21),(5.43,7,.16)])*(1-np.exp(-300*t))*release
    if kind=='drum':
        return (np.sin(p+12*(1-np.exp(-38*t)))*np.exp(-7*t)+noise(t,140,4600)*np.exp(-37*t)*.7)*release
    x=0
    for detune in [-.004,0,.004]:
        v=p*(1+detune)+.24*np.sin(t*rng.uniform(26,36))+rng.uniform(0,6)
        x+=sum(np.sin(v*k)/k**1.4 for k in range(1,10))
    return x*.45*(1-np.exp(-5*t))*release
def place(x,start,y,gain,pan):
    i=int(start*R)%len(x)
    a=y[:,None]*gain*np.array([1-pan,1+pan])
    k=min(len(y),len(x)-i)
    x[i:i+k]+=a[:k]
    if k<len(y):x[:len(y)-k]+=a[k:]
def score(name,bpm,roots,melody):
    beat=60/bpm
    x=np.zeros((round(beat*64*R),2))
    dark=name=='grove'
    war=name=='siege'
    for i,r in enumerate(roots):
        def note(kind,offset,n,d,g,pan=0):
            place(x,(i*4+offset)*beat,instrument(kind,n,d*beat),g,pan)
        third=3 if r%12 in [2,4,9] else 4
        chord=[r,r+7,r+12,r+12+third,r+19,r+24]
        for j in [0,2,3,4]:note('bow',0,chord[j],3.84,.21 if j==0 else .1,[-.1,0,.4,-.38,.12][j])
        for j,k in enumerate(([1,3,2,4,1,2,4,3] if war else [0,2,3,4,5,4,3,2])):
            if dark and j%3==1:continue
            note('harp',j*.5+rng.uniform(0,.025),chord[k]+(0 if war else 12),1.5,.31 if j%2==0 else .21,-.32)
        if war or i>=8:
            for pos in ([0,1.5,2,3.5] if war else [0,2.5]):
                note('drum',pos,36 if pos==0 else 43,.75,.43 if war else .17)
        for offset,n,d in melody[i%8]:
            if n:
                note('reed',offset,n+(12 if i>=8 and dark else 0),d,.28,.18)
                if i>=8 or offset==0:note('bell',offset+.02,n+12,2,.082,.43)
    save(name,room(x,True),.55)
score('dawn',82,[36,43,45,41,36,40,41,43,45,41,36,43,38,45,41,43],[
 [(0,76,1.45),(1.5,79,.48),(2,81,1),(3,79,.86)],[(0,74,2.6),(3,71,1)],
 [(0,72,1),(1,76,1),(2,79,1.5)],[(0,77,2.7),(3,76,.45),(3.5,74,.45)],
 [(0,72,1.5),(1.5,67,.5),(2,72,1),(3,74,.8)],[(0,76,2),(2,71,1.5)],
 [(0,69,1),(1,72,1),(2,77,1.8)],[(0,74,2.8)]])
score('grove',72,[38,45,34,41,36,43,34,45,38,41,36,43,34,36,45,45],[
 [(1,69,1.6),(3,65,.8)],[(0,64,2.8)],[(0,62,1.4),(1.5,65,.5),(2,69,1.6)],[(0,67,2),(2,65,1)],
 [(0,64,2),(2,60,1.5)],[(.5,62,1.5),(2,67,1.8)],[(0,65,1.5),(2,62,1.4)],[(0,64,2.5)]])
score('siege',112,[33,33,41,43,38,41,40,40,33,36,41,43,38,41,43,40],[
 [(0,69,.7),(1,72,.48),(1.5,71,.48),(2,69,1.6)],[(0,76,2.5),(3,72,.9)],
 [(0,77,1.4),(1.5,76,.5),(2,72,1.7)],[(0,74,2.8)],[(0,69,1),(1,74,1),(2,77,1.6)],
 [(0,81,1.5),(2,77,1.6)],[(0,76,.8),(1,74,.9),(2,71,1.7)],[(0,64,2.8)]])
for name,notes in dict(chime=[72,79,83,88],pickup=[81,88],alert=[50,45],vanish=[88,83,79,93,96]).items():
    x=np.zeros((R*2,2))
    for j,n in enumerate(notes):place(x,j*.093,instrument('harp' if n<60 else 'bell',n,.9),.7**j,(-1)**j*.25)
    save(name,room(x))
for name,f in [('strike',81),('hurt',54),('swing',0)]:
    x=np.zeros((R,2))
    t=time(.72)
    y=noise(t,200,2100)*np.exp(-((t-.115)/.064)**2)
    if f:y=y*.3+instrument('drum',40 if f==81 else 33,.07)+noise(t,1000,7200)*np.exp(-54*t)
    place(x,0,y,1,0)
    save(name,room(x))
# A short mechanical transient, low body and reflected crack for automatic fire.
t=time(.46)
shot=noise(t,450,11500)*np.exp(-46*t)+.64*np.sin(2*np.pi*95*t+15*(1-np.exp(-105*t)))*np.exp(-30*t)
shot+=noise(t,1400,7400)*np.exp(-((t-.059)/.008)**2)*.22
x=np.zeros((R,2))
for at,gain,pan in [(0,1,0),(.075,.16,-.6),(.144,.08,.7)]:place(x,at,shot,gain,pan)
save('rifle',room(x),.92)
