"""Pack the main residences' art, textiles, plaques and displays at build time.
Run from repo root with Node, Pillow, NumPy, basisu and DejaVu fonts."""
import io,json,os,subprocess,tempfile
from pathlib import Path
from math import sin,cos,pi
from urllib.request import urlopen
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageOps

src={line.split()[0]:line.split()[1] for line in Path('licenses/residence-art.txt').read_text().splitlines() if ' https://' in line}
def fetch(k):
    local=Path(os.getenv('MUSEUM_CACHE','.'))/(k+('.json' if k=='land' else '.img'))
    return local.read_bytes() if local.exists() else urlopen(src[k]).read()
def rects(name):
    return json.loads(subprocess.check_output(['node','--input-type=module','-e',name]))
boxes=rects("""import {paintingRect} from './src/collection.js';console.log(JSON.stringify(
  Object.fromEntries([0,1,2,3,4,5,6,7,8,9,10,11,12,14,14.5,15,15.5,16,17,18,19,20,21,22,23].map(i=>[i,paintingRect(i)]))))""")
dst=Path('dist/assets')
atlas=Image.new('RGB',(2048,1024),'#142947')
def add(id,img):
    x,y,w,h=boxes[str(id)]
    img=img.resize((w,h),Image.Resampling.LANCZOS)
    for i in (-5,5,0):
        for j in (-5,5,0):atlas.paste(img,(x+i,y+j))
def canvas(w,h,bg):
    i=Image.new('RGB',(w,h),bg)
    return i,ImageDraw.Draw(i)
def label(x,y,text,size,ink,font='Serif-Bold'):
    face=ImageFont.truetype('DejaVu'+font+'.ttf',size)
    d.text((x,y),text,font=face,fill=ink,anchor='mm')
def star(x,y,r,c):
    d.polygon([(x+r*sin(k*.8*pi),y-r*cos(k*.8*pi)) for k in range(5)],c)
def satin(img):
    # Broad roll and finer bias thread, filtered to the final size.
    v,u=np.indices((img.height,img.width))
    # Warp, weft and reflected light across the high point of a fold.
    phase=u*.029+np.sin(v*.018)+.62*np.cos(u*.015-v*.005)
    highlight=np.maximum(0,np.cos(phase+.3))**5
    light=.969+.081*np.sin(phase)+.083*highlight+.044*np.cos(.32*u+v*.37)+.048*np.sin(v*1.43)
    return Image.fromarray(np.clip(np.array(img)*light[...,None],0,255).astype('uint8'))
navy,cream,gold,shade,red='#102749','#fff8df','#e5b758','#825323','#b6263b'
i,d=canvas(988,520,cream)
for row in range(7):d.rectangle((0,80*row,988,80*row+39),red)
d.rectangle((0,0,395,279),navy)
for j in range(9):
    for k in range(6-j%2):star(33+33*(j%2)+66*k,28+28*j,13,cream)
# Raised double-fold hems and joined stripes.
for y in range(40,520,40):
    x=396 if y<280 else 0
    d.line((x,y,988,y),'#913540',2)
    d.line((x,y+2,988,y+2),'#f3cfbb',1)
for x in (966,981):
    for y in range(0,520,7):d.line((x,y,x,y+4),'#d2a982',2)
add(0,satin(i))
# An embroidered version of the existing satirical seal.
i,d=canvas(1024,1024,navy)
def ring(r,ink,width=3):
    d.ellipse((512-r,512-r,512+r,512+r),outline=ink,width=width)
for r,c,w in [(507,gold,12),(490,cream,5),(458,shade,6),(449,gold,4),(385,cream,6),(371,gold,5),(360,shade,8)]:
    ring(r,c,w)
for j in range(132):
    a=j*2*pi/132
    def xy(r,da=0):return 512+sin(a+da)*r,512+cos(a+da)*r
    d.line([xy(464,-.018),xy(482,.018)],gold,9)
    d.line([xy(464,-.022),xy(481,.015)],cream,3)
    d.line([xy(95),xy(353)],'#284569',4)
