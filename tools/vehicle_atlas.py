"""Build the single motorcade texture from supersampled vector/radial models.
Run from the repository root with NumPy, Pillow, basisu and the DejaVu fonts.
Coordinates are in the local artwork plane. Rows start at the top of the file.
"""
import math
import tempfile
import subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

S = 4
tau = math.tau
cream = '#fff0c9'
gold = '#efb84c'
navy = '#0b1d3a'
night = '#081019'
steel = '#7b8998'
white = '#fcfdf7'
green = '#0a362e'
fonts = Path('/usr/share/fonts/truetype/dejavu')
serif = fonts / 'DejaVuSerif-Bold.ttf'
bold = fonts / 'DejaVuSansCondensed-Bold.ttf'
rng = np.random.default_rng(8219)


class Tile:
    def __init__(self, color, width=256, height=256):
        self.w, self.h = width, height
        self.im = Image.new('RGB', (width*S, height*S), color)
        self.pen = ImageDraw.Draw(self.im)

    def fill(self, x1, y1, x2, y2, color, radius=0):
        self.pen.rounded_rectangle(
            (x1*S, y1*S, x2*S, y2*S), radius*S, fill=color)

    def oval(self, x, y, r, color, v=None):
        if v is None:
            v = r
        self.pen.ellipse(((x-r)*S, (y-v)*S, (x+r)*S, (y+v)*S), color)

    def poly(self, points, color):
        self.pen.polygon([(x*S, y*S) for x,y in points], color)

    def line(self, points, color, width=1):
        self.pen.line([(x*S, y*S) for x,y in points], color,
                      width=max(1, round(width*S)), joint='curve')

    def star(self, x, y, r, color=white):
        self.poly([polar(x, y, k*math.pi/5, r*(.383 if k%2 else 1))
                   for k in range(10)], color)

    def text(self, x, y, content, size, color, width=None, font=bold, angle=0):
        f = ImageFont.truetype(str(font), max(2, round(size*S*1.35)))
        a,b,c,d = f.getbbox(content)
        ink = Image.new('L', (c-a,d-b))
        ImageDraw.Draw(ink).text((-a,-b), content, font=f, fill=255)
        w = round(S*(width if width else size*(c-a)/(d-b)))
        ink = ink.resize((max(1,w),round(S*size)), Image.Resampling.LANCZOS)
        if angle:
            ink = ink.rotate(-math.degrees(angle), Image.Resampling.BICUBIC, expand=True)
        i,j = round(x*S-ink.width/2),round(y*S-ink.height/2)
        self.im.paste(color, (i,j,i+ink.width,j+ink.height), ink)

    def arc_text(self, content, r, size, length, color, reverse=False, font=bold):
        for i,ch in enumerate(content):
            if ch==' ':
                continue
            a = length*((i+.5)/len(content)-.5)
            b = math.pi-a if reverse else a
            x,y = polar(128,128,b,r)
            self.text(x,y,ch,size,color,length*r/len(content)*(.47 if ch=='I' else .82),
                      font, angle=-a if reverse else a)

    def result(self, texture=0, shadow=0):
        # Evaluate paint after supersampling so fine lettering stays legible.
        im = self.im.resize((246,246),Image.Resampling.LANCZOS)
        rgb = np.asarray(im).astype('f')
        if texture:
            rgb += rng.normal(0,texture,(246,246,1))
        if shadow:
            rgb *= np.linspace(1+shadow,1-shadow,246)[:,None,None]
        return Image.fromarray(np.clip(rgb,0,255).astype('uint8'))


def polar(x,y,a,r):
    return (x+math.sin(a)*r,y-math.cos(a)*r)


