"""Bake the reception atlas with Pillow, NumPy, basisu and DejaVu.

Run python -B tools/crowd_atlas.py from the repository root. Read the
atlas with linear filtering and no colour conversion. The upper half
contains sRGB props and the lower half contains linear surface detail.
All repeating patterns are periodic over the 246 texel interior.
"""
from pathlib import Path
import math
import subprocess
import tempfile

import numpy as np
from PIL import Image

from vehicle_atlas import Tile, flag, gold, navy, white, cream, serif, polar

rng = np.random.default_rng(190282)
N = 246
v, u = (np.mgrid[:N, :N] + 0.5) / N
tau = np.pi * 2
x, y = u * 2 - 1, v * 2 - 1
r = np.hypot(x, y)
theta = np.arctan2(y, x)


def rgb(a):
    return Image.fromarray(np.uint8(np.clip(a, 0, 255) + 0.5))


def gauss(d, width):
    return np.exp(-0.5 * (d / width)**2)


def mix(a, b, mask):
    t = np.clip(mask, 0, 1)[..., None]
    return a * (1 - t) + b * t


def pass_card(vip=False):
    b = Tile('#121622' if vip else '#e4e7e5', 200, 290)
    if vip:
        for x0 in range(-290, 200, 24):
            b.line([(x0, 0), (x0+290, 290)], '#262937', 1.2)
            b.line([(x0+290, 0), (x0, 290)], '#262937', 1.2)
        for pad in (6, 10, 18):
            b.line([(pad, pad), (200-pad, pad), (200-pad, 290-pad),
                    (pad, 290-pad), (pad, pad)], gold, 1.3)
        for px in (18, 182):
            for py in (18, 272):
                b.star(px, py, 8, gold)
        for offset, size in [(-27, 6), (0, 10), (27, 6)]:
            b.star(100+offset, 67, size, cream)
        b.text(100, 102, 'PALM BEACH', 12, gold, 112, serif)
        b.text(100, 151, 'VIP', 46, cream, 138, serif)
        b.line([(31, 191), (169, 191)], gold, 2)
        b.text(100, 211, 'G U E S T', 14, gold, 116)
        b.text(100, 249, 'GALA   /   0297', 7, cream, 88)
    else:
        b.fill(0, 0, 200, 86, '#b82031')
        b.fill(0, 85, 200, 94, navy)
        b.text(100, 55, 'PRESS', 39, white, 178)
        b.fill(12, 107, 107, 222, '#a8bac6')
        b.fill(16, 110, 103, 218, '#d1dbe0')
        # Fictional thumbnail with rim light and a collared shirt.
        b.poly([(16, 218), (22, 192), (50, 181), (72, 181),
                (95, 192), (103, 218)], '#1c2a38')
        b.fill(49, 165, 70, 188, '#c5794c')
        b.poly([(40, 185), (60, 191), (78, 184), (65, 218), (54, 218)], white)
        b.poly([(54, 192), (66, 192), (62, 199), (65, 218),
                (56, 218), (58, 199)], '#812531')
        for side in [-1, 1]:
            b.oval(60 + 21*side, 153, 4, '#c47648', 7)
        b.oval(60, 150, 22, '#d89468', 30)
        b.poly([(39, 153), (36, 135), (42, 125), (52, 119), (75, 123),
                (84, 132), (81, 152), (75, 139), (50, 134), (43, 139)], '#402723')
        for side in [-1, 1]:
            b.oval(60 + 9*side, 146, 6, '#523431', 2)
            b.oval(60 + 9*side, 150, 3, '#392322', 1.6)
        b.poly([(60, 151), (63, 160), (56, 160)], '#ad6040')
        b.line([(53, 166), (62, 167), (67, 165)], '#86412d', 2)
        b.text(152, 116, 'MEDIA', 13, navy, 63)
        b.text(152, 138, 'PHOTO', 11, '#8c2443', 60)
        for j in range(5):
            b.fill(120, 155+7*j, 187-j%2*15, 157+7*j, '#394961')
        b.text(152, 205, 'P-007', 15, navy, 66)
        for j in range(18, 182, 5):
            b.fill(j, 230, j+int(rng.integers(1, 4)), 251, navy)
        b.fill(0, 261, 200, 290, navy)
        b.text(100, 275, 'CORRESPONDENT', 11, white, 147)
    b.fill(69, 12, 131, 23, '#999185', 6)
    b.fill(72, 13, 129, 22, '#191d23', 4)
    return b.result(1.4, .07)


