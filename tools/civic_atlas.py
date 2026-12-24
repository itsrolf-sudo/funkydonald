"""Repack public Rotunda works and draw the exchange screens. Run in the repo root.
Requires Pillow, Basis Universal 1.16+ on PATH and optional local AOC_CACHE."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageOps
from math import cos,sin,pi
from urllib.request import urlopen
from io import BytesIO
import json,os,random,tempfile,subprocess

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
for n,(name,key) in enumerate(zip(["trumbull","surrender","embarkation","baptism"],list(sources)[:4])):
    add(name,n*384+8,8,368,236,art(key))
a=art("apotheosis-washington0")
w,h=a.size
add("apotheosis",8,260,416,416,a.crop((.5*w-.45*h,0,.5*w+.45*h,.9*h)))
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
    label(d,w*1.5+2,h*1.51+3,s,int(h*1.66),"#b5976c",f,"mm")
    label(d,w*1.5,h*1.51,s,int(h*1.66),ink,f,"mm")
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
add("flag",440,260,404,212,flag)
i,d=canvas(448,448,"#ffeed5")
for n in range(60):
    a=n*pi/30
    def tip(r):return 224+sin(a)*r,224-cos(a)*r
    d.line([tip(209),tip(184 if n%5==0 else 198)],"#282121",7 if n%5==0 else 3)
    if n%5==0:label(d,*tip(153),str(n//5 or 12),39,"#152737","Serif-Bold","mm")
    if n in [52,9,38]:d.line([tip(-20),tip({52:107,9:165,38:192}[n])],"#9b371d" if n==38 else "#172733",4 if n==38 else 14)
d.ellipse((209,209,239,239),"#866535")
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
    val=272
    for u in range(x,987,7):
        y=max(95,min(307,val+r.randint(-18,17)))
        c=green if y<val else red
        d.line((u,val,u,y),c,6)
        d.line((u,365,u,365-r.randint(5,45)),c,4)
        val=y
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
add("usa",440,908,1088,108,flag.resize((1088,108),Image.Resampling.LANCZOS))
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
Path("src/civicTiles.js").write_text("// Top-down pixel rectangles from tools/civic_atlas.py\nexport const tiles = "+json.dumps(tiles,indent=2)+";\n")
out=Path("dist/assets")
sheet.save(out/"civic-lite.webp",quality=92)
with tempfile.TemporaryDirectory() as temp:
    png=Path(temp)/"sheet.png"
    sheet.save(png)
    subprocess.run(["basisu","-file",str(png),"-ktx2","-uastc","-uastc_level","1","-mipmap","-output_file",str(out/"civic.ktx2")],check=True)
