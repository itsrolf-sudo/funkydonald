import * as T from "three";
export const civicMirrors = { value: null };
export const marketCrash = { value: 0 },
  civicArt = { value: null },
  civicProbes = { value: null };

export async function loadCivic(texLoad) {
  const [atlas, mirrors, bytes] = await Promise.all([
    texLoad("civic.ktx2", true),
    texLoad("arcades.ktx2"),
    fetch("assets/civic.bin.gz").then((r) => {
      if (!r.ok) throw Error("Missing Capitol and exchange light field");
      return new Response(
        r.body.pipeThrough(new DecompressionStream("gzip")),
      ).arrayBuffer();
    }),
  ]);
  atlas.flipY = false;
  atlas.anisotropy = 4;
  atlas.needsUpdate = true;
  civicArt.value = atlas;
  mirrors.flipY = false;
  mirrors.needsUpdate = true;
  civicMirrors.value = mirrors;
  const volume = new T.Data3DTexture(new Uint8Array(bytes), 112, 152, 36);
  volume.format = T.RGBAFormat;
  volume.minFilter = volume.magFilter = T.LinearFilter;
  volume.needsUpdate = true;
  civicProbes.value = volume;
  return [atlas, volume, mirrors];
}

// The same lattice lights actors, friezes, fluted shafts, and the thin
// volumetric haze between the windows and floor. One trilinear fetch.
// The fourth channel stores clerestory and skylight transmission.
export const civicGLSL = `
uniform highp sampler3D civicGrid;
vec3 civicLighting(vec3 p,vec3 n,vec3 radiance,vec3 base,vec3 metal,float gloss){
  vec3 uv=(p+.176*n-vec3(76.,1.75,-148.)).xzy/vec3(48.,66.,20.);
  if(any(lessThan(uv,vec3(0.)))||any(greaterThan(uv,vec3(1.))))return radiance;
  vec4 f=texture(civicGrid,uv);
  vec3 edge=smoothstep(vec3(.44,.46,.438),vec3(.5),abs(uv-.5));
  float strength=1.-max(max(edge.x,edge.y),edge.z);
  bool hill=p.z< -124.;
  vec3 o=p-(hill?vec3(99.,2.,-137.):vec3(102.,2.,-104.));
  float radius=length(o.xz);
  float wall=hill?max(abs(o.x)-18.89,abs(o.z-(abs(o.x)>9.?1.:0.))-(abs(o.x)>9.?7.24:6.51)):
                  max(abs(o.x)-7.46,abs(o.z)-3.94);
  float height=hill?mix(7.41,18.,1.-smoothstep(4.4,5.35,radius)):6.91;
  float inside=1.-smoothstep(-.38,.08,max(wall,o.y-height));
  float fill=f.b*f.b*(1.-.77*evening);
  float key=f.a*(1.-evening);
  float warm=f.g*f.g*(.76+evening*.94);
  float cavity=mix(1.,.17+.83*f.r,strength);
  vec3 lamp=vec3(1.32,.776,.375)*warm;
  vec3 up=mix(vec3(.129,.083,.056),vec3(.086,.127,.17),.5+.5*n.y);
  vec3 sky=vec3(.82,1.03,1.34)*fill*(.79+.29*n.y);
  vec3 pool=vec3(1.92,1.38,.794)*key*(.18+max(0.,dot(n,normalize(vec3(.32,.67,-.59)))));
  vec3 lit=mix(radiance,.64*radiance+base*(up+sky+pool),inside);
  lit+=base*lamp*strength;
  // Polish picks up a parallax-correct image of the opening above it.
  // The raised lantern ring, grid bars and side pendants break up the glow.
  if(inside>0. && gloss>.28){
    vec3 ray=reflect(normalize(p-cameraPosition),n);
    vec3 image=vec3(0.);
    if(ray.y>.02){
      float high=hill?(abs(o.x)<6.?10.9:5.31):6.82;
      vec2 q=o.xz+ray.xz*(high-o.y)/ray.y;
      if(hill){
        if(abs(o.x)<6.){
          float rim=abs(length(q)-4.28);
          float rib=.76+.24*cos(24.*atan(q.y,q.x+.0001));
          image=vec3(1.15,1.,.77)*rib/(1.+rim*rim*3.2);
        }else{
          vec2 away=q-vec2(sign(o.x)*(abs(o.x)>10.?14.:7.5),1.);
          image=vec3(1.54,.91,.32)/(1.+dot(away,away)*1.37);
        }
      }else{
        vec2 lattice=abs(fract(q*vec2(.735,.93))-.5);
        vec2 board=smoothstep(vec2(3.55,1.54),vec2(5.25,2.8),abs(q));
        image=vec3(.65,1.,1.3)*(1.-max(board.x,board.y))*(1.-.38*smoothstep(.24,.49,max(lattice.x,lattice.y)));
      }
    }
    lit+=metal*gloss*(image*(1.-.56*evening)+sky*.47+lamp*.26);
  }
  return lit*cavity+vec3(.065,.049,.032)*key*inside;
}
`;

