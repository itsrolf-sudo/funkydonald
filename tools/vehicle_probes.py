"""Rebuild the six local reflection probes with Python, ModernGL (EGL),
NumPy, Pillow, basisu and Node after npm ci. No framebuffer captures at runtime.
"""
from PIL import Image
import json,numpy as np,moderngl as G,gzip
c=G.create_standalone_context(backend='egl')
from pathlib import Path
import subprocess,tempfile,os,sys
civic="--civic" in sys.argv
rooms="--interiors" in sys.argv
os.chdir(Path(__file__).resolve().parents[1])
src=open('src/architecture.js').read()
def glsl(s):return src.split("const "+s+"GLSL = `")[1].split('`')[0].replace('varying ','in ')
extra_uniforms="uniform sampler2D museumMap;"
surface="""
if (fKind>22.5 && fKind<24.5){
  vec3 art=pow(texture(museumMap,C.xy).rgb,vec3(2.2));
  diffuseColor.rgb=art*(fKind>23.5?.21:.98);
  normal=normalize(fN);
  vec2 px=C.xy*vec2(2048.,1024.);
  float frame=0.;
  if(px.x<1024. && px.y>578.){
    frame=(1.-smoothstep(.034,.52,abs(fract(px.x/256.)-.5)))*(1.-smoothstep(605.,980.,px.y));
  }else if(px.x>=1024.){
    vec2 crop=fract((px-vec2(1032.,8.))/vec2(512.,340.));
    frame=(1.-smoothstep(.28,.489,abs(crop.x-.484)))*(1.-smoothstep(.05,.79,crop.y));
  }
  totalEmissiveRadiance=art*(fKind>23.5?vec3(1.28):vec3(.098)+vec3(.431,.318,.162)*frame);
  metalnessFactor=0.;roughnessFactor=fKind>23.5?.19:.6;
}
"""
shade="residenceLight"
if civic:
    extra_uniforms,surface=subprocess.check_output(["node","--input-type=module","-e",
        "import {civicGLSL,civicSurface} from './src/civicLight.js'; console.log(civicGLSL+'<<<'+civicSurface)"]).decode().split("<<<")
    extra_uniforms+="uniform sampler2D civicAtlas;float crash=0.,worldTime=0.;"
    surface="if(fKind<29.){vec3 vColor=C;"+surface.replace("textureGrad(civicAtlas,uv,ux*clipMip,uy*clipMip).rgb","pow(textureGrad(civicAtlas,uv,ux*clipMip,uy*clipMip).rgb,vec3(2.2))")+"}"
    shade="civicLighting"
