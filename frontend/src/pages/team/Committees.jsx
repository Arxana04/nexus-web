import { useState } from "react";
import { SectionHead } from "../../components/PageHero.jsx";
import Constellation from "./Constellation.jsx";
import Portrait from "./Portrait.jsx";
import { code, committees } from "./committees.js";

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
          <Constellation active={active} onSelect={setActive} />
        </div>
      </div>
    </section>
  );
}
