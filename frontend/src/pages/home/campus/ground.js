import { areas, buildings, campus, roads } from "./plan.js";

/** Half the width of the drawn map, in metres. */
export const HALF = 640;

const each = (points, visit) => {
  for (let i = 0; i < points.length; i += 2)
    visit(points[i] / 10, points[i + 1] / 10, i === 0);
};

export function random(seed) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The dome, and the way the front of the building faces. */
export const DOME = { x: 103, z: 171, turn: 0.333 };
const front = [Math.sin(DOME.turn), Math.cos(DOME.turn)];
/** A point `out` metres in front of the dome and `side` metres to its left. */
export const fromDome = (side, out) => [
  DOME.x + front[0] * out + front[1] * side,
  DOME.z + front[1] * out - front[0] * side,
];

/**
 * The avenue between the two gates runs dead straight. `along` is metres past
 * the main gate, `side` metres to the right of the middle.
 */
export const GATE = { x: -80, z: 180, turn: -1.2157 };
const ahead = [0.9377, -0.3476];
export const fromGate = (side, along) => [
  GATE.x + ahead[0] * along - ahead[1] * side,
  GATE.z + ahead[1] * along + ahead[0] * side,
];
/** The gate of the hostels, across the road, and the gate below the dome. */
export const HOSTEL_GATE = { x: -137, z: 204.5, turn: 1.926 };
export const DOME_GATE = 104;
/** The wide stairs from the lawn up to the terrace: middle of the top edge. */
export const STAIRS = { x: 55.6, z: 63.6, turn: 0.3575, wide: 42, deep: 19 };

/** Solar roofs over the two car parks: first row, last row, number of rows. */
export const SOLAR = [
  [-137, 57, -109, 137, 7],
  [-40, 203, -18, 259, 6],
];

/* Kinds in plan.js. */
const FILL = {
  0: "#4d5a2c",
  1: "#6b5a34",
  2: "#4c4a2a",
  3: "#5b6632",
  4: "#8c3f36",
  5: "#2f6b57",
  6: "#2c5a86",
  7: "#7c6a40",
  8: "#8e8577",
  9: "#1f4a55",
  10: "#5a5550",
};

function canvas(size) {
  const el = document.createElement("canvas");
  el.width = el.height = size;
  const ctx = el.getContext("2d", { willReadFrequently: size < 1500 });
  const scale = size / (HALF * 2);
  ctx.setTransform(scale, 0, 0, scale, size / 2, size / 2);
  return [el, ctx];
}

function trace(ctx, points, closed = true) {
  ctx.beginPath();
  each(points, (x, y, first) => (first ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  if (closed) ctx.closePath();
}

/** Lines of a court, drawn inside its own outline. */
function court(ctx, points) {
  trace(ctx, points);
  ctx.lineWidth = 0.5;
  ctx.strokeStyle = "rgba(240,236,224,.75)";
  ctx.stroke();
  const [ax, ay, bx, by, cx, cy, dx, dy] = points.map((n) => n / 10);
  if (dy === undefined) return;
  const mid = (a, b) => (a + b) / 2;
  const long =
    Math.hypot(bx - ax, by - ay) > Math.hypot(cx - bx, cy - by)
      ? [mid(ax, bx), mid(ay, by), mid(cx, dx), mid(cy, dy)]
      : [mid(bx, cx), mid(by, cy), mid(dx, ax), mid(dy, ay)];
  ctx.beginPath();
  ctx.moveTo(long[0], long[1]);
  ctx.lineTo(long[2], long[3]);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(mid(ax, cx), mid(ay, cy), 1.8, 0, 7);
  ctx.stroke();
}

/** The plaza with the flagpole, and its paths. */
function plaza(ctx) {
  ctx.save();
  ctx.translate(DOME.x, DOME.z);
  ctx.rotate(-DOME.turn);
  ctx.fillStyle = "#8d8378";
  ctx.fillRect(-46, 28, 92, 37);
  ctx.fillStyle = "#6d6468";
  ctx.beginPath();
  ctx.ellipse(0, 82, 20, 21, 0, 0, 7);
  ctx.fill();
  ctx.lineWidth = 1.2;
  for (const [r, colour] of [
    [18.6, "#a4594a"],
    [12, "#b9ada0"],
    [6.4, "#a4594a"],
  ]) {
    ctx.strokeStyle = colour;
    ctx.beginPath();
    ctx.ellipse(0, 82, r, r * 1.05, 0, 0, 7);
    ctx.stroke();
  }
  ctx.strokeStyle = "#b9ada0";
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 6.4, 82 + Math.sin(a) * 6.7);
    ctx.lineTo(Math.cos(a) * 18, 82 + Math.sin(a) * 19);
    ctx.stroke();
  }
  ctx.fillStyle = "#4b5a2a";
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.52;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * 9.2, 82 + Math.sin(a) * 9.6, 2, 2, 0, 0, 7);
    ctx.fill();
  }
  // Red paving through the gate, then the forecourt by the road.
  ctx.fillStyle = "#8a4a3c";
  ctx.fillRect(-5, 100, 10, 10);
  ctx.fillStyle = "#5c6a30";
  ctx.fillRect(-20, 105, 13, 6);
  ctx.fillRect(7, 105, 13, 6);
  ctx.fillStyle = "#96897a";
  ctx.fillRect(-9, 110, 18, 9);
  ctx.restore();
}

