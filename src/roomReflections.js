// Local coordinates of the static panoramas. One 7x4 atlas for the two
// estates. Box projection keeps furniture and bright openings anchored to
// the building as the eye moves. Never render a second view during play.
export const galleries = [
  // White House north rooms, state rooms, Cross Hall and the two lawns
  [-13.5, 1.94, -4.53],
  [-8.5, 1.94, -4.53],
  [0, 1.91, -3.6],
  [8.5, 1.94, -4.53],
  [13.5, 1.94, -4.53],
  [-13, 1.95, 6.5],
  [-7, 1.95, 6.5],
  [0, 1.95, 6.6],
  [10, 1.95, 6.5],
  [0, 1.95, 2.52],
  [0, 2.6, -18.45],
  [0, 2.7, 16.3],
  // Ballroom, salon wings, arrival, back terrace, pool
  [0, 2.08, 1.6],
  ...[-8, 0, 8].flatMap((z) =>
    [-17.5, -10.5, 10.5, 17.5].map((x) => [x, 2.06, z + 0.69]),
  ),
  [0, 2.65, -16.1],
  [0, 2.65, 17.8],
  [26.9, 1.05, 0],
];
export const reflections = { value: null };

export const reflectionGLSL = `
uniform sampler2D galleriesMap;
const vec3 captureEye[28]=vec3[28](
  ${galleries.map((p) => "vec3(" + p.map((v) => v.toFixed(3)).join(",") + ")").join(",\n")});
// Project a second, transmitted ray to the lawn outside the sash.
// The outside and inside captures have different centres and parallax.
vec3 transmittedGarden(vec3 p, vec3 ray) {
  bool dc=p.z<0.;
  vec3 q=p-(dc?vec3(56.,2.,-108.):vec3(54.,1.,64.));
  int id=(!dc && q.x>20.)?27:((dc?10:25)+(q.z>0.?1:0));
  // The lawn and nearby palms present different focal distances.
  // Keep lateral movement at the window, compress only the far canopy.
  vec3 r=q+ray*(id==27?19.:dc?32.:27.)-captureEye[id];
  // Inverse of the offline octahedron's elevation bias. Keep the
  // geometry projected onto the same world-space horizon.
  r.y=(r.y*.98-(id==27?.27:.62))*1.74;
  r/=max(1e-5,dot(abs(r),vec3(1.)));
  vec2 uv=r.y>=0.?r.xz:(1.-abs(r.zx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),r.xz));
  vec2 cell=vec2(id%7,id/7);
  vec3 garden=textureLod(galleriesMap,(cell+.5+uv*(64./144.))/vec2(7.,4.),.15).rgb;
  vec3 daylight=vec3(.014,.027,.044)+garden*garden*
      (dc?vec3(2.37,2.81,3.14):vec3(2.74,3.09,3.37));
  // The thin curtain scatters high sky more than low garden detail.
  daylight+=vec3(.086,.096,.12)*smoothstep(.0,.47,ray.y);
  return mix(daylight,vec3(.026,.057,.119)+garden*vec3(.061,.138,.256),evening);
}
vec3 galleryLight(vec3 p,vec3 ray,float rough,bool basin) {
  bool dc=p.z<0.;
  vec3 q=p-(dc?vec3(56.,2.,-108.):vec3(54.,1.,64.));
  vec3 mag=abs(q);
  bool outer=dc?(mag.x>15.85 || mag.z>8.9 || q.y>4.45)
               :(mag.x>20.92 || mag.z>11.9 || q.y>4.99);
  int id;
  vec3 halfBox,center;
  if(outer || basin){
    // The east casements face the pool. Keep those reflections anchored
    // to the palms as the camera crosses the villa's centre plane.
    bool terrace=basin || (!dc && q.x>20.9 && mag.z<12.);
    id=terrace?27:((dc?10:25)+(q.z>0.?1:0));
    halfBox=terrace?vec3(6.,4.,9.):vec3(22.,7.,16.);
    center=captureEye[id];
  }else if(dc){
    if(q.z<1.){
      id=q.x< -11.?0:q.x< -6.?1:q.x<6.?2:q.x<11.?3:4;
      halfBox=vec3(id==2?5.94:2.49,2.21,4.95);
      center=vec3(captureEye[id].x,2.21,-4.);
    }else if(q.z<4.){
      id=9;center=vec3(0.,2.2,2.5);halfBox=vec3(15.8,2.2,1.51);
    }else{
      id=q.x< -10.?5:q.x< -4.?6:q.x<4.?7:8;
      center=vec3(captureEye[id].x,2.21,6.5);
      halfBox=vec3(id==8?5.95:id==7?3.95:2.95,2.21,2.48);
    }
  }else if(mag.x<7.){
    id=12;center=vec3(0.,2.5,0.);halfBox=vec3(7.,2.5,11.92);
  }else{
    int row=q.z< -4.?0:(q.z>4.?2:1);
    int col=q.x< -14.?0:q.x<0.?1:q.x<14.?2:3;
    id=13+row*4+col;
    center=captureEye[id]+vec3(0.,.44,-.69);
    halfBox=vec3(3.5,2.5,4.);
  }
  vec3 delta=clamp(q-center,-halfBox+.04,halfBox-.04);
  vec3 D=(halfBox-sign(ray)*delta)/max(vec3(.0001),abs(ray));
  vec3 r=center+delta+ray*min(min(D.x,D.y),D.z)-captureEye[id];
  r.y*=1.74;
  r/=max(1e-5,dot(abs(r),vec3(1.)));
  vec2 uv=r.y>=0.?r.xz:(1.-abs(r.zx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),r.xz));
  vec2 cell=vec2(id%7,id/7);
  float mip=clamp(rough*rough*8.7+length(p-cameraPosition)*.028-.15,.07,2.8);
  vec3 sampled=textureLod(galleriesMap,(cell+.5+uv*(64./144.))/vec2(7.,4.),mip).rgb;
  return sampled*sampled*3.*mix(vec3(1.),outer?vec3(.22,.3,.42):vec3(1.04,.86,.69),evening);
}`;

