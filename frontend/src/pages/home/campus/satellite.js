import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  FrontSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PMREMGenerator,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Scene,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { random } from "./ground.js";

/*
 * An Earth-observation satellite, about 4.6 units from wing tip to wing tip.
 * -y faces the ground: that side carries the camera and the dish.
 */

const box = (w, h, d, x = 0, y = 0, z = 0) =>
  new BoxGeometry(w, h, d).translate(x, y, z);
const tube = (r1, r2, h, sides = 24) => new CylinderGeometry(r1, r2, h, sides);
const fuse = (parts) => mergeGeometries(parts.map((g) => g.toNonIndexed()));
const UP = new Vector3(0, 1, 0);
/** A thin rod between two points. */
function rod(a, b, r = 0.008) {
  const from = new Vector3(...a);
  const to = new Vector3(...b).sub(from);
  const g = tube(r, r, to.length(), 8);
  const end = to.clone().normalize();
  const probe = new Mesh();
  probe.quaternion.setFromUnitVectors(UP, end);
  return g
    .applyQuaternion(probe.quaternion)
    .translate(...from.addScaledVector(to, 0.5).toArray());
}

function drawn(width, height, draw, colour = true) {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  draw(el.getContext("2d"), width, height);
  const t = new CanvasTexture(el);
  if (colour) t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Heights of crumpled foil: many flat facets, each tilted its own way. */
const creases = (ctx, w, h) => {
  const rand = random(9);
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 520; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 14 + rand() * 46;
    const a = rand() * 6.3;
    const g = ctx.createLinearGradient(
      x - Math.cos(a) * r,
      y - Math.sin(a) * r,
      x + Math.cos(a) * r,
      y + Math.sin(a) * r,
    );
    const light = rand() < 0.5;
    g.addColorStop(0, `rgba(${light ? "255,255,255" : "0,0,0"},.5)`);
    g.addColorStop(1, "rgba(128,128,128,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const b = (k / 5) * 6.283 + rand();
      ctx.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r);
    }
    ctx.fill();
  }
};

/** Solar cells with clipped corners, busbars and fingers. */
const cells = (ctx, w, h) => {
  const rand = random(4);
  ctx.fillStyle = "#c9ced6";
  ctx.fillRect(0, 0, w, h);
  const nx = 6;
  const ny = 8;
  const cw = w / nx;
  const ch = h / ny;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const x = i * cw + 2;
      const y = j * ch + 2;
      const cut = cw * 0.13;
      const tone = 0.82 + rand() * 0.36;
      const g = ctx.createLinearGradient(x, y, x + cw, y + ch);
      g.addColorStop(0, `rgb(${16 * tone},${36 * tone},${104 * tone})`);
      g.addColorStop(1, `rgb(${7 * tone},${16 * tone},${58 * tone})`);
      ctx.fillStyle = g;
      const [r, b] = [x + cw - 4, y + ch - 4];
      ctx.beginPath();
      for (const [px, py] of [
        [x + cut, y],
        [r - cut, y],
        [r, y + cut],
        [r, b - cut],
        [r - cut, b],
        [x + cut, b],
        [x, b - cut],
        [x, y + cut],
      ])
        ctx.lineTo(px, py);
      ctx.fill();
      ctx.fillStyle = "rgba(190,205,230,.17)";
      for (let k = 6; k < ch - 6; k += 5) ctx.fillRect(x, y + k, cw - 4, 1);
      ctx.fillStyle = "rgba(225,232,242,.8)";
      for (const k of [0.3, 0.7]) ctx.fillRect(x + cw * k - 1, y, 2, ch - 4);
    }
};

/** What the metal reflects: a low sun, black space and the lit Earth below. */
function surroundings(renderer) {
  const room = new Scene();
  const add = (geometry, colour, strength, side) => {
    const material = new MeshBasicMaterial({
      color: colour,
      side: side ?? FrontSide,
    });
    material.color.multiplyScalar(strength);
    const mesh = new Mesh(geometry, material);
    room.add(mesh);
    return mesh;
  };
  add(new SphereGeometry(50, 24, 16), "#0a1220", 1, BackSide);
  add(new SphereGeometry(30, 32, 16), "#4f86b8", 0.75).position.y = -46;
  add(new SphereGeometry(4.5, 16, 12), "#ffd9a8", 15).position.set(-24, 20, 16);
  const strip = add(new PlaneGeometry(9, 40), "#bcdcff", 2.6, DoubleSide);
  strip.position.set(28, 14, 6);
  strip.lookAt(0, 0, 0);
  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromScene(room, 0.01, 0.1, 200);
  pmrem.dispose();
  room.traverse(({ geometry, material }) => {
    geometry?.dispose();
    material?.dispose();
  });
  return target;
}

