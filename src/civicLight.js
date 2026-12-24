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
  vec3 edge=smoothstep(vec3(.44,.46,.438),vec3(.5),abs(uv-.5));
  // Reserve the last ten layers for the high-resolution ground solve.
  // Reduce vertical frequency above the storeys accessible to players.
  uv.z=min(25.5/36.,uv.z-.5*max(uv.z-16./36.,0.));
  bool deck=n.y>.86 && p.y>1.972 && p.y<2.096;
  if(deck){
    bool north=p.z< -115.;
    vec2 plan=north?(p.xz-vec2(77.,-146.))*vec2(3./44.,2./28.):
                    (p.xz-vec2(85.,-111.))*vec2(2./34.,2./28.);
    float nx=north?3.:2.;
    if(all(greaterThanEqual(plan,vec2(0.)))&&all(lessThan(plan,vec2(nx,2.)))){
      vec2 tile=floor(plan);
      uv.xy=(vec2(1.)+fract(plan)*vec2(110.,150.))/vec2(112.,152.);
      uv.z=((north?26.5:32.5)+tile.x+nx*tile.y)/36.;
      // Rejoin the street volume at the far ends of the paved sections.
      vec2 border=min(plan,vec2(nx,2.)-plan);
      edge.z*=1.-smoothstep(.0,.075,min(border.x,border.y));
    }else deck=false;
  }
  vec4 f=texture(civicGrid,uv);
  float strength=1.-max(max(edge.x,edge.y),edge.z);
  bool hill=p.z< -124.;
  vec3 o=p-(hill?vec3(99.,2.,-137.):vec3(102.,2.,-104.));
  float radius=length(o.xz);
  float wall=hill?max(abs(o.x)-18.89,abs(o.z-(abs(o.x)>9.?1.:0.))-(abs(o.x)>9.?7.24:6.51)):
                  max(abs(o.x)-7.46,abs(o.z)-3.94);
  float height=hill?mix(7.41,18.,1.-smoothstep(4.4,5.35,radius)):6.91;
  float inside=1.-smoothstep(-.38,.08,max(wall,o.y-height));
  float fill=f.b*f.b*(1.-.82*evening);
  float key=f.a*(1.-evening);
  float warm=f.g*f.g*(.76+evening*.94);
  float cavity=mix(1.,.112+.888*f.r,strength);
  // Plaster returns the warm spill of the gallery sconces. Bronze and
  // walnut pick up a colder surround from the Exchange light well.
  vec3 lamp=(hill?vec3(1.43,.891,.474):vec3(1.39,.821,.388))*warm;
  vec3 ground=hill?vec3(.139,.093,.067):vec3(.124,.072,.042);
  vec3 up=mix(ground,vec3(.086,.127,.17),.5+.5*n.y);
  // Upward faces see the light well, downward faces catch the warm
  // reflection of the pavement. The cool office fill stays more neutral.
  vec3 high=hill?vec3(.927,1.04,1.22):vec3(.749,1.036,1.362);
  vec3 low=hill?vec3(.556,.445,.31):vec3(.401,.423,.476);
  vec3 sky=mix(low,high,clamp(.678+.476*n.y,0.,1.))*fill;
  // Side light on the colonnades, warm concentrated skylight on the floor.
  vec3 sunDir=hill && abs(o.x)>10.?vec3(sign(o.x)*.82,.478,-.299):hill?vec3(.273,.828,-.489):vec3(.301,.875,-.381);
  vec3 pool=(hill?vec3(2.84,2.14,1.31):vec3(2.11,2.19,2.24))*key*(.128+max(0.,dot(n,sunDir)))*(deck?1.24:1.);
  // Shadow-side bounce is strongest on the underside of mouldings.
  // Use the baked sky visibility and irradiance, including the side bays.
  float wash=(1.-f.r)*fill;
  vec3 returnLight=ground*(1.-n.y)*(.37+.84*wash);
  vec3 lit=mix(radiance,.451*radiance+base*(up+sky+pool+returnLight),inside);
  // Brass wall lamps warm the outward faces of the stone at dusk.
  float facet=.928+.126*max(n.y,0.)+.074*abs(n.z);
  lit+=base*lamp*(strength*facet);
  // Polish picks up a parallax-correct image of the opening above it.
  // The raised lantern ring, grid bars and side pendants break up the glow.
  if(inside>0. && gloss>.28){
    vec3 eye=normalize(cameraPosition-p);
    vec3 ray=reflect(-eye,n);
    float grazing=1.-clamp(dot(eye,n),0.,1.);
    float sheen=gloss*grazing*grazing;
    vec3 image=vec3(0.);
    if(ray.y>.02){
      float high=hill?(abs(o.x)<6.?10.9:5.31):6.82;
      vec2 q=o.xz+ray.xz*(high-o.y)/ray.y;
      if(hill){
        if(abs(o.x)<6.){
          float R=length(q);
          float rim=abs(R-4.28);
          float rib=.685+.315*cos(24.*atan(q.y,q.x+.0001));
          float glass=1.-smoothstep(.06,.32,abs(R-4.18));
          image=vec3(1.15,1.,.77)*(rib+glass*sheen*.98)/(1.+rim*rim*3.2);
        }else{
          vec2 away=q-vec2(sign(o.x)*(abs(o.x)>10.?14.:7.5),1.);
          image=vec3(1.54,.91,.32)/(1.+dot(away,away)*1.37);
        }
      }else{
        vec2 lattice=abs(fract(q*vec2(1./.991,1./.668))-.5);
        vec2 board=smoothstep(vec2(3.55,1.54),vec2(5.25,2.8),abs(q));
        float reveal=1.-smoothstep(.16,.43,max(lattice.x,lattice.y));
        image=vec3(.68,1.,1.31)*(1.-max(board.x,board.y))*(.69+(.43+.58*sheen)*reveal);
      }
    }
    // Reflected pools of the picture lamps and terminal banks. Use the
    // existing reflection ray to project a band at the height of the trim.
    vec2 edge=hill?vec2(5.58):vec2(6.98,3.37);
    vec2 run=(edge-sign(ray.xz)*o.xz)/max(abs(ray.xz),vec2(.002));
    float t=min(run.x,run.y);
    float dy=o.y+ray.y*t-(hill?4.11:2.87);
    float band=clamp(1.-abs(dy)*(hill?3.7:2.5),0.,1.)*step(0.,t);
    vec3 trim=hill?vec3(1.16,.56,.184)*warm:vec3(.074,.207,.382);
    lit+=metal*gloss*(image*(1.-.56*evening)+sky*(.47+.69*sheen)+lamp*(.26+.52*sheen)+trim*band*band);
  }
  return lit*cavity+vec3(.074,.057,.038)*key*inside;
}
`;

export const civicSurface = `
  // Twenty-four concave flutes per shaft. Reconstruct the azimuth from
  // local metres. Roll off to an averaged shade below the pixel footprint.
  if(ft==20 && axes.y<.09 && fP.y>.36 && fP.y<6.64){
    bool east=fP.z< -124.;
    float spacing=east?2.:2.38;
    vec2 radial=vec2((fract((fP.x-(east?99.:102.))/spacing)-.5)*spacing,
                     fP.z+(east?127.92:97.89));
    float r2=dot(radial,radial);
    if(r2>.061 && r2<.151){
      float groove=atan(radial.y,radial.x)*24.;
      float w=(1.-smoothstep(10.,32.,length(vViewPosition)))*
           smoothstep(.415,.69,fP.y)*(1.-smoothstep(east?6.05:5.66,east?6.23:5.89,fP.y));
      vec3 tangent=normalize(vec3(-radial.y,0.,radial.x));
      float edge=cos(groove);
      float pitch=.518*sin(groove)*(.96+.41*edge);
      normal=normalize(normal+mat3(viewMatrix)*tangent*(pitch*w));
      diffuseColor.rgb*=.915+w*(.154*edge+.052*edge*edge);
    }
  }
  // Recessed upper and lower sashes. Distances are in facade metres,
  // so the painted stiles remain centred even across oblique views.
  if(ft==3 && fP.z< -124. && fP.y<6.59 && axes.y<.09) {
    float lateral=abs(fP.x-99.);
    float cx=lateral>=9.?14.:fP.z> -137.?5.32:0.;
    float bay=front?lateral-cx:fP.z+136.;
    float pitch=front?1.91:1.914;
    float u=bay-pitch*floor(bay/pitch+.5);
    bool lower=fP.y<2.52;
    float h=lower?1.49:3.62;
    float y=fP.y-(lower?1.33:4.72);
    vec2 pixel=max(fwidth(plan),vec2(.002));
    float vertical=abs(u)-.0225;
    float rail=abs(abs(y)-h*.18)-.0235;
    // Thin glazing bars have a smaller profile than the main meeting rail.
    float fine=min(abs(abs(u)-(lower?.219:.262))-.008,
                   abs(abs(y)-.341*h)-.009);
    float aa=clamp(max(pixel.x,pixel.y)*.57,.001,.15);
    float bars=1.-smoothstep(-aa,aa,min(min(vertical,rail),fine));
    bars*=min(1.,.043/aa);
    float bevel=1.-smoothstep(.0,.021,min(abs(vertical),abs(rail)));
    float reveal=smoothstep(.0,.085,min((lower?.44:.525)-abs(u),.5*h-abs(y)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.806,.782,.714)*(.96-.19*bevel),bars);
    totalEmissiveRadiance*=mix(.62,1.,reveal)*(1.-bars);
    metalnessFactor*=1.-bars;
    roughnessFactor=mix(roughnessFactor,.645,bars);
  }
  // The upper drum has polished veined courses in a champagne
  // limestone surround. Reuse both derivatives of the stone relief.
  if(ft==20 && fP.z< -130. && fP.y>8.31 && fP.y<13.55){
    vec2 axis=fP.xz-vec2(99.,-137.);
    if(dot(axis,axis)<32.){
      float vein=smoothstep(.89,1.09,tone+.41*grad.y);
      float course=abs(fP.y-9.27);
      float ledge=1.-smoothstep(.084,.124,course);
      diffuseColor.rgb*=mix(vec3(.79,.756,.672),vec3(1.04,1.032,1.018),vein);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.095,.082)*tone,ledge);
      roughnessFactor=mix(.511,.344,max(ledge,vein*.717));
    }
  }
  if(ft==2 && floorPlane){
    float pulse=relief.b-.625;
    diffuseColor.rgb*=vec3(1.014,.998,.955)+vec3(.1,.28,.4)*pulse;
    roughnessFactor=clamp(roughnessFactor-.046+.16*abs(pulse),.143,.41);
    if(fP.y<.086 && fP.z< -130.){
      // Borders of serpentine and honey onyx echo the compass rose.
      vec2 d=fP.xz-vec2(99.,-137.);
      float radius=length(d);
      float band=min(abs(radius-1.82),abs(radius-4.49));
      float aa=clamp(length(fwidth(d)),.002,.075);
      float border=1.-smoothstep(.043-aa,.043+aa,band);
      float wire=1.-smoothstep(.012-aa,.012+aa,abs(band-.078));
      vec3 grain=diffuseColor.rgb;
      diffuseColor.rgb=mix(grain,vec3(.056,.119,.09)*tone,border);
      diffuseColor.rgb=mix(diffuseColor.rgb,grain*vec3(.796,.442,.132),wire*.9);
      roughnessFactor+=.044*border;
    }else if(fP.y<.086 && abs(fP.z+104.)<3.86 && abs(fP.x-102.)<7.36){
      // Verde marble, brass keys and ivory radials beneath the bell.
      // Only the pavement is evaluated, using the existing marble relief.
      vec2 d=fP.xz-vec2(102.,-104.);
      float r=length(d);
      float aa=clamp(length(fwidth(d)),.002,.084);
      float band=min(abs(r-1.384),abs(max(abs(d.x)-6.61,abs(d.y)-3.146)));
      float verde=1.-smoothstep(.066-aa,.066+aa,band);
      float key=1.-smoothstep(.014-aa,.014+aa,abs(band-.104));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.034,.092,.071)*tone,verde);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.448,.115)*tone,key);
      metalnessFactor+=.457*key;
      roughnessFactor+=.04*verde;
    }
  }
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
      // Occupied floors share a colour temperature, but individual bays
      // have their own shade height and occupancy. No extra textures.
      float floorSeed=fract(cell.y*.618+floor(dot(abs(shape),fP))*.337);
      vec3 temperature=mix(vec3(.958,.522,.249),vec3(.579,.772,.898),floorSeed*floorSeed);
      vec3 office=mix(vec3(.019,.033,.048),temperature*(.49+.51*uv.y),step(.71-.23*floorSeed,seed));
      // Give each mullion an inset reveal, a second wall that slides
      // with viewing angle, and a shade with a per-bay drop height.
      vec3 view=normalize(vViewPosition);
      vec3 toward=inverseTransformDirection(view,viewMatrix);
      vec2 skew=vec2(dot(toward,uAxis),toward.y)*.154/max(.27,dot(toward,shape));
      vec2 back=uv-skew;
      float opening=smoothstep(.16,.226,back.x)*(1.-smoothstep(.774,.84,back.x));
      opening*=smoothstep(.177,.267,back.y)*(1.-smoothstep(.733,.823,back.y));
      float blind=smoothstep(.72-seed*.39,.76-seed*.39,uv.y)*step(.49,seed);
      float clear=1.-smoothstep(.053,.257,max(pix.x,pix.y));
      float lamp=smoothstep(.83,.995,seed)*(1.-smoothstep(.022,.067,abs(back.y-.71)));
      // A second row of partitions occupies the back of each office,
      // displaced more than the blinds in front of it.
      vec2 rear=back-skew*1.82;
      float pilaster=1.-smoothstep(.012,.024+pix.x,abs(fract(rear.x*1.57+seed)-.5));
      float clerestory=smoothstep(.58,.607,rear.y)*(1.-smoothstep(.695,.747,rear.y));
      vec3 rooms=office*(.43+.53*opening)+vec3(1.2,.96,.72)*lamp*opening;
      rooms*=1.+clear*opening*(.24*clerestory-.41*pilaster);
      horizon*=1.-.17*clear*opening*pilaster;
      vec3 shade=mix(horizon*(.52+.274*opening),rooms,evening);
      float slat=abs(fract((uv.y-skew.y*.19)*11.)-.5);
      float strip=(1.-smoothstep(.085,.317,slat))*(1.-smoothstep(.019,.059,pix.y));
      vec3 shutter=mix(vec3(.322,.311,.264),office*.62,evening)*(.891+.442*strip);
      shade=mix(shade,shutter,blind*clear*.73);
      shade=mix(mix(horizon,office,evening),shade,clear);
      float sill=smoothstep(.295,.36,halfBay.y)*(1.-smoothstep(.37,.46,halfBay.y));
      diffuseColor.rgb=mix(vColor.rgb*(.9+.15*sill)*tone,vec3(.038,.075,.12)*reveal,glass);
      totalEmissiveRadiance=shade*glass*reveal*.68;
      metalnessFactor=.123+.325*glass;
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
      // Keep the exchange clock running from its original 10:09 reading.
      // Only this 208-square patch evaluates the anti-aliased hand sweeps.
      vec2 face=(uv*vec2(1536.,1024.)-vec2(544.,592.))/103.;
      if(fKind<24.5 && dot(face,face)<.88){
        float elapsed=worldTime+36578.;
        vec3 phase=elapsed*vec3(.0001454441,.0017453293,.104719755);
        vec3 S=sin(phase),C=cos(phase);
        vec3 axial=face.x*S-face.y*C;
        vec3 gap=abs(face.x*C+face.y*S);
        vec3 ends=max(axial-vec3(.51,.737,.861),-axial-.11);
        vec3 width=vec3(.045,.033,.014);
        float feather=clamp(sqrt(footprint)*8.,.004,.083);
        vec3 hands=1.-smoothstep(width-feather,width+feather,max(gap,ends));
        ink=mix(ink,vec3(.006,.012,.031),max(hands.x,hands.y));
        ink=mix(ink,vec3(.5,.033,.008),hands.z);
        ink=mix(ink,vec3(.53,.28,.081),1.-smoothstep(.052,.073,length(face)));
      }
      bool lit=fKind>24.5&&fKind<26.5;
      diffuseColor.rgb=ink*(lit?.27:mix(.94,1.08,tone));
      roughnessFactor=lit?.21:.57;
      if(fKind<24.5 && uv.y>.881 && uv.x>.66 && uv.x<.736){
        // Gilt rosette in the curved Rotunda coffers.
        metalnessFactor=.37;
        roughnessFactor=.34;
      }
      // Picture lighting under the crown of the four monumental oils.
      // Exclude the clock, street enamel and other printed detail.
      bool canvas=fKind<24.5 && uv.y<.24;
      if(canvas){
        float wash=1.-smoothstep(.01,.202,uv.y);
        float u=fract(4.*uv.x);
        float shade=1.-.183*smoothstep(.411,.496,abs(u-.5));
        // Paired picture lamps throw overlapping elliptical pools.
        float spread=abs(abs(u-.5)-.224);
        wash*=1.25-.54*smoothstep(.046,.209,spread);
        ink*=shade;
        diffuseColor.rgb=ink*.892;
        totalEmissiveRadiance=ink*(vec3(.171,.153,.131)+vec3(.46,.29,.149)*wash);
        vec2 distanceToEdge=vec2(184.,118.)-abs(vec2(384.*(u-.5),1024.*uv.y-126.));
        float liner=1.-smoothstep(6.,10.,min(distanceToEdge.x,distanceToEdge.y));
        roughnessFactor=.472-.195*liner;
        metalnessFactor=.64*liner;
      }else if(lit){
        // Quote rows acknowledge a fresh bid in sequence. Retain the
        // global market event's red ticker and dim the live boards.
        bool board=!ticker && uv.x>.55 && uv.y<.687;
        float row=floor(fract((uv.y*1024.-260.)/226.)*7.39);
        float phase=fract(worldTime*.53+row*.381);
        float flash=board?(1.-smoothstep(0.,.14,phase)):0.;
        totalEmissiveRadiance=ink*(1.37+.37*flash)*(board?1.-crash*.22:1.);
        if(board){
          // Recessed LCD behind anti-glare glass with a dark edge seal.
          vec2 s=vec2((1536.*uv.x-860.)/668.,fract((1024.*uv.y-260.)/226.)*1.07619);
          vec2 border=min(s,1.-s)*vec2(2.81,1.);
          float bevel=smoothstep(.002,.027,min(border.x,border.y));
          totalEmissiveRadiance*=.215+.785*bevel;
          roughnessFactor=.315-.097*bevel;
        }
      }else{
        totalEmissiveRadiance=ink*.075;
        // Sun from the clerestory catches the clear varnish inside
        // the oculus. Keep the surrounding coffers in the room light.
        if(uv.x<.278 && uv.y>.25 && uv.y<.663){
          vec2 eye=(uv*vec2(1536.,1024.)-vec2(216.,468.))/208.;
          float crown=1.-smoothstep(.44,.95,dot(eye,eye));
          totalEmissiveRadiance+=ink*vec3(.262,.229,.18)*crown;
          roughnessFactor=.462;
        }
      }
    }
  }
