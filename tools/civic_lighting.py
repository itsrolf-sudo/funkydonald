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
cavity=1-.45*blur(occlusion,.79)-.44*blur(occlusion,2.33)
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
sun=np.zeros(shape,dtype='f')
for s in [-1,1]:
    for j in range(-2,3):
        sun+=.68*g(x-99-14*s-1.88*j-.24*(z+142.7),.61)*g(y-4.91+.26*(z+142.7),1.5)*g(z+139.8,6.3)
    cool+=.26*g(abs(x-99)-13.9,4.1)*g(z+136+s*6.6,2.17)*g(y-3.16,3.58)
for j in range(5):
    sun+=.72*g(x-102-1.69*(j-2)+.24*(7-y),.55)*g(z+104-.31*(7-y),1.99)*g(y-4,5.87)
for j in range(-2,3):
    sun+=.76*g(x-99-j*1.579+.22*(10-y),.54)*g(z+141-.69*(10-y),2.83)*g(y-6.12,6.71)
cool+=.23*sun
grid=np.stack([cavity,np.sqrt(warm),np.sqrt(cool),sun],-1)
with open("dist/assets/civic.bin.gz","wb") as dst:
    dst.write(gzip.compress((np.clip(grid,0,1)*255+.5).astype("u1").tobytes(),mtime=0))
