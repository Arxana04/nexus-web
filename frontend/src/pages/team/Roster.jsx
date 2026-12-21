import { useEffect, useRef, useState } from "react";
import LogoMatrix from "../home/components/LogoMatrix.jsx";
import "./roster.css";

import { groups, heads, stockPhoto } from "./members.js";
import { imageUrl } from "../../lib/api.js";
function Portrait({ src }) {
  const slot = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(slot.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="member-photo">
      <div ref={slot} className="member-art">
        <img src={src} alt="" loading="lazy" />
        {visible && (
          <LogoMatrix
            hostRef={slot}
            slotRef={slot}
            src={src}
            aspect={1}
            cols={60}
            portrait
          />
        )}
      </div>
      <svg viewBox="0 0 300 350" aria-hidden="true">
        <path d="M54 17H17V54 M246 17H283V54 M17 296V333H54 M246 333H283V296" />
      </svg>
    </div>
  );
}

function Cards({ members, photos }) {
  return (
    <ul>
      {members.map(([name, role, photo]) => (
        <li key={name}>
          <Portrait src={imageUrl(photos.get(name)) || stockPhoto(photo)} />
          <h3>{name}</h3>
          <div className="member-role">
            <span>{role}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
export default function Roster({ photos }) {
  const executives = groups[0][1];
  return (
    <div className="roster">
      <section className="command panel">
        <div className="division">
          <h2>
            Command <br />
            Division
          </h2>
          <p>
            The executive leadership steering Nexus towards innovation, research
            and real-world impact.
          </p>
          <small>
            NX // MUJ
            <br />
            26.8432° N<br />
            75.5649° E
          </small>
        </div>
        <Cards members={executives.slice(0, 2)} photos={photos} />
      </section>
      {groups.map(([group, members], i) => (
        <section className="personnel" key={group}>
          <h2>
            {i ? "Core" : "Executive"} Personnel{" "}
            <small>Nexus {i ? "Core" : "Executive"} Board v1.0</small>
          </h2>
          <Cards photos={photos} members={i ? members : members.slice(2)} />
        </section>
      ))}
      <section className="personnel team-heads">
        <h2>
          Team Heads <span>2026–2027</span>
        </h2>
        <Cards photos={photos} members={heads} />
      </section>
    </div>
  );
}
