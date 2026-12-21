import { useState } from "react";
import { SectionHead } from "../../components/PageHero.jsx";
import Portrait from "./Portrait.jsx";
import { committees, links } from "./committees.js";

const code = (i) => "NX-" + String(i + 1).padStart(2, "0");

/** The committees drawn as one constellation. The list does the same job. */
function StarMap({ active, onSelect }) {
  const { x, y, name } = committees[active];
  // Keep the name inside the map when its star is near an edge.
  const anchor = x > 330 ? "end" : x < 90 ? "start" : "middle";
  return (
    <div className="nx-map" aria-hidden="true" data-reveal>
      <p className="nx-map-head nx-mono">
        <span>Constellation</span>
        {code(active)} / {String(committees.length).padStart(2, "0")}
      </p>
      <svg viewBox="0 0 420 360" fill="none">
        <g className="nx-map-grid">
          <circle cx="210" cy="180" r="60" />
          <circle cx="210" cy="180" r="115" />
          <circle cx="210" cy="180" r="170" />
          <path d="M210 4V356M34 180H386" />
        </g>
        {links.map(([a, b]) => (
          <line
            key={a + "-" + b}
            className={
              a === active || b === active ? "nx-map-link is-on" : "nx-map-link"
            }
            x1={committees[a].x}
            y1={committees[a].y}
            x2={committees[b].x}
            y2={committees[b].y}
          />
        ))}
        {committees.map((team, i) => (
          <g
            key={team.name}
            className={i === active ? "nx-map-star is-on" : "nx-map-star"}
            transform={`translate(${team.x} ${team.y})`}
            onClick={() => onSelect(i)}
          >
            <circle className="nx-map-hit" r="20" />
            <circle className="nx-map-ring" r="13" />
            <circle className="nx-map-dot" r="3.5" />
          </g>
        ))}
        <text
          key={active}
          x={anchor === "end" ? x + 14 : anchor === "start" ? x - 14 : x}
          y={y + 34}
          textAnchor={anchor}
        >
          {name}
        </text>
      </svg>
    </div>
  );
}

function Row({ team, index, heads, open, onSelect }) {
  const id = "committee-" + (index + 1);
  return (
    <li className={open ? "nx-team-row is-open" : "nx-team-row"}>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={onSelect}
        >
          <span className="nx-team-no nx-mono">{code(index)}</span>
          {team.name}
          <span className="nx-team-sign" aria-hidden="true" />
        </button>
      </h3>
      <div className="nx-team-more" id={id} inert={open ? undefined : ""}>
        <div>
          <p>{team.description}</p>
          {heads.length > 0 && (
            <ul aria-label={team.name + " heads"}>
              {heads.map((person) => (
                <li key={person.key}>
                  <span className="nx-crew-face">
                    <Portrait person={person} />
                  </span>
                  {person.title}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </li>
  );
}

export default function Committees({ index, people }) {
  const [active, setActive] = useState(0);
  const heads = people.filter(({ group }) => group === "head");
  return (
    <section
      className="nx-section nx-committees"
      id="committees"
      aria-labelledby="committees-title"
    >
      <div className="nx-wrap">
        <SectionHead
          id="committees-title"
          index={index}
          label="Nine teams, one orbit"
          title="Committees"
        >
          <p className="nx-lede" data-reveal>
            Choose a committee to see what it does and who leads it.
          </p>
        </SectionHead>
        <div className="nx-team-split">
          <ol className="nx-team-list">
            {committees.map((team, i) => (
              <Row
                key={team.name}
                team={team}
                index={i}
                heads={heads.filter(({ role }) => team.heads.test(role ?? ""))}
                open={i === active}
                onSelect={() => setActive(i)}
              />
            ))}
          </ol>
          <StarMap active={active} onSelect={setActive} />
        </div>
      </div>
    </section>
  );
}
