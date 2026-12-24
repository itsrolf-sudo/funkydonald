"""Bake the district light lattice. Run with Python, numpy, scipy and node."""
import numpy as np,subprocess,gzip,json
from scipy.ndimage import gaussian_filter as blur, map_coordinates, shift
data=subprocess.check_output(["node","tools/civic-light.mjs"])
shape=(36,152,112)
n=np.prod(shape)
solid=np.frombuffer(data[:n],np.uint8).reshape(shape)
def depths(offset, count, columns):
    size=(110*columns+2)*3*906*count
    return np.frombuffer(data,np.uint8,size,offset).reshape(count,906,-1).astype("f")/28,offset+size
capitol,n=depths(n,4,3)
exchangeHall,n=depths(n,2,2)
lamps=json.loads(data[n:])
y,z,x=np.ogrid[0:36,0:152,0:112]
x,z,y=76+(x+.5)*48/112,-148+(z+.5)*66/152,-.25+(y+.5)*20/36
def field(bit):
    return ((solid&bit)!=0).astype("f")
def g(t,w):
    return np.exp(-(t/w)**2)
# Local crevice darkening plus a broader ambient penumbra. Portal and window
# light may diffuse through openings, but cannot travel through solid walls.
occlusion=field(1)
# Occlusion of the upper hemisphere. Accumulate the largest blocker
# along each ray to avoid counting the rear face of a solid twice.
close=blur(occlusion,.56)
mid=blur(occlusion,1.04)
wide=blur(occlusion,2.96)
shade=np.zeros(shape,dtype='f')
for i in range(10):
    theta=i*np.pi*.2
    ray=np.array([.52 if i%2 else .874,np.cos(theta),np.sin(theta)])
    seen=np.zeros(shape,dtype='f')
    for k,grid in enumerate((close,mid,wide)):
        blocker=shift(grid,-ray*(1.22,2.45,4.5)[k],order=1,mode="constant")
        seen=np.maximum(seen,blocker*(1.-k*.126))
    shade+=seen*.1
cavity=np.clip(1.085-.341*close-.445*mid-.261*wide-.269*shade,.132,1.)
permeable=1-.93*occlusion
def transport(a):
    v=a.copy()
    for _ in range(22):
        v=np.maximum(a,permeable*blur(v,.91)*.971)
    return blur(v,.78)
room=(abs(x-99)<18.9)&(abs(z+136.4)<6.9)&(y<8)
market=(abs(x-102)<7.5)&(abs(z+104)<4)&(y<7)
rot=(x-99)**2+(z+137)**2
# Emitters use mesh tags, including individual bulbs, glazing and monitors.
warm=transport(field(2)*.616)
cool=transport(field(4)*.798+field(8)*.331)
# Trace the warm, finite-size source through the architectural voxel
# field, excluding the fixture and the receiving surface. This keeps
# light off the backs of solid partitions and under projecting galleries.
def lamp(X,Y,Z,radius,energy):
    d=((x-X)**2+(z-Z)**2+(y-Y)**2*.52)/(radius*radius)
    section=np.nonzero(d<29.)
    probe=np.array(section,dtype='f')
    target=np.array([(Y+.25)*36/20-.5,(Z+148)*152/66-.5,(X-76)*112/48-.5])[:,None]
    delta=target-probe
    reach=np.linalg.norm(delta,axis=0)
    blocker=np.zeros_like(reach)
    for step in np.arange(1.08,reach.max(initial=0.),.81):
        use=reach>step+.85
        if not np.any(use):break
        pos=probe[:,use]+delta[:,use]*(step/reach[use])
        # The penumbra widens with the gap between blocker and receiver.
        softness=np.clip(.615*step/reach[use]+step*.092-.24,0.,1.)
        edge=map_coordinates(close,pos,order=1)
        far=map_coordinates(mid,pos,order=1)
        blocker[use]=np.maximum(blocker[use],edge+(far-edge)*softness)
    intensity=np.maximum(0.,(1.+d[section])**-1.5-.0061)
    warm[section]+=energy*intensity*(1.-.77*np.minimum(1.,1.27*blocker))
