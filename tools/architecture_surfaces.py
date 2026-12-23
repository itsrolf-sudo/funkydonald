"""Build the two residences' shared, linear relief atlas. Run from project root
with NumPy, SciPy, Pillow and the basisu 1.15 CLI. No downloaded artwork.
RG stores tangent slopes, B stores diffuse modulation and A stores inlay.
The overscan on every swatch prevents bleeding through four levels of mips.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
import numpy as np
from scipy import ndimage as nd
from PIL import Image

n = 360
v, u = (np.indices((n, n)) + .5) / n
tau = 2*np.pi
rng = np.random.default_rng(1229)
tiles = []

def noise(w, h=None):
    h = h or w
    a = nd.map_coordinates(rng.normal(size=(h,w)), [v*h,u*w], mode="grid-wrap", order=3)
    return a / a.std()

def cloud(a=4):
    return sum(noise(a*2**i)*.59**i for i in range(6))

def ridge(a, width):
    return np.exp(-np.square(a / width))

def joint(a,w=.015):
    return ridge((a+.5)%1-.5,w)

def emit(tone,h,gilt=0):
    def slope(axis):
        return (np.roll(h,1,axis)-np.roll(h,-1,axis))*.5
    data = np.stack([.5+slope(1),.5+slope(0),tone*.62, .055+.89*gilt+0*u],axis=2)
    tiles.append(np.pad(np.uint8(255*np.clip(data,0,1)),((12,12),(12,12),(0,0)),mode='wrap'))

dust = noise(220)
rock = .038*cloud()+.034*noise(74)+.05*dust
pits = np.maximum(noise(120)-1.22,0)**1.8
# 0 sand-cast lime plaster
emit(1+rock-.095*pits,.92*rock-.11*pits)
# 1 overlapping clay half-round barrel tiles, with a scalloped lip
x=6*u
roll=np.cos(tau*x)
y=v*4+roll*.069
edge=joint(y,.028)
tile=rng.normal(size=(4,6))[np.floor(y).astype(int)%4,np.floor(x+.5).astype(int)%6]
emit(.9+rock+.115*tile+.19*roll-.54*edge+.12*joint(y-.05,.023),
     roll*2.7-edge*.62+.39*rock+.56*(y%1))
# 2 book-matched marble with warped mineral veins
delta=cloud(3)
streak=np.sin(tau*(u+v*2)+.91*delta)
marble=.99+.056*delta+.026*noise(57)-.185*ridge(streak,.19)-.22*ridge(streak,.046)
seam=joint(u*2,.008)+joint(v*2,.008)
emit(marble-.49*seam,-.39*seam+.052*rock,joint(u*2-.026,.004)+joint(v*2-.026,.004))
# 3 hand-rubbed walnut, dark summerwood stripes and open grain
curl=cloud(3)*.015+noise(2,11)*.004
a=tau*(v*19+curl*12+.25*np.sin(tau*2*u+noise(2)))
fibres=noise(14,215)
wood=.99+.11*noise(3,9)+.052*noise(8,90)+.075*fibres-.22*ridge(np.cos(a),.26)+.059*np.sin(a*5)
emit(wood,.154*wood+.027*fibres)
# 4 interlaced gilt rosettes in stepped octagonal coffers
x,y=u-.5,v-.5
r,theta=np.hypot(x,y),np.arctan2(y,x)
octagon=np.maximum.reduce([abs(x),abs(y),.7071*(abs(x)+abs(y))])
def bands(p,c,w):
    return sum(ridge(p-k,w) for k in c)
petal=np.cos(theta*8)
fillet=bands(octagon,[.38,.40,.47],.005)+bands(r,[.095,.32,.333],.005)
lotus=ridge(r-.20-.086*petal,.009)+ridge(r-.195+.095*petal,.007)
bead=ridge(r-.356,.012)*np.maximum(0,np.cos(theta*48))
emit(.86+.38*(octagon>.399)+rock*.6-.31*ridge(octagon-.372,.017),
     .64*fillet+.3*lotus+.46*bead+np.tanh((octagon-.394)*68),fillet+lotus+bead)
# 5 damask runner: interlocking palmettes, trellis, woven edges
x,y=u-.5,v-.5
a=np.cos(2*tau*x);b=np.cos(2*tau*y)
lace=ridge(a+b,.092)+ridge(a+b+.23,.078)*.68
bloom=ridge(r-.192-.059*petal,.011)+ridge(r-.174+.056*petal,.008)
petals=(r<.11)*(.54+.43*np.cos(theta*10))
leaf=ridge(np.hypot(abs(x)-.346,abs(y)-.35)-.052,.018)
emit(.93+.15*a*b+.086*dust+.066*noise(140,80),.11*lace+.049*dust,
     .25*lace+.47*bloom+.65*leaf+petals)
# 6 brushed brass, burnished highlights and faint hairline scratches
scratches=noise(4,265)
emit(1+rock*.45+.036*scratches,.013*scratches+.18*rock)
# 7 running bond limestone with individual block offsets
x=u*2+.5*(np.floor(4*v)%2)
seam=joint(x,.011)+joint(4*v,.022)
tint=rng.normal(size=(4,2))[np.floor(4*v).astype(int),np.floor(x).astype(int)%2]
emit(.995-.42*seam+.034*tint+.65*rock-.038*pits+.026*noise(7,33),
     -.36*seam+.46*rock-.026*pits)
# 8 bias-cut velvet with ribbed nap
warp=noise(169,21)
emit(.96+.12*dust+.051*warp+.056*delta,.061*dust+.036*warp)
# 9 alternating parquet blocks, 5 strips per block, side chamfer
a,b=u*4,v*4
crossed=(np.floor(a)+np.floor(b))%2==0
x,y=np.where(crossed,a,b),np.where(crossed,b,a)
tint=rng.normal(size=(4,20))[np.floor(x).astype(int),np.floor(y*5).astype(int)]
boards=np.where(crossed,wood,wood.T)
seam=joint(y*5,.056)+joint(x,.014)
emit(.985*boards+.125*tint-.51*seam,.17*boards-.19*seam)
# 10 wall panelling with cockbead and raised fields
d=np.maximum(abs(u-.5),abs(v-.5))
edge=bands(d,[.375,.433,.49],.006)
emit(wood.T*(.96-.29*edge)+.24*ridge(d-.41,.012),
    .13*wood.T-.42*edge+np.tanh((.4-d)*55),.75*ridge(d-.423,.005))
# 11 fine natural leather, cellular cracks
from scipy.spatial import cKDTree
dist=cKDTree(rng.uniform(0,1,(1700,2)),boxsize=1).query(np.dstack((u,v)),k=2)[0]
pores=np.exp(-np.maximum(0,dist[...,1]-dist[...,0])*580)
emit(.995-.116*pores+.052*delta+.039*dust,-.11*pores+.04*dust)
# 12 pin-striped silk wallpaper and acanthus scrolls
silk=np.cos(2*tau*u)
curl=2*tau*v+.91*np.sin(2*tau*u)
scroll=ridge(silk+np.cos(curl),.135)*(.5+.5*np.sin(4*tau*v)**2)
floret=ridge(r-.117-.045*np.cos(6*theta),.011)
stripe=joint(u*2,.011)+joint(u*2+.055,.006)
emit(.995-.092*(silk<0)+.027*dust,.11*stripe+.04*scroll+.017*dust,
     .54*stripe+.26*scroll+.52*floret)
# 13 sawn trim
emit(1+rock*.74+.038*noise(4,68),rock*.55)
# 14 leaded glazing with a soft reflection of sky over trees
horizon=.49+.074*noise(7,2)+.04*noise(25,2)+.019*noise(63,4)
land=nd.gaussian_filter((v<horizon).astype(float),1.6)
emit(.62+.48*v-.36*land+.035*delta,.005*delta,land*.75)
# 15 diamond-tufted upholstery. Stitches draw toward each gold button.
x,y=u+v,u-v
edge=joint(x,.049)+joint(y,.049)
tuck=np.hypot((x+.5)%1-.5,(y+.5)%1-.5)
nap=(np.sin(np.pi*x)*np.sin(np.pi*y))**2
button=ridge(tuck,.057)
emit(.82+.36*np.sqrt(nap)-.23*edge+.06*dust+.13*button,
     2.2*nap-.28*edge+.2*button+.039*dust,
     np.clip((.068-tuck)*95,0,1))
image=Image.fromarray(np.vstack([np.hstack(tiles[i:i+4]) for i in range(0,16,4)]))
dst=Path('dist/assets')
with TemporaryDirectory() as folder:
    source=Path(folder)/'architecture.png'
    image.save(source)
    subprocess.run(['basisu','-file',str(source),'-ktx2','-uastc','-uastc_level','2','-uastc_rdo_l','1.8',
        '-linear','-mipmap','-mip_linear','-output_file',str(dst/'architecture.ktx2')],check=True)
# Load the WebP with flipY off as well. Preserve independent channels.
Image.merge("RGBA", [p.resize((1024,1024),Image.Resampling.LANCZOS) for p in image.split()]).save(dst/'architecture-lite.webp',quality=96,exact=True)