def seal():
    b=Tile(navy)
    for rad,tone in [(128,gold),(125,'#65441b'),(123,cream),(121,navy),
                     (100,gold),(98,'#13274d'),(83,'#153463')]:
        b.oval(128,128,rad,tone)
    b.arc_text('SEAL OF THE PRESIDENT OF THE UNITED STATES',111,12,5.94,cream,font=serif)
    b.star(128,239,5.2,gold)
    for j in range(50):
        b.star(*polar(128,128,tau*j/50,91),4.34,white)
    for j in range(13):
        a=(j-6)*.143
        b.line([(128,111),polar(128,114,a,62)],'#c7862f',1.35)
    for j in range(13):
        b.star(*polar(128,116,(j-6)*.149,62),3.9,cream)
    for d in range(-4,5):
        b.poly([(125,138),(131,138),(134+d*4.9,188-abs(d)*1.65),
                (128+d*4.9,190-abs(d)*1.65)],white if d%2 else gold)
    for s in (-1,1):
        def q(points, tone):
            b.poly([(128+s*x,y) for x,y in points],tone)
        q([(3,107),(22,103),(68,68),(76,82),(54,127),(30,147),(10,135)],'#773e19')
        for j in range(10):
            # Individually tapered wing feathers, two ranks and upper coverts.
            y=73+j*8.5
            x=79-abs(j-4)*3.1
            q([(16,111+j*1.5),(x-6,y),(x,y-8),(x-1,y+1),(x-10,y+10),
               (20,123+j*1.1)],'#a75f26')
            q([(18,110+j*2),(x-6,y),(x,y-8),(x-3,y+2),
               (x-13,y+8)],'#f8d777')
            q([(15,110+j*2),(x*.71,88+j*6.66),(x*.70-4,96+j*6.66)],'#c68a33')
        q([(14,133),(31,144),(26,152),(34,164),(24,161),(12,143)],gold)
        for j in range(4):
            b.line([(128+s*27,153),(128+s*(25+j*3),163)],cream,1.7)
    for j in range(7):
        x,y=167+j*3,136+j*2
        b.line([(145,179),(x,y)],gold,1.14)
        b.poly([(x-4,y+4),(x,y-3),(x+1,y+3)],cream)
    b.line([(110,184),(93,161),(70,145)],'#b8b349',2)
    for j in range(6):
        x,y=75+j*5,149+j*4
        b.poly([(x,y),(x-3,y-7),(x-1,y-15),(x+3,y-8)],'#93c358')
        b.poly([(x,y),(x-9,y),(x-16,y+1),(x-12,y+5)],'#90ba3e')
    b.poly([(103,103),(119,103),(117,91),(130,88),(143,99),(151,111),
            (136,117),(120,114)],white)
    b.poly([(103,97),(117,92),(121,97),(106,98),(104,102)],gold)
    b.oval(121,94,1.4,night)
    b.poly([(99,109),(157,109),(154,142),(146,153),(128,163),(108,152),
            (102,139)],gold)
    b.poly([(102,111),(154,111),(151,142),(128,159),(105,143)],white)
    for j in range(6):
        x=106+8*j
        b.fill(x,123,x+4,156-abs(j-2.5)*5.7,'#b81c31')
    b.fill(102,111,154,125,'#22407a')
    for j in range(8):
        b.star(107+6*j,118,2.5)
    b.poly([(69,86),(73,74),(102,77),(128,74),(154,77),(183,74),(187,86),
            (157,84),(128,88),(99,84)],cream)
    b.text(128,81,"E PLURIBUS UNUM",7,navy,87,serif)
    return b.result(.9)


