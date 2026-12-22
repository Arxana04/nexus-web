import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  Path,
  Shape,
  SphereGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/*
 * The entrances: ochre piers under small white pavilions, arched doors for
 * people on foot, iron fences, and iron gates that swing inwards.
 * In a gate's own space x runs along it and +z points out to the road.
 */

export const box = (w, h, d, x = 0, y = 0, z = 0) =>
  new BoxGeometry(w, h, d).translate(x, y, z);

/** One geometry out of many, without texture coordinates. */
export const fuse = (parts) =>
  mergeGeometries(
    parts.map((g) => {
      const flat = g.index ? g.toNonIndexed() : g;
      flat.deleteAttribute("uv");
      return flat;
    }),
  );

/** A flat outline with holes, given some depth and centred on z = 0. */
function plate(shape, depth) {
  return new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 20,
  }).translate(0, 0, -depth / 2);
}

const block = (x0, x1, y0, y1) =>
  new Shape()
    .moveTo(x0, y0)
    .lineTo(x1, y0)
    .lineTo(x1, y1)
    .lineTo(x0, y1)
    .closePath();

/** A round-headed opening, to be cut out of a plate. */
const opening = (x, half, foot, spring) =>
  new Path()
    .moveTo(x - half, foot)
    .lineTo(x - half, spring)
    .absarc(x, spring, half, Math.PI, 0, true)
    .lineTo(x + half, foot)
    .closePath();

/** The white pavilion on top of a pier: eight columns and a little dome. */
export function kiosk(x, y, z = 0, size = 1) {
  const s = size;
  const post = (_, i) => {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    return new CylinderGeometry(0.055 * s, 0.065 * s, 0.62 * s, 8).translate(
      Math.cos(a) * 0.5 * s,
      0.45 * s,
      Math.sin(a) * 0.5 * s,
    );
  };
  return [
    new CylinderGeometry(0.72 * s, 0.76 * s, 0.14 * s, 8).translate(
      0,
      0.07 * s,
      0,
    ),
    ...Array.from({ length: 8 }, post),
    new CylinderGeometry(0.8 * s, 0.68 * s, 0.1 * s, 24).translate(
      0,
      0.8 * s,
      0,
    ),
    new SphereGeometry(0.58 * s, 28, 12, 0, 7, 0, 1.57)
      .scale(1, 0.95, 1)
      .translate(0, 0.85 * s, 0),
    new CylinderGeometry(0.02 * s, 0.07 * s, 0.34 * s, 10).translate(
      0,
      1.55 * s,
      0,
    ),
    new SphereGeometry(0.075 * s, 10, 8).translate(0, 1.5 * s, 0),
  ].map((g) => g.translate(x, y, z));
}

/** A pier, with niches on its faces. Returns [ochre, shade, white] parts. */
function pier(x, height, width) {
  const w = width;
  const niche = (y, tall) =>
    [-1, 1].map((s) => box(w * 0.3, tall, 0.05, x, y, s * (w / 2 + 0.012)));
  const round = [-1, 1].map((s) =>
    new CylinderGeometry(w * 0.15, w * 0.15, 0.05, 20)
      .rotateX(Math.PI / 2)
      .translate(x, height * 0.42 + 0.5, s * (w / 2 + 0.012)),
  );
  return [
    [
      box(w + 0.35, 0.7, w + 0.35, x, 0.35),
      box(w + 0.18, 0.12, w + 0.18, x, 0.76),
      box(w, height, w, x, height / 2),
      box(w + 0.14, 0.12, w + 0.14, x, height * 0.86),
      box(w + 0.22, 0.16, w + 0.22, x, height - 0.18),
      box(w + 0.42, 0.18, w + 0.42, x, height),
    ],
    [...niche(height * 0.36, 1), ...round, ...niche(height * 0.7, 0.6)],
    kiosk(x, height + 0.09, 0, w * 0.86),
  ];
}

/** Iron bars between two points, on a low wall when `base` is given. */
function bars(x0, x1, low, high, gap = 0.15) {
  const parts = [];
  const n = Math.max(1, Math.round((x1 - x0) / gap));
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    parts.push(
      box(0.028, high - low, 0.028, x, (low + high) / 2),
      new CylinderGeometry(0, 0.035, 0.16, 6).translate(x, high + 0.08, 0),
    );
  }
  for (const y of [low + 0.12, (low + high) / 2, high - 0.2])
    parts.push(box(x1 - x0, 0.05, 0.05, (x0 + x1) / 2, y));
  return parts;
}

/**
 * piers, arches: places along the gate. fences: [from, to].
 * bays: [middle, width] of each pair of moving gates.
 * lodge: middle of the reception, `left` or `right` of the gate.
 * Returns { group, swing(open) }.
 */
