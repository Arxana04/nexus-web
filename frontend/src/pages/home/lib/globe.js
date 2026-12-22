import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  ImageBitmapLoader,
  LinearMipmapLinearFilter,
  MathUtils,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createPace } from "./pace.js";

/*
 * The live globe: NASA imagery lit by the real position of the Sun, with the
 * space station on its real ground track. Earth has a radius of 1, north is up
 * and longitude 0 faces +z. The station is drawn far larger than life and a
 * little higher, or it would be smaller than a pixel.
 */

const EARTH_KM = 6371;
const STATION = 1.085;
const { degToRad: rad, clamp } = MathUtils;

function onGlobe(lat, lon, radius = 1) {
  const p = rad(lat);
  const l = rad(lon);
  return new Vector3(
    Math.cos(p) * Math.sin(l),
    Math.sin(p),
    Math.cos(p) * Math.cos(l),
  ).multiplyScalar(radius);
}

/** Direction of the Sun at a moment, to about 0.1° (Astronomical Almanac). */
export function sunDirection(date) {
  const days = date / 86400000 - 10957.5;
  const g = rad(357.529 + 0.98560028 * days);
  const q = 280.459 + 0.98564736 * days;
  const l = rad(q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g));
  const e = rad(23.439 - 0.00000036 * days);
  const ascension = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l));
  const declination = Math.asin(Math.sin(e) * Math.sin(l));
  const sidereal = 280.46061837 + 360.98564736629 * days;
  return onGlobe(
    MathUtils.radToDeg(declination),
    MathUtils.radToDeg(ascension) - sidereal,
  );
}

/* ---------- Shaders ---------- */

const EARTH_VERT = `
varying vec3 vWorld;
void main(){
  vWorld=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

const EARTH_FRAG = `
uniform sampler2D uDay,uNight,uCloud;
uniform vec3 uSun,uStation,uHome;
uniform float uTime,uHasStation;
varying vec3 vWorld;
const float PI=3.14159265;

float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
vec4 globe(sampler2D map,vec2 uv,vec2 dx,vec2 dy){return textureGrad(map,uv,dx,dy);}
float ring(float angle,float at,float width){
  float w=fwidth(angle);
  return 1.-smoothstep(width,width+w*1.5,abs(angle-at));
}

