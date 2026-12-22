import {
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  SphereGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { random } from "./ground.js";
import { reveal } from "./shaders.js";

/* People, cars, the flag and lettering: the things that show the scale. */

const UP = new Vector3(0, 1, 0);

/** Marks every corner of a part, so that the paint knows what it is. */
const mark = (geometry, kind) => {
  geometry.attributes.uv.array.fill(kind);
  return geometry.index ? geometry.toNonIndexed() : geometry;
};

/** A car, 4.2 m long, nose towards +z. 0 body, 1 glass, 2 tyre, 3 lamp. */
function car() {
  const slope = (g, top, by) => {
    const { position } = g.attributes;
    for (let i = 0; i < position.count; i++)
      if (position.getY(i) > top) {
        position.setZ(i, position.getZ(i) * by - 0.12);
        position.setX(i, position.getX(i) * 0.84);
      }
    g.computeVertexNormals();
    return g;
  };
  const wheel = (x, z) =>
    new CylinderGeometry(0.33, 0.33, 0.24, 14)
      .rotateZ(Math.PI / 2)
      .translate(x, 0.33, z);
  return mergeGeometries([
    mark(new BoxGeometry(1.72, 0.52, 4.15).translate(0, 0.58, 0), 0),
    mark(new BoxGeometry(1.6, 0.16, 3.9).translate(0, 0.9, 0), 0),
    mark(
      slope(
        new BoxGeometry(1.58, 0.52, 2.5).translate(0, 1.2, -0.2),
        1.2,
        0.68,
      ),
      1,
    ),
    mark(new BoxGeometry(1.3, 0.05, 1.6).translate(0, 1.47, -0.26), 0),
    ...[-0.8, 0.8].flatMap((x) => [
      mark(wheel(x, 1.3), 2),
      mark(wheel(x, -1.3), 2),
      mark(
        new BoxGeometry(0.34, 0.14, 0.06).translate(x * 0.78, 0.68, 2.08),
        3,
      ),
    ]),
  ]);
}

const CAR_COLOURS = [
  "#e9e9e6",
  "#e9e9e6",
  "#c9ccd0",
  "#8b9096",
  "#24272c",
  "#7d1a1a",
  "#1d3a63",
  "#b9a68a",
];

/** A person 1.7 m tall, in the middle of a step. */
function person() {
  const limb = (w, h, x, y, z, tilt) =>
    new BoxGeometry(w, h, w)
      .translate(0, -h / 2, 0)
      .rotateX(tilt)
      .translate(x, y, z);
  return mergeGeometries(
    [
      [limb(0.13, 0.84, -0.09, 0.86, 0, 0.3), 1],
      [limb(0.13, 0.84, 0.09, 0.86, 0, -0.3), 1],
      [
        new CylinderGeometry(0.2, 0.15, 0.6, 10)
          .scale(1, 1, 0.66)
          .translate(0, 1.13, 0),
        0,
      ],
      [limb(0.09, 0.55, -0.25, 1.4, 0, -0.35), 0],
      [limb(0.09, 0.55, 0.25, 1.4, 0, 0.35), 0],
      [new BoxGeometry(0.28, 0.4, 0.14).translate(0, 1.18, -0.17), 3],
      [new SphereGeometry(0.12, 12, 10).translate(0, 1.58, 0), 2],
      [
        new SphereGeometry(0.13, 12, 8, 0, 7, 0, 1.5).translate(0, 1.61, -0.02),
        1,
      ],
    ].map(([g, kind]) => mark(g, kind)),
  );
}

const SHIRTS = [
  "#d8d4cc",
  "#2f5f9e",
  "#b23a2e",
  "#e0a93b",
  "#1f2a37",
  "#4f8a6d",
  "#8c5aa0",
  "#e8e8ea",
  "#c96f4a",
];

/**
 * parked: [x, z, turn]. walks: [[x, z], [x, z]] lines for people to follow.
 * standing: [x, z, turn]. Returns { group, drive(places), walk(time, near) }.
 */
export function buildLife({ uniforms, parked, walks, standing, moving }) {
  const rand = random(31);
  const group = new Group();
  const m = new Matrix4();
  const q = new Quaternion();
  const at = new Vector3();
  const one = new Vector3(1, 1, 1);
  const size = new Vector3();
  const kinds = { head: "varying float vKind;", vert: "vKind=uv.x;" };
  const pick = (list) => new Color(list[Math.floor(rand() * list.length)]);
  const crowd = (geometry, material, count, colours, shadow) => {
    const mesh = new InstancedMesh(geometry, material, count);
    for (let i = 0; i < count; i++) mesh.setColorAt(i, pick(colours));
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  };
  const set = (mesh, i, x, y, z, turn, scale = one) =>
    mesh.setMatrixAt(
      i,
      m.compose(at.set(x, y, z), q.setFromAxisAngle(UP, turn), scale),
    );

  const paintwork = reveal(
    new MeshStandardMaterial({ roughness: 0.32, metalness: 0.35 }),
    uniforms,
    {
      ...kinds,
      paint: `
if(vKind>2.5){diffuseColor.rgb=vec3(.8);}
else if(vKind>1.5){diffuseColor.rgb=vec3(.015);rough=.9;}
else if(vKind>.5){diffuseColor.rgb=vec3(.012,.016,.022);rough=.08;}`,
    },
  );
  const shape = car();
  const still = crowd(shape, paintwork, parked.length, CAR_COLOURS, true);
  parked.forEach(([x, z, turn], i) => set(still, i, x, 0, z, turn));
  const cars = crowd(shape, paintwork, moving, CAR_COLOURS, false);

  const cloth = reveal(
    new MeshStandardMaterial({ roughness: 0.85 }),
    uniforms,
    {
      ...kinds,
      paint: `
if(vKind>2.5)diffuseColor.rgb=vec3(.05,.06,.09);
else if(vKind>1.5)diffuseColor.rgb=vec3(.32,.17,.1);
else if(vKind>.5)diffuseColor.rgb=vec3(.022,.026,.045);
glow+=diffuseColor.rgb*vec3(1.,.6,.3)*uNight*.22;`,
    },
  );
  const body = person();
  const groups = crowd(body, cloth, standing.length, SHIRTS, true);
  standing.forEach(([x, z, turn], i) =>
    set(groups, i, x, 0, z, turn, size.setScalar(0.94 + rand() * 0.14)),
  );
  const people = walks.map(([from, to]) => {
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    const length = Math.hypot(dx, dz);
    const back = rand() < 0.5;
    return {
      x: back ? to[0] : from[0],
      z: back ? to[1] : from[1],
      dx: ((back ? -1 : 1) * dx) / length,
      dz: ((back ? -1 : 1) * dz) / length,
      side: (rand() - 0.5) * 2.4,
      length,
      start: rand() * length,
      speed: 1 + rand() * 0.6,
      tall: 0.93 + rand() * 0.15,
    };
  });
  const walkers = crowd(body, cloth, people.length, SHIRTS, false);

  return {
    group,
    /** Puts the moving cars at [x, z, direction x, direction z]. */
    drive(places) {
      places.forEach(([x, z, dx, dz], i) => {
        if (i < moving) set(cars, i, x, 0, z, Math.atan2(dx, dz));
      });
      cars.instanceMatrix.needsUpdate = true;
    },
    /** near: whether the camera is low enough to see people at all. */
    walk(time, near) {
      walkers.visible = groups.visible = near;
      if (!near) return;
      people.forEach((p, i) => {
        const far = (p.start + time * p.speed) % p.length;
        // They shrink away at the ends of the path instead of jumping.
        const end = Math.min(1, far / 2, (p.length - far) / 2);
        set(
          walkers,
          i,
          p.x + p.dx * far - p.dz * p.side,
          Math.abs(Math.sin(time * p.speed * 4 + i)) * 0.035,
          p.z + p.dz * far + p.dx * p.side,
          Math.atan2(p.dx, p.dz),
          size.setScalar(p.tall * Math.max(end, 0.01)),
        );
      });
      walkers.instanceMatrix.needsUpdate = true;
    },
  };
}

/* ---------- Drawn surfaces: the flag and the signs ---------- */

function picture(width, height, draw) {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  draw(el.getContext("2d"), width, height);
  const t = new CanvasTexture(el);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** The national flag, 3:2, with the 24 spokes of the Ashoka Chakra. */
export function buildFlag(uniforms, width) {
  const height = (width * 2) / 3;
  const map = picture(768, 512, (ctx, w, h) => {
    ["#ff671f", "#ffffff", "#046a38"].forEach((colour, i) => {
      ctx.fillStyle = colour;
      ctx.fillRect(0, (i * h) / 3, w, h / 3 + 1);
    });
    ctx.translate(w / 2, h / 2);
    ctx.strokeStyle = ctx.fillStyle = "#06038d";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, 70, 0, 7);
    ctx.stroke();
    ctx.lineWidth = 3;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 70, Math.sin(a) * 70);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, 7);
    ctx.fill();
  });
  const cloth = reveal(
    new MeshStandardMaterial({ map, roughness: 0.75, side: DoubleSide }),
    uniforms,
    {
      vert: `
float slack=uv.x;
float wave=sin(uv.x*8.-uTime*4.2+uv.y*1.4)*.62+sin(uv.x*15.-uTime*6.4)*.2;
transformed.z+=wave*slack*${(width * 0.085).toFixed(2)};
transformed.y-=slack*slack*${(height * 0.1).toFixed(2)};`,
      paint: "glow+=diffuseColor.rgb*vec3(1.,.86,.7)*uNight*.38;",
    },
  );
  const mesh = new Mesh(
    new PlaneGeometry(width, height, 36, 14).translate(width / 2, 0, 0),
    cloth,
  );
  mesh.frustumCulled = false;
  return { mesh, map };
}

