import { Instruments } from "./team/decorations/Instruments.jsx";
import { useRef, useState } from "react";
import "@fontsource/chakra-petch/latin-600.css";
import EarthHorizon from "./home/components/EarthHorizon.jsx";
import satellite from "./home/assets/satellite.webp";
import { fallbackContent } from "../lib/content.js";
import Committees from "./team/Committees.jsx";
import Roster from "./team/Roster.jsx";
import "./team/intro.css";
import { teamRows } from "./team/members.js";
import { PageBody, usePageContent } from "../components/ContentPage.jsx";

export default function Team() {
  const [earth, setEarth] = useState("loading");
  const hero = useRef(null);
  const content = usePageContent("team");
  if (!content) return <p className="page-status">Loading…</p>;
  const rows = teamRows(
    content.items.map((text, i) => ({ text, photo: content.images?.[i] })),
  );
  const extra = rows.filter((row) => !row.role);
  const photos = new Map(
    rows.filter((row) => row.role).map((row) => [row.text.trim(), row.photo]),
  );
  return (
    <>
      <PageBody
        page="team"
        content={{
          ...content,
          items: extra.map((row) => row.text),
          images: extra.map((row) => row.photo),
        }}
      >
        <div className="personnel-hero" ref={hero}>
          <Instruments variant="hero" />
          <div className="team-orbit" aria-hidden="true">
            {earth !== "ready" && <div className="team-globe-fallback" />}
            <EarthHorizon
              hostRef={hero}
              limb={0.46}
              nightSide
              onStatus={setEarth}
            />
          </div>
          <img className="team-satellite" src={satellite} alt="" />
          <div className="personnel-text">
            <span>Nexus Space-Tech Club</span>
            <h1>
              {content.title === "Team" ? (
                <>
                  Meet the <strong>Team</strong>
                </>
              ) : (
                content.title
              )}
            </h1>
            <p>
              {content.description === fallbackContent.team.description
                ? "The minds behind Nexus — a collective of innovators, builders and explorers."
                : content.description}
            </p>
          </div>
        </div>
      </PageBody>
      <Roster photos={photos} />
      <Committees />
    </>
  );
}
