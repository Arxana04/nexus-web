import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "./home.css";
import { fallbackContent, getPageContent } from "../../lib/content.js";
import earthLimb from "./assets/earth-limb.webp";
import GroundStation from "./components/GroundStation.jsx";
import HomeHeader from "./components/HomeHeader.jsx";
import satellite from "./assets/satellite.webp";
import EarthHorizon from "./components/EarthHorizon.jsx";
import LogoMatrix from "./components/LogoMatrix.jsx";
import OrbitRing from "./components/OrbitRing.jsx";
import Starfield from "./components/Starfield.jsx";
import Wordmark from "./components/Wordmark.jsx";
import { IstClock, Scramble, useReveal } from "./components/fx.jsx";
import {
  MUJ,
  clubFile,
  contrasts,
  dispatch,
  links,
  orbitFrames,
  pages,
  tracks,
} from "./data.js";

const pad = (i) => String(i + 1).padStart(2, "0");

/** Editors can change the hero description and the ticker from the admin page. */
function useHomeContent() {
  const [content, setContent] = useState(fallbackContent.home);
  useEffect(() => {
    let active = true;
    async function refresh() {
      if (document.hidden) return;
      const result = await getPageContent("home");
      if (active && result) setContent(result);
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
  return content;
}

function Boot() {
  const [phase, setPhase] = useState(() => {
    try {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        return "done";
      return sessionStorage.getItem("nx-boot") ? "done" : "run";
    } catch {
      return "done";
    }
  });
  const countRef = useRef(null);

  useEffect(() => {
    if (phase !== "run") return;
    try {
      sessionStorage.setItem("nx-boot", "1");
    } catch {
      /* storage unavailable */
    }
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / 1100);
      if (countRef.current)
        countRef.current.textContent = String(Math.round(p * 100)).padStart(
          3,
          "0",
        );
      if (p < 1) raf = requestAnimationFrame(tick);
      else setPhase("leave");
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  useEffect(() => {
    if (phase !== "leave") return;
    const t = setTimeout(() => setPhase("done"), 700);
    return () => clearTimeout(t);
  }, [phase]);

  if (phase === "done") return null;
  return (
    <div
      className={"nx-boot" + (phase === "leave" ? " is-leaving" : "")}
      aria-hidden="true"
      onClick={() => setPhase("leave")}
    >
      <div className="nx-boot-row nx-mono">
        <span>Nexus // ground segment</span>
        <span>Establishing uplink</span>
      </div>
      <div className="nx-boot-count">
        <span ref={countRef}>000</span>
        <small>%</small>
      </div>
      <div className="nx-boot-bar">
        <i />
      </div>
      <div className="nx-boot-row nx-mono">
        <span>
          {MUJ.lat}° N · {MUJ.lon}° E
        </span>
        <span>Research · Space · Technology</span>
      </div>
    </div>
  );
}

/* Callouts on the satellite render, in the image's own pixels (1536 × 1024). */
/* Callouts on the satellite render, in the image's own pixels (1536 × 1024).
   at: the anchor on the part; elbow: where the line turns; end: the leader's
   tip, where the label starts. side: which way the leader and label run. */
const SAT_W = 1536;
const SAT_H = 1024;
const SAT_TAGS = [
  { at: [285, 400], elbow: [250, 150], end: [175, 150], label: "Solar array" },
  {
    at: [905, 315],
    elbow: [1060, 150],
    end: [1140, 150],
    label: "Payload cameras",
  },
  {
    at: [968, 490],
    elbow: [1170, 880],
    end: [1260, 880],
    label: "S-band dish",
  },
  { at: [735, 560], elbow: [470, 830], end: [380, 830], label: "12U bus" },
];

function Satellite() {
  const ref = useRef(null);

  // Hovering the craft tilts it toward the pointer in 3D; leaving eases back.
  useEffect(() => {
    const el = ref.current;
    if (
      !window.matchMedia("(pointer: fine)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    let raf = 0;
    let tx = 0;
    let ty = 0;
    const paint = () => {
      raf = 0;
      el.style.setProperty("--tx", tx.toFixed(3));
      el.style.setProperty("--ty", ty.toFixed(3));
    };
    const move = (e) => {
      const b = el.getBoundingClientRect();
      tx = Math.max(-0.5, Math.min(0.5, (e.clientX - b.left) / b.width - 0.5));
      ty = Math.max(-0.5, Math.min(0.5, (e.clientY - b.top) / b.height - 0.5));
      el.classList.add("is-hover");
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const leave = () => {
      tx = 0;
      ty = 0;
      el.classList.remove("is-hover");
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const hit = el.querySelector(".nx-sat-hit");
    hit.addEventListener("pointermove", move);
    hit.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      hit.removeEventListener("pointermove", move);
      hit.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <figure className="nx-sat" ref={ref} aria-hidden="true">
      <div className="nx-sat-tilt">
        <div className="nx-sat-float">
          <img src={satellite} alt="" decoding="async" fetchpriority="high" />
          <span
            className="nx-sat-glint"
            style={{ "--sat": `url(${satellite})` }}
          />
          <svg className="nx-sat-lines" viewBox={`0 0 ${SAT_W} ${SAT_H}`}>
            {SAT_TAGS.map(({ at, elbow, end, label }, i) => (
              <g key={label} style={{ "--i": i }}>
                <polyline
                  points={[at, elbow, end].map((p) => p.join(",")).join(" ")}
                  pathLength="1"
                />
                <rect x={at[0] - 8} y={at[1] - 8} width="16" height="16" />
                <circle cx={end[0]} cy={end[1]} r="5" />
              </g>
            ))}
          </svg>
          {SAT_TAGS.map(({ elbow, end, label }, i) => (
            <span
              key={label}
              className={
                "nx-sat-tag nx-mono" + (end[0] < elbow[0] ? " is-left" : "")
              }
              style={{
                "--i": i,
                left: `${(end[0] / SAT_W) * 100}%`,
                top: `${(end[1] / SAT_H) * 100}%`,
              }}
            >
              {label}
            </span>
          ))}
          <span className="nx-sat-hit" />
        </div>
      </div>
    </figure>
  );
}

function useLimb() {
  const query = "(max-width: 700px)";
  const [narrow, setNarrow] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setNarrow(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return narrow ? 0.58 : 0.68;
}

function Hero({ description }) {
  const heroRef = useRef(null);
  const slotRef = useRef(null);
  const crossRef = useRef(null);
  const [gl, setGl] = useState("loading");
  const [earth, setEarth] = useState("loading");
  const limb = useLimb();

  useEffect(() => {
    const hero = heroRef.current;
    const cross = crossRef.current;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    let raf = 0;
    let x = 0;
    let y = 0;
    const paint = () => {
      raf = 0;
      const b = hero.getBoundingClientRect();
      const fx = (x - b.left) / b.width;
      const fy = (y - b.top) / b.height;
      cross.style.setProperty("--x", `${x - b.left}px`);
      cross.style.setProperty("--y", `${y - b.top}px`);
      cross.dataset.read = `X ${fx.toFixed(3)}  Y ${fy.toFixed(3)}`;
      hero.style.setProperty("--mx", (fx - 0.5).toFixed(3));
      hero.style.setProperty("--my", (fy - 0.5).toFixed(3));
    };
    const move = (e) => {
      x = e.clientX;
      y = e.clientY;
      cross.classList.add("is-on");
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const leave = () => cross.classList.remove("is-on");
    hero.addEventListener("pointermove", move);
    hero.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <section
      className="nx-hero"
      ref={heroRef}
      aria-labelledby="nx-hero-title"
      style={{ "--limb": limb }}
    >
      <Starfield hostRef={heroRef} />
      <EarthHorizon hostRef={heroRef} limb={limb} onStatus={setEarth} />
      {earth === "failed" && (
        <img className="nx-earth-fallback" src={earthLimb} alt="" />
      )}
      <div className="nx-hero-grid" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <LogoMatrix
        hostRef={heroRef}
        slotRef={slotRef}
        onStatus={(s) => setGl(s)}
      />
      <div className="nx-cross" ref={crossRef} aria-hidden="true" />

      <div className="nx-hero-hud nx-mono">
        <p>
          <span>&gt; Nexus</span>
          Satellite &amp; Space-Tech Club
        </p>
        <p>
          <span>Manipal University Jaipur</span>
          {MUJ.lat}° N, {MUJ.lon}° E
        </p>
        <p>
          <span>Local time · IST</span>
          <IstClock />
        </p>
        <p className="nx-hero-hud-end">
          <span>Est. Dec 2020</span>
          Dept. of CSE
        </p>
      </div>

      <Satellite />

      <div className="nx-hero-slot" ref={slotRef}>
        <Wordmark
          className={"nx-hero-wm" + (gl === "ready" ? " is-hidden" : "")}
        />
      </div>

      <div className="nx-hero-foot">
        <h1 className="nx-hero-title nx-mono" id="nx-hero-title">
          <span className="nx-sr">Nexus, the </span>
          <Scramble text="Satellite & Space-Tech Chapter" delay={1300} />
          <span className="nx-hero-sep" aria-hidden="true">
            ·
          </span>
          <Scramble text="Manipal University Jaipur" delay={1500} idle />
        </h1>
        <p className="nx-hero-desc">{description}</p>
        <div className="nx-actions">
          <Link className="nx-btn" to="/contact">
            Join the crew <span aria-hidden="true">→</span>
          </Link>
          <Link className="nx-btn nx-btn-ghost" to="/projects">
            Explore projects
          </Link>
        </div>
      </div>
      <a className="nx-scrollcue nx-mono" href="#nx-orbit">
        Scroll to orbit <span aria-hidden="true">↓</span>
      </a>
    </section>
  );
}

function Ticker({ items }) {
  const list = items.length ? items : fallbackContent.home.items;
  const row = list.map((t, i) => (
    <span key={i} className="nx-ticker-item">
      <i aria-hidden="true">◆</i>
      {t}
    </span>
  ));
  return (
    <div className="nx-ticker nx-mono" aria-label="Club updates">
      <ul className="nx-sr">
        {list.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
      <div className="nx-ticker-track" aria-hidden="true">
        <div>{row}</div>
        <div>{row}</div>
      </div>
    </div>
  );
}

function Manifesto() {
  const ref = useRef(null);
  const text =
    "We are the satellite and space-tech chapter of Manipal University Jaipur. We study how things reach orbit, how they talk to the ground and what they see when they look back at Earth — and then we learn by building: code, circuits, competitions and ideas worth launching.";
  const words = text.split(" ");

  useEffect(() => {
    const el = ref.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.setProperty("--p", "1.2");
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const b = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = (vh * 0.85 - b.top) / (b.height + vh * 0.35);
      el.style.setProperty("--p", Math.max(0, Math.min(1.2, p)).toFixed(3));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section className="nx-section nx-manifesto" id="nx-brief">
      <div className="nx-wrap nx-manifesto-grid">
        <div className="nx-kicker nx-mono" data-reveal>
          <span>02</span> Mission brief
        </div>
        <p className="nx-manifesto-text" ref={ref}>
          {words.map((w, i) => (
            <span key={i} style={{ "--w": (i / words.length).toFixed(3) }}>
              {w}{" "}
            </span>
          ))}
        </p>
        <aside className="nx-file" data-reveal aria-label="Club file">
          <p className="nx-file-head nx-mono">
            <span>Club file</span>
            <span>NX-2020</span>
          </p>
          <dl>
            {clubFile.map(([k, v]) => (
              <div key={k}>
                <dt className="nx-mono">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <Link className="nx-link" to="/about">
            Read our story <span aria-hidden="true">→</span>
          </Link>
        </aside>
      </div>
    </section>
  );
}

function Orbit() {
  return (
    <section
      className="nx-section nx-orbit"
      id="nx-orbit"
      aria-labelledby="nx-orbit-title"
    >
      <div className="nx-wrap nx-head nx-head-split">
        <div>
          <div className="nx-kicker nx-mono" data-reveal>
            <span>01</span> Taken from orbit
          </div>
          <h2 id="nx-orbit-title" data-reveal>
            The view from 400&nbsp;km<span className="nx-dot">.</span>
          </h2>
        </div>
        <p className="nx-lede" data-reveal>
          Earth as astronauts on the International Space Station photograph it,
          India first. This is what a satellite sees. Drag the ring or use the
          arrows to turn it.
        </p>
      </div>
      <div data-reveal className="nx-orbit-ring">
        <OrbitRing frames={orbitFrames} />
      </div>
    </section>
  );
}

function Tracks() {
  const [hover, setHover] = useState(-1);
  const previewRef = useRef(null);
  const listRef = useRef(null);

  const onMove = (e) => {
    const b = listRef.current.getBoundingClientRect();
    previewRef.current?.style.setProperty("--px", `${e.clientX - b.left}px`);
    previewRef.current?.style.setProperty("--py", `${e.clientY - b.top}px`);
  };

  return (
    <section className="nx-section nx-tracks" aria-labelledby="nx-tracks-title">
      <div className="nx-wrap">
        <div className="nx-head nx-head-split">
          <div>
            <div className="nx-kicker nx-mono" data-reveal>
              <span>03</span> Research tracks
            </div>
            <h2 id="nx-tracks-title" data-reveal>
              Where our curiosity
              <br />
              goes to work<span className="nx-dot">.</span>
            </h2>
          </div>
          <p className="nx-lede" data-reveal>
            Six directions we read, discuss and build around. Bring one you care
            about, or pick one up when you join.
          </p>
        </div>
        <div
          className="nx-track-wrap"
          ref={listRef}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(-1)}
        >
          <ol className="nx-track-list">
            {tracks.map((t, i) => (
              <li
                key={t.title}
                className="nx-track"
                /* Not a class: useReveal adds is-in to className itself, and
                   React rewriting className on hover would drop it. */
                data-hover={hover === i ? "" : undefined}
                onPointerEnter={() => setHover(i)}
                data-reveal
              >
                <span className="nx-track-n nx-mono">{pad(i)}</span>
                <h3>{t.title}</h3>
                <p>{t.text}</p>
                <ul className="nx-tags nx-mono" aria-label="Topics">
                  {t.tags.map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </ul>
                <img
                  className="nx-track-thumb"
                  src={t.image}
                  alt=""
                  loading="lazy"
                />
              </li>
            ))}
          </ol>
          <div
            className={"nx-track-preview" + (hover >= 0 ? " is-on" : "")}
            ref={previewRef}
            aria-hidden="true"
          >
            {tracks.map((t, i) => (
              <img
                key={t.title}
                src={t.image}
                alt=""
                loading="lazy"
                className={hover === i ? "is-on" : undefined}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Contrast() {
  return (
    <section className="nx-section nx-contrast" aria-labelledby="nx-ct-title">
      <div className="nx-wrap">
        <div className="nx-kicker nx-mono" data-reveal>
          <span>04</span> Why Nexus
        </div>
        <h2 id="nx-ct-title" className="nx-sr">
          The classroom compared with Nexus
        </h2>
        <div className="nx-ct-head nx-mono" aria-hidden="true">
          <span>In a classroom</span>
          <span>At Nexus</span>
        </div>
        <ul className="nx-ct-rows">
          {contrasts.map(([a, b], i) => (
            <li key={a} data-reveal style={{ "--d": `${i * 90}ms` }}>
              <span className="nx-ct-a">
                <span className="nx-sr">In a classroom: </span>
                {a}
              </span>
              <span className="nx-ct-arrow" aria-hidden="true" />
              <span className="nx-ct-b">
                <span className="nx-sr">At Nexus: </span>
                {b}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Station() {
  return (
    <section className="nx-section nx-station" aria-labelledby="nx-gs-title">
      <div className="nx-wrap">
        <div className="nx-head nx-head-split">
          <div>
            <div className="nx-kicker nx-mono" data-reveal>
              <span>05</span> Ground station · live
            </div>
            <h2 id="nx-gs-title" data-reveal>
              Tracking a pass
              <br />
              from Jaipur<span className="nx-dot">.</span>
            </h2>
          </div>
          <p className="nx-lede" data-reveal>
            The International Space Station circles Earth about every 92
            minutes. Here it is right now, relative to our campus.
          </p>
        </div>
        <div data-reveal>
          <GroundStation />
        </div>
      </div>
    </section>
  );
}

function Dispatch() {
  const { lead, stories, wire, feature } = dispatch;
  return (
    <section className="nx-paper" aria-labelledby="nx-dispatch-title">
      <div className="nx-wrap">
        <div className="nx-paper-top nx-mono">
          <span>Vol. VI · December 2026</span>
          <span>Manipal University Jaipur</span>
          <span>Est. 2020</span>
        </div>
        <h2 className="nx-masthead" id="nx-dispatch-title" data-reveal>
          The Nexus Dispatch
        </h2>
        <p className="nx-paper-sub">
          <em>
            Field notes from the club, its events and the people behind them.
          </em>
        </p>

        <div className="nx-paper-grid">
          <article className="nx-lead" data-reveal>
            <p className="nx-paper-kicker nx-mono">
              {lead.kicker} · {lead.date}
            </p>
            <h3>{lead.title}</h3>
            <figure className="nx-halftone nx-lead-fig">
              <img src={lead.image} alt={lead.imageAlt} loading="lazy" />
            </figure>
            <p className="nx-dropcap">{lead.body}</p>
            <dl className="nx-facts">
              {lead.facts.map(([k, v]) => (
                <div key={k}>
                  <dt className="nx-mono">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </article>

          <div className="nx-paper-col">
            {stories.map((s) => (
              <article className="nx-story" key={s.title} data-reveal>
                <figure className="nx-halftone">
                  <img src={s.image} alt={s.imageAlt} loading="lazy" />
                </figure>
                <div>
                  <p className="nx-paper-kicker nx-mono">{s.kicker}</p>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                  <p className="nx-story-meta nx-mono">{s.meta}</p>
                </div>
              </article>
            ))}
          </div>

          <aside className="nx-wire" data-reveal aria-label="From our feed">
            <figure className="nx-halftone nx-wire-fig">
              <img
                src={feature}
                alt="TechIdeate ’26 × Nexus poster for Sherlock Holmes and Among Us"
                loading="lazy"
              />
            </figure>
            <p className="nx-paper-kicker nx-mono">On the wire · @nexus_muj</p>
            <ul>
              {wire.map(([m, t]) => (
                <li key={t}>
                  <span className="nx-mono">{m}</span>
                  {t}
                </li>
              ))}
            </ul>
            <div className="nx-wire-links">
              <Link className="nx-paper-btn" to="/events">
                All events →
              </Link>
              <a
                className="nx-paper-btn nx-paper-btn-ghost"
                href={links.instagram}
                target="_blank"
                rel="noreferrer"
              >
                Follow on Instagram ↗
              </a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

function Join() {
  return (
    <section className="nx-join" aria-labelledby="nx-join-title">
      <img
        className="nx-join-bg"
        src={earthLimb}
        alt=""
        loading="lazy"
        decoding="async"
      />
      <div className="nx-wrap nx-join-inner">
        <div className="nx-kicker nx-mono" data-reveal>
          <span>06</span> Open channel
        </div>
        <h2 id="nx-join-title" data-reveal>
          Your orbit
          <br />
          <em>starts here.</em>
        </h2>
        <p className="nx-lede" data-reveal>
          Coders, builders, designers, writers and the simply curious: there is
          a seat at the console for you. Say hello and we will bring you on
          board.
        </p>
        <div className="nx-actions" data-reveal>
          <Link className="nx-btn" to="/contact">
            Get in touch <span aria-hidden="true">→</span>
          </Link>
          <Link className="nx-btn nx-btn-ghost" to="/team">
            Meet the team
          </Link>
        </div>
        <ul className="nx-socials nx-mono" data-reveal>
          <li>
            <a href={links.instagram} target="_blank" rel="noreferrer">
              Instagram ↗
            </a>
          </li>
          <li>
            <a href={links.linkedin} target="_blank" rel="noreferrer">
              LinkedIn ↗
            </a>
          </li>
          <li>
            <a href={links.discord} target="_blank" rel="noreferrer">
              Discord ↗
            </a>
          </li>
        </ul>
      </div>
      <p className="nx-join-credit nx-mono">
        Milky Way over Earth · NASA · ISS Expedition 44
      </p>
    </section>
  );
}

function Footer() {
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
        <Wordmark className="nx-foot-wm" data-reveal />
        <div className="nx-footer-base nx-mono">
          <span>© 2026 Nexus · Manipal University Jaipur</span>
          <span>
            Earth from NASA Blue Marble, Black Marble and ISS crew photography;
            other space imagery from NASA, ESA and partners. Public domain; no
            endorsement implied. Satellite is an AI-generated concept render.
          </span>
        </div>
      </div>
    </footer>
  );
}

export default function HomePage() {
  const rootRef = useRef(null);
  const content = useHomeContent();
  useReveal(rootRef);

  useEffect(() => {
    const previous = document.title;
    document.title = "NEXUS MUJ";
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <div className="nx-home" ref={rootRef}>
      <Boot />
      <HomeHeader />
      <main id="nx-main" tabIndex={-1}>
        <Hero description={content.description} />
        <Ticker items={content.items} />
        <Orbit />
        <Manifesto />
        <Tracks />
        <Contrast />
        <Station />
        <Dispatch />
        <Join />
      </main>
      <Footer />
    </div>
  );
}