p=c.program(vertex_shader="""#version 330
in vec3 wp,lp,norm,clr;
in float id;
uniform vec3 forward, right, top, cameraPosition;
out vec3 C,fP,fN,vSite;
out float fKind;
void main(){ fN=norm; fKind=id; fP=lp; vSite=wp; vec3 q=wp-cameraPosition;
 float z=dot(q,forward);
 gl_Position=vec4(dot(q,right),dot(q,top),z*1.001-.16,z); C=clr;}""",
fragment_shader="""#version 330
in vec3 C,vSite;
uniform vec3 cameraPosition;
uniform float exterior;uniform sampler2D garden; uniform sampler2D flora;
out vec4 Frag;
mat4 viewMatrix=mat4(1.);
vec3 inverseTransformDirection(vec3 d,mat4 m){return d;}
"""+glsl("surf")+glsl("interior")+extra_uniforms+"""
void main(){
vec3 normal=normalize(fN);vec3 vViewPosition=cameraPosition-vSite;
float roughnessFactor=1.,metalnessFactor=0.;
vec4 diffuseColor=vec4(C,1.);
vec3 totalEmissiveRadiance=vec3(0.);
"""+glsl("finish")+surface+"""

if(fKind>=29.){
  totalEmissiveRadiance=vec3(0.);
  normal=normalize(fN);
  metalnessFactor=0.;
  bool dc=vSite.z<0.;
  vec2 gUV=(vSite.xz-(dc?vec2(20.,-154.):vec2(18.,-41.)))/vec2(72.,144.);
  vec4 yard=texture(garden,gUV);
  if(fKind<30.5)diffuseColor.rgb=pow(yard.rgb,vec3(2.2));
  else if(fKind<32.)diffuseColor.rgb=vec3(.19,.62,.77);
  else if(fKind<59.){
    float tile=floor(fKind+.5)-40.;
    vec4 flower=texture(flora,(vec2(mod(tile,4.),floor(tile*.25))+vec2(fP.x,1.-fP.y))*.25);
    if(flower.a<.285)discard;
    diffuseColor.rgb=pow(flower.rgb,vec3(2.2))*fP.z*mix(.54,1.12,fP.y);
    totalEmissiveRadiance=diffuseColor.rgb*.16;
    normal=normalize((gl_FrontFacing?normal:-normal)*.57+vec3(0.,.82,0.));
  }else if(abs(fKind-61.)<.45){
    vec2 q=vec2(abs(fN.z)>abs(fN.x)?vSite.x:vSite.z,vSite.y);
    if(abs(fN.y)>.73)q=vSite.xz;
    diffuseColor.rgb=C*pow(textureGrad(flora,.752+fract(q*.84)*.246,dFdx(q)*.205,dFdy(q)*.205).rgb,vec3(2.2));
  }else if(abs(fKind-65.)<.45)totalEmissiveRadiance=vec3(3.,1.44,.47);
  else diffuseColor.rgb=C;
}
vec3 sunlight=vec3(1.,.7,.42)*max(0.,dot(normal,normalize(vec3(.294,.261,-1.))))*1.24*exterior;
vec3 lit=diffuseColor.rgb*(sunlight+mix(vec3(.18,.135,.09),vec3(.37,.4,.43),normal.y*.5+.5))*(1.-.68*metalnessFactor)+totalEmissiveRadiance;
vec3 spec=mix(vec3(.19),diffuseColor.rgb,metalnessFactor);
vec3 x=.95*"""+shade+"""(vSite,normal,lit,diffuseColor.rgb,spec,max(0.,1.-roughnessFactor*1.32));
Frag=vec4(x,1.);
}""")
N=144 if rooms or civic else 384
f=c.framebuffer([c.texture((N,N),4,dtype='f2')],c.depth_renderbuffer((N,N)))
f.use();c.enable(G.DEPTH_TEST)
img=Image.open('dist/assets/architecture-lite.webp').convert('RGBA')
atlas=c.texture(img.size,4,img.tobytes())
atlas.build_mipmaps();atlas.use(0)
if civic:
    c.enable(G.CULL_FACE)
    picture=Image.open("dist/assets/civic-lite.webp").convert("RGB")
    paintings=c.texture(picture.size,3,picture.tobytes())
    paintings.build_mipmaps();paintings.use(4);p["civicAtlas"].value=4
    probes=c.texture3d((112,152,36),4,gzip.open("dist/assets/civic.bin.gz","rb").read())
else:
    collection=Image.open("dist/assets/collection-lite.webp").convert("RGB")
    paintings=c.texture(collection.size,3,collection.tobytes())
    paintings.build_mipmaps();paintings.use(4);p["museumMap"].value=4
    probes=c.texture3d((160,112,48),4,gzip.open("dist/assets/residences.bin.gz","rb").read())
probes.use(1)
p['finishAtlas'].value=0;p['civicGrid' if civic else 'roomLight'].value=1
extra=[]
for j,name in enumerate(['parterres','botanical']):
 tmp=Image.open('dist/assets/'+name+'-lite.webp').convert('RGBA')
 tex=c.texture(tmp.size,4,tmp.tobytes())
 tex.build_mipmaps();tex.use(j+2);extra.append(tex);p[['garden','flora'][j]].value=j+2
p["evening"].value=0
p["exterior"].value=1

