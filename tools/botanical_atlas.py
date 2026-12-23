"""Build botanical.ktx2 and botanical-lite.webp from deterministic plant models.

Run from the repo root with NumPy, SciPy, Pillow and basisu. Coordinates are
in the plane of a branch, with the base centered at (0, 0) and y upward.
Each brush evaluates pigment, leaf relief and illumination in its own frame.
There are 15 cutouts and one opaque tile for sculpted boxwood.
"""
from math import pi, hypot, cos, sin, atan2, sqrt
from pathlib import Path
import random
import subprocess
from tempfile import TemporaryDirectory
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt

TAU = 2*pi
S = 2
R = random.Random()
uniform = R.uniform
pick = R.choice

def point(p, a, length):
    return p[0] + cos(a)*length, p[1] + sin(a)*length

def lerp(a, b, t):
    return (a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t)

def tone(c, f):
    return tuple(v*f for v in c)

def sat(a):
    return np.clip(a, 0., 1.)

def start(tile):
    global canvas, size, seamless, rng
    R.seed(2227+tile*29)
    rng = np.random.default_rng(642+tile)
    seamless = tile == 15
    size = (512 if seamless else 728)*S
    canvas = np.zeros((size, size, 4), np.float32)
    if seamless:
        canvas[:,:,:3] = (23, 41, 12)
        canvas[:,:,3] = .05

def brush(p, a, length, width, color, kind="leaf", bow=0., side=0.):
    """A bent lamina with independent half-leaf lighting, in mirrored pairs."""
    co, si = cos(a), sin(a)
    x0, y0 = p[0]*S+size/2, (512 if seamless else 612)*S-p[1]*S
    d, w = length*S, width*S
    x1, y1 = x0+d*co, y0-d*si
    pad = (1.+abs(bow))*w+1.2
    left, top = int(min(x0,x1)-pad*abs(si)-1), int(min(y0,y1)-pad*abs(co)-1)
    right, bottom = int(max(x0,x1)+pad*abs(si)+2), int(max(y0,y1)+pad*abs(co)+2)
    if not seamless:
        left,top = max(0,left),max(0,top)
        right,bottom = min(size,right),min(size,bottom)
        if left>=right or top>=bottom: return
    x = np.arange(left,right,dtype='f')[None,:]+.5-x0
    y = y0-np.arange(top,bottom,dtype='f')[:,None]-.5
    t = (x*co+y*si)/d
    off = (-x*si+y*co)/w
    bend = t*(1-t)*4
    v = off-bow*bend
    inside = (t>=0)&(t<=1)
    u = sat(t)
    wave = np.sqrt(np.maximum(0,bend))
    bright = uniform(.92,1.09)
    if kind=="stem":
        profile = 1.-.65*u
        val = .62+.35*np.sqrt(sat(1-v*v))+.15*v+.12*u
        rgb = val[...,None]*color
    elif kind in ("petal","banner","disc","rose"):
        if kind=="petal": profile = wave*(.3+1.14*u)
        elif kind=="banner": profile = np.power(wave,.65)*(.54+.82*u)
        else: profile = wave
        if kind=="rose": profile *= 1.+.053*np.sin(19*u+side)
        edge = sat((np.abs(v)-profile)*w*.32+1.)
        # Striations follow the fan of veins radiating from the corolla.
        f = np.cos(v*19/(.69+u)+.83*u)
        luma = .55+.49*u+.14*v-.11*v*v+.16*wave+f*.032
        if kind=="rose": luma = .67+.37*wave+.31*v+.12*u+.029*f
        if kind=="disc": luma = .87+.26*wave+.2*v+.09*np.cos(t*26)*np.sin(v*11)
        rgb = luma[...,None]*color
        rgb += (edge*(.2+.8*u))[...,None]*(30.,36.,22.)
    else:
        if kind=="blade": profile = (.39+.61*wave)*(1-u**3)
        elif kind=="frond": profile = (.52+.66*wave)*(1-u**2)
        elif kind=="banana": profile = np.power(wave,.8)*(.7+.53*u)
        elif kind=="croton": profile = wave*(.47+1.12*u)
        elif kind=="monstera": profile = np.power(wave,.75)*(1.4-.93*u)
        else: profile = wave*(1.11-.85*u**3)
        rib = u-abs(v)*(.21+.14*u)+.028*v*v
        count = 14 if kind=="banana" else (5 if kind=="monstera" else 8)
        vein = abs((rib*count+.333)%1.-.5)
        if kind=="monstera":
            inside &= ((vein>.043+abs(v)*.08) | (abs(v)<.15+.4*sat(.5+.5*np.cos(14*u))))
            inside &= ~((vein<.107)&(abs(abs(v)-.238)<.071)&(u>.27)&(u<.72))
        if kind=="banana":
            inside &= ((abs((rib*4.6+.075)%1.-.5)>.009) | (abs(v)<.28+.37*abs(np.sin(12*u))))
        if kind=="leaf" and width>5:
            profile *= 1.-.041*((u*17+side)%1.)
        r = np.clip(v/(profile+.037), -1., 1.)
        light = .7*co+.63*si
        face = np.tanh(v*19)*(.16*light+side*.16)
        glossy = np.exp(-13*(r-.22-.17*light-.25*np.sin(6.*u))**2)
        luma = .58+.31*wave+.22*u+.08*np.sin(4.*u+side)+face-.13*r*r+.032*np.sin(rib*count*TAU)
        high = (.23*glossy+.26*np.exp(-abs(v)*w*.98)+.16*np.exp(-vein*w*.54))
        rim = sat(1.+(abs(v)-profile)*w*.6)*(.48+.52*u)
        rgb = luma[...,None]*color
        rgb += high[...,None]*(81.,87.,41.) + rim[...,None]*(42.,47.,5.)
        if kind=="croton":
            flecks = sat((np.sin(rib*86)*np.cos(v*16)+np.sin(rib*27+v*5)*.6-.76)*3.)
            stripe = sat((.06-vein)*10.+(.063-abs(v))*14.*(abs(v)<.06)+.44*flecks)
            rgb += stripe[...,None]*(156.,81.,8.)
    mask = inside & (abs(v)<profile)
    yy,xx = np.nonzero(mask)
    xx1, yy1 = xx+left, yy+top
    if seamless:
        xx1 %= size
        yy1 %= size
    canvas[yy1,xx1,:3] = rgb[yy,xx,:]*bright
    canvas[yy1,xx1,3] = depth

