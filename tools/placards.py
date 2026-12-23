"""Hand-lettered signs for the White House grounds. Run python tools/placards.py from
the repository root with NumPy, Pillow and basisu. Stored RGB encodes sRGB.
Each face has a five-pixel bleed and a complete mip chain.
"""
from pathlib import Path
import math
import subprocess
import tempfile

import numpy as np
from PIL import Image, ImageDraw

rng = np.random.default_rng(1709)
rand = rng.uniform
N = 3
W, H = 502, 246
y, x = np.mgrid[:H, :W]
cream, ink, red, green = '#fff5d3', '#122536', '#bf271d', '#0b4430'
yellow, amber, blue = '#ffcf38', '#e98421', '#153658'

# Pen paths in a 7 by 10 grid. Independent strokes keep their irregular tips.
letters = {
    'E': ('0009','0060','0454','0969'),
    'F': ('0009','0060','0454'),
    'I': ('3039',),
    'K': ('0009','6005','2469'),
    'L': ('000969',),
    'N': ('09006960',),
    'T': ('0060','3039'),
    'V': ('003960',),
    'W': ('0019355960',),
    '!': ('3036','3839'),
    'A': ('093069','1555'),
    'D': ('0009','0030516267583909'),
    'O': ('20405162675849291807021120',),
    'P': ('0900405162634404',),
    'R': ('0900405162634404','2469'),
    'S': ('61402011021324556667491908',),
    'U': ('0007182949586760',)
}
width = {'I': .17, '!': .18, ' ': .23, 'W': .89, 'L': .58, 'E': .58}


class Board:
    def __init__(self, stock):
        self.stock = stock
        self.im = Image.new('RGB', (W*N, H*N), stock)
        self.draw = ImageDraw.Draw(self.im)

    def poly(self, points, paint):
        self.draw.polygon([(i*N,j*N) for i,j in points], paint)

    def oval(self, cx, cy, rx, ry, paint):
        self.draw.ellipse(((cx-rx)*N,(cy-ry)*N,(cx+rx)*N,(cy+ry)*N),paint)

    def stroke(self, points, paint, size=3):
        for (a,b),(c,d) in zip(points,points[1:]):
            L = math.hypot(c-a, d-b)
            if L < .1:
                continue
            i, j = (c-a)/L, (d-b)/L
            # Short, offset bristles at each end and a solid, slightly
            # varying core are painted in the direction of the stroke.
            for m in range(-4,5):
                f = m*size*.113
                lo = size*rand(-.47,-.17)
                hi = L+size*rand(.17,.47)
                q = [(a+i*t-j*f,b+j*t+i*f) for t in (lo,hi)]
                self.draw.line([(u*N,v*N) for u,v in q],paint,max(1,int(N*size*.14)))
            p = size*rand(.44,.50)
            q = size*rand(.43,.51)
            self.poly([(a-j*p,b+i*p),(c-j*q,d+i*q),(c+j*q,d-i*q),(a+j*p,b-i*p)],paint)

    def line(self, text, left, top, w, h, paint, bold=.162, slope=0, shade=None):
        # Lay out marker strokes without relying on installed typefaces.
        gap = .28
        unit = w/(sum(width.get(ch,.68) for ch in text) + gap*(len(text)-1)+.18)
        sw = min(unit,h)*bold
        start = left+.09*unit
        for ch in text:
            cw = width.get(ch,.68)*unit
            if ch!=' ':
                twist = rand(-.053,.053)
                baseline = top+(start-left)*slope + rand(-.024,.024)*h
                ht = h*rand(.94,1.02)
                for path in letters[ch]:
                    dots=[]
                    for a,b in zip(path[::2],path[1::2]):
                        u, v = int(a)/6, int(b)/9
                        px = start + (.5 if ch in 'I!' else u)*cw - (v-.45)*twist*ht
                        py = baseline + v*ht + (u-.5)*twist*cw
                        dots.append((px+rand(-.5,.5),py+rand(-.6,.6)))
                    if shade:
                        self.stroke([(a+2.4,b+3.1) for a,b in dots],shade,sw*1.14)
                    self.stroke(dots,paint,sw*rand(.94,1.06))
            start += cw+gap*unit

    def wash(self, colour):
        for j in range(22):
            y0 = 17+j*10
            self.stroke([(rand(10,16),y0),(250,y0+rand(-2,2)),(rand(482,492),y0+rand(-4,1))],colour,16)
        for j in range(40):
            x0 = rand(15,390)
            y0 = rand(6,12) if j%2 else rand(231,238)
            self.stroke([(x0,y0),(x0+rand(4,60),y0+rand(-1,1))],colour,rand(.4,1.8))

    def pine(self, cx, cy, h, colour):
        self.stroke([(cx,cy),(cx,cy-h)],colour,h*.045)
        for i in range(7):
            y0 = cy - h + i*h*.103
            for s in (-1,1):
                a = cx+s*h*(.104+i*.028)*rand(.85,1.05)
                self.poly([(cx-s*h*.026,y0),(a,y0+h*.234),(cx,y0+h*.165)],colour)
                self.stroke([(cx,y0+h*.08),(a,y0+h*.22)],colour,h*.026)

    def rays(self, cx, cy, rad, paint, n):
        for a in np.arange(n)*math.tau/n:
            self.stroke([(cx+math.cos(a)*r,cy+math.sin(a)*r) for r in
                         (rad,rad*rand(1.14,1.31))],paint,3.1)


