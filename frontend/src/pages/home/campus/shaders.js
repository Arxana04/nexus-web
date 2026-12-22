/*
 * Shared GLSL for the campus. Every solid material is a standard three.js
 * material with these pieces added, so that the scan can reveal it, and the
 * walls can draw their own windows, arches and lights.
 */

/** The scan crosses the campus from west to east, along this direction. */
export const SCAN = [0.94, -0.34];

export const NOISE = `
float hash1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vnoise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash1(i),hash1(i+vec2(1,0)),f.x),mix(hash1(i+vec2(0,1)),hash1(i+vec2(1,1)),f.x),f.y);
}
float fbm(vec2 p){return vnoise(p)*.5+vnoise(p*2.03+7.1)*.27+vnoise(p*4.1+3.7)*.15+vnoise(p*8.3)*.08;}
`;

const REVEAL_VERT = `
uniform float uScan,uTime;
varying vec3 vW;
varying float vFront;
`;

/** Buildings grow out of the ground just behind the scan line. */
const REVEAL_PROJECT = `
vec4 wp=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp=instanceMatrix*wp;
#endif
wp=modelMatrix*wp;
vFront=uScan-dot(wp.xz,vec2(${SCAN[0]},${SCAN[1]}));
float rise=1.-pow(1.-clamp(vFront/90.,0.,1.),3.);
wp.y*=mix(.03,1.,rise);
vW=wp.xyz;
vec4 mvPosition=viewMatrix*wp;
gl_Position=projectionMatrix*mvPosition;
`;

const REVEAL_GLOW = `
{
  float lines=max(smoothstep(.94,1.,abs(fract(vW.y*.4)*2.-1.)),
    max(smoothstep(.95,1.,abs(fract(vW.x*.1)*2.-1.)),smoothstep(.95,1.,abs(fract(vW.z*.1)*2.-1.))));
  float near=exp(-vFront/26.);
  totalEmissiveRadiance+=vec3(.16,.66,1.)*(exp(-vFront/2.2)*2.6+lines*near*1.1+near*.1);
}
`;

/**
 * Adds the reveal to a material. `paint` is GLSL that may change
 * diffuseColor.rgb, `glow` (added light) and `rough`.
 */
export function reveal(
  material,
  uniforms,
  { head = "", vert = "", functions = "", paint = "" },
) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${REVEAL_VERT}${head}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${vert}`)
      .replace("#include <project_vertex>", REVEAL_PROJECT);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uScan,uNight,uTime,uOpen;
varying vec3 vW;
varying float vFront;
vec3 glow;
float rough;
${NOISE}${head.replace(/attribute[^;]*;/g, "")}${functions}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
if(vFront<0.)discard;
glow=vec3(0.);
rough=roughness;
${paint}`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "float roughnessFactor=rough;",
      )
      .replace(
        "#include <emissivemap_fragment>",
        `totalEmissiveRadiance+=glow;${REVEAL_GLOW}`,
      );
  };
  material.customProgramCacheKey = () => paint + vert;
  return material;
}

/* ---------- Walls ---------- */

/*
 * wall = metres along the wall, wall length, wall height, style.
 * Openings are set back: the glass is sampled where the line of sight meets a
 * plane behind the wall, which leaves a true reveal at the sides.
 */
export const WALL_HEAD = `
attribute vec4 wall;
attribute float seed;
varying vec4 vWall;
varying float vSeed;
varying float vUp;
varying vec3 vOut;
`;

export const WALL_VERT = `
vWall=wall;
vSeed=seed;
vUp=position.y;
vOut=normalize(mat3(modelMatrix)*objectNormal);
`;

