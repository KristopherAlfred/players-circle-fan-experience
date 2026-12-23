// The companion's glass, written for this character. One sphere is shaded analytically: light bends through it per colour
// channel, the studio around it is procedural (no textures to load), and the face floats just under the surface.

const NOISE = /* glsl */ `
float ripple(vec3 p, float t){ return sin(p.x*2.3+t*1.25)*sin(p.y*2.1-t*.9)*.5 + sin(p.z*2.7+p.x*1.7+t*1.6)*.32 + sin(p.y*4.1+t*1.1)*sin(p.x*3.3-t*.7)*.18; }`;

/** Soft studio: a window high on the left, a slim light on the right, a warm floor bounce. */
const STUDIO = /* glsl */ `
float box(vec2 p, vec2 b, float soft){ vec2 d=abs(p)-b; return 1.-smoothstep(-soft,soft,max(d.x,d.y)); }
vec3 studio(vec3 d){
  vec3 c = mix(uDeep*.7, uBody*.5, smoothstep(.35,-1.,d.y));
  vec3 n=normalize(vec3(-.5,.6,.62)), r=normalize(cross(vec3(0.,1.,0.),n)), u=cross(n,r); float f=dot(d,n);
  if(f>0.){ vec2 q=vec2(dot(d,r),dot(d,u))/f; q=mat2(.95,.31,-.31,.95)*q; float w=box(q,vec2(.33,.17),.05)*(.55+.45*smoothstep(-.17,.17,q.y)); c+=mix(vec3(1.),uRim,.28)*w*1.35; }
  c += uRim*.75*smoothstep(.06,.0,abs(d.x-.86))*smoothstep(-.5,.1,d.y)*smoothstep(.75,.2,d.y);
  c += uGlow*1.1*pow(max(0.,dot(d,normalize(vec3(.42,-.8,.35)))),14.);
  return c;
}`;
const COLOURS = /* glsl */ `uniform vec3 uDeep,uBody,uRim,uGlow; uniform float uTime,uFine;`;

export const bodyVertex = /* glsl */ `
uniform float uTime,uWobble; uniform vec4 uStretch;
varying vec3 vN,vP; ${NOISE}
vec3 shape(vec3 p){
  p *= 1. + ripple(p,uTime)*.022*uWobble;
  float along=dot(p,uStretch.xyz), s=uStretch.w, thin=1./sqrt(max(.4,s));
  return p*thin + uStretch.xyz*along*(s-thin);
}
void main(){
  vec3 p=normalize(position), a=normalize(abs(p.y)<.95?cross(p,vec3(0.,1.,0.)):cross(p,vec3(1.,0.,0.))), b=cross(p,a);
  vec3 q=shape(p), qa=shape(normalize(p+a*.02)), qb=shape(normalize(p+b*.02));
  vec3 n=normalize(cross(qa-q,qb-q)); if(dot(n,p)<0.) n=-n;
  vN=n; vP=p; gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
}`;

