import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { imageUrl } from "../lib/api.js";
import { fallbackContent, getPageContent } from "../lib/content.js";

const CATEGORIES = [
  { id: "all", label: "All Missions" },
  { id: "cubesat", label: "CubeSat" },
  { id: "propulsion", label: "Propulsion" },
  { id: "rovers", label: "Rovers" },
  { id: "ground", label: "Ground Systems" },
  { id: "software", label: "Software & AI" },
];

function normalizeProject(item, index) {
  if (item && typeof item === "object") {
    return {
      id: item.id || `nx-${String(index + 1).padStart(2, "0")}`,
      code: item.code || `NX-${String(index + 1).padStart(2, "0")}`,
      category: String(item.category || "all").toLowerCase(),
      title: item.title || `Project ${index + 1}`,
      subtitle: item.subtitle || "",
      summary: item.summary || item.description || "",
      status: item.status || "Active",
      meta: item.meta || "",
      link: item.link || item.url || "",
      linkLabel: item.linkLabel || "View Repository",
      featured: Boolean(item.featured),
      specs: Array.isArray(item.specs) ? item.specs : [],
    };
  }

  const text = String(item ?? "").trim();
  const parts = text.split(/\s+[—-]\s+/);
  return {
    id: `nx-${String(index + 1).padStart(2, "0")}`,
    code: `NX-${String(index + 1).padStart(2, "0")}`,
    category: "all",
    title: parts.length >= 2 ? parts[0] : text || `Project ${index + 1}`,
    subtitle: "",
    summary: parts.length >= 2 ? parts.slice(1).join(" — ") : "",
    status: "Active",
    meta: "",
    link: "",
    linkLabel: "View Repository",
    featured: false,
    specs: [],
  };
}

function statusClassName(status) {
  const normalized = String(status).toLowerCase().trim();
  if (normalized === "active") return "nx-status is-active";
  if (normalized === "in testing" || normalized === "in progress") {
    return "nx-status is-testing";
  }
  if (normalized === "completed") return "nx-status is-completed";
  return "nx-status";
}

