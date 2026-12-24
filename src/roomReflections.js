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
  vec3 r=q+ray*31.-captureEye[id];
  r.y=r.y*.89-1.24;
  r/=max(1e-5,dot(abs(r),vec3(1.)));
  vec2 uv=r.y>=0.?r.xz:(1.-abs(r.zx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),r.xz));
  vec2 cell=vec2(id%7,id/7);
  vec3 garden=textureLod(galleriesMap,(cell+.5+uv*(64./144.))/vec2(7.,4.),.15).rgb;
  vec3 daylight=vec3(.085,.107,.111)+garden*garden*vec3(2.96,3.16,3.39);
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
  r/=max(1e-5,dot(abs(r),vec3(1.)));
  vec2 uv=r.y>=0.?r.xz:(1.-abs(r.zx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),r.xz));
  vec2 cell=vec2(id%7,id/7);
  float mip=clamp(rough*5.5+length(p-cameraPosition)*.025-.29,.3,2.95);
  vec3 sampled=textureLod(galleriesMap,(cell+.5+uv*(64./144.))/vec2(7.,4.),mip).rgb;
  return sampled*sampled*3.*mix(vec3(1.),outer?vec3(.22,.3,.42):vec3(1.04,.86,.69),evening);
}`;

export const reflectFinish = `
  bool pool=ft==10 && fP.x<31. && axes.y>.63;
  bool glaze=ft==3 || ft==17;
  bool metal=ft==8;
  bool polished=(ft==2 || ft==16 || ft==7 || ft==18) && floorPlane;
  if((pool || glaze || metal || polished) && dot(vViewPosition,vViewPosition)<48.*48.){
    vec3 R=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float grazing=1.-nv;
    grazing*=grazing;
    grazing*=grazing;
    float nearWeight=1.-smoothstep(34.,48.,length(vViewPosition));
    vec3 reflection=galleryLight(vSite,R,roughnessFactor,pool);
    if(ft==17)outgoingLight=mix(outgoingLight,transmittedGarden(vSite,normalize(vSite-cameraPosition)),.91*nearWeight);
    if(ft==3 && axes.y<.2 && length(vViewPosition)<29.){
      // Opposite ray through the glazing. Move the sample beyond the
      // exterior wall and project it into the furnished room behind it.
      // The street reflection remains in a separate coordinate frame.
      bool dc=vSite.z<0.;
      vec3 origin=dc?vec3(56.,2.,-108.):vec3(54.,1.,64.);
      vec3 extent=dc?vec3(15.62,4.3,8.71):vec3(20.66,4.85,11.57);
      vec3 pane=vSite-origin;
      float level=1.-smoothstep(extent.y+.05,extent.y+.31,pane.y);
      vec3 local=clamp(pane,-extent,extent);
      vec3 look=normalize(vSite-cameraPosition);
      float pass=(1.-smoothstep(15.,29.,length(vViewPosition)))*level;
      vec3 behind=galleryLight(origin+local,look,.144,false);
      vec3 reveal=behind*mix(vec3(.32,.39,.44),vec3(1.09,.804,.57),evening);
      outgoingLight=mix(outgoingLight,outgoingLight*.35+reveal,pass*(1.-grazing));
    }
    vec3 f0=metal?diffuseColor.rgb*.887:vec3(pool?.086:glaze?.162:ft==2?.096:.062);
    vec3 f=mix(f0,vec3(metal?.95:glaze?.61:.47),grazing)*nearWeight;
    outgoingLight=outgoingLight*(1.-f*(metal?.14:.68))+reflection*f;
  }
`;