def stalk(p,q,r=.98,color=(85,104,36),bow=0.):
    a,b = q[0]-p[0], q[1]-p[1]
    brush(p,atan2(b,a),hypot(a,b)+.5,r,color,"stem",bow)

def leaf(p,a,length,width,c,kind="leaf",curve=None):
    brush(p,a,length,width,c,kind,uniform(-.42,.42) if curve is None else curve,uniform(-1,1))

def crown(p, radius, petal_color, flower):
    """Layered, progressively foreshortened petals around a flower's heart."""
    x,y = p
    angle = uniform(0,TAU)
    if flower=="rose":
        for l,(rr,count) in enumerate(((.82,8),(.56,7),(.39,6),(.22,5),(.104,3))):
            for k in range(count):
                a = angle + k*TAU/count + uniform(-.17,.17)
                r = rr*radius*uniform(.86,1.12)
                center = point(p,a,.74*r)
                base = point(center,a-pi*.5,r*.595)
                brush(base,a+pi*.5,r*1.19,r*.448,tone(petal_color,uniform(.86,1.11)*(1-.079*l)),"rose",-.44,k)
            angle += .492
        brush((x,y-radius*.06),pi*.5,.14*radius,.068*radius,tone(petal_color,.46),"disc")
        return
    if flower=="hibiscus": count,w = 6,.422
    elif flower=="daisy": count,w = 18,.087
    elif flower=="bougainvillea": count,w = 3,.39
    else: count,w = 4,.427
    skew = uniform(.5,.97)
    for k in range(count):
        a = angle+(k+uniform(-.1,.1))*TAU/count
        vx,vy = cos(a),sin(a)*skew
        brush(p,atan2(vy,vx),radius*hypot(vx,vy)*uniform(.89,1.08),radius*w,
              tone(petal_color,uniform(.83,1.09)),"banner" if count<7 else "petal",.196)
    c = (240,163,21) if flower=="daisy" else (241,221,140)
    q = p
    r = radius*(.263 if flower=="daisy" else .16)
    if flower=="hibiscus":
        q = point(p,angle+.6,radius*.52)
        stalk(p,q,1.15,(248,124,56))
    brush((q[0],q[1]-r*.72),pi*.5,r*1.44,r,c,"disc")