export const civicSurface = `
  if(fKind>22.5){
    normal=normalize(mat3(viewMatrix)*shape);
    totalEmissiveRadiance=vec3(0.);
    metalnessFactor=0.;
    if(fKind<23.5) {
      // Recessed curtain walls with a subpixel-safe mullion and staggered
      // offices. No separate calls or transparent panes per floor.
      vec2 coord=(plan+vec2(.42,.02))*vec2(1.121,.853);
      vec2 cell=floor(coord),uv=fract(coord),halfBay=abs(uv-.5);
      vec2 pix=min(vec2(.28),max(fwidth(coord),vec2(.008)));
      vec2 mask=1.-smoothstep(vec2(.339,.328)-pix,vec2(.345,.332)+pix,halfBay);
      float glass=mask.x*mask.y*(1.-smoothstep(.72,.95,axes.y));
      float seed=fract(52.982*fract(dot(cell,vec2(.06711,.005837))+.071*floor(fP.x*axes.x+fP.z*axes.z)));
      float reveal=.53+.47*smoothstep(.12,.27,uv.x)*smoothstep(.835,.975,1.-uv.y*.21);
      vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float skyline=smoothstep(-.16,.255,r.y+.071*cos(21.*r.x+17.*r.z));
      vec3 horizon=mix(vec3(.062,.087,.12),vec3(.38,.512,.633),skyline)*(.59+.41*seed);
      vec3 office=mix(vec3(.019,.033,.048),vec3(.97,.55,.22)*(.55+.44*uv.y),step(.65,seed));
      vec3 shade=mix(horizon,office,evening);
      float sill=smoothstep(.295,.36,halfBay.y)*(1.-smoothstep(.37,.46,halfBay.y));
      diffuseColor.rgb=mix(vColor.rgb*(.9+.15*sill)*tone,vec3(.038,.075,.12)*reveal,glass);
      totalEmissiveRadiance=shade*glass*reveal*.68;
      metalnessFactor=.18+.39*glass;
      roughnessFactor=.67-.49*glass;
    }else{
      vec2 uv=vColor.xy;
      vec2 ux=dFdx(uv),uy=dFdy(uv);
      bool ticker=fKind>25.5&&fKind<26.5;
      if(ticker){
        uv.x=(441.+1086.*fract(uv.x*1.7+worldTime*.084))/1536.;
        ux.x*=1.202;uy.x*=1.202;
      }
      float footprint=max(dot(ux,ux),dot(uy,uy));
      float clipMip=inversesqrt(max(1.,footprint*36500.));
      vec3 ink=textureGrad(civicAtlas,uv,ux*clipMip,uy*clipMip).rgb;
      if(ticker)ink=mix(ink,vec3(1.,.058,.023)*max(ink.r,max(ink.g,ink.b)),crash);
      bool lit=fKind>24.5&&fKind<26.5;
      diffuseColor.rgb=ink*(lit?.27:mix(.94,1.08,tone));
      roughnessFactor=lit?.21:.57;
      totalEmissiveRadiance=ink*(lit?1.46:.086);
    }
  }
`;
// Each of the four rooms and two courtyards has its own offline capture.
// Project onto the walls around that capture before looking up the ray in
// the padded octahedral cells. No runtime cubemap or framebuffer copies.
export const arcadeGLSL = `
uniform sampler2D arcadesMap;
vec3 arcadeLight(vec3 p,vec3 ray,float rough){
  bool hill=p.z< -124.;
  bool outer;
  vec3 eye,box;
  int id;
  if(hill){
    outer=p.z> -130.56||p.z< -143.5||abs(p.x-99.)>18.88||p.y>12.;
    bool center=abs(p.x-99.)<8.9;
    id=outer?3:center?1:p.x<99.?0:2;
    eye=outer?vec3(99.,5.1,-124.):center?vec3(99.,4.36,-137.):vec3(id==0?85.:113.,4.15,-136.);
    box=outer?vec3(20.,9.,9.):center?vec3(5.88,8.62,5.88):vec3(4.95,3.62,7.);
  }else{
    outer=abs(p.x-102.)>7.26||abs(p.z+104.)>3.8||p.y>8.8;
    id=outer?5:4;
    eye=outer?vec3(102.,5.1,-94.):vec3(102.,4.2,-104.);
    box=outer?vec3(13.,8.,10.):vec3(7.29,3.42,3.89);
  }
  vec3 center=vec3(eye.x,2.+box.y,eye.z);
  vec3 delta=clamp(p-center,-box+.045,box-.045);
  vec3 axis=(box-sign(ray)*delta)/max(vec3(.0001),abs(ray));
  vec3 r=center+delta+ray*min(axis.x,min(axis.y,axis.z))-eye;
  r/=max(.00001,dot(abs(r),vec3(1.)));
  vec2 uv=r.y>=0.?r.xz:(1.-abs(r.zx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),r.xz));
  vec2 cell=vec2(id%3,id/3);
  float lod=clamp(rough*5.37+length(p-cameraPosition)*.023-.37,.26,2.96);
  vec3 s=textureLod(arcadesMap,(cell+.5+uv*(64./144.))/vec2(3.,2.),lod).rgb;
  return 3.*s*s*mix(vec3(1.),outer?vec3(.136,.211,.36):vec3(.95,.77,.59),evening);
}`;

export const civicSpecular = `
  bool brass=ft==8;
  bool glass=ft==3;
  if(fKind<22.5 && (brass || glass || ft==2 || (ft==7 && floorPlane)) && dot(vViewPosition,vViewPosition)<40.*40.){
    vec3 viewDir=normalize(vViewPosition);
    vec3 reflRay=inverseTransformDirection(reflect(-viewDir,normal),viewMatrix);
    float fres=1.-clamp(dot(normal,viewDir),0.,1.);
    fres*=fres;fres*=fres;
    vec3 R=arcadeLight(vSite,reflRay,roughnessFactor);
    vec3 f0=brass?diffuseColor.rgb*.79:vec3(glass?.237:ft==2?.126:.051);
    vec3 f=mix(f0,vec3(brass?.96:glass?.79:.54),fres)*(1.-smoothstep(31.,40.,length(vViewPosition)));
    outgoingLight=outgoingLight*(1.-f*(brass?.147:.65))+R*f;
  }
`;
