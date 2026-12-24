"""Bake the estate and capital lighting grids after editing the buildings.
Requires Node, NumPy and SciPy. Run from the root of the game repository.
"""
import gzip
import subprocess
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter as blur, map_coordinates, shift

occupancy = subprocess.check_output(["node","tools/residence-probes.mjs"])
volumes = np.frombuffer(occupancy, np.uint8).reshape((2,24,112,160))
y,z,x = np.ogrid[0:24,0:112,0:160]
x,z,y = ((x+.5)*.3-24).astype('f'), ((z+.5)/3.5-16).astype('f'), ((y+.5)*.25-.25).astype('f')
output=[]
for i, solid in enumerate(volumes):
    dc=i==0
    shape=solid.shape
    def array(): return np.zeros(shape,dtype='f')
    mask=(solid&1).astype('f')
    emissive=((solid>>1)&1).astype('f')
    amber=((solid>>2)&1).astype('f')
    pearl=((solid>>3)&1).astype('f')
    reach=array()
    # Multiscale hemispherical occlusion around static furnishings and columns.
    near=blur(mask,1.12)
    bounce=blur(mask,3.78)
    # Retain a narrow band at contact points and a broad penumbra around
    # capitals, cornices and casework. No screen-space depth pass.
    contact=blur(mask,.63)
    # Trace low and high rays into the upper hemisphere. The largest
    # hit on each path counts once even along the length of a cornice.
    upper=array()
    for j in range(10):
        angle=j*np.pi*.2
        vector=np.array([.434 if j%2 else .825,np.cos(angle),np.sin(angle)])
        hit=array()
        for dist,source,weight in [(1.12,contact,1.),(2.3,near,.87),(5.4,bounce,.69)]:
            hit=np.maximum(hit,shift(source,-vector*dist,order=1,mode='constant')*weight)
        upper+=hit*.1
    ao=np.clip(1.103-contact*.447-near*.716-bounce*.486-upper*.396,.115,1)
    # The baked point-light volume used to allow a fixture to illuminate
    # the next room through an intact wall. Trace to the nearest point on
    # the emitting rectangle. Use a slightly wider blocker for penumbrae.
    blocker = blur(mask, .58)
    warm,sky,key=array(),array(),array()
    def transmit(a,b,c,irradiance,extent=.26,w=0,h=0):
        source = np.nonzero(irradiance > .001)
        sy,sz,sx = [axis.astype('f') for axis in source]
        dx = (a+24)/.3-.5-sx
        dy = (b+.25)*4-.5-sy
        dz = (c+16)*3.5-.5-sz
        if w:
            dx -= np.clip(dx,-w*1.39,w*1.39)
            dy -= np.clip(dy,-h*1.72,h*1.72)
        distance = np.maximum(.001,np.sqrt((dx*.3)**2+(dy*.25)**2+(dz/3.5)**2))
        # Exclude the receiving surface and the fixture itself. Sample
        # near and far occluders with the same physical spacing.
        shade=np.zeros_like(distance)
        for depth in np.arange(.39, distance.max(initial=0)-extent, .325):
            active = np.flatnonzero(distance > depth+extent)
            t = depth/distance[active]
            pos = [(p[active]+d[active]*t) for p,d in ((sy,dy),(sz,dz),(sx,dx))]
            overlap = map_coordinates(blocker,pos,order=1,mode='nearest')
            shade[active] = np.maximum(shade[active],overlap)
        # Broad sky and light scattered through the room soften the cut.
        irradiance[source] *= 1.-(.74 if w else .87)*np.minimum(1.,shade*1.31)
        return irradiance
    def lamp(a,b,c,scale=1,radius=1):
        # Soft finite-area fixtures. Diffusion below adds indirect spill.
        d=((x-a)**2+(y-b)**2+(z-c)**2)/(radius*radius)
        warm[:]+=transmit(a,b,c,scale*np.maximum(1/(1+d)-.044,0),max(.23,radius*.35))
    def window(a,b,c,w,h,daylight=1,casts=True):
        # Irradiance of a tall area source and a fenestration mask sheared
        # along the game's fixed directional sun through the room.
        distance=np.maximum(abs(z-c)-.22,0)
        length=(x-a)**2+.9*(y-b)**2+.45*distance**2
        sky[:]+=transmit(a,b,c,daylight*np.maximum(0,1/(1+.22*length)-.14),.43,w,h)
        if not casts: return
        depth=z-c
        sx=x+.294*depth-a
        sy=y+.261*depth-b
        edge=np.clip((w*.5-abs(sx))*6+.5,0,1)*np.clip((h*.5-abs(sy))*6+.5,0,1)
        sash=np.minimum(abs(sy-h/6),abs(sy+h/6))
        bars=(.29+.71*np.clip(abs(sx)*6.5,0,1))*(.39+.61*np.clip(sash*6.,0,1))
        # The two entry arches in Palm Beach have curved fanlights.
        if not dc and abs(a)<6:
            crown=((sx/(w*.5))**2+(np.maximum(0,sy-h*.148)/(h*.352))**2)
            edge*=np.clip((1.11-crown)*5.6,0,1)
        beam=edge*bars*np.clip(depth*3,0,1)*np.clip(1-depth*.089,0,1)
        reach[:]=np.where(beam>key,depth,reach)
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
            # Recessed lights graze the inner shafts of the colonnade.
            for side in [-1,1]:
                for a in [2.65,5.1]:
                    lamp(sign*a,.48,side*10.01,.48,.84)
            lamp(sign*1.95,2.4,.68,.79,1.14)
            for u in [4.9,10.3,14.5]:lamp(sign*u,2.74,2.5,.72,1.26)
        # Bounce from the Office cove and the side entrances of Cross Hall.
        lamp(0,3.75,-3.67,.87,2.04)
        # The recessed cove above the desk returns diffuse light.
        radius=np.hypot(x*.847,z+4.04)
        warm+=.79*np.exp(-((radius-4.04)/.81)**2-((y-3.99)/.57)**2)
        for a in [-13.5,-8.5,8.5,13.5]:
            lamp(a,3.29,.29,.57,1.03)
        for a in [-6.8,6.8]:
            lamp(a,3.11,8.18,.54,1.27)
        for side in (-1,1):
            sky[:]+=transmit(side*15.86,1.87,2.5,
                np.maximum(0,1.3/(1+.31*((x-side*15.86)**2+(y-1.87)**2+(z-2.5)**2))-.16))
            lamp(side*3.86,3.74,-4.51,.43,1.05)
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
            lamp(2.71*sign,2.38,11.52,.45,.92)
            # Brass fixtures set into the portal and the flanking arches.
            lamp(4.52*sign,3.52,10.36,.58,1.36)
            for a in [8.5,12.5,16.3,19.5]:lamp(sign*a,.65,-12.37,.47,.99)
            lamp(-17.5+sign*2.4,1.43,-10.68,.64,.83)
        window(0,2,12,3.2,3.82,1.37,False)
        # Bright poolside light through the tall east windows.
        for c in (-8.,0.,8.):
            sky+=transmit(20.83,2.41,c,1.48*np.maximum(0.,
                1./(1.+.144*(x-20.83)**2+.21*(y-2.41)**2+.18*(z-c)**2)-.116))
        for a in (-5.96,5.96):
            warm+=.39*np.exp(-((x-a)/.88)**2-((y-4.55)/.6)**2-(z/11.86)**8)
    # March sunlight back toward the glazing at bake time. This lets the
    # small furniture and jambs cast filtered shadows within the lit bays.
    # Diffuse bounced light around occupied lamp voxels. The larger lobes
    # above account for the broad chandeliers, not each small pendant.
    warm+=.84*blur(emissive,1.74)+2.4*blur(emissive,3.24)
    shadow=array()
    for step in range(1,37):
        sample=shift(mask,(-.261*step/(3.5*.25),step,-.294*step/(3.5*.30)),order=1,mode="constant")
        # Only geometry before the active pane can shade this sample.
        # Otherwise the solid exterior shell cancels the entire beam.
        visibility=np.clip((reach-step/3.5-.46)*4,0,1)
        shadow=np.maximum(shadow,sample*visibility*(1-step*.009))
    key*=np.maximum(.105,1.-blur(shadow,.52))
    # A second, broader wash along sunlit jambs and floor patches.
    sky+=.085*blur(key,2.5)
    warm+=.34*blur(key*near,2.16)
    # Exchange diffuse energy between surfaces and the air cells that
    # see them. Prevent travel through partitions at each transport step.
    def spread(flux):
        irradiance=flux
        for _ in range(4):
            irradiance=blur(irradiance,.86)*(.99-.64*mask)
        return irradiance
    incident=sky+1.46*key
    reflected=spread(incident*(.79*pearl+.28*amber))
    sky+=1.4*reflected+.68*spread(reflected*pearl)
    # Keep bounced daylight in the sky channel so it fades at dusk.
    lamps=warm*(.48*amber+.73*pearl)+.32*emissive
    first=spread(lamps)
    warm+=1.48*first+.64*spread(first*(amber+pearl))
    # Slightly open the midtones on dressed stone. Keep deep cavities
    # under casework dark where a sharp contact meets a larger occluder.
    ao=np.clip(ao+.134*(1-ao)*ao-.106*near*contact,.108,1.)
    # Fill free space by propagating illumination between probes. Walls,
    # furniture and floors stop the diffusion. Store HDR warm and cool light
    # with a square-root encoding and quantise for compressed transfer.
    def diffuse(light):
        indirect=light.copy()
        for _ in range(6):
            indirect=.24*light+.76*blur(indirect*(1-mask*.77),1.8)
        flux=(indirect*.46+.54*light)*.82
        # Preserve falloff around chandeliers in the 8-bit grid.
        return np.sqrt(np.minimum(.62,flux)+.38*(-np.expm1(-np.maximum(0,flux-.62)/.38)))
    packed=np.stack([ao,diffuse(warm),diffuse(sky),blur(key,.48)],axis=-1)
    output.append(np.uint8(np.round(np.clip(packed,0,1)*63)*4+3))
payload=gzip.compress(np.array(output).tobytes(),compresslevel=8,mtime=0)
Path("dist/assets/residences.bin.gz").write_bytes(payload)
print('Baked probe bytes',len(payload))