void main(){
  vec3 n=normalize(vWorld);
  vec3 view=normalize(cameraPosition-vWorld);
  float lon=atan(n.x,n.z);
  vec2 uv=vec2(lon/(2.*PI)+.5,asin(clamp(n.y,-1.,1.))/PI+.5);
  // Longitude jumps at the date line, so take its slope from the far side.
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  float other=fract(uv.x+.5);
  if(abs(dx.x)>.3)dx.x=dFdx(other);
  if(abs(dy.x)>.3)dy.x=dFdy(other);

  float grain=noise(uv*vec2(1500.,750.))*.6+noise(uv*vec2(3300.,1650.))*.4;
  float cloud=globe(uCloud,uv,dx,dy).r;
  cloud=clamp(cloud+(grain-.5)*cloud*(1.-cloud)*1.6,0.,1.);

  // Shadows fall away from the Sun, longer when it is low.
  vec3 east=normalize(vec3(n.z,0.,-n.x)+1e-5);
  vec3 north=cross(n,east);
  float ndl=dot(n,uSun);
  vec2 away=vec2(dot(uSun,east),dot(uSun,north))*vec2(.0012,.0024);
  float shade=globe(uCloud,uv+away,dx,dy).r;

  vec3 day=globe(uDay,uv,dx,dy).rgb;
  float water=smoothstep(.03,.16,day.b-day.r)*(1.-smoothstep(.4,.6,day.g));
  day=pow(day,vec3(1.05))*(.94+.12*grain);
  day=mix(day,day*vec3(.5,.8,.88)+vec3(0.,.012,.022),water);

  float lit=smoothstep(-.1,.28,ndl);
  vec3 warm=mix(vec3(1.,.55,.3),vec3(1.),smoothstep(-.04,.3,ndl));
  vec3 col=day*(.04+1.55*pow(max(ndl,0.),.85))*lit*warm*(1.-shade*.5*(1.-cloud));
  float spec=max(dot(reflect(-uSun,n),view),0.);
  col+=vec3(1.,.9,.74)*(pow(spec,90.)*.75+pow(spec,14.)*.16)*water*lit*(1.-cloud);
  col=mix(col,vec3(.97,.98,1.)*(.04+1.02*pow(max(ndl,0.),.75))*lit*warm*(.88+.16*grain),cloud*.88);

  // Night: moonlit ground, city lights, thinner under cloud.
  float dark=1.-smoothstep(-.16,.1,ndl);
  col+=(day*vec3(.1,.15,.27)+vec3(.05,.065,.1)*cloud+vec3(.004,.008,.02))*dark;
  col+=vec3(1.,.7,.36)*globe(uNight,uv,dx,dy).r*dark*(1.-cloud*.7)*1.9;

  // The part of Earth that can see the station, and the campus.
  if(uHasStation>.5){
    float a=acos(clamp(dot(n,uStation),-1.,1.));
    float inside=1.-smoothstep(.349,.353,a);
    col+=vec3(.24,.78,1.)*(inside*.07+ring(a,.351,.0011)*.75);
  }
  float home=acos(clamp(dot(n,uHome),-1.,1.));
  float wave=fract(uTime*.45);
  col+=vec3(.24,.78,1.)*(ring(home,wave*.11,.0016)*(1.-wave)*.9
    +ring(home,fract(wave+.5)*.11,.0016)*(1.-fract(wave+.5))*.9);
  col=mix(col,vec3(.85,.97,1.),1.-smoothstep(.0085,.0125,home));
  col+=vec3(.24,.78,1.)*exp(-home*70.)*.7;

  // Air: thicker towards the edge, blue by day and orange at the terminator.
  float rim=1.-max(dot(n,view),0.);
  float sunny=smoothstep(-.22,.35,ndl);
  vec3 air=mix(vec3(1.,.42,.16),vec3(.3,.58,1.),smoothstep(-.06,.26,ndl));
  col=mix(col,air,pow(rim,2.4)*.62*sunny);
  col+=vec3(.16,.34,.75)*pow(rim,4.)*(.16+.6*sunny);
  gl_FragColor=vec4(col,1.);
}`;

const AIR_FRAG = `
uniform vec3 uSun;
varying vec3 vWorld;
void main(){
  // Closest approach of this line of sight to the centre of Earth.
  vec3 ray=normalize(vWorld-cameraPosition);
  vec3 near=cameraPosition-ray*dot(cameraPosition,ray);
  float h=length(near)-1.;
  float sun=dot(normalize(near),uSun);
  float sunny=smoothstep(-.35,.4,sun);
  float glow=exp(-max(h,0.)/.013)*.85+exp(-max(h,0.)/.05)*.26;
  glow*=1.-smoothstep(.1,.17,h);
  vec3 air=mix(vec3(1.,.45,.2),vec3(.3,.6,1.),smoothstep(-.12,.2,sun));
  gl_FragColor=vec4(air*glow*(.1+.9*sunny),0.);
}`;

const LINE_VERT = `
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

/** x runs along the line. `uNow` is where the station is on it. */
const TRACK_FRAG = `
uniform float uNow;
varying vec2 vUv;
void main(){
  float ahead=step(uNow,vUv.x);
  float dash=smoothstep(.4,.5,abs(fract(vUv.x*90.)-.5)*2.);
  float past=pow(clamp(vUv.x/max(uNow,.01),0.,1.),2.2);
  float next=dash*(1.-smoothstep(uNow,1.,vUv.x)*.85);
  float a=mix(past,next*.8,ahead);
  gl_FragColor=vec4(mix(vec3(.24,.78,1.),vec3(.75,.92,1.),ahead)*a,0.);
}`;