/** The two carriageways of the avenue, and the wide mouths at the gates. */
function avenue(ctx) {
  const strip = (from, to, half, colour, middle = 0) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    for (const [side, along] of [
      [middle - half, from],
      [middle + half, from],
      [middle + half, to],
      [middle - half, to],
    ])
      ctx.lineTo(...fromGate(side, along));
    ctx.fill();
  };
  strip(-58, -6, 19, "#7d7468");
  strip(-8, 262, 11.2, "#8f8474");
  strip(-8, 262, 10.6, "#82786a");
  // The red court between the terrace and the dome.
  strip(141, 188, 14, "#6f4a42", 2);
  strip(-22, -1, 6.5, "#8a4a3c", -21);
}

/** Tiles and lawn inside the two courtyards. */
function courtyards(ctx) {
  for (const [style, , , court] of buildings) {
    if (style !== 2 || !court) continue;
    trace(ctx, court);
    ctx.save();
    ctx.fillStyle = "#4c5c2a";
    ctx.fill();
    ctx.clip();
    const xs = court.filter((_, i) => i % 2 === 0).map((n) => n / 10);
    const zs = court.filter((_, i) => i % 2).map((n) => n / 10);
    const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
    ctx.translate(mean(xs), mean(zs));
    ctx.rotate(-0.355);
    ctx.fillStyle = "#8e8779";
    ctx.fillRect(-90, -9, 180, 18);
    ctx.fillRect(-9, -90, 18, 180);
    ctx.strokeStyle = "#a9812f";
    ctx.lineWidth = 0.35;
    for (let i = -90; i <= 90; i += 3) {
      ctx.strokeRect(i, -9, 3, 18);
      ctx.strokeRect(-9, i, 18, 3);
    }
    ctx.restore();
  }
}