export const reflectFinish = `
  bool pool=ft==10 && fP.x<31. && axes.y>.63;
  bool glaze=ft==3 || ft==17;
  bool metal=ft==8;
  if(ft==9 && fP.y>2.32){
    // A lit crystal drop transmits the candle core, with a cool reflection
    // on the bevel. The direction changes from facet to facet as we move.
    vec3 flashRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float align=abs(dot(flashRay,vec3(.294,.478,-.828)));
    float spark=smoothstep(.859,.997,align);
    float bevel=1.-nv;
    float proximity=1.-smoothstep(8.,22.,length(vViewPosition));
    // Distinct opposing facets catch the wick and cooler window.
    float wick=smoothstep(.873,.986,dot(flashRay,vec3(-.423,.801,.424)));
    vec3 prism=vec3(.622,.873,1.24)*(bevel*bevel+.96*spark*spark)
              +vec3(1.62,1.058,.53)*wick*wick;
    outgoingLight+=prism*proximity*(.59+.27*evening);
  }
  bool polished=(ft==2 || ft==16 || ft==7 || ft==18) && floorPlane;
  if((pool || glaze || metal || polished) && dot(vViewPosition,vViewPosition)<48.*48.){
    vec3 R=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float grazing=1.-nv;
    grazing*=grazing;
    grazing*=grazing;
    float nearWeight=1.-smoothstep(34.,48.,length(vViewPosition));
    vec3 reflection=galleryLight(vSite,R,roughnessFactor,pool);
    if(ft==17){
      vec3 view=normalize(vSite-cameraPosition);
      vec3 through=transmittedGarden(vSite,normalize(view+vec3(grad.x,grad.y,0.)*.096));
      // More glass is traversed at glancing angles, tinting the
      // transmitted image just before reflection takes over.
      through*=mix(vec3(1.),vec3(.56,.76,.782),grazing);
      outgoingLight=mix(outgoingLight,through,.954*nearWeight);
    }
    if(ft==3 && axes.y<.2 && length(vViewPosition)<29.){
      // Opposite ray through the glazing. Move the sample beyond the
      // exterior wall and project it into the furnished room behind it.
      // The street reflection remains in a separate coordinate frame.
      bool dc=vSite.z<0.;
      vec3 origin=dc?vec3(56.,2.,-108.):vec3(54.,1.,64.);
      vec3 extent=dc?vec3(15.62,4.3,8.71):vec3(20.66,4.85,11.57);
      vec3 pane=vSite-origin;
      float level=1.-smoothstep(extent.y+.05,extent.y+.31,pane.y);
      vec3 look=normalize(vSite-cameraPosition);
      // Travel through the reveal to the interior plane. Project both
      // sash and side glazing into the appropriate room at oblique angles.
      float dz=front?abs(pane.z)-extent.z:abs(pane.x)-extent.x;
      float dep=clamp(dz/max(.23,abs(front?look.z:look.x)),0.,.87);
      vec3 local=clamp(pane+look*dep,-extent,extent);
      float pass=(1.-smoothstep(15.,29.,length(vViewPosition)))*level;
      vec3 behind=galleryLight(origin+local,look,.144,false);
      vec3 reveal=behind*mix(vec3(.446,.511,.539),vec3(1.29,.961,.714),evening);
      outgoingLight=mix(outgoingLight,outgoingLight*.26+reveal,pass*(1.-grazing));
    }
    vec3 f0=metal?diffuseColor.rgb*.887:vec3(pool?.043:glaze?.122:ft==2?.107:.066);
    // Preserve the grazing glint along the edge of marble while
    // keeping rougher veins and damaged gold leaf less reflective.
    float energy=1.-roughnessFactor*(glaze?.19:.57);
    if(polished){
      // Veins interrupt the longer reflected image between stone joints.
      float seal=smoothstep(.42,1.,tone);
      energy*=mix(.52,1.26,seal);
      // Do not brighten contact shadows or unsealed stone joints
      // with an unobstructed panorama at glancing angles.
      float aperture=smoothstep(.013,.196,dot(outgoingLight,vec3(.22,.68,.1)));
      reflection*=mix(vec3(1.),vec3(1.09,1.064,1.021),grazing)*
                  (.51+.49*aperture)*(.63+.37*seal);
    }
    vec3 f=mix(f0*energy,vec3(metal?.96:glaze?.732:pool?.414:.585),grazing)*nearWeight;
    outgoingLight=outgoingLight*(1.-f*(metal?.14:.68))+reflection*f;
  }
`;
