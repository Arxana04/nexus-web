import { useEffect, useId, useRef } from "react";

/*
 * The orbit mark from the Nexus logo, without the lettering: two crossed
 * orbits fitted to the logo artwork, with three satellites travelling along
 * them and a faint link drawn between them. Motion stops for reduced motion.
 */

// Ellipses in the logo's pixel space: centre, semi-axes, rotation (degrees).
const ORBITS = [
  { cx: 1322.2, cy: 414.1, a: 483.5, b: 120, rot: 50.87, speed: 0.21 },
  { cx: 1268.3, cy: 485.5, a: 475.3, b: 144.4, rot: -41.18, speed: -0.17 },
];
// Where the logo's dots sit on those orbits (parameter angle) and their colour.
const SATS = [
  { orbit: 0, t: 2.419, r: 23, fill: "#3cc8ff" },
  { orbit: 0, t: 5.337, r: 21, fill: "#ffffff" },
  { orbit: 1, t: 3.126, r: 24, fill: "#3cc8ff" },
];

function point(o, t) {
  const th = (o.rot * Math.PI) / 180;
  const c = Math.cos(t);
  const s = Math.sin(t);
  return [
    o.cx + o.a * c * Math.cos(th) - o.b * s * Math.sin(th),
    o.cy + o.a * c * Math.sin(th) + o.b * s * Math.cos(th),
  ];
}

export default function NexusSymbol({ className, title, dotScale = 1 }) {
  const id = useId().replace(/:/g, "");
  const satRefs = useRef([]);
  const linkRef = useRef(null);

  useEffect(() => {
    const place = (time) => {
      const pts = SATS.map((s, i) => {
        const o = ORBITS[s.orbit];
        const p = point(o, s.t + time * o.speed);
        const el = satRefs.current[i];
        if (el) {
          el.setAttribute("cx", p[0].toFixed(1));
          el.setAttribute("cy", p[1].toFixed(1));
        }
        return p;
      });
      linkRef.current?.setAttribute(
        "points",
        [...pts, pts[0]].map((p) => p.map((v) => v.toFixed(1))).join(" "),
      );
    };
    place(0);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) return;
    let raf = 0;
    const t0 = performance.now();
    const loop = (now) => {
      place((now - t0) / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <svg
      className={className}
      viewBox="860 0 820 850"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : "true"}
      aria-label={title}
    >
      <defs>
        <linearGradient
          id={`${id}a`}
          gradientUnits="userSpaceOnUse"
          x1="1010"
          y1="40"
          x2="1640"
          y2="800"
        >
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#bfeaff" />
          <stop offset="1" stopColor="#ffffff" />
        </linearGradient>
        <linearGradient
          id={`${id}b`}
          gradientUnits="userSpaceOnUse"
          x1="900"
          y1="810"
          x2="1640"
          y2="170"
        >
          <stop offset="0" stopColor="#e9f7ff" />
          <stop offset="0.45" stopColor="#3cc8ff" />
          <stop offset="1" stopColor="#2f6bff" />
        </linearGradient>
      </defs>
      <polyline
        ref={linkRef}
        className="nx-sym-link"
        fill="none"
        stroke="#3cc8ff"
        strokeOpacity="0.35"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
        strokeDasharray="3 4"
      />
      {ORBITS.map((o, i) => (
        <ellipse
          key={i}
          cx={o.cx}
          cy={o.cy}
          rx={o.a}
          ry={o.b}
          transform={`rotate(${o.rot} ${o.cx} ${o.cy})`}
          fill="none"
          stroke={`url(#${id}${i ? "b" : "a"})`}
          strokeWidth="1.7"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {SATS.map((s, i) => (
        <circle
          key={i}
          ref={(el) => (satRefs.current[i] = el)}
          r={s.r * dotScale}
          fill={s.fill}
        />
      ))}
    </svg>
  );
}