def parks():
    b=Board('#d1ad7a')
    b.wash('#f4e5bd')
    b.oval(403,98,50,51,'#f7a02e')
    b.rays(403,98,56,amber,12)
    b.pine(352,195,89,'#5f8340')
    b.pine(445,200,101,'#244e36')
    b.pine(396,212,149,green)
    b.stroke([(332,196),(392,208),(464,197)],green,5)
    b.line('SAVE OUR',29,43,297,55,red,.177,-.033)
    b.line('PARKS',28,120,291,79,green,.193,-.022)
    b.stroke([(31,220),(168,214),(310,215)],red,6.3)
    return b


def wild():
    b=Board('#b98954')
    b.wash('#104a4b')
    b.oval(109,100,69,69,'#ef812e')
    for y0 in range(77,139,11):
        b.stroke([(43,y0),(181,y0)],'#ffd15b',4)
    b.poly([(22,167),(65,110),(81,127),(111,65),(161,140),
            (175,117),(200,168),(156,191),(69,188)],ink)
    b.poly([(78,129),(111,64),(146,116),(121,103),(117,121),(104,96)],cream)
    b.poly([(39,143),(65,110),(80,127),(68,123),(60,135),(58,126)],cream)
    b.poly([(120,138),(175,117),(202,167),(168,135),(151,148)],'#457383')
    b.stroke([(28,179),(190,182)],cream,5)
    for cx,cy,w in [(110,193,75),(86,201,39),(126,211,23)]:
        b.stroke([(cx-w,cy),(cx+w,cy-2)],'#8cbfb3',3)
    b.pine(51,200,71,ink)
    b.pine(173,201,51,ink)
    b.line('KEEP IT',210,45,260,55,cream,.166,-.04)
    b.line('WILD',210,124,256,78,yellow,.196,-.03,ink)
    return b


def rivers():
    b=Board('#f1e7ce')
    b.line('LET RIVERS',27,29,450,60,blue,.165,-.009)
    b.line('RUN',27,119,218,87,'#006a82',.201,-.028)
    b.oval(405,159,44,45,yellow)
    b.poly([(268,160),(318,111),(341,139),(370,103),(416,144),
            (451,127),(489,163)],'#367a7b')
    b.poly([(349,127),(371,103),(391,121),(371,115),(370,121),(366,117)],cream)
    b.poly([(262,164),(486,158),(403,176),(455,181),(484,201),
            (472,223),(284,223),(356,206),(366,192),(306,185),
            (357,171)],'#1d9fc5')
    b.stroke([(262,165),(437,161),(376,170),(351,178),(455,192),(486,213)],blue,6)
    b.stroke([(343,190),(407,198),(424,208),(398,218)],cream,5)
    b.stroke([(290,217),(371,205),(334,208)],blue,4)
    b.stroke([(271,170),(304,176),(283,182)],'#56b8ba',3)
    b.pine(451,174,71,green)
    b.pine(470,184,40,green)
    return b


def trees():
    b=Board('#dcb480')
    b.line('TREES',27,38,268,69,green,.201,-.042)
    b.line('PLEASE!',25,143,301,66,'#901b19',.163,-.035)
    b.stroke([(30,129),(254,114),(313,116)],cream,6)
    b.oval(397,215,70,6,green)
    b.poly([(377,214),(389,186),(380,102),(408,98),(403,181),(418,215)],'#4d3019')
    for cx,cy,rad in [(392,80,54),(358,102,44),(428,111,48),(427,68,34)]:
        b.oval(cx,cy,rad,rad,green)
        for _ in range(40):
            a=rand(0,math.tau)
            k=rand(.54,.98)*rad
            px, py = cx+math.cos(a)*k,cy+math.sin(a)*k
            b.oval(px,py,rand(4,13),rand(3,10),rng.choice([green,'#276639','#639d36']))
    for tx, ty in [(345,105),(369,74),(399,81),(452,92),(441,131)]:
        b.stroke([(394,158),(tx,ty)],'#4d3019',7)
        b.stroke([(397,160),(tx+3,ty+6)],'#9f6b30',2)
    for a,b0 in [(330,164),(423,184),(462,165)]:
        b.poly([(a,b0),(a+7,b0-14),(a+17,b0-19),(a+11,b0-5)],green)
    return b


def polar(cx, cy, angle, radius):
    return cx + math.sin(angle)*radius, cy + math.cos(angle)*radius


