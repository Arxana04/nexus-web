import { useEffect, useRef } from "react";
import { GuideRings } from "../OrbitalGuides.jsx";
import "./decorations.css";

function Layer({ children, variant }) {
  const ref = useRef(null);
  useEffect(() => {
    const layer = ref.current;
    const observer = new IntersectionObserver(([entry]) =>
      layer.classList.toggle("in-view", entry.isIntersecting),
    );
    observer.observe(layer);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={"nx-instruments instruments-" + variant}
    >
      {children}
    </div>
  );
}

const tracks = [
  "M-60 1040C-190 670 1210 350 926 70S-180 660 90 904Q340 1120 650 960",
  "M80 -20C-260 220 1090 650 975 910Q940 990 505 1030",
  "M1040 90Q930 395 440 520T-40 850",
];
export function Trajectories() {
  return (
    <Layer variant="paths">
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="none">
        {tracks.map((d, i) => (
          <g key={d}>
            <path
              d={d}
              opacity=".14"
              strokeDasharray={i === 2 ? "4 8" : undefined}
            />
            <path
              className="nx-tracer"
              d={d}
              pathLength="100"
              strokeDasharray=".08 99.92"
              strokeLinecap="round"
              strokeWidth="3"
              style={{
                "--period": [53, 39, 32][i] + "s",
                animationDelay: -(i + 1) * 9 + "s",
              }}
            />
          </g>
        ))}
      </svg>
    </Layer>
  );
}

function Radar() {
  return (
    <svg className="nx-radar" viewBox="0 0 680 680">
      <GuideRings />
      <circle
        cx="340"
        cy="340"
        r="190"
        strokeDasharray="1 9"
        strokeWidth="10"
      />
      <circle cx="340" cy="340" r="108" />
      <path d="M340 66V614M66 340H614M204 104L476 576" />
      <g className="nx-sweep">
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            d="M340 340V60A280 280 0 0 1 355 60Z"
            transform={`rotate(${i * 3} 340 340)`}
            fill="currentColor"
            stroke="none"
            opacity={i / 18}
          />
        ))}
        <path d="M340 340L505 113" strokeWidth="3" />
      </g>
      <g fill="currentColor">
        <circle cx="340" cy="340" r="5" />
        <circle cx="456" cy="214" r="6" />
        <circle cx="224" cy="408" r="4" />
      </g>
      <text x="359" y="104">
        000°
      </text>
      <text x="564" y="322">
        090°
      </text>
    </svg>
  );
}

function Satellite() {
  return (
    <svg className="nx-blueprint" viewBox="0 0 360 175">
      {[0, 1].map((i) => (
        <g key={i} transform={i ? "translate(360 0) scale(-1 1)" : undefined}>
          <path d="M10 68H127V117H10ZM49 68V117M88 68V117M10 92H127M127 90H155V96H127M10 58V41M127 58V41M10 48H127M6 52L14 44M123 52L131 44" />
          <path
            d="M16 72V113M55 72V113M94 72V113"
            strokeWidth="5"
            strokeDasharray="1 3"
          />
        </g>
      ))}
      <path d="M155 60H205V124H155ZM155 70H205M155 114H205M155 70L205 114M205 70L155 114M168 124L162 144H198L192 124ZM180 60V42M150 20Q180 67 210 20ZM150 20L180 9L210 20M180 9V40M198 33L225 10H296M98 108L142 152H153M181 144L203 162H266" />
      <circle cx="180" cy="92" r="14" />
      <circle cx="180" cy="92" r="9" />
      <text x="230" y="26">
        ANT / KU
      </text>
      <text x="14" y="139">
        SOLAR ARRAY
      </text>
      <text x="214" y="156">
        BUS / A
      </text>
    </svg>
  );
}
function Planet() {
  return (
    <svg className="nx-planet" viewBox="-200 -200 400 400">
      <circle r="150" />
      {[35, 75, 108, 135].map((r) => (
        <ellipse key={r} rx={r} ry="150" />
      ))}
      {[-120, -80, -40, 0, 40, 80, 120].map((y) => (
        <ellipse key={y} cy={y} rx={Math.sqrt(22500 - y * y)} ry="12" />
      ))}
      <ellipse rx="205" ry="64" transform="rotate(-28)" strokeDasharray="4 4" />
    </svg>
  );
}
function Signal() {
  const wave =
    "M0 26H30L35 20L40 31L46 10L52 43L58 3L63 48L69 16L73 32L80 23L86 26H153";
  return (
    <svg className="nx-signal" viewBox="0 0 160 72">
      <path d="M0 5H155M0 47H155" strokeDasharray="1 5" />
      <path d={wave} />
      <path
        className="nx-tracer"
        d={wave}
        pathLength="100"
        strokeDasharray="12 88"
      />
      <text x="0" y="68">
        NX // TELEMETRY
      </text>
    </svg>
  );
}
const sections = {
  command: "01 // COMMAND",
  executive: "02 // EXECUTIVE",
  core: "03 // CORE",
  heads: "04 // TEAM HEADS",
  network: "05 // COMMITTEES",
};
function Boundary({ variant }) {
  return (
    <>
      <svg
        className="nx-boundary"
        viewBox="0 0 1000 32"
        preserveAspectRatio="none"
      >
        <path d="M0 30L26 4H160L170 14H306L318 2H730M902 2H967L978 13H997" />
        <path d="M176 20H286M658 9H732M920 8H966" strokeDasharray="2 5" />
        <circle
          className="nx-junction"
          cx="306"
          cy="14"
          r="2.3"
          fill="currentColor"
        />
        <path d="M988 21H1000M994 15V27M401 2V8M407 2V5M413 2V5M419 2V8" />
      </svg>
      <span className="nx-index">{sections[variant]}</span>
    </>
  );
}
export function Instruments({ variant }) {
  if (variant === "hero")
    return (
      <Layer variant="hero">
        <span className="nx-fix">⌖ 26.8432° N 75.5649° E</span>
        <i className="nx-scale" />
      </Layer>
    );
  return (
    <Layer variant={variant}>
      <Boundary variant={variant} />
      {variant === "command" && (
        <>
          <Radar />
          <Satellite />
          <Signal />
        </>
      )}
      {variant === "executive" && (
        <>
          <Satellite />
          <span className="nx-note">⊕ ORBIT / 26°</span>
        </>
      )}
      {variant === "core" && (
        <>
          <Planet />
          <Signal />
        </>
      )}
      {variant === "heads" && (
        <>
          <span className="nx-bits">
            01
            <i />
            01101 1100
            <i />1
          </span>
          <span className="nx-note">＋ NETWORK NODE / 009</span>
        </>
      )}
      {variant === "network" && (
        <svg
          className="nx-link-guide"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <path d="M78 0Q64 16 52 53" strokeDasharray="3 7" />
        </svg>
      )}
    </Layer>
  );
}
