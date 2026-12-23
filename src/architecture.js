import * as T from "three";

// The surface swatches share one mip chain. Each building gets a fixed
// irradiance grid, packed back to back, sampled by the architecture and player.
const surfaces = { value: null },
  rooms = { value: null },
  ambientTime = { value: 0 };
export { rooms as residenceProbes, ambientTime as residenceNight };
export async function loadArchitecture(texLoad) {
  const [atlas, probes] = await Promise.all([
    texLoad("architecture.ktx2"),
    fetch("assets/residences.bin.gz").then((r) => {
      if (!r.ok) throw Error("Missing architectural light probes");
      return new Response(
        r.body.pipeThrough(new DecompressionStream("gzip")),
      ).arrayBuffer();
    }),
  ]);
  atlas.flipY = false;
  atlas.anisotropy = 4;
  surfaces.value = atlas;
  const light = new T.Data3DTexture(new Uint8Array(probes), 160, 112, 48);
  light.format = T.RGBAFormat;
  light.magFilter = light.minFilter = T.LinearFilter;
  light.needsUpdate = true;
  rooms.value = light;
}
export function architecturalNight(n) {
  ambientTime.value = n;
}

// Baked channels encode local occlusion, warm fixtures, skylight bounce
// and transmission through the glazing. Lamp intensity follows blue hour.
// Uniform sky fill falls off under the eaves. Direct sunlight and moving
// shadows still come from the existing cascaded directional light.
const interiorGLSL = `
uniform highp sampler3D roomLight;
uniform float evening;
vec3 residenceLight(vec3 p, vec3 n, vec3 radiance, vec3 base, vec3 sheen, float gloss){
  bool dc=p.z<0.;
  vec3 local=p-(dc?vec3(56.,2.,-108.):vec3(54.,1.,64.));
  vec3 edge=abs(local-vec3(0.,2.75,0.));
  if(edge.x>23.8 || edge.z>15.8 || edge.y>2.925)return radiance;
  vec3 uv=(local+n*.175).xzy/vec3(48.,32.,12.)+vec3(.5,.5,dc?.0208333:.5208333);
  uv.z=clamp(uv.z,dc?.01042:.51042,dc?.48958:.98958);
  vec4 probe=texture(roomLight,uv);
  float wall=max(abs(local.x)-(dc?15.95:20.96),abs(local.z)-(dc?8.95:11.94));
  float inside=(1.-smoothstep(-.47,.08,wall))*(1.-smoothstep(dc?4.33:4.75,dc?4.55:5.,local.y));
  float fade=(1.-smoothstep(21.9,23.8,edge.x))*(1.-smoothstep(14.7,15.8,edge.z))*(1.-smoothstep(2.67,2.925,edge.y));
  float cavity=mix(1.,.17+.83*probe.r,fade);
  float warm=probe.g*probe.g*(1.+evening*.37);
  float sky=probe.b*probe.b*(1.-.79*evening);
  float sun=probe.a*(1.-evening);
  vec3 dir=normalize(vec3(.294,.261,-1.));
  vec3 windowKey=vec3(1.95,1.45,.92)*sun*(.21+max(0.,dot(n,dir)));
  vec3 tungsten=vec3(1.72,.94,.36)*warm*(.80+.27*n.y);
  vec3 fill=vec3(.155,.114,.092)+vec3(.84,1.055,1.24)*sky*(.92+.16*n.y);
  vec3 lit=mix(radiance,.59*radiance+base*(fill+windowKey),inside);
  lit+=base*tungsten*fade;
  // Lamp glints in the polished floor and brass trim, sampled at the
  // mirror direction rather than baked into the colour of the stone.
  if(inside>.0 && gloss>.16){
    vec3 refl=reflect(normalize(p-cameraPosition),n);
    vec3 fixture=vec3(54.,4.38,64.);
    if(dc){
      if(local.z<0.) fixture=vec3(local.x< -5.?42.5:(local.x<5.?56.:65.5),5.31,-112.);
      else fixture=vec3(local.x< -5.?43.:(local.x<5.?56.:66.),5.31,-101.45);
    }else{
      if(abs(local.x)<7.) fixture.z+=clamp(floor(local.z/5.2+.5),-1.,1.)*5.2;
      else fixture=vec3(54.+sign(local.x)*(abs(local.x)>14.?17.5:10.5),5.25,64.+8.*clamp(floor(local.z/8.+.5),-1.,1.));
    }
    vec3 ray=fixture-p;
    float spread=1.-max(0.,dot(refl,normalize(ray)));
    float pool=1./(1.+spread*95.+spread*spread*2500.);
    lit+=sheen*inside*gloss*(vec3(1.,.64,.29)*pool*1.22+
          vec3(.33,.37,.42)*sky*max(0.,-refl.z));
    // Analytic, soft-edged window reflection on polished horizontal surfaces.
    // Confine it to the window bays on the same side of the partition.
    if(n.y>.91 && abs(refl.z)>.11 && local.z*refl.z>=0.){
      float depth=((dc?8.48:11.62)-abs(local.z))/abs(refl.z);
      vec2 hit=local.xy+refl.xy*depth;
      float ax=abs(hit.x), center, width;
      if(dc){
        center=ax<5.?2.26*floor(ax/2.26+.5):(ax<11.?8.5:13.5);
        width=.81;
      }else{
        center=ax<7.?(refl.z<0.?4.43:0.):(ax<14.?10.5:17.5);
        width=1.41;
      }
      vec2 pane=abs(vec2((ax-center)/width,(hit.y-2.38)*.723));
      float light=(1.-smoothstep(.78,1.21,max(pane.x,pane.y)))*
                  (.5+.5*smoothstep(0.,.22,min(pane.x,pane.y)));
      light*=1.-smoothstep(5.4,8.3,depth);
      lit+=vec3(.41,.42,.38)*light*gloss*inside*(1.-evening*.94);
    }
  }
  return lit*cavity;
}
float floorContact(vec3 p,vec3 hero){
  vec3 d=p-hero;
  float soft=max(0.,1.-dot(d.xz,d.xz)*1.67);
  return 1.-.54*soft*soft*(1.-smoothstep(.08,.77,abs(d.y)));
}`;
export function roomLighting(s, kind) {
  s.uniforms.roomLight = rooms;
  s.uniforms.evening = ambientTime;
  s.fragmentShader =
    interiorGLSL +
    s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
  outgoingLight=residenceLight(vSite,inverseTransformDirection(normal,viewMatrix),outgoingLight,diffuseColor.rgb,vec3(0.),0.);
  ${
    kind === "dcArt"
      ? `
  #ifdef USE_MAP
    // The fourth cell of the top row contains the garden through the sash.
    if(vMapUv.x>.75 && vMapUv.y>.75)
      outgoingLight+=diffuseColor.rgb*mix(vec3(1.57,1.43,1.17),vec3(.075,.149,.28),evening);
  #endif
  outgoingLight*=floorContact(vSite,playerPos);`
      : ""
  }
  #include <opaque_fragment>`,
    );
}

