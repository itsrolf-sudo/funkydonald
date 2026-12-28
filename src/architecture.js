import {
  civicMirrors,
  arcadeGLSL,
  civicArt,
  civicGLSL,
  civicProbes,
  civicSpecular,
  civicSurface,
  loadCivic,
  marketCrash,
} from "./civicLight.js";
import { collection, prepareCollection } from "./collection.js";
import {
  reflectionGLSL,
  reflectFinish,
  reflections,
} from "./roomReflections.js";
import * as T from "three";

// The surface swatches share one mip chain. Each building gets a fixed
// irradiance grid, packed back to back, sampled by the architecture and player.
const surfaces = { value: null },
  rooms = { value: null },
  ambientTime = { value: 0 };
export { rooms as residenceProbes, ambientTime as residenceNight };
export async function loadArchitecture(texLoad, renderer) {
  // Start all requests immediately. Upload the finish, room light and
  // gallery atlases while the larger collections are still decoding.
  const jobs = [
    texLoad("architecture.ktx2"),
    fetch("assets/residences.bin.gz").then((r) => {
      if (!r.ok) throw Error("Missing architectural light probes");
      return new Response(
        r.body.pipeThrough(new DecompressionStream("gzip")),
      ).arrayBuffer();
    }),
    texLoad("galleries.ktx2"),
    loadCivic(texLoad),
    prepareCollection(texLoad),
  ];
  async function upload(tex) {
    if (!renderer?.initTexture) return;
    await new Promise((resolve) => setTimeout(resolve, 0));
    renderer.initTexture(tex);
  }
  async function stage() {
    const atlas = await jobs[0];
    atlas.flipY = false;
    atlas.anisotropy = 4;
    surfaces.value = atlas;
    await upload(atlas);
    const probes = await jobs[1];
    const light = new T.Data3DTexture(new Uint8Array(probes), 160, 112, 48);
    light.format = T.RGBAFormat;
    light.magFilter = light.minFilter = T.LinearFilter;
    light.needsUpdate = true;
    rooms.value = light;
    await upload(light);
    const reflection = await jobs[2];
    reflection.flipY = false;
    reflection.needsUpdate = true;
    reflections.value = reflection;
    await upload(reflection);
    for (const texture of await jobs[3]) await upload(texture);
    await upload(await jobs[4]);
  }
  // Observe errors immediately, even for jobs later in the upload queue.
  await Promise.all([...jobs, stage()]);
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
  // Twenty full volume layers plus four finer floor quadrants in the
  // same allocation. Both paths share a single trilinear lookup.
  vec3 uv=(local+n*.175).xzy/vec3(48.,32.,12.)+vec3(.5,.5,0.);
  uv.z=clamp(uv.z,.5/48.,19.5/48.);
  bool deck=n.y>.86 && local.y<.093 && local.y>-.05;
  if(deck){
    vec2 floorUV=local.xz/(dc?vec2(16.,9.):vec2(21.,12.))+1.;
    if(all(lessThan(abs(floorUV-1.),vec2(1.)))){
      vec2 tile=floor(floorUV);
      uv.xy=(vec2(1.)+fract(floorUV)*vec2(158.,110.))/vec2(160.,112.);
      uv.z=(20.5+tile.x+2.*tile.y)/48.;
    }
  }
  uv.z+=dc?0.:.5;
  vec4 probe=texture(roomLight,uv);
  float wall=max(abs(local.x)-(dc?15.95:20.96),abs(local.z)-(dc?8.95:11.94));
  float inside=(1.-smoothstep(-.47,.08,wall))*(1.-smoothstep(dc?4.33:4.75,dc?4.55:5.,local.y));
  float fade=(1.-smoothstep(21.9,23.8,edge.x))*(1.-smoothstep(14.7,15.8,edge.z))*(1.-smoothstep(2.67,2.925,edge.y));
  float cavity=mix(1.,.068+.932*probe.r,fade);
  float facing=clamp(.58+.38*n.y-.18*n.z,.14,1.);
  // Ochre limestone in the villa, cool pearl and parquet in Washington.
  vec3 bounce=mix(dc?vec3(.155,.126,.107):vec3(.193,.118,.071),
                  dc?vec3(.085,.12,.163):vec3(.065,.092,.135),facing);
  float warm=probe.g*probe.g*(.934+evening*.453);
  float sky=probe.b*probe.b*(1.-.79*evening);
  float sun=probe.a*(1.-evening);
  vec3 dir=normalize(vec3(.294,.261,-1.));
  // The tall panes act as a cool area source above the warm sun patch.
  // A shallower angle catches the illuminated return of the jamb.
  float side=min(1.,abs(n.z)+.53*abs(n.x));
  vec3 windowKey=(dc?vec3(3.47,2.82,1.97):vec3(3.66,2.72,1.75))*
                 sun*(.122+max(0.,dot(n,dir)))*(deck?1.55:1.12);
  // Pearl plaster bounces more cool sky, warm stucco absorbs blue.
  vec3 lampTint=dc?vec3(1.375,1.013,.693):vec3(1.54,.961,.472);
  // Cornices receive the reflected floor colour. Pale daylight from the
  // grounds dominates surfaces that face the windows, even in lamplight.
  vec3 tungsten=lampTint*warm*(.744+.366*n.y+.115*side);
  vec3 skylight=(dc?vec3(.88,1.165,1.498):vec3(.866,1.148,1.424))*sky;
  // Smoothly hand over to the windows on the ends of the house. The
  // reflected light of the lawn reaches undersides of projecting trim.
  float endWall=smoothstep(dc?10.:15.,dc?15.:20.,abs(local.x));
  float reveal=max(n.z*clamp(local.z,-1.,1.),n.x*sign(local.x)*endWall);
  vec3 fill=bounce+skylight*(.377+.484*facing+.157*side+.565*reveal);
  vec3 lit=mix(radiance,.427*radiance+base*(fill+windowKey),inside);
  // Light reflected by the terrace under the porticoes, most visible
  // on downward-facing cornices and lintels in shade.
  lit+=base*(1.-inside)*fade*(1.-evening)*(.164-.103*n.y)*
       (dc?vec3(1.,1.118,1.246):vec3(1.197,1.04,.796));
  lit+=base*tungsten*fade;
  // Lamp glints in the polished floor and brass trim, sampled at the
  // mirror direction rather than baked into the colour of the stone.
  if(inside>.0 && gloss>.34){
    vec3 eye=normalize(cameraPosition-p);
    vec3 refl=reflect(-eye,n);
    vec3 fixture=vec3(54.,4.38,64.);
    if(dc){
      if(local.z<1.){
        // The suite and the east meeting room have offset light centres.
        fixture=local.x< -11.?vec3(42.5,5.37,-112.):local.x< -6.?vec3(47.5,5.29,-107.71):
                local.x<6.?vec3(56.,5.74,-111.67):local.x<11.?vec3(64.5,5.37,-113.):vec3(69.48,5.37,-111.84);
      }
      else if(local.z<4.)fixture=vec3(56.+10.*clamp(floor(local.x*.1+.5),-1.,1.),5.55,-105.5);
      else if(local.x< -4.)fixture=local.x< -10.?vec3(43.,5.37,-101.5):vec3(49.2,5.11,-99.82);
      else fixture=vec3(local.x<4.?56.:clamp(58.+4.*floor(local.x*.25),62.,70.),5.37,-101.45);
    }else{
      if(abs(local.x)<7.) fixture.z+=clamp(floor(local.z/5.2+.5),-1.,1.)*5.2;
      else fixture=vec3(54.+sign(local.x)*(abs(local.x)>14.?17.5:10.5),5.25,64.+8.*clamp(floor(local.z/8.+.5),-1.,1.));
    }
    vec3 ray=fixture-p;
    float range2=max(.012,dot(ray,ray));
    float spread=1.-clamp(dot(refl,ray*inversesqrt(range2)),0.,1.);
    // A soft pool from the crystal basket and a sharper reflection of
    // the central lamp. Glossy elbows and dark polished floors resolve both.
    float lobe=spread*mix(56.,249.,gloss)*clamp(.21+.057*range2,.41,1.52);
    float pool=1./(1.+lobe+lobe*lobe*.35);
    // Two profiles for the outer crystal drops and the central candle.
    float rim=1./(1.+6.*(lobe-.59)*(lobe-.59));
    // Resolve the centre and the suspended crystal strands into two
    // widths. Stretch the reflected light at shallow angles to the floor.
    float glint=(pool*pool+.357*rim)*gloss;
    float energy=min(1.12,.27+2.8*warm)*min(1.19,24./(8.+range2));
    float skySide=max(0.,abs(refl.z)-.5*abs(refl.y));
    float fresnel=1.-clamp(dot(eye,n),0.,1.);
    // The outer pendants form two softer streaks on either side of the
    // reflected stem. Their separation shrinks with angular distance.
    float streak=abs(refl.x*ray.z-refl.z*ray.x);
    float pendant=streak-(dc?.313:.464);
    float strand=max(0.,1.-spread*16.)/(1.+pendant*pendant*61.);
    float lightWell=max(0.,dot(refl,dir));
    float hot=1./(1.+(1.-lightWell)*(45.+213.*gloss));
    vec3 daylight=skylight*(.74*skySide)+vec3(3.5,2.91,1.95)*(sun*hot);
    lit+=sheen*inside*gloss*(lampTint*(.62*pool+1.79*glint+.89*strand)*energy+
          daylight)*(1.+.92*fresnel*fresnel);
  }
  // Airborne light remains confined to the window transmission volume.
  vec3 dust=vec3(.088,.073,.053)*sun*inside*(.35+.65*min(1.,length(cameraPosition-p)*.12));
  return lit*cavity+dust;
}
float floorContact(vec3 p,vec3 hero){
  vec3 d=p-hero;
  float soft=max(0.,1.-dot(d.xz,d.xz)*1.67);
  return 1.-.54*soft*soft*(1.-smoothstep(.08,.77,abs(d.y)));
}`;
export function roomLighting(s, kind) {
  const actor = kind === "character" || kind === "entourage";
  if (actor) s.uniforms.civicGrid = civicProbes;
  s.uniforms.roomLight = rooms;
  s.uniforms.evening = ambientTime;
  if (kind === "dcArt") {
    s.uniforms.galleriesMap = reflections;
    // Freestanding flags have translated model matrices. The static painted
    // panels use world-space XZ with a zero model offset. Wave displacement
    // and its analytic normal share phases and need no vertex uploads.
    s.vertexShader = s.vertexShader
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
       float sail=0.;
       if(abs(modelMatrix[3].x)>1.){
         vec2 phase=position.x*vec2(5.,2.)-worldTime*vec2(4.92,3.67)+vec2(modelMatrix[3].x,position.y);
         vec2 waveSlope=cos(phase)*vec2(.073,.089);
         float displacement=dot(sin(phase),vec2(.073,.089));
         sail=position.x*displacement;
         objectNormal=normalize(vec3(-displacement-position.x*dot(waveSlope,vec2(5.,2.)),-position.x*waveSlope.y,1.));
       }`,
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n transformed.z+=sail;",
      );
  }
  s.fragmentShader =
    interiorGLSL +
    (actor ? civicGLSL : "") +
    (kind === "dcArt" ? reflectionGLSL : "") +
    s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
  outgoingLight=residenceLight(vSite,inverseTransformDirection(normal,viewMatrix),outgoingLight,diffuseColor.rgb,vec3(0.),0.);
  ${actor ? "if(vSite.x>76.)outgoingLight=civicLighting(vSite,inverseTransformDirection(normal,viewMatrix),outgoingLight,diffuseColor.rgb,vec3(0.),0.);" : ""}
  ${
    kind === "dcArt"
      ? `
  #ifdef USE_MAP
    vec2 px=vMapUv*vec2(2048.,1024.);
    if(px.x<510. && px.y>516. && px.y<573.){
      // Glass reflections move independently of the trees beyond the sash.
      vec3 look=normalize(vViewPosition);
      vec3 ray=inverseTransformDirection(reflect(-look,normal),viewMatrix);
      float edge=1.-clamp(dot(look,normal),0.,1.);
      outgoingLight=transmittedGarden(vSite,normalize(vSite-cameraPosition))
         +galleryLight(vSite,ray,.145,false)*(.097+.46*edge*edge);
    }else if(px.x>1536. && px.y>682.){
      outgoingLight=diffuseColor.rgb*1.48+outgoingLight*.15;
    }else if(px.x<1024. && px.y>578.){
      // Warm frame lights fall off toward the skirts. The narrow
      // shadow from the inner rail follows all four edges of the oil.
      vec2 edge=abs(vec2(fract(px.x/256.),(px.y-584.)/432.)-.5);
      float cut=1.-.241*smoothstep(.392,.473,max(edge.x,edge.y*.96));
      float wash=(1.-smoothstep(.034,.52,edge.x))*(1.-smoothstep(605.,980.,px.y));
      outgoingLight=outgoingLight*cut+diffuseColor.rgb*
          (vec3(.158,.137,.112)+vec3(.53,.391,.248)*wash);
    }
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
  // Curtain wall reveals use limestone. Printed finishes replace this sample.
  int ft=fKind>22.5?15:clamp(int(fKind+.5),0,22);
  vec4 cfg=swatches[ft];
  vec3 shape=normalize(fN), axes=abs(shape);
  bool floorPlane=axes.y>=max(axes.x,axes.z);
  bool front=axes.z>=axes.x;
  vec3 uAxis=(floorPlane||front)?vec3(1.,0.,0.):vec3(0.,0.,1.);
  vec3 vAxis=floorPlane?vec3(0.,0.,1.):vec3(0.,1.,0.);
  vec2 plan=vec2(dot(fP,uAxis),dot(fP,vAxis));
  vec2 q=plan*cfg.y;
  if(ft==1){
    // Run pan tiles downhill on both halves of a pitched roof.
    q=axes.z>axes.x?fP.xz:fP.zx;
    q*=vec2(cfg.y,(axes.z>axes.x?shape.z:shape.x)<0.?-cfg.y:cfg.y);
  }
  if(ft==2 && !floorPlane)q=plan.yx*.36;
  // Continue the veneer along a drawer face but shift the grain on
  // separate banks of cabinetry to avoid identical runs of walnut.
  if(ft==7 && !floorPlane)q.x+=.473*floor((front?fP.z:fP.x)*.34);
  if(ft==18)q=plan*vec2(1.12,.86);
  if(ft==3||ft==17)q.y=clamp((fP.y-.3)*.255,.03,.97);
  if(ft==5||ft==6)q+=vec2(.5);
  vec4 relief=sampleRelief(q,cfg.x);
  vec2 grad=(relief.xy-.5)*cfg.z;
  if(ft==1){
    if((axes.z>axes.x?shape.z:shape.x)<0.) grad.y=-grad.y;
    if(axes.x>=axes.z)grad=grad.yx;
  }
  if(ft==2 && !floorPlane)grad=grad.yx;
  vec3 slope=uAxis*grad.x+vAxis*grad.y;
  // Keep the slope in the tangent plane on vaulted and rounded geometry.
  normal=normalize(normal+mat3(viewMatrix)*(slope-shape*dot(shape,slope)));
  vec3 pigment=diffuseColor.rgb;
  float tone=relief.b*1.61;
  if(ft==0 || ft==4 || ft==15 || ft==20) {
    // Dry caps are brighter than lower, exposed courses. Avoid a
    // stark division at every repeat of the relief texture.
    float exposure=clamp(.5+shape.y*.37+.24*(tone-1.),0.,1.);
    if(ft==15 || ft==0) {
      pigment*=mix(vec3(.896,.872,.81),vec3(1.059,1.05,1.038),exposure);
    }
    // Rain-darkened stones along the skirt and soft dirt under projecting lips.
    float patina=(1.-smoothstep(.08,.86,fP.y))*(1.-axes.y);
    pigment*=mix(vec3(1.),vec3(.77,.726,.594),patina);
    tone*=.91+.09*smoothstep(-.97,-.35,shape.y);
  }
  float gilt=max(0.,(relief.a-.055)*1.1);
  float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
  roughnessFactor=clamp(cfg.w+.17*(.98-tone),.1,.98);
  if(ft==2||ft==5||ft==6||ft==18||ft==21||ft==22){
    vec3 trim=ft==6?vec3(.81,.44,.114):vec3(.785,.42,.105);
    float k=gilt*(ft==21?.48:ft==6?.42:.86);
    pigment=mix(pigment,trim,k);
    roughnessFactor=mix(roughnessFactor,.3,k);metalnessFactor=k*.67;
    if(ft==22)totalEmissiveRadiance+=pigment*(1.-nv)*(1.-nv)*.35;
    if(ft==2){
      pigment*=mix(vec3(.78,.81,.835),vec3(1.02,1.,.983),smoothstep(.42,1.,tone));
      roughnessFactor=clamp(.21+.25*(1.-tone)+.15*abs(grad.y),.16,.46);
    }
  }else if(ft==1){
    // Mineral deposits accumulate in the channel of each barrel tile.
    float oxide=smoothstep(.67,1.13,tone);
    pigment*=mix(vec3(.853,.734,.611),vec3(1.052,1.117,1.124),oxide);
    roughnessFactor=clamp(.802-.256*oxide+.17*abs(grad.y),.48,.88);
  }else if(ft==3){
    vec3 rr=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float sky=smoothstep(-.13,.26,rr.y);
    // The sky catches the uneven panes above each recessed sill.
    float bay=fract((plan.x+.235)*.53);
    float reveal=smoothstep(.0,.19,min(bay,1.-bay));
    sky*=.83+.17*reveal;
    float haze=.5+.5*cos(rr.x*7.+rr.z*4.);
    vec3 twilight=vec3(.52,.241,.06)*evening*(.56+.44*haze);
    totalEmissiveRadiance+=mix(vec3(.011,.021,.025),vec3(.076,.134,.19),sky)*(1.-evening)+twilight;
    metalnessFactor=.32;
  }else if(ft==7 || ft==16){
    // Alternating polished and open pores in mahogany and parquet.
    float openPore=1.-smoothstep(.55,1.14,tone);
    pigment*=mix(vec3(1.05,1.,.99),vec3(.903,.79,.69),openPore);
    roughnessFactor=.218+.206*openPore+.105*abs(grad.y);
    if(ft==7){
      float fibre=abs(grad.y)*.72+.22*(1.-nv);
      pigment+=vec3(.078,.033,.01)*fibre;
      roughnessFactor=clamp(roughnessFactor-.058*fibre,.171,.435);
    }
    if(ft==16){
      pigment=mix(pigment,vec3(.61,.314,.106),gilt*.79);
      roughnessFactor-=.054*gilt;
    }
  }else if(ft==8){
    // Mask stores exposed bole and darker bronze at worn relief edges.
    metalnessFactor=.917-.32*gilt;
    pigment*=mix(vec3(.67,.56,.368),vec3(1.045,1.024,1.),smoothstep(.65,1.,tone));
    roughnessFactor=clamp(.223+.59*(1.-tone)+abs(grad.y)*.6+.217*gilt,.155,.54);
    totalEmissiveRadiance+=pigment*.045;
  }else if(ft==9){
    // A warm core through the cut crystal, with cooler grazing facets.
    float rim=1.-nv;
    totalEmissiveRadiance+=pigment*(2.18+1.62*rim)+vec3(.68,.59,.42)*rim*rim;
  }else if(ft==14 || ft==19){
    float rim=1.-nv;
    pigment*=mix(vec3(.61,.58,.605),vec3(1.087,1.048,1.),nv);
    if(ft==14){
      // Embroidered silk threads pick up a warmer edge than the pile.
      pigment=mix(pigment,vec3(.754,.435,.138),gilt*(.38+.35*rim));
      metalnessFactor=.34*gilt;
    }
    roughnessFactor=clamp(cfg.w-.18*rim,.31,.93);
    totalEmissiveRadiance+=(pigment+.016)*rim*rim*(ft==14?.64:.17);
  }else if(ft==17){
    vec3 sky=mix(vec3(.49,.66,.63),vec3(1.75,1.6,1.23),tone);
    totalEmissiveRadiance+=mix(sky,vec3(.058,.15,.28),evening)*(1.-.62*gilt);
  }
  diffuseColor.rgb=pigment*max(tone,.26);
`;
const waterfront = `
  if(fKind>22.5){
    // Villa oils and ticker displays reuse normalized vertex colours for UVs.
    vec3 ink=texture2D(museumMap,vColor.xy).rgb;
    bool screen=fKind>23.5;
    normal=normalize(mat3(viewMatrix)*shape);
    // A shaded top rail and reflected light from the gilded liner.
    vec2 crop=(vColor.xy*vec2(2048.,1024.)-vec2(1032.,8.))/vec2(512.,340.);
    vec2 skirt=abs(fract(crop)-vec2(.484,.476));
    float giltLight=(1.-smoothstep(.28,.489,skirt.x))*(1.-smoothstep(.05,.79,fract(crop.y)));
    diffuseColor.rgb=ink*(screen?.21:1.-.235*smoothstep(.389,.471,max(skirt.x,skirt.y)));
    totalEmissiveRadiance=ink*(screen?vec3(1.28):vec3(.09)+vec3(.422,.264,.149)*giltLight);
    roughnessFactor=screen?.19:.6;
    metalnessFactor=0.;
  }else if(ft==10){
    vec2 r1=texture2D(meadowMacro,plan*.17+worldTime*vec2(.023,.014)).xy;
    vec2 r2=texture2D(meadowMacro,plan*.3+worldTime*vec2(.026,-.04)).yx;
    vec3 waves=vec3(r1.x+r2.x-.52,0.,r1.y+r2.y-.55);
    normal=normalize(normal+mat3(viewMatrix)*waves*.41);
    float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
    pigment=mix(pigment,vec3(.25,.42,.55),rim*.85);
    float surf=1.-smoothstep(0.,.38,abs(fP.x-35.+waves.x*2.+sin(fP.z*1.5+worldTime)*.87));
    diffuseColor.rgb=mix(pigment,vec3(.83,.9,.88),surf);
    roughnessFactor=.18;metalnessFactor=.15;
    if(fP.x<31.){
      // Ripple refraction over pale tiled steps fading to the deep teal lane.
      vec2 basinUV=fP.xz-vec2(26.9,0.);
      vec2 lip=vec2(3.35,6.52)-abs(basinUV);
      float edge=min(lip.x,lip.y);
      float deep=smoothstep(.04,1.83,edge+waves.z*.11);
      vec2 bottom=(basinUV+waves.xz*.42+normalize(vViewPosition).xy*.085)*5.;
      vec2 line=abs(fract(bottom)-.5);
      float grout=smoothstep(.452,.497,max(line.x,line.y))*(1.-smoothstep(5.,15.,length(vViewPosition)));
      float edgeShade=smoothstep(.0,.31,edge);
      float meniscus=1.-smoothstep(.018,.086,edge+.069*waves.x);
      float band=1.-smoothstep(.0,.09,abs(edge-.352+.04*waves.z));
      float lace=1.-smoothstep(.01,.073,abs(waves.x+waves.z-.09));
      vec3 tint=mix(vec3(.092,.54,.569),vec3(.012,.164,.199),deep);
      // Dark blue waterline tiles and a thin refracted highlight on
      // the coping. Reuse the current pair of normal samples.
      tint*=mix(vec3(1.),vec3(.34,.56,.86),band*.86)*(.684+.316*edgeShade);
      tint+=vec3(.26,.318,.324)*meniscus;
      float caustic=1.-smoothstep(.014,.119,abs(waves.x-.62*waves.z-.07));
      diffuseColor.rgb=tint*(.905+.29*lace+.155*grout+caustic*(.44-.22*deep))*(.65+.35*smoothstep(0.,.23,edge));
      roughnessFactor=.104;metalnessFactor=.025;
    }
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
  const civic = kind === "civic";
  mat.userData.civic = civic;
  mat.userData.resortPigment = outside;
  mat.userData.residence = true;
  mat.customProgramCacheKey = () =>
    "architectural-v3-" + (vault ? "vault" : kind);
  const original = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, renderer) => {
    original(s, renderer);
    s.uniforms.finishAtlas = surfaces;
    if (outside && !vault) s.uniforms.museumMap = collection;
    s.uniforms.evening = ambientTime;
    if (civic) {
      s.uniforms.civicGrid = civicProbes;
      s.uniforms.civicAtlas = civicArt;
      s.uniforms.crash = marketCrash;
      s.uniforms.arcadesMap = civicMirrors;
    } else if (!vault) {
      s.uniforms.roomLight = rooms;
      s.uniforms.galleriesMap = reflections;
    }
    s.vertexShader =
      "attribute float finish; varying float fKind; varying vec3 fP,fN;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      fP=position;fN=normal;fKind=finish;
      ${
        outside
          ? `
      #ifdef USE_COLOR
        if(finish<22.5){
          vColor.rgb*=vColor.rgb;
        }else{
          vec3 bytes=floor(color.rgb*255.+.5);
          vColor.xy=(bytes.xy*16.+vec2(floor(bytes.z/16.),mod(bytes.z,16.)))/vec2(4096.,2048.);
          vColor.z=0.;
        }
      #endif
      `
          : ""
      }
      ${
        civic
          ? `
        if(finish<23.5){
          vColor.rgb*=vColor.rgb;
        }else if(finish<26.5){
          vec3 bytes=floor(color.rgb*255.+.5);
          vColor.xy=(bytes.xy*16.+vec2(floor(bytes.z/16.),mod(bytes.z,16.)))/vec2(3072.,2048.);
          vColor.z=0.;
        }
        if(finish>26.5){
          float phase=position.x*4.2+position.y*.85-worldTime*4.3;
          float sway=.103*sin(phase)+.032*sin(phase*1.71);
          transformed.z+=color.b*sway;
          fN=normalize(vec3(-color.b*.43*cos(phase),-color.b*.087*cos(phase),1.))*normal.z;
        }
      `
          : ""
      }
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
      (outside && !vault ? "uniform sampler2D museumMap;\n" : "") +
      (vault
        ? "uniform float evening;\n"
        : interiorGLSL +
          (civic
            ? civicGLSL +
              arcadeGLSL +
              "uniform sampler2D civicAtlas;uniform float crash;\n"
            : reflectionGLSL)) +
      s.fragmentShader
        .replace(
          "#include <normal_fragment_maps>",
          "#include <normal_fragment_maps>\n" +
            finishGLSL +
            (civic ? civicSurface : "") +
            (outside && !vault ? waterfront : ""),
        )
        .replace(
          "#include <opaque_fragment>",
          `
        ${
          vault
            ? `
        // Amber vertical wall lights and mirrored ceiling bars follow
        // the underground vault layout, even when switching stock tiers.
        vec3 viewRay=reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix);
        float dx=11.57-abs(fP.x);
        float wallStrip=1./(1.+.39*dx*dx);
        vec3 lightTint=vec3(1.,.55,.21);
        outgoingLight+=diffuseColor.rgb*(vec3(.101,.139,.19)+lightTint*wallStrip*.88);
        if((ft==2 || ft==8) && viewRay.y>.04) {
          vec2 bars=fP.xz+viewRay.xz*(7.94-fP.y)/max(.04,viewRay.y);
          float width=abs(fract(bars.y*.5+.5)-.5);
          float gloss=1.-smoothstep(.025,.06+roughnessFactor*.26,width);
          vec2 edge=1.-smoothstep(vec2(9.,7.74),vec2(10.5,8.84),abs(bars));
          outgoingLight+=mix(vec3(.107),pigment,metalnessFactor)*lightTint*edge.x*edge.y*gloss;
        }`
            : `
        vec3 specTint=mix(vec3(.19),diffuseColor.rgb,metalnessFactor);
        outgoingLight=${civic ? "civicLighting" : "residenceLight"}(vSite,inverseTransformDirection(normal,viewMatrix),
          outgoingLight,diffuseColor.rgb,specTint,max(0.,1.-roughnessFactor*1.32));
        ${civic ? civicSpecular : reflectFinish}
        if(floorPlane)outgoingLight*=floorContact(vSite,playerPos);
        `
        }
        #include <opaque_fragment>`,
        );
  };
  return mat;
}