# Decode the Y-up octahedron used by the clear coat. Render a six-sided
# panorama and reproject with a mirrored gutter for the last three mip levels.
# Four subpixels per room texel in linear light. Resolve before encoding
# to retain narrow window bars, ironwork and bright chandeliers.
factor = 2 if rooms else 1
S=(N-16)*factor
v,u=(np.mgrid[:S,:S]+.5)*2/S-1
y=1-np.abs(u)-np.abs(v)
x=np.where(y>=0,u,(1-np.abs(v))*np.sign(u))
z=np.where(y>=0,v,(1-np.abs(u))*np.sign(v))
# The room and civic sheets spend more angular resolution along the
# horizon. The civic district keeps extra space overhead for the dome.
# Supersample the cube offline. Its size has no effect on the shipped map.
sidePixels=N
if rooms or civic:
    sidePixels=N*2
    f=c.framebuffer([c.texture((sidePixels,sidePixels),4,dtype='f2')],c.depth_renderbuffer((sidePixels,sidePixels)))
    f.use()
dirs=np.stack([x,y/(1.74 if rooms else 1.49 if civic else 1.),z],-1)
dirs/=np.linalg.norm(dirs,axis=2,keepdims=True)
axes=[]
for i,axis in enumerate(np.eye(3)):
    for sign in [-1,1]:
        forward=axis*sign
        right=np.eye(3)[(i+1)%3]
        up=np.cross(right,forward)
        active=(dirs@forward>0)&(np.argmax(abs(dirs),axis=-1)==i)
        vec=dirs[active]
        ps=vec/(vec@forward)[:,None]
        def coord(axis):
            unit=(ps@axis)*.5+.5
            if civic:
                return unit*(sidePixels-1)
            return np.clip(unit*sidePixels-.5,0.,sidePixels-1.)
        cols,rows=coord(right),coord(up)
        axes.append((forward,right,up,active,rows,cols))

# Hazy horizon and directional sky. Direct solar highlights stay dynamic.
x,y,z=dirs.transpose(2,0,1)
def channel(x):
    return x[:,:,None]
gold=np.maximum(0,(.294*x+.261*y-z)/1.076)**8
elevation=np.maximum(0,y)**.48
sky=[1.08,1.04,.986]+channel(elevation)*[-.677,-.412,-.033]+channel(gold)*[1.38,.819,.425]
if civic:
    sky+=channel(.067*np.sin(24*y+2*np.sin(x*8)+z*12)+.056*np.cos(36*y+np.sin(z*18)))*[1.,.94,.72]
else:
    # Continuous hemispherical cloud field, evaluated once for the atlas.
    # Use world directions for seamless results at the cubemap edges.
    field=np.random.default_rng(9518).normal(size=(128,128))
    def weather(a,b):
        i,j=np.floor(a).astype(int),np.floor(b).astype(int)
        t,s=a-i,b-j
        t*=t*(3.-2.*t)
        s*=s*(3.-2.*s)
        lo=field[i%128,j%128]*(1.-t)+field[(i+1)%128,j%128]*t
        hi=field[i%128,(j+1)%128]*(1.-t)+field[(i+1)%128,(j+1)%128]*t
        return lo*(1.-s)+hi*s
    a,b=4.2*x/(.37+abs(y)),5.1*z/(.37+abs(y))
    layer=np.zeros_like(x)
    for octave in range(5):
        layer+=.55**octave*weather(a,b)
        a,b=1.72*a-1.09*b+12.4,1.09*a+1.72*b-9.31
    density=np.clip(.44+.61*layer,0.,1.)*np.minimum(1.,abs(y)*8.)
    sky+=channel(density)*[-.485,-.387,-.25]+channel(4.*density*(1.-density)*gold)*[.68,.463,.22]
    sky+=channel(gold**7)*[1.5,1.082,.62]
