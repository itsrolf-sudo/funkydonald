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
       horizon=mix(horizon,mix(vec3(.61,.71,.78),vec3(.077,.085,.052),smoothstep(3.5,5.,u)),cliff);
       openView*=1.-cliff;
    }
 }
 horizon+=vec3(.53,.31,.14)*pow(align,48.)*sunlit*openView;
 float shine=pow(align,590.)*sunlit*openView;
 vec3 color=mix(vec3(.027,.195,.218),vec3(.005,.065,.104),smoothstep(.1,.66,deep));
 if(quality>.5 && dist<104.){
   // Snell projection onto the bed. Alpha preserves actual underwater geometry.
   vec3 ray=refract(-V,N,.7502);
   vec2 floorUV=site.xz+ray.xz*(deep/max(.24,-ray.y));
   vec3 stones=texture2D(bed,floorUV*.64).rgb;
   float lens=1.+.48*smoothstep(.54,.79,turbulence);
   color=mix(color,stones*vec3(.44,.55,.51)*lens,nearMix*.68*exp(-deep*4.8));
 }
 color*=.44+.83*sunlit;
 color=mix(color,horizon*(.36+.78*sunlit),min(.77,f*.78+.076));
 color+=vec3(7.,4.87,2.36)*shine;
 float foam=smoothstep(.588,.88,turbulence+.28*churn)*churn;
 if(quality>.5)foam+=.114*shore*smoothstep(.63,.94,ring);
 foam=clamp(foam+impact*.49+ripple*.26,0.,1.);
 color=mix(color,vec3(.86,.94,.96)*(.46+1.21*sunlit),foam);
 float alpha=clamp(.32+deep*.64+f*.51+foam+.12*shine,.22,.985);
 if(detail.x<-.12) discard;
 gl_FragColor=vec4(color,alpha*smoothstep(-.13,.035,detail.x));
}`;
export const cascadeVS = `
attribute vec4 reach;
void main(){
 site=position;st=uv;detail=reach;
 float u=st.x, fall=st.y;
 float wave=sin(3.4*u+fall*13.-clock*7.)+.5*sin(u*7.3-fall*21.+clock*10.);
 site.x+=.088*wave*fall;
 site.z+=.118*wave*(.18+fall)+.08*sin(u*6.+detail.z)*fall;
 gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);
}`;
export const cascadeFS = `
void main(){
 // Travel coordinate is elapsed free-fall time, so the streaks accelerate.
 float a=st.x, v=st.y, phase=detail.z;
 float t=v*1.94-clock;
 vec2 drift=vec2(.006*sin(t*3.+phase),t*.29);
 vec3 streak=texture2D(flow,vec2(a*.124+phase,0.)+drift).rgb;
 vec3 spray=texture2D(flow,vec2(a*.296+phase,t*.68)+.024*streak.rg).rgb;
 float filaments=.65*streak.b+.35*spray.b;
 float threads=texture2D(flow,vec2(a*.203,phase+.011*clock+.06*v)).b;
 if(quality>.5 && distance(cameraPosition,site)<88.){
    vec3 fine=texture2D(flow,vec2(a*.76+phase,t*1.34)+.021*spray.rg).rgb;
    filaments+=.25*(fine.b-.5);
 }
 float streams=texture2D(flow,vec2(a*.056+phase,.009*t)).b;
 float band=smoothstep(.22,.81,.67*streams+.33*threads);
 float aerated=clamp((filaments-.48)*1.44+.2*threads+.41*band+.54*v*v,0.,1.);
 float opacity=smoothstep(.0,.18,detail.x+.12*(spray.b-.5));
 vec3 water=mix(vec3(.018,.063,.085),vec3(.77,.89,.97),aerated);
 float lit=lightAt(site);
 water*=vec3(.36,.46,.55)+lit*vec3(1.,.86,.56)*(.21+threads);
 water*=.48+.74*band;
 water+=vec3(.93,.92,.86)*smoothstep(.72,.95,threads)*(.5+lit);
 float alpha=clamp(.24+.51*filaments+.29*band+.25*v-.17*phase,.08,.98);
 gl_FragColor=vec4(water,opacity*alpha*detail.y);
}`;
export const mistVS = `
attribute vec4 seed;
uniform float pixels;
varying float strength;
void main(){
 float p=fract(seed.x+clock*seed.w);
 float drop=step(.5,seed.z);
 vec3 q=position;
 q.x+=seed.y*p*1.7+.59*p*p;
 q.z+=p*(1.6+seed.x);
 q.y+=mix(2.6*p,6.*p*(1.-p),drop);
 site=q;st=vec2(seed.x,p);detail=seed;
 vec4 mv=viewMatrix*vec4(q,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(pixels*mix(.77+p*1.8,.046,drop)/max(.3,-mv.z),1.,132.);
 strength=smoothstep(0.,.18,p)*(1.-smoothstep(.33,1.,p))*mix(.13,.79,drop);
}`;
export const mistFS = `
varying float strength;
void main(){
 vec2 p=gl_PointCoord-.5;
 float cloud=1.-smoothstep(.02,.25,dot(p,p));
 if(detail.z<.5)cloud*=.27+1.1*texture2D(flow,.31*p+st*.42).b;
 gl_FragColor=vec4(vec3(1.,1.05,1.1)*(.64+.93*lightAt(site)),strength*cloud);
}`;