/** Returns { group, move(time, shine), trash }. */
export function buildSatellite(renderer) {
  const group = new Group();
  const around = surroundings(renderer);
  const foilBump = drawn(512, 512, creases, false);
  const cellMap = drawn(768, 1024, cells);
  const trash = [around, foilBump, cellMap];
  const common = { envMap: around.texture, fog: false };
  const shiny = [];
  const keep = (material) => {
    shiny.push([material, material.envMapIntensity]);
    return material;
  };
  const metal = (options) =>
    keep(new MeshStandardMaterial({ ...common, ...options }));
  const foil = metal({
    color: "#e8a33d",
    metalness: 1,
    roughness: 0.24,
    bumpMap: foilBump,
    bumpScale: 7,
    envMapIntensity: 1.5,
  });
  const silver = metal({
    color: "#c9d2dc",
    metalness: 0.95,
    roughness: 0.28,
    bumpMap: foilBump,
    bumpScale: 2.4,
    envMapIntensity: 1.3,
  });
  const white = metal({ color: "#e9ecef", roughness: 0.5, side: DoubleSide });
  const alloy = metal({ color: "#8d959f", metalness: 0.9, roughness: 0.4 });
  const black = metal({ color: "#0c0d10", metalness: 0.4, roughness: 0.45 });
  const solar = keep(
    new MeshPhysicalMaterial({
      ...common,
      map: cellMap,
      metalness: 0.35,
      roughness: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.5,
      emissive: "#ffffff",
      emissiveMap: cellMap,
      emissiveIntensity: 0.16,
    }),
  );
  const lens = keep(
    new MeshPhysicalMaterial({
      ...common,
      color: "#050a16",
      roughness: 0.04,
      clearcoat: 1,
      envMapIntensity: 2.4,
      emissive: "#0c4a86",
      emissiveIntensity: 0.6,
    }),
  );
  const add = (parts, material, parent = group) => {
    const mesh = new Mesh(fuse([parts].flat()), material);
    parent.add(mesh);
    return mesh;
  };

  /* ----- Body ----- */
  const [bw, bh] = [0.64, 0.82];
  const h = bw / 2;
  add(box(bw, bh, bw), foil);
  // Frame along every edge, panel seams and corner brackets.
  const edges = [-h, h].flatMap((a) =>
    [-h, h].flatMap((b) => [box(0.035, bh + 0.03, 0.035, a, 0, b)]),
  );
  for (const y of [-bh / 2, bh / 2])
    for (const s of [-h, h])
      edges.push(
        box(bw + 0.03, 0.035, 0.035, 0, y, s),
        box(0.035, 0.035, bw + 0.03, s, y, 0),
      );
  add(edges, alloy);
  // White radiators on two sides, each with its heat pipes.
  add(
    [-1, 1].flatMap((s) => [
      box(0.46, 0.5, 0.02, 0, 0.1, s * (h + 0.018)),
      ...[-0.15, -0.05, 0.05, 0.15].map((x) =>
        box(0.012, 0.5, 0.012, x, 0.1, s * (h + 0.034)),
      ),
    ]),
    white,
  );
  // Instrument boxes, a cable run and bolts.
  add(
    [
      box(0.2, 0.13, 0.05, -0.17, -0.29, h + 0.03),
      box(0.13, 0.13, 0.05, 0.13, -0.29, h + 0.03),
      box(0.26, 0.12, 0.05, 0.08, -0.3, -h - 0.03),
      box(0.34, 0.06, 0.3, -0.06, bh / 2 + 0.035, 0.08),
      box(0.14, 0.1, 0.12, 0.19, bh / 2 + 0.055, -0.17),
    ],
    silver,
  );
  const bolts = [];
  for (const y of [-0.34, -0.17, 0, 0.17, 0.34])
    for (const s of [-h, h])
      for (const z of [-h, h])
        bolts.push(
          tube(0.011, 0.011, 0.012, 6)
            .rotateX(Math.PI / 2)
            .translate(s, y, z + Math.sign(z) * 0.022),
        );
  add(
    [
      ...bolts,
      rod([-0.26, bh / 2 + 0.02, -0.26], [0.12, bh / 2 + 0.02, -0.2], 0.013),
      rod([-0.26, bh / 2 + 0.02, -0.22], [0.12, bh / 2 + 0.02, -0.16], 0.013),
      rod([-0.31, -0.36, h + 0.01], [-0.31, 0.36, h + 0.01], 0.01),
    ],
    black,
  );
  // Two star trackers look out sideways past their black hoods.
  for (const s of [-1, 1]) {
    const eye = new Group();
    eye.position.set(s * 0.2, bh / 2 + 0.09, 0.24);
    eye.rotation.set(0.7, 0, -s * 0.5);
    group.add(eye);
    add(tube(0.05, 0.05, 0.12), silver, eye);
    add(
      new CylinderGeometry(0.085, 0.05, 0.12, 24, 1, true).translate(
        0,
        0.12,
        0,
      ),
      metal({ color: "#101114", roughness: 0.6, side: DoubleSide }),
      eye,
    );
    add(tube(0.044, 0.044, 0.01).translate(0, 0.066, 0), lens, eye);
  }
  // Small thrusters at the top corners.
  add(
    [-1, 1].flatMap((a) =>
      [-1, 1].map((b) =>
        new CylinderGeometry(0.014, 0.034, 0.07, 14, 1, true)
          .rotateZ(a * 1.1)
          .translate(a * (h + 0.045), bh / 2 - 0.07, b * (h - 0.07)),
      ),
    ),
    metal({
      color: "#5a5148",
      metalness: 0.9,
      roughness: 0.35,
      side: DoubleSide,
    }),
  );

  /* ----- The side that looks down ----- */
  const under = -bh / 2;
  add(
    [
      tube(0.21, 0.21, 0.05, 40).translate(-0.06, under - 0.03, 0.06),
      new TorusGeometry(0.19, 0.014, 10, 48)
        .rotateX(Math.PI / 2)
        .translate(-0.06, under - 0.36, 0.06),
      new TorusGeometry(0.185, 0.01, 10, 48)
        .rotateX(Math.PI / 2)
        .translate(-0.06, under - 0.2, 0.06),
    ],
    alloy,
  );
  add(
    new CylinderGeometry(0.18, 0.18, 0.32, 40, 1, true).translate(
      -0.06,
      under - 0.2,
      0.06,
    ),
    metal({
      color: "#17181c",
      metalness: 0.5,
      roughness: 0.4,
      side: DoubleSide,
    }),
  );
  add(
    new SphereGeometry(0.2, 40, 12, 0, Math.PI * 2, 0, 1.05)
      .scale(1, 0.4, 1)
      .rotateX(Math.PI)
      .translate(-0.06, under - 0.2, 0.06),
    lens,
  );

  // The dish on its arm, with a feed held by three struts.
  const dish = new Group();
  dish.position.set(0.44, under - 0.16, -0.2);
  dish.rotation.set(-0.35, 0, 0.5);
  group.add(dish);
  const bowl = Array.from({ length: 15 }, (_, i) => {
    const r = (i / 14) * 0.31;
    return new Vector2(r, -r * r * 1.25);
  });
  add(new LatheGeometry(bowl, 56), white, dish);
  add(
    [
      new TorusGeometry(0.31, 0.009, 8, 64)
        .rotateX(Math.PI / 2)
        .translate(0, -0.12, 0),
      ...[0, 1, 2].map((k) => {
        const a = k * 2.094;
        return rod(
          [Math.cos(a) * 0.29, -0.108, Math.sin(a) * 0.29],
          [0, -0.3, 0],
          0.006,
        );
      }),
      tube(0.035, 0.05, 0.05).translate(0, -0.31, 0),
      tube(0.06, 0.09, 0.07).translate(0, 0.035, 0),
      ...Array.from({ length: 8 }, (_, k) => {
        const a = (k / 8) * Math.PI * 2;
        return rod(
          [Math.cos(a) * 0.05, 0.012, Math.sin(a) * 0.05],
          [Math.cos(a) * 0.29, -0.09, Math.sin(a) * 0.29],
          0.005,
        );
      }),
    ],
    alloy,
    dish,
  );
  add(
    rod([0.24, under + 0.06, -0.14], [0.43, under - 0.13, -0.2], 0.022),
    alloy,
  );

  // Helix antenna and whips.
  const coil = Array.from({ length: 60 }, (_, i) => {
    const a = i * 0.42;
    const b = a + 0.42;
    const y = under - 0.03 - i * 0.0052;
    return rod(
      [0.21 + Math.cos(a) * 0.045, y, 0.21 + Math.sin(a) * 0.045],
      [0.21 + Math.cos(b) * 0.045, y - 0.0052, 0.21 + Math.sin(b) * 0.045],
      0.006,
    );
  });
  add(
    [
      ...coil,
      tube(0.075, 0.075, 0.012).translate(0.21, under - 0.02, 0.21),
      rod([-0.28, bh / 2, -0.28], [-0.55, bh / 2 + 0.52, -0.5], 0.006),
      rod([0.28, bh / 2, -0.28], [0.5, bh / 2 + 0.55, -0.52], 0.006),
      rod([0.28, bh / 2, 0.28], [0.36, bh / 2 + 0.42, 0.3], 0.006),
    ],
    alloy,
  );

  /* ----- Wings ----- */
  const wings = [-1, 1].map((s) => {
    const wing = new Group();
    wing.position.set(s * h, 0.08, 0);
    group.add(wing);
    const x = (n) => s * n;
    const [size, gap, first] = [0.56, 0.03, 0.34];
    const frames = [
      tube(0.05, 0.05, 0.1, 20)
        .rotateZ(Math.PI / 2)
        .translate(x(0.05), 0, 0),
      rod([x(0.08), 0, 0], [x(first - 0.01), 0, -0.3], 0.014),
      rod([x(0.08), 0, 0], [x(first - 0.01), 0, 0.3], 0.014),
      rod([x(first - 0.01), 0, -0.37], [x(first - 0.01), 0, 0.37], 0.012),
    ];
    const backs = [];
    for (let i = 0; i < 3; i++) {
      const cx = first + size / 2 + i * (size + gap);
      const face = add(
        new PlaneGeometry(size - 0.03, 0.73)
          .rotateX(-Math.PI / 2)
          .translate(x(cx), 0.0135, 0),
        solar,
        wing,
      );
      face.renderOrder = 0;
      backs.push(box(size, 0.022, 0.76, x(cx), 0, 0));
      for (const z of [-0.375, 0.375])
        frames.push(box(size, 0.034, 0.014, x(cx), 0, z));
      for (const e of [-size / 2, size / 2])
        frames.push(box(0.014, 0.034, 0.76, x(cx + e), 0, 0));
      // Ribs on the back, and hinges between the panels.
      for (const z of [-0.2, 0, 0.2])
        frames.push(box(size, 0.012, 0.016, x(cx), -0.017, z));
      if (i)
        for (const z of [-0.26, 0.26])
          frames.push(
            tube(0.015, 0.015, 0.08, 10)
              .rotateX(Math.PI / 2)
              .translate(x(cx - (size + gap) / 2), 0, z),
          );
    }
    add(
      backs,
      metal({ color: "#3a2f22", metalness: 0.3, roughness: 0.6 }),
      wing,
    );
    add(frames, alloy, wing);
    return wing;
  });

  /* ----- Lights: red on one tip, green on the other, a white strobe ----- */
  const lamps = [
    ["#ff3b30", -2.4, 0.08, 0.37],
    ["#35ff8a", 2.4, 0.08, 0.37],
    ["#ffffff", 0, bh / 2 + 0.1, 0],
  ].map(([colour, x, y, z]) => {
    const material = new MeshBasicMaterial({
      color: colour,
      blending: AdditiveBlending,
      transparent: true,
      fog: false,
    });
    material.color.multiplyScalar(4);
    const lamp = new Mesh(new SphereGeometry(0.022, 10, 8), material);
    lamp.position.set(x, y, z);
    group.add(lamp);
    return lamp;
  });

  return {
    group,
    trash,
    /** shine: how strongly it reflects; more at night, when the sun is gone. */
    move(time, shine) {
      for (const [material, usual] of shiny)
        material.envMapIntensity = usual * shine;
      wings.forEach((wing) => {
        wing.rotation.x = 0.28 + Math.sin(time * 0.12) * 0.14;
      });
      dish.rotation.y = Math.sin(time * 0.22) * 0.5;
      const beat = time % 1.6;
      lamps[0].visible = lamps[1].visible = beat < 0.8;
      lamps[2].visible = beat < 0.08 || (beat > 0.2 && beat < 0.28);
    },
  };
}
