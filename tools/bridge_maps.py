"""Bake weathered limestone with pitted relief and lichen. Run from repo root."""
from PIL import Image
from scipy.ndimage import zoom,gaussian_filter
import numpy as np
r=np.random.default_rng(875)
def field(n):
 a=zoom(r.normal(size=(n,n)),1024/n,mode='grid-wrap',grid_mode=True)
 return a
def bake(data,file):
 Image.fromarray(np.clip(data,0,255).astype('uint8')).save('dist/assets/'+file+'.webp',quality=87)
rock=sum(field(2**i)*.80**(i-3) for i in range(3,11))
grain=field(1024)
cracks=np.exp(-np.abs(field(6)+.16*rock+.02*grain)*29)
lichen=np.clip((field(6)+.42*rock+grain*.32-1.34)*1.4,0,1)
pit=np.clip(-field(256)-1.14,0,2)
tone=193+rock*17+grain*10-pit*38-41*cracks
bake(np.stack([tone+9,tone+2,tone-6],2)*(1-lichen[:,:,None]*[.56,.43,.73]),'limestone')
dy,dx=np.gradient(gaussian_filter(rock*1.5+grain*.25-1.8*pit-cracks*2,.8,mode='wrap'))
f=127/np.sqrt(1+dx*dx+dy*dy)
bake(np.stack([128-dx*f,128+dy*f,205+lichen*31+grain*6],2),'limestone-n')
