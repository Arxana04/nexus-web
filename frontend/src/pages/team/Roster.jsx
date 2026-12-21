import { useEffect, useRef, useState } from "react";
import LogoMatrix from "../home/components/LogoMatrix.jsx";
import "./roster.css";

import { groups, stockPhoto } from "./members.js";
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

export default function Roster({ photos }) {
  return (
    <div className="roster">
      {groups.map(([group, members]) => (
        <section key={group}>
          <h2>{group}</h2>
          <ul>
            {members.map(([name, role, photo]) => (
              <li key={name}>
                <Portrait
                  src={imageUrl(photos.get(name)) || stockPhoto(photo)}
                />
                <h3>{name}</h3>
                <div className="member-role">
                  <span>{role}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