export const WALL_FNS = `
float slab(vec2 p,vec2 h,vec2 w){vec2 d=smoothstep(-w,w,h-abs(p));return d.x*d.y;}
float line(float x,float at,float h,float w){return smoothstep(-w,w,h-abs(x-at));}
/* An opening with a round head: p.y is measured from the floor. */
float arch(vec2 p,float h,float foot,float spring,vec2 w){
  float d=p.y<spring?h-abs(p.x):h-length(p-vec2(0.,spring));
  return smoothstep(-w.x,w.x,d)*smoothstep(-w.y,w.y,p.y-foot);
}
/* A pierced stone screen. */
float jaali(vec2 p,vec2 w){
  vec2 q=abs(fract(p*3.2)-.5);
  float hole=smoothstep(.36,.27,length(q))+smoothstep(.13,.07,length(.5-q));
  return mix(1.-clamp(hole,0.,1.),.5,smoothstep(.05,.2,max(w.x,w.y)));
}
vec3 lamp(vec2 id,float share){
  float h=hash1(id+vSeed*17.);
  float on=smoothstep(h*share-.04,h*share+.04,uNight*share-.02)*step(h,share);
  vec3 tint=mix(vec3(1.,.38,.08),vec3(1.,.58,.24),hash1(id.yx+3.));
  tint=mix(tint,vec3(.55,.75,1.),step(.93,hash1(id+9.)));
  return tint*on*(.55+.9*hash1(id*1.7+1.));
}
`;

