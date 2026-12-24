"""Bake the district light lattice. Run with Python, numpy, scipy and node."""
import numpy as np,subprocess,gzip,json
from scipy.ndimage import gaussian_filter as blur
data=subprocess.check_output(["node","tools/civic-light.mjs"])
shape=(36,152,112)
n=np.prod(shape)
solid=np.frombuffer(data[:n],np.uint8).reshape(shape)
lamps=json.loads(data[n:])
y,z,x=np.ogrid[0:36,0:152,0:112]
x,z,y=76+(x+.5)*48/112,-148+(z+.5)*66/152,-.25+(y+.5)*20/36
def field(bit):
    return ((solid&bit)!=0).astype("f")
def g(t,w):
    return np.exp(-(t/w)**2)
# Local crevice darkening plus a broader ambient penumbra. Portal and window
# light may diffuse through openings, but cannot travel through solid walls.
occlusion=field(1)
cavity=np.clip(1.074-.33*blur(occlusion,.534)-.51*blur(occlusion,1.02)-.463*blur(occlusion,2.81),.155,1.)
permeable=1-.93*occlusion
def transport(a):
    v=a.copy()
    for _ in range(22):
        v=np.maximum(a,permeable*blur(v,.91)*.971)
    return blur(v,.78)
room=(abs(x-99)<18.9)&(abs(z+136.4)<6.9)&(y<8)
market=(abs(x-102)<7.5)&(abs(z+104)<4)&(y<7)
rot=(x-99)**2+(z+137)**2
# Emitters use mesh tags, including individual bulbs, glazing and monitors.
warm=transport(field(2)*.68)
cool=transport(field(4)*.84+field(8)*.38)
for X,Y,Z in lamps+[[85,5.25,-136],[113,5.25,-136],[91.5,4.35,-137],[106.5,4.35,-137]]:
    d=(x-X)**2+(z-Z)**2+(y-Y)**2*.4
    warm+=.68/(1+d*.62)**1.5
for s in [-1,1]:
    warm+=.26*g(abs(x-99)-3.75,1.82)*g(z+137+s*3.75,1.82)*g(y-3,.97)
warm+=.24*g(x-102,5.8)*g(y-6.29,2.6)*g(z+97.5,2.3)
warm+=.58*g(x-102,2.6)*g(z+107,1.92)*g(y-3,2.68)
# Backlit drum, segmented skylight and clerestory bounce. Keep the streak
# channel separate from ambient illumination so it fades after sunset.
wash=g(np.sqrt(rot),5.7)*g(y-9,11)
floor=g(x-102,5)*g(z+104,3)*g(y-4,6)
cool+=.285*wash+.31*floor+.101*room+.062*market
# Reduce the spread of small light sources, then add the halo of each.
# Warm reflected light grazes the stone and brass at the base of the
# columns. All these terms are baked into the existing four channels.
warm+=.18*blur(field(2),1.34)
for s in [-1,1]:
    for j in range(4):
        warm+=.42*g(x-99-s*(1+2*j),.84)*g(z+127.64,.92)*g(y-.61,2.38)
    for j in range(3):
        warm+=.51*g(x-102-s*(1.19+2.38*j),.77)*g(z+97.5,.93)*g(y-.57,2.04)
    # Picture lamps, brass niches and sconces in the galleries.
    warm+=.59*g(x-99-s*5.1,1.44)*g(z+137,3.1)*g(y-4.6,1.64)
warm+=.46*g(np.sqrt(rot)-5.23,1.54)*g(y-4.07,1.28)
warm+=.27*g(x-102,6.43)*g(z+107,1.37)*g(y-2.96,2.56)
cool+=.275*blur(field(8),1.91)

# Project the real aperture spacing through the grid. Trace only as far
# as the light source, attenuating the rays behind desks, statues, columns
# and curtains. The final softened result is also used by the haze shader.
from scipy.ndimage import map_coordinates
def transmit(light,dx,dy,dz,reach):
    section=np.where(light>.007)
    frac=np.broadcast_to(reach,shape)[section]
    zyx=np.array(section,dtype='f')
    ray=np.array([[dy*36/20],[dz*152/66],[dx*112/48]],dtype='f')
    blocked=np.zeros_like(frac)
    for t in np.arange(.51,17.1,.4):
        visibility=np.clip((frac-t-.42)*2.18,0,1)
        if visibility.max(initial=0)==0:break
        block=map_coordinates(occlusion,zyx+ray*t,order=1,mode='constant')
        blocked=np.maximum(blocked,block*visibility*(1.-.013*t))
    light[section]*=1.-.856*blocked
    return light
sun=np.zeros(shape,dtype='f')
def panes(a,w,n):
    nearest=np.clip(np.round(a/w),-n,n)*w
    return a-nearest
for s in [-1,1]:
    # Seven side windows and the shadow of their transoms.
    reach=18.51-(x-99)*s
    u=panes(z+136-.35*reach,1.914,3)
    v=y+.54*reach-3.612
    bars=(.49+.51*np.clip(abs(u)*5,0,1))*(1.-.36*g(panes(v-.1,.88,1),.158))
    light=.96*g(u,.558)*g(v,1.72)*bars*g(reach,8.21)*(reach>0)
    sun+=transmit(light,s,.54,-.35,reach)
    cool+=.31*g(reach,3.67)*g(z+136,5.83)*g(y-3.46,3.11)
# The exchange skylight is divided into glazed lights by the deep ribs.
reach=6.6-y
u=x-102+.344*reach
v=z+104-.633*reach
bars=(1.-.47*g(panes(u,1.36,4),.159))*(1.-.48*g(panes(v,1.075,2),.18))
opening=np.clip((4.62-abs(u))*2.2,0,1)*np.clip((2.16-abs(v))*2.12,0,1)
sun+=transmit(.92*bars*opening*(reach>.12),.344,1.,-.633,reach)
# Light fans from the inward-facing ring at the base of the dome.
reach=10.94-y
u=x-99+.33*reach
v=z+137-.59*reach
rim=np.hypot(u,v)
angle=np.arctan2(v,u)
bar=.24+.76*(.5+.5*np.cos(angle*24))
light=g(rim-4.29,.84)*bar*g(np.sqrt(rot),7.37)*(reach>0)*(v<.5)
sun+=transmit(1.31*light,.33,1.,-.59,reach)
sun=blur(sun,.395)
cool+=.17*blur(sun,1.54)
grid=np.stack([cavity,np.sqrt(warm),np.sqrt(cool),sun],-1)
with open("dist/assets/civic.bin.gz","wb") as dst:
    dst.write(gzip.compress((np.clip(grid,0,1)*255+.5).astype("u1").tobytes(),mtime=0))
