"""Bake a metrically aligned garden floor and lighting map.
Run from repository root with Node, Python, NumPy, SciPy, Pillow and basisu.
The top half is Washington. RGB is sRGB, alpha is evening irradiance.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess,json
import numpy as np
from scipy import ndimage
from PIL import Image

plans=json.loads(subprocess.check_output(['node','--input-type=module','-e',
 'import {gardenPlan} from "./src/gardenPlan.js";console.log(JSON.stringify([gardenPlan(true),gardenPlan(false)]))']))
n=1280
rng=np.random.default_rng(1891)
def bake(dc,p):
    scale=n/72
    z,x=np.indices((n,n),dtype='f')+.5
    z=z/scale+(-46 if dc else -33)
    x=x/scale-36
    def noise(size):
        return ndimage.zoom(rng.normal(size=(size,size)).astype('f'),n/size,order=1)
    def inside(x,z,rx,rz=None):
        rz=rz if rz is not None else rx
        i=round((x+36)*scale)
        j=round((z+(46 if dc else 33))*scale)
        a=int(rx*scale)+2
        b=int(rz*scale)+2
        return np.s_[max(0,j-b):j+b,max(0,i-a):i+a]
    def narrow(u,b):
        return np.clip(1-abs((u+.5)%1-.5)/b,0,1)
    def rounded(dx,dz,w,d,r):
        m=abs(dx)-w/2+r
        k=abs(dz)-d/2+r
        return np.maximum(np.maximum(m,k).clip(max=0),-max(w,d))+np.hypot(m.clip(min=0),k.clip(min=0))-r
    def color(a):
        return np.array(a,dtype='f')
    # Alternating reel-mower passes and irregular, fine blades.
    rows=np.tanh(4.2*np.sin((x+z*.23)*1.53))
    rows+=.47*np.tanh(3.9*np.cos((z-x*.23)*1.47))
    grit=noise(n)
    pebbles=noise(191)
    patches=noise(22)
    shade=1+.058*rows+.04*pebbles+.066*patches+.07*grit
    floor=shade[...,None]*color([96,133,51] if dc else [94,134,55])
    # Hand-set, alternating sizes of limestone with a dark running border.
    light=x*0
    ao=x*0+1
    brick=z/.47
    a=x/.78+.5*(np.floor(brick)%2)
    tint=rng.normal(size=(201,201)).astype('f')[np.floor(a).astype(int),np.floor(brick).astype(int)]
    limestone=1+.036*tint-.161*(narrow(a,.063)+narrow(brick,.094))+.018*grit+.025*pebbles+.026*patches
    # Dark water gathers in open joints. Rolled stone edges catch the sky.
    recess=np.maximum(narrow(a,.135),narrow(brick,.198))
    limestone+=.038*np.exp(-((recess-.37)*6)**2)-.042*recess*np.maximum(0,.36+grit*.69)
    for k,cx,cz,w,d,r in p['paths']:
        s=inside(cx,cz,w*.5+.5,d*.5+.5)
        dx=x[s]-cx
        dz=z[s]-cz
        e=rounded(dx,dz,w,d,r)
        if k=='ring':e=abs(e)-.85
        tone=limestone[s]
        tile=[201,189,162] if dc else [225,194,157]
        if k=='drive':
            tile=[126,116,108]
            tone=tone-.068*narrow(x[s]*2.55+z[s]*.35,.115)
        if k=='sand':
            tile=[215,177,126]
        if k=='terrace':
            tile=[232,207,169]
        if k in ('round','compass'):
            theta=np.arctan2(dz,dx)/(2*np.pi)
            radius=np.hypot(dx,dz)
            # Match the close-range normal field in gardenMaterials.js.
            ring=radius*2.4
            row=np.floor(ring)
            blocks=8+4*row
            sector=theta*blocks+row*.5
            slab=(np.floor(sector)*.635237+row*.239147)%1-.5
            joint=narrow(ring,.106)+narrow(sector,.088)
            tone=1+.029*pebbles[s]+.021*grit[s]-.168*joint+.095*slab
            # Set a darker course of contrasting radial voussoirs.
            band=np.clip(1-abs(radius-r+.56)*6,0,1)
            tone-=band*(.09+.14*(np.floor(sector)%2))
            tone-=.20*(narrow(radius/(r-.47),.027)+narrow(radius/(r-.66),.02))
            if k=='compass':
                rays=np.abs(((theta+.0625)% .125)*16-1)
                star=(1-rays*.77)*(.94-.33*(np.rint(theta*8)%2))
                tone-=.49*(radius/r<star)
                tone+=.23*(radius/r<star)*(np.sin(theta*np.pi*16)>0)
                tone+=.28*(radius/r<.11)
        rim=np.clip(1-abs(e+.22)*11,0,1)
        patch=tone[...,None]*color(tile)
        patch-=rim[...,None]*color([46,56,64] if dc else [60,89,91])
        patch+=np.clip(1-abs(e+.092)*10,0,1)[...,None]*8
        weight=np.clip(.5-e*scale,0,1)[...,None]
        floor[s]+=weight*(patch-floor[s])
    def shadow(cx,cz,w,d,f,offset=0):
        s=inside(cx,cz,w*2.2,d*2.2)
        u=(x[s]-cx)/w
        v=(z[s]-cz)/d
        ao[s]*=1-np.exp(-(u*u+v*v)*1.66)*f
    # Parked limousines face +X in Washington and +Z at the resort. Use
    # their local axes so the tyre contact follows the tread in limousine.js.
    def axes(across,along):
        return (along,-across) if dc else (across,along)
    for cx,cz in ([(-13,15.2),(11,15.2)] if dc else [(-4.2,21.6),(4.2,21.6)]):
        s=inside(cx,cz,4.4)
        u,v=axes(x[s]-cx,z[s]-cz)
        # A soft rounded oval below the chassis, independent of sun direction.
        ao[s]*=1-.49*np.exp(-((u/1.06)**4+(v/2.73)**4))
        for axle in (-1.815,1.815):
            for tread in (-.871,.871):
                dx,dz=axes(tread,axle)
                shadow(cx+dx,cz+dz,*((.51,.35) if dc else (.35,.51)),.34)
                shadow(cx+dx,cz+dz,.18,.18,.51)
    def glow(cx,cz,w,strength):
        s=inside(cx,cz,w*2.55)
        dist=((x[s]-cx)**2+(z[s]-cz)**2)/w**2
        light[s]+=strength*np.maximum(0,np.exp(-1.42*dist)*.61+.4/(1+dist)-.061)
    for cx,cz,w,d,flowers,h in p['beds']:
        s=inside(cx,cz,w/2+1.7,d/2+1.7)
        e=rounded(x[s]-cx,z[s]-cz,w,d,min(.38,min(w,d)*.42))
        ao[s]*=1-.33*np.exp(-np.maximum(e,0)*4)
        soil=(1+.091*grit[s]+.073*pebbles[s])[...,None]*color([100,77,46])
        kerb=np.clip(1-abs(e+.026)*9,0,1)[...,None]
        patch=soil+kerb*color([118,133,135])
        floor[s]+=np.clip(.5-(e-.057)*scale,0,1)[...,None]*(patch-floor[s])
    for cx,cz,h in p['lanterns']:
        glow(cx,cz,1.25+h*.51,1.01)
        shadow(cx,cz,.54,.54,.46)
        shadow(cx,cz,.23,.23,.63)
    for cx,cz,f in p['uplights']:glow(cx,cz,1.65,f)
    for cx,cz,h,r in p['forms']:shadow(cx,cz,r*1.83,r*1.83,.41)
    for cx,cz,rad in p['springs']:
        s=inside(cx,cz,rad+1.8)
        edge=np.hypot(x[s]-cx,z[s]-cz)-rad
        ao[s]*=1-.49*np.exp(-abs(edge)*4.1)
        light[s]+=.62*np.exp(-abs(edge)*1.51)
        # A broken damp apron at the base of the fountain.
        wet=np.clip(.57+.16*pebbles[s]+.08*grit[s],0,1)*np.exp(-abs(edge-.14)*2.3)
        floor[s]*=1-wet[...,None]*color([.19,.153,.101])
    for cx,cz,*_ in p['trees']:
        shadow(cx,cz,3.11,3.11,.31)
        glow(cx,cz,2.15,.94)
    for cx,cz in p['palms']:shadow(cx,cz,1.64,1.64,.28)
    # Broken skylight below each crown. Long direct shadows use the sun's
    # actual cascades, while these short shadows persist under overcast skies.
    for cx,cz,*_ in p['trees']+p['palms']:
        s=inside(cx,cz,5.)
        u=x[s]-cx+.39
        v=z[s]-cz-1.18
        pattern=.19+.12*np.sin(u*7+patches[s]*9)*np.cos(v*4)+.094*pebbles[s]
        ao[s]*=1-np.exp(-.208*(u*u+.8*v*v))*np.maximum(0,pattern)
    for cx,cz,angle in p['benches']:shadow(cx,cz,*((.67,1.68) if abs(np.sin(angle))>.1 else (1.68,.67)),.36)
    for cx,cz,*_ in p['pots']:
        shadow(cx,cz,.87,.87,.57)
        glow(cx,cz,1.28,.83)
    # Soft ground contact along the exterior and under portico columns.
    w,d=(32,18) if dc else (42,24)
    outside=rounded(x,z,w,d,.12)
    ao*=1-.51*np.exp(-np.maximum(outside,0)*2.47)
    for side in [-1,1]:
        if dc:
            for j in range(3):
                a=(j+.5)*2.48/5.
                for u,v in [(1.15+2.3*j,12.19),(5.81*np.sin(a),-9-5.81*np.cos(a))]:
                    shadow(side*u,v,.69,.69,.53)
                    glow(side*u,v,1.43,.55)
            # The loggia intercepts skylight on the rear walk.
            ao*=1-.21*np.exp(-((np.hypot(x,z+9)-5.42)/1.27)**2)*(z<-9)*(x*side>=0)
        else:
            for val in (1.65,4.95):shadow(val*side,14.5,.66,.66,.48)
        for a in ([1.9,4.8,9.6,14.4] if dc else [2.25,4.3,8.28,17.46]):
            for k in [-1,1]:glow(side*a,k*d/2,2.42,.66)
    return np.uint8(np.clip(np.dstack((floor*ao[...,None],38+217*light)),0,255))

out=Image.fromarray(np.vstack([bake(i==0,p) for i,p in enumerate(plans)]))
target=Path('dist/assets')
with TemporaryDirectory() as f:
    src=Path(f)/'floor.png'
    out.save(src)
    subprocess.run(['basisu','-file',str(src),'-ktx2','-q','225','-comp_level','1','-mipmap',
        '-output_file',str(target/'parterres.ktx2')],check=True)
out.save(target/'parterres-lite.webp',quality=90,exact=True)