`;
// Eye points shared with the offline panorama bake. Captures 0, 1, 2 and
// 4 are indoors. Street, portico and rooftop rays use the other eight.
export const arcadeEyes = [
  [85, 4.15, -136],
  [99, 4.36, -137],
  [113, 4.15, -136],
  [99, 5.1, -124],
  [102, 4.2, -104],
  [102, 5.1, -94],
  [78, 4.2, -136],
  [120, 4.2, -136],
  [92, 4.1, -104],
  [111.3, 4.1, -104],
  [102, 15, -94],
  [99, 15, -123],
];
export const arcadeGLSL = `
uniform sampler2D arcadesMap;
const vec3 arcadeEye[12]=vec3[12](
 ${arcadeEyes.map((p) => "vec3(" + p.map((v) => v.toFixed(3)).join(",") + ")").join(",\n")});
vec3 arcadeSample(int id,vec3 r,float lod) {
  // Inverse of the horizon weighting in tools/vehicle_probes.py.
  r.y*=1.49;
  r/=max(.00001,dot(abs(r),vec3(1.)));
  vec2 uv=r.y>=0.?r.xz:(1.-abs(r.zx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),r.xz));
  vec2 cell=vec2(id%4,id/4);
  vec3 s=textureLod(arcadesMap,(cell+.5+uv*(64./144.))/vec2(4.,3.),lod).rgb;
  return 3.*s*s;
}
vec3 arcadeLight(vec3 p,vec3 ray,float rough){
  bool hill=p.z< -124.;
  bool outer;
  vec3 box;
  int id;
  if(hill){
    outer=p.z> -130.56||p.z< -143.5||abs(p.x-99.)>18.88||p.y>18.;
    bool center=abs(p.x-99.)<8.9;
    id=outer?(p.x<80.5?6:p.x>117.5?7:3):center?1:p.x<99.?0:2;
    box=outer?vec3(20.,9.,12.):center?vec3(5.88,8.62,5.88):vec3(4.95,3.62,7.);
  }else{
    outer=abs(p.x-102.)>7.45||abs(p.z+104.)>3.95||p.y>8.8;
    id=outer?(p.x<94.6?8:p.x>109.4?9:5):4;
    box=outer?vec3(13.,9.,11.):vec3(7.45,3.42,3.94);
  }
  vec3 eye=arcadeEye[id];
  vec3 center=vec3(eye.x,2.+box.y,eye.z);
  vec3 delta=clamp(p-center,-box+.045,box-.045);
  vec3 axis=(box-sign(ray)*delta)/max(vec3(.0001),abs(ray));
  vec3 r=center+delta+ray*min(axis.x,min(axis.y,axis.z))-eye;
  // Keep the narrow metal, timber and window reflections sharp.
  float lod=clamp(rough*(2.76+rough*3.44)+length(p-cameraPosition)*.026-.335,.13,2.96);
  return arcadeSample(id,r,lod)*mix(vec3(1.),outer?vec3(.136,.211,.36):vec3(.95,.77,.59),evening);
}`;

export const civicSpecular = `
  bool brass=ft==8;
  bool display=fKind>24.5 && fKind<25.5 && dot(vViewPosition,vViewPosition)<196.;
  bool glass=ft==3||ft==17;
  bool polished=ft==2 || (floorPlane && (ft==7 || ft==16));
  bool tower=fKind>22.5&&fKind<23.5 && metalnessFactor>.23;
  if(((fKind<22.5 && (brass || glass || polished)) || tower || display) && dot(vViewPosition,vViewPosition)<40.*40.){
    vec3 viewDir=normalize(vViewPosition);
    vec3 reflRay=inverseTransformDirection(reflect(-viewDir,normal),viewMatrix);
    float fres=1.-clamp(dot(normal,viewDir),0.,1.);
    fres*=fres;fres*=fres;
    float near=1.-smoothstep(30.,40.,length(vViewPosition));
    if(tower){
      // Roofline capture moves across the glass behind the limestone fins.
      // Upper and street-level bays see different opposing facades.
      int capture=vSite.y>9.65?10:vSite.x<100.?8:9;
      vec3 sky=arcadeSample(capture,vSite-arcadeEye[capture]+reflRay*31.,1.04);
      float pane=smoothstep(.23,.442,metalnessFactor);
      outgoingLight=mix(outgoingLight,sky*vec3(.71,.84,.98),near*pane*(.27+.38*fres)*(1.-.85*evening));
    }else{
      if(ft==17){
        // Each glazing bank has an exterior view independent of the
        // interior reflected in it. Frost the high panes under the cupola.
        bool hill=vSite.z< -124.;
        int id=hill?(vSite.y>10.?11:vSite.x<82.?6:vSite.x>116.?7:3):
                    (vSite.y>8.52?10:vSite.x<95.?8:vSite.x>109.?9:5);
        vec3 r=vSite-arcadeEye[id]+normalize(vSite-cameraPosition)*26.;
        r.y=r.y*.88-1.4;
        vec3 outside=arcadeSample(id,r,id>=10?1.23:.248);
        vec3 daylight=vec3(.073,.098,.125)+outside*vec3(.981,1.06,1.146);
        vec3 dusk=vec3(.038,.064,.103)+outside*vec3(.072,.11,.214);
        outgoingLight=mix(outgoingLight,mix(daylight,dusk,evening),near*(id>=10?.6:.885));
      }
      if(ft==3){
        // Main gallery glazing, seen through the limestone colonnade.
        // Project the transmitted ray toward the opposite room wall.
        bool hill=vSite.z< -124.;
        bool market=abs(vSite.x-102.)<7.51 && abs(vSite.z+104.)<4.32;
        float sash=1.-smoothstep(.185,.594,roughnessFactor);
        near*=sash;
        if((hill || market) && vSite.y<8.6 && length(vViewPosition)<26.){
          vec3 center=hill?vec3(99.,5.6,-136.):vec3(102.,5.48,-104.);
          vec3 bounds=hill?vec3(18.4,3.44,5.38):vec3(7.16,3.28,3.66);
          vec3 pane=center+clamp(vSite-center,-bounds,bounds);
          vec3 room=arcadeLight(pane,normalize(vSite-cameraPosition),.212);
          float weight=.638*sash*(1.-smoothstep(14.,26.,length(vViewPosition)));
          outgoingLight=mix(outgoingLight,room*mix(vec3(.34,.39,.418),vec3(1.03,.764,.47),evening),weight);
        }
      }
      vec3 R=arcadeLight(vSite,reflRay,roughnessFactor);
      float clarity=clamp(1.31-1.58*roughnessFactor,.27,1.);
      vec3 f0=brass?diffuseColor.rgb*.913:vec3(glass?.202:ft==2?.145:display?.036:.086);
      vec3 f=mix(f0,vec3(brass?.97:glass?.76:.629),fres)*near*clarity;
      if(display)f*=.575*(1.-smoothstep(7.,14.,length(vViewPosition)));
      outgoingLight=outgoingLight*(1.-f*(brass?.18:.68))+R*f;
    }
  }
`;