def rose_bush(tile):
    global depth
    shades = {0:(227,40,47),1:(255,224,188),3:(255,247,234),4:(224,28,104),5:(252,80,52),11:(238,237,211)}
    flower = {0:"rose",1:"rose",3:"daisy",4:"bougainvillea",5:"hibiscus",11:"cluster"}
    for k in range(35):
        depth = .15+.84*k/35
        t = uniform(-1.,1.) if k>11 else (k/11-.5)*1.94
        h = uniform(374,463) - depth**2*uniform(73,301)
        tip = (t*204, h*(1-.50*t*t))
        foot = (uniform(-45,45),0.)
        elbow = lerp(foot,tip,.59)
        elbow = elbow[0]+uniform(-22,22),elbow[1]-13
        stalk(foot,elbow,2.6)
        stalk(elbow,tip,1.88)
        palette = pick([(61,101,32),(84,119,39),(55,92,28),(94,134,43)])
        if tile in (5,11): palette = (52,102,47)
        n = 14 if tile==11 else 19
        for j in range(n):
            u = (j+uniform(-.48,.48))/n
            p0 = lerp(foot,elbow,u/.59) if u<.59 else lerp(elbow,tip,(u-.59)/.41)
            a = pi*(j%2)+uniform(-.76,.86)
            a += (1-2*(j%2))*.54*u
            d = uniform(26,58)*(1.3 if tile==11 else .84)
            c = tone(palette, (.52+.5*u)*uniform(.83,1.28))
            leaf(p0,a,d,d*uniform(.23,.46),c)
        if k<22 or R.random()>.5 or (k>30 and tile in [0,1]):
            size1 = uniform(.69,1.2)
            petals = tone(shades[tile],uniform(.79,1.095))
            if tile in (4,11):
                lim = 20 if tile==11 else 11
                for j in range(lim):
                    a = j*2.4
                    r = 36*sqrt(1.-j/lim)*size1
                    center = (tip[0]+cos(a)*r,tip[1]+sin(a)*r*.86)
                    c = tone(petals,.76+.24*j/lim+.14*sin(a)*r/36)
                    crown(center,uniform(9.,16.)*size1,c,flower[tile])
            elif tile==3:
                for j in range(3):
                    q = tip[0]+uniform(-27,27),tip[1]+uniform(4,53)
                    stalk(tip,q,.96)
                    crown(q,uniform(9.,18.)*size1,petals,"daisy")
            else: crown(tip,uniform(22.,36.)*size1,petals,flower[tile])

def herb(tile):
    global depth
    n = 132 if tile==10 else 31
    for k in range(n):
        depth = .1+.89*k/n
        t = uniform(-1.,1.)
        foot = (uniform(-58,58),uniform(0,20))
        h = uniform(335,462)*(1.-.58*t*t)*(1.-.49*depth**2)
        end = (t*215,h)
        a = atan2(end[1]-foot[1],end[0]-foot[0])
        d = hypot(end[1]-foot[1],end[0]-foot[0])
        if tile==10:
            c = pick([(119,133,41),(146,166,59),(94,138,39),(174,151,59)])
            if k % 8 == 0 and h>245:
                stalk(foot,end,1.56,c)
                for j in range(21):
                    origin = point(end,a,-j*2.4)
                    leaf(origin,a+uniform(-.53,.53),uniform(8,21),1.8,(209,177,84))
            else:
                w = uniform(2.34,5.38)
                leaf(foot,a,d,w,c,'blade',d/w*uniform(.057,.178)*t)
        else:
            stalk(foot,end,1.91,(123,147,69))
            for j in range(32):
                o = lerp(foot,end,j/44.)
                c = tone((82,125,75),uniform(.72,1.13))
                leaf(o,a+(-1)**j*uniform(.37,1.34),uniform(23,55)*(1-j*.017),uniform(3,5.8),c)
            for j in range(30):
                o = point(end,a,-j*2.64+uniform(-2,2))
                purple = tone(pick([(119,64,182),(128,88,195),(101,65,161)]),1.18-.37*j/30)
                brush(o,a+(-1)**j*uniform(.56,1.64),6+j*.22,4.23,purple,"petal")