export const bodyFragment = /* glsl */ `
precision highp float;
${COLOURS}
uniform float uGlowUp,uSolid; uniform vec3 uHead; uniform vec4 uEyes; uniform vec4 uMouth; uniform vec2 uFace; uniform float uAwake;
varying vec3 vN,vP; ${NOISE} ${STUDIO}
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
vec3 through(vec3 n, vec3 v, float ior, out float len){
  vec3 t=refract(-v,n,1./ior); len=max(.0,-2.*dot(t,n)); vec3 e=n+t*len, o=refract(t,-normalize(e),ior);
  return dot(o,o)<.01 ? reflect(t,-normalize(e)) : o;
}
// Smile, open mouth or worried wave, all from one curve. x: curve, y: width, z: open, w: wave.
float mouthDistance(vec2 p){
  float w=.17*uMouth.y, s=clamp(p.x/w,-1.,1.), k=1.-s*s, open=uMouth.z*.085*k, y=-.105*uMouth.x*k + uMouth.w*sin(s*4.4)*.022 - open*.55 + .05*uMouth.x;
  float slope=.21*uMouth.x*s/max(w,.05); return length(vec2(p.x-s*w, (abs(p.y-y)-open*sign(1.)) > 0. ? (abs(p.y-y)-open)/sqrt(1.+slope*slope) : 0.))-.0165;
}
void eye(vec2 p, float open, inout vec3 c, inout float a, vec2 look, float px){
  float o=clamp(open,0.,1.25), shut=1.-smoothstep(.05,.45,o);
  vec2 q=p/vec2(.098,max(.02,.142*o)); float r=length(q), inside=1.-smoothstep(1.-px*9.,1.,r);
  vec3 pool=mix(uDeep*.35,uBody*.75,smoothstep(.2,-1.,q.y)); float lens=inside*(1.-shut);
  c=mix(c,pool,lens*.86); a=max(a,lens*.9); c+=uRim*.34*smoothstep(.72,1.,r)*inside*(1.-shut);
  vec2 g=p-vec2(look.x*.03,.052*o+look.y*.024); float d=length(g)-.064*min(1.,.55+o*.45);
  float dot0=(1.-smoothstep(-px,px,d))*inside*(1.-shut); vec3 cream=mix(vec3(1.,.95,.86),vec3(1.),.3);
  c=mix(c,vec3(3.),dot0); a=max(a,dot0); c+=mix(uGlow,cream,.35)*exp(-max(d,0.)*26.)*.34*(1.-shut)*(.5+uGlowUp*.6);
  // Shut: a glowing line, bent into an arch when happy.
  float s=clamp(p.x/.092,-1.,1.), y=mix(-.03,.052,uFace.x)*(1.-s*s)-.012*uFace.x; float l=length(vec2(p.x-s*.092,(p.y-y)*.86))-.0165;
  float line=(1.-smoothstep(-px,px,l))*shut; c=mix(c,vec3(3.),line); a=max(a,line); c+=uGlow*exp(-max(l,0.)*30.)*.3*shut;
}
// A lit streak that follows the edge of the ball: radius, thickness, and the angles it fades between.
float streak(vec2 p, float r, float thick, float mid, float reach){ float a=atan(p.y,p.x)-mid; a=atan(sin(a),cos(a)); float k=1.-smoothstep(reach*.35,reach,abs(a)); return smoothstep(thick,thick*.12,abs(length(p)-r)/max(.25,k))*k; }
void main(){
  vec3 n=normalize(vN), v=vec3(0.,0.,1.); float px=clamp(length(fwidth(vP.xy))*.75,.002,.05);
  float nz=clamp(n.z,0.,1.), rim=1.-nz, fres=.035+.965*pow(rim,4.), len; vec3 inside;
  vec3 tg=through(n,v,1.45,len);
  if(uFine>.5){ float l2; inside=vec3(studio(through(n,v,1.40,l2)).r,studio(tg).g,studio(through(n,v,1.50,l2)).b); } else inside=studio(tg);
  // Coloured glass: the longer light travels inside, the more of the team's colour it takes on.
  vec3 tint=pow(clamp(uBody*1.35+.04,0.,1.),vec3(len*.62));
  vec3 c=inside*tint*.5+uDeep*.62+uBody*(.1+.62*pow(rim,1.35))+uBody*.2*smoothstep(.5,-1.,n.y);
  // Slow liquid folds near the edge, brighter low down where the light pools.
  vec3 q=(n+refract(-v,n,1./1.45)*len*.5)*1.7; q+=.55*sin(q.yzx*1.9+uTime*vec3(.31,.24,.27)); float fold=sin(q.x*1.9+q.y*2.4-q.z*1.3+uTime*.2);
  float edge=smoothstep(.2,.5,rim)*smoothstep(1.,.82,rim); c+=uRim*pow(1.-abs(fold),14.)*edge*(.1+.5*smoothstep(.2,-.7,n.y)); c+=uBody*.55*smoothstep(-.1,.9,fold)*edge*.55; c-=uBody*.22*smoothstep(.1,-.9,fold)*edge;
  float pool=pow(max(0.,dot(n,normalize(vec3(.5,-.74,.46)))),11.); c+=uGlow*pool*(.95+.5*uGlowUp)+mix(vec3(1.),uRim,.4)*pow(pool,3.)*.55;
  c+=uGlow*.34*pow(max(0.,dot(n,normalize(vec3(-.62,-.5,.42)))),9.);
  // Face: aimed by turning the ray, so it slides round the ball as the head turns.
  float a=clamp(mix(.66,.9,uSolid)+rim*.34+fres,0.,1.);
  vec3 f=normalize(vP); f.xy=rot(uHead.z)*f.xy; f.xz=rot(uHead.x)*f.xz; f.yz=rot(uHead.y)*f.yz;
  if(f.z>.12){ vec2 uv=vec2(atan(f.x,f.z),asin(clamp(f.y,-1.,1.)))*.86; vec3 before=c; float keep=a;
    eye(uv-vec2(-.33,.03),uEyes.x,c,a,uEyes.zw,px); eye(uv-vec2(.33,.03),uEyes.y,c,a,uEyes.zw,px);
    float d=mouthDistance(uv-vec2(0.,-.15)), m=1.-smoothstep(-px,px,d); c+=uGlow*exp(-max(d,0.)*24.)*.24*(.5+uGlowUp*.6); c=mix(c,vec3(3.),m); a=max(a,m);
    float front=smoothstep(.12,.3,f.z)*uAwake; c=mix(before,c,front); a=mix(keep,a,front); }
  // Surface, over the face: the studio window high on the left, slim edge lights, a fine rim.
  vec3 w=normalize(vec3(-.47,.6,.65)), r=normalize(cross(vec3(0.,1.,0.),w)), u=cross(w,r); vec2 g=vec2(dot(n,r),dot(n,u)); g=mat2(.9,.436,-.436,.9)*g; g.y+=g.x*g.x*.55;
  float pane=box(g,vec2(.2,.082),.012+px)*step(0.,dot(n,w)); vec3 white=mix(vec3(1.),uRim,.16);
  c=mix(c,white*1.9,pane*(.3+.62*smoothstep(-.1,.09,g.y)+.1*smoothstep(.1,-.2,g.x))); a=max(a,pane*.96);
  c+=white*.2*box(g-vec2(.02,.0),vec2(.27,.14),.12)*step(0.,dot(n,w));
  c+=white*1.15*streak(n.xy,.905,.03,-2.42,.62)+white*.85*streak(n.xy,.945,.018,.12,.85)+uRim*.8*streak(n.xy,.84,.02,-1.02,.5)+white*.6*streak(n.xy,.95,.02,2.0,.5);
  c=mix(c,studio(reflect(-v,n))*1.2+uRim*.32,clamp(fres,0.,1.)*.8); c+=uRim*pow(rim,6.)*.55;
  c=1.-exp(-c*1.42); gl_FragColor=vec4(c,a);
}`;

export const bubbleVertex = /* glsl */ `
varying vec3 vN; void main(){ vN=normalize(normalMatrix*mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`;
export const bubbleFragment = /* glsl */ `
precision highp float; ${COLOURS} varying vec3 vN; ${STUDIO}
void main(){
  vec3 n=normalize(vN), v=vec3(0.,0.,1.); float rim=1.-clamp(n.z,0.,1.), fres=pow(rim,2.6);
  vec3 c=uBody*(.1+.5*rim)+uDeep*.6+studio(refract(-v,n,.72))*uBody*.9+studio(reflect(-v,n))*.95+uRim*fres*.85+uGlow*pow(max(0.,dot(n,normalize(vec3(.4,-.8,.3)))),5.)*.7;
  gl_FragColor=vec4(1.-exp(-c*1.3),clamp(.42+fres*.7,0.,1.));
}`;
