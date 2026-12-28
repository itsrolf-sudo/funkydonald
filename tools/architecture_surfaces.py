"""Build the two residences' shared, linear relief atlas. Run from project root
with NumPy, SciPy, Pillow and the basisu 1.15 CLI. No downloaded artwork.
RG stores tangent slopes, B stores diffuse modulation and A stores inlay.
The overscan on every swatch prevents bleeding through four levels of mips.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
import numpy as np
from scipy import ndimage as nd
from PIL import Image

n = 360
v, u = (np.indices((n, n)) + .5) / n
tau = 2*np.pi
rng = np.random.default_rng(1229)
tiles = []

def noise(w, h=None):
    h = h or w
    a = nd.map_coordinates(rng.normal(size=(h,w)), [v*h,u*w], mode="grid-wrap", order=3)
    return a / a.std()

def cloud(a=4):
    return sum(noise(a*2**i)*.59**i for i in range(6))

def ridge(a, width):
    return np.exp(-np.square(a / width))

def joint(a,w=.015):
    return ridge((a+.5)%1-.5,w)

def emit(tone,h,gilt=0):
    def slope(axis):
        return (np.roll(h,1,axis)-np.roll(h,-1,axis))*.5
    # Resolve relief occlusion offline. Each azimuth contributes the
    # highest horizon seen across the adjacent pores and larger bevels.
    # A tile's height and both gradients use the same periodic boundary.
    kind=len(tiles)
    if kind not in (13,14):
        horizon=0
        for dy,dx in ((0,1),(1,0),(-1,0),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)):
            peak=0
            for step in (1,3,7,16):
                rise=np.roll(h,(dy*step,dx*step),(0,1))-h
                peak=np.maximum(peak,rise/(step*np.hypot(dx,dy)))
            horizon+=peak/np.sqrt(1+peak*peak)
        occ=horizon*.125
        # Preserve the mean exposure. Deep fluting and incised patterns
        # hold shade where a mipmapped slope alone would average to flat.
        tone=tone*np.clip(1+.86*(occ.mean()-occ),.60,1.12)
    data = np.stack([.5+slope(1),.5+slope(0),tone*.62, .055+.89*gilt+0*u],axis=2)
    tiles.append(np.pad(np.uint8(255*np.clip(data,0,1)),((12,12),(12,12),(0,0)),mode='wrap'))

dust = noise(220)
rock = .038*cloud()+.034*noise(74)+.05*dust
pits = np.maximum(noise(120)-1.22,0)**1.8
# 0 sand-cast lime plaster
# Lime bloom and pinholes in the render, burnished at the high spots.
mineral=cloud(5)
patina=np.maximum(0,-mineral-.85)
# Directional float marks, voids and lime slurry. Reuse the same noise
# fields to keep the other swatches independent of material revisions.
float_marks = ridge(mineral + .56*rock, .18) * np.tanh(nd.gaussian_filter(dust,(.6,4),mode="wrap")*5)
void = np.clip(pits*(.63+.34*patina), 0, 1.6)
# Finer dragged grooves break into short ridges where lime accumulates.
drag=nd.gaussian_filter(dust,(.58,7.),mode='wrap')*6
aggregate=np.clip(1.8*abs(drag)-1.08,0,1)*np.tanh(mineral)
float_marks+=.66*aggregate-.32*ridge(mineral,.075)
# Sand inclusions in the skim coat break the straight edge left by a
# plasterer's float. Keep the arrises smoother than the rough body.
lime=ridge(mineral-.74,.29)*np.clip(.68+2.3*rock,.16,1.)
trowel=nd.gaussian_filter(drag,(1.8,.95),mode="wrap")
scar=np.maximum(0.,np.abs(trowel)-.75)*np.clip(.86-lime,0.,1.)
emit(1+rock*.71-.181*void-.081*patina+.024*mineral+.049*float_marks+.046*lime-.091*scar,
     .86*rock-.24*void+.057*patina+.069*float_marks+.072*lime-.124*scar)
# 1 overlapping clay half-round barrel tiles, with a scalloped lip
x=6*u
roll=np.cos(tau*x)
y=v*4+roll*.069
y+=.006*mineral+.002*noise(65)
edge=joint(y,.028)
underlap=joint(x-.5,.054)
clay=joint(y-.055,.009)*(roll+.54)
oxide=.94+.044*cloud(2)-.047*patina
tile=rng.normal(size=(4,6))[np.floor(y).astype(int)%4,np.floor(x+.5).astype(int)%6]
# Efflorescence follows the raised edges and rain accumulates underneath.
bloom=joint(y-.105,.059)*np.maximum(0,mineral+.59)
rain=joint(y+.049,.067)*(.88+.38*patina)
# The edge is thicker than the body and the glaze wears to a dark
# brown slip along the crown. Keep the channel open between tiles.
roll_wear=joint(x,.113)*np.maximum(.25,.86+.31*mineral)
underlap+=.49*joint(x-.5,.129)*(.89+.13*tile)
clay+=.54*joint(y-.133,.021)*np.maximum(0.,roll)+roll_wear
# Mottled copper oxide and a tiny returned lip where two rolls meet.
clay+=joint(y-.076,.022)*(.83-.37*roll)
rain+=.44*ridge(roll+.79,.19)*np.clip(.47+mineral*.33,.14,1.)
# Small diagonal firing scars near the lower arris of selected pans.
crazing=joint(x-.26+.37*np.sin(tau*y)+.056*mineral,.018)
spall=crazing*joint(y-.097,.14)*np.clip(tile+.2,0,1)
clay-=1.28*spall
# Chip and darken the underside of the rolled clay lip. Lighter
# ground-glass specks collect in the hollows of fired clay.
rim=joint(y-.069+.006*mineral,.029)
oxide+=rim*(.122+.041*roll)-.128*underlap*rain
oxide+=.081*ridge(roll+.95,.16)*np.maximum(0,.59*mineral)
emit((.96+.79*rock+.105*tile+.192*roll-.49*edge-.26*underlap+.17*joint(y-.05,.023)
      +.084*clay+.081*bloom-.167*rain)*oxide,
     roll*2.85-edge*.64-.64*underlap+.34*rock+.78*(y%1)+.125*clay+.057*bloom)
# 2 book-matched marble with warped mineral veins
delta=cloud(3)
streak=np.sin(tau*(u+v*2)+.91*delta)
# A branching mineral seam follows the principal fault and then forks
# into thinner veins across clouded polished limestone.
branch=np.sin(tau*(u+v*2)+.91*delta+.32*mineral+.2)
fork=ridge(branch,.044)*np.maximum(0,.59+.3*delta)
marble=1.014+.057*delta+.024*noise(57)-.16*ridge(streak,.23)-.27*ridge(streak,.052)-.24*fork
marble+=.075*ridge(branch-.13,.123)-.11*ridge(streak+.28,.03)
seam=joint(u*2,.008)+joint(v*2,.008)
keystone=(abs((u*2+.5)%1-.5)+abs((v*2+.5)%1-.5))
star=np.clip((.087-keystone)*90,0,1)
filigree=ridge(keystone-.112,.008)+ridge(keystone-.135,.005)
# Acanthus darts inset in the corners of the large marble slabs. Two
# inlay widths catch different highlights from the same relief sample.
mx,my=abs((u*2+.5)%1-.5),abs((v*2+.5)%1-.5)
lance=np.maximum(mx,my)+4*np.minimum(mx,my)
leaf=np.clip((.234-lance)*64,0,1)*np.clip((keystone-.144)*65,0,1)
wire=joint(u*2-.026,.006)+joint(v*2-.026,.006)
vein=ridge(branch+.055,.022)*np.maximum(0,1-patina)
# A brecciated seam branches twice, with translucent calcite islands.
calcite=np.sin(tau*(v*3-u)+delta*1.84+.49*mineral)
branching=ridge(calcite,.047)*ridge(streak,.394)
marble+=.076*ridge(calcite-.091,.123)-.186*branching-.037*ridge(calcite,.19)
# Double brass keyline and green stone darts around the field.
wire=.81*wire+.72*(joint(2*u-.072,.008)+joint(2*v-.072,.008))*np.maximum(0,1-3*keystone)
# Thin shell fragments and inclusions in a branching mineral bed.
fossil=ridge(np.sin(tau*(u*3+v)+.9*mineral)-.34*delta,.078)*ridge(streak-.33,.29)
edge_glow=joint(2*u+.017,.007)+joint(2*v+.017,.007)
marble+=.118*edge_glow-.23*fossil+.067*fossil*mineral
# Alternate bookmatched diagonal calcite inclusions with short
# mineral fans. Stop each vein where it meets the brass keyline.
facet=np.sin(2*tau*u)*np.sin(2*tau*v)
veinlet=ridge(np.sin(tau*(u+2*v)+.83*delta+.23*facet+.15*mineral),.061)
split=veinlet*np.clip(.49+facet,0,1)
marble+=.043*facet-.181*split+.074*split*mineral
emit(marble-.39*seam-.42*star+.086*leaf+.07*vein,
     -.42*seam+.048*rock+.085*filigree+.13*leaf-.067*wire-.022*fork,
     .62*wire+.75*filigree+.51*star+.89*leaf+.19*vein)
# 3 hand-rubbed walnut, dark summerwood stripes and open grain
curl=cloud(3)*.015+noise(2,11)*.004
a=tau*(v*19+curl*12+.25*np.sin(tau*2*u+noise(2)))
fibres=noise(14,215)
wood=.99+.11*noise(3,9)+.052*noise(8,90)+.075*fibres-.22*ridge(np.cos(a),.26)+.059*np.sin(a*5)
pore=ridge(np.cos(a*3.+.8*noise(13,34)),.08)*np.maximum(noise(4,70),0)
wood+=.052*np.tanh(1.43*mineral)-.095*pore
# Feather crotch veneer. Bend growth rings into the curl around the joint.
knot=np.hypot(np.sin(tau*u)*.52,np.sin(tau*v+.21*delta))
figure=np.cos(46*knot+delta*2)*np.exp(-knot*3.)
wood+=.176*figure+.031*np.sin(a*2+figure)
# Alternating slip-matched cuts and narrow pale medullary rays.
flame=np.sin(tau*(v*8+u*2)+2*delta+.48*curl)
fleck=ridge(flame,.09)*np.maximum(0.,np.tanh(4*fibres))
wood+=.085*fleck+.056*np.tanh(1.3*flame)+.039*figure-.028*pore
# Open pores follow the undulating cut of the burl under the lacquer.
burl=np.sin(18*knot+3*curl+np.cos(3*a)*.21)*ridge(knot-.35,.187)
ray=ridge(fibres+.23*mineral,.23)*ridge(burl-.24,.29)
wood+=.114*burl+.076*ray-.055*pore
# Chatoyance around cambium ribbons. Tiny pores interrupt the
# bright band where a burl is sliced against the grain.
band=ridge(np.sin(tau*(6*v+u)+.268*mineral+3.42*knot),.24)
wood+=band*(.089-.099*pore)-.056*ridge(burl-.61,.12)
emit(wood,.185*wood+.043*fibres-.087*pore+.066*ray)
# 4 interlaced gilt rosettes in stepped octagonal coffers
x,y=u-.5,v-.5
r,theta=np.hypot(x,y),np.arctan2(y,x)
octagon=np.maximum.reduce([abs(x),abs(y),.7071*(abs(x)+abs(y))])
def bands(p,c,w):
    return sum(ridge(p-k,w) for k in c)
petal=np.cos(theta*8)
fillet=bands(octagon,[.38,.40,.47],.005)+bands(r,[.095,.32,.333],.005)
lotus=ridge(r-.20-.086*petal,.009)+ridge(r-.195+.095*petal,.007)
bead=ridge(r-.356,.012)*np.maximum(0,np.cos(theta*48))
# Repousse leaf ribs and a tiered quatrefoil boss inside each coffer.
leaf=(r<.305)*(.5+.5*np.cos(theta*16+np.sin(r*38)))**6
rose=np.maximum(0,1-r/.092)*(.65+.35*np.cos(theta*12))
cove=ridge(octagon-.438,.015)
# Pearls in the cove and fluted acanthus tips on the rosette.
pearls=ridge(octagon-.431,.014)*np.maximum(0,np.cos(theta*88))**2
fan=ridge(r-.258-.045*np.cos(8*theta),.037)*(.5+.5*np.cos(theta*56))**3
# Interwoven gilt strapwork and a punched ground on the stepped
# border. Keep the interlace separate from the central rosette.
braid=np.sin(24*theta)
lace1=ridge(r-.358-.018*braid,.0062)
lace2=ridge(r-.358+.018*braid,.0062)
twist=np.maximum(lace1,lace2)*(.86+.14*np.cos(48*theta))
shells=ridge(octagon-.456,.023)*np.maximum(0,np.cos(theta*64+.51*np.sin(octagon*114)))**3
# Quarter fans in each spandrel are carved in low relief, in the
# space between the octagonal step and the square rail.
angle=np.arctan2(.5-abs(y),.5-abs(x))
radius=np.hypot(.5-abs(x),.5-abs(y))
fan_leaf=ridge(radius-.113-.035*np.cos(angle*12),.031)*(.5+.5*np.cos(24*angle))**2
spandrel=(fan_leaf+ridge(radius-.152,.006)+.62*ridge(radius-.059,.007))*(octagon>.49)
fillet+=twist*.64+shells*.67+.91*spandrel
leaf+=.85*spandrel
emit(.80+.23*twist+.115*shells+.25*pearls+.125*fan+.34*(octagon>.399)+rock*.46-.29*ridge(octagon-.372,.017)+.19*leaf+.24*rose-.25*cove,
     .64*fillet+.33*lotus+.46*bead+np.tanh((octagon-.394)*68)+.44*leaf+.84*rose-.69*cove+.46*pearls+.34*fan,
     .84*pearls+.43*fan+fillet+lotus+bead+.58*leaf+.9*rose+.82*ridge(octagon-.455,.004))
# 5 damask runner: interlocking palmettes, trellis, woven edges
x,y=u-.5,v-.5
a=np.cos(2*tau*x);b=np.cos(2*tau*y)
lace=ridge(a+b,.092)+ridge(a+b+.23,.078)*.68
bloom=ridge(r-.192-.059*petal,.011)+ridge(r-.174+.056*petal,.008)
petals=(r<.11)*(.54+.43*np.cos(theta*10))
leaf=ridge(np.hypot(abs(x)-.346,abs(y)-.35)-.052,.018)
trefoil=ridge(abs(np.sin(2*tau*u)*np.sin(2*tau*v))-.285,.059)
fringe=ridge(r-.286,.015)*(.5+.5*np.cos(theta*40))
# Satin floral centres, scalloped guard stripe and small serrated leaves.
border=.5-np.maximum(abs(x),abs(y))
guard=ridge(border-.041,.005)+ridge(border-.091,.008)
guard+=ridge(border-.065-.013*np.sin(10*tau*(x+y)),.006)
chain=np.maximum(0,np.cos(32*theta+np.sin(19*r)*3))**4
vine=ridge(r-.294-.017*np.sin(16*theta),.025)*chain
# Split blossoms and leaf tips in the runner's negative space.
scallop=abs(np.sin(4*theta))
buds=ridge(r-.209+.043*scallop,.037)*(.5+.5*np.cos(24*theta))**2
stalk=ridge(r-.336-.024*np.cos(theta*12),.006)
bloom+=.53*guard+.66*vine+.78*buds+.64*stalk
fringe+=.38*ridge(r-.102,.016)*chain
emit(.87+.17*a*b+.086*dust+.06*noise(140,80)+.11*trefoil-.17*fringe,.16*lace+.066*dust+.071*bloom,
     .31*lace+.59*bloom+.67*leaf+petals+.17*trefoil+.68*fringe)
# 6 brushed brass, burnished highlights and faint hairline scratches
scratches=noise(4,265)
tarnish=np.clip(.41*patina+.08*dust,0,1)
# Gold leaf overlaps at hand-laid foil joints, with tiny cracks in the bole.
foil=joint(u*8+.018*delta,.024)+joint(v*8+.016*mineral,.026)
hammer=nd.gaussian_filter(dust,1.85,mode="wrap")
wear=np.clip(tarnish+np.maximum(0,.34*pits+.3*patina-.45),0,1)
# Thin crescent tool marks follow the hammer face on burnished foil.
peen=nd.gaussian_filter(mineral+hammer,2.,mode="wrap")
hammer+=.239*(ridge(peen-.87,.058)-ridge(peen-.79,.058))*(1-wear)
emit(1.03+rock*.36+.045*scratches-.29*wear-.09*foil+.147*hammer,
     .021*scratches+.17*rock-.09*wear-.055*foil+.29*hammer,wear)
# 7 running bond limestone with individual block offsets
x=u*2+.5*(np.floor(4*v)%2)
seam=joint(x,.011)+joint(4*v,.022)
tint=rng.normal(size=(4,2))[np.floor(4*v).astype(int),np.floor(x).astype(int)%2]
chips=np.maximum(0,pits+mineral*.29-1.28)
bevel=(joint(x-.016,.01)+joint(4*v-.036,.019))*(.67+.19*mineral)
shell=joint(4*v,.099)*np.maximum(0,noise(135)-.14)
# Narrow tooling lines break above the darker mortar bed. Vary
# their depth at the arris to avoid identical, ruler-straight blocks.
punch=joint(4*v+.043,.014)*np.clip(.68+.38*mineral,.03,1.)
tool=joint(x*61+np.sin(tau*4*v)*.34,.195)*np.maximum(0.,.6-.46*patina)
seam+=.35*punch+.061*tool
# Water trails originate at perpends beneath the projecting bed.
run=joint(x-.5+.013*mineral,.077)*np.maximum(0,.74-((4*v)%1))**2
seam+=.25*run*np.clip(1.+.5*patina,.04,2.)
bevel+=.29*joint(x+.021,.008)*np.clip(1.-pits,.16,1.)
emit(.985-.41*seam+.036*tint+.56*rock-.052*pits+.021*noise(7,33)+.117*bevel-.061*shell-.08*chips,
     -.38*seam+.42*rock-.026*pits+.115*bevel-.08*shell-.091*chips)
# 8 bias-cut velvet with ribbed nap
warp=noise(169,21)
# Satin warp and bands of embroidered foliage in the curtain fabric.
shoot=np.sin(tau*2*v+np.sin(tau*2*u))
vine=ridge(np.cos(tau*2*u)+.65*shoot,.135)
leaflet=ridge(r-.208-.076*np.cos(6*theta),.032)*(.55+.45*np.cos(theta*36))
fleck=.098*vine+.15*leaflet
# Satin bands over a cut pile. The third channel carries the thread
# coverage already consumed by the curtain material.
stems=ridge(np.cos(tau*2*u)-.48*shoot,.072)*ridge(np.sin(4*tau*v),.73)
embroidery=.43*stems+.48*leaflet+.23*vine
emit(.965+.087*dust+.046*warp+.047*delta+fleck,.064*dust+.039*warp+fleck+.17*stems,embroidery)
# 9 alternating parquet blocks, 5 strips per block, side chamfer
a,b=u*4,v*4
crossed=(np.floor(a)+np.floor(b))%2==0
x,y=np.where(crossed,a,b),np.where(crossed,b,a)
tint=rng.normal(size=(4,20))[np.floor(x).astype(int),np.floor(y*5).astype(int)]
boards=np.where(crossed,wood,wood.T)
seam=joint(y*5,.056)+joint(x,.014)
# Walnut basket weave with darker mitred borders, maple stringing
# and a tapered diamond at the joint where four square panels meet.
px,py = abs((2*u+.5)%1-.5),abs((2*v+.5)%1-.5)
l=np.minimum(px,py)
frame=l<.066
edge=joint(l-.064,.008)+joint(l,.006)
band=ridge(l-.043,.008)
diamond=np.clip((.134-px-py)*97,0,1)
inlay=np.where(px>py,wood,wood.T)*(.67+.27*diamond+.47*band)
veneer=np.where(frame,inlay,.99*boards+.106*tint-.43*seam)
emit(veneer-.25*edge+.31*diamond,.139*veneer-.16*edge-.093*seam*(~frame)+.099*band,band*.8+diamond*.48)
# 10 wall panelling with cockbead and raised fields
d=np.maximum(abs(u-.5),abs(v-.5))
edge=bands(d,[.375,.433,.49],.006)
# Mitred rails with a carved leaf and bead along each side.
along=np.where(abs(u-.5)>abs(v-.5),v,u)
figured=np.where((abs(u-.5)>abs(v-.5))|(d<.375),wood.T,wood)
bead=ridge(d-.402,.012)*np.maximum(0,np.cos(tau*along*36))**2
flute=ridge(d-.464,.016)*(.5+.5*np.cos(50*tau*along))**2
# Stringing and corner rosettes cut into the mitred rail.
corner=np.hypot(abs(u-.5)-.319,abs(v-.5)-.319)
filament=ridge(d-.348,.005)+ridge(d-.356,.004)
rosette=ridge(corner-.031,.005)+.84*ridge(corner,.014)
bead+=.57*filament+.81*rosette
edge+=.34*flute-.37*bead
emit(figured*(.96-.29*edge)+.24*ridge(d-.41,.012),
    .13*wood.T-.42*edge+np.tanh((.4-d)*55),.75*ridge(d-.423,.005)+.65*bead+.41*flute)
# 11 fine natural leather, cellular cracks
from scipy.spatial import cKDTree
dist=cKDTree(rng.uniform(0,1,(1700,2)),boxsize=1).query(np.dstack((u,v)),k=2)[0]
pores=np.exp(-np.maximum(0,dist[...,1]-dist[...,0])*580)
emit(.995-.116*pores+.052*delta+.039*dust,-.11*pores+.04*dust)
# 12 pin-striped silk wallpaper and acanthus scrolls
silk=np.cos(2*tau*u)
curl=2*tau*v+.91*np.sin(2*tau*u)
scroll=ridge(silk+np.cos(curl),.135)*(.5+.5*np.sin(4*tau*v)**2)
floret=ridge(r-.117-.045*np.cos(6*theta),.011)
stripe=joint(u*2,.011)+joint(u*2+.055,.006)
tendril=ridge(r-.197-.117*np.cos(4*theta),.011)
damask=(r<.316)*(.5+.5*np.cos(12*theta+np.sin(30*r)))**3
# Brocaded paired fronds on a climbing tendril. Alternate the lustre
# down either side of each spine to read as cut and uncut velvet.
spine=np.abs(x)-.285-.079*np.sin(2*tau*v)
rib=joint(16*v-spine*3.7,.131)*ridge(spine,.093)
damask+=.79*rib+.39*ridge(spine,.009)
tendril+=.37*rib
emit(.997-.092*(silk<0)+.027*dust+.075*damask,.11*stripe+.06*scroll+.017*dust+.081*tendril,
     .47*stripe+.24*scroll+.51*floret+.5*tendril+.13*damask)
# 13 sawn trim
# Shallow marks beneath pearl enamel.
stroke=noise(4,68)
lap=ridge(stroke-1.12,.17)
emit(1+rock*.59+.042*stroke-.039*lap,rock*.45+.024*stroke-.039*lap)
# 14 leaded glazing with a soft reflection of sky over trees
horizon=.49+.074*noise(7,2)+.04*noise(25,2)+.019*noise(63,4)
land=nd.gaussian_filter((v<horizon).astype(float),1.6)
# Rolled glass has slight broad distortions and a few fine seed lines.
ripple=nd.gaussian_filter(delta,(4.1,1.5),mode="wrap")
# Striae and waviness in the drawn sheet, strongest near the sash.
stria=nd.gaussian_filter(stroke,(3.7,.69),mode="wrap")
wavy=.032*stria+.11*ripple+.065*nd.gaussian_filter(mineral,7.,mode="wrap")
emit(.67+.43*v-.34*land+.028*delta,wavy,land*.75)
# 15 diamond-tufted upholstery. Stitches draw toward each gold button.
x,y=u+v,u-v
edge=joint(x,.049)+joint(y,.049)
tuck=np.hypot((x+.5)%1-.5,(y+.5)%1-.5)
nap=(np.sin(np.pi*x)*np.sin(np.pi*y))**2
button=ridge(tuck,.057)
stitch=(joint(x+.039,.009)*joint(24*y,.23)+joint(y+.039,.009)*joint(24*x,.23))
draw=ridge(tuck-.105,.097)*np.maximum(0,np.cos(14*np.arctan2(np.sin(tau*x),np.sin(tau*y))))**3
# A raised piped seam around each padded diamond and a shadow
# beneath the rolled brass rim of each button.
welt=(joint(x-.068,.017)+joint(y-.068,.017))*np.clip(tuck*6,0,1)
draw+=2.17*ridge(tuck-.079,.019)
stitch+=.53*welt
button+=.74*ridge(tuck-.047,.012)
emit(.82-.094*draw+.147*stitch+.36*np.sqrt(nap)-.23*edge+.06*dust+.13*button,
     2.2*nap-.21*draw+.09*stitch-.28*edge+.2*button+.039*dust,
     np.clip((.068-tuck)*95,0,1))
image=Image.fromarray(np.vstack([np.hstack(tiles[i:i+4]) for i in range(0,16,4)]))
dst=Path('dist/assets')
with TemporaryDirectory() as folder:
    source=Path(folder)/'architecture.png'
    image.save(source)
    subprocess.run(['basisu','-file',str(source),'-ktx2','-uastc','-uastc_level','2','-uastc_rdo_l','1.8',
        '-linear','-mipmap','-mip_linear','-output_file',str(dst/'architecture.ktx2')],check=True)
# Load the WebP with flipY off as well. Preserve independent channels.
Image.merge("RGBA", [p.resize((1024,1024),Image.Resampling.LANCZOS) for p in image.split()]).save(dst/'architecture-lite.webp',quality=96,exact=True)