def tropics(tile):
    global depth
    n = {6:25,7:26,8:22,9:53}[tile]
    for j in range(n):
        depth = .12+.88*j/n
        t = uniform(-1.,1.) if j>10 else j/5.-1.
        foot = (uniform(-33,33),uniform(0,15))
        h = uniform(367,458)*(1.-.71*depth**2)*(1-.65*t*t)
        tip = (t*uniform(180,232),h)
        mid = lerp(foot,tip,uniform(.25,.64))
        if tile==8:
            a = atan2(h,tip[0]-foot[0])
            d = hypot(h,tip[0]-foot[0])
            c = tone(pick([(93,150,40),(89,131,28),(126,159,38)]),uniform(.64,1.14))
            last = foot
            for i in range(25):
                u = (i+1)/25
                o = point(lerp(foot,tip,u),a+pi*.5,d*t*u*(1-u)*.63)
                stalk(last,o,.96,c)
                last = o
                axis = a+atan2((1-2*u)*.63*t,1.)
                if i<2: continue
                for s in [-1,1]:
                    l = uniform(.11,.19)*d*(1-.93*u*u)
                    leaf(o,axis+s*uniform(.75,1.34),l,max(1.3,l*.108),
                         tone(c,uniform(.8,1.04)),"frond",-.55*s)
            continue
        if tile==7:
            mid = lerp(foot,tip,uniform(.31,.58))
            mid = (mid[0]+uniform(-24,24),mid[1]+depth*135)
        if tile==6:
            mid = (mid[0]+uniform(-26,26),mid[1]+depth*uniform(-45,25))
        dx,dy = tip[0]-mid[0],tip[1]-mid[1]
        d,a = hypot(dx,dy),atan2(dy,dx)
        stalk(foot,mid,uniform(2.1,3.7),(78,113,37))
        if tile==6:
            c = tone(pick([(44,109,49),(55,115,61),(97,136,37)]),uniform(.71,1.17))
            leaf(mid,a,d,d*uniform(.109,.235),c,"banana")
        elif tile==7:
            c = tone(pick([(32,117,56),(37,91,37),(67,111,41)]),uniform(.82,1.17))
            leaf(mid,a,d,d*uniform(.28,.39),c,"monstera")
        else:
            c = tone(pick([(161,52,19),(132,105,17),(62,80,31),(139,56,17),(61,73,18)]),uniform(.76,1.17))
            if dy<110: d+=22
            leaf(mid,a,d,d*uniform(.1,.19),c,"croton")
    if tile==6:
        for i in [-1.,-.32,.43,.96]:
            x = i*139
            q = (x,uniform(307,391)-46*i*i)
            stalk((x*.48,0.),q,3.83,(95,136,31))
            a = uniform(.04,.39) if i>0 else pi-uniform(.04,.39)
            brush(q,a,93,11,(113,48,51),"leaf",.49)
            for j in range(6):
                p = point(q,a,10+7*j)
                brush(p,pi/2-i*(j-1.7)*.32,uniform(41,75),8,(248,77+14*j,17),"leaf",i*.66)
                if j==2: brush(p,pi/2-i*.87,46,3.7,(65,51,208),"leaf")

