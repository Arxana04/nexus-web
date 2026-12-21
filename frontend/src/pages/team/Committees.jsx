import { useEffect, useRef, useState } from "react";
import { SectionHead } from "../../components/PageHero.jsx";
import { OrbitalGuides } from "./OrbitalGuides.jsx";
import "./committees.css";
// Label anchors in the same 420 × 360 coordinates as the fixed star map.
const teams = [
  {
    name: "Projects and Research Team",
    x: 243,
    y: 195,
    callout: [98, 178],
    description:
      "Members turn questions about space and technology into experiments, build prototypes and share their findings with the club.",
  },
  {
    name: "Social Media Team",
    x: 204,
    y: 140,
    callout: [104, 89],
    description:
      "The team shares project updates, event highlights and stories from the people behind NEXUS on the club’s social channels.",
  },
  {
    name: "Marketing Team",
    x: 313,
    y: 137,
    callout: [170, 80],
    description:
      "Members plan campus campaigns and reach out to students who might enjoy an upcoming workshop, talk or observing night.",
  },
  {
    name: "Finance and Registrations Team",
    x: 320,
    y: 80,
    callout: [183, 52],
    description:
      "The team prepares event budgets, tracks expenses and manages participant registrations and check-in lists.",
  },
  {
    name: "Logistics Team",
    x: 343,
    y: 39,
    callout: [215, 26],
    description:
      "Members arrange venues and equipment, set up activity spaces and make sure each team has what it needs on event day.",
  },
  {
    name: "Graphic Design Team",
    x: 371,
    y: 318,
    callout: [242, 326],
    description:
      "Designers create posters, social graphics and illustrations that explain space science and give NEXUS events a visual identity.",
  },
  {
    name: "Sponsorships and Curations Team",
    x: 191,
    y: 265,
    callout: [80, 219],
    description:
      "Members connect with potential sponsors and help select speakers, topics and collaborations for club programmes.",
  },
  {
    name: "Web Development Team",
    x: 126,
    y: 301,
    callout: [85, 237],
    description:
      "Developers build and maintain the NEXUS website, from interactive visualisations to event pages that work across devices.",
  },
  {
    name: "Events Team 26–27",
    x: 50,
    y: 306,
    callout: [125, 229],
    description:
      "The 2026–27 team plans workshops, talks and stargazing sessions, coordinates volunteers and guides participants through each activity.",
  },
];

// Each connection follows the original path, including its two intermediate points.
const links = [
  [8, 7],
  [7, 6],
  [6, 0],
  [0, 2],
  [2, 3],
  [3, 4, { x: 330, y: 60 }],
  [1, 0],
  [0, 5, { x: 303, y: 250 }],
].map(([a, b, bend]) => ({
  a,
  b,
  bend,
  points: [teams[a], bend, teams[b]]
    .filter(Boolean)
    .map(({ x, y }) => x + "," + y)
    .join(" "),
}));
const number = (i) => String(i + 1).padStart(2, "0");
const label = (team) => team.name.replace(" Team", "");
function classification(team) {
  const subject = label(team)
    .split(" and ")[0]
    .replace("Projects", "Research")
    .replace(" 26–27", "");
  return subject.toUpperCase() + " NODE";
}

function Network({ active }) {
  const adjacent = links.filter(({ a, b }) => a === active || b === active);
  return (
    <>
      <g stroke="#74caff" strokeWidth="1.4" opacity=".67">
        {links.map(({ a, b, points, bend }) => (
          <g key={a + "-" + b}>
            <polyline points={points} />
            {bend && <circle cx={bend.x} cy={bend.y} r="1.8" fill="white" />}
          </g>
        ))}
      </g>
      <g key={active} className="node-transmissions">
        {adjacent.map(({ a, b, points }, i) => {
          const destination = teams[a === active ? b : a];
          const route =
            a === active ? points : points.split(" ").reverse().join(" ");
          return (
            <g key={points}>
              <g className={i === 0 ? "node-repeat" : undefined}>
                {[18, 9, 2].map((length, index) => (
                  <polyline
                    key={length}
                    points={route}
                    pathLength="100"
                    strokeDasharray={length + " 120"}
                    strokeWidth={index === 2 ? 3 : 2}
                    opacity={[0.24, 0.54, 1][index]}
                    strokeLinecap="round"
                    className="node-packet"
                  />
                ))}
              </g>
              <circle
                className="node-echo"
                cx={destination.x}
                cy={destination.y}
                r="7"
              />
            </g>
          );
        })}
      </g>
    </>
  );
}