const LINK_FRAG = `
uniform float uTime;
varying vec2 vUv;
void main(){
  float pulse=pow(fract(vUv.x*3.-uTime*.7),6.);
  float ends=smoothstep(0.,.04,vUv.x)*smoothstep(1.,.96,vUv.x);
  gl_FragColor=vec4(vec3(.3,.8,1.)*(.3+pulse*1.2)*ends,0.);
}`;

const glow = (fragmentShader, uniforms, extra) =>
  new ShaderMaterial({
    vertexShader: LINE_VERT,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
    blending: AdditiveBlending,
    ...extra,
  });

/* ---------- The space station ---------- */

/** Gold-brown solar blankets with the central mast between them. */
function blanket() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#d9b98a";
  ctx.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 6; x++) {
      const shade = ((x * 7 + y * 13) % 5) * 5;
      ctx.fillStyle = `rgb(${112 + shade},${66 + shade},${30 + shade})`;
      ctx.fillRect((x < 3 ? 1 : 4) + x * 10, y * 8 + 1, 9, 6.6);
    }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/** Built in metres: x along the truss, y away from Earth, z forward. */
function buildStation() {
  const box = (w, h, d, x, y, z) =>
    new BoxGeometry(w, h, d).toNonIndexed().translate(x, y, z);
  const can = (r, length, x, y, z, axis = "z") => {
    const g = new CylinderGeometry(r, r, length, 20).toNonIndexed();
    if (axis === "z") g.rotateX(Math.PI / 2);
    if (axis === "x") g.rotateZ(Math.PI / 2);
    return g.translate(x, y, z);
  };
  const cone = (r1, r2, length, z) =>
    new CylinderGeometry(r1, r2, length, 20)
      .toNonIndexed()
      .rotateX(Math.PI / 2)
      .translate(0, 0, z);
  const add = (parent, parts, options) => {
    const mesh = new Mesh(
      mergeGeometries(parts),
      new MeshStandardMaterial({ roughness: 0.55, ...options }),
    );
    parent.add(mesh);
    return mesh;
  };

  const station = new Group();
  add(
    station,
    [
      can(2.3, 9, 0, 0, 5),
      can(2.3, 6, 0, 0, 13.5),
      can(2.2, 7, 0, 0, -3.5),
      can(2.2, 7, 6, 0, 14, "x"),
      can(2.2, 11, -8, 0, 14, "x"),
      can(2.1, 5, -9, 4, 14, "y"),
      can(2, 12, 0, 0, -14),
      can(2.1, 12, 0, 0, -27),
      cone(2.1, 1.2, 3, -34.5),
      can(1.9, 6, 5, 0, -3, "x"),
      can(1.6, 6, 0, -4, -3, "y"),
      can(1.5, 8, 0, -4.6, -22, "y"),
      can(1.5, 7, 0, -4.6, 13, "y"),
      box(5, 0.5, 8, -16.5, -1.5, 14),
    ],
    { color: "#e4e6ea" },
  );
  add(
    station,
    [
      box(94, 2.4, 2.4, 0, 4.4, 2),
      ...[-46, -36, -20, -8, 8, 20, 36, 46].map((x) =>
        box(1.6, 3.6, 3.6, x, 4.4, 2),
      ),
    ],
    { color: "#a9afb8" },
  );
  add(
    station,
    [
      can(2.36, 0.5, 0, 0, 9.8),
      can(2.36, 0.5, 0, 0, 0.3),
      can(2.2, 0.6, 0, 0, -8),
      can(2.2, 0.6, 0, 0, -20.4),
      can(0.35, 14, 6, 8.5, 5, "x"),
      can(0.35, 9, 13, 8.5, 9, "z"),
    ],
    { color: "#4a4f58" },
  );
  // Radiators.
  add(
    station,
    [
      ...[-14, -10.4, 10.4, 14].map((x) => box(3.2, 0.25, 22, x, 3, -11)),
      box(2.6, 12, 0.25, -30, -3, 1),
      box(2.6, 12, 0.25, 30, -3, 1),
    ],
    { color: "#f4f5f7", roughness: 0.35 },
  );

  // Four pairs of wings that turn around the truss to face the Sun.
  const wings = new Group();
  wings.position.set(0, 4.4, 2);
  const map = blanket();
  const spans = [-47, -33, 33, 47].flatMap((x) => [
    [x, 1],
    [x, -1],
  ]);
  add(
    wings,
    spans.map(([x, s]) => box(11.6, 0.12, 33, x, 0, s * 20)),
    {
      map,
      side: DoubleSide,
      roughness: 0.45,
      color: "#b5885c",
      emissive: "#2a1808",
    },
  );
  add(
    wings,
    spans.flatMap(([x, s]) => [
      box(0.7, 0.5, 35, x, 0, s * 19.5),
      box(12, 0.5, 0.7, x, 0, s * 37),
    ]),
    { color: "#cfd3d8" },
  );
  station.add(wings);
  station.scale.setScalar(0.245 / 109);
  return { station, wings };
}