/** The map seen from above, with contact shadows beside the buildings. */
export function drawGround(size) {
  const [el, ctx] = canvas(size);
  ctx.fillStyle = "#7d6243";
  ctx.fillRect(-HALF, -HALF, HALF * 2, HALF * 2);
  trace(ctx, campus);
  ctx.fillStyle = "#625a36";
  ctx.fill();

  const rand = random(5);
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = `rgba(${rand() < 0.5 ? "58,54,28" : "150,118,80"},${rand() * 0.16})`;
    ctx.beginPath();
    ctx.ellipse(
      (rand() - 0.5) * HALF * 2,
      (rand() - 0.5) * HALF * 2,
      3 + rand() * 16,
      3 + rand() * 11,
      rand() * 3,
      0,
      7,
    );
    ctx.fill();
  }

  for (const [kind, ...points] of areas) {
    trace(ctx, points);
    ctx.fillStyle = FILL[kind];
    ctx.fill();
    if (kind >= 4 && kind <= 6) court(ctx, points);
  }

  courtyards(ctx);
  avenue(ctx);
  ctx.lineCap = ctx.lineJoin = "round";
  for (const pass of [2, 1, 0]) {
    if (pass === 0) avenue(ctx);
    const group = roads.filter(([kind]) => kind === pass);
    for (const [, width, ...points] of group) {
      trace(ctx, points, false);
      ctx.lineWidth = width / 10 + (pass === 2 ? 0 : 1.4);
      ctx.strokeStyle = pass === 2 ? "#96877a" : "#857868";
      ctx.stroke();
    }
    if (pass === 2) continue;
    for (const [, width, ...points] of group) {
      trace(ctx, points, false);
      ctx.lineWidth = width / 10;
      ctx.strokeStyle = pass ? "#45423f" : "#383838";
      ctx.stroke();
    }
    ctx.setLineDash([4, 6]);
    for (const [, , ...points] of group) {
      trace(ctx, points, false);
      ctx.lineWidth = 0.26;
      ctx.strokeStyle = pass ? "rgba(230,222,200,.25)" : "rgba(240,232,210,.7)";
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  // Paint the lawns between the two halves of the avenues again.
  for (const [kind, ...points] of areas)
    if (kind < 2) {
      trace(ctx, points);
      ctx.fillStyle = FILL[kind];
      ctx.fill();
      ctx.lineWidth = 0.4;
      ctx.strokeStyle = "#a89c8b";
      ctx.stroke();
    }
  plaza(ctx);

  // The shapes themselves are drawn far away, so only their shadows land here.
  const away = HALF * 6;
  ctx.shadowColor = "rgba(8,6,10,.85)";
  ctx.shadowOffsetX = (away * size) / (HALF * 2);
  for (const blur of [5, 16]) {
    ctx.shadowBlur = (blur * size) / (HALF * 2);
    for (const [, , outline] of buildings) {
      ctx.beginPath();
      each(outline, (x, y, first) =>
        first ? ctx.moveTo(x - away, y) : ctx.lineTo(x - away, y),
      );
      ctx.fill();
    }
  }
  return el;
}

/** Pools of light under the lamps, and light that spills from doorways. */
export function drawLight(size, lamps) {
  const [el, ctx] = canvas(size);
  ctx.fillStyle = "#000";
  ctx.fillRect(-HALF, -HALF, HALF * 2, HALF * 2);
  ctx.globalCompositeOperation = "lighter";
  for (const [x, z, power] of lamps) {
    const r = 15 * power;
    const g = ctx.createRadialGradient(x, z, 0, x, z, r);
    g.addColorStop(0, "rgba(255,176,96,.62)");
    g.addColorStop(0.35, "rgba(255,150,70,.24)");
    g.addColorStop(1, "rgba(255,130,50,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, z - r, r * 2, r * 2);
  }
  const away = HALF * 6;
  ctx.shadowColor = "rgba(255,150,70,.5)";
  ctx.shadowOffsetX = (away * size) / (HALF * 2);
  ctx.shadowBlur = (12 * size) / (HALF * 2);
  for (const [style, , outline] of buildings) {
    if (style === 5) continue;
    ctx.beginPath();
    each(outline, (x, y, first) =>
      first ? ctx.moveTo(x - away, y) : ctx.lineTo(x - away, y),
    );
    ctx.fill();
  }
  return el;
}

/** Answers "is anything built here?" at one-metre steps. */
export function freeSpace() {
  const size = HALF * 2;
  const [, ctx] = canvas(size);
  ctx.fillStyle = ctx.strokeStyle = "#fff";
  ctx.lineWidth = 4;
  for (const [, , outline, ...courts] of buildings) {
    ctx.beginPath();
    for (const ring of [outline, ...courts]) {
      each(ring, (x, y, first) =>
        first ? ctx.moveTo(x, y) : ctx.lineTo(x, y),
      );
      ctx.closePath();
    }
    ctx.fill("evenodd");
    ctx.stroke();
  }
  for (const [kind, width, ...points] of roads) {
    trace(ctx, points, false);
    ctx.lineWidth = width / 10 + (kind === 2 ? 1 : 3);
    ctx.stroke();
  }
  for (const [kind, ...points] of areas)
    if (kind > 2) {
      trace(ctx, points);
      ctx.fill();
    }
  ctx.save();
  ctx.translate(DOME.x, DOME.z);
  ctx.rotate(-DOME.turn);
  ctx.fillRect(-60, -36, 120, 164);
  ctx.restore();
  // The avenue, the gates with the lodge, and the stairs.
  const strip = (from, to, left, right) => {
    ctx.beginPath();
    for (const [side, along] of [
      [left, from],
      [right, from],
      [right, to],
      [left, to],
    ])
      ctx.lineTo(...fromGate(side, along));
    ctx.fill();
  };
  strip(-66, 6, -30, 24);
  strip(0, 262, -11, 11);
  strip(141, 188, -14, 17);
  ctx.save();
  ctx.translate(STAIRS.x, STAIRS.z);
  ctx.rotate(-STAIRS.turn);
  ctx.fillRect(-STAIRS.wide / 2 - 2, -2, STAIRS.wide + 4, STAIRS.deep + 4);
  ctx.restore();
  ctx.lineWidth = 34;
  for (const [x0, z0, x1, z1] of SOLAR) {
    ctx.beginPath();
    ctx.moveTo(x0, z0);
    ctx.lineTo(x1, z1);
    ctx.stroke();
  }
  const { data } = ctx.getImageData(0, 0, size, size);
  return (x, z) => {
    const i = Math.floor(x + HALF);
    const j = Math.floor(z + HALF);
    if (i < 0 || j < 0 || i >= size || j >= size) return false;
    return data[(j * size + i) * 4] < 40;
  };
}
