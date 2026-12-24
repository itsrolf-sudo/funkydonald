"""Bake the estate and capital lighting grids after editing the buildings.
Requires Node, NumPy and SciPy. Run from the root of the game repository.
"""
import gzip
import subprocess
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter as blur

occupancy = subprocess.check_output(["node","tools/residence-probes.mjs"])
volumes = np.frombuffer(occupancy, np.uint8).reshape((2,24,112,160))
y,z,x = np.ogrid[0:24,0:112,0:160]
x,z,y = ((x+.5)*.3-24).astype('f'), ((z+.5)/3.5-16).astype('f'), ((y+.5)*.25-.25).astype('f')
output=[]
for i, solid in enumerate(volumes):
    dc=i==0
    shape=solid.shape
    def array(): return np.zeros(shape,dtype='f')
    mask=solid.astype('f')
    # Multiscale hemispherical occlusion around static furnishings and columns.
    near=blur(mask,1.12)
    bounce=blur(mask,3.78)
    # Retain a narrow band at contact points and a broad penumbra around
    # capitals, cornices and casework. No screen-space depth pass.
    contact=blur(mask,.63)
    ao=np.clip(1.105-contact*.415-near*.94-bounce*.655,.12,1)
    warm,sky,key=array(),array(),array()
    def lamp(a,b,c,scale=1,radius=1):
        # Soft finite-area fixtures. Diffusion below adds indirect spill.
        d=((x-a)**2+(y-b)**2+(z-c)**2)/(radius*radius)
        warm[:]+=scale*np.maximum(1/(1+d)-.044,0)
    def window(a,b,c,w,h,daylight=1,casts=True):
        # Irradiance of a tall area source and a fenestration mask sheared
        # along the game's fixed directional sun through the room.
        distance=np.maximum(abs(z-c)-.22,0)
        length=(x-a)**2+.9*(y-b)**2+.45*distance**2
        sky[:]+=daylight*np.maximum(0,(1/(1+.22*length)-.14))
        if not casts: return
        depth=z-c
        sx=x+.294*depth-a
        sy=y+.261*depth-b
        edge=np.clip((w*.5-abs(sx))*6+.5,0,1)*np.clip((h*.5-abs(sy))*6+.5,0,1)
        bars=(.37+.63*np.clip(abs(sx)*4.5,0,1))*(.46+.54*np.clip(abs(sy)*5.,0,1))
        beam=edge*bars*np.clip(depth*3,0,1)*np.clip(1-depth*.089,0,1)
        key[:]=np.maximum(key,beam)
    if dc:
        for a in [-10,0,10]: lamp(a,3.55,2.5,.74,1.38)
        for a in [6.7,8.7,11.3,13.3]: lamp(a,1.9,4.45,.52,.79)
        for a,c in [(0,-8.44),(-2.26,-8.08),(2.26,-8.08),(-4.1,-6.83),(4.1,-6.83)]:
            window(a,2.14,c,1.69,3.2,.62)
        for a in [-13.5,-8.5,8.5,13.5]:
            window(a,2.05,-8.72,1.52,2.45,.78)
        for a in [-13,-8,0,6,10,14]:
            window(a,2.1,8.75,1.53,2.89,.82,False)
        for a,c in [(-13.5,-4),(8.5,-5),(13.48,-3.84),(-13,6.5),(6.1,6.55),(10,6.55),(14,6.55),(0,6.59)]:
            lamp(a,3.37,c,.91,1.56)
        for sign in [-1,1]:
            lamp(sign*4,1.67,-4.93,1.08,1.07)
            lamp(sign*2.15,2.49,9.6,.82,.82)
            lamp(sign*1.95,2.4,.68,.79,1.14)
            for u in [4.9,10.3,14.5]:lamp(sign*u,2.74,2.5,.72,1.26)
        lamp(0,3.75,-3.67,.73,2.04)
    else:
        for c in [-5.2,0,5.2]:
            lamp(0,3.38,c,1.36,2.02)
        for sign in [-1,1]:
            for c in [-10.8,-5.4,-2.54,2.54,5.4,10.8]:
                lamp(sign*6.04,2.65,c,1.16,.87)
            for a in [10.5,17.5]:
                for c in [-8,0,8]:lamp(a*sign,4.25,c,1.02,2.02)
                window(a*sign,2.59,-11.61,2.7,2.51)
                window(a*sign,2.59,11.61,2.7,2.51,1.1,False)
            window(4.43*sign,1.74,-12,3.02,3.55,1.5)
            lamp(4.4*sign,2.6,-12.36,.78,1.34)
            lamp(2.12*sign,2.6,12.35,.72,1.15)
            lamp(-17.5+sign*2.4,1.43,-10.68,.64,.83)
        window(0,2,12,3.2,3.82,1.37,False)
    # March sunlight back toward the glazing at bake time. This lets the
    # small furniture and jambs cast filtered shadows within the lit bays.
    shadow=array()
    from scipy.ndimage import shift
    for step in range(1,25):
        sample=shift(mask,(-.261*step/(3.5*.25),step,-.294*step/(3.5*.30)),order=1,mode="constant")
        shadow=np.maximum(shadow, sample*(1-step*.024))
    key*=np.maximum(.17,1.-blur(shadow,.59))
    # Fill free space by propagating illumination between probes. Walls,
    # furniture and floors stop the diffusion. Store HDR warm and cool light
    # with a square-root encoding and quantise for compressed transfer.
    def diffuse(light):
        indirect=light.copy()
        for _ in range(6):
            indirect=.24*light+.76*blur(indirect*(1-mask*.77),1.8)
        return np.sqrt((indirect*.63+.37*light)*.79)
    packed=np.stack([ao,diffuse(warm),diffuse(sky),blur(key,.48)],axis=-1)
    output.append(np.uint8(np.round(np.clip(packed,0,1)*63)*4+3))
payload=gzip.compress(np.array(output).tobytes(),compresslevel=8,mtime=0)
Path("dist/assets/residences.bin.gz").write_bytes(payload)
print('Baked probe bytes',len(payload))
