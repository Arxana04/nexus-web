import { useEffect, useRef } from "react";
import day2k from "../assets/earth/earth-day-2k.webp";
import day4k from "../assets/earth/earth-day-4k.webp";
import nightUrl from "../assets/earth/earth-night.webp";

/*
 * Earth rising from the bottom of the hero, rendered per pixel in WebGL from
 * NASA's Blue Marble (day, clouds included) and Black Marble (city lights).
 *
 * The planet is a large disc whose top edge is the horizon. Each pixel inside
 * the disc becomes a point on the sphere, is turned into latitude and
 * longitude and lit by a low sun: daylight with ocean glint on the left, city
 * lights on the night side, a blue atmosphere along the limb. India sits just
 * below the horizon at first and the planet turns slowly eastward.
 */

const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

const FRAG = `
precision highp float;
uniform sampler2D uDay;
uniform sampler2D uNight;
uniform vec2 uRes;
uniform vec3 uDisc;   // centre x, centre y (px, GL coords), radius (px)
uniform mat3 uBasis;  // screen right, up, out -> Earth coordinates
uniform vec3 uSun;    // in screen space
uniform float uTime;
uniform float uFade;

const float PI=3.14159265;

float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float fbm(vec2 p){
  float v=0.,a=.5;
  for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}
  return v;
}

void main(){
  vec2 frag=gl_FragCoord.xy;
  vec2 q=(frag-uDisc.xy)/uDisc.z;
  float r=length(q);
  float px=1.5/uDisc.z;
  vec3 col=vec3(0.);
  float alpha=0.;

  // Faint violet nebula drifting in the sky above the limb.
  vec2 s=frag/uRes;
  float sky=1.-smoothstep(1.-px*2.,1.,r);
  if(sky>0.){
    vec2 np=s*vec2(2.6,1.6)+vec2(uTime*.004,0.);
    float w=fbm(np+fbm(np*1.7+uTime*.01)*1.6);
    float band=exp(-pow((s.y-.62+.35*(s.x-.75))*4.2,2.))*smoothstep(.2,.95,s.x);
    float neb=pow(w,3.2)*band*1.4;
    vec3 nc=mix(vec3(.16,.08,.32),vec3(.55,.42,.95),pow(w,4.)*1.6);
    col+=nc*neb*sky;
  }

  // Atmosphere glow outside the limb, brightest towards the sun.
  vec2 limbDir=normalize(q+1e-5);
  float litLimb=clamp(dot(vec3(limbDir,0.),uSun)*.75+.45,0.,1.);
  float out_=max(r-1.,0.)*uDisc.z;
  float glow=exp(-out_/(uRes.y*.022))*.85+exp(-out_/(uRes.y*.12))*.22;
  col+=vec3(.32,.62,1.)*glow*litLimb*sky;

  if(r<1.+px){
    float z=sqrt(max(0.,1.-r*r));
    vec3 n=vec3(q,z);
    vec3 e=normalize(uBasis*n);
    float lat=asin(clamp(e.y,-1.,1.));
    float lon=atan(e.x,e.z);
    vec2 uv=vec2(fract((lon+PI)/(2.*PI)),.5-lat/PI);
    vec3 day=texture2D(uDay,uv).rgb;
    day=pow(day,vec3(1.18));
    float night=texture2D(uNight,uv).r;

    float ndl=dot(n,uSun);
    float lit=smoothstep(-.12,.32,ndl);
    float lum=dot(day,vec3(.299,.587,.114));
    float ocean=smoothstep(.04,.16,day.b-day.r)*(1.-smoothstep(.45,.7,lum));
    float cloud=smoothstep(.55,.85,lum);

    vec3 surf=day*(.06+1.5*max(ndl,0.))*lit;
    vec3 h=normalize(uSun+vec3(0.,0.,1.));
    float spec=pow(max(dot(n,h),0.),70.)*ocean*lit;
    surf+=vec3(1.,.93,.82)*spec*.9;
    surf+=vec3(1.,.95,.9)*cloud*lit*.06;

    float dark=1.-smoothstep(-.18,.12,ndl);
    float lights=smoothstep(.12,.75,night)*dark*(1.-cloud*.7);
    surf+=vec3(1.,.72,.38)*lights*1.25;

    // Rayleigh tint and haze thickening towards the limb.
    float fres=pow(1.-z,2.6);
    surf=mix(surf,vec3(.36,.6,1.)*(.1+.9*lit),fres*.62);
    surf+=vec3(.25,.5,1.)*pow(1.-z,7.)*(.25+.75*lit)*.8;

    // Cinematic falloff into the bottom of the frame.
    surf*=mix(.5,1.,smoothstep(0.,.5,s.y));

    float edge=1.-smoothstep(1.-px,1.+px,r);
    col=mix(col,surf,edge);
    alpha=max(alpha,edge);
  }

  float a=clamp(max(alpha,max(col.r,max(col.g,col.b))),0.,1.);
  gl_FragColor=vec4(col*uFade,a*uFade);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
    throw new Error(gl.getShaderInfoLog(s) || "shader");
  return s;
}

function decode(url) {
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  return img.decode().then(() => img);
}

/* Upload only once the effect knows it is still live: a discarded run
   sharing the same context must never touch the bound texture units. */
function upload(gl, unit, img) {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  );
  return t;
}

const rad = (d) => (d * Math.PI) / 180;

/** Screen axes (right, up, out) expressed in Earth coordinates, column-major. */
function basis(lat, lon) {
  const [sa, ca, so, co] = [
    Math.sin(lat),
    Math.cos(lat),
    Math.sin(lon),
    Math.cos(lon),
  ];
  const east = [co, 0, -so];
  const north = [-sa * so, ca, -sa * co];
  const out = [ca * so, sa, ca * co];
  return new Float32Array([...east, ...north, ...out]);
}

/**
 * hostRef: the element whose pointer moves tilt the view a little.
 * limb: where the horizon sits, as a fraction of the canvas height from the top.
 * onStatus: called with "ready" once the planet is drawn, or "failed".
 */
export default function EarthHorizon({
  hostRef,
  limb = 0.64,
  nightSide = false,
  onStatus,
}) {
  const canvasRef = useRef(null);
  const statusRef = useRef(onStatus);
  statusRef.current = onStatus;

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;
    const gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
    });
    if (!gl) {
      statusRef.current?.("failed");
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let program;
    try {
      program = gl.createProgram();
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS))
        throw new Error("link");
    } catch {
      statusRef.current?.("failed");
      return;
    }
    gl.useProgram(program);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = {};
    for (const n of [
      "uDay",
      "uNight",
      "uRes",
      "uDisc",
      "uBasis",
      "uSun",
      "uTime",
      "uFade",
    ])
      u[n] = gl.getUniformLocation(program, n);

    const sun = nightSide ? [-0.48, 0.04, -0.88] : [-0.7, 0.42, 0.58];
    const len = Math.hypot(...sun);
    gl.uniform3f(u.uSun, sun[0] / len, sun[1] / len, sun[2] / len);

    const st = {
      w: 1,
      h: 1,
      dpr: 1,
      raf: 0,
      visible: true,
      ready: false,
      disposed: false,
      start: 0,
      tilt: [0, 0],
      tiltTarget: [0, 0],
      textures: [],
    };

    function layout() {
      const b = canvas.getBoundingClientRect();
      let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const budget = 2.4e6;
      if (b.width * b.height * dpr * dpr > budget)
        dpr = Math.max(0.75, Math.sqrt(budget / (b.width * b.height)));
      st.dpr = dpr;
      st.w = Math.max(1, Math.round(b.width * dpr));
      st.h = Math.max(1, Math.round(b.height * dpr));
      canvas.width = st.w;
      canvas.height = st.h;
      gl.viewport(0, 0, st.w, st.h);
      gl.uniform2f(u.uRes, st.w, st.h);
      const R = Math.max(st.w * 1.28, st.h * 1.12);
      const apex = st.h * (1 - limb);
      gl.uniform3f(u.uDisc, st.w / 2, apex - R, R);
      if (st.ready && (reduced.matches || !st.visible)) draw(performance.now());
    }

    function draw(now) {
      const t = reduced.matches ? 0 : (now - st.start) / 1000;
      st.tilt[0] += (st.tiltTarget[0] - st.tilt[0]) * 0.04;
      st.tilt[1] += (st.tiltTarget[1] - st.tilt[1]) * 0.04;
      // Disc centre over the southern Indian Ocean puts India near the limb.
      const lat = rad(-50 + st.tilt[1] * 2.5);
      const lon = rad(68 + t * 0.35 + st.tilt[0] * 4);
      gl.uniformMatrix3fv(u.uBasis, false, basis(lat, lon));
      gl.uniform1f(u.uTime, t);
      gl.uniform1f(
        u.uFade,
        Math.min(1, reduced.matches || nightSide ? 1 : t / 1.6),
      );
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function loop(now) {
      st.raf = 0;
      if (st.disposed || !st.visible || document.hidden) return;
      draw(now);
      if (!reduced.matches) st.raf = requestAnimationFrame(loop);
    }
    const startLoop = () => {
      if (!st.raf && st.ready && !st.disposed)
        st.raf = requestAnimationFrame(loop);
    };

    const onMove = (e) => {
      const b = host.getBoundingClientRect();
      st.tiltTarget = [
        (e.clientX - b.left) / b.width - 0.5,
        (e.clientY - b.top) / b.height - 0.5,
      ];
    };
    const ro = new ResizeObserver(layout);
    const io = new IntersectionObserver(([en]) => {
      st.visible = en.isIntersecting;
      if (st.visible) startLoop();
    });
    const onVis = () => !document.hidden && startLoop();
    const onLoss = () => {
      st.ready = false;
      statusRef.current?.("failed");
    };
    canvas.addEventListener("webglcontextlost", onLoss);

    // The day side barely shows at night, so skip its largest texture.
    const big =
      !nightSide &&
      gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096 &&
      Math.max(window.innerWidth, window.innerHeight) > 900;
    Promise.all([decode(big ? day4k : day2k), decode(nightUrl)])
      .then((images) => {
        if (st.disposed || gl.isContextLost()) return;
        st.textures = images.map((img, unit) => upload(gl, unit, img));
        gl.uniform1i(u.uDay, 0);
        gl.uniform1i(u.uNight, 1);
        st.ready = true;
        st.start = performance.now();
        layout();
        ro.observe(canvas);
        io.observe(canvas);
        host.addEventListener("pointermove", onMove);
        document.addEventListener("visibilitychange", onVis);
        draw(performance.now());
        statusRef.current?.("ready");
        startLoop();
      })
      .catch(() => statusRef.current?.("failed"));

    return () => {
      canvas.removeEventListener("webglcontextlost", onLoss);
      st.disposed = true;
      cancelAnimationFrame(st.raf);
      ro.disconnect();
      io.disconnect();
      host.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVis);
      st.textures.forEach((t) => gl.deleteTexture(t));
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
    };
  }, [hostRef, limb, nightSide]);

  return <canvas ref={canvasRef} className="nx-earth" aria-hidden="true" />;
}