function Target({ team, index }) {
  const {
    x,
    y,
    callout: [tx, ty],
  } = team;
  // Approach the nearest label edge from outside the reticle.
  const side = Math.sign(tx - x);
  const step = Math.sign(ty - y);
  const above = Math.abs(tx - x) < 90;
  const end = above ? tx : tx - side * 62;
  const endY = above ? ty - step * 24 : ty;
  const leader = above
    ? `M${x} ${y + step * 34} V${endY - step * 12} L${end} ${endY}`
    : `M${x + side * 29} ${y + step * 18} L${x + side * 43} ${ty} H${end}`;
  return (
    <>
      <g transform={`translate(${x} ${y})`}>
        <g className="node-lock">
          <circle className="lock-inner" r="25" />
          <g className="lock-outer">
            <circle r="32" strokeDasharray="3 4" />
            {Array.from({ length: 12 }, (_, i) => (
              <path key={i} transform={`rotate(${30 * i})`} d="M0 -30V-34" />
            ))}
          </g>
          <path d="M-40 0H-27M27 0H40M0 -40V-27M0 27V40" opacity=".65" />
          <path
            className="lock-brackets"
            d="M-28 -18V-28H-18M18 -28H28V-18M28 18V28H18M-18 28H-28V18"
          />
        </g>
      </g>
      <g className="node-annotation">
        <path d={leader} stroke="currentColor" opacity=".65" />
        <circle cx={end} cy={endY} r="2" fill="currentColor" />
        <g transform={`translate(${tx} ${ty})`}>
          <text y="-12">NX-{number(index)}</text>
          <text className="node-class" y="2">
            {classification(team)}
          </text>
          <text className="node-status" y="16">
            TARGET LOCKED
          </text>
        </g>
      </g>
    </>
  );
}

function Constellation({ active, controls }) {
  return (
    <div className="team-sky">
      <OrbitalGuides target={teams[active]} />
      <div className="node-field" role="group" aria-label="Committee stars">
        <svg
          className="team-stars"
          viewBox="0 0 420 360"
          fill="none"
          aria-hidden="true"
        >
          <Network active={active} />
          {teams.map(({ name, x, y }, i) => (
            <g key={name} transform={`translate(${x} ${y})`}>
              <circle
                className="target-afterglow"
                r="25"
                stroke="currentColor"
                opacity={active === i ? 0.3 : 0}
              />
              <g className={active === i ? "sky-star is-active" : "sky-star"}>
                <circle r="4" />
                <path d="M0 -17L2 -2 14 0 2 2 0 17 -2 2 -14 0 -2 -2Z" />
              </g>
              {active !== i && (
                <text
                  className="star-index"
                  x={i === 3 ? -25 : 23}
                  y={[6, -12, 16, 5, -8, -7, 8, 9, -12][i]}
                >
                  {number(i)}
                </text>
              )}
            </g>
          ))}
          <Target key={active} team={teams[active]} index={active} />
        </svg>
        {teams.map((team, i) => (
          <button
            key={team.name}
            type="button"
            className="star-control"
            aria-label={`NX-${number(i)} ${label(team)}`}
            style={{
              left: (team.x / 420) * 100 + "%",
              top: (team.y / 360) * 100 + "%",
            }}
            {...controls(i)}
          />
        ))}
      </div>
    </div>
  );
}

