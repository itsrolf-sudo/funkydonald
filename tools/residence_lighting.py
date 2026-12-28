"""Bake the estate and capital lighting grids after editing the buildings.
Requires Node, NumPy and SciPy. Run from the root of the game repository.
"""
import gzip
import subprocess
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter as blur, map_coordinates, shift

occupancy = subprocess.check_output(["node","tools/residence-probes.mjs"])
count=2*24*112*160
volumes=np.frombuffer(occupancy,np.uint8,count=count).reshape(2,24,112,160)
size=666*954
depths=np.frombuffer(occupancy,np.uint8,count=4*size,offset=count).reshape(2,2,666,954)
light_maps=np.frombuffer(occupancy,np.dtype([('position','<f4',(3,)),('height','u1',(666,954))]),
                         offset=count+4*size)
assert len(light_maps)==29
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
    # Contact under an overhanging cornice or chair back should be
    # shorter and stronger than the broad penumbra on the ground.
    overhead=shift(contact,(-1.08,0,0),order=1,mode="constant")
    foot=near*overhead*(.55+.45*np.exp(-np.maximum(y,0.)*4))
    ao=np.clip(1.096-contact*.403-near*.736-bounce*.465-upper*.408-.212*foot,.104,1)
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
    apertures=[]
    # Rotate the projected ray into the local frame of the five tangent
    # sashes in the Oval Office. The sun vector stays fixed in world space.
    def pane(X,Y,Z,a,b,c,yaw):
        cs,sn=np.cos(yaw),np.sin(yaw)
        depth=((Z-c)*cs+(X-a)*sn)/(cs-.294*sn)
        return (X-a+.294*depth)/cs,Y-b+.261*depth,depth
    def window(a,b,c,w,h,daylight=1,casts=True,yaw=0):
        # Irradiance of a tall area source and a fenestration mask sheared
        # along the game's fixed directional sun through the room.
        distance=np.maximum(abs(z-c)-.22,0)
        length=(x-a)**2+.9*(y-b)**2+.45*distance**2
        sky[:]+=transmit(a,b,c,daylight*np.maximum(0,1/(1+.22*length)-.14),.43,w,h)
        if not casts: return
        apertures.append((a,b,c,w,h,yaw))
        sx,sy,depth=pane(x,y,z,a,b,c,yaw)
        edge=np.clip((w*.5-abs(sx))*6+.5,0,1)*np.clip((h*.5-abs(sy))*6+.5,0,1)
        sash=np.minimum(abs(sy-h/6),abs(sy+h/6))
        bars=(.29+.71*np.clip(abs(sx)*6.5,0,1))*(.39+.61*np.clip(sash*6.,0,1))
        if dc and abs(a)<5:
            # Three lights across and five high, cropped by the swags.
            bars=(.47+.53*np.clip(abs(abs(sx)-.308)*8.,0,1))*(.55+.45*np.clip(abs((sy+.36)%.706-.353)*7.,0,1))
            edge*=np.clip((1.14+.26*sx*sx-sy)*6.,0,1)
        # The two entry arches in Palm Beach have curved fanlights.
        if not dc and abs(a)<6:
            crown=((sx/(w*.5))**2+(np.maximum(0,sy-h*.148)/(h*.352))**2)
            edge*=np.clip((1.11-crown)*5.6,0,1)
        beam=edge*bars*np.clip(depth*3,0,1)*np.clip(1-depth*.066,0,1)
        reach[:]=np.where(beam>key,depth,reach)
        key[:]=np.maximum(key,beam)
    if dc:
        for a in [-10,0,10]: lamp(a,3.55,2.5,.74,1.38)
        for a in [6.7,8.7,11.3,13.3]: lamp(a,1.9,4.45,.52,.79)
        for angle in np.arange(-2,3)*.392:
            window(-5.83*np.sin(angle),2.204,-2.76-5.71*np.cos(angle),1.81,3.50,.698,yaw=angle)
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
    # Approximate a finite emitter by filtering distant occluders
    # more than near ones. This preserves the sharp foot of a table leg
    # and casts a wider penumbra from a high rail or chandelier.
    shadow=array()
    filters=[mask,blur(mask,.51),blur(mask,.89)]
    for step in range(1,37):
        sample=shift(filters[0 if step<=3 else 1 if step<11 else 2],(-.261*step/(3.5*.25),step,-.294*step/(3.5*.30)),order=1,mode="constant")
        # Only geometry before the active pane can shade this sample.
        # Otherwise the solid exterior shell cancels the entire beam.
        visibility=np.clip((reach-step/3.5-.46)*4,0,1)
        shadow=np.maximum(shadow,sample*visibility*(1-step*.009))
    key*=np.maximum(.087,1.-blur(shadow,.414))
    # Long inclined light ribbons on the floor feed the lower hemisphere.
    # Restrict this return to the floor's immediate neighbourhood to avoid
    # brightening the upper trim when the sun strikes a cupboard.
    sun_floor=key*np.exp(-np.square((y-.097)/.305))
    sky+=.153*blur(sun_floor,(3.05,1.4,1.4))
    key+=.167*blur(sun_floor,(1.35,1.89,1.89))
    # Local coves and grazing uplights. Integrate these sources here to
    # avoid runtime light lists. The low plinth lights stay warm at dusk.
    def lobe(a,b,c,rx,ry,rz):
        return np.exp(-(((x-a)/rx)**2+((y-b)/ry)**2+((z-c)/rz)**2))
    if dc:
        for side in [-1,1]:
            # The six straight Ionic shafts and the six that follow
            # the curved balcony have different footprints.
            for j in range(3):
                a=(j+.5)*2.48/5.
                warm+=.52*lobe(side*(1.15+2.3*j),.45,12.19,.54,2.98,.86)
                warm+=.47*lobe(side*5.81*np.sin(a),.57,-9-5.81*np.cos(a),.65,2.95,.69)
            for u in (8.,12.7):
                warm+=.24*lobe(side*u,.58,9.34,.89,2.16,.86)
            # Soft raking light on the East Room mirrors and the
            # opposite side of the Cross Hall gallery.
            # Light on the west and east shutter returns falls off quickly
            # along the recessed bays around the office seating.
            warm+=.18*lobe(4.*side,1.37,-4.93,.72,.86,.76)
            warm+=.28*lobe(10.2,3.86,6.5+2.*side,5.6,.57,.64)
            warm+=.21*lobe(6.9*side,3.87,2.46,6.89,.53,.98)
        sky+=.26*lobe(0,3.79,-4.1,4.67,.82,3.22)
    else:
        for side in [-1,1]:
            for u in (2.95,6.24,10.7,17.41):
                warm+=.36*lobe(side*u,.94,-12.26,.86,2.47,.98)
            warm+=.48*lobe(side*6.43,4.41,0,.69,.73,10.7)
            # Linen shades wash the reception mural from either side.
            lamp(10.49+side*2.052,2.71,4.47,.68,.92)
            # Sky return on the pool arcade, gold on the ceiling.
            sky+=.16*lobe(20.1,2.63,side*5.7,2.35,2.36,6.99)
        # Cool, upward pool bounce through the east arcade at midday.
        sky+=.21*lobe(21.32,1.11,.16,1.56,1.31,6.47)
        warm+=.19*lobe(0,4.63,0,4.8,.65,10.56)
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
    # Average co-located surfaces at a gilt or timber junction. Do
    # not sum two albedos when trim touches the wall in the same cell.
    area=np.maximum(1.,pearl+amber)
    incident=sky+1.58*key
    reflected=spread(incident*(.834*pearl+.305*amber)/area)
    sky+=1.41*reflected+.76*spread(reflected*pearl)
    # Keep bounced daylight in the sky channel so it fades at dusk.
    lamps=warm*(.515*amber+.76*pearl)/area+.37*emissive
    first=spread(lamps)
    warm+=1.43*first+.69*spread(first*(amber+pearl)/area)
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
    packed=np.stack([ao,diffuse(warm),diffuse(sky),blur(key,.391)],axis=-1)
    # The walkable surfaces get four higher-resolution quadrants within
    # this same 3D texture. Keep one texel of shared gutter on either
    # side of both seams so bilinear samples match exactly. The first
    # twenty slices cover everything from shoes to cornices.
    def downsample(a):
        return a.reshape(222,3,318,3).mean(axis=(1,3))
    width,depth=(32,18) if dc else (42,24)
    zz,xx=np.ogrid[:666,:954]
    X=((xx+.5-477)*width/948).astype("f")
    Z=((zz+.5-333)*depth/660).astype("f")
    ceiling,hit=depths[i].astype("f")*.02
    # Occlusion beneath tables spreads further than the shadow at the
    # foot of a cabinet. Use the nearest surface once per height band.
    support=downsample(ceiling<.31)
    foot=blur(support,.565)
    broad=blur(downsample(ceiling<1.26),2.08)
    lower=blur(downsample(ceiling<.65),1.15)
    cast=np.zeros_like(hit)
    for a,b,c,w,h,yaw in apertures:
        u,v,distance=pane(X,.04,Z,a,b,c,yaw)
        aperture=(np.abs(u)<w*.5)&(np.abs(v)<h*.5)&(distance>.06)
        if not dc and abs(a)<6:
            aperture&=(u/(w*.5))**2+(np.maximum(0,v-h*.148)/(h*.352))**2<1.
        # Project the vertical meeting rail, transoms and jambs onto
        # the actual floor. Keep obstructions only up to this window.
        sash=(abs(u)<.049)|(abs(abs(v)-h/6)<.04)
        if dc and abs(a)<5:
            sash=(abs(abs(u)-.308)<.035)|(abs((v+.36)%.706-.353)<.038)
            aperture &= v<1.14+.26*u*u
        elif not dc and abs(a)<6:
            # Ribbed fanlights cast a radial pattern near the arch head.
            rise=v-.148*h
            radius=np.hypot(u,rise)
            spokes=abs(np.sin(8*np.arctan2(rise,u)))*radius
            sash=(rise>0)&((spokes<.19)|(abs(radius-.88)<.046))
        blocked=hit<(.04+.261*(distance-.39))
        energy=np.maximum(0.,1.-distance*.042)*aperture*(1.-.84*sash)
        cast=np.maximum(cast,energy*(1.-.955*blocked))
    direct=downsample(cast)
    direct=.73*blur(direct,.435)+.27*blur(direct,1.35)
    # Use the same irradiance as the surrounding probes, with a little
    # return near the edges of a bright patch of floor.
    zz,xx=np.mgrid[:222,:318]
    grid=np.array([(zz+.5-111)*depth/220*3.5+55.5,(xx+.5-159)*width/316/.3+79.5])
    floor=np.stack([map_coordinates(channel,grid,order=1,mode='nearest')
                    for channel in np.moveaxis(packed[1]*.67+packed[2]*.33,-1,0)],-1)
    floor[...,0]=np.clip(.29+.715*floor[...,0]-.397*foot-.173*lower-.183*broad,.093,1.)
    # Project each finite chandelier onto the furniture. Filter over
    # three height bands to widen the penumbra with blocker distance.
    # Falloff combines inverse-square attenuation and incident cosine.
    incident,transmitted=np.zeros_like(direct),np.zeros_like(direct)
    for (a,b,c),height in (light_maps[:14] if dc else light_maps[14:]):
        r2=(X[:,1::3]-a)**2+(Z[1::3,:]-c)**2
        brightness=np.maximum(0.,(1+r2/(b*b))**-1.5-.185)
        umbra=np.zeros_like(direct)
        for lo,hi,sigma in [(0,19,.56),(19,50,1.41),(50,255,3.16)]:
            umbra+=blur(downsample((height>=lo)&(height<hi)),sigma)
        incident+=brightness
        transmitted+=brightness*np.maximum(.035,1.-umbra)
    clear=transmitted/np.maximum(.042,incident)
    focus=blur(transmitted,1.41)
    # Keep occluded patches lit by the indirect component only. Return
    # chandelier spill to the stone beyond the hard edge of the pool.
    floor[...,1]=floor[...,1]*(1.-.14*lower)*np.sqrt(1.-np.minimum(1.,incident*2.48)*.68*(1.-clear))
    floor[...,1]+=.174*focus+.036*blur(focus,5.)
    floor[...,0]*=1.-.132*np.minimum(1.,incident*2.48)*(1.-clear)
    floor[...,2]=floor[...,2]*(1.-.115*broad)+.087*blur(direct,2.6)
    floor[...,3]=direct
    # Keep 25 cm spacing for the player and furniture. Combine upper
    # diffuse samples only in the band above the highest room cornice.
    layers=packed[1:21].copy()
    layers[-1]=packed[20]*.59+packed[21]*.27+packed[22]*.14
    tiles=np.stack([floor[a:a+112,b:b+160] for a in [0,110] for b in [0,158]])
    combined=np.concatenate([layers,tiles])
    output.append(np.uint8(np.round(np.clip(combined,0,1)*63)*4+3))
payload=gzip.compress(np.array(output).tobytes(),compresslevel=8,mtime=0)
Path("dist/assets/residences.bin.gz").write_bytes(payload)
print('Baked probe bytes',len(payload))
