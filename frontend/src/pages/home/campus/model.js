import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  PlaneGeometry,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  ShapeUtils,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { DOME, HALF, SOLAR, fromDome, random } from "./ground.js";
import { admin, areas, buildings, roads } from "./plan.js";
import {
  WALL_FNS,
  WALL_HEAD,
  WALL_PAINT,
  WALL_VERT,
  reveal,
} from "./shaders.js";

const UP = new Vector3(0, 1, 0);
const pairs = (points) =>
  Array.from({ length: points.length / 2 }, (_, i) => [
    points[i * 2] / 10,
    points[i * 2 + 1] / 10,
  ]);

/* ---------- Walls and roofs ---------- */

/** Collects walls and roofs of many buildings into two geometries. */
function builder() {
  const wall = { position: [], normal: [], wall: [], seed: [], index: [] };
  const roof = { position: [], normal: [], tint: [], index: [] };

  function edge([ax, az], [bx, bz], low, high, style, seed) {
    const length = Math.hypot(bx - ax, bz - az);
    if (length < 0.05) return;
    const nx = (bz - az) / length;
    const nz = -(bx - ax) / length;
    const i = wall.position.length / 3;
    wall.position.push(ax, low, az, bx, low, bz, bx, high, bz, ax, high, az);
    for (let k = 0; k < 4; k++) {
      wall.normal.push(nx, 0, nz);
      wall.wall.push(k === 1 || k === 2 ? length : 0, length, high, style);
      wall.seed.push(seed);
    }
    wall.index.push(i, i + 2, i + 1, i, i + 3, i + 2);
  }

  return {
    wall,
    /** Rings run anticlockwise on the map; courtyards run the other way. */
    add(style, height, outline, holes = [], seed = 0, tint = 0) {
      const parapet = style === 2 ? 0 : 1;
      const clockwise = (ring) =>
        ShapeUtils.area(ring.map(([x, y]) => new Vector2(x, y))) < 0;
      const outer = clockwise(outline) ? [...outline].reverse() : outline;
      const inner = holes.map((h) => (clockwise(h) ? h : [...h].reverse()));
      for (const ring of [outer, ...inner])
        ring.forEach((p, i) =>
          edge(
            p,
            ring[(i + 1) % ring.length],
            0,
            height + parapet,
            style,
            seed,
          ),
        );
      const points = [outer, ...inner].map((r) =>
        r.map(([x, y]) => new Vector2(x, y)),
      );
      const start = roof.position.length / 3;
      for (const p of points.flat()) {
        roof.position.push(p.x, height, p.y);
        roof.normal.push(0, 1, 0);
        roof.tint.push(tint);
      }
      for (const [a, b, c] of ShapeUtils.triangulateShape(
        points[0],
        points.slice(1),
      ))
        roof.index.push(start + a, start + c, start + b);
    },
    geometry() {
      const make = (parts, sizes) => {
        const g = new BufferGeometry();
        for (const [name, size] of sizes)
          g.setAttribute(name, new Float32BufferAttribute(parts[name], size));
        g.setIndex(parts.index);
        return g;
      };
      return [
        make(wall, [
          ["position", 3],
          ["normal", 3],
          ["wall", 4],
          ["seed", 1],
        ]),
        make(roof, [
          ["position", 3],
          ["normal", 3],
          ["tint", 1],
        ]),
      ];
    },
  };
}

/** Tile roofs, plain slabs and solar panels. */
const ROOF_PAINT = `
{
  float n=fbm(vW.xz*.22),fine=vnoise(vW.xz*2.4);
  vec3 col=vec3(.42,.37,.31)*(.72+.5*n+.12*fine);
  if(vTint>.5){
    mat2 turn=mat2(.94,.342,-.342,.94);
    vec2 p=turn*vW.xz,w=fwidth(p)*.8+.003;
    vec2 row=vec2(fract(p.x/2.1)*2.1,fract(p.y/17.)*17.);
    float panel=step(row.y,14.5)*smoothstep(0.,.1+w.x,row.x)*smoothstep(2.1,2.-w.x,row.x);
    float cell=max(smoothstep(.47-w.x,.5,abs(fract(row.x*1.6)-.5)),smoothstep(.47-w.y,.5,abs(fract(row.y*.9)-.5)));
    vec3 blue=mix(vec3(.018,.045,.115),vec3(.12,.17,.25),cell*smoothstep(.6,.1,w.x));
    col=mix(col,blue,panel*.96);
    rough=mix(.9,.28,panel);
  }else rough=.92;
  diffuseColor.rgb=col;
}
`;