export default function Projects() {
  const [content, setContent] = useState(null);
  const [activeCategory, setActiveCategory] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMission, setSelectedMission] = useState(null);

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
    if (!selectedMission) return undefined;
    function onKeyDown(e) {
      if (e.key === "Escape") setSelectedMission(null);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selectedMission]);

  if (!content) return <p className="page-status">Loading…</p>;

  const allProjects = Array.isArray(content.items)
    ? content.items.map(normalizeProject)
    : [];

  const featured = allProjects.find((p) => p.featured) || null;
  const catalogProjects = featured
    ? allProjects.filter((p) => p.id !== featured.id)
    : allProjects;

  const query = searchQuery.trim().toLowerCase();
  const filteredCatalog = catalogProjects.filter((project) => {
    const matchesCat =
      activeCategory === "all" || project.category === activeCategory;
    const matchesStatus =
      statusFilter === "all" ||
      project.status.toLowerCase().trim() === statusFilter;
    const searchable =
      `${project.title} ${project.subtitle} ${project.summary} ${project.code}`.toLowerCase();
    const matchesSearch = !query || searchable.includes(query);
    return matchesCat && matchesStatus && matchesSearch;
  });

  function resetFilters() {
    setActiveCategory("all");
    setStatusFilter("all");
    setSearchQuery("");
  }

  return (
    <section className="page nx-projects-page">
      <div className="nx-hero">
        <p className="eyebrow">
          Nexus Space-Tech Club · Manipal University Jaipur
        </p>
        <h1>{content.title}</h1>
        <p className="page-intro">{content.description}</p>

        <div className="nx-metrics" aria-label="Program metrics">
          <div className="nx-metric-card">
            <span className="nx-metric-label">Programs</span>
            <span className="nx-metric-value">
              {allProjects.length} Missions
            </span>
          </div>
          <div className="nx-metric-card">
            <span className="nx-metric-label">Subsystems</span>
            <span className="nx-metric-value is-secondary">5 Divisions</span>
          </div>
          <div className="nx-metric-card">
            <span className="nx-metric-label">Peak Apogee</span>
            <span className="nx-metric-value">3.2 km</span>
          </div>
          <div className="nx-metric-card">
            <span className="nx-metric-label">Active Cohort</span>
            <span className="nx-metric-value is-primary">2026–27</span>
          </div>
        </div>
      </div>

      {featured && (
        <section className="nx-section" aria-labelledby="featured-heading">
          <div className="nx-section-head">
            <h2 id="featured-heading">Flagship Mission</h2>
            <span className="nx-mono-tag">Flight Readiness Review</span>
          </div>

          <article className="nx-flagship">
            <div className="nx-flagship-body">
              <div className="nx-card-top">
                <span className="nx-code">{featured.code}</span>
                <span className={statusClassName(featured.status)}>
                  {featured.status}
                </span>
              </div>
              <h3>{featured.title}</h3>
              <p className="nx-card-summary">{featured.summary}</p>
              <dl className="nx-flagship-specs">
                <div>
                  <dt>Orbit Target</dt>
                  <dd>520 km SSO</dd>
                </div>
                <div>
                  <dt>Team Size</dt>
                  <dd>14 Members</dd>
                </div>
              </dl>
              <div className="nx-flagship-actions">
                <button
                  type="button"
                  className="nx-btn-primary"
                  onClick={() => setSelectedMission(featured)}
                >
                  Inspect Mission
                </button>
                {featured.link && (
                  <a
                    href={featured.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="nx-btn-secondary"
                  >
                    {featured.linkLabel} ↗
                  </a>
                )}
              </div>
            </div>
          </article>
        </section>
      )}

      <section className="nx-section" aria-labelledby="catalog-heading">
        <div className="nx-catalog-bar">
          <div>
            <h2 id="catalog-heading">All Engineering Programs</h2>
            <p className="nx-catalog-count">
              Showing {filteredCatalog.length} of {catalogProjects.length}{" "}
              programs
            </p>
          </div>
          <form
            className="nx-search-form"
            role="search"
            onSubmit={(e) => e.preventDefault()}
          >
            <input
              type="search"
              aria-label="Search projects"
              placeholder="Search missions or subsystems..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </form>
        </div>

        <div className="nx-controls-row">
          <div
            className="nx-chips"
            role="group"
            aria-label="Filter by subsystem"
          >
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  className={`nx-chip${active ? " is-active" : ""}`}
                  onClick={() => setActiveCategory(cat.id)}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="nx-status-select-wrap">
            <label htmlFor="nx-status-select">Status</label>
            <select
              id="nx-status-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="in testing">In Testing</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>

        {allProjects.length === 0 ? (
          <p className="projects-empty" role="status">
            No projects published yet. Check back soon for upcoming missions and
            builds.
          </p>
        ) : filteredCatalog.length === 0 ? (
          <div className="projects-empty" role="status">
            <p>No matching missions found.</p>
            <button
              type="button"
              className="nx-btn-primary"
              onClick={resetFilters}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="nx-grid">
            {filteredCatalog.map((project, index) => {
              const image = content.images?.[index];
              return (
                <article key={project.id} className="nx-card">
                  <div className="nx-card-content">
                    <div className="nx-card-top">
                      <span className="nx-code">{project.code}</span>
                      <span className={statusClassName(project.status)}>
                        {project.status}
                      </span>
                    </div>
                    {image && (
                      <img
                        className="nx-card-image"
                        loading="lazy"
                        src={imageUrl(image)}
                        alt={project.title}
                      />
                    )}
                    <header className="nx-card-header">
                      <h3>{project.title}</h3>
                      {project.subtitle && (
                        <p className="nx-card-subtitle">{project.subtitle}</p>
                      )}
                    </header>
                    {project.summary && (
                      <p className="nx-card-summary">{project.summary}</p>
                    )}
                  </div>
                  <footer className="nx-card-footer">
                    <span className="nx-card-meta">{project.meta}</span>
                    {project.specs.length > 0 ? (
                      <button
                        type="button"
                        className="nx-btn-ghost"
                        onClick={() => setSelectedMission(project)}
                      >
                        Inspect Mission
                      </button>
                    ) : (
                      project.link && (
                        <a
                          href={project.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="nx-btn-ghost"
                        >
                          {project.linkLabel} ↗
                        </a>
                      )
                    )}
                  </footer>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="nx-expansion-strip">
        <div className="nx-expansion-copy">
          <span className="nx-mono-tag">Open Research Track</span>
          <h2>Propose a New Mission or Sub-Team</h2>
          <p>
            Nexus expands every semester with new student-led builds. Pitch a
            payload concept, hardware testbed, or flight software tool for the
            upcoming cohort.
          </p>
        </div>
        <Link to="/contact" className="nx-btn-primary">
          Submit Proposal
        </Link>
      </section>

      {selectedMission && (
        <div
          className="nx-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="nx-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedMission(null);
          }}
        >
          <div className="nx-modal">
            <div className="nx-modal-header">
              <span className="nx-code">{selectedMission.code}</span>
              <button
                type="button"
                className="nx-modal-close"
                aria-label="Close mission details"
                onClick={() => setSelectedMission(null)}
              >
                ✕
              </button>
            </div>
            <div className="nx-modal-body">
              <div className="nx-card-top">
                <h2 id="nx-modal-title">{selectedMission.title}</h2>
                <span className={statusClassName(selectedMission.status)}>
                  {selectedMission.status}
                </span>
              </div>
              <p className="nx-card-summary">{selectedMission.summary}</p>
              {selectedMission.specs.length > 0 && (
                <dl className="nx-modal-specs">
                  {selectedMission.specs.map((spec) => (
                    <div key={spec.label}>
                      <dt>{spec.label}</dt>
                      <dd>{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
            <div className="nx-modal-footer">
              <button
                type="button"
                className="nx-btn-primary"
                onClick={() => setSelectedMission(null)}
              >
                Close Brief
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
