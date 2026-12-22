import { useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { links, pages } from "../data.js";
import JumpLink from "../../../components/JumpLink.jsx";
import Wordmark from "./Wordmark.jsx";
import NexusSymbol from "./NexusSymbol.jsx";

export default function HomeHeader({ showWordmark = false }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef(null);
  const firstLink = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const button = menuButton.current;
    document.documentElement.classList.add("nx-lock");
    firstLink.current?.focus();
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.classList.remove("nx-lock");
      window.removeEventListener("keydown", onKey);
      button?.focus();
    };
  }, [open]);

  return (
    <header className={"nx-header" + (scrolled ? " is-scrolled" : "")}>
      <JumpLink className="nx-skip" to="nx-main">
        Skip to content
      </JumpLink>
      <Link
        className={"nx-brand" + (showWordmark ? " has-wordmark" : "")}
        to="/"
        aria-label="Nexus home"
      >
        <NexusSymbol className="nx-brand-mark" dotScale={1.9} />
        {showWordmark && <Wordmark className="nx-brand-wordmark" />}
      </Link>

      <nav className="nx-nav" aria-label="Main navigation">
        {pages.map(({ to, label, end }, i) => (
          <NavLink key={to} to={to} end={end}>
            <span className="nx-nav-i" aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="nx-header-cta">
        <Link className="nx-btn nx-btn-small" to="/contact">
          Join Nexus
        </Link>
        <button
          ref={menuButton}
          type="button"
          className={"nx-burger" + (open ? " is-open" : "")}
          aria-expanded={open}
          aria-controls={open ? "nx-menu" : undefined}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="nx-sr">{open ? "Close menu" : "Open menu"}</span>
          <i aria-hidden="true" />
          <i aria-hidden="true" />
        </button>
      </div>

      {open && (
        <div
          className="nx-menu"
          id="nx-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
        >
          <nav aria-label="Mobile navigation">
            {pages.map(({ to, label, end }, i) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                ref={i === 0 ? firstLink : undefined}
                onClick={() => setOpen(false)}
                style={{ "--i": i }}
              >
                <span className="nx-nav-i" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="nx-menu-foot nx-mono">
            <a href={links.instagram} target="_blank" rel="noreferrer">
              Instagram ↗
            </a>
            <a href={links.linkedin} target="_blank" rel="noreferrer">
              LinkedIn ↗
            </a>
            <a href={links.discord} target="_blank" rel="noreferrer">
              Discord ↗
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