def glass():
    b = Tile('#15171b')
    b.oval(128, 128, 125, '#363c42')
    b.oval(128, 128, 121, '#13141b')
    b.arc_text('ASPHERICAL   •   PROFESSIONAL', 112, 9, 2.05, white)
    b.arc_text('70–200 mm   F 2.8    Ø 77', 112, 9, 1.86, white, reverse=True)
    for a in (1.45, 4.72):
        b.oval(*polar(128, 128, a, 112), 3, '#d83a2e')
    rim = np.asarray(b.result(), float)
    # Black anodized ridges, nested element rims and aperture blades.
    n = (0.38 + .62 * np.maximum(0, np.cos(theta+1.93))**3)
    ring = 7 + (8 + 15*np.cos(tau*33*r)**4)*n
    ring += 107*gauss(r-.798, .005)*n+77*gauss(r-.717, .007)
    pane = ring[..., None]*[.91, .98, 1.18]
    pane = mix(rim, pane, (.819-r)*800)
    blade = (theta*9/tau + 1.17*r) % 1
    interior = 8 + r*9 + blade*10
    interior += gauss(r - .64, .028)*18 + gauss(r - .46, .009)*8
    interior *= 1-.79*np.clip((.242 - r*np.cos((theta+np.pi/9)%(tau/9)-np.pi/9))*200, 0, 1)
    lens = interior[..., None]*[.45, .81, 1.32]
    for cx, cy, rx, ry, scale, colour in [
        (-.10, -.48, .43, .145, 1, [46, 98, 139]),
        (.28, .41, .37, .16, 1, [35, 15, 60]),
        (-.08, -.20, .112, .074, 1, [7, 60, 47]),
        (-.35, -.31, .12, .09, 1, [120, 158, 179]),
        (-.26, -.25, .033, .033, 1, [195, 209, 210]),
        (.232, .28, .064, .052, 1, [64, 78, 145]),
    ]:
        q = np.hypot((x-cx)/rx, (y-cy + .21*(x-cx))/ry)
        weight = np.exp(-(q**4))*scale
        lens += weight[..., None]*colour
    lens += gauss(np.hypot(x+.12, y-.08)-.6, .013)[..., None]*[24, 47, 44]
    lens += gauss(r-.675, .012)[..., None]*[31, 42, 52]
    return rgb(mix(pane, lens, (.695-r)*600))


def shield():
    b = Tile('#875623', 206)
    body = '#d69938'
    b.fill(3, 3, 203, 253, '#ffda80', 8)
    b.fill(6, 6, 200, 250, '#704520', 6)
    b.fill(10, 10, 196, 246, body, 4)
    b.fill(16, 46, 190, 210, navy, 15)
    b.text(103, 29, 'EXECUTIVE', 17, '#47251b', 156, serif)
    b.text(103, 228, 'DETAIL', 16, '#47251b', 120, serif)
    for i in range(-3, 4):
        b.star(103+i*21, 66+i*i*.55, 7 if i else 10, cream)
    for s in [-1, 1]:
        for i in range(6):
            b.poly([(103+s*9, 99+i*8), (103+s*(78-i*4), 83+i*11),
                    (103+s*(69-i*4), 94+i*11), (103+s*12, 108+i*8)], gold)
        for i in range(8):
            a = (2.73 - i*.16)*s
            b.oval(*polar(103, 125, a, 66), 3, gold, 6)
    b.poly([(96, 107), (92, 89), (103, 82), (114, 85), (121, 94),
            (109, 94), (115, 110)], cream)
    b.poly([(72, 108), (134, 108), (129, 149), (103, 167), (77, 149)], gold)
    b.poly([(78, 113), (128, 113), (124, 145), (103, 159), (82, 145)], '#5e3019')
    b.star(103, 133, 18, cream)
    b.text(103, 183, '001', 12, white, 29)
    base = np.asarray(b.result(), float)
    ridge = gauss(x+y*.64+.12, .23) + .65*gauss(x+y*.64-.85, .10)
    return rgb(base*(.92+ridge[..., None]*.35) + ridge[..., None]*[23, 19, 27])