for X,Y,Z in lamps:
    lamp(X,Y,Z,1.26,.79)
    # Pools below the real lanterns follow the path instead of the
    # axis of the building. Slightly wider near the ground.
    warm+=.241*g(y-.06,1.21)*g(np.hypot(x-X,z-Z),1.68)*(1.-mid)
for X,Y,Z in [(85,5.25,-136),(113,5.25,-136),(91.5,4.35,-137),(106.5,4.35,-137)]:
    lamp(X,Y,Z,1.42,.94)
for s in (-1,1):
    lamp(99+s*2.823,2.303,-130.08,.87,.65)
    lamp(102+s*1.868,2.067,-99.656,.81,.61)
    # Bronze shades on the Exchange rear wall and the shaded loggia.
    for dx in (2.19,6.858):
        lamp(102+s*dx,3.547,-107.113,.78,.63)
    lamp(102+s*1.862,2.905,-106.489,.75,.42)
    # Frame the marble tablets behind the Speaker and the carved figures
    # across the gallery with reflected pools below the gilded cornice.
    for wing in (-14,14):
        warm+=.435*g(x-99-wing-s*2.68,1.52)*g(z+142.1,1.13)*g(y-4.41,2.116)
    for v in (-1,1):
        lamp(99+s*3.877,4.01,-137+v*3.877,1.2,.72)
for s in [-1,1]:
    warm+=.26*g(abs(x-99)-3.75,1.82)*g(z+137+s*3.75,1.82)*g(y-3,.97)
warm+=.24*g(x-102,5.8)*g(y-6.29,2.6)*g(z+97.5,2.3)
warm+=.58*g(x-102,2.6)*g(z+107,1.92)*g(y-3,2.68)
# Backlit drum, segmented skylight and clerestory bounce. Keep the streak
# channel separate from ambient illumination so it fades after sunset.
wash=g(np.sqrt(rot),5.7)*g(y-9,11)
floor=g(x-102,5)*g(z+104,3)*g(y-4,6)
cool+=.285*wash+.31*floor+.101*room+.062*market
# Reduce the spread of small light sources, then add the halo of each.
# Warm reflected light grazes the stone and brass at the base of the
# columns. All these terms are baked into the existing four channels.
warm+=.18*blur(field(2),1.34)
for s in [-1,1]:
    for j in range(4):
        warm+=.42*g(x-99-s*(1+2*j),.84)*g(z+127.64,.92)*g(y-.61,2.38)
    for j in range(3):
        warm+=.51*g(x-102-s*(1.19+2.38*j),.77)*g(z+97.5,.93)*g(y-.57,2.04)
    # Picture lamps, brass niches and sconces in the galleries.
    warm+=.59*g(x-99-s*5.1,1.44)*g(z+137,3.1)*g(y-4.6,1.64)
warm+=.388*g(np.sqrt(rot)-5.23,1.54)*g(y-4.07,1.28)
# Grazing light picks out the bronze rail and the relief above the
# gallery. The lanterns are in the low bays of the cast iron drum.
theta=np.arctan2(z+137,x-99)
rad=np.sqrt(rot)
warm+=g(rad-5.53,.97)*g(y-7.62,1.14)*(.29+.105*np.cos(8*theta))
cool+=g(rad-4.3,1.78)*g(y-10.9,2.71)*(.185+.149*np.cos(theta*24))
warm+=.285*g(x-102,1.59)*g(y-4.32,1.29)*g(z+107.31,.83)
warm+=.27*g(x-102,6.43)*g(z+107,1.37)*g(y-2.96,2.56)
# Terminals throw a cool stripe against the darker timber. The
# monitor bounce is taken from actual front panels, not doors or art.
display=field(8)
cool+=.343*blur(display,(1.18,1.69,1.69))+.135*blur(display,.75)

