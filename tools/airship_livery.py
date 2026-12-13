"""Bake both sides of the dirigible. Coordinates run from tail to nose.
Requires numpy, scipy, Pillow and Nimbus Sans Bold (URW Base35).
"""
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from PIL import Image, ImageDraw, ImageFont

W,H=2048,1024
y,x=np.mgrid[:H,:W].astype('f')
u=x/(W-1)
lat=(.5-y/(H-1))*np.pi
navy=[8,31,93]; red=[201,12,34]; white=[253,249,237]; gold=[255,191,67]
random=np.random.default_rng(142)
# Swept shoulders and a thin inlaid brass keyline along every paint boundary.
tail=np.clip((.35-u)/.265,0,1)
sweep=tail*tail*(3-2*tail)
upper=.91-.69*sweep
lower=-.55+.49*sweep
band=np.where(lat>0,lat-upper,lower-lat)
width=.087+.31*sweep
color=np.empty((H,W,3),'f');color[:]=navy
color[band>0]=red
color[band>width]=white
color[(lat>0)&(band>width+.18+.53*sweep)]=red
color[(lat>0)&(band>width+.25+.62*sweep)]=navy
# Nose fairing, rays and polished hubs
color[(u>.928)&(lat<lower-width)]=navy
color[(u>.928)&(lat>upper+width)]=navy
trim=(abs(band)<.011)|(abs(band-width)<.012)|(abs(u-.928)<.0018)|(abs(u-.067)<.002)
trim|=(u>.928)&(abs(np.sin(lat*8))<.083)
trim|= (u>.991)|(u<.021)|(abs(lat)>1.539)
# Double gold pinstriping and a rolled brass collar at the nose.
trim |= (abs(band+.032)<.0045) | (abs(u-.919)<.001)
trim |= (lat>0)&(abs(band-width-.25-.62*sweep)<.009)&(u<.928)
color[trim]=gold
color[(u>.920)&(u<.926)]=[116,48,13]
color[(u>.920)&(u<.926)&(abs(np.sin(lat*24))<.23)]=gold
# Shade the lower surfaces and the attachment points of the suspension.
color *= (1-.20*np.clip(-lat-.44,0,1))[:,:,None]
for station in (.43,.63):
 shade=np.exp(-((u-station)/.051)**2-((lat+1.28)/.17)**2)
 color *= (1-.36*shade)[:,:,None]
# Rolled panels, crimped joints and round-headed flush fasteners
dx=(x+13)%116;dy=(y+10)%67
seams=np.minimum(np.minimum(dx,116-dx),np.minimum(dy,67-dy))
grain=random.normal(size=u.shape).astype('f')
rivets=np.minimum(np.hypot(np.abs(dx-58)-54,(dy%13.4)-6.7),np.hypot(np.abs(dy-33.5)-30,(dx%14.5)-7.25))
light=1+random.normal(0,.038,(17,19))[(y.astype(int)+10)//67,(x.astype(int)+13)//116]
light-=.29*np.exp(-seams**2)+.32*np.exp(-rivets**2*.6)
light+=.14*np.exp(-(seams-2)**2)+grain*.013
color*=light[:,:,None]
color[rivets<.93]=[199,169,102]
base=.72*trim-.83*np.exp(-seams*seams)+1.6*np.exp(-rivets**2*.68)+.038*grain
# Shallow panel curvature catches the sky as the ship banks.
base += 1.8*np.sin(dx*np.pi/116)*np.sin(dy*np.pi/67)
base += .95*gaussian_filter(trim.astype('f'),1.4)
rough=np.where(trim,.17,.28)+grain*.009+.08*np.exp(-seams**2)
rough+=.012*np.cos(dy*.0938)
for i in range(4):
 k=880+i*246
 q=np.hypot(x-k,(lat-.775)*373)
 color[q<12]=gold
 color[q<7]=[212,109,11]
 color[q<4]=white
 base+=2*np.exp(-(q/9)**2)
# Letter masks in a side elevation. Reproject separately to keep both
# inscriptions upright and readable around the curved envelope.
font=ImageFont.truetype('/usr/share/fonts/opentype/urw-base35/NimbusSans-Bold.otf',340)
def line(text,widths,left,top,h,gap):
 im=Image.new('L',(W,H))
 for ch,w in zip(text,widths):
  letter=Image.new('L',(470,470));draw=ImageDraw.Draw(letter)
  draw.text((28,0),ch,font=font,fill=255)
  letter=letter.crop(letter.getbbox()).resize((w,h),Image.Resampling.LANCZOS)
  im.paste(letter,(left,top))
  left+=w+gap
 return np.array(im)
word=line("TRUMP",[177,203,197,228,191],651,255,197,24)
year=line("2028",[138,139,138,140],910,494,179,22)
def bevel(mask):
 return distance_transform_edt(mask>128)-distance_transform_edt(mask<=128)
r=np.interp(u,[0,.06,.15,.26,.36,.49,.59,.68,.78,.87,.94,1],[.11,.23,.41,.65,.835,.96,1,.982,.9,.74,.53,0])
sampleY=512-(np.sin(lat)+.078)*r*463
def paint(back):
 c=color.copy();height=base.copy();finish=rough.copy()
 sampleX=2410-x if back else x
 for mask,fill,border in [(word,white,7),(year,gold,5)]:
  dist=map_coordinates(bevel(mask),[sampleY,sampleX],order=1,cval=-100)
  shadow=gaussian_filter(np.roll(dist>-border,10,axis=0).astype('f'),4)
  c*=1-.84*shadow[:,:,None]
  c[dist>-border]=[254,178,46]
  # Bevel glints from the signed distance field, with a dark lower lip.
  inside=dist>1
  dyEdge,dxEdge=np.gradient(dist)
  lip=(dist>-border)&(dist<3)
  sheen=np.clip(.94+.50*dyEdge+.19*dxEdge,.42,1.38)
  c[lip]*=sheen[lip,None]
  c[inside]=fill
  if fill==gold:
   v=np.clip((sampleY-494)/179,0,1)
   gleam=.86+.22*np.exp(-((v-.29)/.22)**2)+.12*v
   c[inside]*=gleam[inside,None]
   c[:,:,2]+=inside*58*np.exp(-((v-.29)/.18)**2)
  c[(dist>-border)&(dist<-border+2)]=[255,226,136]
  height=np.where(dist>-border-1, np.clip((dist+border)*.78,0,5.3),height)
  finish[dist>-border]=.23
 for cx in [774,1668]:
  a=np.arctan2(sampleX-cx,578-sampleY)
  d=np.hypot(sampleX-cx,sampleY-578)
  k=(a+np.pi/5)%(2*np.pi/5)-np.pi/5
  rad=67*np.sin(.315)/np.sin(.315+abs(k))
  c[(d<rad+5)&(d>rad)]=[38,23,21]
  c[d<=rad]=np.array(gold)*(.85+.2*np.cos(a[d<=rad]*2)+.15*np.sign(k[d<=rad]))[:,None]
  height+=np.maximum(0,1-d/rad)*17
  finish[d<=rad]=.21
 gy,gx=np.gradient(gaussian_filter(height,.75))
 s=127/np.sqrt(1+gx*gx+gy*gy)
 normal=np.stack([128-gx*s,128+gy*s,finish*255],axis=2)
 return [np.clip(q,0,255).astype('uint8') for q in (c,normal)]
for name,tiles in zip(['airship','airship-surface'],zip(paint(False),paint(True))):
 Image.fromarray(np.concatenate(tiles)).save('dist/assets/'+name+'.webp',quality=92,method=5)
