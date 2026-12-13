// The two normal channels and breakup mask share one mipmapped tile.
export const common = `
uniform sampler2D flow,clouds;
uniform vec3 sun;
uniform float clock,quality;
varying vec3 site;
varying vec2 st;
varying vec4 detail;
float lightAt(vec3 p){
 vec2 wind=vec2(.10,.035)*clock;
 return .15+.85*texture2D(clouds,(p.xz-sun.xz/sun.y*p.y+wind)/512.+.5).r;
}
`;
export const streamVS = `
attribute vec4 reach;
void main(){
 st=uv;detail=reach;site=position;
 float waves=sin(st.y*3.7+st.x*2.9-clock*3.9)+.53*sin(st.x*6.2-st.y*4.1+clock*5.1);
 site.y+=.013*waves*smoothstep(.02,.3,detail.x);
 gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);
}`;
export const streamFS = `
uniform sampler2D bed,shade,wide;
uniform mat4 lightMatrix,wideMatrix;
uniform vec3 hero;
float sampleShade(sampler2D tex,vec3 v){
 float d=dot(texture2D(tex,v.xy),vec4(.99609375,.0038909912,.00001519918,.0000000596046));
 return smoothstep(v.z-.0014,v.z+.0002,d);
}
float visibility(){
 vec3 a=(lightMatrix*vec4(site,1.)).xyz;
 if(all(lessThan(abs(a-.5),vec3(.492))))return sampleShade(shade,a);
 a=(wideMatrix*vec4(site,1.)).xyz;
 if(all(lessThan(abs(a-.5),vec3(.492))))return sampleShade(wide,a);
 return 1.;
}
void main(){
 vec3 eye=cameraPosition-site;
 float dist=length(eye);
 vec3 V=eye/dist;
 float deep=max(0.,detail.x);
 float nearMix=1.-smoothstep(47.,103.,dist);
 float t=clock;
 vec2 uv=st*vec2(.154,.123);
 vec3 a=texture2D(flow,uv-vec2(.017,.154)*t).rgb;
 vec3 b=texture2D(flow,uv*vec2(1.7,2.16)+vec2(.032,-.267)*t+.043*a.rg).rgb;
 vec2 slope=(a.rg-.5)*.57+(b.rg-.5)*.31;
 float turbulence=a.b*.63+b.b*.37;
 float wet=1.-smoothstep(-.02,.18,deep);
 float shore=1.-smoothstep(.015,.27,deep);
 float wake=detail.y;
 float impact=detail.w;
 float churn=clamp(.48*shore+wake+impact,0.,1.);
 if(quality>.5 && dist<104.){
   vec3 c=texture2D(flow,uv*4.33+vec2(.06,-.58)*t+.024*b.rg).rgb;
   slope+=(c.rg-.5)*(.14+.31*churn)*nearMix;
   turbulence+=nearMix*(c.b-.5)*.28;
 }
 // A rough ring of entrained bubbles expands from the impact line.
 float surge=0.;
 if(impact>.001) {
   vec2 plume=site.xz-vec2(-100.,-193.57);
   float front=length(vec2(max(0.,abs(plume.x)-3.15),plume.y));
   surge=sin(front*6.9-t*6.2+3.2*a.b+b.b)*impact;
   slope+=(a.gr-.5)*impact*.63+vec2(.023,.071)*surge;
   turbulence+=.12*surge;
 }
 float ring=sin(39.*deep-t*4.+a.b*3.);
 slope.y+=.034*ring*shore;
 slope+=.077*wake*vec2(sin(wake*15.+t*5.),cos(wake*14.+t*5.));
 vec2 tangent=normalize(vec2(detail.z,1.));
 vec2 grad=vec2(tangent.y,-tangent.x)*slope.x+tangent*slope.y;
 vec2 stepDir=site.xz-hero.xz;
 float r=length(stepDir);
 float ripple=(1.-smoothstep(.27,1.48,r))*(1.-smoothstep(.45,.76,abs(hero.y-site.y)));
 grad+=stepDir/max(.05,r)*sin(r*25.-t*10.)*ripple*.104;
 vec3 N=normalize(vec3(grad.x,1.,grad.y+.025));
 vec3 R=reflect(-V,N);
 float f=.027+.973*pow(1.-clamp(dot(V,N),0.,1.),5.);
 float sunlit=lightAt(site);
 if(dist<111.)sunlit*=.08+.92*visibility();
 // Analytic sky reflection, including shaded banks at grazing angles.
 float sky=smoothstep(-.11,.42,R.y+.17-.11*wet-.17*wake);
 vec3 horizon=mix(vec3(.028,.060,.036),vec3(.146,.288,.43),sky);
 float align=max(0.,dot(R,sun));
 // Reflect the arch and cliffs analytically, without a second scene render.
 float openView=1.;
 if(quality>.5 && dist<76. && abs(R.z)>.07){
    float tArch=(-146.-site.z)/R.z;
    if(tArch>.0&&tArch<46.){
       vec2 hit=site.xy+R.xy*tArch;
       float u=abs(hit.x+52.);
       float soffit=2.15+7.05*sqrt(max(0.,1.-u*u*.016));
       float top=6.+7.3*cos(.07854*u);
       float wall=(1.-smoothstep(19.,21.,u))*smoothstep(soffit-.45,soffit+.25,hit.y)*(1.-smoothstep(top-.42,top+.42,hit.y));
       horizon=mix(horizon,vec3(.13,.106,.072)*(.68+.42*turbulence),wall);
       openView-=wall;
    }
    float tCliff=(-197.-site.z)/R.z;
    if(tCliff>0.&&tCliff<36.){
       vec2 hit=site.xy+R.xy*tCliff;
       float u=abs(hit.x+100.);
       float cliff=(1.-smoothstep(17.,23.,hit.y))*(1.-smoothstep(21.,29.,u));
       float reflectedFalls=(.35+.81*turbulence)*(1.-smoothstep(3.25,4.8,u+1.4*(a.b-.5)));
       horizon=mix(horizon,mix(vec3(.053,.069,.047),vec3(.63,.75,.84),reflectedFalls),cliff);
       openView*=1.-cliff;
    }
 }
 horizon+=vec3(.53,.31,.14)*pow(align,48.)*sunlit*openView;
 float shine=pow(align,590.)*sunlit*openView;
 vec3 color=mix(vec3(.023,.182,.168),vec3(.006,.058,.079),smoothstep(.1,.66,deep));
 if(quality>.5 && dist<104.){
   // Snell projection onto the bed. Alpha preserves actual underwater geometry.
   vec3 ray=refract(-V,N,.7502);
   vec2 floorUV=site.xz+ray.xz*(deep/max(.24,-ray.y));
   vec3 stones=texture2D(bed,floorUV*.64).rgb;
   float lens=.9+.73*smoothstep(.54,.79,turbulence);
   color=mix(color,stones*vec3(.44,.55,.51)*lens,nearMix*.68*exp(-deep*4.8));
 }
 color*=.44+.83*sunlit;
 color=mix(color,horizon*(.36+.78*sunlit),min(.77,f*.78+.076));
 color+=vec3(7.,4.87,2.36)*shine;
 float foam=smoothstep(.588,.88,turbulence+.28*churn)*churn;
 if(quality>.5)foam+=.114*shore*smoothstep(.63,.94,ring);
 foam=clamp(foam+impact*(.35+.68*a.b+.21*surge)+ripple*.26,0.,1.);
 color=mix(color,vec3(.86,.94,.96)*(.46+1.21*sunlit),foam);
 float alpha=clamp(.32+deep*.64+f*.51+foam+.12*shine,.22,.985);
 if(detail.x<-.12) discard;
 gl_FragColor=vec4(color,alpha*smoothstep(-.13,.035,detail.x));
}`;
export const cascadeVS = `
attribute vec4 reach;
void main(){
  st=uv;detail=reach;
  float a=st.x,v=st.y;
  float time=v*1.889-clock;
  vec4 eddy=texture2D(flow,vec2(a*.082+detail.z,time*.205));
  float drift=(eddy.r-.5)*.57+sin(a*3.+time*3.41)*.072;
  site=position;
  site.x+=drift*v;
  site.z+=(eddy.g-.5)*(.2+.44*v)*v;
  site.y+=.074*(eddy.a-.5)*(1.-v);
  gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);
}`;
export const cascadeFS = `
void main(){
  // The mesh is evenly sampled in flight time, not distance fallen.
  float a=st.x,v=st.y,phase=detail.z;
  float t=v*1.889-clock;
  vec4 braid=texture2D(flow,vec2(a*.086+phase,t*.168));
  vec4 spine=texture2D(flow,vec2(a*.12+.29*phase+.013*braid.g,v*.24-.041*clock));
  vec4 split=texture2D(flow,vec2(a*.219+phase,t*.467)+.043*braid.rg);
  float misting=smoothstep(.75,1.,v);
  float core=1.-step(.01,phase);
  float flux=spine.a*.39+braid.a*.33+split.a*.28+.19*(braid.b-.5);
  // Deep channels behind the free jets turn to aerated water at the foot.
  flux+=.10*misting-.088*core-.055*v;
  float micro=0.;
  if(quality>.5 && distance(cameraPosition,site)<68.){
    vec4 fleck=texture2D(flow,vec2(a*.537+phase,t*1.75)+.063*split.rg);
    micro=(fleck.a-.59)*.34+(fleck.b-.46)*.19;
  }
  float fray=(split.b-.5)*(.29+.59*v)+micro+.29*(braid.r-.5);
  float edge=smoothstep(-.015,.27,detail.x+fray);
  float froth=smoothstep(.32,.84,flux+micro+.06*misting);
  float density=clamp(.12+.9*froth+.21*misting+.28*core,0.,1.);
  float broken=smoothstep(.09,.56,flux+fray+.09*(1.-v)+.18*core);
  float lit=lightAt(site);
  vec3 toEye=normalize(cameraPosition-site);
  float scattering=.35+.65*pow(max(0.,-dot(sun,toEye)),4.);
  float sparkle=smoothstep(.65,.96,split.r+.19*micro)*froth;
  float shadow=clamp(.48+spine.b*.67+.22*braid.b,.4,1.2);
  vec3 color=mix(vec3(.017,.046,.064),vec3(.72,.85,.94),froth*froth);
  color*=shadow*(vec3(.46,.56,.67)+vec3(1.28,1.11,.94)*(lit*scattering));
  color+=vec3(.43,.42,.39)*sparkle*lit;
  gl_FragColor=vec4(color,clamp(edge*detail.y*broken*density,0.,1.));
}`;
export const mistVS = `
attribute vec4 seed;
uniform float pixels;
varying float strength;
varying vec3 tint;
void main(){
 float p=fract(seed.x+clock*seed.w);
 float drop=step(.5,seed.z);
 vec3 q=position;
 float wind=sin(clock*.81+seed.x*7.);
 q.x+=seed.y*p*(2.3+.62*drop)+(.86+.33*wind)*p*p;
 q.z+=p*(1.66+seed.x*1.68);
 q.y+=mix((1.6+seed.x*3.5)*p,(4.3+seed.x*5.7)*p*(1.-p),drop);
 site=q;st=vec2(seed.x,p);detail=seed;
 vec4 mv=viewMatrix*vec4(q,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(pixels*mix(1.79+p*3.46,.053+seed.x*.035,drop)/max(.3,-mv.z),1.,128.);
 strength=smoothstep(0.,.13,p)*(1.-smoothstep(.24,1.,p))*mix(.205,.72,drop);
 vec3 viewRay=normalize(q-cameraPosition);
 float scatter=.39+.86*pow(max(0.,dot(viewRay,sun)),5.);
 tint=vec3(.44,.54,.65)+vec3(1.,.88,.69)*scatter*lightAt(q);
}`;
export const mistFS = `
varying float strength;
varying vec3 tint;
void main(){
 vec2 p=gl_PointCoord-.5;
 float cloud=1.-smoothstep(.0,.25,dot(p,p));
 if(detail.z<.5) cloud*=.11+1.33*texture2D(flow,.39*p+st*.73).b;
 gl_FragColor=vec4(tint,strength*cloud);
}`;