sky=np.where(channel(y<0),[.126,.149,.065],sky)
def capture(vao,eye):
    result=sky.copy()
    if not civic and eye[2]>0:
        # Warm coastal haze with a cooler zenith and reflected sky below
        # the water line on the ocean side of the Palm Beach captures.
        horizon=np.exp(-np.square(y/.155))
        result+=channel(horizon)*[.082,.114,.136]+channel(elevation)*[-.053,.042,.139]
        result=np.where(channel((y<0)&(x>.49)),[.039,.203,.212],result)
    p["cameraPosition"].value=eye
    for face,side,up,active,rows,cols in axes:
        f.clear(0,0,0,0)
        p["forward"].value=tuple(face)
        p["right"].value=tuple(side)
        p["top"].value=tuple(up)
        vao.render()
        pixels=np.frombuffer(f.read(components=4,dtype='f4'),np.float32).reshape(sidePixels,sidePixels,4)
        if rooms or civic:
            # Resolve radiance with premultiplied coverage at silhouettes.
            iy,ix=rows.astype(int),cols.astype(int)
            ty,tx=(rows-iy)[:,None],(cols-ix)[:,None]
            ny,nx=np.minimum(iy+1,sidePixels-1),np.minimum(ix+1,sidePixels-1)
            linear=(pixels[iy,ix]*(1-tx)+pixels[iy,nx]*tx)*(1-ty)+(pixels[ny,ix]*(1-tx)+pixels[ny,nx]*tx)*ty
            result[active]=linear[:,:3]+(1-linear[:,3:])*result[active]
        else:
            linear=pixels[np.rint(rows).astype(int),np.rint(cols).astype(int)]
            result[active]=np.where(linear[:,3:]>0,linear[:,:3],result[active])
    if rooms:
        result=result.reshape(N-16,factor,N-16,factor,3).mean(axis=(1,3))
    if not civic:
        # Ease intense reflected sky into the limited range without losing
        # the cloud edges or shifting the hue of lamplight.
        peak=np.maximum(1.96,result.max(axis=2,keepdims=True))
        result*=(3.-1.04*np.exp((1.96-peak)/1.04))/peak
    encoded=(np.sqrt(np.clip(result/3,0,1))*255+.5).astype('uint8')
    patch=np.pad(encoded,((8,8),(8,8),(0,0)),mode="symmetric")
    patch[:8]=patch[:8,::-1]
    patch[-8:]=patch[-8:,::-1]
    patch[:,:8]=patch[::-1,:8]
    patch[:,-8:]=patch[::-1,-8:]
    return Image.fromarray(patch)

out=Image.new('RGB',(7*N,4*N) if rooms else (4*N,3*N) if civic else (3*N,2*N))
namebase='arcades' if civic else 'galleries' if rooms else 'motor-paint'
with tempfile.TemporaryDirectory() as folder:
    subprocess.run(['node','tools/vehicle-probes.mjs',folder]+(['--civic'] if civic else ['--interiors'] if rooms else []),check=True)
    positions=json.loads((Path(folder)/"positions.json").read_text())
    for j,name in enumerate(["capital"] if civic else ["capital","resort"]):
        buf=c.buffer((Path(folder)/name).read_bytes())
        vao=c.vertex_array(p,[(buf,'3f 3f 3f 3f 1f','wp','lp','norm','clr','id')])
        if civic:
            for i,position in enumerate(positions):
                p['exterior'].value=.035 if i in (0,1,2,4) else 1.
                out.paste(capture(vao,position),((i%4)*N,(i//4)*N))
        elif rooms:
            for i in (range(12) if j==0 else range(12,28)):
                p['exterior'].value=1 if i in [10,11,25,26,27] else .035
                out.paste(capture(vao,positions[i]),((i%7)*N,(i//7)*N))
        else:
            for i in range(3):
                out.paste(capture(vao,positions[3*j+i]),(i*N,j*N))
        vao.release()
        buf.release()
    png=Path(folder)/'reflection.png'
    out.save(png)
    subprocess.run(['basisu','-file',str(png),'-ktx2','-uastc','-uastc_level','2','-uastc_rdo_l','0.9','-linear','-mipmap',
        '-output_file',f'dist/assets/{namebase}.ktx2'],check=True)
out.save(f'dist/assets/{namebase}-lite.webp',quality=93,method=6)
