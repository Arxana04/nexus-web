import { Link } from "react-router-dom";
import { links, pages } from "../data.js";
import Wordmark from "./Wordmark.jsx";
import { IstClock } from "./fx.jsx";

export default function HomeFooter() {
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