def flag(center=None):
    w=410 if center else 486
    f=Tile('#112551',w)
    if center:
        f.im.paste(center.resize((178*S,178*S)),
                   ((w-178)*S//2,39*S),
                   circle_mask(178))
        for x in (53,w-53):
            for y in (48,208):
                f.star(x,y,23)
        f.line([(0,1),(w,1)],gold,3)
        f.line([(0,255),(w,255)],gold,3)
    else:
        for i in range(13):
            f.fill(0,256*i/13,w,256*(i+1)/13,white if i%2 else '#ba1934')
        f.fill(0,0,.4*w,256*7/13,'#12326a')
        for j in range(9):
            for i in range(6-j%2):
                f.star((1+2*i+j%2)*.4*w/12,(j+1)*256*7/130,7.8)
    for i in range(0,w,7):
        f.line([(i,4),(i+3,4)],'#d6c7a8',.62)
        f.line([(i,251),(i+3,251)],'#ccb790',.62)
    return f.result(1.7,.045)


def circle_mask(size):
    m=Image.new('L',(size*S,size*S))
    ImageDraw.Draw(m).ellipse((0,0,size*S-1,size*S-1),255)
    return m


def fuselage():
    b=Tile(green,2240,160)
    for y in (13,147):
        b.line([(0,y),(2240,y)],'#e6bc66',4)
        b.line([(0,y*.97+2),(2240,y*.97+2)],'#f7db8b',1)
    b.text(1120,81,'UNITED STATES OF AMERICA',92,'#f8efd8',2107,bold)
    return b.result()


def white_lamp():
    b=Tile('#162035',128,256)
    for w,col in [(3,steel),(6,night),(8,'#fff8e8'),(14,'#718fa5'),(17,night)]:
        b.fill(w,w,128-w,256-w,col,15)
    for j in range(4):
        y=45+55*j
        for w,c in [(24,steel),(22,'#bcd7ef'),(19,'#243954'),(17,'#5a87af'),
                    (14,'#071830'),(12,'#becfe0'),(9,'#e4f6ff'),(6,white)]:
            b.oval(64,y,1.39*w,c,w)
        for s in [-1,1]:
            b.line([(64+s*30,y-13),(64+s*37,y-3),(64+s*37,y+6)],white,1.4)
        b.oval(54,y-9,9,white,2.4)
        b.oval(71,y+9,8,'#afccdc',2.3)
    for x in [9,117]:
        b.fill(x,23,x+2,229,white)
    for x in [19,105]:
        for i in range(36):
            b.fill(x,23+6*i,x+3,26+6*i,'#c8e6ff')
    return b.result(.87,.07)


def brake_lamp():
    b=Tile('#610407',92)
    for wall,col in [(2,'#f63b32'),(5,'#c30310'),(8,'#ffb8a1'),(9,'#fb3017'),
                     (13,'#820708'),(15,'#f32318'),(20,'#610409')]:
        b.fill(wall,wall,92-wall,256-wall,col,11)
    for y in range(25,230,10):
        b.fill(23,y,69,y+7,'#d41413',3)
        b.fill(26,y,66,y+4,'#ff4d2e',2)
        b.line([(31,y+1),(59,y+1)],'#ffaba3',1)
    for x in [5,85]:
        b.line([(x,20),(x,227)],'#ffbaa5',1.2)
    return b.result(1,.077)


def plate():
    b=Tile('#62636a',512)
    b.fill(4,5,507,252,'#fffdf0',18)
    b.fill(10,10,501,246,'#1c3559',15)
    b.fill(14,14,497,242,'#f3f5ef',13)
    b.text(256,44,'WASHINGTON, DC',28,'#b12738',270)
    b.text(256,134,'800-002',110,'#9aa1a8',411)
    b.text(253,130,'800-002',110,'#142e54',411)
    b.text(256,218,'DISTRICT OF COLUMBIA',19,'#15345b',276)
    for x in [55,457]:
        for y in [32,222]:
            b.oval(x,y,11,night)
            b.oval(x-2,y-2,8,steel)
            b.oval(x-3,y-3,5,'#dce6e6')
    for j in range(3):
        b.star(222+34*j,74,9,'#b12738')
    return b.result(1.2,.08)


def grille():
    b=Tile('#070d14',768)
    for i in range(-4,27):
        for j in range(-1,10):
            x=i*31+15.5*(j%2)
            y=j*30
            b.line([(x-15.5,y+15),(x,y),(x+15.5,y+15)],'#414e5a',6)
            b.line([(x-15.5,y+14),(x,y-1),(x+15.5,y+14)],'#aec0ca',3)
            b.line([(x-15.5,y+13),(x,y-2)],'#efefeb',2)
            b.line([(x-15.5,y+15),(x,y+30),(x+15.5,y+15)],'#77838a',4)
    for y in range(15,256,31):
        for h,t in [(7,'#303e4a'),(4,'#b3c2cb'),(2,white)]:
            b.line([(0,y+h*.5),(768,y+h*.5)],t,h)
    return b.result(1.2,.24)


def shield():
    b=Tile('#11181f',384)
    for m,c in [(1,'#7a838d'),(.977,'#f8f6e6'),(.925,'#4d555e'),(.875,'#becbd5'),(.816,'#10161c')]:
        b.poly([(192+x*m,128+y*m) for x,y in [(0,-120),(187,-96),(140,32),
              (115,62),(0,120),(-115,62),(-140,32),(-187,-96)]],c)
    for s in [-1,1]:
        for j in range(4):
            top=-85+j*44
            for k in range(2):
                w=[142,129,112,87,1]
                start,end=(0,.53) if k==0 else (.56,1)
                x0=s*start*w[j]
                x1=s*end*w[j]
                x2=s*end*w[j+1]
                x3=s*start*w[j+1]
                c=[gold,'#b62a24','#c8d3d9','#255793'][(k*2+j+(1 if s<0 else 0))%4]
                b.poly([(192+x0,128+top+abs(x0)*.125),
                        (192+x1,128+top+abs(x1)*.125),
                        (192+x2,166+top+abs(x2)*.125),
                        (192+x3,166+top+abs(x3)*.125)],c)
                b.line([(192+x0,128+top+abs(x0)*.125),(192+x1,128+top+abs(x1)*.125)],white,3)
    b.line([(192,33),(192,221)],'#a8b2bd',6)
    return b.result(.65,.23)


def wheel(emblem):
    b=Tile('#111923')
    def rim(r,w):
        for j in range(160):
            a=tau*j/160
            g=round(156+70*math.sin(6*a)+26*math.cos(a*13))
            color=(g,g+2,min(g+9,255))
            b.line([polar(128,128,a,r),polar(128,128,a+.045,r)],color,w)
    rim(121,14)
    rim(110,6)
    b.oval(128,128,103,'#364049')
    for i in range(34,103,4):
        b.pen.ellipse(((128-i)*S,(128-i)*S,(128+i)*S,(128+i)*S),outline='#505557',width=2)
    for i in range(45):
        b.oval(*polar(128,128,i*tau/45,90),2,night)
    b.oval(128,128,75,'#18202a')
    for i in range(16):
        r=i*tau/16
        def spoke(points,c):
            b.poly([polar(128,128,r+a,t) for t,a in points],c)
        spoke([(29,-.3),(107,-.108),(112,.118),(34,.325)],'#0c1218')
        spoke([(32,-.205),(113,-.074),(113,.081),(32,.199)],'#84929c')
        spoke([(35,-.156),(113,-.067),(110,-.026),(36,-.043)],white)
        spoke([(35,-.04),(110,-.026),(104,.05),(38,.092)],'#c5cdd0')
        spoke([(37,.08),(110,.053),(112,.083),(38,.164)],'#455260')
    rim(111,4)
    b.oval(128,128,43,steel)
    rim(42,4)
    for i in range(8):
        x,y=polar(128,128,tau*i/8,32)
        for w,c in [(8,night),(5.4,'#c9d7e6'),(3,steel)]:
            b.oval(x,y,w,c)
        b.oval(x-2,y-2,2.1,white)
    b.oval(128,128,23,night)
    rim(22,3)
    b.im.paste(emblem.resize((32*S,21*S)),(112*S,117*S))
    return b.result(.95,.16)


def tyre():
    b=Tile('#14161a')
    for i in range(128,0,-1):
        g=round(20+12*math.exp(-((i-104)/16)**2)+9*math.exp(-((i-82)/4)**2))
        b.oval(128,128,i,(g,g+1,g+3))
    for i in range(108):
        a=i*tau/108
        for off,c in [(0,'#0c0f13'),(.02,'#303234')]:
            b.line([polar(128,128,a+off,116),polar(128,128,a+off+.03,128)],c,2)
    for i in (83,89,93,112,116,121):
        for j,c in [(0,'#32363a'),(1,'#0c0f13')]:
            w=i+j
            b.pen.ellipse(((128-w)*S,(128-w)*S,(128+w)*S,(128+w)*S),outline=c,width=4)
    for rev,title in [(False,'EXECUTIVE  TOURING'),(True,'255 / 65 R 20   XL')]:
        b.arc_text(title,103,11,2.44,'#0c0f11',rev)
        b.arc_text(title,102,11,2.44,'#47494b',rev)
    for x in (24,232):
        b.star(x,128,7,'#48494b')
    return b.result(1.7,.16)


def tread():
    b=Tile('#0e1013')
    for i in range(6):
        x=i*43
        for j in range(-1,10):
            y=j*32+((i*13)%32)
            h=11 if i<3 else -11
            b.poly([(x,y),(x+37,y+h),(x+37,y+26+h),(x,y+26)],'#2d3033')
            b.line([(x,y+1),(x+37,y+1+h)],'#444548',2)
            b.line([(x+5,y+7),(x+28,y+h+7),(x+19,y+h+15)],'#191b1d',2)
    return b.result(2.4)


def turbine():
    b=Tile('#12181a')
    for w,c in [(128,'#4c544d'),(123,'#d2d4c8'),(121,steel),(116,'#2f3538'),
                (103,night),(89,'#353e40'),(84,'#0a0f12')]:
        b.oval(128,128,w,c)
    for j in range(29):
        a=j*tau/29
        for w,c in [(.13,'#222a2c'),(.046,'#71797b')]:
            b.poly([polar(128,128,a+j,r) for j,r in [(.21,19),(0,84),(w,84),(w+.225,17)]],c)
        b.oval(*polar(128,128,a,110),2.3,'#9c9789')
    for w,c in [(29,night),(25,'#494f50'),(21,'#333837'),(9,steel)]:
        b.oval(128,128,w,c)
    return b.result(1.68,.21)


def vents():
    b=Tile(green,512)
    for offset,c in [(4,'#1a2425'),(8,'#5a6865'),(12,'#2f4141'),(21,'#0a1113')]:
        b.fill(offset,offset,512-offset,256-offset,c,16)
    for y in range(29,229,23):
        b.fill(22,y,490,y+12,'#263230')
        b.fill(22,y,490,y+5,'#778783')
        b.fill(22,y,490,y+1,'#b9c4bc')
    for x in (95,257,418):
        b.fill(x,20,x+6,236,'#2b3935')
    for y in (15,241):
        for x in range(23,491,39):
            b.oval(x,y,4,night)
            b.oval(x-1,y-1,2.8,'#dae3da')
    return b.result(1.32,.14)


def window():
    b=Tile('#0b1f32',346)
    for x in range(346):
        edge=(math.exp(-x/48)+math.exp((x-345)/52))
        fold=edge*(1+math.sin(x*.315)*.86)
        g=round(6+5*math.cos(.042*x)+16*fold)
        b.line([(x,0),(x,256)],(g,g+13,g+23),1.5)
    b.fill(0,0,346,9,'#071420')
    b.fill(0,242,346,255,'#0d161c')
    b.fill(8,241,339,242,'#344756')
    return b.result(.58,.17)


def hatch():
    b=Tile(green)
    for d,c in [(2,'#031512'),(6,'#2b5649'),(8,green)]:
        b.fill(d,d,256-d,256-d,c,18)
    for i in range(22,242,30):
        for x,y in [(i,15),(15,i),(i,241),(241,i)]:
            b.oval(x,y,3.7,'#031a15')
            b.oval(x-1,y-1,2.5,'#5b7267')
    b.fill(39,38,217,83,gold,3)
    b.text(128,61,'CAUTION',25,night,148)
    b.text(128,102,'SERVICE PANEL',15,cream,158)
    b.poly([(122,185),(122,148),(104,148),(128,126),(152,148),(134,148),(134,185)],gold)
    b.fill(71,195,185,219,'#031a15',8)
    b.fill(77,198,180,209,steel,4)
    return b.result(.65)


def main():
    insignia=seal()
    crest=shield()
    decals=[insignia,flag(),fuselage(),flag(insignia),
            white_lamp(),brake_lamp(),plate(),grille(),
            wheel(crest),crest,tyre(),tread(),turbine(),vents(),window(),hatch()]
    sheet=Image.new('RGB',(1024,1024))
    for i,art in enumerate(decals):
        mode='wrap' if i==11 else 'edge'
        pix=np.pad(np.asarray(art), ((5,5),(5,5),(0,0)),mode=mode)
        sheet.paste(Image.fromarray(pix),(256*(i%4),256*(i//4)))
    with tempfile.TemporaryDirectory() as temp:
        png=Path(temp)/'livery.png'
        sheet.save(png)
        subprocess.run(['basisu','-file',str(png),'-ktx2','-uastc','-uastc_level','2','-uastc_rdo_l','0.9','-mipmap',
            '-output_file','dist/assets/motorcade.ktx2'],check=True)
    sheet.save(Path('dist/assets/motorcade-lite.webp'),quality=97,method=6)


if __name__=='__main__':
    main()