# Project the real aperture spacing through the grid. Trace only as far
# as the light source, attenuating the rays behind desks, statues, columns
# and curtains. The final softened result is also used by the haze shader.
def transmit(light,dx,dy,dz,reach):
    section=np.where(light>.007)
    frac=np.broadcast_to(reach,shape)[section]
    zyx=np.array(section,dtype='f')
    ray=np.array([[dy*36/20],[dz*152/66],[dx*112/48]],dtype='f')
    blocked=np.zeros_like(frac)
    for t in np.arange(.51,17.1,.4):
        visibility=np.clip((frac-t-.42)*2.18,0,1)
        if visibility.max(initial=0)==0:break
        edge=map_coordinates(occlusion,zyx+ray*t,order=1,mode='constant')
        penumbra=map_coordinates(close,zyx+ray*t,order=1,mode='constant')
        block=edge+(penumbra-edge)*min(.86,.09*t)
        blocked=np.maximum(blocked,block*visibility*(1.-.013*t))
    light[section]*=1.-.856*blocked
    return light
sun=np.zeros(shape,dtype='f')
def panes(a,w,n):
    nearest=np.clip(np.round(a/w),-n,n)*w
    return a-nearest
for s in [-1,1]:
    # Seven side windows and the shadow of their transoms.
    reach=18.51-(x-99)*s
    u=panes(z+136-.35*reach,1.914,3)
    v=y+.54*reach-3.612
    bars=(.49+.51*np.clip(abs(u)*5,0,1))*(1.-.36*g(panes(v-.1,.88,1),.158))
    light=.96*g(u,.558)*g(v,1.72)*bars*g(reach,8.21)*(reach>0)
    sun+=transmit(light,s,.54,-.35,reach)
    cool+=.31*g(reach,3.67)*g(z+136,5.83)*g(y-3.46,3.11)
# The exchange skylight is divided into glazed lights by the deep ribs.
reach=6.6-y
u=x-102+.344*reach
v=z+104-.435*reach
bars=(1.-.47*g(panes(u,.991,4),.132))*(1.-.48*g(panes(v,.668,2),.106))
opening=np.clip((4.62-abs(u))*2.2,0,1)*np.clip((2.16-abs(v))*2.12,0,1)
sun+=transmit(.92*bars*opening*(reach>.12),.344,1.,-.435,reach)
# Light fans from the inward-facing ring at the base of the dome.
reach=10.94-y
u=x-99+.33*reach
v=z+137-.59*reach
rim=np.hypot(u,v)
angle=np.arctan2(v,u)
bar=.24+.76*(.5+.5*np.cos(angle*24))
light=g(rim-4.29,.84)*bar*g(np.sqrt(rot),7.37)*(reach>0)*(v<.5)
sun+=transmit(1.31*light,.33,1.,-.59,reach)
# A fan of light below the actual skylight and diffuse uplight from
# the sunlit pavement into the lantern. Keep all work in this bake.
# Retain definition at the aperture, soften streaks on the floor.
sun=blur(sun,.29)
sun+= (blur(sun,(.482,.531,.531))-sun)*np.clip(1.-y*.163,0,1)
grazing=sun*(.43*mid+.36*close+.35*wide)
warm+=.49*blur(grazing,(1.52,2.21,2.21))
cool+=.115*blur(sun,1.57)+.21*blur(grazing,3.15)
cool+=.137*g(np.sqrt(rot)-3.95,.77)*g(y-12.27,2.66)
warm+=.193*g(np.sqrt(rot),3.84)*g(y-16.,3.11)
cool+=.121*g(x-102,4.36)*g(y-5.68,1.71)*g(z+104,2.03)
# Two diffuse transfers in free space, with a shorter vertical step for
# non-cubic voxels. Material IDs and emitter tags come from the meshes.
# Assign a mixed cell only one albedo so crossed trim cannot add energy.
pearl,amber,leaves=field(32),field(16),field(64)
albedo=(.805*pearl+.39*amber+.235*leaves)/np.maximum(1.,pearl+amber+leaves)
def bounce(flux):
    step=flux
    for _ in range(4):
        step=blur(step,(.73,.938,.938))*(.988-.627*occlusion)
    return step