/* ---------- The administrative block ---------- */

const at = (geometry, x, y, z) => geometry.translate(x, y, z);
const box = (w, h, d, x, y, z) => at(new BoxGeometry(w, h, d), x, y, z);
const drum = (r1, r2, h, y, sides = 64) =>
  at(new CylinderGeometry(r1, r2, h, sides), 0, y + h / 2, 0);

const PETALS = 12;
const DOME_R = 7.5;
export const DOME_Y = 36.2;
const DOME_H = 8.4;

/** One twelfth of the dome, hinged at its lower edge, bending inwards. */
function petal(inset, rib) {
  const across = rib ? 3 : 10;
  const up = 22;
  const position = [];
  const index = [];
  const half = Math.PI / PETALS;
  for (let j = 0; j <= up; j++) {
    const a = (j / up) * 1.44;
    for (let i = 0; i <= across; i++) {
      const s = (i / across) * 2 - 1;
      const turn = rib
        ? half * rib - Math.sign(rib) * 0.05 * (1 - s)
        : half * s;
      const r = (DOME_R + inset) * Math.cos(a);
      position.push(
        Math.sin(turn) * r,
        (DOME_H + inset) * Math.sin(a),
        Math.cos(turn) * r - DOME_R,
      );
    }
  }
  for (let j = 0; j < up; j++)
    for (let i = 0; i < across; i++) {
      const k = j * (across + 1) + i;
      index.push(k, k + 1, k + across + 1);
      index.push(k + 1, k + across + 2, k + across + 1);
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function buildDome(materials) {
  const { stone, gold, rib, red, warm, dark } = materials;
  const group = new Group();
  group.position.set(DOME.x, 0, DOME.z);
  group.rotation.y = DOME.turn;
  const add = (geometry, material, parent = group) => {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const ring = (count, r, make) =>
    Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2;
      return make().translate(0, 0, r).rotateY(a);
    });

  // Attic, portico, columns.
  const columns = [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5];
  const stones = [
    box(50, 5, 32, 0, 19.6, 6),
    box(51, 0.7, 33, 0, 22.4, 6),
    box(31, 4, 10, 0, 2, 35),
    box(30.4, 2.3, 11, 0, 18.7, 34),
    box(32, 0.7, 12.4, 0, 20.2, 34),
    box(31, 0.5, 11.6, 0, 20.8, 34),
    ...columns.flatMap((x) => [
      at(new CylinderGeometry(0.86, 1.02, 12.3, 28), x, 10.8, 37.8),
      box(2.5, 0.65, 2.5, x, 4.3, 37.8),
      box(2.4, 0.6, 2.4, x, 17.25, 37.8),
      at(new CylinderGeometry(1.22, 0.9, 0.5, 28), x, 16.75, 37.8),
    ]),
    // The drum: two storeys, each under a cornice.
    drum(9.6, 10, 1.2, 22.7),
    drum(8.2, 8.2, 8, 23.6),
    drum(9.4, 9, 0.45, 31.2),
    drum(9.1, 9.1, 0.35, 31.65),
    drum(7.7, 7.7, 3.6, 32),
    drum(8.7, 8.2, 0.4, 35.3),
    drum(8.3, 8.3, 0.4, 35.7),
    ...ring(16, 8.35, () =>
      at(new CylinderGeometry(0.34, 0.38, 7, 12), 0, 27.4, 0),
    ),
    ...ring(16, 8.4, () => box(0.95, 0.4, 0.8, 0, 30.9, 0)),
  ];
  add(mergeGeometries(stones.map((g) => g.toNonIndexed())), stone);

  // Openings that light up.
  const between = Math.PI / 16;
  const lights = [
    ...ring(16, 8.16, () => box(1.35, 3.9, 0.16, 0, 27, 0)),
    ...ring(16, 8.16, () =>
      at(
        new CylinderGeometry(0.675, 0.675, 0.16, 20).rotateX(Math.PI / 2),
        0,
        28.95,
        0,
      ),
    ),
    ...ring(16, 7.67, () => box(1.05, 1.3, 0.14, 0, 33.7, 0)),
  ].map((g) => g.rotateY(between));
  add(mergeGeometries(lights.map((g) => g.toNonIndexed())), warm);
  const frames = [
    ...ring(16, 8.2, () => box(0.12, 4.6, 0.2, 0, 27.3, 0)),
    ...ring(16, 8.2, () => box(1.4, 0.12, 0.2, 0, 28.3, 0)),
    ...ring(16, 8.2, () => box(1.4, 0.12, 0.2, 0, 26.6, 0)),
    ...ring(16, 7.7, () => box(0.1, 1.3, 0.2, 0, 33.7, 0)),
  ].map((g) => g.rotateY(between));
  add(mergeGeometries(frames.map((g) => g.toNonIndexed())), dark);

  // The red steps, wider at the foot.
  const steps = Array.from({ length: 20 }, (_, i) => {
    const t = i / 19;
    return box(
      34 + t * 34,
      4 - t * 3.8,
      1.42,
      0,
      (4 - t * 3.8) / 2,
      40.6 + i * 1.4,
    );
  });
  add(mergeGeometries(steps), red);
  add(
    mergeGeometries([
      at(new CylinderGeometry(0.16, 0.3, 36, 12), 0, 18, 88),
      at(new SphereGeometry(0.45, 12, 8), 0, 36.2, 88),
      drum(2.6, 3, 0.8, 0).translate(0, 0, 88),
    ]),
    stone,
  );

  // The dome: petals that hinge at the foot, with the finial on one of them.
  const petals = [];
  const skin = petal(0, 0);
  const ribs = mergeGeometries([petal(0.16, 1), petal(0.16, -1)]);
  for (let i = 0; i < PETALS; i++) {
    const turn = new Group();
    turn.rotation.y = (i / PETALS) * Math.PI * 2;
    const hinge = new Group();
    hinge.position.set(0, DOME_Y, DOME_R);
    turn.add(hinge);
    group.add(turn);
    add(skin, gold, hinge);
    add(ribs, rib, hinge);
    petals.push(hinge);
  }
  const finial = new Group();
  finial.position.y = DOME_Y + DOME_H - 0.1;
  add(
    mergeGeometries(
      [
        at(new CylinderGeometry(1, 1.25, 0.5, 24), 0, 0.1, 0),
        at(new SphereGeometry(0.62, 20, 14), 0, 0.85, 0),
        at(new CylinderGeometry(0.2, 0.34, 1, 14), 0, 1.7, 0),
        at(new SphereGeometry(0.36, 16, 12), 0, 2.35, 0),
        at(new ConeGeometry(0.14, 1.9, 12), 0, 3.5, 0),
      ].map((g) => g.toNonIndexed()),
    ),
    rib,
    finial,
  );
  group.add(finial);
  add(drum(7.2, 7.2, 0.3, DOME_Y - 0.2), dark);
  return { group, petals, finial };
}

/* ---------- Plants and small things ---------- */

/** A trunk under a cloud of small leafy cards that face outwards. */
function tree() {
  const rand = random(77);
  const cards = [];
  const out = new Vector3();
  const place = new Vector3();
  const spin = new Quaternion();
  const FRONT = new Vector3(0, 0, 1);
  for (let i = 0; i < 96; i++) {
    const y = 1 - (2 * (i + 0.5)) / 96;
    const a = i * 2.39996;
    const r = Math.sqrt(1 - y * y);
    out.set(Math.cos(a) * r, y, Math.sin(a) * r);
    const reach = 0.62 + rand() * 0.42 + 0.14 * Math.sin(a * 2 + y * 4);
    place.copy(out).multiplyScalar(reach);
    out.x += (rand() - 0.5) * 0.9;
    out.y += (rand() - 0.5) * 0.9;
    const size = 0.62 + rand() * 0.34;
    const card = new PlaneGeometry(size, size)
      .rotateZ(rand() * 6)
      .applyQuaternion(spin.setFromUnitVectors(FRONT, out.normalize()))
      .translate(place.x, place.y * 0.8 + 1.5, place.z);
    // Light falls on the crown as on one round mass.
    place.normalize();
    for (let k = 0; k < 4; k++)
      card.attributes.normal.setXYZ(k, place.x, place.y, place.z);
    cards.push(card);
  }
  const trunk = new CylinderGeometry(0.05, 0.09, 1.3, 6).translate(0, 0.65, 0);
  // Marks the trunk as solid wood for the leaf pattern.
  trunk.attributes.uv.array.fill(-1);
  return mergeGeometries([...cards, trunk]);
}

/** One lumpy crown, for trees that are only seen from far away. */
function farTree() {
  const rand = random(12);
  const crown = new IcosahedronGeometry(1, 1);
  const { position, uv } = crown.attributes;
  const push = {};
  for (let i = 0; i < position.count; i++) {
    const at = [position.getX(i), position.getY(i), position.getZ(i)];
    const key = at.map((n) => n.toFixed(2)).join();
    push[key] ??= 0.85 + rand() * 0.32;
    const [x, y, z] = at.map((n) => n * push[key]);
    position.setXYZ(i, x, y * 0.8 + 1.5, z);
  }
  // Marks the crown as solid foliage for the leaf pattern.
  uv.array.fill(-2);
  return crown;
}

function palm() {
  const parts = [
    new CylinderGeometry(0.16, 0.26, 7, 8).translate(0, 3.5, 0).toNonIndexed(),
  ];
  for (let i = 0; i < 13; i++) {
    const position = [];
    const index = [];
    const length = 2.9 + (i % 3) * 0.35;
    const droop = 0.5 + (i % 4) * 0.24;
    for (let j = 0; j <= 6; j++) {
      const t = j / 6;
      const w = 0.42 * Math.sin(Math.PI * Math.min(t * 0.92 + 0.08, 1));
      const y = 7 + t * 1.3 - t * t * (1.3 + droop * 1.6);
      position.push(-w, y - w * 0.4, t * length, 0, y, t * length);
      position.push(w, y - w * 0.4, t * length);
      if (j < 6) {
        const k = j * 3;
        index.push(k, k + 3, k + 1, k + 1, k + 3, k + 4);
        index.push(k + 1, k + 4, k + 2, k + 2, k + 4, k + 5);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(position, 3));
    g.setAttribute(
      "uv",
      new BufferAttribute(new Float32Array((position.length / 3) * 2), 2),
    );
    g.setIndex(index);
    g.computeVertexNormals();
    parts.push(g.rotateY(i * 2.4).toNonIndexed());
  }
  return mergeGeometries(parts);
}

function inside(x, y, ring) {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i];
    const [bx, by] = ring[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax)
      odd = !odd;
  }
  return odd;
}

