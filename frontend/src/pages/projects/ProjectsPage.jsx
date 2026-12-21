import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "../home/home.css";
import "./projects.css";
import { imageUrl } from "../../lib/api.js";
import { fallbackContent, getPageContent } from "../../lib/content.js";
import HomeHeader from "../home/components/HomeHeader.jsx";
import Starfield from "../home/components/Starfield.jsx";
import Wordmark from "../home/components/Wordmark.jsx";
import { IstClock, Scramble } from "../home/components/fx.jsx";
import { MUJ, links, pages } from "../home/data.js";
import marcoCubesats from "../home/assets/orbit/marco-cubesats.webp";
import dsnMadridNight from "../home/assets/orbit/dsn-madrid-night.webp";
import solarArray from "../home/assets/orbit/solar-array.webp";
import artemisLaunch from "../home/assets/orbit/artemis-launch.webp";
import cosmicCliffs from "../home/assets/orbit/cosmic-cliffs.webp";
import cleanroom from "../home/assets/orbit/cleanroom.webp";

const pad = (i) => String(i + 1).padStart(2, "0");

const CATEGORY_IMAGES = {
  cubesat: marcoCubesats,
  propulsion: artemisLaunch,
  ground: dsnMadridNight,
  rovers: cosmicCliffs,
  software: cleanroom,
};

const FALLBACK_IMAGES = [
  marcoCubesats,
  artemisLaunch,
  dsnMadridNight,
  cleanroom,
  solarArray,
  cosmicCliffs,
];

const PIPELINE = [
  {
    n: "01",
    title: "Mission Brief",
    text: "Define the objective, constraints, payload mass or software scope, and the crew owning each subsystem.",
  },
  {
    n: "02",
    title: "Design & Simulation",
    text: "CAD, schematics, flight trajectories, and architecture reviews run openly before cutting hardware.",
  },
  {
    n: "03",
    title: "Bench & Field Test",
    text: "Subsystem bring-up, RF link checks, sensor calibration, and dry runs inside the campus lab.",
  },
  {
    n: "04",
    title: "Launch & Open Log",
    text: "Fly, track, or deploy the build — then publish telemetry, lessons learned, and code for the next cohort.",
  },
];

function normalizeProject(item, index) {
  if (item && typeof item === "object") {
    const category = String(item.category || "").toLowerCase();
    const fallbackImg =
      CATEGORY_IMAGES[category] ||
      FALLBACK_IMAGES[index % FALLBACK_IMAGES.length];
    return {
      id: item.id || `nx-${pad(index)}`,
      code: item.code || `NX-${pad(index)}`,
      category,
      title: item.title || `Project ${index + 1}`,
      subtitle: item.subtitle || "",
      summary: item.summary || item.description || "",
      status: item.status || "",
      meta: item.meta || "",
      link: item.link || item.url || "",
      linkLabel: item.linkLabel || "View repository",
      featured: Boolean(item.featured),
      specs: Array.isArray(item.specs) ? item.specs : [],
      fallbackImg,
    };
  }

  const text = String(item ?? "").trim();
  const parts = text.split(/\s+[—-]\s+/);
  return {
    id: `nx-${pad(index)}`,
    code: `NX-${pad(index)}`,
    category: "",
    title: parts.length >= 2 ? parts[0] : text || `Project ${index + 1}`,
    subtitle: "",
    summary: parts.length >= 2 ? parts.slice(1).join(" — ") : "",
    status: "",
    meta: "",
    link: "",
    linkLabel: "View project",
    featured: false,
    specs: [],
    fallbackImg: FALLBACK_IMAGES[index % FALLBACK_IMAGES.length],
  };
}