def exchange(energy):
    indirect=bounce(energy)
    return 1.37*indirect+.72*bounce(indirect*albedo)
# Keep the light from the drum and exchange skylight in the daylight
# channel. The oil lamps, picture lights and bronze reflect at dusk too.
cool+=exchange((cool+1.28*sun)*albedo)
warm+=exchange(warm*albedo+.28*field(2)+.16*amber*sun)
# A broad contact term flanked by a sharper undercut below cornices.
lip=shift(close,(-.86,0,0),order=1,mode="nearest")
# A second short-range lobe picks up statue feet, chair rails, tree
# roots and the thin undersides of capitals before downsampling to RGBA.
horizon=np.zeros_like(cavity)
for dz,dx in ((0,1),(1,0),(0,-1),(-1,0)):
    horizon+=.25*shift(close,(-.43,dz,dx),order=1,mode='nearest')
shelter=np.maximum(0,horizon-.34*wide)
occluded=np.clip(.167*lip*mid+.28*shelter*(1.-close),0,.31)
cavity=np.clip(cavity+.23*cavity*(1.-cavity)-occluded,.119,1.)
# Narrow rim of reflected light from the stone terrace under the arcade.
for X,Z,span in ((99,-127.92,8.5),(102,-97.89,7.2)):
    wash=g((x-X)/span,.945)*g(z-Z,1.58)
    cool+=.157*wash*g(y-1.6,2.15)*(1.-horizon)
    warm+=.22*wash*g(y-5.98,1.55)*(1.-mid)
# A shallow wash below the cut stone ledges. Fit the footprint to
# each projecting base so the flutes stay legible between light pools.
for center,pitch,pairs,front in [(99,2.,4,-127.92),(102,2.38,3,-97.89)]:
    nearest=np.clip(np.floor((x-center)/pitch),-pairs,pairs-1)+.5
    column=g(x-center-nearest*pitch,.49)*g(z-front,.57)
    warm+=.253*column*g(y-1.92,2.23)
    cool+=.122*g(x-center,pitch*pairs)*g(z-front-.28,1.38)*g(y-5.55,1.1)
# A single shoulder protects the bright ceiling wells from clipping.
def compress(v):
    peak=np.maximum(0,v-.76)
    return np.minimum(v,.76)+.24*peak/(peak+.24)