for j in range(50):star(512+sin(j*pi/25)*415,512-cos(j*pi/25)*415,20,cream)
for j in range(13):star(512+sin((j-6)*.137)*277,512-cos((j-6)*.137)*277,19,gold)
for q in [-1,1]:
    def path(points,c):
        d.polygon([(512+q*x,y) for x,y in points],c,outline=shade,width=3)
    for k in range(12):
        x,y=291-3*k,310+29*k
        path([(51,441+8*k),(152,372+16*k),(x-15,y),(x+10,y-18),(x-11,y+18),(165,422+16*k),(100,502+6*k)],cream if k%2 else gold)
    for k in range(5):
        x=16+k*17
        path([(0,511),(x+10,670),(x,691),(x-15,685)],cream)
    for k in range(8):
        path([(52,677),(134+12*k,590-3*k),(145+14*k,596-2*k),(154+14*k,568-3*k)],gold)
    d.line([(512+q*75,659),(512+q*237,587)],gold,width=10)
d.polygon([(418,470),(472,343),(468,306),(529,301),(567,344),(556,375),(617,456)],cream)
d.polygon([(435,348),(488,329),(476,352),(441,361),(425,375)],gold)
d.ellipse((485,324,498,337),navy)
d.polygon([(406,432),(512,447),(618,432),(609,567),(512,636),(415,567)],cream,outline=gold,width=10)
for j in range(7):
    x=434+26*j
    d.rectangle((x-7,510,x+7,611-abs(x-512)*.62),red)
d.rectangle((419,458,604,509),'#204b77')
for j in range(6):star(436+30*j,482,12,cream)
d.rounded_rectangle((250,694,774,751),14,navy,outline=gold,width=4)
label(512,722,"E  PLURIBUS  DONALD",36,cream)
add(1,satin(i))
# Natural Earth coastline relief on a navy plotting grid.
i,d=canvas(900,554,'#0b2539')
for j in range(0,901,50):d.line((j,0,j,554),'#375361',2)
for j in range(0,555,50):d.line((0,j,900,j),'#375361',2)
for feature in json.loads(fetch('land'))['features']:
    g=feature['geometry']
    for poly in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates']):
        d.polygon([(450+2.5*a,277-2.95*b) for a,b in poly[0]],'#73a7a8',outline='#bbd7bc')
for x,y in [(258,163),(450,127),(801,177),(649,194),(247,205),(571,206)]:
    d.ellipse((x-8,y-8,x+8,y+8),'#f19029',outline=cream,width=2)
