import { Link } from "react-router-dom";
import "./about.css";
import PageHero, { SectionHead } from "../../components/PageHero.jsx";
import { usePageContent } from "../../lib/usePageContent.js";
import himalayas from "../home/assets/eo/himalayas.webp";
import sherlock from "../home/assets/events/sherlock.webp";
import { clubFile, tracks } from "../home/data.js";

const log = [
  ["Dec 2020", "Nexus is established in the CSE department"],
  ["Aug 2026", "Into the Upside Down, our treasure hunt, takes over AB1"],
  ["Oct 2026", "TechIdeate ’26 × Nexus: two events over two days"],
];

export default function AboutPage() {
  const { content } = usePageContent("about");
  return (
    <>
      <PageHero
        page="about"
        label="Satellite & space-tech chapter"
        title={content.title}
        description={content.description}
        readout={["Established", "December 2020"]}
        photo={himalayas}
        credit="The Himalayas from orbit · NASA · ISS Expedition 74"
      >
        <Link className="nx-btn" to="/contact">
          Join Nexus <span aria-hidden="true">→</span>
        </Link>
        <Link className="nx-btn nx-btn-ghost" to="/team">
          Meet the team
        </Link>
      </PageHero>

      {content.items.length > 0 && (
        <section className="nx-section" aria-labelledby="do-title">
          <div className="nx-wrap">
            <SectionHead
              id="do-title"
              index="01"
              label="What we do"
              title="Look up, then build"
            />
            <ol className="nx-do">
              {content.items.map((item, i) => (
                <li key={i} data-reveal>
                  <span className="nx-mono" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <p>{item}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      <section className="nx-section nx-areas" aria-labelledby="areas-title">
        <div className="nx-wrap">
          <SectionHead
            id="areas-title"
            index="02"
            label="Research tracks"
            title="Six ways in"
          >
            <p className="nx-lede" data-reveal>
              You do not need to know any of this on day one. Pick the area that
              makes you curious.
            </p>
          </SectionHead>
          <ul className="nx-areas-grid">
            {tracks.map((track, i) => (
              <li
                key={track.title}
                data-reveal
                style={{ "--d": (i % 3) * 90 + "ms" }}
              >
                <h3>{track.title}</h3>
                <p>{track.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="nx-paper" aria-labelledby="record-title">
        <div className="nx-wrap">
          <div className="nx-paper-top nx-mono">
            <span>Club record</span>
            <span>Department of Computer Science &amp; Engineering</span>
            <span>MUJ</span>
          </div>
          <h2 className="nx-masthead" id="record-title">
            For the record
          </h2>
          <div className="nx-record">
            <figure className="nx-halftone" data-reveal>
              <img
                src={sherlock}
                alt="Poster for Sherlock Holmes: A Tech Mystery, a Nexus event"
                width="360"
                height="540"
                loading="lazy"
              />
            </figure>
            <dl>
              {clubFile.map(([term, value]) => (
                <div key={term}>
                  <dt className="nx-mono">{term}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <ol>
              {log.map(([date, text]) => (
                <li key={date}>
                  <span className="nx-mono">{date}</span>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </>
  );
}
