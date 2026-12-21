import { Instruments } from "./decorations/Instruments.jsx";
import { useState } from "react";
import { OrbitalGuides } from "./OrbitalGuides.jsx";
import "./committees.css";
const teams = [
  {
    name: "Projects and Research Team",
    x: 243,
    y: 195,
    description:
      "Members turn questions about space and technology into experiments, build prototypes and share their findings with the club.",
  },
  {
    name: "Social Media Team",
    x: 204,
    y: 140,
    description:
      "The team shares project updates, event highlights and stories from the people behind NEXUS on the club’s social channels.",
  },
  {
    name: "Marketing Team",
    x: 313,
    y: 137,
    description:
      "Members plan campus campaigns and reach out to students who might enjoy an upcoming workshop, talk or observing night.",
  },
  {
    name: "Finance and Registrations Team",
    x: 320,
    y: 80,
    description:
      "The team prepares event budgets, tracks expenses and manages participant registrations and check-in lists.",
  },
  {
    name: "Logistics Team",
    x: 343,
    y: 39,
    description:
      "Members arrange venues and equipment, set up activity spaces and make sure each team has what it needs on event day.",
  },
  {
    name: "Graphic Design Team",
    x: 371,
    y: 318,
    description:
      "Designers create posters, social graphics and illustrations that explain space science and give NEXUS events a visual identity.",
  },
  {
    name: "Sponsorships and Curations Team",
    x: 191,
    y: 265,
    description:
      "Members connect with potential sponsors and help select speakers, topics and collaborations for club programmes.",
  },
  {
    name: "Web Development Team",
    x: 126,
    y: 301,
    description:
      "Developers build and maintain the NEXUS website, from interactive visualisations to event pages that work across devices.",
  },
  {
    name: "Events Team 26–27",
    x: 50,
    y: 306,
    description:
      "The 2026–27 team plans workshops, talks and stargazing sessions, coordinates volunteers and guides participants through each activity.",
  },
];

function Constellation({ active }) {
  return (
    <div className="team-sky" aria-hidden="true">
      <OrbitalGuides />
      <svg className="team-stars" viewBox="0 0 420 360" fill="none">
        <path
          d="M50 306L126 301 191 265 243 195 313 137 320 80 330 60 343 39M204 140L243 195 303 250 371 318"
          stroke="#74caff"
          strokeWidth="1.4"
          strokeOpacity=".78"
        />
        <g fill="#e5edff">
          <circle cx="330" cy="60" r="2" />
          <circle cx="303" cy="250" r="2" />
        </g>
        {teams.map(({ name, x, y }, index) => (
          <g key={name} transform={`translate(${x} ${y})`}>
            <g className={active === index ? "sky-star is-active" : "sky-star"}>
              <circle r="4" />
              <path d="M0 -17L2 -2 14 0 2 2 0 17 -2 2 -14 0 -2 -2Z" />
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function Committees() {
  const [selected, setSelected] = useState(0);
  const [preview, setPreview] = useState(null);
  const active = preview ?? selected;

  const team = teams[active];
  return (
    <section className="committees panel" id="committees">
      <Instruments variant="network" />
      <h2>The Committees</h2>
      <div className="team-layout">
        <div className="team-track">
          <span
            className="team-cursor"
            aria-hidden="true"
            style={{ top: ((active + 0.5) / teams.length) * 100 + "%" }}
          />
          <ol className="team-list" onPointerLeave={() => setPreview(null)}>
            {teams.map(({ name }, index) => {
              const number = index + 1;
              return (
                <li key={name}>
                  <button
                    type="button"
                    aria-controls="team-details"
                    aria-pressed={selected === index}
                    className={active === index ? "is-lit" : undefined}
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse") setPreview(index);
                    }}
                    onFocus={(event) => {
                      if (event.currentTarget.matches(":focus-visible"))
                        setPreview(index);
                    }}
                    onBlur={() => setPreview(null)}
                    onClick={() => setSelected(index)}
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
        <Constellation active={active} />

        <aside className="team-details" id="team-details" aria-live="polite">
          <small>Committee / {String(active + 1).padStart(2, "0")}</small>
          <h3>{team.name.replace(" Team", "")}</h3>
          <p>{team.description}</p>
        </aside>
      </div>
    </section>
  );
}