add(2,i)
# Material tag for the parallax-correct window panes.
add(3,Image.new('RGB',(24,24),'#f8edda'))
for j,s in enumerate(['CABINET ROOM','OVAL OFFICE','RESIDENCE','SITUATION ROOM','DEAL ROOM','STATE DINING ROOM','PRESS ROOM','EAST ROOM']):
    i,d=canvas(960,192,navy)
    # Enamel and a raised, two-tone brass bead catch the recessed lamp.
    for k,w,c in [(3,9,shade),(4,5,cream),(8,4,gold),(17,4,shade),(21,3,gold)]:
        d.rounded_rectangle((k,k,959-k,191-k),14,outline=c,width=w)
    for x in (42,918):
        d.polygon([(x,72),(x+10,96),(x,120),(x-10,96)],gold)
        d.line((x-7,96,x,77,x,113),cream,3)
    for x in (45,915):
        for y in (44,148):
            d.ellipse((x-9,y-9,x+9,y+9),shade,outline=gold,width=3)
            d.line((x-4,y-5,x+4,y+4),cream,2)
    label(482,98,s,min(80,1090//len(s)),shade)
    label(480,94,s,min(80,1090//len(s)),cream)
    add(4+j,i)
i,d=canvas(800,400,navy)
d.ellipse((12,8,788,392),'#245389',outline=cream,width=9)
d.ellipse((26,19,774,381),outline=cream,width=2)
d.rectangle((162,140,638,232),cream)
d.rectangle((182,122,618,139),cream)
for x in range(181,631,36):
    for y in [152,197]:d.rectangle((x,y,x+13,y+24),navy)
d.polygon([(290,140),(400,83),(510,140)],cream)
d.rectangle((301,142,499,231),navy)
for x in range(318,499,30):d.rectangle((x,140,x+12,233),cream)
d.line((400,100,400,48),cream,4)
d.polygon([(400,48),(455,52),(455,71),(400,68)],cream)
label(400,277,'THE WHITE HOUSE',47,cream)
label(400,331,'W A S H I N G T O N',21,cream)
add(12,i)
# The thin gilt liner sits inside the modeled museum frames. Successive
# inclines shade opposing edges, casting a narrow lip over the canvas.
def framed(id,img):
    width,height=boxes[str(id)][2:]
    img=img.resize((width*3,height*3),Image.Resampling.LANCZOS)
    # Glazed canvas sits just behind the gilded slip. A deeper shadow
    # under the head rail falls away in physical pixels, at atlas build time.
    yy,xx=np.indices((img.height,img.width),dtype='f')
    inset=np.minimum.reduce((xx,yy,img.width-1-xx,img.height-1-yy))
    penumbra=1.-.31*np.exp(-np.maximum(inset-14,0)/8.)-.15*np.exp(-yy/34.)
    img=Image.fromarray(np.uint8(np.array(img)*penumbra[...,None]))
    pen=ImageDraw.Draw(img)
    for q,(light,dark) in enumerate([('#462409','#8b5e21'),('#ebcc81','#6b4316'),('#ffecbb','#c09a49'),('#8f5b23','#edc57c'),('#251710','#54412b')]):
        a=q*3; b=img.width-a-1; c=img.height-a-1
        pen.line([(a,c),(a,a),(b,a)],light,3)
        pen.line([(b,a),(b,c),(a,c)],dark,3)
    # Mitered leaf corner plates inside the modelled frame.
    for x,s in [(12,1),(img.width-13,-1)]:
        for y,t in [(12,1),(img.height-13,-1)]:
            for u,v in ((3,45),(45,3),(21,21)):
                pen.polygon([(x,y),(x+s*(u//2+6),y+t*(v//2-5)),
                             (x+s*u,y+t*v),(x+s*(u//2-5),y+t*(v//2+6))],
                            '#b68737',outline='#683f1c',width=2)
                pen.line((x,y,x+s*u,y+t*v),'#ffdd96',3)
    for x in range(13,img.width-9,14):
        for y in (8,img.height-8):pen.ellipse((x-3,y-3,x+3,y+3),'#fff2b5')
    for y in range(13,img.height-9,14):
        for x in (8,img.width-8):pen.ellipse((x-3,y-3,x+3,y+3),'#fff2b5')
    add(id,img)
for j,k in enumerate(['lansdowne','lincoln','jefferson','adams']):
    framed(14+j*.5 if j%2 else 14+j//2,Image.open(dst/(k+'.jpg')).convert('RGB'))
for j,k in enumerate(['andes','lagoon','oxbow','turner','sierra']):
    framed(16+j,Image.open(io.BytesIO(fetch(k))).convert('RGB'))
markets=rects("import {tiles} from './src/civicTiles.js';console.log(JSON.stringify(tiles))")
ticker=Image.open(dst/'civic-lite.webp')
for j,k in enumerate(['quotes','terminal','depth']):
    x,y,w,h=markets[k]
    add(j+21,ticker.crop((x,y,x+w,y+h)))
# Keep the decoded RGBA fallback under the original 1024-square canvas budget.
atlas.resize((1440,720),Image.Resampling.LANCZOS).save(dst/'collection-lite.webp',quality=94,method=5)
with tempfile.TemporaryDirectory() as path:
    tmp=Path(path)/'collection.png'
    atlas.save(tmp)
    subprocess.run(['basisu','-file',str(tmp),'-ktx2','-uastc','-uastc_level','2','-uastc_rdo_l','1.15','-mipmap','-output_file',str(dst/'collection.ktx2')],check=True)