function ProjectsFooter() {
  return (
    <footer className="nx-footer">
      <div className="nx-wrap">
        <div className="nx-footer-cols">
          <div>
            <p className="nx-footer-h nx-mono">Explore</p>
            <ul>
              {pages.map((p) => (
                <li key={p.to}>
                  <Link to={p.to}>{p.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="nx-footer-h nx-mono">Connect</p>
            <ul>
              <li>
                <a href={links.instagram} target="_blank" rel="noreferrer">
                  Instagram
                </a>
              </li>
              <li>
                <a href={links.linkedin} target="_blank" rel="noreferrer">
                  LinkedIn
                </a>
              </li>
              <li>
                <a href={links.discord} target="_blank" rel="noreferrer">
                  Discord
                </a>
              </li>
            </ul>
          </div>
          <div>
            <p className="nx-footer-h nx-mono">Base</p>
            <address>
              Department of Computer Science &amp; Engineering
              <br />
              Manipal University Jaipur
              <br />
              Rajasthan, India
            </address>
          </div>
          <div className="nx-footer-clock">
            <p className="nx-footer-h nx-mono">Mission clock · IST</p>
            <IstClock className="nx-footer-time" />
          </div>
        </div>
        <Wordmark className="nx-foot-wm" />
        <div className="nx-footer-base nx-mono">
          <span>© 2026 Nexus · Manipal University Jaipur</span>
          <span>
            Imagery from NASA, ESA and partners. Public domain; no endorsement
            implied.
          </span>
        </div>
      </div>
    </footer>
  );
}

export default function ProjectsPage() {
  const heroRef = useRef(null);
  const listWrapRef = useRef(null);
  const previewRef = useRef(null);
  const [content, setContent] = useState(null);
  const [activeStatus, setActiveStatus] = useState("All");
  const [hoverIdx, setHoverIdx] = useState(-1);
  const [dossier, setDossier] = useState(null);

  useEffect(() => {
    const previous = document.title;
    const prevBg = document.body.style.background;
    document.title = "Projects — NEXUS MUJ";
    document.body.style.background = "#050506";
    return () => {
      document.title = previous;
      document.body.style.background = prevBg;
    };
  }, []);

  useEffect(() => {
    let active = true;
    let pending = false;

    async function refresh() {
      if (pending || document.hidden) return;
      pending = true;
      const result = await getPageContent("projects");
      pending = false;
      if (active) {
        setContent((current) => result ?? current ?? fallbackContent.projects);
      }
    }

    refresh();
    document.addEventListener("visibilitychange", refresh);
    const timer = import.meta.env.VITE_API_URL
      ? setInterval(refresh, 30000)
      : null;

    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  useEffect(() => {
    if (!dossier) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setDossier(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dossier]);

  const projects = useMemo(() => {
    if (!content || !Array.isArray(content.items)) return [];
    return content.items.map((item, idx) => ({
      ...normalizeProject(item, idx),
      apiImage: content.images?.[idx] ? imageUrl(content.images[idx]) : "",
    }));
  }, [content]);

  const featured = useMemo(
    () => projects.find((p) => p.featured) || projects[0] || null,
    [projects],
  );

  const statuses = useMemo(() => {
    const set = new Set(projects.map((p) => p.status.trim()).filter(Boolean));
    return ["All", ...Array.from(set)];
  }, [projects]);

  const visibleProjects = useMemo(() => {
    if (activeStatus === "All") return projects;
    return projects.filter((p) => p.status.trim() === activeStatus);
  }, [projects, activeStatus]);

  const onListPointerMove = (e) => {
    const host = listWrapRef.current;
    const preview = previewRef.current;
    if (!host || !preview) return;
    const b = host.getBoundingClientRect();
    preview.style.setProperty("--px", `${e.clientX - b.left}px`);
    preview.style.setProperty("--py", `${e.clientY - b.top}px`);
  };

  if (!content) {
    return (
      <div className="nx-home nx-proj">
        <HomeHeader />
        <main id="nx-main" className="nx-proj-loading nx-mono">
          Loading mission index…
        </main>
        <ProjectsFooter />
      </div>
    );
  }

  return (
    <div className="nx-home nx-proj">
      <HomeHeader />
      <main id="nx-main" tabIndex={-1}>
        <section
          className="nx-proj-hero"
          ref={heroRef}
          aria-labelledby="nx-proj-title"
        >
          <Starfield hostRef={heroRef} />
          <div className="nx-hero-grid" aria-hidden="true">
            {Array.from({ length: 6 }, (_, i) => (
              <i key={i} />
            ))}
          </div>

          <div className="nx-wrap nx-proj-hud nx-mono">
            <p>
              <span>&gt; Nexus</span>
              Projects &amp; Missions
            </p>
            <p>
              <span>Manipal University Jaipur</span>
              {MUJ.lat}° N, {MUJ.lon}° E
            </p>
            <p>
              <span>Local time · IST</span>
              <IstClock />
            </p>
            <p className="nx-proj-hud-end">
              <span>Mission index</span>
              {projects.length} {projects.length === 1 ? "build" : "builds"}
            </p>
          </div>

          <div className="nx-wrap nx-proj-hero-body">
            <div className="nx-kicker nx-mono">
              <span>05</span>{" "}
              <Scramble text="Hardware · Software · Flight" delay={120} />
            </div>
            <h1 id="nx-proj-title" className="nx-proj-headline">
              Built to <em>leave</em>
              <br />
              the ground<span className="nx-dot">.</span>
            </h1>
            <p className="nx-proj-lede">{content.description}</p>
            <div className="nx-actions">
              {featured && (
                <button
                  type="button"
                  className="nx-btn"
                  onClick={() => setDossier(featured)}
                >
                  Inspect flagship <span aria-hidden="true">→</span>
                </button>
              )}
              <a className="nx-btn nx-btn-ghost" href="#nx-proj-catalog">
                Browse index
              </a>
            </div>
          </div>
        </section>

        {featured && (
          <section
            className="nx-section nx-proj-spotlight"
            aria-labelledby="nx-spotlight-title"
          >
            <div className="nx-wrap">
              <div className="nx-head nx-head-split">
                <div>
                  <div className="nx-kicker nx-mono">
                    <span>01</span> Flagship mission
                  </div>
                  <h2 id="nx-spotlight-title">
                    {featured.title}
                    <span className="nx-dot">.</span>
                  </h2>
                </div>
                <p className="nx-lede">{featured.subtitle || featured.code}</p>
              </div>

              <div className="nx-proj-flagship">
                <figure className="nx-proj-flagship-media">
                  <img
                    src={featured.apiImage || featured.fallbackImg}
                    alt={featured.title}
                  />
                  <figcaption className="nx-mono">
                    <span>{featured.code}</span>
                    {featured.status && <span>{featured.status}</span>}
                  </figcaption>
                </figure>

                <div className="nx-proj-flagship-body">
                  <p className="nx-proj-flagship-text">{featured.summary}</p>
                  {featured.specs.length > 0 && (
                    <dl className="nx-proj-specs">
                      {featured.specs.slice(0, 4).map((spec) => (
                        <div key={spec.label}>
                          <dt className="nx-mono">{spec.label}</dt>
                          <dd>{spec.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  <div className="nx-actions">
                    <button
                      type="button"
                      className="nx-btn nx-btn-small"
                      onClick={() => setDossier(featured)}
                    >
                      Open dossier <span aria-hidden="true">→</span>
                    </button>
                    {featured.link && (
                      <a
                        className="nx-btn nx-btn-ghost nx-btn-small"
                        href={featured.link}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {featured.linkLabel} ↗
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        <section
          className="nx-section nx-proj-catalog"
          id="nx-proj-catalog"
          aria-labelledby="nx-catalog-title"
        >
          <div className="nx-wrap">
            <div className="nx-head nx-head-split">
              <div>
                <div className="nx-kicker nx-mono">
                  <span>02</span> Engineering index
                </div>
                <h2 id="nx-catalog-title">
                  All builds
                  <br />
                  on the bench<span className="nx-dot">.</span>
                </h2>
              </div>

              {statuses.length > 1 && (
                <div
                  className="nx-proj-filters nx-mono"
                  role="group"
                  aria-label="Filter projects by status"
                >
                  {statuses.map((status) => {
                    const active = activeStatus === status;
                    const count =
                      status === "All"
                        ? projects.length
                        : projects.filter((p) => p.status.trim() === status)
                            .length;
                    return (
                      <button
                        key={status}
                        type="button"
                        className={active ? "is-active" : undefined}
                        aria-pressed={active}
                        onClick={() => setActiveStatus(status)}
                      >
                        {status} <span>{count}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {projects.length === 0 ? (
              <p className="nx-proj-empty" role="status">
                No projects published yet. Check back soon for upcoming builds
                and mission logs.
              </p>
            ) : visibleProjects.length === 0 ? (
              <div className="nx-proj-empty" role="status">
                <p>No projects match “{activeStatus}”.</p>
                <button
                  type="button"
                  className="nx-btn nx-btn-ghost nx-btn-small"
                  onClick={() => setActiveStatus("All")}
                >
                  Show all projects
                </button>
              </div>
            ) : (
              <div
                className="nx-proj-list-wrap"
                ref={listWrapRef}
                onPointerMove={onListPointerMove}
                onPointerLeave={() => setHoverIdx(-1)}
              >
                <ul className="nx-proj-list">
                  {visibleProjects.map((project, i) => (
                    <li
                      key={project.id}
                      className="nx-proj-row"
                      data-hover={hoverIdx === i ? "" : undefined}
                      onPointerEnter={() => setHoverIdx(i)}
                    >
                      <span className="nx-proj-n nx-mono">{pad(i)}</span>

                      <div className="nx-proj-main">
                        <div className="nx-proj-row-head">
                          <h3>{project.title}</h3>
                          {project.status && (
                            <span className="nx-proj-status nx-mono">
                              {project.status}
                            </span>
                          )}
                        </div>
                        {project.summary && <p>{project.summary}</p>}
                        {project.apiImage && (
                          <img
                            className="nx-proj-api-img"
                            src={project.apiImage}
                            alt={project.title}
                            loading="lazy"
                          />
                        )}
                      </div>

                      <div className="nx-proj-side nx-mono">
                        <span>{project.code}</span>
                        {project.meta && (
                          <span className="nx-proj-meta">{project.meta}</span>
                        )}
                        <div className="nx-proj-row-actions">
                          <button
                            type="button"
                            className="nx-proj-action"
                            onClick={() => setDossier(project)}
                          >
                            Dossier →
                          </button>
                          {project.link && (
                            <a
                              className="nx-proj-action"
                              href={project.link}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              Link ↗
                            </a>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                <div
                  className={
                    "nx-proj-preview" + (hoverIdx >= 0 ? " is-on" : "")
                  }
                  ref={previewRef}
                  aria-hidden="true"
                >
                  {visibleProjects.map((project, i) => (
                    <img
                      key={project.id}
                      src={project.apiImage || project.fallbackImg}
                      alt=""
                      loading="lazy"
                      className={hoverIdx === i ? "is-on" : undefined}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        <section
          className="nx-paper nx-proj-paper"
          aria-labelledby="nx-pipeline-title"
        >
          <div className="nx-wrap">
            <div className="nx-paper-top nx-mono">
              <span>Mission Lifecycle</span>
              <span>Manipal University Jaipur</span>
              <span>Open Track</span>
            </div>
            <h2 className="nx-masthead" id="nx-pipeline-title">
              How a Build Ships
            </h2>
            <p className="nx-paper-sub">
              <em>
                From a whiteboard sketch in AB1 to tested hardware and open
                documentation.
              </em>
            </p>

            <ol className="nx-proj-pipeline">
              {PIPELINE.map((step) => (
                <li key={step.n}>
                  <span className="nx-mono">{step.n}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>

            <div className="nx-proj-paper-cta">
              <div>
                <p className="nx-paper-kicker nx-mono">Next cohort</p>
                <h3>Have a mission concept worth building?</h3>
              </div>
              <Link className="nx-paper-btn" to="/contact">
                Pitch a project →
              </Link>
            </div>
          </div>
        </section>
      </main>

      <ProjectsFooter />

      {dossier && (
        <div
          className="nx-dossier-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="nx-dossier-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDossier(null);
          }}
        >
          <div className="nx-dossier">
            <div className="nx-dossier-head nx-mono">
              <span>
                {dossier.code}
                {dossier.status ? ` · ${dossier.status}` : ""}
              </span>
              <button
                type="button"
                className="nx-dossier-close"
                aria-label="Close dossier"
                onClick={() => setDossier(null)}
              >
                Close ✕
              </button>
            </div>
            <figure className="nx-dossier-media">
              <img
                src={dossier.apiImage || dossier.fallbackImg}
                alt={dossier.title}
              />
            </figure>
            <div className="nx-dossier-body">
              <h2 id="nx-dossier-title">{dossier.title}</h2>
              {dossier.subtitle && (
                <p className="nx-dossier-sub nx-mono">{dossier.subtitle}</p>
              )}
              {dossier.summary && <p>{dossier.summary}</p>}
              {dossier.specs.length > 0 && (
                <dl className="nx-proj-specs">
                  {dossier.specs.map((spec) => (
                    <div key={spec.label}>
                      <dt className="nx-mono">{spec.label}</dt>
                      <dd>{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <div className="nx-actions">
                {dossier.link && (
                  <a
                    className="nx-btn nx-btn-small"
                    href={dossier.link}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {dossier.linkLabel} ↗
                  </a>
                )}
                <button
                  type="button"
                  className="nx-btn nx-btn-ghost nx-btn-small"
                  onClick={() => setDossier(null)}
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