/** Points every `gap` metres beside a road, on both sides. */
function* beside(points, offset, gap) {
  let carry = gap / 2;
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1];
    const [bx, bz] = points[i];
    const length = Math.hypot(bx - ax, bz - az);
    const dx = (bx - ax) / length;
    const dz = (bz - az) / length;
    for (; carry < length; carry += gap)
      for (const side of [-1, 1])
        yield [
          ax + dx * carry - dz * offset * side,
          az + dz * carry + dx * offset * side,
        ];
    carry -= length;
  }
}

/* ---------- The campus ---------- */

/**
 * free(x, z): is the ground clear? clear(x, z): is it away from the camera?
 * low(x, z): does the camera pass here near the ground?
 * Returns the scene parts, the lamps, and the moving pieces of the dome.
 */
export function buildCampus({ uniforms, free, clear, low, trees }) {
  const rand = random(11);
  const make = (options, extra = {}) =>
    reveal(new MeshStandardMaterial(options), uniforms, extra);

  const wallMaterial = make(
    { side: DoubleSide, shadowSide: DoubleSide, roughness: 0.86 },
    {
      head: WALL_HEAD,
      vert: WALL_VERT,
      functions: WALL_FNS,
      paint: WALL_PAINT,
    },
  );
  const roofMaterial = make(
    { roughness: 0.9 },
    {
      head: "attribute float tint;varying float vTint;",
      vert: "vTint=tint;",
      paint: ROOF_PAINT,
    },
  );
  const grain = `diffuseColor.rgb*=.84+.3*fbm(vW.xz*.5+vW.y*.6);glow+=diffuseColor.rgb*vec3(1.,.6,.3)*uNight*UPLIGHT;`;
  const stone = make(
    { color: "#d8bd96", roughness: 0.78 },
    {
      paint: grain.replace(
        "UPLIGHT",
        "(exp(-max(vW.y-23.,0.)*.2)*.5*step(23.,vW.y)+.03)",
      ),
    },
  );
  const materials = {
    stone,
    gold: make(
      {
        color: "#e09a1c",
        metalness: 0.42,
        roughness: 0.33,
        side: DoubleSide,
        shadowSide: DoubleSide,
      },
      {
        paint: `diffuseColor.rgb*=.86+.2*vnoise(vW.xz*3.);
glow+=vec3(1.,.42,.06)*uNight*.05;
if(!gl_FrontFacing){diffuseColor.rgb=vec3(.05,.1,.16);glow=vec3(.06,.4,.9)*uOpen*.8;}`,
        head: "",
      },
    ),
    rib: make(
      { color: "#e9dcc3", roughness: 0.6 },
      { paint: "glow+=vec3(1.,.7,.4)*uNight*.12;" },
    ),
    red: make(
      { color: "#7c2f27", roughness: 0.82 },
      {
        paint:
          "diffuseColor.rgb*=.82+.32*fbm(vW.xz*.8);glow+=diffuseColor.rgb*vec3(1.,.6,.3)*uNight*.32;",
      },
    ),
    warm: make(
      { color: "#141a20", roughness: 0.3 },
      { paint: "glow+=vec3(1.,.52,.2)*uNight*(.75+.5*vnoise(vW.xy*1.3));" },
    ),
    dark: make({ color: "#3a332c", roughness: 0.7 }),
    grey: make({ color: "#8d8a84", roughness: 0.8 }),
  };

  const solids = new Group();
  const add = (geometry, material, shadow = true) => {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    solids.add(mesh);
    return mesh;
  };

  // Buildings.
  const b = builder();
  const tops = [];
  buildings.forEach(([style, height, outline, ...holes], i) => {
    const ring = pairs(outline);
    const inner = holes.map(pairs);
    const solar = style === 2 || (style === 0 && i % 3 === 0) ? 1 : 0;
    b.add(style, height / 10, ring, inner, rand(), solar);
    if (style !== 5 && style !== 4)
      tops.push([ring, inner, height / 10, solar]);
  });
  b.add(3, 17, pairs(admin), [], 0.4, 1);
  const face = [fromDome(-14.6, 32.4), fromDome(14.6, 32.4)];
  b.add(
    6,
    18,
    [face[0], face[1], fromDome(14.6, 26), fromDome(-14.6, 26)],
    [],
    0.3,
  );
  const [walls, roofs] = b.geometry();
  add(walls, wallMaterial);
  add(roofs, roofMaterial);

  const instanced = (geometry, material, spots, shadow = true) => {
    const mesh = new InstancedMesh(geometry, material, spots.length);
    const m = new Matrix4();
    const q = new Quaternion();
    spots.forEach(([x, y, z, sx, sy, sz, turn = 0], i) => {
      q.setFromAxisAngle(UP, turn);
      mesh.setMatrixAt(
        i,
        m.compose(new Vector3(x, y, z), q, new Vector3(sx, sy, sz)),
      );
    });
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    solids.add(mesh);
    return mesh;
  };

  // Water tanks and stair heads on the roofs.
  const tanks = [];
  const heads = [];
  for (const [ring, holes, y, solar] of tops) {
    const xs = ring.map((p) => p[0]);
    const zs = ring.map((p) => p[1]);
    const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
    const [z0, z1] = [Math.min(...zs), Math.max(...zs)];
    for (let i = 0; i < 26; i++) {
      const x = x0 + rand() * (x1 - x0);
      const z = z0 + rand() * (z1 - z0);
      const ok = [
        [-4, 0],
        [4, 0],
        [0, -4],
        [0, 4],
      ].every(
        ([dx, dz]) =>
          inside(x + dx, z + dz, ring) &&
          !holes.some((h) => inside(x + dx, z + dz, h)),
      );
      if (!ok || solar) continue;
      if (i % 5 === 0) heads.push([x, y + 1.5, z, 5, 3, 4, 0.36]);
      else tanks.push([x, y + 1.1, z, 1, 1, 1]);
    }
  }
  instanced(new CylinderGeometry(0.9, 0.9, 2.2, 14), materials.dark, tanks);
  instanced(new BoxGeometry(1, 1, 1), materials.stone, heads);

  // Solar roofs over the car parks.
  const slabs = builder();
  const posts = [];
  for (const [x0, z0, x1, z1, rows] of SOLAR)
    for (let i = 0; i < rows; i++) {
      const t = i / (rows - 1);
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      const c = Math.cos(0.36);
      const s = Math.sin(0.36);
      const spot = (u, v) => [x + u * c + v * s, z - u * s + v * c];
      slabs.add(
        5,
        3.4,
        [spot(-13, -4), spot(13, -4), spot(13, 4), spot(-13, 4)],
        [],
        0,
        1,
      );
      for (const u of [-11, 0, 11]) {
        const [px, pz] = spot(u, 0);
        posts.push([px, 1.7, pz, 0.24, 3.4, 0.24]);
      }
    }
  add(slabs.geometry()[1], roofMaterial);
  instanced(new BoxGeometry(1, 1, 1), materials.grey, posts);

  // Small domed pavilions around the terrace.
  const terrace = pairs(buildings.find(([style]) => style === 4)[2]);
  const pavilion = mergeGeometries(
    [
      box(3.2, 0.4, 3.2, 0, 0.2, 0),
      ...[-1, 1].flatMap((x) =>
        [-1, 1].map((z) =>
          at(new CylinderGeometry(0.14, 0.16, 2.6, 8), x * 1.2, 1.7, z * 1.2),
        ),
      ),
      box(3.6, 0.3, 3.6, 0, 3.1, 0),
      at(new SphereGeometry(1.5, 20, 10, 0, 7, 0, 1.6), 0, 3.2, 0),
      at(new ConeGeometry(0.12, 0.9, 8), 0, 5, 0),
    ].map((g) => g.toNonIndexed()),
  );
  const middle = terrace
    .reduce(([a, c], [x, z]) => [a + x, c + z], [0, 0])
    .map((n) => n / terrace.length);
  instanced(
    pavilion,
    materials.rib,
    terrace.map(([x, z]) => [
      x + (middle[0] - x) * 0.07,
      7,
      z + (middle[1] - z) * 0.07,
      1.3,
      1.3,
      1.3,
      0.36,
    ]),
  );

  const dome = buildDome(materials);
  solids.add(dome.group);

  // Trees: woods, then rows beside the campus roads.
  const spots = [];
  const plant = (x, z, size) => {
    if (!free(x, z) || !clear(x, z)) return;
    const s = size * (0.75 + rand() * 0.6);
    spots.push([x, 0, z, s, s * (0.9 + rand() * 0.35), s, rand() * 6]);
  };
  const onCampus = (x, z) => Math.abs(x) < 420 && z > -330 && z < 480;
  for (const [kind, width, ...line] of roads)
    if (kind < 2)
      for (const [x, z] of beside(pairs(line), width / 20 + 4.5, 11))
        if (onCampus(x, z) && rand() < 0.8) plant(x, z, 3.1);
  const woods = areas
    .filter(([kind]) => kind === 2)
    .map(([, ...p]) => pairs(p));
  const roadside = spots.length;
  for (let i = 0; i < trees * 12 && spots.length < roadside + trees; i++) {
    const x = (rand() - 0.5) * HALF * 2;
    const z = (rand() - 0.5) * HALF * 2;
    const wood = woods.some((ring) => inside(x, z, ring));
    if (wood || rand() < 0.035) plant(x, z, wood ? 3.5 : 2.7);
  }
  const leaves = make(
    { roughness: 0.95 },
    {
      head: "varying vec2 vLeaf;",
      vert: "vLeaf=uv;",
      paint: `
float solid=step(vLeaf.x,-1.5);
float wood=step(vLeaf.x,-.5)-solid;
vec2 cell=mix(vLeaf*5.,vW.xz*1.3+vW.y,solid);
vec2 at=fract(cell)-.5;
float turn=hash1(floor(cell)+3.)*6.283;
at=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*at;
float leaf=1.-length(at*vec2(1.5,2.9));
float round=1.-length(vLeaf-.5)*2.;
float soft=smoothstep(.12,.4,fwidth(cell.x));
if(wood+solid<.5&&mix(min(leaf,round+.25),round,soft)<.04)discard;
float kind=hash1(floor(vW.xz*.12));
float shade=hash1(floor(cell)+floor(vW.xz));
vec3 green=mix(vec3(.036,.07,.018),vec3(.12,.16,.04),shade*.7+.3*kind);
diffuseColor.rgb=mix(green*mix(.35,1.1,smoothstep(1.,6.,vW.y)),vec3(.12,.08,.05),wood);
glow+=diffuseColor.rgb*vec3(1.,.6,.3)*uNight*exp(-vW.y*.22)*.5;`,
    },
  );
  leaves.side = DoubleSide;
  // Leafy trees where the camera flies low, simple ones everywhere else.
  const near = ([x, , z]) => low(x, z);
  instanced(tree(), leaves, spots.filter(near));
  instanced(
    farTree(),
    leaves,
    spots.filter((spot) => !near(spot)),
  );

  // Palms around the plaza and along the avenue in front of the steps.
  const palms = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.52;
    const [x, z] = fromDome(Math.cos(a) * 11.5, 88 + Math.sin(a) * 12.4);
    palms.push([x, 0, z, 1.05, 0.95 + rand() * 0.25, 1.05, rand() * 6]);
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const [x, z] = fromDome(side * (38 + i * 3), 42 + i * 9);
      palms.push([x, 0, z, 1.2, 1.1 + rand() * 0.4, 1.2, rand() * 6]);
    }
  instanced(
    palm(),
    make(
      { side: DoubleSide, roughness: 0.8 },
      {
        paint: `
float high=smoothstep(5.8,6.6,vW.y);
diffuseColor.rgb=mix(vec3(.16,.11,.07),vec3(.06,.1,.03),high);
glow+=diffuseColor.rgb*vec3(1.,.62,.3)*uNight*.7;`,
      },
    ),
    palms,
  );

  // Street lamps, but none on the steps.
  const steps = fromDome(0, 52);
  const lamps = [];
  for (const [kind, width, ...line] of roads)
    for (const [x, z] of beside(
      pairs(line),
      width / 20 + 1.6,
      kind === 2 ? 34 : 27,
    ))
      if (
        onCampus(x, z) &&
        clear(x, z) &&
        Math.hypot(x - steps[0], z - steps[1]) > 36 &&
        rand() < (kind === 2 ? 0.45 : 0.62)
      )
        lamps.push([x, z, kind === 2 ? 0.72 : 1]);
  for (const side of [-1, 1])
    for (const out of [66, 80, 96, 108])
      lamps.push([...fromDome(side * 27, out), 1]);
  instanced(
    mergeGeometries([
      new CylinderGeometry(0.06, 0.1, 5.4, 6).translate(0, 2.7, 0),
      new SphereGeometry(0.24, 8, 6).translate(0, 5.5, 0),
    ]),
    make(
      { color: "#2a2a2c", roughness: 0.6 },
      { paint: "glow+=vec3(1.,.66,.34)*uNight*3.*step(5.2,vW.y);" },
    ),
    lamps.map(([x, z]) => [x, 0, z, 1, 1, 1]),
    false,
  );

  return { solids, dome, lamps, walls, roofs, spots };
}

