import { useRef, useState } from "react";
import "./team.css";
import JumpLink from "../../components/JumpLink.jsx";
import PageHero, { SectionHead } from "../../components/PageHero.jsx";
import { entriesOf } from "../../lib/content.js";
import { usePageContent } from "../../lib/usePageContent.js";
import satellite from "../home/assets/satellite.webp";
import EarthHorizon from "../home/components/EarthHorizon.jsx";
import Committees from "./Committees.jsx";

const initials = (name) =>
  name
    .split(/\s+/)
    .filter((_, i, words) => i === 0 || i === words.length - 1)
    .map((word) => [...word][0])
    .join("")
    .toUpperCase();

function Backdrop() {
  const host = useRef(null);
  const [earth, setEarth] = useState("loading");
  return (
    <div className="nx-team-sky" ref={host} aria-hidden="true">
      {earth === "failed" ? (
        <div className="nx-team-globe" />
      ) : (
        <EarthHorizon hostRef={host} limb={0.5} nightSide onStatus={setEarth} />
      )}
      <img className="nx-team-sat" src={satellite} alt="" />
    </div>
  );
}

function Portrait({ person }) {
  if (person.image)
    return <img src={person.image} alt={person.title} loading="lazy" />;
  return (
    <span className="nx-monogram" aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none">
        <ellipse cx="50" cy="50" rx="46" ry="17" />
        <circle cx="50" cy="50" r="30" />
      </svg>
      {initials(person.title)}
    </span>
  );
}

function Leader({ person, index }) {
  return (
    <li
      className="nx-leader"
      data-reveal
      style={{ "--d": (index % 4) * 80 + "ms" }}
    >
      <figure>
        <Portrait person={person} />
        <span className="nx-leader-n nx-mono" aria-hidden="true">
          NX-{String(index + 1).padStart(2, "0")}
        </span>
      </figure>
      <h3>{person.title}</h3>
      {person.role && <p>{person.role}</p>}
    </li>
  );
}

/** People who share a role are listed together, in the editor's order. */
function byRole(people) {
  const rows = new Map();
  for (const person of people) {
    const role = person.role ?? "Members";
    rows.set(role, [...(rows.get(role) ?? []), person]);
  }
  return [...rows];
}

function Crew({ people }) {
  return (
    <div className="nx-crew">
      {byRole(people).map(([role, members]) => (
        <div className="nx-crew-row" key={role} data-reveal>
          <h3>{role}</h3>
          <ul>
            {members.map((person) => (
              <li key={person.key}>
                <span className="nx-crew-face">
                  <Portrait person={person} />
                </span>
                {person.title}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export default function TeamPage() {
  const { content } = usePageContent("team");
  const people = entriesOf(content);
  const leaders = people.filter(({ group }) => group === "executive");
  const crew = ["core", "head", "member", undefined].flatMap((group) =>
    people.filter((person) => person.group === group),
  );

  return (
    <>
      <PageHero
        page="team"
        label="Crew manifest"
        title={content.title}
        description={content.description}
        readout={["On board", people.length + " people · 9 committees"]}
        backdrop={<Backdrop />}
      >
        <JumpLink className="nx-btn" to="leadership">
          See the crew <span aria-hidden="true">→</span>
        </JumpLink>
        <JumpLink className="nx-btn nx-btn-ghost" to="committees">
          Explore committees
        </JumpLink>
      </PageHero>

      {leaders.length > 0 && (
        <section
          className="nx-section nx-leaders"
          id="leadership"
          aria-labelledby="leaders-title"
        >
          <div className="nx-wrap">
            <SectionHead
              id="leaders-title"
              index="01"
              label="Executive committee"
              title="Leadership"
            >
              <p className="nx-lede" data-reveal>
                They set the direction, plan the year and answer when something
                needs deciding.
              </p>
            </SectionHead>
            <ul className="nx-leader-grid">
              {leaders.map((person, index) => (
                <Leader key={person.key} person={person} index={index} />
              ))}
            </ul>
          </div>
        </section>
      )}

      {crew.length > 0 && (
        <section
          className="nx-section nx-crew-section"
          id={leaders.length ? "crew" : "leadership"}
          aria-labelledby="crew-title"
        >
          <div className="nx-wrap">
            <SectionHead
              id="crew-title"
              index="02"
              label="Core committee and team heads"
              title="The crew"
            >
              <p className="nx-lede" data-reveal>
                Every team has someone to ask. Find the one that matches your
                question.
              </p>
            </SectionHead>
            <Crew people={crew} />
          </div>
        </section>
      )}

      <Committees />
    </>
  );
}