export function buildGate(
  materials,
  { piers, arches = [], fences = [], bays, lodge, height = 4.6 },
) {
  const { ochre, shade, rib, iron, warm, red } = materials;
  const group = new Group();
  const ochres = [];
  const shades = [];
  const whites = [];
  const irons = [];
  const warms = [];
  const reds = [];
  const add = (parts, material, parent = group, shadow = true) => {
    if (!parts.length) return;
    const mesh = new Mesh(fuse(parts), material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
  };

  for (const x of piers) {
    const [a, b, c] = pier(x, height, 1.5);
    ochres.push(...a);
    shades.push(...b);
    whites.push(...c);
  }
  for (const x of arches) {
    const shape = block(x - 1.9, x + 1.9, 0, 3.9);
    shape.holes.push(opening(x, 1.15, 0.02, 2.05));
    ochres.push(
      plate(shape, 0.8),
      box(2.6, 0.5, 0.8, x, 4.1),
      box(2.8, 0.12, 1, x, 4.38),
      box(4, 0.12, 0.95, x, 3.88),
      box(0.35, 0.3, 0.95, x, 3.36),
    );
    irons.push(...bars(x - 1.1, x + 1.1, 0.1, 2.1));
  }
  for (const [x0, x1] of fences) {
    ochres.push(
      box(x1 - x0, 0.8, 0.4, (x0 + x1) / 2, 0.4),
      box(x1 - x0, 0.1, 0.52, (x0 + x1) / 2, 0.83),
    );
    irons.push(...bars(x0, x1, 0.85, 2.5));
  }

  if (lodge !== undefined) {
    const [w, d, h] = [13, 7, 4.5];
    const x = lodge;
    const front = block(x - w / 2, x + w / 2, 0, h);
    for (const k of [-1, 0, 1])
      front.holes.push(opening(x + k * 3.9, 1.45, 0.02, 2));
    ochres.push(
      plate(front, 0.45).translate(0, 0, d / 2),
      box(0.4, h, d, x - w / 2 + 0.2, h / 2),
      box(0.4, h, d, x + w / 2 - 0.2, h / 2),
      box(w, h, 0.4, x, h / 2, -d / 2),
      box(w, 0.3, d, x, h - 0.55),
      box(w + 0.3, 0.16, 0.7, x, h, d / 2),
    );
    // White rings on the pillars between the arches.
    whites.push(
      ...[-1, 1].map((k) => box(1.06, 0.14, 0.6, x + k * 1.95, 1.98, d / 2)),
    );
    for (const k of [-5, -4, 4, 5])
      shades.push(
        ...[0.12, -0.12].map((n) =>
          box(0.12, 0.42, 0.06, x + k * 1.15 + n, h - 0.55, d / 2 + 0.22),
        ),
      );
    // The back wall of the porch glows; a desk and a door stand before it.
    warms.push(box(w - 1, 2.9, 0.1, x, 1.6, d / 2 - 3));
    irons.push(
      box(3, 1.05, 0.7, x + 3.6, 0.52, d / 2 - 1.8),
      box(1.3, 2.3, 0.12, x - 3.8, 1.15, d / 2 - 2.9),
    );
    reds.push(box(w + 0.6, 0.18, d + 2.4, x, 0.09, 0.8));
  }

  add(ochres, ochre);
  add(shades, shade, group, false);
  add(whites, rib);
  add(irons, iron);
  add(warms, warm, group, false);
  add(reds, red, group, false);

  // The moving gates. They throw no shadow, because shadows are drawn once.
  const leaves = bays.flatMap(([middle, width]) =>
    [-1, 1].map((side) => {
      const w = width / 2;
      const parts = [];
      const n = Math.round(w / 0.17);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const top = 2.35 + 0.75 * t * t;
        const x = -side * t * (w - 0.06);
        parts.push(
          box(0.03, top - 0.12, 0.03, x, 0.12 + (top - 0.12) / 2),
          new CylinderGeometry(0, 0.045, 0.2, 6).translate(x, top + 0.1, 0),
        );
        if (i < n) {
          const next = 2.35 + 0.75 * ((i + 1) / n) ** 2;
          const step = w / n;
          parts.push(
            box(step + 0.02, 0.06, 0.05, 0, 0)
              .rotateZ(-side * Math.atan2(next - top, step))
              .translate(x - (side * step) / 2, (top + next) / 2 - 0.08, 0),
          );
        }
      }
      for (const y of [0.2, 1.05, 1.95])
        parts.push(box(w, 0.07, 0.06, (-side * w) / 2, y));
      parts.push(
        box(0.09, 2.3, 0.09, 0, 1.25),
        box(0.08, 3, 0.08, -side * (w - 0.05), 1.6),
        ...[0.62, 1.5].map((y) =>
          box(w * 1.02, 0.04, 0.04, 0, 0)
            .rotateZ(0.18 * side * (y > 1 ? 1 : -1))
            .translate((-side * w) / 2, y, 0),
        ),
      );
      const leaf = new Group();
      leaf.position.x = middle + side * w;
      group.add(leaf);
      add(parts, iron, leaf, false);
      leaf.userData.side = side;
      return leaf;
    }),
  );
  return {
    group,
    /** open: 0 shut, 1 wide open. */
    swing(open) {
      leaves.forEach((leaf) => {
        leaf.rotation.y = -leaf.userData.side * open * 1.62;
      });
    },
  };
}
