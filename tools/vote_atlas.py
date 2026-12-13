"""Bake the painted ballot box atlas from vector shapes and seeded enamel grain."""
from PIL import Image, ImageDraw
import math,numpy as np
s=3
red='#cb101c';blue='#103885';white='#fff9ef'
a=Image.new("RGB",(1024*s,1024*s),red)
d=ImageDraw.Draw(a)
def rect(x,y,w,h,c):d.rectangle((x*s,y*s,(x+w)*s,(y+h)*s),fill=c)
def shape(p,c):d.polygon([(round(x*s),round(y*s)) for x,y in p],fill=c)
def check(x,y,w,h,c,ink):
 for i,j,k,l in [(0,0,1,.073),(0,0,.078,1),(0,.925,1,.075),(.92,0,.08,1)]:
  rect(x+i*w,y+j*h,k*w,l*h,c)
 pts=[(x+u*w,y+v*h) for u,v in [(.165,.48),(.32,.36),(.49,.565),(1.09,-.215),(1.21,-.08),(.48,.88)]]
 if c==white:d.line([(int(i*s),int(j*s)) for i,j in pts+[pts[0]]],red,width=24*s,joint="curve")
 d.line([(int(i*s),int(j*s)) for i,j in pts+[pts[0]]],ink,width=8*s,joint='curve')
 shape(pts,ink)
rect(0,78,552,248,white)
shape([(54,114),(91,114),(117,240),(145,114),(180,114),(136,286),(97,286)],blue)
for x,y,w,h,c in [(183,110,108,179,blue),(218,142,38,114,white)]:
 d.ellipse((x*s,y*s,(x+w)*s,(y+h)*s),fill=c)
rect(298,114,103,34,blue);rect(331,140,37,146,blue)
rect(414,114,36,172,blue)
for y,w in [(114,94),(182,84),(252,96)]:rect(435,y,w-21,34,blue)
check(655,113,227,208,white,white)
rect(0,440,1024,584,blue)
for n,y in [(4,514),(2,651)]:
 for i in range(n):
  shape([((i+.5)*536/n+8+math.sin(j*math.pi/5)*(44 if j%2==0 else 19),y-math.cos(j*math.pi/5)*(44 if j%2==0 else 19)) for j in range(10)],white)
rect(0,720,490,304,white)
check(73,793,166,140,'#191922','#e10014')
rect(510,753,40,40,'#080f21')
a=np.asarray(a.resize((1024,1024),Image.Resampling.LANCZOS)).astype(float)
y,x=np.mgrid[:1024,:1024]
r=np.random.default_rng(45)
grain=r.normal(size=x.shape)
light=np.ones(x.shape)
light[:440]*=1-.37*np.exp(-y[:440]/30)-.23*np.exp((y[:440]-440)/27)
light[440:]*=1-.28*np.exp(-((x[440:]-789)/117)**4-((y[440:]-730)/29)**2)
light[980:,:405]*=1-.24*np.exp((y[980:,:405]-1024)/19)
def save(name,p): Image.fromarray(np.clip(p,0,255).astype('uint8')).save('dist/assets/'+name+'.webp',quality=94)
save('ballot',a*light[:,:,None]+grain[:,:,None]*4)
gy,gx=np.gradient(grain*6+a.mean(axis=2)*.27)
save('ballot-finish',np.stack([128-gx,128+gy,99+grain*7+((x<410)&(y>720))*74],axis=2))
