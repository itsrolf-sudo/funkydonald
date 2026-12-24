"""Repack public Rotunda works and draw the exchange screens. Run in the repo root.
Requires NumPy, SciPy, Pillow, Basis Universal 1.16+ on PATH and optional local AOC_CACHE."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageOps
from math import cos,sin,pi
from urllib.request import urlopen
from io import BytesIO
import json,os,random,tempfile,subprocess
import numpy as np

sources = {s.split()[0]:s.split()[1] for s in Path("licenses/civic-art.txt").read_text().splitlines() if " https://" in s}
def art(key):
    cache = Path(os.getenv("AOC_CACHE","."))/(key+".img")
    return Image.open(cache if cache.exists() else BytesIO(urlopen(sources[key]).read())).convert("RGB")
sheet=Image.new("RGB",(1536,1024))
tiles={}
def add(name,x,y,w,h,i):
    tile=ImageOps.fit(i,(w,h),Image.Resampling.LANCZOS)
    # Extend gutters through the first three mip levels.
    for u in [-6,6,0]:
        for v in [-6,6,0]:
            sheet.paste(tile,(x+u,y+v))
    sheet.paste(tile,(x,y))
    tiles[name]=[x,y,w,h]
# Repoussé inner slips in the four picture frames, evaluated at 3x.
# The outer moulding and the projecting picture lamps are modelled in 3D.
def gallery(image):
    w,h=1104,708
    y,x=np.indices((h,w))
    a,b=np.minimum(x,w-1-x),np.minimum(y,h-1-y)
    v=np.minimum(a,b)
    u=np.where(a>b,a,b)
    canvas=np.asarray(ImageOps.fit(image,(w,h),Image.Resampling.LANCZOS))
    # A flute, a cord of burnished beads, a fillet and the dark rebate.
    bead=((u+4)%21-10)**2+(v-10)**2
    edge=np.clip(1.-bead/63,0.,1.)**.55
    profile=edge*5+3*np.exp(-((v-21)/3)**2)+np.clip((30-v)/5,0.,1.)
    dy,dx=np.gradient(profile)
    sheen=np.clip(.86+.6*edge+.49*dx+.8*dy,.26,1.63)
    sheen*=1-.45*np.exp(-((v-17)/2.2)**2)
    gold=np.array([177,124,55])*sheen[...,None]
    falloff=np.clip(1-.57*np.exp(-np.maximum(v-28,0)/9),.4,1)
    return Image.fromarray(np.uint8(np.clip(np.where((v<28)[...,None],gold,
                       canvas*falloff[...,None]),0,255)))
for n,(name,key) in enumerate(zip(["trumbull","surrender","embarkation","baptism"],list(sources)[:4])):
    add(name,n*384+8,8,368,236,gallery(art(key)))
a=art("apotheosis-washington0")
w,h=a.size
# Gilt braid and the 36 stars around the painted eye of the dome.
cap=a.crop((.5*w-.45*h,0,.5*w+.45*h,.9*h)).resize((1072,1072),Image.Resampling.LANCZOS)
ring=Image.new("RGB",(1152,1152),"#574831")
d=ImageDraw.Draw(ring)
for k,c in [(4,"#c99651"),(8,"#ffe1a0"),(11,"#795638"),(14,"#283745"),
            (34,"#634b31"),(37,"#f5cb7a"),(40,"#442e23")]:
    d.ellipse((k,k,1151-k,1151-k),fill=c)
# Turned beads and chased leaves in the gaps between the 36 stars.
for j in range(36):
    a=2*pi*(j+.5)/36
    x,y=576+552*cos(a),576+552*sin(a)
    for side in (-1,1):
        path=[(x+side*r*sin(a)+w*cos(a),y-side*r*cos(a)+w*sin(a))
              for r,w in [(3,0),(14,6),(30,1),(18,-4)]]
        d.polygon(path,"#deb373")
        d.line([path[0],path[2]],"#805e3d",2)
    d.ellipse((x-6,y-6,x+6,y+6),"#edc384","#8e6646",2)
    t=2*pi*j/36
    x,y=576+552*cos(t),576+552*sin(t)
    d.polygon([(x+(10 if k%2==0 else 4)*cos(t+k*pi/5),
                y+(10 if k%2==0 else 4)*sin(t+k*pi/5)) for k in range(10)],"#ffe4a1")
mask=Image.new("L",cap.size)
ImageDraw.Draw(mask).ellipse((3,3,1068,1068),255)
ring.paste(cap,(40,40),mask)
add("apotheosis",8,260,416,416,ring)
strip=Image.new("RGB",(880,200))
for n,key in enumerate(["frieze-american-history0","frieze-american-history1","frieze-american-history0"]):
    piece=ImageOps.fit(art(key),(300,200))
    strip.paste(piece,(n*294,0))
add("frieze",8,692,416,94,strip)
def canvas(w,h,bg):
    i=Image.new("RGB",(w,h),bg)
    return i,ImageDraw.Draw(i)
def label(d,x,y,s,sz,c,face="Sans-Bold",anchor="lm"):
    f=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVu"+face+".ttf",sz)
    d.text((x,y),s,c,font=f,anchor=anchor)
def sign(name,x,y,w,h,s,bg,ink,f="Serif-Bold"):
    i,d=canvas(w*3,h*3,bg)
    # Cast lettering with a dark bevel and a thin sunward lip, set in a
    # continuous limestone bed. Stone courses meet at the outer reveals.
    yy,xx=np.indices((h*3,w*3))
    grain=np.random.default_rng(w).normal(0,2.9,xx.shape)
    strata=grain+1.7*np.sin(yy*.45+np.sin(xx*.033))+.75*np.cos(xx*.9)
    floor=np.array(i)+strata[...,None]
    i=Image.fromarray(np.clip(floor,0,255).astype("uint8"))
    d=ImageDraw.Draw(i)
    for a in (h*.14,h*2.80):
        d.line((0,a,w*3,a),"#a39374",3)
        d.line((0,a+4,w*3,a+4),"#fbf3da",2)
    for dx,dy,col in [(4,5,"#aa916a"),(-2,-3,"#fff7d9"),(1,2,"#87633d"),(0,0,ink)]:
        label(d,w*1.5+dx,h*1.51+dy,s,int(h*1.66),col,f,"mm")
    if name in ("exchange","capitol"):
        # Relief made from a distance field at print resolution. The
        # bevel is narrow enough to keep the serifs on the lower mips.
        from scipy.ndimage import distance_transform_edt, gaussian_filter
        glyphs=Image.new("L",i.size)
        label(ImageDraw.Draw(glyphs),w*1.5,h*1.51,s,int(h*1.66),255,f,"mm")
        alpha=np.asarray(glyphs,dtype="f")/255
        edge=distance_transform_edt(alpha>.5)
        profile=gaussian_filter(np.clip(edge/(.039*h),0.,1.),.81)
        dy,dx=np.gradient(profile)
        gleam=np.clip((dx*.62+dy)*3.3,-.78,1.)
        brass=(np.array([114,75,39])+np.sin(.091*yy+.0028*xx)[...,None]*[14,9,5]
               +np.maximum(gleam,0)[...,None]*[158,150,121]
               +np.minimum(gleam,0)[...,None]*[73,62,42])
        # A polished lip, verdigris beneath the overhang, and chisel
        # marks in the limestone around the recessed name bands.
        lip=np.exp(-((edge-2.4)/1.17)**2)
        brass+=lip[...,None]*[41,36,26]
        patina=gaussian_filter(np.roll(alpha,(9,0),(0,1)),5.1)
        brass-=np.maximum(0,patina-.47)[...,None]*[45,21,3]
        cast=gaussian_filter(np.roll(alpha,(4,3),(0,1)),2.2)
        relief=np.asarray(i)*(1.-cast*.341)[...,None]
        i=Image.fromarray(np.uint8(np.clip(relief*(1.-alpha[...,None])+brass*alpha[...,None],0,255)))
    add(name,x,y,w,h,i)
sign("capitol",8,802,416,38,"U N I T E D   S T A T E S","#e3d6bb","#53402c")
sign("exchange",440,714,1088,76,"N E W  Y O R K   S T O C K  E X C H A N G E","#eadcc3","#332e24")
sign("nyse",8,856,416,84,"N Y S E", "#003361","#fafcf9","Sans-Bold")
flag,d=canvas(988,520,"#fcf6e3")
for n in range(7): d.rectangle((0,n*80,988,n*80+39),"#b41c3c")
d.rectangle((0,0,395,279),"#1c3158")
for n in range(9):
    for m in range(6-n%2):
        x,y=33*(n%2+1+2*m),28*(n+1)
        d.polygon([(x+14*sin(k*.8*pi),y-14*cos(k*.8*pi)) for k in range(5)],"#fffdec")
# A crosswoven field under the hanging flag. The ripples on the pole
# flags use the same cloth sample, displaced by the wind in the shader.
v,u=np.indices((520,988))
drape=.937+.07*np.sin(.045*u+.9*np.sin(.011*v))+.035*np.cos(.078*u+.004*v)+.047*np.sin(1.12*u+v*.27)
# Seams follow the sewn stripes. Reinforce the two fly edges and the
# canvas heading without repeating high contrast marks at a distance.
seam=np.minimum(v%40,40-v%40)
drape+=.063*np.exp(-((seam-3)/1.1)**2)-.093*np.exp(-(seam/1.25)**2)
drape+=.062*np.cos(.118*u+.013*v)*np.cos(.008*v)
# Deeper gathering at the hanging edge and soft valleys down the fabric.
fold=.023*u+1.03*np.sin(.012*v)+.000011*v*u
drape+=.108*np.sin(fold)-.094*np.maximum(0,np.cos(fold*1.96))**5
drape-=.064*np.exp(-seam/5.1)*(.64+.33*np.cos(.52*u))
drape-=.14*(np.minimum(u,987-u)<7)
flag=Image.fromarray((np.clip(np.array(flag)*drape[...,None],0,255)).astype("uint8"))
add("flag",440,260,404,212,flag)
# Porcelain chapter ring, engine-turned centre and a spun brass edge.
y,x=np.indices((448,448))-224
a,radius=np.arctan2(y,x),np.hypot(x,y)
turn=np.sin(radius*1.34+.87*np.sin(72*a))*.038
glaze=1.-(x+y)*.00022+np.where(radius<119,turn-.05,0)
glaze+=.038*np.sin(a*120)*(radius>204)
# Two interlaced guilloché cuts under the pinion and an enamel bevel.
for sign in [-1,1]:
    score=radius-88.-sign*12.*np.sin(16*a)
    glaze-=.175*np.exp(-(score/1.32)**2)
    glaze+=.094*np.exp(-((score+2.41)/1.6)**2)
glaze-=.16*np.exp(-((radius-181)/4.4)**2)
dial=np.array([250,237,206])[None,None,:]*glaze[...,None]
i=Image.fromarray(np.clip(dial,0,255).astype("u1"))
d=ImageDraw.Draw(i)
for rad,c,width in [(222,"#513321",6),(216,"#f9d27a",5),(211,"#765632",3),(183,"#9b703f",2),
                    (124,"#997345",3),(119,"#f8e9a4",3),(115,"#b59464",1)]:
    d.ellipse((224-rad,224-rad,224+rad,224+rad),outline=c,width=width)
for n in range(12):
    a=n*pi/6
    d.ellipse((221+178*sin(a),221-178*cos(a),227+178*sin(a),227-178*cos(a)),fill="#754e23")
label(d,224,168,"N Y S E",20,"#2c2825","Serif-Bold","mm")
label(d,224,292,"1792",15,"#836037","Serif","mm")
for n in range(60):
    a=n*pi/30
    def tip(r):return 224+sin(a)*r,224-cos(a)*r
    d.line([tip(209),tip(184 if n%5==0 else 198)],"#282121",7 if n%5==0 else 3)
    if n%5==0:label(d,*tip(153),str(n//5 or 12),39,"#152737","Serif-Bold","mm")
    # The shader draws all three hands on this dial at game time.
d.ellipse((209,209,239,239),"#866535")
for t in range(4):
    x=224+80*cos(t*pi/2+pi/4)
    y=224+80*sin(t*pi/2+pi/4)
    d.ellipse((x-5,y-5,x+5,y+5),"#735235","#e0bb7c",2)
    d.line((x-3,y+3,x+3,y-3),"#241a16",2)
add("clock",440,488,208,208,i)
blue,white,green,red,amber="#49bbfd","#e0f1fd","#42e8ae","#ff5744","#ffbb4a"
syms="DJT FNKY COIN WHSE BANK BULL MARA GOLD EAGL DUCK PALM CASH".split()
r=random.Random(152)
for terminal in [True,False]:
    i,d=canvas(1010,384,"#001630")
    d.rectangle((0,0,1010,65),"#00365d")
    label(d,21,32,"NYSE    /    CONSOLIDATED TRADING    •    10:09 ET",28,white)
    for n in range(12):
        x,y=(n//6)*324+14,99+(n%6)*49
        if n>5 and terminal: break
        d.line((x,y+20,x+312,y+20),"#265682")
        label(d,x,y,syms[n],28,amber,"SansMono-Bold")
        label(d,x+91,y,"%6.2f"%r.uniform(20,522),28,white,"SansMono")
        label(d,x+211,y,"%+.2f"%r.uniform(-1,1),28,red if n%3==0 else green,"SansMono-Bold")
    x=358 if terminal else 685
    for y in range(89,381,54): d.line((x,y,990,y),"#2d5270",2)
    for a in range(x,990,60):d.line((a,85,a,355),"#264861",2)
    # OHLC candles, volume and a moving average use the same screen.
    val=259
    sma=[]
    label(d,971,32,"●  OPEN",21,green,"Sans-Bold","rm")
    label(d,x+7,108,"DJT    15m",19,blue,"SansMono-Bold")
    # The quote tape and bid bars are baked into the same monitor face.
    for side in (0,1):
        for j in range(6):
            if terminal and side: continue
            start=side*324+14
            level=38+(j*23+side*53)%225
            d.line((start,116+49*j,start+level,116+49*j),
                   "#207b87" if j%3!=0 else "#9c434c",3)
    for n,value in enumerate(["376.00","374.50","373.00","371.50"]):
        label(d,979,131+54*n,value,15,blue,"SansMono","rm")
    prev=val
    for u in range(x+5,987,10):
        y=max(132,min(302,val+r.randint(-25,23)))
        c=green if y<val else red
        d.line((u,val,u,y),c,7)
        d.line((u,min(val,y)-r.randint(5,17),u,max(val,y)+r.randint(5,17)),c,2)
        d.line((u,364,u,364-r.randint(7,43)),c,6)
        prev=prev*.82+y*.18
        sma.append((u,prev))
        val=y
    d.line(sma,amber,2)
    d.line((x,318,990,318),"#58859e",2)
    if terminal:
        add("terminal",860,260,668,210,i.resize((668,210),Image.Resampling.LANCZOS))
    else:
        add("quotes",860,486,668,210,i.resize((668,210),Image.Resampling.LANCZOS))
# Single wrapped quote ribbon. The shader repeats only the horizontal coordinate.
i,d=canvas(1088,86,"#081522")
for n,s in enumerate(syms[:6]):
    label(d,n*181+4,43,s,25,white,"SansMono-Bold")
    label(d,n*181+75,43,("▲" if n%3 else "▼")+str(r.randint(15,98))+"."+str(r.randint(10,99)),24,green if n%3 else red,"SansMono-Bold")
add("ticker",440,806,1088,86,i)

# A second layout with a depth ladder for adjacent screens.
i,d=canvas(796,242,"#061733")
d.rectangle((0,0,795,50),"#052f54")
label(d,20,26,"ORDER BOOK    /    MARKET DEPTH",26,white)
for n in range(6):
    y=68+n*31
    d.rectangle((106,y-10,106+(7-n)*31,y+10),"#125f61")
    d.rectangle((690-(n+2)*33,y-10,690,y+10),"#762f40")
    label(d,12,y,syms[n],22,amber,"SansMono-Bold")
    label(d,386,y,"%5.2f"%(153.02-n*.062),22,green,"SansMono-Bold","rm")
    label(d,410,y,"%5.2f"%(153.03+n*.062),22,red,"SansMono-Bold")
    label(d,780,y,str(10*r.randint(10,900)),22,white,"SansMono-Bold","rm")
add("depth",8,956,416,60,i.resize((416,60),Image.Resampling.LANCZOS))
# The large façade banner now uses the full-width standard instead of
# a duplicate. Reclaim its row for new details and keep the same budget.
for n,street in enumerate(["Wall","Broad"]):
    i,d=canvas(720,160,"#0b553e")
    d.rounded_rectangle((6,6,713,153),13,"#096044","#f8f9ed",6)
    label(d,319,76,street,150 if not n else 135,"#fffffc","Sans-Bold","mm")
    label(d,603,60,"St",79,"#fffdf2","Sans-Bold","mm")
    # Enamel highlights on the rolled rim, mounting washers and edge.
    d.line((22,16,698,16),"#8eac9a",3)
    d.line((21,145,696,145),"#082f29",6)
    for j in (27,694):
        d.ellipse((j-8,72,j+8,89),"#052c25")
        d.ellipse((j-7,70,j+7,84),"#c7c8b5","#fffcea",2)
        d.line((j-4,81,j+4,73),"#455659",3)
    add(("wallSt","broadSt")[n],664,488+56*n,180,40,i)
i,d=canvas(720,360,"#0d131d")
for row,s in enumerate(["•1234567890-+","QWERTYUIOP[]","ASDFGHJKL:","ZXCVBNM,.?","❖    ↑←↓→"]):
    for j,k in enumerate(s):
        x,y=16+j*46+(0,17,30,54,36)[row],27+row*62
        if k==" ": continue
        d.rounded_rectangle((x,y,x+40,y+51),5,"#354451","#70818e",2)
        d.line((x+4,y+5,x+36,y+5),"#768797",3)
        d.line((x+3,y+43,x+38,y+43),"#111b24",6)
        label(d,x+20,y+23,k,24,white,"SansMono","mm")
    for j in range(2):
        x=610+j*47
        d.rounded_rectangle((x,y,x+40,y+51),5,("#266655" if row==2 else "#455054"),"#6a8290",2)
d.rounded_rectangle((99,276,257,326),6,"#34404b","#7a92a2",2)
for x0,y0,c in [(25,12,green),(40,12,green),(55,12,amber)]:
    d.ellipse([x0-4,y0-3,x0+4,y0+3],c)
d.line((73,12,690,12),"#53677a",2)
d.line((13,339,703,339),"#090e1c",5)
add("keys",664,600,180,90,i)
i,d=canvas(1308,144,"#e2d4b5")
for y in (6,132):
    d.line((0,y,1308,y),"#866441",6)
    d.line((0,y+4,1308,y+4),"#fbecbb",3)
for dx,dy,t in [(0,-2,"#fff8cd"),(2,4,"#91592e"),(0,0,"#6e4523")]:
    label(d,654+dx,73+dy,"I N   G O D   W E   T R U S T",76,t,"Serif-Bold","mm")
add("motto",440,908,436,48,i)
# Federal eagle and the gilt rosette in the dome coffers.
navy,gold,cream,deep="#132d4e","#dfae57","#ffecaf","#714518"
i,d=canvas(500,500,navy)
for radius,c,w0 in [(244,gold,8),(231,cream,3),(208,gold,5)]:
    d.ellipse((250-radius,250-radius,250+radius,250+radius),outline=c,width=w0)
for j in range(50):
    a=j*2*pi/50
    x,y=250+219*sin(a),250-219*cos(a)
    d.polygon([(x+8*sin(k*.8*pi),y-8*cos(k*.8*pi)) for k in range(5)],cream)
for side in [-1,1]:
    def feather(points,fill):
        d.polygon([(250+x*side,y) for x,y in points],fill,deep,width=2)
    for j in range(10):
        feather([(15,214+j*4),(145+4*j,115+19*j),(157+3*j,147+19*j),(43,289)],gold if j%2 else cream)
    for j in range(5):
        feather([(0,265),(16*j+6,387),(16*j-13,400)],cream)
    d.line((250,362,250+132*side,313),gold,8)
for k in range(-6,7):
    a=k*.169
    x,y=250+152*sin(a),250-152*cos(a)
    d.polygon([(x+13*sin(j*.8*pi),y-13*cos(j*.8*pi)) for j in range(5)],gold)
d.polygon([(193,227),(233,171),(212,161),(259,154),(290,179),(268,191),(306,229)],cream,deep)
d.ellipse((236,168,242,175),navy)
d.polygon([(186,225),(314,225),(301,311),(250,350),(199,311)],cream,gold,width=6)
for j in range(7):
    x=202+16*j
    d.rectangle((x-5,259,x+5,336-.63*abs(x-250)),"#a02825")
d.rectangle((194,230,306,259),"#214f7a")
for j in range(6):d.ellipse((201+j*18,240,208+j*18,248),cream)
# Laurel branch, fletching and raised wing coverts in the navy field.
for side in (-1,1):
    def unit(x,y):return 250+side*x,y
    for j in range(7):
        x,y=73+13*j,221-7*j
        d.line((unit(x,y),unit(x+12,y-1),unit(x+7,y+12)),deep,4)
        d.line((unit(x,y+1),unit(x+10,y+2)),cream,3)
    d.line((unit(38,385),unit(135,316)),cream,4)
    for j in range(4):
        x,y=57+j*20,371-j*14
        d.polygon([unit(x,y),unit(x+7,y-18),unit(x+14,y-22),unit(x+9,y-7)],gold)
        d.polygon([unit(x,y),unit(x+19,y-5),unit(x+27,y),unit(x+17,y+4)],cream)
def gilded(image):
    base=np.array(image,dtype='f')
    # Model thread and burnishing before downsampling.
    yy,xx=np.indices(base.shape[:2])
    bare=np.clip((base[:,:,0]-50)/155,0,1)
    emboss=(np.roll(bare,3,axis=0)-np.roll(bare,-3,axis=0))
    beam=np.exp(-((xx+yy*.49-image.width*.78)/67)**2)
    pattern=1+.057*np.cos(.93*xx+.19*yy)-.217*emboss+.18*beam*bare
    return Image.fromarray(np.uint8(np.clip(base*pattern[...,None],0,255)))
add("eagle",892,908,108,108,gilded(i))
v,u=(np.indices((432,432))+.5)/216-1
rad,phi=np.hypot(u,v),np.arctan2(v,u)
height=.68*np.exp(-((rad-.83)/.024)**2)+.73*np.exp(-((rad-.94)/.027)**2)
for count,where,reach,offset in [(16,.522,.254,0),(8,.284,.157,.35)]:
    lobe=(.5+.5*np.cos(phi*count+offset))**.68
    height+=1.67*lobe*np.exp(-((rad-where)/reach)**4)
height+=2.7*np.exp(-(rad/.135)**2)
# Repoussé beading, undercuts and a diagonal leaf inside each spandrel.
height+=.87*np.exp(-((rad-.881)/.034)**2)*(.51+.49*np.cos(40*phi))
height-=.52*np.exp(-((rad-.766)/.035)**2)
height+=1.45*np.exp(-((rad-1.127)/.137)**2)*np.cos(phi*2)**4
height+=.71*np.exp(-((rad-1.19)/.065)**2)*np.sin(phi*2)**8
# Scalloped acanthus leaves with paired engraved veins and a sunken
# lacquer well. Keep the outermost spandrels warm limestone.
leaf=phi*16+1.186*rad
height+=.72*np.exp(-((rad-.555)/.184)**4)*np.maximum(0,np.cos(leaf))**8
height-=.64*np.exp(-((rad-.66)/.093)**4)*np.maximum(0,-np.cos(leaf))**3
height+=.45*np.exp(-((rad-.19)/.018)**2)
# Overlapping inner florets and bronze shell fluting. Cut a fine
# channel at each petal shoulder before deriving the engraved shading.
shoulder=rad-.382-.079*np.cos(8*phi)
height+=.87*np.exp(-(shoulder/.045)**2)-.58*np.exp(-((shoulder-.054)/.021)**2)
height+=.59*(.5+.5*np.cos(24*phi))*np.exp(-((rad-.982)/.049)**2)
height+=.56*np.exp(-((rad-.115)/.015)**2)
dy,dx=np.gradient(height)
relief=np.clip(.86+.121*height+(dx+dy)*1.75+.024*np.cos(126*u+33*v),.39,1.44)
stone=np.where((rad<.872)[...,None],[208.,151.,66.],[212.,191.,151.])
well=np.exp(-((rad-.761)/.046)**4)+.66*np.exp(-((rad-.916)/.016)**4)
stone=stone*(1.-.65*well[...,None])+np.maximum(0.,height-.94)[...,None]*[15,19,18]
add("rose",1016,908,108,108,Image.fromarray(np.uint8(np.minimum(255,relief[...,None]*stone))))
i,d=canvas(260,540,"#fcfcf9")
for n in range(12):
    x=28+17*n
    d.rectangle((x,66,x+10,294),"#0477c1" if n%3!=0 else "#22aeed")
label(d,130,355,"NYSE",66,"#003875","Sans-Bold","mm")
d.rectangle((0,456,260,540),"#003361")
for n in range(5):
    x=36+47*n
    d.polygon([(x+15*sin(k*.8*pi),497-15*cos(k*.8*pi)) for k in range(5)],white)
add("post",1140,908,52,108,i)
i,d=canvas(270,540,navy)
d.rectangle((9,7,261,532),outline=gold,width=6)
d.rectangle((17,15,253,525),outline=cream,width=2)
for j in range(-2,3):
    d.polygon([(135+j*43+17*sin(k*.8*pi),72-17*cos(k*.8*pi)) for k in range(5)],gold)
for w,y,to in [(168,294,327),(124,212,269),(26,124,150)]:
    for b in (y-12,to):d.rectangle((126-w/2,b,144+w/2,b+7),cream)
    for j in range(8):
        x=135-w*.5+(w-11)*j/7
        d.rectangle((x,y,x+11,to),gold)
d.pieslice((73,145,197,255),180,360,gold)
d.line((135,95,135,119),gold,8)
label(d,135,409,"CAPITOL",43,cream,"Serif-Bold","mm")
d.line((45,453,225,453),gold,4)
for n in range(-2,3):
    x=135+n*15
    d.arc((x-22,150,x+22,249),181,359,deep,3)
d.polygon([(34,276),(135,253),(236,276)],gold)
d.line((42,281,228,281),cream,5)
for y in [38,487]:
    d.line((77,y,192,y),gold,4)
    d.polygon([(118,y),(135,y-9),(152,y),(135,y+9)],cream)
add("hillPenant",1208,908,54,108,gilded(i))
i,d=canvas(672,432,"#051929")
d.rectangle((0,0,672,54),"#144e76")
label(d,23,26,"NYSE    /    EQUITIES     •     DEPTH",30,white)
for j in range(9):
    y=82+39*j
    d.rectangle((0,y-16,666,y+17),"#0c243a" if j%2 else "#061f30")
    for s in [-1,1]:
        x=335+4*s
        a,b=sorted([x,x+s*r.randint(86,309)])
        d.rectangle((a,y-14,b,y+14),"#14554f" if s<0 else "#671f39")
    for x,t,c in [(25,syms[j],amber),(167,"%6.2f"%(341-j*.015),green),(365,"%6.2f"%(341.02+j*.02),red),(552,str(r.randint(4,439)*10),white)]:
        label(d,x,y,t,27,c,"SansMono-Bold")
add("record",1278,908,168,108,i)
Path("src/civicTiles.js").write_text("// Top-down pixel rectangles from tools/civic_atlas.py\nexport const tiles = "+json.dumps(tiles,indent=2)+";\n")
out=Path("dist/assets")
sheet.save(out/"civic-lite.webp",quality=92)
with tempfile.TemporaryDirectory() as temp:
    png=Path(temp)/"sheet.png"
    sheet.save(png)
    subprocess.run(["basisu","-file",str(png),"-ktx2","-uastc","-uastc_level","1","-mipmap","-output_file",str(out/"civic.ktx2")],check=True)
