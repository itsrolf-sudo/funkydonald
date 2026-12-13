"""Bake tileable slope/foam data and two independent seamless ambience loops."""
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.signal import butter,sosfilt
from PIL import Image
from pathlib import Path
import subprocess
out=Path('dist/assets')
r=np.random.default_rng(476)
N=512
y,x=np.mgrid[:N,:N]/N
def layer(n,u=x,v=y):
 return map_coordinates(r.normal(size=(n,n)),[v*n,u*n],mode='grid-wrap')
u=x+.028*layer(6)
v=y+.021*layer(7)
field=sum(layer(n,u,v)*((12/n)**.69) for n in (10,18,32,64,128,225))
dy,dx=np.gradient(field)
froth=sum(layer(n,u,v)*(.74**i) for i,n in enumerate([6,12,24,48,96,192]))
packed=np.dstack([128-dx*305,128-dy*305,127+froth*42])
Image.fromarray(np.clip(packed,0,255).astype('uint8')).save(out/'rapids.webp',quality=96)
# Filtering with a wrapped lead-in keeps the low-frequency rush continuous.
rate=32000
for name,seconds in [('cascade',13),('brook',17)]:
 n=rate*seconds
 t=np.arange(n)/rate
 def band(low,high):
  a=r.normal(size=n)
  a=sosfilt(butter(3,[low,high],btype='bandpass',fs=rate,output='sos'),np.r_[a[-rate:],a])[rate:]
  return a/np.std(a)
 def mod(k):
  return map_coordinates(r.normal(size=k),[t*k/seconds],mode='grid-wrap')
 if name=='cascade':
  sound=band(42,152)*.53+band(104,640)*.49+band(480,2800)*.34+band(2200,10900)*.19
  sound=sound*(1+.053*mod(9))+.111*band(900,5700)*(1+.27*mod(31))
 else:
  sound=.14*band(90,410)+.16*band(370,1400)+.099*band(1500,7800)*(1+.14*mod(51))
  # Air pockets with independent resonances and short upward pitch sweeps.
  for i in range(8500):
   k=r.integers(n)
   hz=np.exp(r.uniform(np.log(360),np.log(4850)))
   dt=9/hz+r.uniform(.002,.019)
   a=t[:int(rate*dt*5)]
   env=(1-np.exp(-1700*a))*np.exp(-a/dt)
   tone=np.sin(2*np.pi*hz*a*(1+.063*a/dt))
   sound[(np.arange(len(a))+k)%n]+=env*tone*r.uniform(.034,.19)
  sound*=1+.12*mod(15)+.035*mod(62)
 data=np.tanh(.195*sound/np.std(sound)).astype('<f4')
 subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(rate),'-ac','1','-i','pipe:0','-codec:a','libmp3lame','-b:a','96k',str(out/(name+'.mp3'))],input=data.tobytes(),check=True)

# Short, unpitched entry splash followed by isolated falling drops.
from scipy.io import wavfile
splash=(.48*band(250,1300)+.22*band(1000,9000))*np.exp(-t*22)*(1-np.exp(-600*t))
for i in range(74):
 a=t-r.uniform(.002,.26)**1.26
 b=np.maximum(0,a)
 hz=r.uniform(450,3600)
 splash+=.11*np.sin(2*np.pi*hz*b*(1+2*b))*np.exp(-b*78)
wavfile.write(out/'wade.wav',rate,(np.clip(splash[:12800],-1,1)*24000).astype('int16'))