warm,cool,sun=map(compress,(warm,cool,sun))
grid=np.stack([cavity,np.sqrt(warm),np.sqrt(cool),sun],-1)
# Reuse ten of 36 slices for detailed floor lighting. The diffuse field
# above the ground storey changes slowly, so store it at half vertical
# density. The wings and broker desks still have the full 55.6 cm pitch.
def paving(hill, heights, cx, cz, width, depth, columns):
    h,w=heights.shape[1:]
    Z,X=np.ogrid[:h,:w]
    Z=cz+(Z.astype("f")+.5-h/2)*depth/(h-6)
    X=cx+(X.astype("f")+.5-w/2)*width/(w-6)
    def reduce(field):return field.reshape(h//3,3,w//3,3).mean((1,3))
    over=heights[0]
    # Integrate nine subpixels. Penumbrae grow with clearance.
    foot=blur(reduce(np.exp(-np.maximum(0.,over-.12)*6.15)),.45)
    low=blur(reduce(np.exp(-over*1.52)),1.42)
    shade=blur(reduce(np.exp(-over*.53)),3.18)
    if hill:
        # Project the 24 clerestory windows and their central bars.
        u=X-99+.33*10.90
        v=Z+137-.59*10.90
        r=np.hypot(u,v)
        angle=(np.arctan2(v,u)*12/np.pi+.5)%1-.5
        opening=np.clip((.322-abs(angle))*22,0,1)*(.28+.72*np.clip(abs(angle)*27,0,1))
        radius=np.hypot(X-99,Z+137)
        penumbra=g(r-4.295,.695)
        key=1.34*penumbra*(.14+.86*opening)*(radius<5.8)*(v<.53)
        key*=np.where(heights[1]<6.69,.085,1.)
        # The two sets of seven side windows cast different shadows
        # according to the furniture and figures in the respective halls.
        for sign,hit in zip([-1,1],heights[2:]):
            reach=18.51-(X-99)*sign
            u=panes(Z+136-.35*reach,1.914,3)
            y=.04+.54*reach
            aperture=(abs(u)<.517)&(abs(y-3.612)<1.789)&(reach>0)&(reach<9.46)
            bars=(abs(u)<.044)|(abs(y-2.799)<.04)|(abs(y-3.72)<.04)|(abs(y-4.54)<.04)
            key+=aperture*(1.-.88*bars)*np.where(hit<y-.21,.072,1.)*g(reach,12.8)
        inside=(np.abs(X-99)<18.74)&(np.abs(Z+136)<7.29)
    else:
        # The nine long and five transverse steel ribs share the exact
        # spacing of the trading hall mesh. Resolve the thinner centre bars.
        u=X-102+.344*6.52
        v=Z+104-.435*6.52
        aperture=(abs(u)<4.49)&(abs(v)<2.01)
        bars=(abs(panes(u,.991,4))<.044)|(abs(panes(v,.668,2))<.04)
        key=aperture*(1.-.87*bars)*np.where(heights[1]<6.29,.077,1.)
        inside=(abs(X-102)<7.38)&(abs(Z+104)<3.83)
    sun=reduce(key)
    sun=.77*blur(sun,.44)+.23*blur(sun,1.14)
    # At doorways and out on the street retain the original ambient
    # colour and the light scattered by the street lamps.
    coords=np.array(np.broadcast_arrays((Z[1::3]+148)*152/66-.5,(X[:,1::3]-76)*112/48-.5))
    result=np.stack([map_coordinates(layer,coords,order=1,mode='nearest')
                     for layer in np.moveaxis(grid[0]*.72+grid[1]*.28,-1,0)],-1)
    zone=blur(reduce(inside.astype('f')),1.1)
    result[...,0]=np.clip(.347+.653*result[...,0]-.459*foot-.21*low-.188*shade,.094,1.)
    result[...,1]*=1.-.158*low
    result[...,2]=result[...,2]*(1.-.18*shade)+.097*blur(sun,2.4)
    result[...,3]+=zone*(compress(sun)-result[...,3])
    # Avoid a cut where the pavement meets the district's coarser volume.
    pad=np.minimum(1.-abs((X[:,1::3]-cx)/(width*.5)),1.-abs((Z[1::3]-cz)/(depth*.5)))
    weight=np.clip(pad*14.,0,1)[...,None]
    rim=np.stack([map_coordinates(layer,coords,order=1,mode='nearest')
                  for layer in np.moveaxis(grid[0]*.666+grid[1]*.334,-1,0)],-1)
    result=rim+weight*(result-rim)
    return np.stack([result[a:a+152,b:b+112] for a in (0,150) for b in range(0,110*columns,110)])

grid=np.concatenate([grid[:16],.5*(grid[16::2]+grid[17::2]),
                     paving(True,capitol,99,-132,44,28,3),
                     paving(False,exchangeHall,102,-97,34,28,2)])
assert grid.shape==(36,152,112,4) and np.isfinite(grid).all()
with open("dist/assets/civic.bin.gz","wb") as dst:
    # Seven bits in the square-root encoded fields remain below a
    # perceptible step at this lattice resolution after trilinear filtering.
    encoded=(np.clip(grid,0,1)*127.+.5).astype("u1")
    # Six-bit floor panels have the same precision as the residences.
    # Keep the continuous volume above them at seven bits.
    encoded[26:] = ((encoded[26:] >> 1) << 1) | (encoded[26:] >> 6)
    dst.write(gzip.compress(((encoded<<1)|(encoded>>6)).tobytes(),mtime=0))