/* ---------- The scene ---------- */

async function loadTexture(renderer, url, signal) {
  const image = await new ImageBitmapLoader()
    .setOptions({ imageOrientation: "flipY" })
    .loadAsync(url);
  if (signal.aborted) {
    image.close();
    return null;
  }
  const texture = new Texture(image);
  texture.flipY = false;
  texture.wrapS = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  texture.needsUpdate = true;
  return texture;
}

/** Is a point hidden behind Earth, seen from the camera? */
function hidden(point, eye) {
  const ray = point.clone().sub(eye);
  const far = ray.length();
  ray.divideScalar(far);
  const along = -eye.dot(ray);
  const miss = eye.clone().addScaledVector(ray, along).length();
  return miss < 0.998 && far > along;
}

/**
 * host: the square element the canvas fills.
 * labels: { station, home } elements to keep beside the two places.
 * home: { lat, lon } of the ground station.
 * maps: [day, night, cloud] image URLs.
 * Returns { update({ iss, track }), focus("station" | "home") }.
 */
export async function createGlobe({
  host,
  labels,
  home,
  maps,
  onLost,
  signal,
}) {
  const renderer = new WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  const canvas = renderer.domElement;
  const scene = new Scene();
  const free = () => {
    scene.traverse(({ geometry, material }) => {
      geometry?.dispose();
      material?.map?.dispose();
      material?.dispose();
    });
    renderer.dispose();
    canvas.remove();
  };
  let textures;
  try {
    textures = await Promise.all(
      maps.map((url) => loadTexture(renderer, url, signal)),
    );
  } catch (error) {
    free();
    throw error;
  }
  if (signal.aborted) {
    textures.forEach((texture) => texture?.dispose());
    free();
    return null;
  }

  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.setClearColor(0, 0);
  const camera = new PerspectiveCamera(28, 1, 0.5, 20);
  const homeAt = onGlobe(home.lat, home.lon);
  const uniforms = {
    uDay: { value: textures[0] },
    uNight: { value: textures[1] },
    uCloud: { value: textures[2] },
    uSun: { value: sunDirection(Date.now()) },
    uStation: { value: new Vector3(0, 0, 1) },
    uHasStation: { value: 0 },
    uHome: { value: homeAt },
    uTime: { value: 0 },
    uNow: { value: 0.44 },
  };
  scene.add(
    new Mesh(
      new SphereGeometry(1, 128, 96),
      new ShaderMaterial({
        vertexShader: EARTH_VERT,
        fragmentShader: EARTH_FRAG,
        uniforms,
      }),
    ),
    new Mesh(
      new SphereGeometry(1.2, 64, 48),
      glow(AIR_FRAG, uniforms, { vertexShader: EARTH_VERT, side: BackSide }),
    ),
  );

  const { station, wings } = buildStation();
  station.visible = false;
  const sunlight = new DirectionalLight("#fff4e4", 3.4);
  scene.add(station, sunlight, new HemisphereLight("#9fc4ff", "#3f74c4", 1.1));

  const track = new Mesh(undefined, glow(TRACK_FRAG, uniforms));
  const link = new Mesh(undefined, glow(LINK_FRAG, uniforms));
  track.visible = link.visible = false;
  scene.add(track, link);

  /* ----- Live data ----- */

  let fix = null; // the last reported position
  let axis = null; // the station moves around this axis, relative to the ground
  const place = new Vector3();
  const wanted = new Vector3();

  function update({ iss, track: path }) {
    uniforms.uSun.value.copy(sunDirection(Date.now()));
    sunlight.position.copy(uniforms.uSun.value).multiplyScalar(5);
    if (path?.points.length > 2 && path !== track.userData.path) {
      const points = path.points.map(([lat, lon]) => onGlobe(lat, lon));
      const smooth = points.slice(1).flatMap((to, i) => {
        const from = points[i];
        const angle = from.angleTo(to);
        return Array.from({ length: 12 }, (_, k) =>
          from
            .clone()
            .multiplyScalar(Math.sin((1 - k / 12) * angle))
            .addScaledVector(to, Math.sin((k / 12) * angle))
            .normalize()
            .multiplyScalar(STATION),
        );
      });
      track.geometry.dispose();
      track.geometry = new TubeGeometry(
        new CatmullRomCurve3(smooth),
        420,
        0.0034,
        6,
      );
      track.userData = { path, points };
      track.visible = true;
    }
    if (path) {
      const { points } = track.userData;
      const span = path.end - path.start;
      const at = clamp((Date.now() / 1000 - path.start) / span, 0, 0.999);
      uniforms.uNow.value = at;
      const i = Math.floor(at * (points.length - 1));
      axis = points[i]
        .clone()
        .cross(points[i + 1])
        .normalize();
    }
    if (iss) {
      fix = { at: onGlobe(iss.lat, iss.lon), time: performance.now() };
      if (!station.visible) place.copy(fix.at);
      station.visible = true;
      uniforms.uHasStation.value = 1;
    }
    redraw();
  }

  const basis = new Matrix4();
  let linked = 0;
  function moveStation(now, dt) {
    if (!fix) return;
    wanted.copy(fix.at);
    // It covers about 0.065° a second between reports.
    if (axis)
      wanted.applyAxisAngle(axis, rad(0.0646) * ((now - fix.time) / 1000));
    place.lerp(wanted, still.matches ? 1 : 1 - Math.exp(-dt * 2)).normalize();
    uniforms.uStation.value.copy(place);
    station.position.copy(place).multiplyScalar(STATION);
    const forward = axis
      ? axis.clone().cross(place).normalize()
      : new Vector3(0, 1, 0).projectOnPlane(place).normalize();
    const side = place.clone().cross(forward);
    station.quaternion.setFromRotationMatrix(
      basis.makeBasis(side, place, forward),
    );
    const sun = uniforms.uSun.value;
    wings.rotation.x = Math.atan2(sun.dot(forward), sun.dot(place));
    // Earth's shadow.
    const along = place.dot(sun);
    const off = Math.sqrt(1 - along * along) * (1 + 417 / EARTH_KM);
    sunlight.intensity = along < 0 && off < 1 ? 0.35 : 3.4;

    if (now - linked < 400 && link.visible) return;
    linked = now;
    const angle = homeAt.angleTo(place);
    const points = Array.from({ length: 25 }, (_, i) => {
      const t = i / 24;
      return homeAt
        .clone()
        .multiplyScalar(Math.sin((1 - t) * angle))
        .addScaledVector(place, Math.sin(t * angle))
        .normalize()
        .multiplyScalar(
          1 + (STATION - 1) * t + Math.sin(t * Math.PI) * angle * 0.045,
        );
    });
    link.geometry.dispose();
    link.visible = angle > 0.02;
    if (link.visible)
      link.geometry = new TubeGeometry(
        new CatmullRomCurve3(points),
        72,
        0.0028,
        5,
      );
  }

  /* ----- Camera ----- */

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const view = { lat: 12, lon: home.lon - 70 };
  let target = "station";
  let drag = null;
  let resumeAt = 0;

  function moveCamera(now, dt) {
    if (!drag && now > resumeAt) {
      const place3 = target === "home" || !fix ? homeAt : place;
      const lat = MathUtils.radToDeg(Math.asin(place3.y));
      const lon = MathUtils.radToDeg(Math.atan2(place3.x, place3.z));
      // Look a little to one side, so the station stands off the surface.
      const side = target === "home" ? 0 : 20;
      const turn = MathUtils.euclideanModulo(lon - side - view.lon + 180, 360);
      const ease = still.matches ? 1 : 1 - Math.exp(-dt * 1.5);
      view.lon += (turn - 180) * ease;
      view.lat += (clamp(lat * 0.7 - 6, -40, 40) - view.lat) * ease;
    }
    camera.position.copy(onGlobe(view.lat, view.lon, 5.05));
    camera.lookAt(0, 0, 0);
  }

  let size = 1;
  const spot = new Vector3();
  function placeLabel(element, point, shown) {
    if (!element) return;
    const show = shown && !hidden(point, camera.position);
    element.style.opacity = show ? 1 : 0;
    if (!show) return;
    spot.copy(point).project(camera);
    const x = ((spot.x + 1) / 2) * size;
    const y = ((1 - spot.y) / 2) * size;
    element.style.transform = `translate(${x}px, ${y}px)`;
    // Stay inside the frame.
    element.classList.toggle("is-left", x > size * 0.78);
  }

  /* ----- Loop ----- */

  const pace = createPace();
  let raf = 0;
  let last = 0;
  let visible = false;

  function draw(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    uniforms.uTime.value = still.matches ? 0.6 : now / 1000;
    moveStation(now, dt);
    moveCamera(now, dt);
    renderer.render(scene, camera);
    placeLabel(labels.station, station.position, station.visible);
    placeLabel(labels.home, homeAt, true);
  }
  function resize() {
    size = host.clientWidth || 1;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * pace.quality);
    renderer.setSize(size, size, false);
  }
  function loop(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    draw(now);
    if (pace(now)) resize();
    if (!still.matches) raf = requestAnimationFrame(loop);
  }
  function redraw() {
    if (!raf && visible) raf = requestAnimationFrame(loop);
  }

  const options = { signal };
  canvas.addEventListener(
    "pointerdown",
    (event) => {
      drag = { x: event.clientX, y: event.clientY, ...view };
      canvas.setPointerCapture(event.pointerId);
    },
    options,
  );
  canvas.addEventListener(
    "pointermove",
    (event) => {
      if (!drag) return;
      view.lon = drag.lon - ((event.clientX - drag.x) / size) * 150;
      view.lat = clamp(
        drag.lat + ((event.clientY - drag.y) / size) * 150,
        -70,
        70,
      );
      redraw();
    },
    options,
  );
  const drop = () => {
    if (drag) resumeAt = performance.now() + 6000;
    drag = null;
  };
  canvas.addEventListener("pointerup", drop, options);
  canvas.addEventListener("pointercancel", drop, options);
  canvas.addEventListener("webglcontextlost", () => onLost(), options);
  document.addEventListener("visibilitychange", redraw, options);

  const sized = new ResizeObserver(() => {
    resize();
    redraw();
  });
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    redraw();
  });
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(raf);
    sized.disconnect();
    seen.disconnect();
    textures.forEach((texture) => texture.dispose());
    free();
  });

  uniforms.uSun.value.copy(sunDirection(Date.now()));
  sunlight.position.copy(uniforms.uSun.value).multiplyScalar(5);
  host.prepend(canvas);
  resize();
  sized.observe(host);
  seen.observe(host);

  return {
    update,
    focus(place) {
      target = place;
      resumeAt = 0;
      redraw();
    },
  };
}