export const WALL_PAINT = `
{
  float u=vWall.x,len=vWall.y,top=vWall.z,style=vWall.w,v=vUp;
  vec2 w=vec2(fwidth(u),fwidth(v))*.7+.004;
  vec3 along=normalize(vec3(-vOut.z,0.,vOut.x));
  vec3 eye=normalize(cameraPosition-vW);
  vec2 slope=vec2(dot(eye,along),eye.y)/max(dot(eye,vOut),.18);
  float dirt=fbm(vec2(u*.35+vSeed*9.,v*.3));
  float streak=vnoise(vec2(u*2.3,v*.12+vSeed));
  vec3 white=vec3(.83,.79,.71),glass=vec3(.035,.05,.065);
  vec3 col=vec3(.7);
  vec3 dark=vec3(.02);

  if(style<.5){
    /* Hostels: blocks of ochre, orange and maroon over a red arcade. */
    float n=max(1.,floor(len/3.5)),bay=len/n,id=floor(u/bay);
    float x=(fract(u/bay)-.5)*bay,base=4.2,storey=3.22;
    float f=floor((v-base)/storey),y=mod(v-base,storey);
    float pick=hash1(vec2(floor(id/3.),vSeed*31.));
    col=pick<.46?vec3(.72,.40,.052):pick<.8?vec3(.70,.175,.03):vec3(.33,.035,.03);
    float shown=step(.14,hash1(vec2(id,vSeed+4.)))*step(base,v)*step(v,top-2.3)*step(2.6,len);
    vec2 p=vec2(x,y-1.7);
    float quoin=slab(p,vec2(.8+.15*step(.5,fract(y*1.55)),1.),w)*shown;
    float open=slab(p,vec2(.62,.76),w)*shown;
    vec2 q=p-slope*.28;
    float pane=slab(q,vec2(.62,.76),w)*open;
    float bars=max(line(abs(q.x),.0,.035,w.x),max(line(q.y,.2,.035,w.y),line(abs(q.x),.6,.05,w.x)));
    col=mix(col,white,quoin);
    col=mix(col,white*.32,open);
    col=mix(col,mix(glass,white*.6,bars),pane);
    glow+=lamp(vec2(id,f),.6)*pane*(1.-bars*.8)*1.25;
    float slots=line(fract(u/1.25)*1.25,.62,.2,w.x)*line(v,top-1.05,.42,w.y);
    float slotDark=line(fract(u/1.25)*1.25,.62,.1,w.x)*line(v,top-1.05,.3,w.y);
    col=mix(col,white,max(slots,max(line(v,top-.1,.13,w.y),line(v,top-2.,.08,w.y))));
    col=mix(col,dark,slotDark);
    if(v<base){
      vec2 a=vec2(x,v);
      float hole=arch(a,bay*.35,.0,2.2,w)*step(2.6,len);
      col=mix(vec3(.31,.045,.035),white,arch(a,bay*.35+.16,.0,2.2,w)*.8*step(2.6,len));
      float deep=smoothstep(3.8,.2,v+slope.y*1.5);
      col=mix(col,vec3(.12,.05,.03)*(.4+deep),hole);
      glow+=vec3(1.,.55,.24)*hole*uNight*(.5+.5*smoothstep(0.,3.,v));
      col=mix(col,white*.8,line(v,base-.14,.15,w.y));
    }
  }else if(style<1.5){
    /* Academic Block 3 and the lecture halls: ochre with white screens. */
    float n=max(1.,floor(len/5.4)),bay=len/n,id=floor(u/bay);
    float xx=fract(u/bay)*bay,step3=(bay-1.1)/3.;
    float k=clamp(floor((xx-.55)/step3),0.,2.),x=xx-.55-(k+.5)*step3;
    col=vec3(.66,.36,.055);
    float pier=smoothstep(.55+w.x,.55-w.x,min(xx,bay-xx));
    col*=1.-.16*(1.-pier);
    float edge=smoothstep(.0,.5,min(xx,bay-xx)-.55);
    col*=mix(.82,1.,max(edge,pier));
    float upper=step(8.2,v),f=floor((v-8.2)/4.1),y=mod(v-8.2,4.1);
    vec2 p=vec2(x,v),q=p-slope*.32;
    float h=step3*.36;
    float frame=mix(arch(p,h+.12,.8,6.,w),slab(vec2(x,y-1.9),vec2(h+.1,1.28),w)*step(v,top-1.9),upper);
    float open=mix(arch(p,h,.9,6.,w),slab(vec2(x,y-1.9),vec2(h,1.18),w)*step(v,top-1.9),upper);
    open*=step(4.,len);frame*=step(4.,len);
    vec2 qs=vec2(q.x,mix(q.y,mod(q.y-8.2,4.1)-1.9,upper));
    float pane=mix(arch(q,h,.9,6.,w),slab(qs,vec2(h,1.18),w),upper)*open;
    float net=jaali(q,w);
    col=mix(col,white,frame);
    col=mix(col,white*.3,open);
    col=mix(col,mix(dark,white*.95,net),pane);
    glow+=lamp(vec2(id,f*upper-3.*(1.-upper)),.75)*pane*(1.-net)*1.5;
    float slots=line(fract(u/1.4)*1.4,.7,.14,w.x)*line(v,top-.9,.42,w.y);
    col=mix(col,dark,slots);
    col=mix(col,white,max(line(v,8.2,.13,w.y),line(v,top-1.65,.1,w.y)));
  }else if(style<2.5){
    /* Courtyards of Academic Blocks 1 and 2: open galleries, red eaves. */
    float n=max(1.,floor(len/4.2)),bay=len/n,id=floor(u/bay);
    float x=(fract(u/bay)-.5)*bay;
    float course=max(line(mod(v,.6),.0,.03,w.y),line(mod(u+.6*floor(v/.6),1.2),.0,.02,w.x));
    col=vec3(.64,.36,.06)*(1.-.1*course*smoothstep(.12,.02,w.y));
    float eave=smoothstep(top-2.2-w.y,top-2.2+w.y,v);
    float f=floor((v-4.8)/4.),y=mod(v-4.8,4.);
    float upper=step(4.8,v)*(1.-eave);
    vec2 p=vec2(x,v);
    float hole=mix(arch(p,bay*.33,.0,2.5,w),slab(vec2(x,y-2.05),vec2(bay*.4,1.3),w),upper)*step(3.4,len)*(1.-eave);
    vec2 q=p-slope*1.5;
    float qy=mod(q.y-4.8,4.);
    float back=mix(.6,1.,smoothstep(0.,3.,qy));
    float door=slab(vec2(mod(q.x+bay*.5,bay)-bay*.5,qy-1.3),vec2(.7,1.3),w);
    col=mix(col,mix(vec3(.42,.27,.14)*back*.55,vec3(.06,.035,.02),door*.8),hole);
    glow+=vec3(1.,.55,.22)*hole*uNight*(.28+.85*step(.3,hash1(vec2(id,f+vSeed))))*(1.-door*.8)*back*.85;
    float rail=line(y,1.15,.05,w.y)*upper*hole+line(fract(u*3.),.5,.1,w.x*3.)*step(y,1.15)*upper*hole*.7*smoothstep(.2,.05,w.x);
    col=mix(col,vec3(.12),clamp(rail,0.,1.));
    glow*=1.-clamp(rail,0.,1.)*.7;
    float tile=.75+.25*sin(u*9.)*smoothstep(.3,.06,w.x);
    col=mix(col,vec3(.31,.07,.045)*tile,eave);
  }else if(style<3.5){
    /* The administrative block: cream, with columns between the windows. */
    float n=max(1.,floor(len/4.3)),bay=len/n,id=floor(u/bay);
    float x=(fract(u/bay)-.5)*bay,e=bay*.5-abs(x);
    col=vec3(.74,.60,.43);
    float ground=step(v,4.9),f=floor((v-5.)/3.45),y=mod(v-5.,3.45);
    float body=step(5.,v)*step(v,top-2.4)*step(3.4,len);
    float c=clamp(e/.52,0.,1.);
    float column=smoothstep(.52+w.x,.52-w.x,e)*body;
    float side=x>0.?1.:-1.;
    vec2 p=vec2(x,y-1.72);
    float open=slab(p,vec2(bay*.27,1.12),w)*body;
    vec2 q=p-slope*.34;
    float pane=slab(q,vec2(bay*.27,1.12),w)*open;
    float bars=max(line(abs(q.x),bay*.09,.05,w.x),max(line(q.y,.35,.05,w.y),line(abs(q.x),bay*.26,.07,w.x)));
    col*=mix(1.,.8,body*(1.-column)*smoothstep(1.1,.5,e));
    col=mix(col,vec3(.8,.67,.5)*(.62+.42*sqrt(1.-pow(1.-c,2.))),column);
    col=mix(col,white*.34,open);
    col=mix(col,mix(glass,white*.5,bars),pane);
    glow+=lamp(vec2(id,f),.72)*pane*(1.-bars*.8)*1.25;
    vec2 a=vec2(x,v);
    float hole=arch(a,bay*.27,.0,2.5,w)*ground*step(3.4,len);
    col=mix(col,vec3(.84,.72,.55),arch(a,bay*.27+.28,.0,2.5,w)*ground*step(3.4,len));
    col=mix(col,vec3(.07,.045,.03),hole);
    glow+=vec3(1.,.5,.19)*hole*uNight*.5;
    col=mix(col,vec3(.85,.74,.58),max(line(v,4.95,.18,w.y),max(line(v,top-2.2,.2,w.y),line(v,top-.35,.3,w.y))));
    /* Lamps at the foot of each column wash the wall. */
    glow+=col*vec3(1.,.62,.3)*uNight*exp(-max(v-4.9,0.)*.3)*step(4.9,v)*exp(-e*1.1)*1.1;
  }else if(style<4.5){
    float bay=4.,x=(fract(u/bay)-.5)*bay;
    col=vec3(.58,.39,.24);
    float hole=arch(vec2(x,v),1.3,0.,3.,w);
    col=mix(col,vec3(.09,.05,.03),hole);
    glow+=vec3(1.,.58,.26)*hole*uNight*.9;
    col=mix(col,vec3(.42,.09,.06),line(v,top-.5,.4,w.y));
  }else if(style<5.5){
    /* The neighbourhood. */
    float n=max(1.,floor(len/4.)),bay=len/n,id=floor(u/bay);
    float x=(fract(u/bay)-.5)*bay,f=floor(v/3.2),y=mod(v,3.2);
    float t=hash1(vec2(vSeed*7.,1.));
    col=mix(vec3(.6,.55,.48),mix(vec3(.62,.42,.3),vec3(.45,.5,.52),step(.5,t)),.55*t);
    float open=slab(vec2(x,y-1.8),vec2(.6,.6),w)*step(.45,hash1(vec2(id,f+vSeed)))*step(v,top-1.);
    col=mix(col,glass,open);
    glow+=lamp(vec2(id,f),.5)*open;
  }else if(style<6.5){
    /* Behind the portico: tall lit openings between the columns. */
    float x=mod(u-len*.5+2.5,5.)-2.5;
    col=vec3(.76,.62,.45);
    vec2 p=vec2(x,v),q=p-slope*.5;
    float open=slab(vec2(x,v-10.4),vec2(1.35,5.9),w)*step(abs(u-len*.5),12.4);
    float pane=slab(vec2(q.x,q.y-10.4),vec2(1.35,5.9),w)*open;
    float bars=max(line(abs(q.x),.45,.05,w.x),max(line(mod(q.y,1.45),.7,.05,w.y),line(q.y,8.6,.5,w.y)));
    col=mix(col,vec3(.3,.24,.17),open);
    col=mix(col,mix(glass,vec3(.2,.12,.07),bars),pane);
    glow+=vec3(1.,.5,.18)*pane*(1.-bars*.85)*uNight*(.7+.4*vnoise(q*.8));
  }else if(style<7.5){
    col=vec3(.76,.64,.48);
  }else{
    /* The outer faces of Academic Blocks 1 and 2: mustard yellow, an arcade
       below, tall white screens above it, then a row of low windows. */
    float n=max(1.,floor(len/4.1)),bay=len/n,id=floor(u/bay);
    float x=(fract(u/bay)-.5)*bay;
    col=vec3(.68,.37,.045);
    if(len<12.){
      /* Corner towers. */
      float f=floor((v-3.)/3.7),y=mod(v-3.,3.7);
      vec2 p=vec2(u-len*.5,y-1.9),q=p-slope*.3;
      float open=slab(p,vec2(len*.27,.52),w)*step(3.,v)*step(v,top-3.4);
      float pane=slab(q,vec2(len*.27,.52),w)*open;
      float bars=line(mod(q.x,1.1),.55,.04,w.x);
      col=mix(col,vec3(.2,.12,.03),open);
      col=mix(col,mix(glass,vec3(.12),bars),pane);
      glow+=lamp(vec2(f,7.),.8)*pane*(1.-bars*.8);
    }else{
      vec2 p=vec2(x,v);
      float low=arch(p,bay*.37,0.,2.2,w);
      col=mix(col,vec3(.055,.034,.018)*(.6+smoothstep(4.,0.,v)),low);
      glow+=vec3(1.,.52,.2)*low*uNight*(.35+.35*hash1(vec2(id,vSeed)));
      float group=step(mod(id,6.),3.5);
      vec2 a=vec2(x,v-5.7),qa=a-slope*.3;
      float half1=mix(bay*.2,bay*.34,group);
      float tall=mix(2.1,3.7,group);
      float frame=arch(a,half1+.16,-.12,tall,w);
      float open=arch(a,half1,0.,tall,w);
      float pane=arch(qa,half1,0.,tall,w)*open;
      float net=mix(max(line(qa.x,0.,.04,w.x),line(mod(qa.y,1.2),.6,.04,w.y)),jaali(qa,w),group);
      col=mix(col,mix(vec3(.5,.26,.04),white,group),frame);
      col=mix(col,white*.3,open);
      col=mix(col,mix(dark,white*.95,net),pane);
      glow+=lamp(vec2(id,2.),.72)*pane*(1.-net)*1.3;
      float shown=step(12.,top-1.);
      vec2 b=vec2(x,v-(top-3.05)),qb=b-slope*.25;
      float slot=slab(b,vec2(bay*.34,.45),w)*shown;
      float sheet=slab(qb,vec2(bay*.34,.45),w)*slot;
      col=mix(col,vec3(.2,.12,.03),slot);
      col=mix(col,glass,sheet);
      glow+=lamp(vec2(id,5.),.6)*sheet;
      col=mix(col,vec3(.8,.62,.36),line(v,top-4.1,.09,w.y));
    }
    float notch=line(mod(u,2.4),1.,.09,w.x)+line(mod(u,2.4),1.4,.09,w.x);
    col=mix(col,dark,clamp(notch,0.,1.)*line(v,top-.95,.4,w.y));
    col=mix(col,vec3(.8,.5,.12),line(v,top-.1,.12,w.y));
  }

  col*=.86+.26*dirt;
  col*=1.-.16*streak*smoothstep(top-7.,top,v);
  /* Darker where the wall meets the ground. */
  col*=mix(.55,1.,smoothstep(0.,3.4,v));
  /* Street lamps catch the lowest floors. */
  glow+=col*vec3(1.,.58,.27)*uNight*exp(-v*.34)*.42;
  if(!gl_FrontFacing){col=vec3(.5,.46,.4)*(.8+.2*dirt);glow=vec3(0.);}
  diffuseColor.rgb=col;
  rough=.86;
}
`;