/** A small satellite, gold body and two blue wings, about 2 units across. */
export function buildSatellite() {
  const group = new Group();
  const add = (parts, options) =>
    group.add(
      new Mesh(mergeGeometries(parts), new MeshStandardMaterial(options)),
    );
  add([box(0.46, 0.5, 0.46, 0, 0, 0)], {
    color: "#d79a35",
    emissive: "#4a2c08",
    metalness: 0.9,
    roughness: 0.32,
  });
  add(
    [-1, 1].map((s) => box(1.15, 0.015, 0.5, s * 0.92, 0, 0)),
    {
      color: "#12306e",
      metalness: 0.5,
      roughness: 0.25,
      emissive: "#0a2a66",
      emissiveIntensity: 1.6,
    },
  );
  add(
    [
      ...[-1, 1].flatMap((s) =>
        [0.35, 0.73, 1.11, 1.49].map((x) =>
          box(0.02, 0.025, 0.52, s * x, 0, 0),
        ),
      ),
      box(2.98, 0.03, 0.03, 0, 0, 0),
      new CylinderGeometry(0.24, 0.06, 0.12, 24, 1, true).translate(
        0,
        -0.34,
        0,
      ),
      new TorusGeometry(0.24, 0.012, 6, 28)
        .rotateX(Math.PI / 2)
        .translate(0, -0.28, 0),
    ].map((g) => {
      g.deleteAttribute("uv");
      return g.index ? g.toNonIndexed() : g;
    }),
    { color: "#e7ebf0", roughness: 0.4, side: DoubleSide },
  );
  return group;
}

