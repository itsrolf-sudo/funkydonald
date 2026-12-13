# Bake a 2x2 PBR atlas from analytic patterns and multiscale noise.
import numpy as np
from PIL import Image
from scipy.ndimage import zoom, gaussian_filter
N=768; rng=np.random.default_rng(212)
y,x=np.mgrid[:N,:N].astype(float)/N
def noise(s):
 return zoom(rng.standard_normal((N//s,)*2),N/(N//s),mode='grid-wrap')
out=[np.zeros((2*N,2*N,3),dtype='uint8') for _ in range(2)]
def patch(i,tone,h,r):
 dy,dx=np.gradient(gaussian_filter(h,.68))
 scale=127/np.sqrt(1+dx**2+dy**2)
 for base,data in zip(out,[np.dstack([tone,tone,tone]),np.dstack([128-scale*dx,128+scale*dy,r*255])]):
  base[(i//2)*N:(i//2+1)*N,(i%2)*N:(i%2+1)*N]=np.clip(data,0,255)
t=np.pi*2
grain=noise(1)
# Chased leaf and scroll motifs
u=x*6*t;v=y*6*t
A=np.cos(u+.82*np.sin(v));B=np.cos(v+.89*np.sin(u))
vine=np.exp(-45*(A+B-.21)**2)+.7*np.exp(-130*(A+B+.13)**2)
flower=np.cos(3*u)*np.cos(3*v)*np.maximum(0,A*B)**2
patch(0,250-32*vine+grain*4,-1.17*vine+.38*flower+.055*grain,.246+.065*vine+.015*grain)
m=np.cos(u+.5*np.sin(v))+np.cos(v+.7*np.sin(u))
jac=np.exp(-63*(m-.54)**2)+np.maximum(0,m-.9)
patch(1,212+19*jac+grain*12+noise(27)*5,.21*jac+.15*grain,.864+grain*.035)
w=noise(53)+noise(13)*.41+noise(4)*.23+grain*.135
pits=np.clip(-noise(3)-1.53,0,1)
cracks=np.exp(-280*(w*.17+x-.46)**2)*np.clip(1-abs(y-.37)*5,0,1)
h=1.33*w-1.7*pits-2.48*cracks
patch(2,223+13*w+grain*9-39*pits-88*cracks,h,.77+.042*w)
patch(3,244+grain*9,grain*.19,.8+grain*.02)
for a,n in zip(out,['royal-color','royal-surface']): Image.fromarray(a).save('dist/assets/'+n+'.webp',quality=90)