// Atlas layout and per-finish scale in metres. Only a single texture
// lookup provides pigment, two slopes and the raised decorative mask.
const surfGLSL = `
uniform sampler2D finishAtlas;
varying float fKind;
varying vec3 fN,fP;
const vec4 swatches[23]=vec4[23](
 vec4(0,.66,.26,.61),vec4(1,.69,1.04,.70),vec4(2,.57,.36,.24),
 vec4(14,.36,.17,.145),vec4(0,.63,.79,.76),vec4(4,.62,.90,.52),
 vec4(5,.76,.61,.83),vec4(3,.88,.54,.32),vec4(6,1.62,.26,.235),
 vec4(13,1.,.23,.21),vec4(0,.64,.0,.18),vec4(7,.45,.92,.73),
 vec4(0,1.,1.,.75),vec4(0,1.,1.,.84),vec4(8,1.67,.47,.74),
 vec4(7,.54,.62,.69),vec4(9,.52,.44,.34),vec4(14,.32,.18,.21),
 vec4(10,1.08,.65,.38),vec4(11,1.35,.46,.45),vec4(13,.73,.52,.56),
 vec4(12,1.,.28,.67),vec4(15,1.35,1.53,.58));
vec4 sampleRelief(vec2 q,float tile){
  vec2 cell=vec2(mod(tile,4.),floor(tile*.25));
  vec2 dx=dFdx(q)*.234375,dy=dFdy(q)*.234375;
  float lod=max(dot(dx,dx),dot(dy,dy));
  // Limit the footprint to the repeated margin around each swatch.
  float filterWidth=inversesqrt(max(1.,lod*11800.));
  vec2 uv=.25*(cell+.03125+.9375*fract(q));
  vec4 stone=textureGrad(finishAtlas,uv,dx*filterWidth,dy*filterWidth);
  return mix(stone,vec4(.5,.5,.605,.055),smoothstep(.000032,.00078,lod));
}`;
const finishGLSL = `
  int ft=clamp(int(fKind+.5),0,22);
  vec4 cfg=swatches[ft];
  vec3 shape=normalize(fN), axes=abs(shape);
  bool floorPlane=axes.y>=max(axes.x,axes.z);
  bool front=axes.z>=axes.x;
  vec3 uAxis=(floorPlane||front)?vec3(1.,0.,0.):vec3(0.,0.,1.);
  vec3 vAxis=floorPlane?vec3(0.,0.,1.):vec3(0.,1.,0.);
  vec2 plan=vec2(dot(fP,uAxis),dot(fP,vAxis));
  vec2 q=plan*cfg.y;
  if(ft==1)q=axes.z>axes.x?fP.xz*cfg.y:fP.zx*cfg.y;
  if(ft==2 && !floorPlane)q=plan.yx*.36;
  if(ft==18)q=plan*vec2(1.12,.86);
  if(ft==3||ft==17)q.y=clamp((fP.y-.3)*.255,.03,.97);
  if(ft==5||ft==6)q+=vec2(.5);
  vec4 relief=sampleRelief(q,cfg.x);
  vec2 grad=(relief.xy-.5)*cfg.z;
  vec3 slope=uAxis*grad.x+vAxis*grad.y;
  normal=normalize(normal+mat3(viewMatrix)*slope);
  vec3 pigment=diffuseColor.rgb;
  float tone=relief.b*1.61;
  float gilt=max(0.,(relief.a-.055)*1.1);
  float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
  roughnessFactor=clamp(cfg.w+.17*(.98-tone),.1,.98);
  if(ft==2||ft==5||ft==6||ft==18||ft==21||ft==22){
    vec3 trim=ft==6?vec3(.81,.44,.114):vec3(.785,.42,.105);
    float k=gilt*(ft==21?.48:ft==6?.42:.86);
    pigment=mix(pigment,trim,k);
    roughnessFactor=mix(roughnessFactor,.3,k);metalnessFactor=k*.67;
    if(ft==22)totalEmissiveRadiance+=pigment*(1.-nv)*(1.-nv)*.35;
  }else if(ft==3){
    vec3 rr=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float sky=smoothstep(-.13,.26,rr.y);
    float haze=.5+.5*cos(rr.x*7.+rr.z*4.);
    vec3 twilight=vec3(.52,.241,.06)*evening*(.56+.44*haze);
    totalEmissiveRadiance+=mix(vec3(.014,.023,.026),vec3(.15,.22,.31),sky)*(1.-evening)+twilight;
    metalnessFactor=.51;
  }else if(ft==8){
    metalnessFactor=.81;
    totalEmissiveRadiance+=pigment*.115;
  }else if(ft==9){
    totalEmissiveRadiance+=pigment*(2.7+1.4*(1.-nv));
  }else if(ft==14 || ft==19){
    float rim=1.-nv;
    totalEmissiveRadiance+=(pigment+.016)*rim*rim*(ft==14?.57:.17);
  }else if(ft==17){
    vec3 sky=mix(vec3(.49,.66,.63),vec3(1.75,1.6,1.23),tone);
    totalEmissiveRadiance+=mix(sky,vec3(.058,.15,.28),evening)*(1.-.62*gilt);
  }
  diffuseColor.rgb=pigment*max(tone,.26);
`;
const waterfront = `
  if(ft==10){
    vec2 r1=texture2D(meadowMacro,plan*.17+worldTime*vec2(.023,.014)).xy;
    vec2 r2=texture2D(meadowMacro,plan*.3+worldTime*vec2(.026,-.04)).yx;
    vec3 waves=vec3(r1.x+r2.x-.52,0.,r1.y+r2.y-.55);
    normal=normalize(normal+mat3(viewMatrix)*waves*.41);
    float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
    pigment=mix(pigment,vec3(.25,.42,.55),rim*.85);
    float surf=1.-smoothstep(0.,.38,abs(fP.x-35.+waves.x*2.+sin(fP.z*1.5+worldTime)*.87));
    diffuseColor.rgb=mix(pigment,vec3(.83,.9,.88),surf);
    roughnessFactor=.18;metalnessFactor=.15;
  }else if(ft==12||ft==13){
    totalEmissiveRadiance+=pigment*.095;
  }
`;
export function architecturalMaterial(instrument, kind = "estate") {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.7,
  });
  const outside = kind === "estate",
    vault = !instrument;
  if (!vault) instrument(mat, kind);
  mat.customProgramCacheKey = () =>
    "architectural-v2-" + (vault ? "vault" : kind);
  const original = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, renderer) => {
    original(s, renderer);
    s.uniforms.finishAtlas = surfaces;
    s.uniforms.evening = ambientTime;
    if (!vault) s.uniforms.roomLight = rooms;
    s.vertexShader =
      "attribute float finish; varying float fKind; varying vec3 fP,fN;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      fP=position;fN=normal;fKind=finish;
      #ifdef USE_INSTANCING
        fP=(instanceMatrix*vec4(position,1.)).xyz;
        fN=normalize(transformedNormal*mat3(viewMatrix));
      #endif
      ${
        outside && !vault
          ? `
      if(finish>11.5 && finish<12.5)transformed.x+=.124*sin(position.x*.54+position.y*1.26+position.z*.36+worldTime*1.7);
      if(finish>9.5 && finish<10.5)transformed.y+=.024*sin(position.x*2.+position.z*1.2+worldTime*3.)+.017*sin(position.z*2.9+position.x*.58-worldTime*2.);
      `
          : ""
      }
    `,
      );
    s.fragmentShader =
      surfGLSL +
      (vault ? "uniform float evening;\n" : interiorGLSL) +
      s.fragmentShader
        .replace(
          "#include <normal_fragment_maps>",
          "#include <normal_fragment_maps>\n" +
            finishGLSL +
            (outside && !vault ? waterfront : ""),
        )
        .replace(
          "#include <opaque_fragment>",
          `
        ${
          vault
            ? "outgoingLight+=.14*diffuseColor.rgb;"
            : `
        vec3 specTint=mix(vec3(.19),diffuseColor.rgb,metalnessFactor);
        outgoingLight=residenceLight(vSite,inverseTransformDirection(normal,viewMatrix),
          outgoingLight,diffuseColor.rgb,specTint,max(0.,1.-roughnessFactor*1.32));
        if(floorPlane)outgoingLight*=floorContact(vSite,playerPos);
        `
        }
        #include <opaque_fragment>`,
        );
  };
  return mat;
}