def screen():
    b = Tile('#061119', 384)
    # Viewfinder aimed at the portico, with corner markers and metering.
    for i in range(172):
        b.line([(0, i), (384, i)], (78+i//2, 121+i//2, 161+i//2), 1)
    b.fill(0, 165, 384, 255, '#56754a')
    b.poly([(86, 234), (123, 181), (258, 181), (290, 234)], '#c0a679')
    for sign in [-1, 1]:
        for j in range(14):
            b.oval(192+sign*(113+6*j), 146, 16+2*j,
                   '#344c30' if j%2 else '#557150', 26+3*j)
    b.fill(49, 111, 334, 177, '#d5d5ca')
    b.fill(55, 105, 328, 113, white)
    for j in range(13):
        a=66+20*j
        b.fill(a, 123, a+10, 139, '#243b47')
        b.fill(a, 148, a+10, 169, '#243b47')
    b.fill(139, 107, 246, 179, '#bdbbae')
    b.fill(181, 145, 202, 179, navy)
    for a in (146, 164, 178, 206, 220, 237):
        b.fill(a-5, 109, a+3, 181, white)
    b.fill(129, 182, 255, 186, cream)
    b.fill(132, 108, 252, 116, white)
    b.poly([(126, 109), (192, 81), (258, 109)], white)
    b.poly([(149, 105), (192, 88), (235, 105)], '#b3b9b4')
    b.line([(192, 82), (192, 44)], white, 2)
    b.fill(194, 45, 222, 58, '#ae1f33')
    b.fill(194, 45, 205, 52, navy)
    for s in [-1, 1]:
        for t in [-1, 1]:
            b.line([(192+40*s, 128+14*t), (192+40*s, 128+30*t),
                    (192+21*s, 128+30*t)], '#a3f697', 3)
    b.fill(0, 0, 384, 30, '#10151b')
    b.fill(0, 222, 384, 256, '#13161d')
    b.text(42, 15, 'AF-C', 14, white)
    b.fill(325, 10, 360, 21, white)
    b.fill(328, 12, 356, 19, '#65c490')
    b.text(192, 238, '1/500     F2.8     •      ISO 400', 16, white, 334)
    return b.result(2)


def button():
    nacre = 215 + np.cos(6*theta + 19*r)*11 + np.sin(16*x + np.sin(5*y))*10
    nacre += 31*np.sin(theta+2.8)*gauss(r-.88, .08)-52*gauss(r-.69, .04)
    button = nacre[..., None]*[1., .974, .904]
    for sx in [-1, 1]:
        for sy in [-1, 1]:
            d = np.hypot(x-sx*.255, y-sy*.255)
            button = mix(button, [39., 31., 24.], (.159-d)*65)
        thread = np.hypot(x-sx*.255, np.maximum(0, abs(y)-.239))
        button = mix(button, [193., 174., 144.], (.084-thread)*62)
        button += gauss(thread, .031)[..., None]*44
    return rgb(button)


def news():
    b = Tile('#102f60')
    b.poly([(0, 0), (256, 0), (256, 69), (0, 229)], '#c92636')
    b.oval(128, 128, 110, white)
    b.oval(128, 128, 102, navy)
    b.star(76, 138, 21)
    b.text(133, 119, '7', 136, white, 117, angle=.084)
    b.text(128, 204, 'NEWS', 17, cream, 81)
    return b.result(1.3)


def field(bx, by):
    """Wrap Fourier noise along both axes, with independent yarn scales."""
    freq = np.fft.fftfreq(N)*N
    kernel = gauss(freq, bx)[None, :]*gauss(freq, by)[:, None]
    z = rng.standard_normal(u.shape)
    z = np.fft.ifft2(np.fft.fft2(z)*kernel).real
    return (z-z.mean())/z.std()


def modulation(value, pigment=None):
    value = np.clip(value, 150, 255)
    return rgb(value[..., None]*([1, 1, 1] if pigment is None else pigment))


def grain():
    weave = 2*np.cos(tau*72*u) + 2.5*np.sin(tau*72*v)
    fibres = 3.6*field(86, 5) + 2.8*field(4, 103)
    # Reversing twill. The weft changes direction on each chevron.
    shift = np.abs(u*6%1-.5)
    wool = 229 + 9*np.sin(tau*(34*v + 5*shift)) + 3*field(21, 36)
    yield modulation(wool + weave + fibres + 2*field(90, 90))
    twill = 234 + 4*np.sin(tau*(58*v-38*u)) + 3*np.cos(tau*8*u)
    yield modulation(twill + weave + fibres + 2.2*field(7, 15))

    # Jacquard floral medallions over a bias satin binding.
    a, b = (u+v)*3, (u-v)*3
    s, t = (a % 1)-.5, (b % 1)-.5
    dist = np.hypot(s,t)
    petals = np.cos(6*np.arctan2(s,t))
    pattern = gauss(dist-.25-.095*petals,.031)*21
    pattern += gauss(dist,.09)*14+gauss(dist-.44,.011)*9
    pattern += 6*gauss(np.sin(tau*a),.19)*gauss(np.sin(tau*b),.19)
    satin = 228 + 3.2*np.cos(tau*71*v) + 1.9*field(75, 7)
    yield modulation(satin + pattern + 2*field(8, 14))
    stripe = np.cos(tau*(4*u-4*v))
    silk = 235 + 2.8*np.sin(tau*61*(u+v)) + 2*field(13, 61)
    silk -= 22*gauss(stripe-.55,.18)
    silk += 17*gauss(stripe-.15,.1)
    studs = np.hypot((a*2 % 1)-.5, (b*2 % 1)-.5)
    yield modulation(silk + 18*gauss(studs,.12) + 2.8*field(6, 6))

    # Layered hair locks with gently meandering strands.
    hair = np.zeros_like(u)
    warp = .016*np.sin(tau*v) + .004*np.sin(tau*(3*v + 2*u))
    warp += .008*np.sin(tau*(2*v-3*u))
    for detail, amplitude in [(9, 9), (24, 8), (70, 7), (104, 5)]:
        for j in range(4):
            freq = detail+j
            phase = rng.uniform()
            hair += amplitude*np.sin(tau*(freq*(u+warp)+phase))*.68
    yield modulation(225+hair+5*field(75, 3))

    # A sparse scatter of melanin flecks and tiny depressions.
    freckles = np.zeros_like(u)
    for _ in range(87):
        px, py = rng.uniform(size=2)
        distance = np.hypot((u-px+.5)%1-.5, (v-py+.5)%1-.5)
        freckles += gauss(distance, rng.uniform(.0018,.007))*rng.uniform(.05,.23)
    skin = 237 + 3.1*field(16, 16)+2.2*field(4, 5)
    skin += field(79, 89)*3.6
    yield modulation(skin, 1-freckles[...,None]*[.58,.94,1.03])
    poplin = 237 + 4*np.sin(tau*61*u)*np.sin(tau*61*v)
    yield modulation(poplin + weave + fibres*.6 + field(7, 11))
    # Warped leather grain with the edges depressed.
    a, b = (u+.003*field(9, 12))*26, (v+.004*field(16, 9))*34
    centers = rng.uniform(.09, .91, (26, 34, 2))
    near = np.full_like(u, 10)
    far = near.copy()
    for j in [-1, 0, 1]:
        for i in [-1, 0, 1]:
            ax = np.floor(a).astype(int)+i
            by = np.floor(b).astype(int)+j
            points = centers[ax % 26, by % 34]
            d = np.hypot(a-ax-points[...,0], b-by-points[...,1])
            far = np.minimum(far, np.maximum(near, d))
            near = np.minimum(near, d)
    leather = 235 + 4*field(7, 9) + 2.6*field(54, 65)
    yield modulation(leather-22*gauss(far-near,.066)+4*gauss(far-near,.14))


def complexion(height):
    """Author in millimetres around the eye line of the unposed head.
    R carries pore-scale detail for everyone. G is facial occlusion and
    B local warmth for the close civic rigs. Fade to neutral at the seam.
    """
    x, y = abs((u-.5)*364), (.5-v)*364
    def spot(dx, dy, sx, sy):
        return gauss(x-dx, sx)*gauss(y-dy, sy)
    edge = np.clip((159-np.maximum(x, abs(y)))/23, 0, 1)
    cheek = spot(74, -39, 29, 22)
    nose = spot(0, -43, 20, 16)
    # Orbital pad, lower lid fold and a little reflected cheek light.
    trough = y + 22 - .011*(x-48)**2
    upper = y - 18 + .008*(x-48)**2
    pad = gauss(x-48, 22)
    shade = -24 * pad * (gauss(upper, 7) + .84*gauss(trough, 2.2))
    shade += 12 * pad * gauss(trough-5, 3) - 15*spot(44, -9, 28, 19)
    shade += 9 * cheek + 9 * spot(0, -25, 7, 21) - 25 * spot(0, -57, 18, 6)
    # Nasolabial transition, philtrum, mouth corners and chin fold.
    shade -= 21 * spot(36-(y+61)*.42, -70, 4, 16)
    shade -= 23 * spot(0, -69, 4, 9) + 25 * spot(43, -91, 6, 7)
    shade += 9 * spot(0, -132, 25, 11) - 27 * spot(0, -110, 25, 5)
    warmth = 45*cheek + 52*nose + 22*spot(41, 8, 32, 20)
    warmth -= 22 * spot(9, -125, 57, 20)
    warmth += 4*field(9, 9) + 3*field(37, 48)
    return np.stack((height, 128 + shade*edge, 128 + warmth*edge), axis=2)


def relief(tile, material):
    """Linear pigment in R, signed warp and weft slopes in GB.

    Derive both gradients before adding gutters. Filter the height first so
    adjacent filaments don't sparkle when the garment recedes. Blend in
    slower variations in the nap for broad highlights at intermediate mips.
    """
    height = np.asarray(tile, dtype=float)[..., 0]
    if material == 13:
        return Image.fromarray(np.rint(complexion(height)).astype('uint8'))
    if material == 10:  # Reception jacquard retains its original channels.
        return tile
    def blur(a, axis, step):
        return .5*a + .25*(np.roll(a, step, axis) + np.roll(a, -step, axis))
    def lowpass(a, step):
        return blur(blur(a, 0, step), 1, step)
    fine = lowpass(height, 1)
    low = lowpass(lowpass(fine, 2), 4)
    if material == 8:
        # Narrow pressed ribs aligned with the warp of the suit.
        low += 5 * gauss(np.sin(tau * (4*u + .013*np.sin(tau*v))), .22)
    depth = (2.1, 2, 1.5, 1.7, 1.1, 1.5, 2.3, 2.5)[material-8]
    def slope(axis):
        direction = -1 if axis else 1  # Texture v runs downwards.
        d = (np.roll(fine, 1, axis) - np.roll(fine, -1, axis)) * .65
        d += np.roll(low, 3, axis) - np.roll(low, -3, axis)
        return np.clip(np.rint(direction*d*depth/2)*2 + 128, 48, 208)
    return Image.fromarray(np.stack((height, slope(1), slope(0)), axis=2).astype('uint8'))


def floor_badges():
    """Four separate 118px emblems with their own mip gutters inside tile 7."""
    trader = Tile('#eeeeeb', 200)
    trader.fill(0, 0, 200, 69, '#0a3459')
    trader.fill(0, 60, 200, 66, '#25bde3')
    for j in range(5):
        trader.fill(9+j*7, 9+j%2*8, 12+j*7, 46-j%3*5, '#37cae7')
    trader.text(116, 30, 'NYSE', 26, white, 120)
    trader.text(100, 88, 'FLOOR BROKER', 13, navy, 158)
    trader.text(100, 142, '028', 67, '#151e32', 163)
    for j in range(40):
        trader.fill(10+4.5*j, 194, 11+4.5*j+(j % 3), 216, navy)
    trader.fill(0, 228, 200, 256, '#006b79')
    trader.text(100, 242, 'E Q U I T I E S', 11, white, 119)
    patch = Tile('#122337', 200)
    for margin, color in [(0, '#b58340'), (5, '#ffde8f'), (10, '#192c41')]:
        patch.poly([(margin, 27+margin), (100, margin), (200-margin, 27+margin),
                    (188-margin, 168), (159-margin, 206), (100, 250-margin),
                    (41+margin, 206), (12+margin, 168)], color)
    patch.text(100, 57, 'SECURITY', 22, cream, 142)
    patch.line([(30, 82), (170, 82)], gold, 3)
    patch.oval(100, 141, 49, gold, 49)
    patch.oval(100, 141, 45, '#283e58', 45)
    patch.star(100, 141, 43, cream)
    patch.oval(100, 141, 13, '#b67833', 13)
    patch.star(100, 206, 9, gold)
    badge = Tile('#152435', 200)
    for w, col in [(93, '#845224'), (90, '#ffdc85'), (84, '#ba8235'),
                   (78, '#ffebaa'), (73, '#ba7936')]:
        badge.oval(100, 131, w, col, w*1.25)
    for j in range(24):
        a = j * math.pi / 12
        badge.line([(100 + w*math.sin(a),131 + w*1.25*math.cos(a))
                    for w in (48, 71)], '#e5b44b', 4)
    badge.oval(100, 132, 52, navy)
    badge.star(100, 131, 51, gold)
    badge.oval(100, 131, 15, cream)
    badge.fill(18, 39, 182, 78, cream, 7)
    badge.text(100, 58, 'SECURITY', 20, '#502611', 141)
    badge.text(100, 204, 'D E T A I L', 15, '#381912', 93)
    tile = Image.new('RGB', (246, 246))
    for i, square in enumerate((news(), trader.result(), patch.result(), badge.result())):
        art = square.resize((118, 118), Image.Resampling.LANCZOS)
        padding = np.pad(np.asarray(art), ((5,5),(5,5),(0,0)), mode='edge')
        tile.paste(Image.fromarray(padding), (128*(i%2)-5, 128*(i//2)-5))
    return tile


def main():
    swatches = [pass_card(), glass(), shield(), flag(), screen(), button(),
                pass_card(True), floor_badges(), *grain()]
    atlas = Image.new('RGB', (1024,1024))
    for i, tile in enumerate(swatches):
        if i >= 8:
            tile = relief(tile, i)
        padded = np.pad(np.asarray(tile), ((5,5), (5,5), (0,0)),
                        mode='wrap' if i >= 8 else 'edge')
        atlas.paste(Image.fromarray(padded), ((i%4)*256, (i//4)*256))
    target = Path('dist/assets')
    atlas.save(target/'reception-lite.webp', quality=96, method=6)
    with tempfile.TemporaryDirectory() as temp:
        source = Path(temp)/'reception.png'
        atlas.save(source)
        subprocess.run(['basisu', '-file', str(source), '-ktx2', '-linear',
                        '-uastc', '-uastc_level', '2', '-uastc_rdo_l', '1.08',
                        '-uastc_rdo_m', '-mipmap', '-output_file',
                        str(target/'reception.ktx2')], check=True)


if __name__ == '__main__':
    main()