function Spectrum() {
  return (
    <svg
      aria-hidden="true"
      className="node-spectrum"
      viewBox="0 0 240 26"
      preserveAspectRatio="none"
    >
      <path
        d="M0 5H240M0 13H240M0 21H240"
        opacity=".18"
        strokeDasharray="2 4"
      />
      <path
        id="nx-link-wave"
        d="M0 13H23l4 -3 4 6 4 -3h16l4 -6 4 12 5 -6h14l5 -10 5 20 4 -15 4 9 4 -4h21l4 -4 4 8 4 -4h26l4 -5 4 10 4 -5h18l5 -9 4 18 4 -12 5 3H240"
        pathLength="100"
        strokeOpacity=".6"
      />
      <use
        href="#nx-link-wave"
        className="wave-marker"
        strokeDasharray="5 95"
        strokeWidth="2"
      />
    </svg>
  );
}
export default function Committees() {
  const [selected, setSelected] = useState(0);
  const [preview, setPreview] = useState(null);
  const active = preview ?? selected;
  const section = useRef(null);
  // Looping lines only move while the map is on screen.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      section.current?.toggleAttribute("data-live", entry.isIntersecting),
    );
    observer.observe(section.current);
    return () => observer.disconnect();
  }, []);

  const team = teams[active];
  function controls(index) {
    return {
      "aria-controls": "team-details",
      "aria-pressed": selected === index,
      onPointerEnter: (event) => {
        if (event.pointerType === "mouse") setPreview(index);
      },
      onPointerLeave: () => setPreview(null),
      onFocus: (event) => {
        if (event.currentTarget.matches(":focus-visible")) setPreview(index);
      },
      onBlur: () => setPreview(null),
      onClick: () => {
        setPreview(null);
        setSelected(index);
      },
    };
  }
  return (
    <section
      className="nx-section committees"
      id="committees"
      aria-labelledby="committees-title"
      ref={section}
    >
      <div className="nx-wrap">
        <SectionHead
          id="committees-title"
          index="03"
          label="Nine teams, one orbit"
          title="Committees"
        >
          <p className="nx-lede" data-reveal>
            Pick a star, or a name from the list, to see what that team does.
          </p>
        </SectionHead>
        <div className="team-layout">
          <div className="team-track">
            <span
              className="team-cursor"
              aria-hidden="true"
              style={{ top: ((active + 0.5) / teams.length) * 100 + "%" }}
            />
            <span
              key={active}
              className="track-transmission"
              aria-hidden="true"
            />
            <ol className="team-list">
              {teams.map(({ name }, index) => {
                const number = index + 1;
                return (
                  <li key={name}>
                    <button
                      type="button"
                      {...controls(index)}
                      className={active === index ? "is-lit" : undefined}
                    >
                      <span className="team-dot" aria-hidden="true" />
                      <span className="team-number" aria-hidden="true">
                        {String(number).padStart(2, "0")}
                      </span>
                      <span>
                        {name.replace(" Team", "").replace(" and ", " & ")}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
          <Constellation active={active} controls={controls} />

          <aside
            className="team-details"
            id="team-details"
            aria-live="polite"
            aria-atomic="true"
          >
            <div key={active} className="node-readout">
              <small>
                NX // NODE {number(active)} <span aria-hidden="true">[+]</span>
              </small>
              {/* Share a grid cell so longer descriptions never move the panel. */}
              <div className="node-copy">
                {teams.map((entry, i) => (
                  <div key={entry.name} aria-hidden={i !== active}>
                    <h3>{label(entry)}</h3>
                    <p>{entry.description}</p>
                  </div>
                ))}
              </div>
              <div className="node-meta" aria-hidden="true">
                <span>{classification(team)}</span>
                <span>
                  {number(active)} / {number(teams.length - 1)}
                </span>
              </div>
              <Spectrum />
              <div className="node-meta" aria-hidden="true">
                <span>Constellation link</span>
                <span>{active === selected ? "Node selected" : "Preview"}</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
