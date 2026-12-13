"""Build linear PBR and current maps with Basis Universal 1.15.
Input: a directory containing Poly Haven Marble Cliff 04 CC0 maps
(diff, nor_gl, arm, disp) at 1k. Run tools/river_media.py first.
https://polyhaven.com/a/marble_cliff_04
"""
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import map_coordinates
import sys, subprocess
source=Path(sys.argv[1])
out=Path('dist/assets')
def encode(name,data):
    # Keep channels independent. Premultiplication corrupts the normal slopes.
    src=source/(name+'.png')
    Image.fromarray(np.uint8(np.clip(data,0,255))).save(src)
    subprocess.run(['basisu','-file',str(src),'-ktx2','-uastc','-uastc_level','2',
        '-linear','-y_flip','-mipmap','-mip_linear','-output_file',str(out/(name+'.ktx2'))],check=True)
    small=320 if name=='escarpment' else 384
    planes=[Image.fromarray(p).resize((small,small),Image.Resampling.LANCZOS) for p in np.uint8(np.clip(data,0,255)).transpose(2,0,1)]
    Image.merge('RGBA',planes).save(out/(name+'-lite.webp'),quality=94,exact=True)
def scan(name):
    return np.asarray(Image.open(source/(name+'.jpg')).resize((1024,512),Image.Resampling.LANCZOS),float)
norm=scan('nor_gl')
ao,rough,_=scan('arm').transpose(2,0,1)
albedo=scan('diff').mean(2)
disp=scan('disp')
# Pack cavity shadow into luminance. Alpha stores roughness with a relief bias.
encode('escarpment',np.dstack([norm[:,:,:2],(albedo-38)*1.27*(.22+.78*ao/255),
                                144+.92*(rough-200)+1.62*(disp-180)]))
r=np.random.default_rng(3898)
y,x=np.mgrid[:512,:512]/512
def f(w,h,u,v):
    return map_coordinates(r.standard_normal((h,w)),[v*h,u*w],mode='grid-wrap')
u=x+.015*f(10,6,x,y)+.008*f(18,14,x,y)+.0025*f(65,51,x,y)
v=y+.034*f(12,10,x,y)
ridges=sum(f(w,h,u,v)*a for w,h,a in [(11,3,.54),(29,6,.49),(66,12,.38),(131,23,.22),(216,54,.19)])
streaks=138+75*ridges+42*np.exp(-abs(ridges)*12)
flow=np.asarray(Image.open(out/'rapids.webp').convert('RGB'))
encode('whitewater',np.dstack([flow,streaks]))