/** Lettering that stands on its own; `depth` stacks copies into solid letters. */
export function buildSign(uniforms, { text, height, colour, depth = 0 }) {
  const font = '700 190px "Space Grotesk", Arial, sans-serif';
  const probe = document.createElement("canvas").getContext("2d");
  probe.font = font;
  const wide = Math.ceil(probe.measureText(text).width) + 60;
  const map = picture(wide, 240, (ctx, w, h) => {
    ctx.font = font;
    ctx.textBaseline = "middle";
    // The heart is red, every other letter has the colour of the sign.
    let x = 30;
    for (const letter of text) {
      ctx.fillStyle = letter === "♥" ? "#e02424" : colour;
      ctx.fillText(letter, x, h / 2 + 8);
      x += ctx.measureText(letter).width;
    }
  });
  const material = reveal(
    new MeshStandardMaterial({
      map,
      alphaTest: 0.5,
      roughness: 0.6,
      side: DoubleSide,
    }),
    uniforms,
    { paint: "glow+=diffuseColor.rgb*vec3(1.,.8,.6)*uNight*.8;" },
  );
  const sheets = depth ? 9 : 1;
  const parts = Array.from({ length: sheets }, (_, i) =>
    new PlaneGeometry((height * wide) / 240, height).translate(
      0,
      0,
      depth ? (i / (sheets - 1)) * depth : 0,
    ),
  );
  const mesh = new Mesh(mergeGeometries(parts), material);
  return { mesh, map };
}