def canopy(tile):
    global depth
    clip = tile in (12,15)
    n = 119 if seamless else (72 if clip else 51)
    for k in range(n):
        depth = .16+.84*k/n
        t = uniform(-1.,1.)
        h = uniform(340,463)*(1-.61*t*t)*(1-depth**2*uniform(.37,.93))
        foot = (uniform(-44,44),0.)
        tip = t*uniform(141,211),h
        if seamless:
            # Stratified branch centers keep the texture visually dense
            # through every wrap, without a visible grid or empty pockets.
            idx = (k*53) % n
            m = (idx % 11 + R.random())*512./11.-256., (idx // 11 + R.random())*512./11.
            a = uniform(0,TAU)
            foot = point(m,a,uniform(90,141))
            tip = point(m,a,-uniform(66,118))
        base = lerp(foot,tip,.22)
        stalk(foot,base,2.32 if clip else 4.23,(68,49,22))
        stalk(base,tip,1.63 if clip else 2.89,(96,79,33))
        axis = atan2(tip[1]-base[1],tip[0]-base[0])
        hue = pick([(70,109,23),(66,112,30),(66,88,24),(96,137,47)])
        for j in range(24):
            p = lerp(base,tip,(j+.5)/24)
            a = axis+(-1)**j*uniform(.05,1.84)
            c = tone(hue,uniform(.67,1.35)*(.80+j/84))
            d = uniform(17,31) if clip else uniform(28,53)
            leaf(p,a,d,d*uniform(.25,.46),c)
            if tile==14 and j>10 and R.random()>.63:
                crown(point(p,a,d*.73),uniform(10,19),
                      tone((252,188,178),uniform(.85,1.13)),"cluster")

def finish():
    # Relative branch depth is used for ambient occlusion and recessed shadows.
    a = canvas[:,:,3]
    cover = a>0
    mode = "wrap" if seamless else "constant"
    dimming = np.zeros_like(a)
    for radius, exponent, shrink in ((3,2.4,2),(15,1.15,4),(39,.65,8)):
        ds = size//shrink
        small = a.reshape(ds,shrink,ds,shrink).mean(axis=(1,3))
        occ = gaussian_filter(small,radius*S/shrink,mode=mode)
        occ = np.asarray(Image.fromarray(occ).resize((size,size),Image.Resampling.BILINEAR))
        dimming += np.maximum(0.,occ-a)*exponent
    # Preserve an open silhouette around the brightest leaf edges.
    c = canvas[:,:,:3]
    c *= np.exp(-dimming[:,:,None]*.69)
    c *= rng.normal(1.,.036,a.shape)[:,:,None]
    if not seamless:
        y,x = np.nonzero(cover)
        box = np.s_[y.min():y.max()+1,x.min():x.max()+1]
        c,cover = c[box],cover[box]
        c *= np.interp(np.linspace(0.,1.,c.shape[0]),
                       [0,.49,.78,1.],[1.02,.96,.78,.47])[:,None,None]
    # Filter premultiplied pixels, then extend the closest pigment beneath
    # the transparent margin so minification leaves no black fringe.
    im = Image.fromarray(np.uint8(np.dstack((np.clip(c,0,255),255*cover))))
    if seamless:
        return im.resize((512,512),Image.Resampling.BOX)
    raw = np.asarray(im.resize((496,496),Image.Resampling.LANCZOS))
    out = np.pad(raw,((8,8),(8,8),(0,0)))
    mask = out[:,:,3] < 16
    closest = distance_transform_edt(mask,return_distances=False,return_indices=True)
    out[:,:,:3] = out[closest[0],closest[1],:3]
    return Image.fromarray(out)

def swatch(i):
    start(i)
    if i in [0,1,3,4,5,11]: rose_bush(i)
    elif i in [2,10]: herb(i)
    elif i in [6,7,8,9]: tropics(i)
    else: canopy(i)
    return finish()

if __name__=="__main__":
    img = Image.new("RGBA",(2048,2048))
    for i in range(16):
        im = swatch(i)
        print(i,round(np.mean(np.asarray(im)[:,:,3])/255,3),flush=True)
        img.paste(im,((i%4)*512,(i//4)*512))
    dst = Path("dist/assets")
    # Both assets use row 0 at v=0. Keep sRGB for pigment with linear alpha.
    with TemporaryDirectory() as folder:
        source = Path(folder)/'botanical.png'
        img.save(source)
        subprocess.run(['basisu','-file',str(source),'-ktx2','-q','248',
                        '-comp_level','2','-mipmap','-mip_clamp','-mip_srgb',
                        '-output_file',str(dst/'botanical.ktx2')],check=True)
    lite = img.resize((1024,1024),Image.Resampling.LANCZOS)
    # Alpha-aware resampling zeroes fully transparent pixels. Restore the
    # nearest pigment there to avoid dark outlines on uncompressed mips.
    data = np.array(lite)
    closest = distance_transform_edt(data[:,:,3]<16,return_distances=False,return_indices=True)
    data[:,:,:3] = data[closest[0],closest[1],:3]
    Image.fromarray(data).save(dst/'botanical-lite.webp',quality=93,method=5,exact=True)