/** Points on the finished campus for the scan to land on. */
export function samplePoints({ walls, roofs, spots }, count) {
  const rand = random(23);
  const position = new Float32Array(count * 3);
  const colour = new Float32Array(count * 3);
  const c = new Color();
  const a = new Vector3();
  const b = new Vector3();
  const d = new Vector3();
  const put = (i, x, y, z, r, g, bl) => {
    position.set([x, y, z], i * 3);
    colour.set([r, g, bl], i * 3);
  };
  const area = (geometry) => {
    const { index, attributes } = geometry;
    const sums = [];
    let total = 0;
    for (let i = 0; i < index.count; i += 3) {
      a.fromBufferAttribute(attributes.position, index.getX(i));
      b.fromBufferAttribute(attributes.position, index.getX(i + 1)).sub(a);
      d.fromBufferAttribute(attributes.position, index.getX(i + 2)).sub(a);
      total += b.cross(d).length();
      sums.push(total);
    }
    return () => {
      const wanted = rand() * total;
      let low = 0;
      let high = sums.length - 1;
      while (low < high) {
        const mid = (low + high) >> 1;
        if (sums[mid] < wanted) low = mid + 1;
        else high = mid;
      }
      let u = rand();
      let v = rand();
      if (u + v > 1) [u, v] = [1 - u, 1 - v];
      const p = (k) => index.getX(low * 3 + k);
      a.fromBufferAttribute(attributes.position, p(0));
      b.fromBufferAttribute(attributes.position, p(1)).sub(a);
      d.fromBufferAttribute(attributes.position, p(2)).sub(a);
      return a.addScaledVector(b, u).addScaledVector(d, v);
    };
  };
  const onWall = area(walls);
  const onRoof = area(roofs);
  for (let i = 0; i < count; i++) {
    const kind = i / count;
    if (kind < 0.46) {
      const p = onWall();
      // More points on the lines that describe a building: edges and storeys.
      const y = rand() < 0.5 ? Math.round(p.y / 3.25) * 3.25 : p.y;
      c.setHSL(0.55 - Math.min(y, 40) * 0.0016, 0.9, 0.56 + y * 0.006);
      put(i, p.x, y, p.z, c.r, c.g, c.b);
    } else if (kind < 0.62) {
      const p = onRoof();
      put(i, p.x, p.y, p.z, 0.5, 0.85, 1);
    } else if (kind < 0.64) {
      // The dome in gold, so that it can be found at once.
      const turn = rand() * Math.PI * 2;
      const t = rand();
      const up =
        t < 0.5 ? 22 + t * 28 : DOME_Y + Math.sin((t - 0.5) * 3) * DOME_H;
      const r = t < 0.5 ? 8.2 : DOME_R * Math.cos((t - 0.5) * 3);
      const [x, z] = fromDome(Math.cos(turn) * r, Math.sin(turn) * r);
      put(i, x, up, z, 1, 0.72, 0.28);
    } else if (kind < 0.84) {
      const [x, , z, s] = spots[Math.floor(rand() * spots.length)];
      const y = rand() * 2.2 * s;
      put(
        i,
        x + (rand() - 0.5) * s * 1.6,
        y,
        z + (rand() - 0.5) * s * 1.6,
        0.1,
        0.52,
        0.5,
      );
    } else {
      const line = pairs(roads[Math.floor(rand() * roads.length)].slice(2));
      const k = Math.floor(rand() * (line.length - 1));
      const t = rand();
      const [ax, az] = line[k];
      const [bx, bz] = line[k + 1];
      put(i, ax + (bx - ax) * t, 0.3, az + (bz - az) * t, 0.12, 0.34, 0.62);
    }
  }
  return { position, colour };
}