def future():
    b=Board('#c89059')
    b.wash('#ad281e')
    b.stroke([(99,225),(95,167),(99,109)],green,9)
    for i in (-1,1):
        a=95+i*69
        b.poly([(95,200),(a-i*33,164),(a,163),(a-i*26,192)],green)
        b.stroke([(97,198),(a-i*14,173)],'#6f9637',2.6)
    for i in range(18):
        theta=i*math.tau/18
        b.poly([polar(95,98,theta+angle,r) for angle,r in
                [(-.29,28),(-.13,58),(0,rand(67,77)),(.12,59),(.30,29)]],
                yellow if i%2 else '#efa520')
    b.oval(95,98,37,37,'#402735')
    for j in range(71):
        b.oval(*polar(95,98,j*2.4,math.sqrt(j)*4),1.9,2.4,'#ac6630')
    b.line('OUR PARKS',182,52,290,50,cream,.184,-.03)
    b.line('OUR FUTURE',170,137,303,55,yellow,.191,-.028)
    b.stroke([(180,209),(316,208),(460,201)],cream,4)
    return b


def reverse(i):
    b = Board(['#bf925e', '#e1d5b8', '#c99f6d'][i])
    # Creases and old tape residue where the sheets were torn from cartons.
    if i == 0:
        for a in (113,387):
            b.stroke([(a,0),(a-2,246)],'#896142',1.5)
            b.stroke([(a+3,0),(a+2,246)],'#dfad7a',2)
    elif i == 1:
        b.stroke([(0,46),(331,42),(502,47)],'#ccbea3',2)
        b.stroke([(0,48),(334,44),(502,49)],'#f4e3bc',1)
        b.poly([(0,246),(41,246),(0,204)],'#ac8d6c')
        b.poly([(1,244),(36,245),(0,207)],'#e1c8a4')
    else:
        b.poly([(0,90),(502,77),(502,133),(0,148)],'#b58b59')
        b.stroke([(0,129),(502,104)],'#765139',2)
        b.stroke([(0,132),(502,107)],'#e8bc83',3)
        for j in range(20):
            a=rand(0,W)
            z=rand(97,137)-a/25
            b.stroke([(a,z),(a+rand(5,56),z-1)],'#c29662',rand(.5,1.6))
    for _ in range(2):
        a = rand(32,445)
        z = rand(18,222)
        for j in range(7):
            b.stroke([(a+j*3,z+rand(-6,6)),(a+j*3,z+rand(9,14))],'#a98a61',.8)
    return b


def noise(w, h):
    a = rng.standard_normal((h,w)).astype('f')
    return np.asarray(Image.fromarray(a).resize((W,H),Image.Resampling.BICUBIC))


def surface(board, i):
    # A little paint lift, scuffing, aging and grain. Paper fibres break
    # up the contour of each stroke and leave subtle dry-brush pinholes.
    painted = np.asarray(board.im.resize((W,H),Image.Resampling.LANCZOS),float)
    stock = np.asarray(Image.new('RGB',(1,1),board.stock))[0,0].astype(float)
    bend = .37*noise(59,38)+.29*noise(231,134)
    a = np.clip(np.rint(x+bend),0,W-1).astype(int)
    b = np.clip(np.rint(y+.42*noise(81,54)+.28*noise(151,109)),0,H-1).astype(int)
    color = painted[b,a]
    ripples = np.sin((x+.14*noise(23,8))*1.85) * (3 if i in (1,3,5) else 1.24)
    edge = np.minimum.reduce([x,y,W-1-x,H-1-y])
    scuff = np.maximum(0,noise(117,181)-1.6)*.26
    scuff += np.maximum(0,noise(281,98)-2.1)*.41
    scuff += np.exp(-edge*.25)*rng.random((H,W))
    scuff = np.clip(scuff,0,1)[...,None]
    color = color*(1-scuff)+stock*scuff
    paper = .022*noise(18,11)+.015*noise(37,26)+.014*noise(201,39)+.016*noise(48,166)
    paper += .020*rng.standard_normal((H,W))
    paper -= (.054*noise(81,63)+.19)*np.exp(-edge*.19)
    color *= 1+paper[...,None]
    color += ripples[...,None]
    # Sparse short, dark reclaimed fibres.
    color -= np.maximum(0,noise(367,204)-1.78)[...,None]*22
    return np.clip(color+.5,0,255).astype('uint8')


def main():
    boards = [parks(),wild(),rivers(),trees(),future(),*(reverse(i) for i in range(3))]
    atlas = Image.new('RGB',(1024,1024))
    for i,board in enumerate(boards):
        tile = surface(board,i)
        pixels = np.pad(tile,((5,5),(5,5),(0,0)),mode='edge')
        atlas.paste(Image.fromarray(pixels),((i%2)*512,(i//2)*256))
    target = Path('dist/assets')
    atlas.save(target/'placards-lite.webp',quality=93,method=6)
    with tempfile.TemporaryDirectory() as folder:
        source = Path(folder)/'boards.png'
        atlas.save(source)
        subprocess.run(['basisu','-file',str(source),'-ktx2','-linear',
                        '-uastc','-uastc_level','2','-uastc_rdo_l','1.2',
                        '-uastc_rdo_m','-mipmap','-output_file',
                        str(target/'placards.ktx2')],check=True)


if __name__=='__main__':
    main()
